'use strict';

/* Alcohol log (web v194, BACKLOG 185): drinks per day, local. */

const fs = require('node:fs');
const path = require('node:path');

function drinksPath(learningDir) {
  return path.join(learningDir, 'drinks.json');
}

function loadDrinks(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(drinksPath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, count] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(count)) {
        clean[date] = Math.max(0, Math.min(50, count));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveDrinks(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = drinksPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addDrink(learningDir, drinks = 1, now = new Date()) {
  const days = loadDrinks(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(50, (days[key] || 0) + drinks));
  saveDrinks(learningDir, days);
  return days[key];
}

function parseDrinkRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(drinks today|how many drinks( today)?)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:i\s+)?(?:had|drank)\s+(?:a|one|(\d+))\s+(?:drinks?|beers?|wines?)[.!?]?$/i);
  if (match) return { action: 'add', drinks: Number(match[1] || 1) };
  return null;
}

module.exports = {
  drinksPath, loadDrinks, saveDrinks, todayKey, addDrink, parseDrinkRequest
};
