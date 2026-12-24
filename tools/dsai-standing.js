'use strict';

/*
 * Standing instructions (web v82, BACKLOG 99): "always use
 * Australian spelling" said once, applied to every chat.
 * Local store, injected into the system prompt, list/clear in
 * chat. The preset idea from other local-AI tools, without an
 * account or a cloud.
 */

const fs = require('node:fs');
const path = require('node:path');

const MAX_INSTRUCTIONS = 20;

function standingPath(learningDir) {
  return path.join(learningDir, 'standing-instructions.json');
}

function loadStanding(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(standingPath(learningDir), 'utf8'));
    const list = Array.isArray(parsed.instructions) ? parsed.instructions : [];
    return list
      .filter((i) => typeof i === 'string' && i.trim())
      .map((i) => i.slice(0, 300))
      .slice(0, MAX_INSTRUCTIONS);
  } catch {
    return [];
  }
}

function saveStanding(learningDir, instructions) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = standingPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(
    { instructions: instructions.slice(0, MAX_INSTRUCTIONS) }, null, 2));
  fs.renameSync(temp, target);
}

function addStanding(learningDir, text) {
  const clean = String(text).replace(/\s+/g, ' ').trim().slice(0, 300);
  const list = loadStanding(learningDir);
  if (!list.some((i) => i.toLowerCase() === clean.toLowerCase())) {
    list.push(clean);
    saveStanding(learningDir, list);
  }
  return clean;
}

function clearStanding(learningDir, index) {
  const list = loadStanding(learningDir);
  if (Number.isInteger(index)) {
    const removed = list[index - 1] || null;
    if (removed) {
      list.splice(index - 1, 1);
      saveStanding(learningDir, list);
    }
    return removed;
  }
  saveStanding(learningDir, []);
  return list.length;
}

function standingPromptLine(learningDir) {
  const list = loadStanding(learningDir);
  if (!list.length) return '';
  return `Standing instructions from the user (always apply): ${list.join('; ')}.`;
}

function parseStandingRequest(text) {
  if (typeof text !== 'string' || text.length > 400) return null;
  const value = text.trim();
  if (/^(standing instructions|list standing instructions|my standing instructions)[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  let match = value.match(/^clear standing instruction\s+(\d+)[.!?]?$/i);
  if (match) return { action: 'clear', index: Number(match[1]) };
  if (/^clear (all )?standing instructions[.!?]?$/i.test(value)) {
    return { action: 'clear', index: null };
  }
  match = value.match(/^(?:standing instruction|from now on,?\s+always)[:\s]+(.+)$/i);
  if (match && match[1].trim().length >= 3) {
    return { action: 'add', text: match[1].trim().replace(/[.!]+$/, '') };
  }
  return null;
}

module.exports = {
  standingPath, loadStanding, addStanding, clearStanding,
  standingPromptLine, parseStandingRequest
};
