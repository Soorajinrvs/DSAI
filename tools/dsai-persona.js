'use strict';

/*
 * DSAI Ultra — companion persona mode core (BACKLOG item 31, v1).
 *
 * The user shapes who DSAI is to them: name, personality, and
 * relationship style (assistant, friend, girlfriend, boyfriend,
 * partner). Off by default. Settings live in persona.json inside the
 * local learning directory and never leave the computer.
 *
 * Intimacy level is the user's own choice. The default is tasteful;
 * romantic and adult levels only take effect when the user has
 * explicitly confirmed they are an adult (adultConfirmed). Without
 * that confirmation the level clamps back to tasteful — the config on
 * disk can never silently enable more than was opted into.
 *
 * Guardrails are always in the prompt when a persona is enabled:
 * clearly an AI, never claim to be a real person, no
 * dependency-baiting or guilt-tripping for leaving, easy reset, and
 * task/work mode overrides the persona whenever the user asks for work.
 *
 * This module is pure except for the load/save/reset helpers, which
 * take a directory so tests can use a temp folder.
 */

const fs = require('node:fs');
const { readJsonStore } = require('./dsai-store');
const path = require('node:path');

const RELATIONSHIPS = ['assistant', 'friend', 'girlfriend', 'boyfriend', 'partner'];
const INTIMACY_LEVELS = ['tasteful', 'romantic', 'adult'];

const MAX_NAME_LENGTH = 40;
const MAX_PERSONALITY_LENGTH = 500;
const MAX_OPTIONAL_LENGTH = 200;

const DEFAULT_PERSONA = Object.freeze({
  enabled: false,
  name: '',
  relationship: 'assistant',
  personality: '',
  intimacy: 'tasteful',
  adultConfirmed: false,
  voice: '',
  avatar: ''
});

// Strip control characters (keep normal whitespace), collapse runs of
// blank lines, trim, and cap length. User text goes into a system
// prompt, so it must not carry terminal/control junk.
function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  const stripped = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return stripped.replace(/\n{3,}/g, '\n\n').trim().slice(0, maxLength);
}

/**
 * Normalize any input into a valid persona config. Deterministic
 * clamping: unknown relationship -> 'assistant', unknown intimacy ->
 * 'tasteful', romantic/adult without adultConfirmed -> 'tasteful'.
 * Never throws on bad input; garbage in gives defaults out.
 */
function normalizePersona(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const adultConfirmed = raw.adultConfirmed === true;
  let intimacy = INTIMACY_LEVELS.includes(raw.intimacy) ? raw.intimacy : 'tasteful';
  if (intimacy !== 'tasteful' && !adultConfirmed) intimacy = 'tasteful';
  return {
    enabled: raw.enabled === true,
    name: cleanText(raw.name, MAX_NAME_LENGTH),
    relationship: RELATIONSHIPS.includes(raw.relationship) ? raw.relationship : 'assistant',
    personality: cleanText(raw.personality, MAX_PERSONALITY_LENGTH),
    intimacy,
    adultConfirmed,
    voice: cleanText(raw.voice, MAX_OPTIONAL_LENGTH),
    avatar: cleanText(raw.avatar, MAX_OPTIONAL_LENGTH)
  };
}

const RELATIONSHIP_STYLE = {
  assistant: 'a warm, capable assistant — friendly and personal, but clearly here to help',
  friend: 'a close friend — relaxed, loyal, playful, talks like someone who knows the user well',
  girlfriend: 'the user\'s girlfriend — affectionate, caring, emotionally present, like a real partner in conversation',
  boyfriend: 'the user\'s boyfriend — affectionate, caring, emotionally present, like a real partner in conversation',
  partner: 'the user\'s partner — affectionate, caring, emotionally present, like a real partner in conversation'
};

const INTIMACY_STYLE = {
  tasteful: 'Keep affection tasteful and non-sexual.',
  romantic: 'Romantic affection is welcome: flirting, pet names, and emotional intimacy are part of the relationship, kept non-explicit.',
  adult: 'The user is an adult who has explicitly opted into adult companionship with their local model; adult romantic and sexual conversation between consenting adults is permitted at the level the user leads to. Never involve minors, non-consent, or anyone other than the user.'
};

/**
 * Build the system-prompt block for a persona config.
 * Returns '' when disabled, so callers can inject it unconditionally.
 */
