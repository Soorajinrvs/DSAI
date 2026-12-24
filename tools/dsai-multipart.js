'use strict';
/* Multi-part task planning (web v49): decompose, budget adaptively,
   deterministic calculator, population-comparison chain helpers,
   deterministic capabilities answer. Pure functions. */

function splitParts(text) {
  const t = String(text || '').trim();
  if (!t) return [];
  // Split on sentence/question boundaries, keep meaningful chunks.
  const chunks = t.split(/(?<=[?.!])\s+/).map(s => s.trim()).filter(s => s.length > 3);
  return chunks.length ? chunks : [t];
}

function detectMultipart(text) {
  const parts = splitParts(text);
  const t = String(text || '');
  const signals = [];
  if (parts.length >= 2) signals.push('multiple-parts');
  if (/\bcalculate\b|\d+(?:\.\d+)?\s*%/.test(t)) signals.push('calculation');
  if (/\btable\b/i.test(t)) signals.push('table');
  if (/\bwhich is (?:bigger|larger|smaller)\b/i.test(t)) signals.push('comparison');
  return { isMultipart: signals.length >= 2 || parts.length >= 3, parts, signals };
}

/* Adaptive budget: clear multi-part tasks get room to finish every
   part; simple tasks keep the tight default. */
function planBudget(text, base = { maxRounds: 8, maxCalls: 12 }) {
  const { isMultipart, parts } = detectMultipart(text);
  if (!isMultipart) return { ...base, parts, multipart: false };
  const extra = Math.min(parts.length, 6);
  return {
    maxRounds: Math.min(base.maxRounds + extra * 3, 26),
    maxCalls: Math.min(base.maxCalls + extra * 4, 36),
    parts, multipart: true
  };
}

function planText(text) {
  const { isMultipart, parts } = detectMultipart(text);
  if (!isMultipart) return '';
  return 'Multi-part task plan — complete EVERY part, reuse pages/data already fetched, ' +
    'do arithmetic exactly, and finish with the requested format (table if asked). Parts: ' +
    parts.map((p, i) => `${i + 1}) ${p}`).join(' ');
}

/* Deterministic calculator (never model arithmetic). */
function percentOf(value, percent) {
  return Math.round((Number(value) * Number(percent)) / 100);
}
function formatNumber(n) {
  return Number(n).toLocaleString('en-AU');
}

/* Population comparison shape, e.g. Perth/Fremantle task. General:
   two+ named places, population, optional percent, optional table. */
