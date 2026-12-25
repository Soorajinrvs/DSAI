'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const discipline = require('./dsai-discipline');

test('discipline log scores (v227)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-discipline-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(discipline.parseDisciplineRequest('discipline 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    discipline.weekAverage(discipline.logDiscipline(dir, 9)), 9);
});
