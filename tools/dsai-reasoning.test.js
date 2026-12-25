'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const reasoning = require('./dsai-reasoning');

test('reasoning log scores (v461)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-reasoning-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(reasoning.parseReasoningRequest('reasoning 9/10'),
    { action: 'log', score: 9 });
  assert.equal(reasoning.weekAverage(reasoning.logReasoning(dir, 10)), 10);
});
