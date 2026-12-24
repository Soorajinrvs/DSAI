'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const appointments = require('./dsai-appointments');

test('appointments upcoming (v177)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-appt-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(
    appointments.parseAppointmentRequest('appointment dentist 15/01/2027 9am'),
    { action: 'add', name: 'dentist', date: '2027-01-15', time: '9am' });
  appointments.addAppointment(dir, 'dentist', '2027-01-15', '9am');
  assert.match(appointments.formatAppointments(
    appointments.loadAppointments(dir), new Date('2026-12-24T10:00:00')),
    /in 22 days/);
});
