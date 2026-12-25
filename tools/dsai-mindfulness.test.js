'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mindfulness = require('./dsai-mindfulness');

test('mindfulness log scores (v263)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mindfulness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mindfulness.parseMindfulnessRequest('mindfulness 8/10'),
    { action: 'log', score: 8 });
  assert.equal(mindfulness.weekAverage(
    mindfulness.logMindfulness(dir, 9)), 9);
});
