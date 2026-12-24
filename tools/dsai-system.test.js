'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const system = require('./dsai-system');

test('system info from the OS, formatted plainly', () => {
  const info = system.systemInfo(__dirname);
  assert.ok(info.totalRamGiB > 0);
  assert.ok(info.freeRamGiB >= 0);
  assert.ok(info.cpuCores >= 1);
  assert.match(system.formatSystemInfo(info), /GiB free of/);
  assert.equal(system.detectSystemRequest('system info'), true);
  assert.equal(system.detectSystemRequest('how much RAM is free?'), true);
  assert.equal(system.detectSystemRequest('what is RAM?'), false);
});
