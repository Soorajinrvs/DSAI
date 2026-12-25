'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vision = require('./dsai-vision');

test('vision log scores (v307)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-vision-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(vision.parseVisionRequest('vision 9/10'),
    { action: 'log', score: 9 });
  assert.equal(vision.weekAverage(vision.logVision(dir, 10)), 10);
});
