'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const diligence = require('./dsai-diligence');

test('diligence log scores (v546)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-diligence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(diligence.parseDiligenceRequest('diligence 9/10'),
    { action: 'log', score: 9 });
  assert.equal(diligence.weekAverage(diligence.logDiligence(dir, 10)), 10);
});
