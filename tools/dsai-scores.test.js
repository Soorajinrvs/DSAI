'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const scores = require('./dsai-scores');

test('scores summary aggregates score logs only (v308)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-scores-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const today = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const key = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-` +
    pad(today.getDate());
  fs.writeFileSync(path.join(dir, 'mood.json'),
    JSON.stringify({ days: { [key]: 7 } }));
  fs.writeFileSync(path.join(dir, 'energy.json'),
    JSON.stringify({ days: { [key]: 9 } }));
  // Non-score day logs must not pollute the summary.
  fs.writeFileSync(path.join(dir, 'weight.json'),
    JSON.stringify({ days: { [key]: 72.5 } }));
  const rows = scores.summarise(dir);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Energy');
  assert.equal(rows[0].weekAverage, 9);
  assert.match(scores.formatSummary(rows), /Mood/);
  assert.deepEqual(scores.parseScoresRequest('my scores'),
    { action: 'summary' });
  assert.equal(scores.parseScoresRequest('what is my score in the game'),
    null);
  assert.deepEqual(scores.parseScoresRequest('scores this week'),
    { action: 'summary' });
  assert.equal(scores.parseScoresRequest('scores of people in the crowd'),
    null);
  assert.match(scores.formatSummary([]), /No scores logged yet/);
  assert.deepEqual(scores.parseClearScoresRequest('clear mood log'),
    { action: 'clear', name: 'mood' });
  assert.deepEqual(scores.parseClearScoresRequest('delete my scores'),
    { action: 'clear-all' });
  assert.equal(scores.parseClearScoresRequest('clear the table'), null);
  assert.equal(scores.clearScore(dir, 'mood'), true);
  assert.equal(scores.clearScore(dir, 'mood'), false);
});

test('generic score logs: known and new labels (v684)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-scores-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // Known labels keep phrasings and data files.
  assert.equal(scores.parseScoreRequest('aura score 9/10').name, 'aura-score');
  assert.equal(scores.parseScoreRequest('my aura score').action, 'status');
  assert.equal(scores.parseScoreRequest('energy good').score, 7);
  assert.equal(scores.parseScoreRequest('feeling great').name, 'mood');
  assert.equal(scores.parseScoreRequest('how have i been feeling').name, 'mood');
  // Longest label wins.
  assert.equal(scores.parseScoreRequest('brightness score 8').name,
    'brightness-score');
  assert.equal(scores.parseScoreRequest('brightness 8').name, 'brightness');
  // Any new "<words> score" label works with no code change.
  const custom = scores.parseScoreRequest('banana score 3');
  assert.equal(custom.name, 'banana-score');
  assert.match(scores.answerScoreRequest(dir, custom),
    /Banana Score logged: 3\/10/);
  assert.ok(fs.existsSync(path.join(dir, 'banana-score.json')));
  assert.match(scores.answerScoreRequest(dir,
    scores.parseScoreRequest('my banana score')), /7-day banana score average is 3\.0\/10/);
  // Custom scores join the summary and clear-all discovery.
  assert.ok(scores.summarise(dir).some((r) => r.name === 'Banana Score'));
  assert.ok(scores.discoveredScoreFiles(dir).includes('banana-score'));
  assert.deepEqual(scores.parseClearScoresRequest('clear banana score log'),
    { action: 'clear', name: 'banana-score' });
  // No hijacks.
  assert.equal(scores.parseScoreRequest('my scores'), null);
  assert.equal(scores.parseScoreRequest('clear aura score'), null);
  assert.equal(scores.parseScoreRequest('energy 11'), null);
  assert.equal(scores.parseScoreRequest('what is the score'), null);
});
