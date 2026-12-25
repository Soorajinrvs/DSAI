'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const connection = require('./dsai-connection');

test('connection log scores (v236)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-connection-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(connection.parseConnectionRequest('connection 8/10'),
    { action: 'log', score: 8 });
  assert.equal(
    connection.weekAverage(connection.logConnection(dir, 9)), 9);
});
