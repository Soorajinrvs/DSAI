'use strict';

/* Debts (web v164, BACKLOG 165): who owes whom, settled tracking. */

const fs = require('node:fs');
const path = require('node:path');

function debtsPath(learningDir) {
  return path.join(learningDir, 'debts.json');
}

function loadDebts(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(debtsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.debts) ? parsed.debts : [];
    return list
      .filter((d) => d && typeof d.who === 'string' && Number.isFinite(d.amount))
      .map((d) => ({
        who: d.who.slice(0, 60),
        amount: Math.round(d.amount * 100) / 100,
        settled: d.settled === true
      }))
      .slice(0, 200);
  } catch {
    return [];
  }
}

function saveDebts(learningDir, debts) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = debtsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ debts }, null, 2));
  fs.renameSync(temp, target);
}

function addDebt(learningDir, who, amount) {
  const debts = loadDebts(learningDir);
  debts.push({ who: who.slice(0, 60), amount, settled: false });
  saveDebts(learningDir, debts);
  return debts;
}

function formatDebts(debts) {
  const open = debts.filter((d) => !d.settled);
  if (!open.length) return 'No open debts. Try "Alex owes me $20".';
  const lines = open.map((d) => d.amount >= 0
    ? `- ${d.who} owes you $${d.amount.toFixed(2)}`
    : `- You owe ${d.who} $${Math.abs(d.amount).toFixed(2)}`);
  return `Debts:\n${lines.join('\n')}`;
}

function parseDebtRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my debts|debts|who owes me)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  let match = value.match(/^(.+?) owes me \$?([\d,]+(?:\.\d{1,2})?)[.!?]?$/i);
  if (match) {
    return { action: 'add', who: match[1].trim(), amount: Number(match[2].replace(/,/g, '')) };
  }
  match = value.match(/^i owe (.+?) \$?([\d,]+(?:\.\d{1,2})?)[.!?]?$/i);
  if (match) {
    return { action: 'add', who: match[1].trim(), amount: -Number(match[2].replace(/,/g, '')) };
  }
  match = value.match(/^(.+?) (?:paid me back|settled)[.!?]?$/i);
  if (match) return { action: 'settle', who: match[1].trim() };
  return null;
}

module.exports = {
  debtsPath, loadDebts, saveDebts, addDebt, formatDebts, parseDebtRequest
};
