'use strict';

/*
 * DSAI Ultra — inbuilt safe vault (automation framework v1).
 *
 * A local encrypted credential store so automation recipes can log
 * in for the user after they authorise it once, instead of asking
 * again and again. Design rules, enforced here and in the harness:
 *
 * - The vault file lives in the local learning directory
 *   (vault.json), is gitignored, and never leaves the computer.
 * - Entries are encrypted with AES-256-GCM. The key is derived
 *   from a user master passphrase with scrypt (Node crypto, no
 *   dependencies). The passphrase is never stored, never logged,
 *   and never sent to the model.
 * - Unlocking keeps the derived key in server memory for the
 *   session only. Locking (button or auto-lock) wipes it. A wrong
 *   passphrase fails cleanly via GCM authentication; tampering
 *   with the file is detected the same way.
 * - The harness fills login fields directly, matched by site
 *   origin. A stored password never enters model context, chat
 *   replies, screenshots, or logs; callers must redact it from
 *   every record (see redactSecrets).
 * - Credential use is authorised per site (Allow once / Always
 *   allow / Decline in the approval UI). Remembered per-site
 *   authorisations live in permissions.json beside the category
 *   permissions and are revocable in the Permissions panel.
 *   MFA / OTP / CAPTCHA always pause for the user — the vault
 *   never bypasses them.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const VAULT_FILE = 'vault.json';
const SCRYPT_PARAMS = Object.freeze({ N: 16384, r: 8, p: 1, keyLength: 32 });
const DEFAULT_AUTO_LOCK_MS = 30 * 60 * 1000;

function vaultPath(dir) {
  return path.join(dir, VAULT_FILE);
}

function deriveKey(passphrase, salt) {
  return crypto.scryptSync(String(passphrase), salt, SCRYPT_PARAMS.keyLength, {
    N: SCRYPT_PARAMS.N, r: SCRYPT_PARAMS.r, p: SCRYPT_PARAMS.p,
    maxmem: 64 * 1024 * 1024
  });
}

function encryptJson(key, value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final()
  ]);
  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: ciphertext.toString('base64')
  };
}

function decryptJson(key, blob) {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm', key, Buffer.from(blob.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(blob.tag, 'base64'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(blob.data, 'base64')),
    decipher.final()
  ]);
  return JSON.parse(plaintext.toString('utf8'));
}

/** Normalise a site string/URL to an origin, or null. */
function normalizeOrigin(input) {
  if (typeof input !== 'string' || !input.trim()) return null;
  let text = input.trim().toLowerCase();
  if (!/^https?:\/\//.test(text)) text = `https://${text}`;
  try {
    const url = new URL(text);
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url.origin;
  } catch {
    return null;
  }
}

function originMatches(entryOrigin, pageUrl) {
  const a = normalizeOrigin(entryOrigin);
  const b = normalizeOrigin(pageUrl);
  return Boolean(a && b && a === b);
}

function normalizeEntry(input) {
  if (!input || typeof input !== 'object') return null;
  const origin = normalizeOrigin(input.origin || input.site || input.url);
  const username = typeof input.username === 'string' ? input.username.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!origin || !username || !password) return null;
  return {
    id: typeof input.id === 'string' && input.id
      ? input.id
      : crypto.randomUUID(),
    origin,
    username,
    password,
    label: typeof input.label === 'string' && input.label.trim()
      ? input.label.trim().slice(0, 80)
      : new URL(origin).hostname,
    updatedAt: new Date().toISOString()
  };
}

/** Masked view for lists/UI: never includes the password. */
function describeEntry(entry) {
  return {
    id: entry.id,
    origin: entry.origin,
    label: entry.label,
    username: entry.username,
    passwordMasked: '••••••••',
    updatedAt: entry.updatedAt || null
  };
}

/**
 * Replace every occurrence of each secret in text with a marker.
 * Used on tool results, logs, and replies so a filled password can
 * never leak into a record even if a page echoes it back.
 */
function redactSecrets(text, secrets) {
  let out = typeof text === 'string' ? text : String(text ?? '');
  for (const secret of secrets || []) {
    if (typeof secret === 'string' && secret.length >= 4) {
      out = out.split(secret).join('[vault-redacted]');
    }
  }
  return out;
}

class Vault {
  constructor(dir, options = {}) {
    this.dir = dir;
    this.key = null;
    this.entries = null;
    this.autoLockMs = Number.isFinite(options.autoLockMs)
      ? options.autoLockMs
      : DEFAULT_AUTO_LOCK_MS;
    this.lastUsedAt = 0;
    this._now = typeof options.now === 'function' ? options.now : Date.now;
  }

  exists() {
    return fs.existsSync(vaultPath(this.dir));
  }

  get unlocked() {
    if (!this.key) return false;
    if (this.autoLockMs > 0 && this._now() - this.lastUsedAt > this.autoLockMs) {
      this.lock();
      return false;
    }
    return true;
  }

  _touch() {
    this.lastUsedAt = this._now();
  }

