'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const stewardship = require('./dsai-stewardship');

test('stewardship log scores (v406)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-stewardship-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(stewardship.parseStewardshipRequest('stewardship 9/10'),
    { action: 'log', score: 9 });
  assert.equal(stewardship.weekAverage(stewardship.logStewardship(dir, 10)), 10);
});
