'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const maintenance = require('./dsai-maintenance');

test('maintenance due tracking (v131)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-maint-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(maintenance.parseMaintenanceRequest('done car service every 180 days'),
    { action: 'done', name: 'car service', everyDays: 180 });
  assert.equal(maintenance.parseMaintenanceRequest('done with work'), null);
  maintenance.doneTask(dir, 'car service', 180, new Date('2026-06-01T10:00:00'));
  const due = maintenance.dueTasks(maintenance.loadMaintenance(dir),
    new Date('2026-12-24T10:00:00'));
  assert.equal(due[0].due, true);
});
