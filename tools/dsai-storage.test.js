'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const storage = require('./dsai-storage');

test('report categorises; clear-logs never touches data or vault', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-storage-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'lessons.json'), 'x'.repeat(100));
  fs.writeFileSync(path.join(dir, 'vault.json'), 'x'.repeat(50));
  fs.writeFileSync(path.join(dir, 'conversations.json'), 'x'.repeat(80));
  fs.writeFileSync(path.join(dir, 'update.log'), 'x'.repeat(200));
  fs.writeFileSync(path.join(dir, 'traces.jsonl'), 'x'.repeat(300));
  fs.writeFileSync(path.join(dir, 'restart-helper.ps1'), 'x'.repeat(10));
  const report = storage.storageReport(dir);
  assert.equal(report.totalBytes, 740);
  assert.equal(report.clearableBytes, 510);
  assert.equal(report.files[0].name, 'traces.jsonl');
  const cleared = storage.clearLogs(dir);
  assert.equal(cleared.freedBytes, 510);
  assert.equal(fs.existsSync(path.join(dir, 'lessons.json')), true);
  assert.equal(fs.existsSync(path.join(dir, 'vault.json')), true);
  assert.equal(fs.existsSync(path.join(dir, 'conversations.json')), true);
  assert.equal(fs.existsSync(path.join(dir, 'update.log')), false);
  assert.equal(storage.formatBytes(2048), '2.0 KB');
  assert.deepEqual(storage.storageReport(path.join(dir, 'missing')),
    { files: [], totalBytes: 0, clearableBytes: 0 });
});
