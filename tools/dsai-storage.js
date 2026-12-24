'use strict';

/*
 * Storage care for modest PCs (web v60, BACKLOG 77).
 *
 * People with small disks should be able to see what DSAI keeps
 * on their computer and reclaim space safely. This reports the
 * learning-dir files by size and category, and the one cleanup
 * action deletes ONLY logs, the episodic trace log, restart
 * helpers and temp files. Lessons, chats, reminders, permissions
 * and the vault are never touched by cleanup — deleting those is
 * always an explicit, separate choice.
 */

const fs = require('node:fs');
const path = require('node:path');

function categoryFor(name) {
  if (name === 'vault.json') return 'protected';
  if (name.endsWith('.log') || name === 'traces.jsonl' ||
      name.startsWith('restart-helper.') || name.includes('.tmp-')) {
    return 'clearable';
  }
  return 'data';
}

function storageReport(learningDir) {
  let names = [];
  try {
    names = fs.readdirSync(learningDir);
  } catch {
    return { files: [], totalBytes: 0, clearableBytes: 0 };
  }
  const files = [];
  for (const name of names) {
    try {
      const stat = fs.statSync(path.join(learningDir, name));
      if (!stat.isFile()) continue;
      files.push({ name, bytes: stat.size, category: categoryFor(name) });
    } catch { /* file vanished mid-scan: skip */ }
  }
  files.sort((a, b) => b.bytes - a.bytes);
  return {
    files,
    totalBytes: files.reduce((sum, f) => sum + f.bytes, 0),
    clearableBytes: files
      .filter((f) => f.category === 'clearable')
      .reduce((sum, f) => sum + f.bytes, 0)
  };
}

function clearLogs(learningDir) {
  const report = storageReport(learningDir);
  let freedBytes = 0;
  const removed = [];
  for (const file of report.files) {
    if (file.category !== 'clearable') continue;
    try {
      fs.unlinkSync(path.join(learningDir, file.name));
      freedBytes += file.bytes;
      removed.push(file.name);
    } catch { /* already gone or locked: honest count only */ }
  }
  return { removed, freedBytes };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

module.exports = { categoryFor, storageReport, clearLogs, formatBytes };
