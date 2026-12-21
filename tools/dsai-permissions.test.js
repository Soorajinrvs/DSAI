'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const permissions = require('./dsai-permissions');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-permissions-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('categories are scoped by tool/action type', () => {
  assert.equal(permissions.categoryForTool('browser__browser_navigate'), 'browser');
  assert.equal(permissions.categoryForTool('browser__browser_click'), 'browser');
  assert.equal(permissions.categoryForTool('search__web_search'), 'search');
  assert.equal(permissions.categoryForTool('files__create_text_file'), 'files');
  assert.equal(permissions.categoryForTool('office__create_word_document'), 'office');
  assert.equal(permissions.categoryForTool('cloud__ask_gemini_cloud'), 'cloud');
  // Outlook reading and draft-saving are separate categories.
  assert.equal(permissions.categoryForTool('outlook__create_outlook_draft'), 'outlook-draft');
  assert.equal(permissions.categoryForTool('outlook__search_inbox'), 'outlook-read');
  assert.equal(permissions.categoryForTool('outlook__open_outlook_app'), null);
  assert.equal(permissions.categoryForTool('system__get_memory_info'), null);
  assert.equal(permissions.categoryForTool('nonsense'), null);
  assert.equal(permissions.categoryForTool(null), null);
});

test('nothing is remembered until Always allow, then it persists', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(permissions.loadPermissions(dir), { alwaysAllow: [], siteCredentials: [] });
  assert.equal(permissions.isAlwaysAllowed(dir, 'browser'), false);

  permissions.rememberCategory(dir, 'browser');
  assert.equal(permissions.isAlwaysAllowed(dir, 'browser'), true);
  // Scoping: remembering browser does not remember anything else.
  assert.equal(permissions.isAlwaysAllowed(dir, 'files'), false);
  assert.equal(permissions.isAlwaysAllowed(dir, 'cloud'), false);

  // Persisted in permissions.json inside the local dir only.
  const onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'permissions.json'), 'utf8'));
  assert.deepEqual(onDisk, { alwaysAllow: ['browser'], siteCredentials: [] });
});

test('revoke and reset forget remembered categories', (t) => {
  const dir = tempDir(t);
  permissions.rememberCategory(dir, 'browser');
  permissions.rememberCategory(dir, 'search');
  permissions.revokeCategory(dir, 'browser');
  assert.equal(permissions.isAlwaysAllowed(dir, 'browser'), false);
  assert.equal(permissions.isAlwaysAllowed(dir, 'search'), true);
  permissions.resetPermissions(dir);
  assert.deepEqual(permissions.loadPermissions(dir), { alwaysAllow: [], siteCredentials: [] });
});

test('unknown categories are never remembered; corrupt file means ask again', (t) => {
  const dir = tempDir(t);
  permissions.rememberCategory(dir, 'everything');
  assert.deepEqual(permissions.loadPermissions(dir), { alwaysAllow: [], siteCredentials: [] });
  fs.writeFileSync(path.join(dir, 'permissions.json'), '{not json', 'utf8');
  assert.deepEqual(permissions.loadPermissions(dir), { alwaysAllow: [], siteCredentials: [] });
  assert.equal(permissions.isAlwaysAllowed(dir, 'browser'), false);
});

test('prompt wording states plainly what will be remembered', () => {
  assert.match(permissions.categoryRememberText('browser'), /browser navigation and actions/);
  assert.match(permissions.categoryRememberText('cloud'), /Windows dialog still shows/);
  assert.match(permissions.categoryLabel('outlook-draft'), /never sent/);
});

test('describePermissions lists remembered categories with labels for the panel', (t) => {
  const dir = tempDir(t);
  permissions.rememberCategory(dir, 'files');
  const described = permissions.describePermissions(dir);
  assert.deepEqual(described.alwaysAllow, ['files']);
  assert.equal(described.remembered.length, 1);
  assert.equal(described.remembered[0].category, 'files');
  assert.match(described.remembered[0].label, /approved folders/);
});
