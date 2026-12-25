'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const intimacy = require('./dsai-intimacy');

test('intimacy log scores (v436)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-intimacy-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(intimacy.parseIntimacyRequest('intimacy 9/10'),
    { action: 'log', score: 9 });
  assert.equal(intimacy.weekAverage(intimacy.logIntimacy(dir, 10)), 10);
});
