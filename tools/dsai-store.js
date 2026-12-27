'use strict';

/*
 * Safe local JSON stores (web v681).
 *
 * Every DSAI store is a JSON file on the user's own computer. A
 * crash or power cut mid-write can truncate one; the old loaders
 * caught the parse error, returned empty, and the next add
 * silently overwrote whatever was left — total, silent data loss
 * on exactly the modest PCs DSAI is built for.
 *
 * readJsonStore never destroys evidence: a non-empty file that
 * will not parse is quarantined beside itself as
 * `<name>.corrupt-<timestamp>` (recoverable by hand or by a
 * future repair tool) and the caller starts fresh. A missing or
 * empty file is simply the fallback, no quarantine noise.
 * writeJsonStore writes via a temp file + rename so a crash
 * leaves either the old or the new file, never half of one.
 */

const fs = require('node:fs');
const path = require('node:path');

function quarantine(file) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let target = `${file}.corrupt-${stamp}`;
  let counter = 1;
  while (fs.existsSync(target)) {
    counter += 1;
    target = `${file}.corrupt-${stamp}-${counter}`;
  }
  fs.renameSync(file, target);
  return target;
}

function readJsonStore(file, fallback) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    return fallback;
  }
  if (!raw.trim()) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    try { quarantine(file); } catch { /* keep starting fresh */ }
    return fallback;
  }
}

function writeJsonStore(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, file);
}

module.exports = { readJsonStore, writeJsonStore, quarantine };
