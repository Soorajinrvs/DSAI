'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const savings = require('./dsai-savings');

test('savings goal progress (v116)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-savings-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(savings.parseSavingsRequest('savings goal $1000 for a bike'),
    { action: 'goal', goal: 1000, name: 'a bike' });
  savings.saveSavings(dir, { name: 'a bike', goal: 1000, saved: 250 });
  assert.match(savings.formatSavings(savings.loadSavings(dir)), /25%/);
});

test('monthly budget store (v162)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-budget-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(savings.parseSavingsRequest('budget $800 per month'),
    { action: 'budget', monthly: 800 });
  savings.saveBudget(dir, 800);
  assert.equal(savings.loadBudget(dir), 800);
});
