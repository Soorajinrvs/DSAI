'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  Vault, normalizeOrigin, originMatches, redactSecrets
} = require('./dsai-vault');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-vault-'));
}

test('vault encrypt/decrypt round-trip; file holds no plaintext', () => {
  const dir = tempDir();
  const vault = new Vault(dir);
  vault.create('correct horse battery');
  vault.add({
    origin: 'linkedin.com', username: 'user@example.com',
    password: 's3cret-linkedin-pw', label: 'LinkedIn'
  });
  const raw = fs.readFileSync(path.join(dir, 'vault.json'), 'utf8');
  assert.ok(!raw.includes('s3cret-linkedin-pw'));
  assert.ok(!raw.includes('user@example.com'));
  vault.lock();
  assert.equal(vault.unlocked, false);
  const reopened = new Vault(dir);
  reopened.unlock('correct horse battery');
  const list = reopened.list();
  assert.equal(list.length, 1);
  assert.equal(list[0].origin, 'https://linkedin.com');
  assert.equal(list[0].passwordMasked, '••••••••');
  assert.ok(!JSON.stringify(list).includes('s3cret-linkedin-pw'));
  const entry = reopened.findForUrl('https://linkedin.com/feed/');
  assert.equal(entry.password, 's3cret-linkedin-pw');
});

test('wrong passphrase fails cleanly and stays locked', () => {
  const dir = tempDir();
  const vault = new Vault(dir);
  vault.create('right-passphrase');
  vault.lock();
  assert.throws(() => vault.unlock('wrong-passphrase'), /Wrong master passphrase/);
  assert.equal(vault.unlocked, false);
});

test('tampered vault file is detected by GCM authentication', () => {
  const dir = tempDir();
  const vault = new Vault(dir);
  vault.create('right-passphrase');
  vault.add({ origin: 'example.com', username: 'u', password: 'pw-value-123' });
  vault.lock();
  const file = path.join(dir, 'vault.json');
  const payload = JSON.parse(fs.readFileSync(file, 'utf8'));
  const data = Buffer.from(payload.data, 'base64');
  data[0] ^= 0xff;
  payload.data = data.toString('base64');
  fs.writeFileSync(file, JSON.stringify(payload));
  assert.throws(() => vault.unlock('right-passphrase'), /Wrong master passphrase/);
  assert.equal(vault.unlocked, false);
});

test('origin matching is exact; lookalike hosts never match', () => {
  assert.equal(normalizeOrigin('www.linkedin.com'), 'https://www.linkedin.com');
  assert.ok(originMatches('https://www.linkedin.com', 'https://www.linkedin.com/feed/'));
  assert.ok(!originMatches('https://www.linkedin.com', 'https://linkedin.com.evil.example/'));
  assert.ok(!originMatches('https://www.linkedin.com', 'https://linkedin.com/feed/'));
  assert.equal(normalizeOrigin('not a site'), null);
});

test('reveal requires re-entering the passphrase', () => {
  const dir = tempDir();
  const vault = new Vault(dir);
  vault.create('master-pass-1');
  const added = vault.add({
    origin: 'example.com', username: 'u', password: 'reveal-me-123'
  });
  assert.throws(() => vault.reveal(added.id, 'nope-nope'), /Wrong master passphrase/);
  assert.equal(vault.reveal(added.id, 'master-pass-1').password, 'reveal-me-123');
});

test('lock and auto-lock wipe access', () => {
  const dir = tempDir();
  let now = 1000;
  const vault = new Vault(dir, { autoLockMs: 5000, now: () => now });
  vault.create('master-pass-1');
  vault.add({ origin: 'example.com', username: 'u', password: 'pw-value-123' });
  assert.equal(vault.unlocked, true);
  now += 6000;
  assert.equal(vault.unlocked, false);
  assert.equal(vault.findForUrl('https://example.com/'), null);
  assert.throws(() => vault.list(), /locked/);
});

test('redactSecrets removes passwords from records', () => {
  const text = 'typed s3cret-linkedin-pw into field; again s3cret-linkedin-pw';
  const out = redactSecrets(text, ['s3cret-linkedin-pw']);
  assert.ok(!out.includes('s3cret-linkedin-pw'));
  assert.ok(out.includes('[vault-redacted]'));
});

test('create refuses overwrite and short passphrases', () => {
  const dir = tempDir();
  const vault = new Vault(dir);
  assert.throws(() => vault.create('short'), /at least 8/);
  vault.create('long-enough-pass');
  assert.throws(() => vault.create('long-enough-pass'), /already exists/);
});
