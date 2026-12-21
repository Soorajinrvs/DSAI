'use strict';

/*
 * DSAI Ultra — "train together" browser visibility.
 *
 * Direction (live, 2026-12-22): "instead of opening new tab why cant
 * we set to open in inbuild so u can also see it right, when we train
 * this model to more advanced it will be easier to open in the same
 * tab, so u can see and make required correction".
 *
 * Opt-in mode: DSAI's browser tool attaches to the user's real Chrome
 * over CDP (Playwright MCP --cdp-endpoint, localhost only) so its work
 * happens in a tab the user can watch and share. Off by default; never
 * attach without the toggle. When Chrome is not reachable with
 * debugging, the chain falls back to the built-in browser and the
 * reply says so plainly, with the one-paste relaunch instructions in
 * the settings panel. Settings live in the local learning dir only.
 */

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({ useMyChrome: false, cdpPort: 9222 });

function normaliseSettings(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const port = Number(raw.cdpPort);
  return {
    useMyChrome: raw.useMyChrome === true,
    cdpPort: Number.isInteger(port) && port >= 1024 && port <= 65535
      ? port : DEFAULT_SETTINGS.cdpPort
  };
}

function settingsPath(learningDir) {
  return path.join(learningDir, 'browser-settings.json');
}

function loadSettings(learningDir) {
  try {
    return normaliseSettings(JSON.parse(fs.readFileSync(settingsPath(learningDir), 'utf8')));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(learningDir, input) {
  const settings = normaliseSettings(input);
  fs.mkdirSync(learningDir, { recursive: true });
  fs.writeFileSync(settingsPath(learningDir), `${JSON.stringify(settings, null, 2)}\n`);
  return settings;
}

/** CDP endpoint only when the toggle is on — localhost, always. */
function cdpEndpoint(settings) {
  const s = normaliseSettings(settings);
  return s.useMyChrome ? `http://127.0.0.1:${s.cdpPort}` : null;
}

/** One paste to relaunch Chrome with debugging so DSAI can attach. */
function chromeRelaunchPaste(settings) {
  const s = normaliseSettings(settings);
  return `& "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe" --remote-debugging-port=${s.cdpPort}`;
}

function attachInstructions(settings) {
  const s = normaliseSettings(settings);
  return [
    `Chrome is not reachable on 127.0.0.1:${s.cdpPort} yet.`,
    'Close every Chrome window first (the flag only applies to a fresh start),',
    'then paste this in PowerShell:',
    chromeRelaunchPaste(s),
    'Your tabs restore from Chrome history/session restore; then ask DSAI again',
    'and its browser work will open in your Chrome where you can watch it.'
  ].join(' ');
}

function fallbackNote(settings) {
  const s = normaliseSettings(settings);
  return `Note: "Use my Chrome" is on, but Chrome was not reachable for ` +
    `attaching on 127.0.0.1:${s.cdpPort}, so I used the built-in browser ` +
    `this time. The Browser panel in the chat has the one-paste fix.`;
}

/**
 * Probe the local CDP endpoint. Injectable fetch for tests.
 * Returns { reachable, browser } — never throws.
 */
async function probeCdp(settings, fetchImpl = fetch, timeoutMs = 1500) {
  const endpoint = cdpEndpoint(settings);
  if (!endpoint) return { reachable: false, browser: null, reason: 'toggle-off' };
  try {
    const response = await fetchImpl(`${endpoint}/json/version`, {
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) return { reachable: false, browser: null, reason: `http-${response.status}` };
    const data = await response.json();
    return { reachable: true, browser: data.Browser || null, reason: 'ok' };
  } catch {
    return { reachable: false, browser: null, reason: 'unreachable' };
  }
}

module.exports = {
  DEFAULT_SETTINGS,
  normaliseSettings,
  loadSettings,
  saveSettings,
  cdpEndpoint,
  chromeRelaunchPaste,
  attachInstructions,
  fallbackNote,
  probeCdp
};
