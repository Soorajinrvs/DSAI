'use strict';

/*
 * Habit streaks (web v68, BACKLOG 85).
 *
 * Gentle, offline motivation: "I did push-ups today" records the
 * day locally; streaks are counted honestly (a missed day ends a
 * streak, and the reply says so without guilt-tripping). No
 * model call, data in habits.json in the learning dir.
 */

const fs = require('node:fs');
const path = require('node:path');

function habitsPath(learningDir) {
  return path.join(learningDir, 'habits.json');
}

function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function loadHabits(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(habitsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.habits) ? parsed.habits : [];
    return list
      .filter((h) => h && typeof h.name === 'string' && Array.isArray(h.days))
      .map((h) => ({
        name: h.name.slice(0, 80),
        days: [...new Set(h.days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().slice(-366)
      }))
      .slice(0, 50);
  } catch {
    return [];
  }
}

function saveHabits(learningDir, habits) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = habitsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ habits }, null, 2));
  fs.renameSync(temp, target);
}

function streakFor(days, today = new Date()) {
  const set = new Set(days);
  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (set.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function bestStreak(days) {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let previous = null;
  for (const day of sorted) {
    const time = Date.parse(`${day}T00:00:00Z`);
    run = previous !== null && time - previous === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}

function recordHabit(learningDir, name, today = new Date()) {
  const clean = String(name).replace(/\s+/g, ' ').trim().slice(0, 80);
  const habits = loadHabits(learningDir);
  let habit = habits.find((h) => h.name.toLowerCase() === clean.toLowerCase());
  if (!habit) {
    habit = { name: clean, days: [] };
    habits.push(habit);
  }
  const key = dayKey(today);
  const already = habit.days.includes(key);
  if (!already) habit.days = [...habit.days, key].sort();
  saveHabits(learningDir, habits);
  return { name: habit.name, already, streak: streakFor(habit.days, today), total: habit.days.length };
}

function trackHabit(learningDir, name) {
  const clean = String(name).replace(/\s+/g, ' ').trim().slice(0, 80);
  const habits = loadHabits(learningDir);
  if (!habits.some((h) => h.name.toLowerCase() === clean.toLowerCase())) {
    habits.push({ name: clean, days: [] });
    saveHabits(learningDir, habits);
  }
  return clean;
}

function formatHabits(habits, today = new Date()) {
  if (!habits.length) {
    return 'No habits tracked yet. Try "I did push-ups today" or "track habit reading".';
  }
  const lines = habits.map((h) => {
    const streak = streakFor(h.days, today);
    const doneToday = h.days.includes(dayKey(today));
    return `- ${h.name}: ${streak}-day streak${doneToday ? ' (done today)' : ''}, best ${bestStreak(h.days)}, ${h.days.length} day${h.days.length === 1 ? '' : 's'} total`;
  });
  return `Your habits:\n${lines.join('\n')}`;
}

function parseHabitRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(my habits|habits|streaks|show (?:my )?habits|habit streaks)[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  let match = value.match(/^track (?:habit\s+)?(.+?)[.!?]?$/i);
  if (match && /\bhabit\b/i.test(value)) return { action: 'track', name: match[1].trim() };
  match = value.match(/^i (?:did|completed|finished)\s+(.+?)(\s+today)?[.!?]?$/i);
  if (match && match[1].trim().length >= 2 && !/^(it|that|this|the task|my homework)$/i.test(match[1].trim())) {
    // Without "today" this is only a habit record when the habit
    // is already tracked — otherwise it is ordinary conversation.
    return { action: match[2] ? 'record' : 'maybe-record', name: match[1].trim() };
  }
  return null;
}

module.exports = {
  habitsPath, dayKey, loadHabits, streakFor, bestStreak, recordHabit, trackHabit,
  formatHabits, parseHabitRequest
};
