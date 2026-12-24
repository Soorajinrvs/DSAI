'use strict';

/* Water tracker (web v102, BACKLOG 118): glasses per day, local. */

const fs = require('node:fs');
const path = require('node:path');

function waterPath(learningDir) {
  return path.join(learningDir, 'water.json');
}

function loadWater(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(waterPath(learningDir), 'utf8'));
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

function saveWater(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = waterPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addGlass(learningDir, glasses = 1, now = new Date()) {
  const days = loadWater(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(50, (days[key] || 0) + glasses));
  saveWater(learningDir, days);
  return days[key];
}

function parseWaterRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(how much water( have i (had|drunk))?( today)?|water today)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^(?:i\s+)?(?:drank|had)\s+(?:a|one|(\d+))\s+glass(?:es)?\s+of\s+water[.!?]?$/i) ||
    value.match(/^\+(\d+)\s+water[.!?]?$/i);
  if (match) {
    return { action: 'add', glasses: Number(match[1] || 1) };
  }
  return null;
}

module.exports = {
  waterPath, loadWater, saveWater, todayKey, addGlass, parseWaterRequest
};
