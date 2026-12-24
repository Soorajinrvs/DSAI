'use strict';

/* Weight log (web v115, BACKLOG 129): "weight 72.5 kg". */

const fs = require('node:fs');
const path = require('node:path');

function weightPath(learningDir) {
  return path.join(learningDir, 'weight.json');
}

function loadWeight(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(weightPath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, kg] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(kg)) {
        clean[date] = Math.max(20, Math.min(500, kg));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveWeight(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = weightPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function logWeight(learningDir, kg, now = new Date()) {
  const days = loadWeight(learningDir);
  days[todayKey(now)] = Math.round(kg * 10) / 10;
  saveWeight(learningDir, days);
  return days;
}

function trend(days) {
  const dates = Object.keys(days).sort();
  if (dates.length < 2) return null;
  const first = days[dates[0]];
  const last = days[dates[dates.length - 1]];
  return { first, last, change: Math.round((last - first) * 10) / 10, entries: dates.length };
}

function parseWeightRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my weight|weight trend|weight history)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^(?:my\s+)?weight(?:\s+is)?\s+(\d+(?:\.\d+)?)\s*(?:kg|kilos?)?[.!?]?$/i);
  if (match) {
    const kg = Number(match[1]);
    if (kg >= 20 && kg <= 500) return { action: 'log', kg };
  }
  return null;
}

module.exports = {
  weightPath, loadWeight, saveWeight, todayKey, logWeight, trend,
  parseWeightRequest
};
