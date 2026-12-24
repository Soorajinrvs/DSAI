'use strict';

/* Fuel log (web v125, BACKLOG 137): "fuel $60 for 40 litres". */

const fs = require('node:fs');
const path = require('node:path');

function fuelPath(learningDir) {
  return path.join(learningDir, 'fuel.json');
}

function loadFuel(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(fuelPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.entries) ? parsed.entries : [];
    return list
      .filter((e) => e && Number.isFinite(e.cost) && Number.isFinite(e.litres) &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''))
      .map((e) => ({ cost: e.cost, litres: e.litres, date: e.date }))
      .slice(-500);
  } catch {
    return [];
  }
}

function saveFuel(learningDir, entries) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = fuelPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ entries }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addFuel(learningDir, cost, litres, now = new Date()) {
  const entries = loadFuel(learningDir);
  entries.push({ cost, litres, date: todayKey(now) });
  saveFuel(learningDir, entries);
  return entries;
}

function monthSummary(entries, now = new Date()) {
  const prefix = todayKey(now).slice(0, 7);
  const month = entries.filter((e) => e.date.startsWith(prefix));
  if (!month.length) return null;
  const cost = month.reduce((sum, e) => sum + e.cost, 0);
  const litres = month.reduce((sum, e) => sum + e.litres, 0);
  return { cost, litres, fills: month.length };
}

function parseFuelRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my fuel|fuel this month|fuel log)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^fuel\s+\$?([\d,]+(?:\.\d{1,2})?)\s+for\s+([\d.]+)\s*(?:litres?|liters?|l)[.!?]?$/i);
  if (match) {
    return {
      action: 'add',
      cost: Number(match[1].replace(/,/g, '')),
      litres: Number(match[2])
    };
  }
  return null;
}

module.exports = {
  fuelPath, loadFuel, saveFuel, todayKey, addFuel, monthSummary,
  parseFuelRequest
};
