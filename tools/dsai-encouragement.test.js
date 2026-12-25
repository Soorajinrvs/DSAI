'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const encouragement = require('./dsai-encouragement');

test('encouragement log scores (v426)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-encouragement-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(encouragement.parseEncouragementRequest('encouragement 9/10'),
    { action: 'log', score: 9 });
  assert.equal(encouragement.weekAverage(encouragement.logEncouragement(dir, 10)), 10);
});
