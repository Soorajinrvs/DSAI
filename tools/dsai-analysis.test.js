'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const analysis = require('./dsai-analysis');

test('analysis log scores (v463)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-analysis-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(analysis.parseAnalysisRequest('analysis 9/10'),
    { action: 'log', score: 9 });
  assert.equal(analysis.weekAverage(analysis.logAnalysis(dir, 10)), 10);
});
