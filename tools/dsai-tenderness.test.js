'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const tenderness = require('./dsai-tenderness');

test('tenderness log scores (v430)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-tenderness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(tenderness.parseTendernessRequest('tenderness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(tenderness.weekAverage(tenderness.logTenderness(dir, 10)), 10);
});
