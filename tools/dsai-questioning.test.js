'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const questioning = require('./dsai-questioning');

test('questioning log scores (v510)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-questioning-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(questioning.parseQuestioningRequest('questioning 9/10'),
    { action: 'log', score: 9 });
  assert.equal(questioning.weekAverage(questioning.logQuestioning(dir, 10)), 10);
});
