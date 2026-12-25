'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const humour = require('./dsai-humour');

test('humour log scores (v523)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-humour-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(humour.parseHumourRequest('humour 9/10'),
    { action: 'log', score: 9 });
  assert.equal(humour.weekAverage(humour.logHumour(dir, 10)), 10);
});
