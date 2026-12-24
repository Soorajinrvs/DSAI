'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const backup = require('./dsai-backup');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-backup-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('backup exports whitelisted files and never the vault or traces', (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, 'lessons.json'), JSON.stringify([{ id: '1', text: 'be brief' }]));
  fs.writeFileSync(path.join(dir, 'persona.json'), JSON.stringify({ enabled: true, name: 'Alex' }));
  fs.writeFileSync(path.join(dir, 'vault.json'), JSON.stringify({ secret: 'never-export' }));
  fs.writeFileSync(path.join(dir, 'traces.jsonl'), '{"private":true}\n');
  const exported = backup.exportBackup(dir);
  assert.equal(exported.app, 'DSAI Ultra');
  assert.deepEqual(Object.keys(exported.files).sort(), ['lessons.json', 'persona.json']);
  assert.doesNotMatch(JSON.stringify(exported), /never-export/);
});

test('restore writes whitelisted files only and rejects foreign files', (t) => {
  const dir = tempDir(t);
  const restored = backup.restoreBackup(dir, {
    app: 'DSAI Ultra',
    backupVersion: 1,
    files: {
      'lessons.json': [{ id: '1', text: 'be brief' }],
      'vault.json': { secret: 'must-not-write' },
      '../evil.json': { nope: true },
      'state.json': 'not-an-object'
    }
  });
  assert.deepEqual(restored, ['lessons.json']);
  assert.equal(fs.existsSync(path.join(dir, 'vault.json')), false);
  assert.equal(fs.existsSync(path.join(dir, 'state.json')), false);
  assert.throws(() => backup.restoreBackup(dir, { app: 'Other', files: {} }),
    /not a DSAI backup/);
  assert.throws(() => backup.restoreBackup(dir, { app: 'DSAI Ultra', files: {} }),
    /no restorable/);
});

test('every everyday store round-trips; grants and vault excluded (v77)', (t) => {
  const source = tempDir(t);
  const target = tempDir(t);
  const stores = {
    'reminders.json': { reminders: [{ id: '1', text: 'stretch', dueAt: '2026-12-24T12:00:00Z' }] },
    'todos.json': { items: [{ id: '1', kind: 'todo', text: 'buy milk', done: false }] },
    'habits.json': { habits: [{ name: 'push-ups', days: ['2026-12-24'] }] },
    'answer-style.json': { style: 'brief' },
    'agent-corrections.json': { byType: { files: ['the other folder'] }, lastType: 'files' },
    'browser-settings.json': { useMyChrome: true },
    'media-preferences.json': { preferences: {} },
    'update-settings.json': { autoUpdate: true }
  };
  for (const [name, content] of Object.entries(stores)) {
    fs.writeFileSync(path.join(source, name), JSON.stringify(content));
  }
  fs.writeFileSync(path.join(source, 'allowed-folders.json'), JSON.stringify(['/secret/path']));
  fs.writeFileSync(path.join(source, 'vault.json'), JSON.stringify({ secret: 'never' }));
  const exported = backup.exportBackup(source);
  assert.deepEqual(Object.keys(exported.files).sort(), Object.keys(stores).sort());
  const restored = backup.restoreBackup(target, exported);
  assert.deepEqual(restored.sort(), Object.keys(stores).sort());
  for (const [name, content] of Object.entries(stores)) {
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(target, name), 'utf8')), content);
  }
  assert.equal(fs.existsSync(path.join(target, 'allowed-folders.json')), false);
  assert.equal(fs.existsSync(path.join(target, 'vault.json')), false);
});
