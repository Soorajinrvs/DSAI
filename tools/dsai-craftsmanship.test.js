'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const craftsmanship = require('./dsai-craftsmanship');

test('craftsmanship log scores (v407)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-craftsmanship-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(craftsmanship.parseCraftsmanshipRequest('craftsmanship 9/10'),
    { action: 'log', score: 9 });
  assert.equal(craftsmanship.weekAverage(craftsmanship.logCraftsmanship(dir, 10)), 10);
});
