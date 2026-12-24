'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const lent = require('./dsai-lent');

test('lent items tracking (v165)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-lent-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(lent.parseLentRequest('lent my drill to Alex'),
    { action: 'add', item: 'drill', who: 'Alex' });
  lent.addLent(dir, 'drill', 'Alex');
  assert.match(lent.formatLent(lent.loadLent(dir)), /drill → Alex/);
});

test('lent does not hijack idioms (v172 audit)', () => {
  assert.equal(lent.parseLentRequest('lent an ear to the story'), null);
});
