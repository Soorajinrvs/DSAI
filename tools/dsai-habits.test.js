'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const habits = require('./dsai-habits');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-habits-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('streaks count honestly across missed days', (t) => {
  const dir = tempDir(t);
  const day = (d) => new Date(2026, 11, d, 9);
  habits.recordHabit(dir, 'push-ups', day(21));
  habits.recordHabit(dir, 'push-ups', day(22));
  const third = habits.recordHabit(dir, 'push-ups', day(23));
  assert.equal(third.streak, 3);
  assert.equal(habits.recordHabit(dir, 'push-ups', day(23)).already, true);
  // Missed 24th: on 25th the streak is honestly over until recorded.
  assert.equal(habits.streakFor(habits.loadHabits(dir)[0].days, day(25)), 0);
  assert.equal(habits.recordHabit(dir, 'push-ups', day(25)).streak, 1);
  assert.match(habits.formatHabits(habits.loadHabits(dir), day(25)), /1-day streak \(done today\)/);
});

test('parse: record needs today or a tracked habit', () => {
  assert.deepEqual(habits.parseHabitRequest('I did push-ups today'),
    { action: 'record', name: 'push-ups' });
  assert.deepEqual(habits.parseHabitRequest('I did push-ups'),
    { action: 'maybe-record', name: 'push-ups' });
  assert.deepEqual(habits.parseHabitRequest('track habit reading'),
    { action: 'track', name: 'reading' });
  assert.deepEqual(habits.parseHabitRequest('my habits'), { action: 'list' });
  assert.equal(habits.parseHabitRequest('I did my homework'), null);
});

test('best streak computed (v185)', () => {
  assert.equal(habits.bestStreak(
    ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05']), 3);
});
