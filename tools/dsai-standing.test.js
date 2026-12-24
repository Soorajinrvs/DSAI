'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const standing = require('./dsai-standing');

test('standing instructions persist, prompt line, clear', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-standing-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(standing.standingPromptLine(dir), '');
  standing.addStanding(dir, 'use Australian spelling');
  standing.addStanding(dir, 'use Australian spelling');
  assert.equal(standing.loadStanding(dir).length, 1);
  assert.match(standing.standingPromptLine(dir), /Australian spelling/);
  assert.equal(standing.clearStanding(dir, 1), 'use Australian spelling');
  assert.equal(standing.loadStanding(dir).length, 0);
});

test('parse standing commands only', () => {
  assert.deepEqual(standing.parseStandingRequest('standing instruction: use Australian spelling'),
    { action: 'add', text: 'use Australian spelling' });
  assert.deepEqual(standing.parseStandingRequest('from now on always answer in bullet points'),
    { action: 'add', text: 'answer in bullet points' });
  assert.equal(standing.parseStandingRequest('always check the weather'), null);
  assert.deepEqual(standing.parseStandingRequest('standing instructions'), { action: 'list' });
});
