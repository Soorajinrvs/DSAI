'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const devotion = require('./dsai-devotion');

test('devotion log scores (v401)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-devotion-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(devotion.parseDevotionRequest('devotion 9/10'),
    { action: 'log', score: 9 });
  assert.equal(devotion.weekAverage(devotion.logDevotion(dir, 10)), 10);
});
