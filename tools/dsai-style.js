'use strict';

/*
 * Answer style (web v70, BACKLOG 87): brief / normal / detailed,
 * persisted locally, scoped into the system prompt. Brief also
 * helps small rungs finish faster; detailed is there when the
 * user wants depth. Deterministic answers are unaffected.
 */

const fs = require('node:fs');
const path = require('node:path');

const STYLES = ['brief', 'normal', 'detailed'];

const STYLE_LINES = {
  brief: 'Answer style: brief. Lead with the answer in one or two sentences; add detail only when asked or when safety needs it.',
  normal: '',
  detailed: 'Answer style: detailed. Explain the reasoning, cover the important caveats, and use headings or lists when they help.'
};

function stylePath(learningDir) {
  return path.join(learningDir, 'answer-style.json');
}

const CREATIVITY = { precise: 0.2, balanced: 0.7, creative: 1.0 };

function loadSettings(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(stylePath(learningDir), 'utf8'));
    return {
      style: STYLES.includes(parsed.style) ? parsed.style : 'normal',
      creativity: Object.hasOwn(CREATIVITY, parsed.creativity) ? parsed.creativity : 'balanced'
    };
  } catch {
    return { style: 'normal', creativity: 'balanced' };
  }
}

function saveSettings(learningDir, patch) {
  const current = loadSettings(learningDir);
  const next = {
    style: STYLES.includes(patch && patch.style) ? patch.style : current.style,
    creativity: Object.hasOwn(CREATIVITY, patch && patch.creativity)
      ? patch.creativity : current.creativity
  };
  fs.mkdirSync(learningDir, { recursive: true });
  const target = stylePath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(next, null, 2));
  fs.renameSync(temp, target);
  return next;
}

function loadStyle(learningDir) {
  return loadSettings(learningDir).style;
}

function saveStyle(learningDir, style) {
  return saveSettings(learningDir, { style }).style;
}

function temperatureFor(learningDir) {
  return CREATIVITY[loadSettings(learningDir).creativity];
}

function parseStyleRequest(text) {
  if (typeof text !== 'string' || text.length > 80) return null;
  const value = text.trim();
  if (/^(answer briefly|brief answers?|keep (it|answers?) (brief|short)|short answers?)[.!?]?$/i.test(value)) {
    return 'brief';
  }
  if (/^(detailed answers?|answer in detail|more detail( please)?)[.!?]?$/i.test(value)) {
    return 'detailed';
  }
  if (/^(normal answers?|answer normally|default style)[.!?]?$/i.test(value)) {
    return 'normal';
  }
  return null;
}

module.exports = { STYLES, STYLE_LINES, CREATIVITY, stylePath, loadStyle, saveStyle, loadSettings, saveSettings, temperatureFor, parseStyleRequest };
