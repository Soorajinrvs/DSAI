'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const organisation = require('./dsai-organisation');

test('organisation log scores (v373)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-organisation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(organisation.parseOrganisationRequest('organisation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(organisation.weekAverage(organisation.logOrganisation(dir, 10)), 10);
});
