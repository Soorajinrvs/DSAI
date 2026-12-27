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
const { readJsonStore } = require('./dsai-store');

const MAX_REMINDERS = 100;

function remindersPath(learningDir) {
  return path.join(learningDir, 'reminders.json');
}

function loadReminders(learningDir) {
  try {
    const parsed = readJsonStore(remindersPath(learningDir), {});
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
    // Calendar arithmetic, not fixed milliseconds, so an 8am daily
    // reminder stays 8am across daylight-saving changes.
    const stepDays = found.repeat === 'daily' ? 1 : 7;
    const next = new Date(found.dueAt);
    while (next.getTime() <= now.getTime()) next.setDate(next.getDate() + stepDays);
    found.dueAt = next.toISOString();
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
  day: 86400000, days: 86400000,
  week: 604800000, weeks: 604800000
};

const WEEKDAYS = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6
};

function weekdayIn(text) {
  const match = text.match(/\b(?:next\s+|on\s+|every\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
  return match ? WEEKDAYS[match[1].toLowerCase()] : null;
}

/* Move `due` to the next occurrence of `weekday` (today counts
   only if the time is still ahead; "next <day>" on that same day
   means the week after when the time has passed). */
function rollToWeekday(due, weekday, now) {
  let add = (weekday - due.getDay() + 7) % 7;
  if (add === 0 && due.getTime() <= now.getTime()) add = 7;
  due.setDate(due.getDate() + add);
  return due;
}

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
  const weekday = weekdayIn(text);
  if (weekday !== null) return rollToWeekday(due, weekday, now);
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
      /^what reminders? (?:do i have|have i got)[.!?]?$/i.test(value) ||
      /^my reminders?[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  const cancel = value.match(/^(?:cancel|delete|remove)\s+(?:my\s+)?reminder\s+(\d+)[.!?]?$/i);
  if (cancel) return { action: 'cancel', index: Number(cancel[1]) };

  const everyWeekday = /\bevery\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i.test(value);
  const repeatMatch = value.match(/\bevery\s+(day|daily|week|weekly)\b/i) ||
    value.match(/\b(daily|weekly)\b/i);
  const repeat = everyWeekday ? 'weekly'
    : repeatMatch
      ? (/week/i.test(repeatMatch[1]) ? 'weekly' : 'daily')
      : null;
  const isTimer = /\b(timer|countdown)\b/i.test(value);
  const isReminder = /\bremind(?:er)?\b/i.test(value);
  if (!isTimer && !isReminder) return null;

  const relative = value.match(/\bin\s+(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?)\b/i) ||
    (isTimer && value.match(/\b(?:for\s+)?(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/i));
  let dueAt = null;
  const wordRelative = value.match(/\bin\s+(half an hour|an hour|a minute|an minute)\b/i);
  if (wordRelative) {
    const ms = /half/i.test(wordRelative[1]) ? 1800000
      : /hour/i.test(wordRelative[1]) ? 3600000 : 60000;
    dueAt = new Date(now.getTime() + ms);
  } else if (relative) {
    const amount = Number(relative[1]);
    if (!(amount > 0) || amount > 100000) return null;
    dueAt = new Date(now.getTime() + amount * UNIT_MS[relative[2].toLowerCase()]);
  } else {
    dueAt = parseClock(value, now);
    if (!dueAt && isReminder) {
      /* Named day but no clock time: sensible 9am default rather
         than falling through to the model, which may claim it
         set a reminder it cannot set. */
      const weekday = weekdayIn(value);
      if (weekday !== null || /\btomorrow\b/i.test(value)) {
        dueAt = new Date(now);
        dueAt.setHours(9, 0, 0, 0);
        if (weekday !== null) rollToWeekday(dueAt, weekday, now);
        else dueAt.setDate(dueAt.getDate() + 1);
      }
    }
  }
  if (!dueAt) return null;

  let label = value
    .replace(/\bevery\s+(day|daily|week|weekly|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i, '')
    .replace(/\b(daily|weekly)\b/i, '')
    .replace(/\b(?:next|on)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i, '')
    .replace(/\bin\s+(half an hour|an hour|a minute)\b/i, '')
    .replace(/^(please\s+)?(set\s+)?(a\s+)?(timer|countdown|reminder)\b/i, '')
    .replace(/^remind me\b/i, '')
    .replace(/\bin\s+\d+(?:\.\d+)?\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?)\b/i, '')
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
