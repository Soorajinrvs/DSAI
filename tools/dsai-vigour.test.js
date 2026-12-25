'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vigour = require('./dsai-vigour');

test('vigour log scores (v298)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-vigour-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(vigour.parseVigourRequest('vigour 9/10'),
    { action: 'log', score: 9 });
  assert.equal(vigour.weekAverage(vigour.logVigour(dir, 10)), 10);
});
