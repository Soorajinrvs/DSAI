'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const open_mindedness = require('./dsai-open-mindedness');

test('open-mindedness log scores (v513)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-open-mindedness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(open_mindedness.parseOpenMindednessRequest('open mindedness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(open_mindedness.weekAverage(open_mindedness.logOpenMindedness(dir, 10)), 10);
});
