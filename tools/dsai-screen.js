'use strict';

/* Screen time log (web v191, BACKLOG 183). */

const fs = require('node:fs');
const path = require('node:path');

function screenPath(learningDir) {
  return path.join(learningDir, 'screen.json');
}

function loadScreen(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(screenPath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, minutes] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(minutes)) {
        clean[date] = Math.max(0, Math.min(1440, minutes));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveScreen(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = screenPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addMinutes(learningDir, minutes, now = new Date()) {
  const days = loadScreen(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(1440, (days[key] || 0) + minutes));
  saveScreen(learningDir, days);
  return days[key];
}

function weekTotal(days, now = new Date()) {
  let total = 0;
  for (let i = 0; i < 7; i += 1) {
    total += days[todayKey(new Date(now.getTime() - i * 86400000))] || 0;
  }
  return total;
}

function parseScreenRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(screen time|my screen time)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^screen time\s+(\d{1,4})\s*(?:minutes?|mins?)[.!?]?$/i);
  if (match) return { action: 'add', minutes: Number(match[1]) };
  return null;
}

module.exports = {
  screenPath, loadScreen, saveScreen, todayKey, addMinutes, weekTotal,
  parseScreenRequest
};
