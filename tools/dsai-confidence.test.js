'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const confidence = require('./dsai-confidence');

test('confidence log scores (v205)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-confidence-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(confidence.parseConfidenceRequest('confidence 7/10'),
    { action: 'log', score: 7 });
  assert.equal(confidence.weekAverage(confidence.logConfidence(dir, 6)), 6);
});