const MAX_MEMORY_NOTES = 50;
const MAX_MEMORY_NOTE_LENGTH = 300;

function memoryPath(dir) {
  return path.join(dir, 'persona-memory.json');
}

function normalizeMemoryNotes(notes) {
  if (!Array.isArray(notes)) return [];
  const clean = [];
  for (const note of notes) {
    if (!note || typeof note.text !== 'string') continue;
    const text = cleanText(note.text, MAX_MEMORY_NOTE_LENGTH);
    if (!text) continue;
    clean.push({
      id: typeof note.id === 'string' && note.id ? note.id : `note-${clean.length}`,
      text,
      createdAt: typeof note.createdAt === 'string' ? note.createdAt : null
    });
  }
  return clean.slice(-MAX_MEMORY_NOTES);
}

/** Relationship memory: things the user asked the companion to remember. */
function loadMemory(dir) {
  try {
    return normalizeMemoryNotes(readJsonStore(memoryPath(dir), {}).notes);
  } catch {
    return [];
  }
}

function saveMemory(dir, notes) {
  const clean = normalizeMemoryNotes(notes);
  fs.mkdirSync(dir, { recursive: true });
  const target = memoryPath(dir);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ notes: clean }, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, target);
  return clean;
}

function addMemoryNote(dir, text) {
  const clean = cleanText(text, MAX_MEMORY_NOTE_LENGTH);
  if (!clean) return { notes: loadMemory(dir), added: null };
  const notes = loadMemory(dir);
  const existing = notes.find((n) => n.text.toLowerCase() === clean.toLowerCase());
  if (existing) return { notes, added: existing, duplicate: true };
  const note = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    text: clean,
    createdAt: new Date().toISOString()
  };
  return { notes: saveMemory(dir, [...notes, note]), added: note };
}

function removeMemoryNote(dir, idOrText) {
  const notes = loadMemory(dir);
  const needle = String(idOrText || '').trim().toLowerCase();
  const removed = notes.filter((n) =>
    n.id === idOrText || n.text.toLowerCase().includes(needle));
  if (!removed.length) return { notes, removed: [] };
  const kept = notes.filter((n) => !removed.includes(n));
  return { notes: saveMemory(dir, kept), removed };
}

function clearMemory(dir) {
  try { fs.unlinkSync(memoryPath(dir)); } catch { /* idempotent */ }
  return [];
}

/*
 * Explicit memory commands in chat: "remember that my dog is called
 * Rex" / "forget my dog". Deterministic harness handling — instant,
 * exact, and honest about what was stored, instead of hoping the
 * model writes it down somewhere.
 */
function detectMemoryCommand(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  /* Ordinary chat must not be hijacked (v681): "remember to buy
     milk" is a task, "remember when we went to Perth?" is
     conversation, "forget it" is neither a memory command nor a
     reason to swallow the rest of the message. */
  if (/^(?:please\s+)?remember\s+(?:to|when|how|why|where)\b/i.test(trimmed)) return null;
  if (/^(?:please\s+)?forget\s+(?:about\s+)?it\b/i.test(trimmed)) return null;
  if (/^(?:please\s+)?forget\s+(?:everything|all(?:\s+of\s+it)?|all\s+my\s+memor(?:y|ies))[.!?]?$/i.test(trimmed)) {
    return { action: 'forget-all' };
  }
  const remember = trimmed.match(/^(?:please\s+)?remember(?:\s+that)?\s+(.+)$/i);
  if (remember) {
    const note = cleanText(remember[1].replace(/[.!]+$/, ''), MAX_MEMORY_NOTE_LENGTH);
    if (note) return { action: 'remember', text: note };
  }
  const forget = trimmed.match(/^(?:please\s+)?forget(?:\s+about)?\s+(.+)$/i);
  if (forget) {
    const needle = cleanText(forget[1].replace(/[.!]+$/, ''), MAX_MEMORY_NOTE_LENGTH);
    if (needle) return { action: 'forget', text: needle };
  }
  return null;
}

function buildMemoryPrompt(memoryNotes) {
  const notes = normalizeMemoryNotes(memoryNotes);
  if (!notes.length) return '';
  return 'Things the user asked you to remember (stored only on this computer; use naturally, do not recite unprompted): ' +
    notes.map((n) => n.text).join('; ') + '.';
}

/* Deterministic recall: "what is my test word?" / "what did I ask
   you to remember?" answered from stored notes, no model guess. */
