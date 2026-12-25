'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mentoring = require('./dsai-mentoring');

test('mentoring log scores (v386)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mentoring-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mentoring.parseMentoringRequest('mentoring 9/10'),
    { action: 'log', score: 9 });
  assert.equal(mentoring.weekAverage(mentoring.logMentoring(dir, 10)), 10);
});
