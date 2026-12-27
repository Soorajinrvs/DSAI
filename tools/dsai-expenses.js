'use strict';

/*
 * Simple expense tracker (web v95, BACKLOG 112): "spent $12 on
 * lunch", "expenses this month". Local store, exact maths.
 */

const fs = require('node:fs');
const path = require('node:path');
const { readJsonStore } = require('./dsai-store');

function expensesPath(learningDir) {
  return path.join(learningDir, 'expenses.json');
}

function loadExpenses(learningDir) {
  try {
    const parsed = readJsonStore(expensesPath(learningDir), {});
    const list = Array.isArray(parsed.expenses) ? parsed.expenses : [];
    return list
      .filter((e) => e && typeof e.amount === 'number' && e.amount !== 0 &&
        typeof e.label === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''))
      .map((e) => ({ amount: e.amount, label: e.label.slice(0, 80), date: e.date }))
      .slice(-1000);
  } catch {
    return [];
  }
}

function saveExpenses(learningDir, expenses) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = expensesPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ expenses }, null, 2));
  fs.renameSync(temp, target);
}

function addExpense(learningDir, amount, label, now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const entry = {
    amount: Math.round(amount * 100) / 100,
    label: label.slice(0, 80),
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  };
  const list = loadExpenses(learningDir);
  list.push(entry);
  saveExpenses(learningDir, list);
  return entry;
}

function money(amount) {
  return `$${amount.toLocaleString('en-AU', {
    minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function monthSummary(expenses, now = new Date()) {
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = expenses.filter((e) => e.date.startsWith(prefix));
  const total = month.reduce((sum, e) => sum + e.amount, 0);
  if (!month.length) return 'No expenses recorded this month. Try "spent $12 on lunch".';
  const byLabel = new Map();
  for (const e of month) byLabel.set(e.label, (byLabel.get(e.label) || 0) + e.amount);
  const top = [...byLabel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return [
    `Expenses this month: ${money(total)} across ${month.length} entries.`,
    ...top.map(([label, sum]) => `- ${label}: ${money(sum)}`)
  ].join('\n');
}

function allTimeSummary(expenses) {
  if (!expenses.length) return 'No expenses recorded yet.';
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const byLabel = new Map();
  for (const e of expenses) {
    byLabel.set(e.label, (byLabel.get(e.label) || 0) + e.amount);
  }
  const top = [...byLabel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return [
    `All-time expenses: ${money(total)} across ${expenses.length} entries.`,
    ...top.map(([label, sum]) => `- ${label}: ${money(sum)}`)
  ].join('\n');
}

function parseExpenseRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(expenses|expenses this month|how much have i spent( this month)?)[.!?]?$/i.test(value)) {
    return { action: 'summary' };
  }
  if (/^(all expenses|expenses all time|total spent)[.!?]?$/i.test(value)) {
    return { action: 'all' };
  }
  if (/^(net balance|balance this month|my balance)[.!?]?$/i.test(value)) {
    return { action: 'balance' };
  }
  const income = value.match(/^(?:i\s+)?(?:earned|received|income)\s+\$?([\d,]+(?:\.\d{1,2})?)(?:\s+from\s+(.+?))?[.!?]?$/i);
  if (income) {
    const amount = Number(income[1].replace(/,/g, ''));
    if (amount > 0 && amount < 1000000) {
      return { action: 'income', amount, label: (income[2] || 'income').trim() };
    }
  }
  const match = value.match(/^(?:i\s+)?spent\s+\$?([\d,]+(?:\.\d{1,2})?)\s+on\s+(.+?)[.!?]?$/i);
  if (match) {
    const amount = Number(match[1].replace(/,/g, ''));
    if (amount > 0 && amount < 1000000) {
      return { action: 'add', amount, label: match[2].trim() };
    }
  }
  return null;
}

module.exports = {
  expensesPath, loadExpenses, saveExpenses, addExpense,
  money, monthSummary, allTimeSummary, parseExpenseRequest
};
