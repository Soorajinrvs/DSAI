'use strict';

/*
 * DSAI Ultra — offline voice-note dictation core (BACKLOG 13.3).
 *
 * Design rules, learned the hard way:
 *   1. Measure the audio BEFORE transcribing. A clip that is only faint
 *      background noise (mean level around -34 dBFS or lower, no peaks
 *      anywhere near speech) contains no recoverable words.
 *   2. Never invent a transcript. Whisper models hallucinate fluent text
 *      from silence; segments with a high no-speech probability, or any
 *      text produced from a clip measured as noise-only, are discarded
 *      and reported as "no intelligible speech", not quoted.
 *   3. Fully offline. Transcription shells out to a local whisper.cpp
 *      `whisper-cli` binary with a local ggml model. No network, no
 *      cloud, no Python. If the binary or model is missing, say so
 *      plainly instead of failing silently.
 *   4. Dictation lands in the project's NOTES.md as a dated entry the
 *      user can edit — it is a draft, never sent anywhere.
 *
 * This module is the pure core (measurement, guards, argument building,
 * output parsing, note formatting). The caller owns file IO and process
 * spawning, which keeps every rule above unit-testable without a model.
 */

// Mean level at/below this (dBFS) with no speech-like peaks = noise only.
// Real phone speech, even quiet, sits well above this once peaks count.
const NOISE_ONLY_MEAN_DB = -40;
const SPEECH_PEAK_DB = -25; // a peak this loud means something was said
const NO_SPEECH_PROB_LIMIT = 0.6;

/** Parse a 16-bit PCM WAV buffer and measure its level. */
function measureWav(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) {
    throw new Error('not a WAV file (too short)');
  }
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' ||
      buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('not a WAV file (missing RIFF/WAVE header)');
  }
  // Walk chunks to find fmt + data (files from phones/ffmpeg vary).
  let offset = 12;
  let channels = 1;
  let sampleRate = 16000;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataLength = 0;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      channels = buffer.readUInt16LE(offset + 10);
      sampleRate = buffer.readUInt32LE(offset + 12);
      bitsPerSample = buffer.readUInt16LE(offset + 22);
    } else if (id === 'data') {
      dataStart = offset + 8;
      dataLength = Math.min(size, buffer.length - dataStart);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (dataStart < 0) throw new Error('not a WAV file (no data chunk)');
  if (bitsPerSample !== 16) {
    throw new Error(`expected 16-bit PCM WAV, got ${bitsPerSample}-bit; convert with ffmpeg -ar 16000 -ac 1 -c:a pcm_s16le`);
  }
  const samples = Math.floor(dataLength / 2);
  let sumSquares = 0;
  let peak = 0;
  for (let i = 0; i < samples; i++) {
    const v = buffer.readInt16LE(dataStart + i * 2) / 32768;
    sumSquares += v * v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  const rms = samples ? Math.sqrt(sumSquares / samples) : 0;
  const toDb = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
  return {
    channels,
    sampleRate,
    durationSeconds: sampleRate && channels ? samples / channels / sampleRate : 0,
    meanDb: toDb(rms),
    peakDb: toDb(peak),
  };
}

/*
 * Decide, from measurement alone, whether a clip can contain speech.
 * Level alone is not enough: a real voice recorded very quietly (or
 * attenuated 30 dB) still has peaks far above its mean level — a high
 * crest factor — and loudness normalisation recovers it. Flat
 * background hiss has peaks barely above its mean. So: loud peaks pass,
 * quiet-but-peaky passes with normalisation, quiet-and-flat is refused
 * before any model can hallucinate words from it.
 */
const SPEECH_CREST_DB = 12;
function assessAudio(measurement) {
  const { meanDb, peakDb } = measurement;
  if (!Number.isFinite(meanDb) || !Number.isFinite(peakDb)) {
    return { hasSpeech: false, reason: 'digital silence, no signal at all' };
  }
  if (peakDb >= SPEECH_PEAK_DB) return { hasSpeech: true, reason: 'speech-level peaks present' };
  const crestDb = peakDb - meanDb;
  if (crestDb >= SPEECH_CREST_DB) {
    return { hasSpeech: true, reason: `quiet clip (mean ${meanDb.toFixed(1)} dBFS) but peaks ${crestDb.toFixed(1)} dB above the mean; normalise and transcribe with no-speech guard` };
  }
  if (meanDb <= NOISE_ONLY_MEAN_DB) {
    return { hasSpeech: false, reason: `mean level ${meanDb.toFixed(1)} dBFS with peaks only ${crestDb.toFixed(1)} dB above it is background noise only` };
  }
  return { hasSpeech: true, reason: 'quiet clip; transcription attempted with no-speech guard' };
}

/** Arguments for whisper.cpp's whisper-cli (JSON output, no timestamps text). */
function buildWhisperArgs({ modelPath, wavPath, language = 'en', threads = 4 }) {
  if (!modelPath) throw new Error('whisper model path is required (ggml .bin file)');
  if (!wavPath) throw new Error('wav path is required');
  return [
    '-m', modelPath,
    '-f', wavPath,
    '-l', language,
    '-t', String(threads),
    '-oj', // JSON output next to the wav, parsed by parseWhisperJson
    '-nt', // no timestamps in text
  ];
}

/*
 * Turn whisper-cli JSON into a verdict. `assessment` is assessAudio()'s
 * result for the same clip: text from a noise-only clip is a
 * hallucination by definition and is dropped, however fluent it looks.
 */
function parseWhisperJson(json, assessment) {
  const segments = Array.isArray(json && json.transcription) ? json.transcription : [];
  if (assessment && !assessment.hasSpeech) {
    return { ok: false, text: '', reason: `no intelligible speech (${assessment.reason})` };
  }
  const kept = segments.filter((s) => {
    const p = s && s.no_speech_prob;
    return typeof p !== 'number' || p <= NO_SPEECH_PROB_LIMIT;
  });
  const text = kept.map((s) => String(s.text || '').trim()).filter(Boolean).join(' ').trim();
  if (!text) {
    return { ok: false, text: '', reason: 'no intelligible speech (all segments below the no-speech threshold)' };
  }
  return { ok: true, text, reason: 'transcribed locally' };
}

/** A dated NOTES.md entry. Dictation is a draft the user edits. */
function formatNoteEntry(text, date = new Date()) {
  const stamp = date.toISOString().slice(0, 16).replace('T', ' ');
  return `\n## Voice note — ${stamp}\n\n${text.trim()}\n`;
}

module.exports = {
  NOISE_ONLY_MEAN_DB,
  SPEECH_PEAK_DB,
  NO_SPEECH_PROB_LIMIT,
  measureWav,
  assessAudio,
  buildWhisperArgs,
  parseWhisperJson,
  formatNoteEntry,
};
