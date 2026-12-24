'use strict';

/* Fruit and veg log (web v196, BACKLOG 186): serves per day, local. */

const fs = require('node:fs');
const path = require('node:path');

function servesPath(learningDir) {
  return path.join(learningDir, 'serves.json');
}

function loadServes(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(servesPath(learningDir), 'utf8'));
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

function saveServes(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = servesPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addServe(learningDir, serves = 1, now = new Date()) {
  const days = loadServes(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(50, (days[key] || 0) + serves));
  saveServes(learningDir, days);
  return days[key];
}

function parseServeRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(serves today|fruit and veg today)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:i\s+)?(?:had|ate)\s+(?:a|one|(\d+))\s+serves?\s+of\s+(?:fruit|veg|vegetables)[.!?]?$/i);
  if (match) return { action: 'add', serves: Number(match[1] || 1) };
  return null;
}

module.exports = {
  servesPath, loadServes, saveServes, todayKey, addServe, parseServeRequest
};
