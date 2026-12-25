'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const judgement = require('./dsai-judgement');

test('judgement log scores (v464)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-judgement-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(judgement.parseJudgementRequest('judgement 9/10'),
    { action: 'log', score: 9 });
  assert.equal(judgement.weekAverage(judgement.logJudgement(dir, 10)), 10);
});
