'use strict';

/*
 * Reminders + timers (web v57, BACKLOG 74).
 *
 * "Remind me in 20 minutes to check the oven" is exactly the kind
 * of everyday task a personal AI must never fumble — and on a
 * modest PC it must not need a model call. Parsing and storage
 * are deterministic and local (reminders.json in the learning
 * dir); the page polls, announces due reminders in chat, and
 * uses a browser notification only if the user already allowed
 * notifications. Overdue reminders are shown honestly on return
 * instead of silently expiring.
 */

const fs = require('node:fs');
const path = require('node:path');

const MAX_REMINDERS = 100;

function remindersPath(learningDir) {
  return path.join(learningDir, 'reminders.json');
}

function loadReminders(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(remindersPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.reminders) ? parsed.reminders : [];
    return list
      .filter((r) => r && typeof r.id === 'string' && typeof r.text === 'string' &&
        typeof r.dueAt === 'string' && !Number.isNaN(Date.parse(r.dueAt)))
      .map((r) => ({ id: r.id, text: r.text.slice(0, 300), dueAt: r.dueAt, done: r.done === true, repeat: ['daily', 'weekly'].includes(r.repeat) ? r.repeat : null }))
      .slice(-MAX_REMINDERS);
  } catch {
    return [];
  }
}

function saveReminders(learningDir, reminders) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = remindersPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ reminders: reminders.slice(-MAX_REMINDERS) }, null, 2));
  fs.renameSync(temp, target);
}

function addReminder(learningDir, text, dueAt, repeat = null) {
  const reminders = loadReminders(learningDir);
  const reminder = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    text: String(text).replace(/\s+/g, ' ').trim().slice(0, 300),
    dueAt: new Date(dueAt).toISOString(),
    done: false,
    repeat: ['daily', 'weekly'].includes(repeat) ? repeat : null
  };
  reminders.push(reminder);
  saveReminders(learningDir, reminders);
  return reminder;
}

function finishReminder(learningDir, id, now = new Date()) {
  const reminders = loadReminders(learningDir);
  const found = reminders.find((r) => r.id === id);
  if (!found) return false;
  if (found.repeat) {
    // Recurring: roll to the next occurrence after now, stay open.
    const stepMs = found.repeat === 'daily' ? 86400000 : 7 * 86400000;
    let next = Date.parse(found.dueAt);
    while (next <= now.getTime()) next += stepMs;
    found.dueAt = new Date(next).toISOString();
    found.done = false;
  } else {
    found.done = true;
  }
  saveReminders(learningDir, reminders);
  return true;
}

function deleteReminder(learningDir, idOrIndex) {
  const reminders = loadReminders(learningDir);
  const open = reminders.filter((r) => !r.done)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  let target = reminders.find((r) => r.id === idOrIndex);
  if (!target && Number.isInteger(idOrIndex)) target = open[idOrIndex - 1];
  if (!target) return null;
  saveReminders(learningDir, reminders.filter((r) => r.id !== target.id));
  return target;
}

function openReminders(learningDir, now = new Date()) {
  return loadReminders(learningDir)
    .filter((r) => !r.done)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .map((r) => ({ ...r, overdue: Date.parse(r.dueAt) <= now.getTime() }));
}

const UNIT_MS = {
  second: 1000, seconds: 1000, sec: 1000, secs: 1000,
  minute: 60000, minutes: 60000, min: 60000, mins: 60000,
  hour: 3600000, hours: 3600000, hr: 3600000, hrs: 3600000,
  day: 86400000, days: 86400000
};

function parseClock(text, now) {
  const match = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i) ||
    text.match(/\bat\s+(\d{1,2}):(\d{2})\b/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = (match[3] || '').toLowerCase();
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return null;
  const due = new Date(now);
  due.setHours(hour, minute, 0, 0);
  if (/\btomorrow\b/i.test(text)) due.setDate(due.getDate() + 1);
  else if (due.getTime() <= now.getTime()) due.setDate(due.getDate() + 1);
  return due;
}

/*
 * Returns one of:
 * { action: 'add', text, dueAt } | { action: 'list' } |
 * { action: 'cancel', index } | null (not a reminder request).
 */
