'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const punctuality = require('./dsai-punctuality');

test('punctuality log scores (v372)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-punctuality-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(punctuality.parsePunctualityRequest('punctuality 9/10'),
    { action: 'log', score: 9 });
  assert.equal(punctuality.weekAverage(punctuality.logPunctuality(dir, 10)), 10);
});
