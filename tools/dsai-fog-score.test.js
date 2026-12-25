'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const fog_score = require('./dsai-fog-score');

test('fog-score log scores (v658)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-fog-score-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(fog_score.parseFogScoreRequest('fog score 9/10'),
    { action: 'log', score: 9 });
  assert.equal(fog_score.weekAverage(fog_score.logFogScore(dir, 10)), 10);
});