function parseReminderRequest(text, now = new Date()) {
  if (typeof text !== 'string' || text.length > 300) return null;
  const value = text.trim();
  if (/^(list|show|what are|what'?s on)\b.*\breminders?\b/i.test(value) ||
      /^my reminders?[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  const cancel = value.match(/^(?:cancel|delete|remove)\s+reminder\s+(\d+)[.!?]?$/i);
  if (cancel) return { action: 'cancel', index: Number(cancel[1]) };

  const repeatMatch = value.match(/\bevery\s+(day|daily|week|weekly)\b/i);
  const repeat = repeatMatch
    ? (/week/i.test(repeatMatch[1]) ? 'weekly' : 'daily')
    : null;
  const isTimer = /\b(timer|countdown)\b/i.test(value);
  const isReminder = /\bremind(?:er)?\b/i.test(value);
  if (!isTimer && !isReminder) return null;

  const relative = value.match(/\bin\s+(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)\b/i) ||
    (isTimer && value.match(/\b(?:for\s+)?(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/i));
  let dueAt = null;
  if (relative) {
    const amount = Number(relative[1]);
    if (!(amount > 0) || amount > 100000) return null;
    dueAt = new Date(now.getTime() + amount * UNIT_MS[relative[2].toLowerCase()]);
  } else {
    dueAt = parseClock(value, now);
  }
  if (!dueAt) return null;

  let label = value
    .replace(/\bevery\s+(day|daily|week|weekly)\b/i, '')
    .replace(/^(please\s+)?(set\s+)?(a\s+)?(timer|countdown|reminder)\b/i, '')
    .replace(/^remind me\b/i, '')
    .replace(/\bin\s+\d+(?:\.\d+)?\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)\b/i, '')
    .replace(/\bfor\s+\d+(?:\.\d+)?\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/i, '')
    .replace(/\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(am|pm)\b/i, '')
    .replace(/\bat\s+\d{1,2}:\d{2}\b/i, '')
    .replace(/\btomorrow\b/i, '')
    .replace(/^\s*(to|that)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!]+$/, '');
  if (!label) label = isTimer ? 'Timer finished' : 'Reminder';
  return { action: 'add', text: label, dueAt: dueAt.toISOString(), repeat };
}

/*
 * Focus timer (web v73): Pomodoro-style cycles on the reminder
 * engine. "focus 25" / "pomodoro" starts a work block announced
 * in chat when done; "break 5" starts the break; "stop focus"
 * cancels pending focus reminders.
 */
function parseFocusRequest(text) {
  if (typeof text !== 'string' || text.length > 80) return null;
  const value = text.trim();
  if (/^stop focus[.!?]?$/i.test(value)) return { action: 'stop' };
  let match = value.match(/^(?:focus|pomodoro)(?:\s+(?:for\s+)?(\d+)\s*(?:minutes?|mins?)?)?[.!?]?$/i);
  if (match) return { action: 'focus', minutes: match[1] ? Number(match[1]) : 25 };
  match = value.match(/^break(?:\s+(?:for\s+)?(\d+)\s*(?:minutes?|mins?)?)?[.!?]?$/i);
  if (match) return { action: 'break', minutes: match[1] ? Number(match[1]) : 5 };
  return null;
}

function formatDue(reminder, now = new Date()) {
  const due = new Date(reminder.dueAt);
  const mins = Math.round((due.getTime() - now.getTime()) / 60000);
  const when = due.toLocaleString(undefined, {
    weekday: 'short', hour: 'numeric', minute: '2-digit'
  });
  if (mins < 0) return `${when} (overdue)`;
  if (mins === 0) return `${when} (now)`;
  if (mins < 60) return `${when} (in ${mins} min)`;
  return when;
}

function formatReminderList(reminders, now = new Date()) {
  if (!reminders.length) return 'No reminders set. Try "remind me in 20 minutes to check the oven".';
  const lines = reminders.map((r, i) => `${i + 1}. ${r.text} — ${formatDue(r, now)}${r.repeat ? ` (repeats ${r.repeat})` : ''}`);
  return `Your reminders:\n${lines.join('\n')}\nSay "cancel reminder N" to remove one.`;
}

module.exports = {
  MAX_REMINDERS,
  remindersPath,
  loadReminders,
  addReminder,
  finishReminder,
  deleteReminder,
  openReminders,
  parseReminderRequest,
  parseFocusRequest,
  formatDue,
  formatReminderList
};
