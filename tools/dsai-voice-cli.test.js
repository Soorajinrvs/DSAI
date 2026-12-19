'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseArgs } = require('./dsai-voice-cli');

const cli = path.join(__dirname, 'dsai-voice-cli.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-voice-cli-'));

function makeWavFile(name, samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32768))), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8); header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22); header.writeUInt32LE(16000, 24);
  header.writeUInt32LE(32000, 28); header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34); header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  const file = path.join(tmp, name);
  fs.writeFileSync(file, Buffer.concat([header, data]));
  return file;
}

function runCli(args, env = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    env: { ...process.env, DSAI_WHISPER_CLI: '', DSAI_WHISPER_MODEL: '', ...env },
  });
}

// 1. Argument parsing: audio, project, language; unknown extras rejected.
assert.deepStrictEqual(
  parseArgs(['note.wav', '--project', 'proj', '--language', 'en']),
  { audio: 'note.wav', project: 'proj', notes: null, language: 'en' },
);
assert.throws(() => parseArgs(['a.wav', 'b.wav']), /unexpected argument/);

// 2. A noise-only clip is refused before any model runs; nothing written.
const hiss = makeWavFile('hiss.wav', Array.from({ length: 16000 }, (_, i) => 0.005 * Math.sin(i)));
const notesPath = path.join(tmp, 'NOTES.md');
const refused = runCli([hiss, '--notes', notesPath]);
assert.strictEqual(refused.status, 1, refused.stderr);
assert.match(refused.stderr, /No intelligible speech/);
assert.strictEqual(fs.existsSync(notesPath), false);

// 3. A speech-level clip with no whisper model installed fails plainly,
//    naming the setup command instead of inventing a transcript.
const speech = makeWavFile('speech.wav', Array.from({ length: 16000 }, (_, i) => 0.4 * Math.sin(i / 10)));
const missing = runCli([speech, '--notes', notesPath], {
  DSAI_WHISPER_MODEL: path.join(tmp, 'does-not-exist.bin'),
  DSAI_WHISPER_CLI: path.join(tmp, 'does-not-exist-cli'),
});
assert.strictEqual(missing.status, 1, missing.stderr);
assert.match(missing.stderr, /whisper-cli|setup-dsai/);
assert.strictEqual(fs.existsSync(notesPath), false);

// 4. Missing audio file is a plain error, not a crash trace.
const absent = runCli([path.join(tmp, 'nope.wav')]);
assert.strictEqual(absent.status, 1);
assert.match(absent.stderr, /audio file not found/);

fs.rmSync(tmp, { recursive: true, force: true });
console.log('dsai-voice-cli: all 4 checks passed');
