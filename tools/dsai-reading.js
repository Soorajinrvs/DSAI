'use strict';

/* Reading progress (web v119, BACKLOG 132): "read 30 pages". */

const fs = require('node:fs');
const path = require('node:path');

function readingPath(learningDir) {
  return path.join(learningDir, 'reading.json');
}

function loadReading(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(readingPath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, pages] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(pages)) {
        clean[date] = Math.max(0, Math.min(5000, pages));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveReading(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = readingPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addPages(learningDir, pages, now = new Date()) {
  const days = loadReading(learningDir);
  const key = todayKey(now);
  days[key] = Math.max(0, Math.min(5000, (days[key] || 0) + pages));
  saveReading(learningDir, days);
  return days[key];
}

function weekTotal(days, now = new Date()) {
  let total = 0;
  for (let i = 0; i < 7; i += 1) {
    total += days[todayKey(new Date(now.getTime() - i * 86400000))] || 0;
  }
  return total;
}

function parseReadingRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my reading|reading this week|pages read)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^(?:i\s+)?read\s+(\d{1,4})\s+pages[.!?]?$/i);
  if (match) return { action: 'add', pages: Number(match[1]) };
  return null;
}

module.exports = {
  readingPath, loadReading, saveReading, todayKey, addPages,
  weekTotal, parseReadingRequest
};