function parsePopulationTask(text) {
  const t = String(text || '');
  if (!/population/i.test(t)) return null;
  const places = [];
  const re = /(?:population of|What is|what's)\s+([A-Z][A-Za-z' -]+?)(?:'s population| population|\?|,|\.| from)/g;
  let m;
  while ((m = re.exec(t))) {
    const name = m[1].trim().replace(/\s+from$/i, '');
    if (name && !places.includes(name) && name.length <= 40) places.push(name);
  }
  // "Perth's population" / "Fremantle's population"
  const re2 = /([A-Z][A-Za-z' -]+?)'s population/g;
  while ((m = re2.exec(t))) {
    const name = m[1].trim().replace(/^.*?(?:What is|what's)\s+/i,'').trim();
    if (name && !places.includes(name)) places.push(name);
  }
  if (!places.length) return null;
  const pct = t.match(/(\d+(?:\.\d+)?)\s*%\s*of\s+(?:it|([A-Z][A-Za-z' -]+?))(?=[,.?]|\s+rounded)/);
  return {
    places: places.slice(0, 4),
    percent: pct ? Number(pct[1]) : null,
    percentOfPlace: pct && pct[2] ? pct[2].trim() : places[0],
    wantsTable: /\btable\b/i.test(t),
    source: /wikipedia/i.test(t) ? 'Wikipedia' : null
  };
}

function wikiUrl(place) {
  return 'https://en.wikipedia.org/wiki/' + encodeURIComponent(place.replace(/\s+/g, '_'));
}

/* Extract a population figure from a Wikipedia snapshot/page text.
   Prefers infobox-style "Population ... 2,309,338" and census lines. */
function extractPopulation(text) {
  const t = String(text || '');
  const patterns = [
    /Population.{0,80}?([\d]{1,3}(?:,\d{3}){1,3})/i,
    /population of\s+([\d]{1,3}(?:,\d{3}){1,3})/i,
    /([\d]{1,3}(?:,\d{3}){1,3})\s*(?:residents|people)/i
  ];
  for (const p of patterns) {
    const m = t.match(p);
    if (m) {
      const n = Number(m[1].replace(/,/g, ''));
      if (n >= 100) return n;
    }
  }
  return null;
}

function formatPopulationAnswer(task, populations) {
  const lines = [];
  const found = task.places.filter(p => populations[p]);
  for (const p of task.places) {
    lines.push(populations[p]
      ? `${p}'s population${task.source ? ` (from ${task.source})` : ''} is ${formatNumber(populations[p])}.`
      : `I couldn't confirm ${p}'s population from the page I opened.`);
  }
  let pctValue = null;
  if (task.percent !== null && populations[task.percentOfPlace]) {
    pctValue = percentOf(populations[task.percentOfPlace], task.percent);
    lines.push(`${task.percent}% of ${task.percentOfPlace} is ${formatNumber(pctValue)} (rounded to the nearest whole person).`);
  }
  if (found.length >= 2) {
    const sorted = [...found].sort((a, b) => populations[b] - populations[a]);
    lines.push(`${sorted[0]} is bigger than ${sorted[1]}.`);
  }
  if (task.wantsTable) {
    lines.push('', '| Item | Number |', '| --- | ---: |');
    for (const p of task.places) {
      lines.push(`| ${p} population | ${populations[p] ? formatNumber(populations[p]) : 'not confirmed'} |`);
      if (pctValue !== null && p === task.percentOfPlace) {
        lines.push(`| ${task.percent}% of ${p} | ${formatNumber(pctValue)} |`);
      }
    }
  }
  return lines.join('\n');
}

function detectCapabilitiesQuestion(text) {
  const t = String(text || '').trim().toLowerCase().replace(/[?.!]+$/, '');
  return /^(what can you do|what do you do|your capabilities|help|what are you able to do)$/.test(t);
}

function capabilitiesAnswer() {
  return [
    "Here's what I can do — all on this computer, private and offline-first:",
    '',
    '- **Chat & think** — answer, explain, write, summarise. Maths, percentages, unit conversions and dates are worked out instantly and exactly on this computer, no model needed.',
    '- **Browser & media** — open sites in your Chrome window, play the right song/video (ads skipped, playback verified), research pages like Wikipedia and finish multi-part tasks with tables.',
    '- **Automation & vault** — check accounts (e.g. LinkedIn) read-only, log in from your encrypted vault after you authorise, pause for MFA/age gates, one-sentence result. I never move money.',
    '- **Reminders** — say "remind me in 20 minutes to…" or "set a timer for 5 minutes"; exact and offline, announced here when due.',
    '- **Briefing** — say "daily briefing" for reminders, to-dos and automation at a glance.',
    '- **List & notes** — "add buy milk to my list", "list my todos", "mark 1 done", "note: …" — exact and offline.',
    '- **Memory** — say "remember that…" and I store it locally and recall it in later chats; "forget…" removes it. See the Memory panel.',
    '- **Files & documents** — work in approved folders, Word/Excel with your approval, attach a text file to chat.',
    '- **Learn & update** — I learn from tasks and corrections, and update/restart myself when you ask.',
    '- **Fit your hardware** — model ladder from 0.6B to 8B auto-switches to your free RAM, so I run on modest PCs too. Gemini is an optional teacher, never required.',
    '',
    'Try: "play Shararat on YouTube", "daily briefing", "commands" for every exact offline command, or ask me anything.'
  ].join('\n');
}

module.exports = {
  splitParts, detectMultipart, planBudget, planText,
  percentOf, formatNumber, parsePopulationTask, wikiUrl,
  extractPopulation, formatPopulationAnswer,
  detectCapabilitiesQuestion, capabilitiesAnswer
};
