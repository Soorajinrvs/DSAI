'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const nutrition = require('./dsai-nutrition');

test('nutrition log scores (v329)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-nutrition-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(nutrition.parseNutritionRequest('nutrition 9/10'),
    { action: 'log', score: 9 });
  assert.equal(nutrition.weekAverage(nutrition.logNutrition(dir, 10)), 10);
});
