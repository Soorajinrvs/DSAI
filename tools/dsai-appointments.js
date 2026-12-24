'use strict';

/* Appointments (web v177, BACKLOG 174). */

const fs = require('node:fs');
const path = require('node:path');

function appointmentsPath(learningDir) {
  return path.join(learningDir, 'appointments.json');
}

function loadAppointments(learningDir) {
  try {
    const parsed = JSON.parse(
      fs.readFileSync(appointmentsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.appointments) ? parsed.appointments : [];
    return list
      .filter((a) => a && typeof a.name === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(a.date || ''))
      .map((a) => ({
        name: a.name.slice(0, 80),
        date: a.date,
        time: typeof a.time === 'string' ? a.time.slice(0, 10) : null
      }))
      .slice(0, 200);
  } catch {
    return [];
  }
}

function saveAppointments(learningDir, appointments) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = appointmentsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ appointments }, null, 2));
  fs.renameSync(temp, target);
}

function addAppointment(learningDir, name, date, time = null) {
  const appointments = loadAppointments(learningDir);
  appointments.push({ name: name.slice(0, 80), date, time });
  saveAppointments(learningDir, appointments);
  return appointments;
}

function formatAppointments(appointments, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const upcoming = appointments
    .filter((a) => Date.parse(`${a.date}T00:00:00Z`) >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!upcoming.length) {
    return 'No upcoming appointments. Try "appointment dentist 15/01/2027 9am".';
  }
  const lines = upcoming.map((a) => {
    const days = Math.round(
      (Date.parse(`${a.date}T00:00:00Z`) - today) / 86400000);
    const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
    return `- ${a.name}: ${when} (${a.date}${a.time ? ` ${a.time}` : ''})`;
  });
  return `Appointments:\n${lines.join('\n')}`;
}

function parseAppointmentRequest(text) {
  if (typeof text !== 'string' || text.length > 140) return null;
  const value = text.trim();
  if (/^(my appointments|appointments)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^appointment\s+(.+?)\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})(?:\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?))?[.!?]?$/i);
  if (match) {
    const parts = match[2].split(/[/-]/).map(Number);
    const pad = (n) => String(n).padStart(2, '0');
    const date = parts[0] > 31
      ? `${parts[0]}-${pad(parts[1])}-${pad(parts[2])}`
      : `${parts[2]}-${pad(parts[1])}-${pad(parts[0])}`;
    return {
      action: 'add',
      name: match[1].trim(),
      date,
      time: match[3] ? match[3].trim() : null
    };
  }
  return null;
}

module.exports = {
  appointmentsPath, loadAppointments, saveAppointments,
  addAppointment, formatAppointments, parseAppointmentRequest
};
