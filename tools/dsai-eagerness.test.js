'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const eagerness = require('./dsai-eagerness');

test('eagerness log scores (v537)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-eagerness-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(eagerness.parseEagernessRequest('eagerness 9/10'),
    { action: 'log', score: 9 });
  assert.equal(eagerness.weekAverage(eagerness.logEagerness(dir, 10)), 10);
});
