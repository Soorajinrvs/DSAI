'use strict';

/*
 * Local backup / restore of DSAI's learning-dir data.
 *
 * One JSON file the user can keep or move to a new PC: lessons,
 * proposals, reviews, learning state, companion persona + memory,
 * saved conversations, remembered permissions, and the automation
 * schedule. Deliberately excluded: the encrypted vault (its own
 * passphrase-protected file; never bundled into a plain backup) and
 * raw traces (may contain private task text).
 *
 * Restore only writes whitelisted filenames with JSON-object/array
 * content, atomically. A backup is the user's own data coming back;
 * it never grants anything the file does not already say.
 */

const fs = require('node:fs');
const path = require('node:path');

const BACKUP_FILES = [
  'lessons.json',
  'proposals.json',
  'reviews.json',
  'state.json',
  'persona.json',
  'persona-memory.json',
  'conversations.json',
  'permissions.json',
  'automation-schedule.json',
  'reminders.json',
  'agent-corrections.json',
  'todos.json',
  'habits.json',
  'answer-style.json',
  'browser-settings.json',
  'gates.json',
  'media-preferences.json',
  'update-settings.json',
  'standing-instructions.json',
  'countdowns.json',
  'expenses.json',
  'water.json',
  'sleep.json',
  'mood.json',
  'workouts.json',
  'journal.json',
  'weight.json',
  'savings.json',
  'steps.json',
  'reading.json',
  'plants.json',
  'subscriptions.json',
  'fuel.json',
  'warranties.json',
  'pets.json',
  'maintenance.json',
  'meds.json',
  'budget.json',
  'debts.json',
  'lent.json',
  'vehicle.json',
  'inventory.json',
  'bills.json',
  'appointments.json',
  'focus.json',
  'screen.json',
  'coffee.json',
  'drinks.json',
  'serves.json',
  'energy.json',
  'stress.json',
  'pain.json',
  'productivity.json',
  'confidence.json',
  'motivation.json',
  'calm.json',
  'happiness.json'
];
// Deliberately excluded beyond vault/traces: allowed-folders.json
// (a security grant — restoring must never silently re-grant
// folder access) and model-state.json (machine-specific).

function exportBackup(dir) {
  const files = {};
  for (const name of BACKUP_FILES) {
    try {
      files[name] = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    } catch { /* file absent or unreadable: skip, backup stays valid */ }
  }
  return {
    app: 'DSAI Ultra',
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    files
  };
}

function restoreBackup(dir, backup) {
  if (!backup || typeof backup !== 'object' || backup.app !== 'DSAI Ultra' ||
      !backup.files || typeof backup.files !== 'object') {
    throw new Error('That is not a DSAI backup file.');
  }
  fs.mkdirSync(dir, { recursive: true });
  const restored = [];
  for (const name of BACKUP_FILES) {
    if (!Object.prototype.hasOwnProperty.call(backup.files, name)) continue;
    const content = backup.files[name];
    if (!content || typeof content !== 'object') continue;
    const target = path.join(dir, name);
    const temp = `${target}.tmp-${process.pid}`;
    fs.writeFileSync(temp, JSON.stringify(content, null, 2) + '\n', 'utf8');
    fs.renameSync(temp, target);
    restored.push(name);
  }
  if (!restored.length) throw new Error('The backup contained no restorable DSAI data.');
  return restored;
}

module.exports = { BACKUP_FILES, exportBackup, restoreBackup };
