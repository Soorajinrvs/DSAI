'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readJsonStore, writeJsonStore } = require('./dsai-store');
const reminders = require('./dsai-reminders');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-store-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('corrupt store is quarantined, never silently overwritten (v681)', (t) => {
  const dir = tempDir(t);
  const file = path.join(dir, 'reminders.json');
  fs.writeFileSync(file, '{"reminders":[{"text":"pay rent"', 'utf8'); // truncated
  assert.deepEqual(readJsonStore(file, { reminders: [] }), { reminders: [] });
  const quarantined = fs.readdirSync(dir).filter((n) => n.includes('.corrupt-'));
  assert.equal(quarantined.length, 1);
  assert.match(fs.readFileSync(path.join(dir, quarantined[0]), 'utf8'), /pay rent/);
  assert.equal(fs.existsSync(file), false, 'original moved aside, not destroyed');
});

test('missing or empty store is fallback with no quarantine noise (v681)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(readJsonStore(path.join(dir, 'nope.json'), []), []);
  const empty = path.join(dir, 'empty.json');
  fs.writeFileSync(empty, '  ', 'utf8');
  assert.deepEqual(readJsonStore(empty, []), []);
  assert.equal(fs.readdirSync(dir).filter((n) => n.includes('.corrupt-')).length, 0);
});

test('write then read round-trips atomically (v681)', (t) => {
  const dir = tempDir(t);
  const file = path.join(dir, 'nested', 'store.json');
  writeJsonStore(file, { a: 1 });
  assert.deepEqual(readJsonStore(file, null), { a: 1 });
  assert.equal(fs.readdirSync(path.dirname(file)).filter((n) => n.includes('.tmp-')).length, 0);
});

test('reminders survive a truncated store file (v681)', (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, 'reminders.json'), '{"reminders":[{"id":"x"', 'utf8');
  const added = reminders.addReminder(dir, 'new one', new Date(Date.now() + 60000));
  assert.equal(added.text, 'new one');
  assert.equal(reminders.loadReminders(dir).length, 1);
  assert.equal(fs.readdirSync(dir).filter((n) => n.includes('.corrupt-')).length, 1,
    'the truncated original is kept for recovery');
});
