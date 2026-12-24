'use strict';

/*
 * Countdowns (web v88, BACKLOG 105): named dates with days-to-go,
 * shown in the daily briefing. Local store, deterministic.
 */

const fs = require('node:fs');
const path = require('node:path');

function countdownPath(learningDir) {
  return path.join(learningDir, 'countdowns.json');
}

function loadCountdowns(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(countdownPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.countdowns) ? parsed.countdowns : [];
    return list
      .filter((c) => c && typeof c.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.date || ''))
      .map((c) => ({ name: c.name.slice(0, 80), date: c.date, annual: c.annual === true }))
      .slice(0, 50);
  } catch {
    return [];
  }
}

function saveCountdowns(learningDir, countdowns) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = countdownPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ countdowns }, null, 2));
  fs.renameSync(temp, target);
}

function daysUntil(dateText, now = new Date()) {
  const [y, m, d] = dateText.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

function parseDateInput(text) {
  const value = String(text).trim();
  let match = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    return `${match[1]}-${String(match[2]).padStart(2, '0')}-${String(match[3]).padStart(2, '0')}`;
  }
  match = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/); // AU d/m/yyyy
  if (match) {
    return `${match[3]}-${String(match[2]).padStart(2, '0')}-${String(match[1]).padStart(2, '0')}`;
  }
  return null;
}

function addCountdown(learningDir, name, date, annual = false) {
  const list = loadCountdowns(learningDir)
    .filter((c) => c.name.toLowerCase() !== name.toLowerCase());
  list.push({ name: name.slice(0, 80), date, annual: annual === true });
  saveCountdowns(learningDir, list);
  return { name, date, annual: annual === true };
}

// Annual dates (birthdays) roll to next year once passed.
function effectiveDate(countdown, now = new Date()) {
  if (!countdown.annual) return countdown.date;
  const [, m, d] = countdown.date.split('-').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  let candidate = `${now.getFullYear()}-${pad(m)}-${pad(d)}`;
  if (daysUntil(candidate, now) < 0) {
    candidate = `${now.getFullYear() + 1}-${pad(m)}-${pad(d)}`;
  }
  return candidate;
}

function formatCountdowns(countdowns, now = new Date()) {
  if (!countdowns.length) {
    return 'No countdowns. Try "add countdown Trip 15/01/2027".';
  }
  const sorted = [...countdowns].sort((a, b) =>
    effectiveDate(a, now).localeCompare(effectiveDate(b, now)));
  const lines = sorted.map((c) => {
    const days = daysUntil(effectiveDate(c, now), now);
    const when = days === 0 ? 'today' : days === 1 ? 'tomorrow'
      : days > 1 ? `in ${days} days` : `${-days} days ago`;
    return `- ${c.name}: ${when} (${effectiveDate(c, now)}${c.annual ? ', yearly' : ''})`;
  });
  return `Countdowns:\n${lines.join('\n')}`;
}

function parseCountdownRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(countdowns|list countdowns|my countdowns)[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  let match = value.match(/^delete countdown\s+(.+?)[.!?]?$/i);
  if (match) return { action: 'delete', name: match[1].trim() };
  match = value.match(/^(.+?)'?s birthday is\s+(\d{1,2}[/-]\d{1,2}(?:[/-]\d{4})?)[.!?]?$/i);
  if (match) {
    const parts = match[2].split(/[/-]/).map(Number);
    const year = parts.length === 3 ? parts[2] : 2000;
    const pad = (n) => String(n).padStart(2, '0');
    return {
      action: 'add',
      name: `${match[1].trim()} birthday`,
      date: `${year}-${pad(parts[1])}-${pad(parts[0])}`,
      annual: true
    };
  }
  match = value.match(/^(?:add\s+)?countdown\s+(.+?)\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})(\s+(?:every year|yearly|annual))?[.!?]?$/i);
  if (match) {
    const date = parseDateInput(match[2]);
    if (date) return { action: 'add', name: match[1].trim(), date, annual: Boolean(match[3]) };
  }
  return null;
}

module.exports = {
  countdownPath, loadCountdowns, saveCountdowns, daysUntil,
  parseDateInput, addCountdown, formatCountdowns, parseCountdownRequest, effectiveDate
};
