'use strict';
const assert = require('node:assert');
const {
  measureWav, assessAudio, buildWhisperArgs, parseWhisperJson, formatNoteEntry,
} = require('./dsai-voice');

function makeWav(samples, sampleRate = 16000) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32768))), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8); header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22); header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34); header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

// 1. Silence measures as noise-only and is refused before any model runs.
const silence = measureWav(makeWav(new Array(16000).fill(0)));
assert.strictEqual(silence.durationSeconds, 1);
assert.strictEqual(assessAudio(silence).hasSpeech, false);

// 2. Faint background hiss (~-46 dBFS) is also noise-only.
const hiss = measureWav(makeWav(Array.from({ length: 16000 }, (_, i) => 0.005 * Math.sin(i))));
assert.strictEqual(assessAudio(hiss).hasSpeech, false, `hiss mean ${hiss.meanDb}`);

// 3. Speech-level signal passes the gate.
const speech = measureWav(makeWav(Array.from({ length: 16000 }, (_, i) => 0.4 * Math.sin(i / 10))));
assert.strictEqual(assessAudio(speech).hasSpeech, true);

// 3b. Quiet-but-peaky (a voice attenuated ~35 dB: low mean, peaks far
// above it) still passes — normalisation recovers real quiet speech,
// while flat hiss (check 2) is refused.
const quietVoice = measureWav(makeWav(Array.from({ length: 16000 }, (_, i) =>
  (i % 1600 < 200 ? 0.02 : 0.0002) * Math.sin(i / 10))));
assert.ok(quietVoice.meanDb < -40, `quiet voice mean ${quietVoice.meanDb}`);
assert.strictEqual(assessAudio(quietVoice).hasSpeech, true);

// 4. A fluent hallucination from a noise-only clip is dropped, not quoted.
const hallucinated = parseWhisperJson(
  { transcription: [{ text: ' Thank you for watching this travel documentary.', no_speech_prob: 0.91 }] },
  assessAudio(hiss),
);
assert.strictEqual(hallucinated.ok, false);
assert.strictEqual(hallucinated.text, '');

// 5. High no-speech segments are filtered; real segments survive.
const mixed = parseWhisperJson(
  { transcription: [
    { text: ' [background noise]', no_speech_prob: 0.88 },
    { text: ' Check the belt scale zero before the shut.', no_speech_prob: 0.04 },
  ] },
  assessAudio(speech),
);
assert.strictEqual(mixed.ok, true);
assert.strictEqual(mixed.text, 'Check the belt scale zero before the shut.');

// 6. All-filtered output reports no speech instead of empty success.
const empty = parseWhisperJson(
  { transcription: [{ text: ' ...', no_speech_prob: 0.99 }] },
  assessAudio(speech),
);
assert.strictEqual(empty.ok, false);

// 7. whisper-cli arguments are explicit and offline (local model + wav).
assert.deepStrictEqual(
  buildWhisperArgs({ modelPath: 'models/ggml-small.en-q5_1.bin', wavPath: 'note.wav' }),
  ['-m', 'models/ggml-small.en-q5_1.bin', '-f', 'note.wav', '-l', 'en', '-t', '4', '-oj', '-nt'],
);
assert.throws(() => buildWhisperArgs({ wavPath: 'note.wav' }), /model path/);

// 8. Non-WAV input is rejected with a plain reason.
assert.throws(() => measureWav(Buffer.from('not audio at all, just text padding......')), /not a WAV/);

// 9. Note entry is a dated, editable draft.
const entry = formatNoteEntry('  Remember the spare load cell. ', new Date('2026-12-19T09:30:00Z'));
assert.match(entry, /## Voice note — 2026-12-19 09:30/);
assert.match(entry, /Remember the spare load cell\./);

console.log('dsai-voice: all 10 checks passed');
