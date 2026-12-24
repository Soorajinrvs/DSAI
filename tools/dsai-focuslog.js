'use strict';

/* Focus minutes log (web v190, BACKLOG 182). */

const fs = require('node:fs');
const path = require('node:path');

function focusPath(learningDir) {
  return path.join(learningDir, 'focus.json');
}

function loadFocus(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(focusPath(learningDir), 'utf8'));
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

function saveFocus(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = focusPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addMinutes(learningDir, minutes, now = new Date()) {
  const days = loadFocus(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(1440, (days[key] || 0) + minutes));
  saveFocus(learningDir, days);
  return days[key];
}

function weekTotal(days, now = new Date()) {
  let total = 0;
  for (let i = 0; i < 7; i += 1) {
    total += days[todayKey(new Date(now.getTime() - i * 86400000))] || 0;
  }
  return total;
}

function parseFocusLogRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(focus time|my focus|focus this week)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:i\s+)?focused\s+(?:for\s+)?(\d{1,4})\s*(?:minutes?|mins?)[.!?]?$/i);
  if (match) return { action: 'add', minutes: Number(match[1]) };
  return null;
}

module.exports = {
  focusPath, loadFocus, saveFocus, todayKey, addMinutes, weekTotal,
  parseFocusLogRequest
};
