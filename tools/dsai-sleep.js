'use strict';

/* Sleep log (web v104, BACKLOG 120): "slept 7.5 hours". */

const fs = require('node:fs');
const path = require('node:path');

function sleepPath(learningDir) {
  return path.join(learningDir, 'sleep.json');
}

function loadSleep(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(sleepPath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, hours] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(hours)) {
        clean[date] = Math.max(0, Math.min(24, hours));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveSleep(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = sleepPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function logSleep(learningDir, hours, now = new Date()) {
  const days = loadSleep(learningDir);
  days[todayKey(now)] = Math.round(hours * 10) / 10;
  saveSleep(learningDir, days);
  return days;
}

function weekAverage(days, now = new Date()) {
  const values = [];
  for (let i = 0; i < 7; i += 1) {
    const key = todayKey(new Date(now.getTime() - i * 86400000));
    if (days[key] != null) values.push(days[key]);
  }
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function parseSleepRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(how (much|well) did i sleep|sleep this week|my sleep)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^(?:i\s+)?slept\s+(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)[.!?]?$/i);
  if (match) {
    const hours = Number(match[1]);
    if (hours > 0 && hours <= 24) return { action: 'log', hours };
  }
  return null;
}

module.exports = {
  sleepPath, loadSleep, saveSleep, todayKey, logSleep, weekAverage,
  parseSleepRequest
};
