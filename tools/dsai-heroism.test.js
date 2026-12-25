'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const heroism = require('./dsai-heroism');

test('heroism log scores (v498)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-heroism-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(heroism.parseHeroismRequest('heroism 9/10'),
    { action: 'log', score: 9 });
  assert.equal(heroism.weekAverage(heroism.logHeroism(dir, 10)), 10);
});
