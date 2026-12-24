'use strict';

/* Savings goal (web v116, BACKLOG 130). */

const fs = require('node:fs');
const path = require('node:path');

function savingsPath(learningDir) {
  return path.join(learningDir, 'savings.json');
}

function loadSavings(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(savingsPath(learningDir), 'utf8'));
    if (parsed && Number.isFinite(parsed.goal) && Number.isFinite(parsed.saved)) {
      return {
        name: String(parsed.name || 'Savings').slice(0, 60),
        goal: Math.max(0, parsed.goal),
        saved: Math.max(0, parsed.saved)
      };
    }
  } catch { /* none yet */ }
  return null;
}

function saveSavings(learningDir, savings) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = savingsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(savings, null, 2));
  fs.renameSync(temp, target);
}

function formatSavings(savings) {
  if (!savings) {
    return 'No savings goal yet. Try "savings goal $1000 for a bike", then "saved $50".';
  }
  const pct = savings.goal > 0
    ? Math.min(100, Math.round(savings.saved / savings.goal * 100)) : 100;
  const left = Math.max(0, savings.goal - savings.saved);
  return `${savings.name}: $${savings.saved.toFixed(2)} of $${savings.goal.toFixed(2)} ` +
    `(${pct}%). $${left.toFixed(2)} to go.`;
}

function loadBudget(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(
      path.join(learningDir, 'budget.json'), 'utf8'));
    return Number.isFinite(parsed.monthly) ? parsed.monthly : null;
  } catch {
    return null;
  }
}

function saveBudget(learningDir, monthly) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = path.join(learningDir, 'budget.json');
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ monthly }, null, 2));
  fs.renameSync(temp, target);
}

function parseSavingsRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(my savings|savings progress|savings)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  let match = value.match(/^savings goal\s+\$?([\d,]+(?:\.\d{1,2})?)(?:\s+for\s+(.+?))?[.!?]?$/i);
  if (match) {
    return {
      action: 'goal',
      goal: Number(match[1].replace(/,/g, '')),
      name: match[2] ? match[2].trim() : 'Savings'
    };
  }
  match = value.match(/^budget\s+\$?([\d,]+(?:\.\d{1,2})?)(?:\s*(?:per month|monthly|\/month))?[.!?]?$/i);
  if (match) {
    return { action: 'budget', monthly: Number(match[1].replace(/,/g, '')) };
  }
  match = value.match(/^saved\s+\$?([\d,]+(?:\.\d{1,2})?)[.!?]?$/i);
  if (match) {
    return { action: 'add', amount: Number(match[1].replace(/,/g, '')) };
  }
  return null;
}

module.exports = {
  savingsPath, loadSavings, saveSavings, formatSavings, parseSavingsRequest,
  loadBudget, saveBudget
};
