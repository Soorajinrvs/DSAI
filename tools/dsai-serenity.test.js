'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const serenity = require('./dsai-serenity');

test('serenity log scores (v266)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-serenity-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(serenity.parseSerenityRequest('serenity 9/10'),
    { action: 'log', score: 9 });
  assert.equal(serenity.weekAverage(serenity.logSerenity(dir, 10)), 10);
});
