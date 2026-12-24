'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const plants = require('./dsai-plants');

test('plant watering and due flag (v121)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-plants-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(plants.parsePlantRequest('watered the fern every 5 days'),
    { action: 'water', name: 'fern', everyDays: 5 });
  plants.waterPlant(dir, 'fern', 5, new Date('2026-12-18T10:00:00'));
  const due = plants.duePlants(plants.loadPlants(dir),
    new Date('2026-12-24T10:00:00'));
  assert.equal(due[0].due, true);
});
