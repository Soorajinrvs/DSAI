'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const diplomacy = require('./dsai-diplomacy');

test('diplomacy log scores (v587)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-diplomacy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(diplomacy.parseDiplomacyRequest('diplomacy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(diplomacy.weekAverage(diplomacy.logDiplomacy(dir, 10)), 10);
});
