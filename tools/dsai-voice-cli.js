'use strict';

/*
 * DSAI Ultra — voice dictation command (BACKLOG 13.3).
 *
 * Usage:
 *   node tools/dsai-voice-cli.js <audio-file> [--project <dir>]
 *                                [--notes <path>] [--language en]
 *
 * Transcribes a voice note fully offline with whisper.cpp and appends
 * it to the project's NOTES.md as a dated draft entry. The audio is
 * measured first: a clip that is only background noise is refused with
 * a plain "no intelligible speech" instead of an invented transcript.
 *
 * whisper-cli and its ggml model are found, in order, from:
 *   1. DSAI_WHISPER_CLI / DSAI_WHISPER_MODEL environment variables
 *   2. <repo>/runtime/whisper/ (where tools/setup-dsai.ps1 -WithVoice puts them)
 *   3. %USERPROFILE%/.continue/local-llm/whisper/
 *   4. whisper-cli on PATH (binary only)
 * Non-WAV input is converted with ffmpeg when available.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const voice = require('./dsai-voice');

const repoRoot = path.resolve(__dirname, '..');
const DEFAULT_MODEL = 'ggml-small.en-q5_1.bin';
const FALLBACK_MODEL = 'ggml-base.en.bin';

function parseArgs(argv) {
  const options = { audio: null, project: null, notes: null, language: 'en' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--project') options.project = argv[++i];
    else if (arg === '--notes') options.notes = argv[++i];
    else if (arg === '--language') options.language = argv[++i];
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (!options.audio) options.audio = arg;
    else throw new Error(`unexpected argument: ${arg}`);
  }
  return options;
}

function firstExisting(candidates) {
  return candidates.find((candidate) => candidate && fs.existsSync(candidate)) || null;
}

function whisperDirs() {
  const dirs = [path.join(repoRoot, 'runtime', 'whisper')];
  if (process.env.USERPROFILE) {
    dirs.push(path.join(process.env.USERPROFILE, '.continue', 'local-llm', 'whisper'));
  }
  dirs.push(path.join(os.homedir(), '.continue', 'local-llm', 'whisper'));
  return dirs;
}

function findWhisperCli() {
  if (process.env.DSAI_WHISPER_CLI) return process.env.DSAI_WHISPER_CLI;
  const exe = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
  const candidates = [];
  for (const dir of whisperDirs()) {
    candidates.push(path.join(dir, exe), path.join(dir, 'Release', exe));
  }
  return firstExisting(candidates) || exe; // fall back to PATH lookup at spawn time
}

function findWhisperModel() {
  if (process.env.DSAI_WHISPER_MODEL) return process.env.DSAI_WHISPER_MODEL;
  const candidates = [];
  for (const dir of whisperDirs()) {
    candidates.push(path.join(dir, DEFAULT_MODEL), path.join(dir, FALLBACK_MODEL));
  }
  return firstExisting(candidates);
}

function toWav(audioPath) {
  if (/\.wav$/i.test(audioPath)) return { wavPath: audioPath, cleanup: null };
  const wavPath = path.join(os.tmpdir(), `dsai-voice-${process.pid}.wav`);
  const result = spawnSync('ffmpeg', [
    '-y', '-v', 'error', '-i', audioPath,
    '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wavPath,
  ], { encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    throw new Error(
      'This clip is not a WAV file and ffmpeg is not available to convert it. ' +
      'Convert it first: ffmpeg -i <clip> -ar 16000 -ac 1 -c:a pcm_s16le note.wav'
    );
  }
  return { wavPath, cleanup: wavPath };
}

function main(argv) {
  const options = parseArgs(argv);
  if (options.help || !options.audio) {
    process.stdout.write(
      'Usage: node tools/dsai-voice-cli.js <audio-file> [--project <dir>] [--notes <path>] [--language en]\n' +
      'Transcribes a voice note offline (whisper.cpp) and appends it to NOTES.md.\n'
    );
    return options.help ? 0 : 2;
  }
  if (!fs.existsSync(options.audio)) {
    throw new Error(`audio file not found: ${options.audio}`);
  }

  const { wavPath, cleanup } = toWav(path.resolve(options.audio));
  try {
    // Measure first. Noise-only clips are refused before any model runs,
    // so DSAI can never quote words from a clip that contains none.
    const measurement = voice.measureWav(fs.readFileSync(wavPath));
    const assessment = voice.assessAudio(measurement);
    if (!assessment.hasSpeech) {
      process.stderr.write(`No intelligible speech in this clip (${assessment.reason}). Nothing was written.\n`);
      return 1;
    }

    const modelPath = findWhisperModel();
    if (!modelPath) {
      throw new Error(
        `whisper model not found (looked for ${DEFAULT_MODEL} / ${FALLBACK_MODEL} under runtime/whisper). ` +
        'Run tools/setup-dsai.ps1 -WithVoice, or set DSAI_WHISPER_MODEL to a ggml .bin file.'
      );
    }
    const cliPath = findWhisperCli();
    const args = voice.buildWhisperArgs({ modelPath, wavPath, language: options.language });
    const run = spawnSync(cliPath, args, { encoding: 'utf8' });
    if (run.error) {
      throw new Error(
        `could not run whisper-cli (${cliPath}): ${run.error.message}. ` +
        'Run tools/setup-dsai.ps1 -WithVoice, or set DSAI_WHISPER_CLI to the whisper-cli binary.'
      );
    }
    if (run.status !== 0) {
      throw new Error(`whisper-cli failed (exit ${run.status}): ${(run.stderr || '').trim().slice(0, 500)}`);
    }

    const jsonPath = `${wavPath}.json`;
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    } finally {
      fs.rmSync(jsonPath, { force: true });
    }
    const verdict = voice.parseWhisperJson(parsed, assessment);
    if (!verdict.ok) {
      process.stderr.write(`No intelligible speech in this clip (${verdict.reason}). Nothing was written.\n`);
      return 1;
    }

    const notesPath = options.notes
      ? path.resolve(options.notes)
      : path.join(path.resolve(options.project || process.cwd()), 'NOTES.md');
    fs.mkdirSync(path.dirname(notesPath), { recursive: true });
    fs.appendFileSync(notesPath, voice.formatNoteEntry(verdict.text), 'utf8');
    process.stdout.write(`Voice note added to ${notesPath}:\n${verdict.text}\n`);
    return 0;
  } finally {
    if (cleanup) fs.rmSync(cleanup, { force: true });
  }
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`dsai-voice: ${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { parseArgs, findWhisperCli, findWhisperModel };
