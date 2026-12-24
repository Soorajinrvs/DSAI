'use strict';

/* Workout log (web v110, BACKLOG 125): "did 20 push-ups". */

const fs = require('node:fs');
const path = require('node:path');

function workoutPath(learningDir) {
  return path.join(learningDir, 'workouts.json');
}

function loadWorkouts(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(workoutPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.workouts) ? parsed.workouts : [];
    return list
      .filter((w) => w && typeof w.exercise === 'string' &&
        Number.isFinite(w.reps) && /^\d{4}-\d{2}-\d{2}$/.test(w.date || ''))
      .map((w) => ({
        exercise: w.exercise.slice(0, 60),
        reps: Math.max(1, Math.min(10000, w.reps)),
        date: w.date
      }))
      .slice(-1000);
  } catch {
    return [];
  }
}

function saveWorkouts(learningDir, workouts) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = workoutPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ workouts }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function logWorkout(learningDir, exercise, reps, now = new Date()) {
  const list = loadWorkouts(learningDir);
  list.push({ exercise: exercise.slice(0, 60), reps, date: todayKey(now) });
  saveWorkouts(learningDir, list);
  return list;
}

function weekSummary(workouts, now = new Date()) {
  const cutoff = todayKey(new Date(now.getTime() - 6 * 86400000));
  const week = workouts.filter((w) => w.date >= cutoff);
  if (!week.length) return null;
  const byExercise = new Map();
  for (const w of week) {
    byExercise.set(w.exercise, (byExercise.get(w.exercise) || 0) + w.reps);
  }
  return [...byExercise.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([exercise, reps]) => `${reps} ${exercise}`)
    .join(', ');
}

function parseWorkoutRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my workouts|workouts this week|workout summary)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^(?:i\s+)?did\s+(\d{1,4})\s+([a-z][a-z\s-]{1,40}?)[.!?]?$/i);
  if (match) {
    return { action: 'log', reps: Number(match[1]), exercise: match[2].trim() };
  }
  return null;
}

module.exports = {
  workoutPath, loadWorkouts, saveWorkouts, todayKey, logWorkout,
  weekSummary, parseWorkoutRequest
};
