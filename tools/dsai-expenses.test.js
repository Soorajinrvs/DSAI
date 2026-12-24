'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const expenses = require('./dsai-expenses');

test('expenses record and summarise (v95)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-expenses-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(expenses.parseExpenseRequest('spent $12.50 on lunch'),
    { action: 'add', amount: 12.5, label: 'lunch' });
  assert.equal(expenses.parseExpenseRequest('I spent time on lunch'), null);
  expenses.addExpense(dir, 12.5, 'lunch');
  expenses.addExpense(dir, 7.5, 'lunch');
  assert.match(expenses.monthSummary(expenses.loadExpenses(dir)),
    /\$20\.00 across 2 entries/);
});

test('all-time expense summary (v158)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-expenses-test2-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  expenses.addExpense(dir, 10, 'lunch');
  assert.match(expenses.allTimeSummary(expenses.loadExpenses(dir)), /All-time/);
  assert.deepEqual(expenses.parseExpenseRequest('all expenses'), { action: 'all' });
});

test('income recorded as negative expense (v159)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-expenses-test3-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(expenses.parseExpenseRequest('earned $500 from tutoring'),
    { action: 'income', amount: 500, label: 'tutoring' });
  expenses.addExpense(dir, -500, 'income: tutoring');
  assert.equal(expenses.loadExpenses(dir).length, 1);
});
