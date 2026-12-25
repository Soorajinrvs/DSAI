'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const music = require('./dsai-music');

test('music log scores (v341)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-music-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(music.parseMusicRequest('music 9/10'),
    { action: 'log', score: 9 });
  assert.equal(music.weekAverage(music.logMusic(dir, 10)), 10);
});
