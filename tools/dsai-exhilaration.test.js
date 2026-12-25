'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const exhilaration = require('./dsai-exhilaration');

test('exhilaration log scores (v533)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-exhilaration-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(exhilaration.parseExhilarationRequest('exhilaration 9/10'),
    { action: 'log', score: 9 });
  assert.equal(exhilaration.weekAverage(exhilaration.logExhilaration(dir, 10)), 10);
});
