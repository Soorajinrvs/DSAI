'use strict';

/*
 * DSAI Ultra — "train together" browser visibility.
 *
 * Direction (live, 2026-12-22): "instead of opening new tab why cant
 * we set to open in inbuild so u can also see it right, when we train
 * this model to more advanced it will be easier to open in the same
 * tab, so u can see and make required correction".
 *
 * Opt-in mode: DSAI's browser tool attaches to the user's Chrome
 * over CDP (Playwright MCP --cdp-endpoint, localhost only) so its
 * work happens in a tab the user can watch and share. Off by
 * default; never attach without the toggle. When Chrome is not
 * reachable with debugging, the chain falls back to the built-in
 * browser and the reply says so plainly, with the one-paste launch
 * instructions in the settings panel. Settings live in the local
 * learning dir only.
 *
 * Chrome 136+ (verified against the Chrome for Developers blog,
 * "Changes to remote debugging switches to improve security",
 * 2025-03-17): --remote-debugging-port is silently ignored when
 * Chrome runs on its DEFAULT data directory. The switch must be
 * accompanied by --user-data-dir pointing at a non-standard
 * directory. Live failure 2026-12-22: the v25 paste launched the
 * user's main profile with the flag, Chrome ignored it, and the
 * panel stayed "not reachable" through a full close/reopen. So
 * train-together uses a dedicated DSAI Chrome profile
 * (%LOCALAPPDATA%\DSAI\ChromeProfile): a separate, visible Chrome
 * window the user can watch and share, while their main profile,
 * logins, and tabs are never attached to or touched. It can run
 * alongside the main Chrome; no need to close anything.
 */

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({ useMyChrome: false, cdpPort: 9222 });

/** Dedicated DSAI Chrome profile (non-default data directory). */
const CHROME_PROFILE_DIR = '$env:LOCALAPPDATA\\DSAI\\ChromeProfile';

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

/**
 * One paste to launch the DSAI-profile Chrome with debugging so
 * DSAI can attach. The --user-data-dir is required since Chrome
 * 136: without it the debugging port is silently ignored on the
 * main profile. Opens the DSAI chat in that window too.
 */
function chromeRelaunchPaste(settings) {
  const s = normaliseSettings(settings);
  return `& "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe" ` +
    `--remote-debugging-port=${s.cdpPort} ` +
    `--user-data-dir="${CHROME_PROFILE_DIR}" http://127.0.0.1:8765/`;
}

function attachInstructions(settings, probe) {
  const s = normaliseSettings(settings);
  const detail = probe ? describeProbe(probe, s) : null;
  return [
    `Chrome is not reachable on 127.0.0.1:${s.cdpPort} yet.`,
    detail ? `What the check found: ${detail}` : null,
    'Since Chrome 136, Chrome blocks attaching to your main profile,',
    'so DSAI uses a separate DSAI Chrome profile — a visible window',
    'you can watch and share, while your main Chrome, logins, and',
    'tabs stay untouched. You do not need to close your normal',
    'Chrome. Paste this in PowerShell:',
    chromeRelaunchPaste(s),
    'First run is a fresh profile (sign-in optional; skip it if you',
    'like). Then ask DSAI again and its browser work will open in',
    'that Chrome window where you can watch it. If a DSAI-profile',
    'window is already open but unreachable, close that window first',
    'and paste again (the flag only applies to a fresh start of',
    'that profile).'
  ].filter(Boolean).join(' ');
}

function fallbackNote(settings) {
  const s = normaliseSettings(settings);
  return `Note: "Use my Chrome" is on, but Chrome was not reachable for ` +
    `attaching on 127.0.0.1:${s.cdpPort}, so I used the built-in browser ` +
    `this time. The Browser panel in the chat has the one-paste fix.`;
}

/**
 * Plain-language meaning of a probe outcome, so a failure explains
 * itself in the panel instead of just saying "not reachable".
 */
function describeProbe(probe, settings) {
  const s = normaliseSettings(settings);
  switch (probe && probe.reason) {
    case 'ok':
      return `connected to ${probe.browser || 'Chrome'} on 127.0.0.1:${s.cdpPort}.`;
    case 'toggle-off':
      return 'the toggle is off, so nothing was checked.';
    case 'connection-refused':
      return `nothing is listening on 127.0.0.1:${s.cdpPort} — the ` +
        'DSAI-profile Chrome is not running with debugging yet ' +
        '(Chrome ignores the debugging flag on your main profile).';
    case 'timeout':
      return `no answer from 127.0.0.1:${s.cdpPort} in time — something ` +
        'may be starting up or stuck; wait a few seconds and check again.';
    case 'bad-response':
      return `something answered on 127.0.0.1:${s.cdpPort} but it was ` +
        'not Chrome debugging — another program may be using that port.';
    default:
      if (probe && /^http-\d+$/.test(probe.reason || '')) {
        return `Chrome debugging on 127.0.0.1:${s.cdpPort} answered ` +
          `with an error (${probe.reason.replace('http-', 'HTTP ')}).`;
      }
      return `the check on 127.0.0.1:${s.cdpPort} failed for an ` +
        'unknown reason.';
  }
}

function classifyProbeError(error) {
  const name = error && error.name;
  if (name === 'TimeoutError' || name === 'AbortError') return 'timeout';
  const code = (error && error.cause && error.cause.code) ||
    (error && error.code) || '';
  const message = String((error && error.message) || '');
  if (code === 'ECONNREFUSED' || /ECONNREFUSED/.test(message)) {
    return 'connection-refused';
  }
  if (code === 'ETIMEDOUT' || /timed? ?out/i.test(message)) return 'timeout';
  return 'unreachable';
}

/**
 * Probe the local CDP endpoint. Injectable fetch for tests.
 * Returns { reachable, browser, reason } — never throws. Reason is
 * diagnostic: ok / toggle-off / connection-refused / timeout /
 * http-<status> / bad-response / unreachable.
 */
async function probeCdp(settings, fetchImpl = fetch, timeoutMs = 1500) {
  const endpoint = cdpEndpoint(settings);
  if (!endpoint) return { reachable: false, browser: null, reason: 'toggle-off' };
  let response;
  try {
    response = await fetchImpl(`${endpoint}/json/version`, {
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    return { reachable: false, browser: null, reason: classifyProbeError(error) };
  }
  if (!response.ok) {
    return { reachable: false, browser: null, reason: `http-${response.status}` };
  }
  try {
    const data = await response.json();
    if (!data || typeof data.Browser !== 'string' || !data.Browser) {
      return { reachable: false, browser: null, reason: 'bad-response' };
    }
    return { reachable: true, browser: data.Browser, reason: 'ok' };
  } catch {
    return { reachable: false, browser: null, reason: 'bad-response' };
  }
}

module.exports = {
  DEFAULT_SETTINGS,
  CHROME_PROFILE_DIR,
  normaliseSettings,
  loadSettings,
  saveSettings,
  cdpEndpoint,
  chromeRelaunchPaste,
  attachInstructions,
  fallbackNote,
  describeProbe,
  probeCdp
};
