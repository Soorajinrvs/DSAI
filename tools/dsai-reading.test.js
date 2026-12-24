'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const reading = require('./dsai-reading');

test('reading progress accumulates (v119)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-reading-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(reading.parseReadingRequest('read 30 pages'),
    { action: 'add', pages: 30 });
  assert.equal(reading.addPages(dir, 30), 30);
  assert.equal(reading.weekTotal(reading.loadReading(dir)), 30);
});
