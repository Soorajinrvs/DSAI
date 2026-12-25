'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const observation = require('./dsai-observation');

test('observation log scores (v474)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-observation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(observation.parseObservationRequest('observation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(observation.weekAverage(observation.logObservation(dir, 10)), 10);
});
