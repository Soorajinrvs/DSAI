'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const talent = require('./dsai-talent');

test('talent log scores (v411)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-talent-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(talent.parseTalentRequest('talent 9/10'),
    { action: 'log', score: 9 });
  assert.equal(talent.weekAverage(talent.logTalent(dir, 10)), 10);
});
