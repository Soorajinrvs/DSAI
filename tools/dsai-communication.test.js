'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const communication = require('./dsai-communication');

test('communication log scores (v335)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-communication-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(communication.parseCommunicationRequest('communication 9/10'),
    { action: 'log', score: 9 });
  assert.equal(communication.weekAverage(communication.logCommunication(dir, 10)), 10);
});
