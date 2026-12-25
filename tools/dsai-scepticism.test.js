'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const scepticism = require('./dsai-scepticism');

test('scepticism log scores (v511)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-scepticism-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(scepticism.parseScepticismRequest('scepticism 9/10'),
    { action: 'log', score: 9 });
  assert.equal(scepticism.weekAverage(scepticism.logScepticism(dir, 10)), 10);
});
