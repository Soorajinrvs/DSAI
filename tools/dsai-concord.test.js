'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const concord = require('./dsai-concord');

test('concord log scores (v597)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-concord-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(concord.parseConcordRequest('concord 9/10'),
    { action: 'log', score: 9 });
  assert.equal(concord.weekAverage(concord.logConcord(dir, 10)), 10);
});
