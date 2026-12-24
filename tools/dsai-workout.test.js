'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const workout = require('./dsai-workout');

test('workout log sums the week (v110)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-workout-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(workout.parseWorkoutRequest('did 20 push-ups'),
    { action: 'log', reps: 20, exercise: 'push-ups' });
  workout.logWorkout(dir, 'push-ups', 20);
  const list = workout.logWorkout(dir, 'push-ups', 10);
  assert.equal(workout.weekSummary(list), '30 push-ups');
});
