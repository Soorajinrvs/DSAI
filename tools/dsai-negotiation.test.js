'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const negotiation = require('./dsai-negotiation');

test('negotiation log scores (v586)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-negotiation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(negotiation.parseNegotiationRequest('negotiation 9/10'),
    { action: 'log', score: 9 });
  assert.equal(negotiation.weekAverage(negotiation.logNegotiation(dir, 10)), 10);
});
