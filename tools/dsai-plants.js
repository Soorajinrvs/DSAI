'use strict';

/* Plant care (web v121, BACKLOG 133): "watered the fern". */

const fs = require('node:fs');
const path = require('node:path');

function plantsPath(learningDir) {
  return path.join(learningDir, 'plants.json');
}

function loadPlants(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(plantsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.plants) ? parsed.plants : [];
    return list
      .filter((p) => p && typeof p.name === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(p.lastWatered || ''))
      .map((p) => ({
        name: p.name.slice(0, 60),
        lastWatered: p.lastWatered,
        everyDays: Number.isFinite(p.everyDays)
          ? Math.max(1, Math.min(90, p.everyDays)) : 7
      }))
      .slice(0, 100);
  } catch {
    return [];
  }
}

function savePlants(learningDir, plants) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = plantsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ plants }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function waterPlant(learningDir, name, everyDays = null, now = new Date()) {
  const plants = loadPlants(learningDir);
  const existing = plants.find(
    (p) => p.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.lastWatered = todayKey(now);
    if (everyDays) existing.everyDays = everyDays;
  } else {
    plants.push({
      name: name.slice(0, 60),
      lastWatered: todayKey(now),
      everyDays: everyDays || 7
    });
  }
  savePlants(learningDir, plants);
  return plants;
}

function duePlants(plants, now = new Date()) {
  const today = Date.parse(`${todayKey(now)}T00:00:00Z`);
  return plants.map((p) => {
    const days = Math.round(
      (today - Date.parse(`${p.lastWatered}T00:00:00Z`)) / 86400000);
    return { ...p, daysSince: days, due: days >= p.everyDays };
  });
}

function formatPlants(plants, now = new Date()) {
  if (!plants.length) {
    return 'No plants tracked. Try "watered the fern every 5 days".';
  }
  const lines = duePlants(plants, now).map((p) =>
    `- ${p.name}: watered ${p.daysSince} day${p.daysSince === 1 ? '' : 's'} ago` +
    (p.due ? ' — due now' : ` (every ${p.everyDays} days)`));
  return `Plants:\n${lines.join('\n')}`;
}

function parsePlantRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(my plants|plants|which plants need water)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:i\s+)?watered\s+(?:the\s+|my\s+)?(.+?)(?:\s+every\s+(\d{1,2})\s+days)?[.!?]?$/i);
  if (match && !/^down\b/i.test(match[1].trim())) {
    return {
      action: 'water',
      name: match[1].trim(),
      everyDays: match[2] ? Number(match[2]) : null
    };
  }
  return null;
}

module.exports = {
  plantsPath, loadPlants, savePlants, todayKey, waterPlant,
  duePlants, formatPlants, parsePlantRequest
};
