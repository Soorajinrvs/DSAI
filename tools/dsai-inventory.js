'use strict';

/* Home inventory (web v168, BACKLOG 168): items with values. */

const fs = require('node:fs');
const path = require('node:path');

function inventoryPath(learningDir) {
  return path.join(learningDir, 'inventory.json');
}

function loadInventory(learningDir) {
  try {
    const parsed = JSON.parse(
      fs.readFileSync(inventoryPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.items) ? parsed.items : [];
    return list
      .filter((i) => i && typeof i.name === 'string' && Number.isFinite(i.value))
      .map((i) => ({
        name: i.name.slice(0, 80),
        value: Math.max(0, Math.round(i.value * 100) / 100)
      }))
      .slice(0, 500);
  } catch {
    return [];
  }
}

function saveInventory(learningDir, items) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = inventoryPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ items }, null, 2));
  fs.renameSync(temp, target);
}

function addItem(learningDir, name, value) {
  const items = loadInventory(learningDir)
    .filter((i) => i.name.toLowerCase() !== name.toLowerCase());
  items.push({ name: name.slice(0, 80), value });
  saveInventory(learningDir, items);
  return items;
}

function formatInventory(items) {
  if (!items.length) {
    return 'No inventory yet. Try "inventory laptop $1500".';
  }
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const lines = items.slice().sort((a, b) => b.value - a.value)
    .map((i) => `- ${i.name}: $${i.value.toFixed(2)}`);
  return `Home inventory:\n${lines.join('\n')}\n` +
    `Total value: **$${total.toFixed(2)}**.`;
}

function parseInventoryRequest(text) {
  if (typeof text !== 'string' || text.length > 140) return null;
  const value = text.trim();
  if (/^(home inventory|my inventory)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^inventory\s+(.+?)\s+\$?([\d,]+(?:\.\d{1,2})?)[.!?]?$/i);
  if (match) {
    return {
      action: 'add',
      name: match[1].trim(),
      value: Number(match[2].replace(/,/g, ''))
    };
  }
  return null;
}

module.exports = {
  inventoryPath, loadInventory, saveInventory, addItem,
  formatInventory, parseInventoryRequest
};
