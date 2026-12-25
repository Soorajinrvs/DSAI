'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const meaning = require('./dsai-meaning');

test('meaning log scores (v358)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-meaning-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(meaning.parseMeaningRequest('meaning 9/10'),
    { action: 'log', score: 9 });
  assert.equal(meaning.weekAverage(meaning.logMeaning(dir, 10)), 10);
});