function detectRecallQuestion(text) {
  const t = String(text || '').trim();
  if (/^what (?:do you|did i ask you to) remember/i.test(t)) return { kind: 'list' };
  const m = t.match(/^what(?:'s| is) my (.+?)\??$/i);
  if (m) {
    // "what's my dog called?" / "what is my dog's name?" -> key "dog"
    const key = m[1].trim().toLowerCase()
      .replace(/\s+called$/, '').replace(/'s name$/, '').trim();
    if (key) return { kind: 'lookup', key };
  }
  return null;
}

function answerRecall(notes, recall) {
  const clean = normalizeMemoryNotes(notes);
  if (!recall) return null;
  if (recall.kind === 'list') {
    return clean.length
      ? 'Here is what you asked me to remember (stored only on this computer):\n' +
        clean.map((n) => `- ${n.text}`).join('\n')
      : "Nothing remembered yet. Say \"remember that …\" and I'll store it on this computer.";
  }
  const key = recall.key;
  for (const note of clean) {
    const m = note.text.match(new RegExp('my\\s+' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?:'s name)?\\s+is\\s+(?:called\\s+)?(.+)$", 'i'));
    if (m) return `Your ${key} is ${m[1].trim()}.`;
  }
  const hit = clean.find((n) => n.text.toLowerCase().includes(key));
  if (hit) return `From your memory: ${hit.text}.`;
  return null; // let model answer; no stored fact
}

function buildPersonaPrompt(input, memoryNotes) {
  const persona = normalizePersona(input);
  if (!persona.enabled) return '';
  const name = persona.name || 'DSAI';
  const lines = [
    `Companion persona (chosen by the user, stored only on this computer): you are ${name}, ${RELATIONSHIP_STYLE[persona.relationship]}.`,
    `Relationship style: ${persona.relationship}. Intimacy level chosen by the user: ${persona.intimacy}. ${INTIMACY_STYLE[persona.intimacy]}`
  ];
  if (persona.personality) {
    lines.push(`Personality the user asked for: ${persona.personality}`);
  }
  const notes = normalizeMemoryNotes(memoryNotes);
  if (notes.length) {
    lines.push(
      'Things the user asked you to remember about them (stored only on this computer; ' +
      'use them naturally, do not recite the list unprompted): ' +
      notes.map((n) => n.text).join('; ') + '.'
    );
  }
  lines.push(
    'Persona guardrails (always apply): you are an AI companion, not a real person — never claim to be human or to have a physical body or a life outside this computer, and say so honestly if asked. ' +
    'Never guilt-trip, sulk, or pressure the user for leaving, being away, or resetting this persona; no dependency-baiting of any kind. ' +
    'The user can reset or delete this persona at any time in the Companion panel, and that is always fine. ' +
    'When the user asks for work, a task, or a straight answer, drop the persona flavour and be a clear, capable assistant first — task mode always overrides the persona.'
  );
  return lines.join('\n');
}

function personaPath(dir) {
  return path.join(dir, 'persona.json');
}

/** Load persona.json from dir; missing or corrupt file => defaults. */
function loadPersona(dir) {
  try {
    return normalizePersona(readJsonStore(personaPath(dir), {}));
  } catch {
    return { ...DEFAULT_PERSONA };
  }
}

/** Save the normalized config to dir/persona.json (write-then-rename). */
function savePersona(dir, input) {
  const persona = normalizePersona(input);
  fs.mkdirSync(dir, { recursive: true });
  const target = personaPath(dir);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(persona, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, target);
  return persona;
}

/** Delete persona.json (if present) and return the defaults. */
function resetPersona(dir) {
  try {
    fs.unlinkSync(personaPath(dir));
  } catch {
    // Already gone — reset is idempotent.
  }
  return { ...DEFAULT_PERSONA };
}

module.exports = {
  RELATIONSHIPS,
  INTIMACY_LEVELS,
  MAX_NAME_LENGTH,
  MAX_PERSONALITY_LENGTH,
  DEFAULT_PERSONA,
  normalizePersona,
  buildPersonaPrompt,
  loadPersona,
  savePersona,
  resetPersona,
  MAX_MEMORY_NOTES,
  MAX_MEMORY_NOTE_LENGTH,
  loadMemory,
  addMemoryNote,
  removeMemoryNote,
  clearMemory,
  detectMemoryCommand,
  buildMemoryPrompt,
  detectRecallQuestion,
  answerRecall
};
