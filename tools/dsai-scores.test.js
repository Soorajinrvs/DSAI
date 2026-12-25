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
