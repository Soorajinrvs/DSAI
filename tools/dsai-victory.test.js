'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const victory = require('./dsai-victory');

test('victory log scores (v419)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-victory-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(victory.parseVictoryRequest('victory 9/10'),
    { action: 'log', score: 9 });
  assert.equal(victory.weekAverage(victory.logVictory(dir, 10)), 10);
});
