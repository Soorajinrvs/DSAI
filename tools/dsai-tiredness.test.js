'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const tiredness = require('./dsai-tiredness');

test('tiredness log scores (v448)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-tiredness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(tiredness.parseTirednessRequest('tiredness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(tiredness.weekAverage(tiredness.logTiredness(dir, 10)), 10);
});
