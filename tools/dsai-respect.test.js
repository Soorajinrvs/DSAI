'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const respect = require('./dsai-respect');

test('respect log scores (v393)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-respect-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(respect.parseRespectRequest('respect 9/10'),
    { action: 'log', score: 9 });
  assert.equal(respect.weekAverage(respect.logRespect(dir, 10)), 10);
});
