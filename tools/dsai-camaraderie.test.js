'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const camaraderie = require('./dsai-camaraderie');

test('camaraderie log scores (v602)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-camaraderie-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(camaraderie.parseCamaraderieRequest('camaraderie 9/10'),
    { action: 'log', score: 9 });
  assert.equal(camaraderie.weekAverage(camaraderie.logCamaraderie(dir, 10)), 10);
});
