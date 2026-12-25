'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const social = require('./dsai-social');

test('social log scores (v213)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-social-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(social.parseSocialRequest('social 7/10'),
    { action: 'log', score: 7 });
  assert.equal(social.weekAverage(social.logSocial(dir, 6)), 6);
});
