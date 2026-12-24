'use strict';

/* Vehicle log (web v167, BACKLOG 167): odometer readings. */

const fs = require('node:fs');
const path = require('node:path');

function vehiclePath(learningDir) {
  return path.join(learningDir, 'vehicle.json');
}

function loadVehicle(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(vehiclePath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.readings) ? parsed.readings : [];
    return list
      .filter((r) => r && Number.isFinite(r.km) &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.date || ''))
      .map((r) => ({ km: r.km, date: r.date }))
      .slice(-500);
  } catch {
    return [];
  }
}

function saveVehicle(learningDir, readings) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = vehiclePath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ readings }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addReading(learningDir, km, now = new Date()) {
  const readings = loadVehicle(learningDir);
  readings.push({ km, date: todayKey(now) });
  saveVehicle(learningDir, readings);
  return readings;
}

function formatVehicle(readings) {
  if (!readings.length) {
    return 'No odometer readings. Try "odometer 85000 km".';
  }
  const last = readings[readings.length - 1];
  let extra = '';
  if (readings.length > 1) {
    const first = readings[0];
    const days = Math.max(1, Math.round(
      (Date.parse(last.date) - Date.parse(first.date)) / 86400000));
    const perDay = Math.round((last.km - first.km) / days);
    extra = ` Average ${perDay} km/day since ${first.date}.`;
  }
  return `Odometer: ${last.km.toLocaleString('en-AU')} km (${last.date}).${extra}`;
}

function parseVehicleRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my odometer|odometer|vehicle log)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(/^odometer\s+([\d,]+)\s*(?:km)?[.!?]?$/i);
  if (match) {
    return { action: 'add', km: Number(match[1].replace(/,/g, '')) };
  }
  return null;
}

module.exports = {
  vehiclePath, loadVehicle, saveVehicle, todayKey, addReading,
  formatVehicle, parseVehicleRequest
};
