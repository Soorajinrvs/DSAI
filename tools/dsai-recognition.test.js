'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const recognition = require('./dsai-recognition');

test('recognition log scores (v423)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-recognition-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(recognition.parseRecognitionRequest('recognition 9/10'),
    { action: 'log', score: 9 });
  assert.equal(recognition.weekAverage(recognition.logRecognition(dir, 10)), 10);
});
