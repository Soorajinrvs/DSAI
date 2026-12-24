'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vehicle = require('./dsai-vehicle');

test('odometer readings and average (v167)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-vehicle-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(vehicle.parseVehicleRequest('odometer 85,000 km'),
    { action: 'add', km: 85000 });
  vehicle.addReading(dir, 85000, new Date('2026-12-14T10:00:00'));
  const readings = vehicle.addReading(dir, 85700, new Date('2026-12-24T10:00:00'));
  assert.match(vehicle.formatVehicle(readings), /70 km\/day/);
});
