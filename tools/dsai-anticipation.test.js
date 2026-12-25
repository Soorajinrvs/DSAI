'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const anticipation = require('./dsai-anticipation');

test('anticipation log scores (v536)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-anticipation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(anticipation.parseAnticipationRequest('anticipation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(anticipation.weekAverage(anticipation.logAnticipation(dir, 10)), 10);
});
