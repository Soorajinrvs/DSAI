'use strict';

/* Medication log (web v132, BACKLOG 142): "took my vitamins". */

const fs = require('node:fs');
const path = require('node:path');

function medsPath(learningDir) {
  return path.join(learningDir, 'meds.json');
}

function loadMeds(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(medsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.events) ? parsed.events : [];
    return list
      .filter((e) => e && typeof e.name === 'string' && typeof e.at === 'string')
      .map((e) => ({ name: e.name.slice(0, 60), at: e.at }))
      .slice(-1000);
  } catch {
    return [];
  }
}

function saveMeds(learningDir, events) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = medsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ events }, null, 2));
  fs.renameSync(temp, target);
}

function logMed(learningDir, name, now = new Date()) {
  const events = loadMeds(learningDir);
  events.push({ name: name.slice(0, 60), at: now.toISOString() });
  saveMeds(learningDir, events);
  return events;
}

function formatMeds(events, now = new Date()) {
  if (!events.length) {
    return 'No medication logged. Try "took my vitamins".';
  }
  const latest = new Map();
  for (const e of events) latest.set(e.name.toLowerCase(), e);
  const lines = [...latest.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => {
      const hours = Math.round((now - Date.parse(e.at)) / 3600000);
      const when = hours < 1 ? 'just now'
        : hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
      return `- ${e.name}: last taken ${when}`;
    });
  return `Medication:\n${lines.join('\n')}`;
}

function parseMedRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(my medication|my meds|medication)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:i\s+)?took\s+(?:my\s+|the\s+)?([a-z][a-z\s-]{1,40}?)[.!?]?$/i);
  if (match && !/^(a\s+)?(break|nap|walk|shower|bath|seat|look|photo|picture|day off|holiday)$/i
      .test(match[1].trim())) {
    return { action: 'log', name: match[1].trim() };
  }
  return null;
}

module.exports = {
  medsPath, loadMeds, saveMeds, logMed, formatMeds, parseMedRequest
};
