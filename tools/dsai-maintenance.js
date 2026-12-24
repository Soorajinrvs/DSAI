'use strict';

/* Maintenance (web v131, BACKLOG 141): recurring home/car tasks. */

const fs = require('node:fs');
const path = require('node:path');

function maintenancePath(learningDir) {
  return path.join(learningDir, 'maintenance.json');
}

function loadMaintenance(learningDir) {
  try {
    const parsed = JSON.parse(
      fs.readFileSync(maintenancePath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.tasks) ? parsed.tasks : [];
    return list
      .filter((t) => t && typeof t.name === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(t.lastDone || ''))
      .map((t) => ({
        name: t.name.slice(0, 80),
        lastDone: t.lastDone,
        everyDays: Number.isFinite(t.everyDays)
          ? Math.max(1, Math.min(3650, t.everyDays)) : 180
      }))
      .slice(0, 100);
  } catch {
    return [];
  }
}

function saveMaintenance(learningDir, tasks) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = maintenancePath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ tasks }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function doneTask(learningDir, name, everyDays = null, now = new Date()) {
  const tasks = loadMaintenance(learningDir);
  const existing = tasks.find(
    (t) => t.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.lastDone = todayKey(now);
    if (everyDays) existing.everyDays = everyDays;
  } else {
    tasks.push({
      name: name.slice(0, 80),
      lastDone: todayKey(now),
      everyDays: everyDays || 180
    });
  }
  saveMaintenance(learningDir, tasks);
  return tasks;
}

function dueTasks(tasks, now = new Date()) {
  const today = Date.parse(`${todayKey(now)}T00:00:00Z`);
  return tasks.map((t) => {
    const days = Math.round(
      (today - Date.parse(`${t.lastDone}T00:00:00Z`)) / 86400000);
    return { ...t, daysSince: days, due: days >= t.everyDays };
  });
}

function formatMaintenance(tasks, now = new Date()) {
  if (!tasks.length) {
    return 'No maintenance tracked. Try "done car service every 180 days".';
  }
  const lines = dueTasks(tasks, now).map((t) =>
    `- ${t.name}: done ${t.daysSince} days ago` +
    (t.due ? ' — due now' : ` (every ${t.everyDays} days)`));
  return `Maintenance:\n${lines.join('\n')}`;
}

function parseMaintenanceRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(maintenance|my maintenance|home maintenance)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^done:\s*(.+?)(?:\s+every\s+(\d{1,4})\s+days)?[.!?]?$/i) ||
    value.match(/^done\s+(.+?)\s+every\s+(\d{1,4})\s+days[.!?]?$/i);
  if (match && match[1].trim().length >= 3) {
    return {
      action: 'done',
      name: match[1].trim(),
      everyDays: match[2] ? Number(match[2]) : null
    };
  }
  return null;
}

module.exports = {
  maintenancePath, loadMaintenance, saveMaintenance, todayKey,
  doneTask, dueTasks, formatMaintenance, parseMaintenanceRequest
};
