'use strict';

/* Steps log (web v118, BACKLOG 131): "walked 8000 steps". */

const fs = require('node:fs');
const path = require('node:path');

function stepsPath(learningDir) {
  return path.join(learningDir, 'steps.json');
}

function loadSteps(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(stepsPath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, count] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(count)) {
        clean[date] = Math.max(0, Math.min(200000, count));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveSteps(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = stepsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addSteps(learningDir, steps, now = new Date()) {
  const days = loadSteps(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(200000, (days[key] || 0) + steps));
  saveSteps(learningDir, days);
  return days[key];
}

function parseStepsRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my steps|steps today|how many steps( today)?)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^(?:i\s+)?(?:walked|did)\s+([\d,]+)\s+steps[.!?]?$/i) ||
    value.match(/^steps\s+([\d,]+)[.!?]?$/i);
  if (match) {
    const steps = Number(match[1].replace(/,/g, ''));
    if (steps > 0 && steps <= 200000) return { action: 'add', steps };
  }
  return null;
}

module.exports = {
  stepsPath, loadSteps, saveSteps, todayKey, addSteps, parseStepsRequest
};
