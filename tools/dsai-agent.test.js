'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const agent = require('./dsai-agent');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-agent-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('classifyTask: intent first with stated interpretation and reasons', () => {
  const automation = agent.classifyTask('check my LinkedIn');
  assert.equal(automation.type, 'automation');
  assert.match(agent.interpretationLine(automation), /How I read that: an account check/);
  assert.equal(agent.classifyTask('play shararat yotube').type, 'media');
  assert.equal(agent.classifyTask('update yourself').type, 'update');
  assert.equal(agent.classifyTask('remember that my dog is called Rex').type, 'memory');
  assert.equal(agent.classifyTask("What is Perth's population from Wikipedia?").type, 'research');
  assert.equal(agent.classifyTask('open the spreadsheet').type, 'office');
  assert.equal(agent.classifyTask('hello, how are you?').type, 'chat');
  assert.equal(agent.interpretationLine(agent.classifyTask('hello')), '');
});

test('scoreOptions: weighted reasons, excluded never beats clean', () => {
  const ranked = agent.scoreOptions([
    { id: 'compilation', label: 'Best of compilation', signals: { exact: true, popular: 5 }, excluded: true, excludeReason: 'wrong kind' },
    { id: 'original', label: 'Original', signals: { exact: true, official: true } },
    { id: 'cover', label: 'Cover', signals: { popular: 2 } }
  ], { exact: 10, official: 5, popular: 1 });
  assert.equal(ranked[0].id, 'original');
  assert.equal(ranked[0].score, 15);
  assert.deepEqual(ranked[0].reasons, ['exact +10', 'official +5']);
  assert.equal(ranked.at(-1).id, 'compilation', 'excluded ranks last despite higher raw score');
  // No clean option: excluded still rank by score among themselves.
  const onlyExcluded = agent.scoreOptions([
    { id: 'a', signals: { exact: true }, excluded: true },
    { id: 'b', signals: {}, excluded: true }
  ], { exact: 10 });
  assert.equal(onlyExcluded[0].id, 'a');
});

test('verifyWithRetry: one self-correction, honest second failure', async () => {
  let tries = 0;
  const fixed = await agent.verifyWithRetry({
    attempt: async () => { tries += 1; return 'episode'; },
    verify: async (result) => result === 'song'
      ? { ok: true, evidence: 'title matches' }
      : { ok: false, problem: 'wrong kind' },
    correct: async () => 'song'
  });
  assert.equal(fixed.verified, true);
  assert.equal(fixed.corrected, true);
  assert.equal(fixed.attempts, 2);
  const stillBad = await agent.verifyWithRetry({
    attempt: async () => 'episode',
    verify: async () => ({ ok: false, problem: 'wrong kind', evidence: 'title says Episode 1' }),
    correct: async () => 'episode again'
  });
  assert.equal(stillBad.verified, false);
  assert.match(stillBad.evidence, /Episode 1/);
  const firstTry = await agent.verifyWithRetry({
    attempt: async () => 'song',
    verify: async () => ({ ok: true, evidence: 'playing' })
  });
  assert.equal(firstTry.attempts, 1);
  assert.equal(firstTry.corrected, false);
});

test('correction memory is per task type and local', (t) => {
  const dir = tempDir(t);
  agent.noteTaskType(dir, 'files');
  assert.equal(agent.loadCorrections(dir).lastType, 'files');
  agent.recordCorrection(dir, 'files', 'the other folder');
  agent.recordCorrection(dir, 'files', 'the other folder');
  agent.recordCorrection(dir, 'media', 'the song');
  assert.deepEqual(agent.correctionsFor(dir, 'files'), ['the other folder']);
  assert.deepEqual(agent.correctionsFor(dir, 'media'), ['the song']);
  assert.deepEqual(agent.correctionsFor(dir, 'office'), []);
  agent.noteTaskType(dir, 'chat');
  assert.equal(agent.loadCorrections(dir).lastType, 'files', 'chat does not overwrite last task type');
});

test('parseCorrection catches general corrections, not normal chat', () => {
  assert.equal(agent.parseCorrection('no, I meant the other folder').meant, 'the other folder');
  assert.equal(agent.parseCorrection('not that, the song version').meant, 'the song version');
  assert.equal(agent.parseCorrection('no thanks'), null);
  assert.equal(agent.parseCorrection('what is the population of Perth?'), null);
  assert.equal(agent.parseCorrection('remember that I like tea'), null);
});
