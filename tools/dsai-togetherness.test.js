'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const togetherness = require('./dsai-togetherness');

test('togetherness log scores (v604)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-togetherness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(togetherness.parseTogethernessRequest('togetherness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(togetherness.weekAverage(togetherness.logTogetherness(dir, 10)), 10);
});
