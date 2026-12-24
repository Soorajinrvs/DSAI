'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mood = require('./dsai-mood');

test('mood log scores and words (v108)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mood-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(mood.parseMoodRequest('mood 7/10'), { action: 'log', score: 7 });
  assert.deepEqual(mood.parseMoodRequest('feeling good'), { action: 'log', score: 7 });
  assert.equal(mood.parseMoodRequest('feeling hungry'), null);
  assert.equal(mood.weekAverage(mood.logMood(dir, 8)), 8);
});
