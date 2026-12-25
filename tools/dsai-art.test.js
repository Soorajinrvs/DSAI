'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const art = require('./dsai-art');

test('art log scores (v342)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-art-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(art.parseArtRequest('art 9/10'),
    { action: 'log', score: 9 });
  assert.equal(art.weekAverage(art.logArt(dir, 10)), 10);
});
