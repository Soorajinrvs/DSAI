'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const wit = require('./dsai-wit');

test('wit log scores (v522)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-wit-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(wit.parseWitRequest('wit 9/10'),
    { action: 'log', score: 9 });
  assert.equal(wit.weekAverage(wit.logWit(dir, 10)), 10);
});
