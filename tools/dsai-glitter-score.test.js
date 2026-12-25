'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const glitter_score = require('./dsai-glitter-score');

test('glitter-score log scores (v672)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-glitter-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(glitter_score.parseGlitterScoreRequest('glitter score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(glitter_score.weekAverage(glitter_score.logGlitterScore(dir, 10)), 10);
});
