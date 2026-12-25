'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const logic = require('./dsai-logic');

test('logic log scores (v462)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-logic-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(logic.parseLogicRequest('logic 9/10'),
    { action: 'log', score: 9 });
  assert.equal(logic.weekAverage(logic.logLogic(dir, 10)), 10);
});
