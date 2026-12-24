'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const meds = require('./dsai-meds');

test('medication log (v132)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-meds-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(meds.parseMedRequest('took my vitamins'),
    { action: 'log', name: 'vitamins' });
  const events = meds.logMed(dir, 'vitamins');
  assert.match(meds.formatMeds(events), /vitamins: last taken just now/);
});
