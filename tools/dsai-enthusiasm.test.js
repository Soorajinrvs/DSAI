'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const enthusiasm = require('./dsai-enthusiasm');

test('enthusiasm log scores (v301)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-enthusiasm-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(enthusiasm.parseEnthusiasmRequest('enthusiasm 9/10'),
    { action: 'log', score: 9 });
  assert.equal(enthusiasm.weekAverage(
    enthusiasm.logEnthusiasm(dir, 10)), 10);
});
