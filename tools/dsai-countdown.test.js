'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const countdown = require('./dsai-countdown');

test('countdowns parse AU dates and count days', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-countdown-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(countdown.parseCountdownRequest('add countdown Trip 15/01/2027'),
    { action: 'add', name: 'Trip', date: '2027-01-15', annual: false });
  countdown.addCountdown(dir, 'Trip', '2027-01-15');
  assert.equal(countdown.daysUntil('2027-01-15', new Date('2026-12-24T10:00:00')), 22);
  assert.match(countdown.formatCountdowns(countdown.loadCountdowns(dir),
    new Date('2026-12-24T10:00:00')), /Trip: in 22 days/);
  assert.equal(countdown.parseCountdownRequest('countdown to Christmas'), null);
});

test('annual countdowns roll to next year (v98)', () => {
  const parsed = countdown.parseCountdownRequest(
    'add countdown Birthday 10/03/1990 every year');
  assert.equal(parsed.annual, true);
  assert.equal(countdown.effectiveDate(
    { name: 'Birthday', date: '1990-03-10', annual: true },
    new Date('2026-12-24T10:00:00')), '2027-03-10');
});

test('birthday phrasing creates annual countdown (v145)', () => {
  assert.deepEqual(countdown.parseCountdownRequest("Alex's birthday is 10/03"),
    { action: 'add', name: 'Alex birthday', date: '2000-03-10', annual: true });
});
