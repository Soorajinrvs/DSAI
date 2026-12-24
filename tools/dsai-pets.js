'use strict';

/* Pet care (web v130, BACKLOG 140): "fed the dog", "walked the dog". */

const fs = require('node:fs');
const path = require('node:path');

function petsPath(learningDir) {
  return path.join(learningDir, 'pets.json');
}

function loadPets(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(petsPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.events) ? parsed.events : [];
    return list
      .filter((e) => e && typeof e.pet === 'string' && typeof e.action === 'string' &&
        typeof e.at === 'string')
      .map((e) => ({ pet: e.pet.slice(0, 40), action: e.action, at: e.at }))
      .slice(-500);
  } catch {
    return [];
  }
}

function savePets(learningDir, events) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = petsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ events }, null, 2));
  fs.renameSync(temp, target);
}

function logPet(learningDir, pet, action, now = new Date()) {
  const events = loadPets(learningDir);
  events.push({ pet: pet.slice(0, 40), action, at: now.toISOString() });
  savePets(learningDir, events);
  return events;
}

function lastEvents(events) {
  const latest = new Map();
  for (const e of events) latest.set(`${e.pet}|${e.action}`, e);
  return [...latest.values()].sort((a, b) => a.pet.localeCompare(b.pet));
}

function formatPets(events, now = new Date()) {
  if (!events.length) {
    return 'No pet care logged. Try "fed the dog" or "walked the dog".';
  }
  const lines = lastEvents(events).map((e) => {
    const hours = Math.round((now - Date.parse(e.at)) / 3600000);
    const when = hours < 1 ? 'just now'
      : hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
    return `- ${e.pet} ${e.action}: ${when}`;
  });
  return `Pet care:\n${lines.join('\n')}`;
}

function parsePetRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return null;
  const value = text.trim();
  if (/^(pet care|my pets|pets)[.!?]?$/i.test(value)) {
    return { action: 'status' };
  }
  const match = value.match(
    /^(?:i\s+)?(fed|walked|groomed)\s+(?:the\s+|my\s+)?([a-z][a-z\s-]{1,30}?)[.!?]?$/i);
  if (match && !/^up\b/i.test(match[2].trim())) {
    return { action: 'log', verb: match[1].toLowerCase(), pet: match[2].trim() };
  }
  return null;
}

module.exports = {
  petsPath, loadPets, savePets, logPet, lastEvents, formatPets,
  parsePetRequest
};
