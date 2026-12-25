'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const euphoria = require('./dsai-euphoria');

test('euphoria log scores (v531)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-euphoria-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(euphoria.parseEuphoriaRequest('euphoria 9/10'),
    { action: 'log', score: 9 });
  assert.equal(euphoria.weekAverage(euphoria.logEuphoria(dir, 10)), 10);
});
