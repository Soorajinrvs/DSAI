'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const inquiry = require('./dsai-inquiry');

test('inquiry log scores (v509)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-inquiry-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(inquiry.parseInquiryRequest('inquiry 9/10'),
    { action: 'log', score: 9 });
  assert.equal(inquiry.weekAverage(inquiry.logInquiry(dir, 10)), 10);
});
