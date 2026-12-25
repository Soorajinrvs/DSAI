'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const insight = require('./dsai-insight');

test('insight log scores (v469)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-insight-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(insight.parseInsightRequest('insight 9/10'),
    { action: 'log', score: 9 });
  assert.equal(insight.weekAverage(insight.logInsight(dir, 10)), 10);
});
