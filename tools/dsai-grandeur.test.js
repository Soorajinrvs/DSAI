'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const grandeur = require('./dsai-grandeur');

test('grandeur log scores (v669)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-grandeur-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(grandeur.parseGrandeurRequest('grandeur 9/10'),
    { action: 'log', score: 9 });
  assert.equal(grandeur.weekAverage(grandeur.logGrandeur(dir, 10)), 10);
});
