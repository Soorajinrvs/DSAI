'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const briefing = require('./dsai-briefing');

test('detects briefing requests only', () => {
  assert.equal(briefing.detectBriefingRequest('daily briefing'), true);
  assert.equal(briefing.detectBriefingRequest("what's on today?"), true);
  assert.equal(briefing.detectBriefingRequest('brief me'), true);
  assert.equal(briefing.detectBriefingRequest('write a briefing document about cats'), false);
});

test('formats honestly with empty and full sections', () => {
  const empty = briefing.formatBriefing({ now: new Date('2026-12-24T09:00:00') });
  assert.match(empty, /None set/);
  assert.match(empty, /Nothing open/);
  assert.match(empty, /No scheduled checks/);
  const full = briefing.formatBriefing({
    now: new Date('2026-12-24T09:00:00'),
    reminders: [
      { text: 'late thing', dueAt: '2026-12-24T08:00:00', overdue: true },
      { text: 'soon thing', dueAt: '2026-12-24T11:00:00', overdue: false }
    ],
    todos: [{ text: 'buy milk' }],
    notes: [{ text: 'bins Tuesday' }],
    lastAutomationResult: 'Done: 3 notifications.',
    updateMessage: 'Running v61.'
  });
  assert.match(full, /OVERDUE: late thing/);
  assert.match(full, /1\. buy milk/);
  assert.match(full, /bins Tuesday/);
  assert.match(full, /Done: 3 notifications/);
  assert.match(full, /Running v61/);
});

test('briefing includes proposals and next run when present (v76)', () => {
  const full = briefing.formatBriefing({
    proposalsWaiting: 2,
    nextAutomationRun: '2026-12-24T12:00:00'
  });
  assert.match(full, /2 lesson proposals waiting/);
  assert.match(full, /Next scheduled check/);
});

test('weekly summary counts (v84)', () => {
  assert.equal(briefing.detectWeeklyRequest('weekly summary'), true);
  const text = briefing.formatWeekly({
    habits: [{ name: 'push-ups', days: ['2026-12-23', '2026-12-24', '2026-12-01'] }],
    todosDone: 3, todosOpen: 2, remindersDone: 4, lessonsThisWeek: 5,
    now: new Date('2026-12-24T10:00:00')
  });
  assert.match(text, /push-ups: 2 of 7 days/);
  assert.match(text, /To-dos done: 3/);
  assert.match(text, /Lessons learned this week: 5/);
});
