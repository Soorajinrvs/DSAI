'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const neighbour_score = require('./dsai-neighbour-score');

test('neighbour-score log scores (v608)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-neighbour-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(neighbour_score.parseNeighbourScoreRequest('neighbour score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(neighbour_score.weekAverage(neighbour_score.logNeighbourScore(dir, 10)), 10);
});
