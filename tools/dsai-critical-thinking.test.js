'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const critical_thinking = require('./dsai-critical-thinking');

test('critical-thinking log scores (v512)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-critical-thinking-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(critical_thinking.parseCriticalThinkingRequest('critical thinking 9/10'),
    { action: 'log', score: 9 });
  assert.equal(critical_thinking.weekAverage(critical_thinking.logCriticalThinking(dir, 10)), 10);
});
