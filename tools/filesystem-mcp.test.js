'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { createFileService } = require('./filesystem-mcp');

test('approved-folder file tools create and edit text documents with a backup', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-files-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = createFileService([root]);
  const target = path.join(root, 'notes.txt');

  const created = JSON.parse(files.callTool('create_text_file', {
    path: target,
    content: 'first version'
  }));
  assert.equal(created.created, true);
  assert.equal(fs.readFileSync(target, 'utf8'), 'first version');

  const listed = JSON.parse(files.callTool('list_files', { path: root }));
  assert.deepEqual(listed.entries, [{ name: 'notes.txt', type: 'file' }]);

  const read = JSON.parse(files.callTool('read_text_file', { path: target }));
  assert.equal(read.text, 'first version');
  assert.equal(read.truncated, false);

  const edited = JSON.parse(files.callTool('edit_text_file', {
    path: target,
    content: 'second version'
  }));
  assert.equal(edited.created, false);
  assert.equal(fs.readFileSync(target, 'utf8'), 'second version');
  assert.equal(fs.readFileSync(edited.backup, 'utf8'), 'first version');
});

test('approved-folder file tools reject paths outside the root and protected or binary files', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-files-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-outside-'));
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });
  const files = createFileService([root]);
  const secret = path.join(root, 'api-token.txt');
  const privateKey = path.join(root, 'id_ed25519');
  const binary = path.join(root, 'document.docx');
  const outsideFile = path.join(outside, 'notes.txt');
  fs.writeFileSync(secret, 'private');
  fs.writeFileSync(privateKey, 'private key');
  fs.writeFileSync(binary, Buffer.from([0, 1, 2, 3]));
  fs.writeFileSync(outsideFile, 'outside');

  assert.throws(
    () => files.callTool('read_text_file', { path: outsideFile }),
    /outside the approved sync folders/
  );
  assert.throws(
    () => files.callTool('read_text_file', { path: secret }),
    /Credential and secret files/
  );
  assert.throws(
    () => files.callTool('read_text_file', { path: privateKey }),
    /Credential and secret files/
  );
  assert.throws(
    () => files.callTool('read_text_file', { path: binary }),
    /Unsupported file type/
  );
  assert.throws(
    () => files.callTool('create_text_file', { path: secret, content: 'replace' }),
    /Credential and secret files/
  );
});
