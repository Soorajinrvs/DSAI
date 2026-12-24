'use strict';

/* Lent items (web v165, BACKLOG 166): "lent my drill to Alex". */

const fs = require('node:fs');
const path = require('node:path');

function lentPath(learningDir) {
  return path.join(learningDir, 'lent.json');
}

function loadLent(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(lentPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.items) ? parsed.items : [];
    return list
      .filter((i) => i && typeof i.item === 'string' && typeof i.who === 'string')
      .map((i) => ({
        item: i.item.slice(0, 80),
        who: i.who.slice(0, 60),
        returned: i.returned === true
      }))
      .slice(0, 200);
  } catch {
    return [];
  }
}

function saveLent(learningDir, items) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = lentPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ items }, null, 2));
  fs.renameSync(temp, target);
}

function addLent(learningDir, item, who) {
  const items = loadLent(learningDir);
  items.push({ item: item.slice(0, 80), who: who.slice(0, 60), returned: false });
  saveLent(learningDir, items);
  return items;
}

function formatLent(items) {
  const open = items.filter((i) => !i.returned);
  if (!open.length) return 'Nothing lent out. Try "lent my drill to Alex".';
  return `Lent out:\n${open.map((i) => `- ${i.item} → ${i.who}`).join('\n')}`;
}

function parseLentRequest(text) {
  if (typeof text !== 'string' || text.length > 140) return null;
  const value = text.trim();
  if (/^(what have i lent|lent items|my lent items)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  let match = value.match(/^lent\s+(?:my\s+|the\s+)?(.+?)\s+to\s+([A-Z][a-z]+)[.!?]?$/);
  if (match) {
    return { action: 'add', item: match[1].trim(), who: match[2].trim() };
  }
  match = value.match(/^(.+?) returned\s+(?:my\s+|the\s+)?(.+?)[.!?]?$/i);
  if (match) {
    return { action: 'return', who: match[1].trim(), item: match[2].trim() };
  }
  return null;
}

module.exports = {
  lentPath, loadLent, saveLent, addLent, formatLent, parseLentRequest
};
