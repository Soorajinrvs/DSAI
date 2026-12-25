'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const attention_score = require('./dsai-attention-score');

test('attention-score log scores (v458)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-attention-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(attention_score.parseAttentionScoreRequest('attention score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(attention_score.weekAverage(attention_score.logAttentionScore(dir, 10)), 10);
});
