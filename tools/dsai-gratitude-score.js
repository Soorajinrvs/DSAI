'use strict';

/* Gratitude score log (web v212, BACKLOG 195): "mood 7/10" or "feeling good". */

const fs = require('node:fs');
const path = require('node:path');

const WORDS = {
  awful: 1, terrible: 2, bad: 3, low: 3, meh: 5, okay: 5, ok: 5,
  fine: 6, good: 7, great: 8, happy: 8, excellent: 9, amazing: 10
};

function gratitudeScorePath(learningDir) {
  return path.join(learningDir, 'gratitude-score.json');
}

function loadGratitudeScore(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(gratitudeScorePath(learningDir), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, score] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(score)) {
        clean[date] = Math.max(1, Math.min(10, score));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveGratitudeScore(learningDir, days) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = gratitudeScorePath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ days }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function logGratitudeScore(learningDir, score, now = new Date()) {
  const days = loadGratitudeScore(learningDir);
  days[todayKey(now)] = score;
  saveGratitudeScore(learningDir, days);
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

function parseGratitudeScoreRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my gratitude score|gratitude score this week)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  let match = value.match(/^gratitude score\s+(\d{1,2})(?:\s*\/\s*10)?[.!?]?$/i);
  if (match) {
    const score = Number(match[1]);
    if (score >= 1 && score <= 10) return { action: 'log', score };
    return null;
  }
  match = value.match(/^gratitude score\s+(awful|terrible|bad|low|meh|okay|ok|fine|good|great|happy|excellent|amazing)[.!?]?$/i);
  if (match) return { action: 'log', score: WORDS[match[1].toLowerCase()] };
  return null;
}

module.exports = {
  gratitudeScorePath, loadGratitudeScore, saveGratitudeScore, todayKey, logGratitudeScore, weekAverage,
  parseGratitudeScoreRequest
};
