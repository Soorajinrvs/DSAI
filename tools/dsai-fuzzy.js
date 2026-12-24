'use strict';

/*
 * Typo-tolerant deterministic commands (web v62, BACKLOG 79).
 *
 * Real people type "remidn me in 20 minutes" and "lst my todos".
 * Without this, an exact command falls through to a small model
 * that may improvise. Only the leading command words are
 * normalised, only to a fixed verb list, and only within a small
 * edit distance — message content is never rewritten. Callers try
 * the original text first and the normalised text second, so a
 * correctly spelled command is never altered.
 */

const COMMAND_WORDS = [
  'remind', 'reminder', 'reminders', 'timer', 'list', 'show', 'add',
  'note', 'mark', 'cancel', 'delete', 'remove', 'briefing', 'daily',
  'update', 'check', 'remember', 'forget', 'play', 'watch', 'clear',
  'complete', 'finish'
];

// Words that must never be "corrected" into a command.
const NEVER = new Set(['not', 'no', 'ad', 'a', 'i', 'the', 'what', 'how', 'why', 'when']);

function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      // Transposed letters ("remidn") are the commonest typo: cost 1.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

function closestCommandWord(word) {
  const lower = word.toLowerCase();
  if (COMMAND_WORDS.includes(lower) || NEVER.has(lower) || lower.length < 3) {
    return null;
  }
  const maxDistance = lower.length >= 7 ? 2 : 1;
  let best = null;
  for (const candidate of COMMAND_WORDS) {
    if (Math.abs(candidate.length - lower.length) > maxDistance) continue;
    const distance = editDistance(lower, candidate);
    if (distance <= maxDistance && (!best || distance < best.distance)) {
      best = { candidate, distance };
    }
  }
  return best ? best.candidate : null;
}

/*
 * Normalise up to the first three words. Returns the rewritten
 * text, or null when nothing changed (callers then skip retrying).
 */
function normalizeCommand(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const words = text.trim().split(/\s+/);
  let changed = false;
  for (let i = 0; i < Math.min(3, words.length); i += 1) {
    const bare = words[i].replace(/[^a-z]/gi, '');
    if (!bare || bare !== words[i]) continue;
    const fixed = closestCommandWord(bare);
    if (fixed) {
      words[i] = fixed;
      changed = true;
    }
  }
  return changed ? words.join(' ') : null;
}

module.exports = { COMMAND_WORDS, editDistance, closestCommandWord, normalizeCommand };
