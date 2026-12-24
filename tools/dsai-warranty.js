'use strict';

/* Warranty tracker (web v127, BACKLOG 138). */

const fs = require('node:fs');
const path = require('node:path');

function warrantyPath(learningDir) {
  return path.join(learningDir, 'warranties.json');
}

function loadWarranties(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(warrantyPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.warranties) ? parsed.warranties : [];
    return list
      .filter((w) => w && typeof w.item === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(w.expires || ''))
      .map((w) => ({ item: w.item.slice(0, 80), expires: w.expires }))
      .slice(0, 100);
  } catch {
    return [];
  }
}

function saveWarranties(learningDir, warranties) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = warrantyPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ warranties }, null, 2));
  fs.renameSync(temp, target);
}

function addWarranty(learningDir, item, expires) {
  const list = loadWarranties(learningDir)
    .filter((w) => w.item.toLowerCase() !== item.toLowerCase());
  list.push({ item: item.slice(0, 80), expires });
  saveWarranties(learningDir, list);
  return list;
}

function formatWarranties(warranties, now = new Date()) {
  if (!warranties.length) {
    return 'No warranties tracked. Try "warranty fridge expires 15/01/2028".';
  }
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const lines = warranties
    .slice().sort((a, b) => a.expires.localeCompare(b.expires))
    .map((w) => {
      const days = Math.round(
        (Date.parse(`${w.expires}T00:00:00Z`) - today) / 86400000);
      const state = days < 0 ? `expired ${-days} days ago`
        : days === 0 ? 'expires today' : `${days} days left`;
      return `- ${w.item}: ${state} (${w.expires})`;
    });
  return `Warranties:\n${lines.join('\n')}`;
}

function parseWarrantyRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(my warranties|warranties|my documents|document expiry)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:warranty|document)\s+(.+?)\s+expires\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})[.!?]?$/i) ||
    value.match(/^my\s+(passport|licence|license|visa)\s+expires\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})[.!?]?$/i);
  if (match) {
    const parts = match[2].split(/[/-]/).map(Number);
    const pad = (n) => String(n).padStart(2, '0');
    const expires = parts[0] > 31
      ? `${parts[0]}-${pad(parts[1])}-${pad(parts[2])}`
      : `${parts[2]}-${pad(parts[1])}-${pad(parts[0])}`;
    return { action: 'add', item: match[1].trim(), expires };
  }
  return null;
}

module.exports = {
  warrantyPath, loadWarranties, saveWarranties, addWarranty,
  formatWarranties, parseWarrantyRequest
};
