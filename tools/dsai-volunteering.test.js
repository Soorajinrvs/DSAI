'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const volunteering = require('./dsai-volunteering');

test('volunteering log scores (v382)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-volunteering-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(volunteering.parseVolunteeringRequest('volunteering 9/10'),
    { action: 'log', score: 9 });
  assert.equal(volunteering.weekAverage(volunteering.logVolunteering(dir, 10)), 10);
});
