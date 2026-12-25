'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const skill_score = require('./dsai-skill-score');

test('skill-score log scores (v410)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-skill-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(skill_score.parseSkillScoreRequest('skill score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(skill_score.weekAverage(skill_score.logSkillScore(dir, 10)), 10);
});
