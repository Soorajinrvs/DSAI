'use strict';

/* Subscriptions (web v122, BACKLOG 134): monthly cost total. */

const fs = require('node:fs');
const path = require('node:path');

function subsPath(learningDir) {
  return path.join(learningDir, 'subscriptions.json');
}

function loadSubs(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(subsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [];
    return list
      .filter((s) => s && typeof s.name === 'string' && Number.isFinite(s.monthly))
      .map((s) => ({
        name: s.name.slice(0, 60),
        monthly: Math.max(0, Math.round(s.monthly * 100) / 100)
      }))
      .slice(0, 100);
  } catch {
    return [];
  }
}

function saveSubs(learningDir, subscriptions) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = subsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ subscriptions }, null, 2));
  fs.renameSync(temp, target);
}

function addSub(learningDir, name, monthly) {
  const list = loadSubs(learningDir)
    .filter((s) => s.name.toLowerCase() !== name.toLowerCase());
  list.push({ name: name.slice(0, 60), monthly });
  saveSubs(learningDir, list);
  return list;
}

function formatSubs(subscriptions) {
  if (!subscriptions.length) {
    return 'No subscriptions tracked. Try "add subscription Music $12.99/month".';
  }
  const total = subscriptions.reduce((sum, s) => sum + s.monthly, 0);
  const lines = subscriptions
    .slice().sort((a, b) => b.monthly - a.monthly)
    .map((s) => `- ${s.name}: $${s.monthly.toFixed(2)}/month`);
  return `Subscriptions:\n${lines.join('\n')}\n` +
    `Total: **$${total.toFixed(2)}/month** ($${(total * 12).toFixed(2)}/year).`;
}

function parseSubsRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim();
  if (/^(my subscriptions|subscriptions|subscription costs)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  let match = value.match(
    /^add subscription\s+(.+?)\s+\$?([\d,]+(?:\.\d{1,2})?)\s*(?:\/month|per month|monthly|a month)?[.!?]?$/i);
  if (match) {
    return {
      action: 'add',
      name: match[1].trim(),
      monthly: Number(match[2].replace(/,/g, ''))
    };
  }
  match = value.match(/^(?:cancel|remove) subscription\s+(.+?)[.!?]?$/i);
  if (match) return { action: 'remove', name: match[1].trim() };
  return null;
}

module.exports = {
  subsPath, loadSubs, saveSubs, addSub, formatSubs, parseSubsRequest
};
