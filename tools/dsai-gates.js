'use strict';

/*
 * Seamless gate handling (live direction 2026-12-22: some sites
 * need a VPN on Wi-Fi, some need age verification — "all this
 * need to make seamless and effortless").
 *
 * Gates are classified from the page snapshot into distinct
 * states. DSAI never bypasses or fakes a gate: age verification
 * and login are the user's to complete in the visible Chrome
 * window; DSAI pauses with one plain banner, polls, and resumes
 * automatically when the gate clears. Geo/VPN blocks get one
 * sentence of guidance and periodic retry — DSAI does not
 * provide or bundle a VPN and never routes traffic itself.
 * Consent walls are dismissible (existing blocker handling).
 * Per-site cleared state is remembered locally so repeat visits
 * don't re-prompt unnecessarily (the site cookie does most).
 */

const fs = require('node:fs');
const path = require('node:path');

const GATE_PATTERNS = [
  ['age', /\b(age verification|verify your age|confirm your age|are you (?:over |)18|i am (?:over |)18|18\+|adults only|age[- ]gate)\b/i],
  ['geo', /\b(not available in your (?:country|region)|blocked in your (?:country|region)|geo[- ]?blocked|content is not available|access denied.*(?:country|region)|this (?:site|service) is (?:blocked|unavailable) in)\b/i],
  ['login', /\b(sign in|log in|login|create (?:an )?account)\b/i],
  ['consent', /\b(accept (?:all )?cookies|cookie (?:policy|consent|settings)|we value your privacy|reject all)\b/i]
];

/** Classify a snapshot: { kind: age|geo|login|consent|null }. */
function classifyGate(snapshotText) {
  const text = String(snapshotText || '');
  for (const [kind, pattern] of GATE_PATTERNS) {
    if (pattern.test(text)) return { kind };
  }
  return { kind: null };
}

function gateBanner(kind, siteName) {
  const site = siteName || 'This site';
  switch (kind) {
    case 'age':
      return `${site} needs age verification — complete it in the ` +
        'Chrome window and I will continue automatically.';
    case 'geo':
      return `${site} is blocked on this network — connect your ` +
        'VPN (Wi-Fi networks are often region-blocked), then I ' +
        'will continue automatically. DSAI does not provide a VPN.';
    case 'login':
      return `${site} needs you to log in — do it in the Chrome ` +
        'window and I will continue automatically.';
    case 'consent':
      return `${site} is showing a consent wall — I will dismiss ` +
        'it and continue.';
    default:
      return null;
  }
}

function gatesPath(learningDir) {
  return path.join(learningDir, 'gates.json');
}

function loadGateMemory(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(gatesPath(learningDir), 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

/** Remember a cleared gate per host (local only, no content). */
function rememberGateCleared(learningDir, host, kind) {
  if (!host || !kind) return;
  const memory = loadGateMemory(learningDir);
  memory[host] = { ...(memory[host] || {}), [kind]: Date.now() };
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.writeFileSync(gatesPath(learningDir), JSON.stringify(memory, null, 2));
  } catch { /* remembering never blocks the task */ }
}

function gateRemembered(learningDir, host, kind) {
  const memory = loadGateMemory(learningDir);
  return Boolean(memory[host] && memory[host][kind]);
}

/**
 * Pause/resume state machine, injectable for tests. Polls
 * snapshot() until the gate clears or the cap passes; for geo
 * blocks, retry() (reload) runs every retryEvery polls so a VPN
 * connecting mid-wait is picked up automatically.
 */
async function waitForGateClear(initialText, deps = {}) {
  const sleep = deps.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const pollMs = deps.pollMs ?? 5000;
  const capMs = deps.capMs ?? 180000;
  const retryEvery = deps.retryEvery ?? 6;
  let text = initialText;
  let gate = classifyGate(text);
  if (!gate.kind || gate.kind === 'consent') {
    return { cleared: true, gate, snapshotText: text, polls: 0 };
  }
  if (deps.onGate) deps.onGate(gate.kind);
  let polls = 0;
  let elapsed = 0;
  while (elapsed < capMs) {
    await sleep(pollMs);
    elapsed += pollMs;
    polls += 1;
    if (gate.kind === 'geo' && deps.retry && polls % retryEvery === 0) {
      await deps.retry();
    }
    text = await deps.snapshot();
    gate = classifyGate(text);
    if (!gate.kind || gate.kind === 'consent') {
      return { cleared: true, gate, snapshotText: text, polls };
    }
  }
  return { cleared: false, gate, snapshotText: text, polls };
}

module.exports = {
  classifyGate,
  gateBanner,
  loadGateMemory,
  rememberGateCleared,
  gateRemembered,
  waitForGateClear
};
