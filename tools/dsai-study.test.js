'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const study = require('./dsai-study');

test('study log scores (v338)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-study-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(study.parseStudyRequest('study 9/10'),
    { action: 'log', score: 9 });
  assert.equal(study.weekAverage(study.logStudy(dir, 10)), 10);
});
