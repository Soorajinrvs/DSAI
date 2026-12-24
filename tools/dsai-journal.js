'use strict';

/* Journal (web v112, BACKLOG 127): "journal: today was…" */

const fs = require('node:fs');
const path = require('node:path');

function journalPath(learningDir) {
  return path.join(learningDir, 'journal.json');
}

function loadJournal(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(journalPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.entries) ? parsed.entries : [];
    return list
      .filter((e) => e && typeof e.text === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''))
      .map((e) => ({ text: e.text.slice(0, 2000), date: e.date }))
      .slice(-1000);
  } catch {
    return [];
  }
}

function saveJournal(learningDir, entries) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = journalPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ entries }, null, 2));
  fs.renameSync(temp, target);
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addEntry(learningDir, text, now = new Date()) {
  const entries = loadJournal(learningDir);
  entries.push({ text: text.slice(0, 2000), date: todayKey(now) });
  saveJournal(learningDir, entries);
  return entries;
}

function formatRecent(entries, count = 5) {
  if (!entries.length) return 'No journal entries yet. Try "journal: today was…".';
  return ['Recent journal entries:',
    ...entries.slice(-count).reverse().map((e) => `- ${e.date}: ${e.text}`)].join('\n');
}

function parseJournalRequest(text) {
  if (typeof text !== 'string' || text.length > 2000) return null;
  const value = text.trim();
  if (/^(my journal|journal entries|recent journal)[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  const match = value.match(/^(?:journal|diary):\s*([\s\S]+)$/i) || value.match(/^dear diary,\s*([\s\S]+)$/i);
  if (match && match[1].trim().length >= 3) {
    return { action: 'add', text: match[1].trim() };
  }
  return null;
}

module.exports = {
  journalPath, loadJournal, saveJournal, todayKey, addEntry,
  formatRecent, parseJournalRequest
};
