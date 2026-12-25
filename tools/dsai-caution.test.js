'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const caution = require('./dsai-caution');

test('caution log scores (v544)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-caution-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(caution.parseCautionRequest('caution 9/10'),
    { action: 'log', score: 9 });
  assert.equal(caution.weekAverage(caution.logCaution(dir, 10)), 10);
});