  _readFile() {
    return JSON.parse(fs.readFileSync(vaultPath(this.dir), 'utf8'));
  }

  _writeFile(entries) {
    const salt = this._salt || crypto.randomBytes(16);
    this._salt = salt;
    const blob = encryptJson(this.key, { entries });
    const payload = {
      version: 1,
      kdf: 'scrypt',
      salt: salt.toString('base64'),
      ...blob
    };
    fs.mkdirSync(this.dir, { recursive: true });
    const target = vaultPath(this.dir);
    const tmp = `${target}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', { mode: 0o600 });
    fs.renameSync(tmp, target);
  }

  /**
   * Create a new vault protected by passphrase. Refuses to
   * overwrite an existing vault.
   */
  create(passphrase) {
    if (this.exists()) throw new Error('A vault already exists on this computer.');
    if (typeof passphrase !== 'string' || passphrase.length < 8) {
      throw new Error('Choose a master passphrase of at least 8 characters.');
    }
    this._salt = crypto.randomBytes(16);
    this.key = deriveKey(passphrase, this._salt);
    this.entries = [];
    this._writeFile(this.entries);
    this._touch();
    return this.status();
  }

  /**
   * Unlock with the master passphrase. Wrong passphrase (or a
   * tampered file) fails cleanly and leaves the vault locked.
   */
  unlock(passphrase) {
    if (!this.exists()) throw new Error('No vault exists yet. Create one first.');
    const file = this._readFile();
    const salt = Buffer.from(file.salt, 'base64');
    const key = deriveKey(passphrase, salt);
    let decoded;
    try {
      decoded = decryptJson(key, file);
    } catch {
      key.fill(0);
      throw new Error('Wrong master passphrase, or the vault file was changed. The vault stays locked.');
    }
    this._salt = salt;
    this.key = key;
    this.entries = Array.isArray(decoded.entries)
      ? decoded.entries.map(normalizeEntry).filter(Boolean)
      : [];
    this._touch();
    return this.status();
  }

  lock() {
    if (this.key) this.key.fill(0);
    this.key = null;
    this.entries = null;
    this.lastUsedAt = 0;
    return this.status();
  }

  status() {
    return {
      exists: this.exists(),
      unlocked: this.unlocked,
      entryCount: this.unlocked && this.entries ? this.entries.length : null,
      autoLockMs: this.autoLockMs
    };
  }

  _requireUnlocked() {
    if (!this.unlocked) throw new Error('The vault is locked. Unlock it in the Vault panel first.');
    this._touch();
  }

  list() {
    this._requireUnlocked();
    return this.entries.map(describeEntry);
  }

  add(input) {
    this._requireUnlocked();
    const entry = normalizeEntry(input);
    if (!entry) throw new Error('A vault entry needs a site, a username, and a password.');
    this.entries = this.entries.filter((e) => e.id !== entry.id);
    this.entries.push(entry);
    this._writeFile(this.entries);
    return describeEntry(entry);
  }

  update(id, input) {
    this._requireUnlocked();
    const existing = this.entries.find((e) => e.id === id);
    if (!existing) throw new Error('That vault entry no longer exists.');
    const merged = normalizeEntry({
      ...existing,
      ...input,
      id,
      password: input && input.password ? input.password : existing.password
    });
    if (!merged) throw new Error('A vault entry needs a site, a username, and a password.');
    this.entries = this.entries.map((e) => (e.id === id ? merged : e));
    this._writeFile(this.entries);
    return describeEntry(merged);
  }

  remove(id) {
    this._requireUnlocked();
    const before = this.entries.length;
    this.entries = this.entries.filter((e) => e.id !== id);
    if (this.entries.length === before) throw new Error('That vault entry no longer exists.');
    this._writeFile(this.entries);
    return { removed: true };
  }

  /**
   * Reveal one password. Requires re-entering the master
   * passphrase even when unlocked, so a walked-away session
   * cannot expose secrets.
   */
  reveal(id, passphrase) {
    this._requireUnlocked();
    const file = this._readFile();
    const key = deriveKey(passphrase, Buffer.from(file.salt, 'base64'));
    try {
      decryptJson(key, file);
    } catch {
      key.fill(0);
      throw new Error('Wrong master passphrase. The password was not shown.');
    }
    key.fill(0);
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) throw new Error('That vault entry no longer exists.');
    return { id: entry.id, origin: entry.origin, password: entry.password };
  }

  /** Entry for a page URL by exact origin match, or null. */
  findForUrl(pageUrl) {
    if (!this.unlocked) return null;
    this._touch();
    return this.entries.find((e) => originMatches(e.origin, pageUrl)) || null;
  }

  hasForUrl(pageUrl) {
    return Boolean(this.findForUrl(pageUrl));
  }
}

module.exports = {
  Vault,
  VAULT_FILE,
  vaultPath,
  normalizeOrigin,
  originMatches,
  normalizeEntry,
  describeEntry,
  redactSecrets,
  DEFAULT_AUTO_LOCK_MS
};
