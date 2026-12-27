'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const reminders = require('./dsai-reminders');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-reminders-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const NOW = new Date('2026-12-24T10:00:00');

test('parses relative reminders and timers exactly', () => {
  const a = reminders.parseReminderRequest('remind me in 20 minutes to check the oven', NOW);
  assert.equal(a.action, 'add');
  assert.equal(a.text, 'check the oven');
  assert.equal(a.dueAt, new Date(NOW.getTime() + 20 * 60000).toISOString());
  const b = reminders.parseReminderRequest('remind me to call Sam in 2 hours', NOW);
  assert.equal(b.text, 'call Sam');
  assert.equal(b.dueAt, new Date(NOW.getTime() + 2 * 3600000).toISOString());
  const c = reminders.parseReminderRequest('set a timer for 5 minutes', NOW);
  assert.equal(c.text, 'Timer finished');
  assert.equal(c.dueAt, new Date(NOW.getTime() + 5 * 60000).toISOString());
});

test('parses clock reminders, tomorrow and next-day rollover', () => {
  const a = reminders.parseReminderRequest('remind me at 7:30pm to take the bins out', NOW);
  assert.equal(a.text, 'take the bins out');
  assert.equal(new Date(a.dueAt).getHours(), 19);
  assert.equal(new Date(a.dueAt).getMinutes(), 30);
  const past = reminders.parseReminderRequest('remind me at 9am to stretch', NOW);
  assert.ok(new Date(past.dueAt) > NOW, 'past clock time rolls to tomorrow');
  const tomorrow = reminders.parseReminderRequest('remind me tomorrow at 9am to stretch', NOW);
  assert.equal(new Date(tomorrow.dueAt).getDate(), 25);
});

test('list/cancel parse; normal chat is not hijacked', () => {
  assert.deepEqual(reminders.parseReminderRequest('list reminders', NOW), { action: 'list' });
  assert.deepEqual(reminders.parseReminderRequest('cancel reminder 2', NOW), { action: 'cancel', index: 2 });
  assert.equal(reminders.parseReminderRequest('what is a reminder?', NOW), null);
  assert.equal(reminders.parseReminderRequest('remind me about the meeting sometime', NOW), null);
  assert.equal(reminders.parseReminderRequest('hello', NOW), null);
});

test('store: add, overdue honesty, finish, delete by number', (t) => {
  const dir = tempDir(t);
  const soon = reminders.addReminder(dir, 'soon thing', new Date(NOW.getTime() + 60000));
  reminders.addReminder(dir, 'late thing', new Date(NOW.getTime() - 60000));
  const open = reminders.openReminders(dir, NOW);
  assert.equal(open.length, 2);
  assert.equal(open[0].text, 'late thing');
  assert.equal(open[0].overdue, true);
  assert.match(reminders.formatReminderList(open, NOW), /overdue/);
  assert.equal(reminders.finishReminder(dir, open[0].id), true);
  assert.equal(reminders.openReminders(dir, NOW).length, 1);
  const removed = reminders.deleteReminder(dir, 1);
  assert.equal(removed.id, soon.id);
  assert.equal(reminders.openReminders(dir, NOW).length, 0);
  assert.match(reminders.formatReminderList([], NOW), /No reminders/);
});

test('focus timer parse (v73)', () => {
  assert.deepEqual(reminders.parseFocusRequest('pomodoro'), { action: 'focus', minutes: 25 });
  assert.deepEqual(reminders.parseFocusRequest('focus 50 minutes'), { action: 'focus', minutes: 50 });
  assert.deepEqual(reminders.parseFocusRequest('break'), { action: 'break', minutes: 5 });
  assert.deepEqual(reminders.parseFocusRequest('stop focus'), { action: 'stop' });
  assert.equal(reminders.parseFocusRequest('focus on the report'), null);
});

test('recurring reminders reschedule after finishing (v92)', (t) => {
  const dir = tempDir(t);
  const parsed = reminders.parseReminderRequest(
    'remind me every day at 8am to take vitamins', NOW);
  assert.equal(parsed.repeat, 'daily');
  assert.equal(parsed.text, 'take vitamins');
  const added = reminders.addReminder(dir, 'vitamins',
    new Date(NOW.getTime() - 60000), 'daily');
  reminders.finishReminder(dir, added.id, NOW);
  const open = reminders.openReminders(dir, NOW);
  assert.equal(open.length, 1, 'recurring reminder stays open');
  assert.ok(Date.parse(open[0].dueAt) > NOW.getTime());
  assert.match(reminders.formatReminderList(open, NOW), /repeats daily/);
});

test('weekday, recurrence and word-relative reminders (v681)', () => {
  const fridayNoon = new Date(2026, 11, 25, 12, 0); // Fri 25 Dec 2026
  const nextMonday = reminders.parseReminderRequest('remind me next monday at 9am to pay rent', fridayNoon);
  assert.equal(nextMonday.text, 'pay rent');
  assert.equal(new Date(nextMonday.dueAt).getDay(), 1);
  assert.equal(new Date(nextMonday.dueAt).getDate(), 28);
  const bins = reminders.parseReminderRequest('remind me every monday at 9am to take bins out', fridayNoon);
  assert.equal(bins.repeat, 'weekly');
  assert.equal(new Date(bins.dueAt).getDay(), 1);
  const medicine = reminders.parseReminderRequest('remind me daily at 8am to take medicine', fridayNoon);
  assert.equal(medicine.repeat, 'daily');
  assert.equal(medicine.text, 'take medicine');
  // Named day, no clock: 9am default on the right day, not fallthrough.
  const friday = reminders.parseReminderRequest('remind me on friday to pay rent', fridayNoon);
  assert.equal(new Date(friday.dueAt).getDay(), 5);
  assert.equal(new Date(friday.dueAt).getHours(), 9);
  assert.ok(new Date(friday.dueAt) > fridayNoon);
  assert.equal(reminders.parseReminderRequest('remind me tomorrow to call mum', fridayNoon).text, 'call mum');
  assert.equal(
    new Date(reminders.parseReminderRequest('remind me in 2 weeks to renew licence', fridayNoon).dueAt).getDate(), 8);
  assert.equal(
    new Date(reminders.parseReminderRequest('remind me in half an hour to stretch', fridayNoon).dueAt).getMinutes(), 30);
  assert.deepEqual(reminders.parseReminderRequest('what reminders do i have', fridayNoon), { action: 'list' });
});

test('daily repeat keeps wall-clock time across DST (v681)', () => {
  const previousTz = process.env.TZ;
  process.env.TZ = 'Australia/Sydney';
  try {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-reminders-dst-'));
    // 8:00am Sat 3 Oct 2026 Sydney; DST starts Sun 4 Oct.
    const added = reminders.addReminder(dir, 'medicine', new Date(2026, 9, 3, 8, 0), 'daily');
    reminders.finishReminder(dir, added.id, new Date(2026, 9, 3, 9, 0));
    const rolled = reminders.loadReminders(dir)[0];
    assert.equal(new Date(rolled.dueAt).getDate(), 4);
    assert.equal(new Date(rolled.dueAt).getHours(), 8);
  } finally {
    if (previousTz === undefined) delete process.env.TZ;
    else process.env.TZ = previousTz;
  }
});
