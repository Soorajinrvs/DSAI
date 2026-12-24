'use strict';

/* Bills (web v174, BACKLOG 172): "bill electricity $180 due 15/01/2027". */

const fs = require('node:fs');
const path = require('node:path');

function billsPath(learningDir) {
  return path.join(learningDir, 'bills.json');
}

function loadBills(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(billsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.bills) ? parsed.bills : [];
    return list
      .filter((b) => b && typeof b.name === 'string' && Number.isFinite(b.amount) &&
        /^\d{4}-\d{2}-\d{2}$/.test(b.due || ''))
      .map((b) => ({
        name: b.name.slice(0, 60),
        amount: Math.round(b.amount * 100) / 100,
        due: b.due,
        paid: b.paid === true
      }))
      .slice(0, 200);
  } catch {
    return [];
  }
}

function saveBills(learningDir, bills) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = billsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ bills }, null, 2));
  fs.renameSync(temp, target);
}

function addBill(learningDir, name, amount, due) {
  const bills = loadBills(learningDir);
  bills.push({ name: name.slice(0, 60), amount, due, paid: false });
  saveBills(learningDir, bills);
  return bills;
}

function formatBills(bills, now = new Date()) {
  const open = bills.filter((b) => !b.paid)
    .sort((a, b) => a.due.localeCompare(b.due));
  if (!open.length) {
    return 'No unpaid bills. Try "bill electricity $180 due 15/01/2027".';
  }
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const lines = open.map((b) => {
    const days = Math.round(
      (Date.parse(`${b.due}T00:00:00Z`) - today) / 86400000);
    const when = days < 0 ? `${-days} days overdue`
      : days === 0 ? 'due today' : `due in ${days} days`;
    return `- ${b.name}: $${b.amount.toFixed(2)} ${when} (${b.due})`;
  });
  const total = open.reduce((sum, b) => sum + b.amount, 0);
  return `Bills:\n${lines.join('\n')}\nTotal unpaid: **$${total.toFixed(2)}**.`;
}

function parseBillRequest(text) {
  if (typeof text !== 'string' || text.length > 140) return null;
  const value = text.trim();
  if (/^(my bills|bills|unpaid bills)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  let match = value.match(
    /^bill\s+(.+?)\s+\$?([\d,]+(?:\.\d{1,2})?)\s+due\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})[.!?]?$/i);
  if (match) {
    const parts = match[3].split(/[/-]/).map(Number);
    const pad = (n) => String(n).padStart(2, '0');
    const due = parts[0] > 31
      ? `${parts[0]}-${pad(parts[1])}-${pad(parts[2])}`
      : `${parts[2]}-${pad(parts[1])}-${pad(parts[0])}`;
    return {
      action: 'add',
      name: match[1].trim(),
      amount: Number(match[2].replace(/,/g, '')),
      due
    };
  }
  match = value.match(/^paid\s+(?:the\s+)?(.+?)\s+bill[.!?]?$/i);
  if (match) return { action: 'pay', name: match[1].trim() };
  return null;
}

module.exports = {
  billsPath, loadBills, saveBills, addBill, formatBills, parseBillRequest
};
