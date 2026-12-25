'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const character_score = require('./dsai-character-score');

test('character-score log scores (v492)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-character-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(character_score.parseCharacterScoreRequest('character score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(character_score.weekAverage(character_score.logCharacterScore(dir, 10)), 10);
});
