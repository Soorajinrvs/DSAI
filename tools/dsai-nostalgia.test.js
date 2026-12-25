'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nostalgia = require('./dsai-nostalgia');

test('nostalgia log scores (v444)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nostalgia-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nostalgia.parseNostalgiaRequest('nostalgia 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nostalgia.weekAverage(nostalgia.logNostalgia(dir, 10)), 10);
});
