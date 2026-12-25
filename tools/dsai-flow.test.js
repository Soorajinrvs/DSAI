'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const flow = require('./dsai-flow');

test('flow log scores (v262)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-flow-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(flow.parseFlowRequest('flow 9/10'),
    { action: 'log', score: 9 });
  assert.equal(flow.weekAverage(flow.logFlow(dir, 10)), 10);
});
