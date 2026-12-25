'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const companionship = require('./dsai-companionship');

test('companionship log scores (v603)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-companionship-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(companionship.parseCompanionshipRequest('companionship 9/10'),
    { action: 'log', score: 9 });
  assert.equal(companionship.weekAverage(companionship.logCompanionship(dir, 10)), 10);
});
