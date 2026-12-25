'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const research_score = require('./dsai-research-score');

test('research-score log scores (v508)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-research-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(research_score.parseResearchScoreRequest('research score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(research_score.weekAverage(research_score.logResearchScore(dir, 10)), 10);
});
