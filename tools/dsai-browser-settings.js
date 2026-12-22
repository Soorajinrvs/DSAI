'use strict';

/*
 * DSAI Ultra — "train together" browser visibility.
 *
 * Direction (live, 2026-12-22): "instead of opening new tab why cant
 * we set to open in inbuild so u can also see it right, when we train
 * this model to more advanced it will be easier to open in the same
 * tab, so u can see and make required correction".
 *
 * Visible-Chrome mode: DSAI's browser tool attaches to the user's
 * Chrome over CDP (Playwright MCP --cdp-endpoint, localhost only)
 * so its work happens in a window the user can watch and share.
 * ON by default for new installs (live direction 2026-12-22:
 * work in a mystery new browser confuses users); the panel
 * discloses it plainly and turning it off is one click, preserved
 * forever. When the window is not running, the server launches
 * the dedicated DSAI profile itself and waits for CDP — no paste,
 * no manual step. Only if that fails does the chain fall back to
 * the built-in browser, and the reply says so in one plain
 * sentence. Settings live in the local learning dir only.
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
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const DEFAULT_SETTINGS = Object.freeze({ useMyChrome: true, cdpPort: 9222 });

/** Dedicated DSAI Chrome profile (non-default data directory). */
const CHROME_PROFILE_DIR = '$env:LOCALAPPDATA\\DSAI\\ChromeProfile';

function normaliseSettings(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const port = Number(raw.cdpPort);
  return {
    useMyChrome: raw.useMyChrome !== false,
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
  if (!settings || typeof settings !== 'object') return null;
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
    'DSAI opens its work in a visible Chrome window so you can',
    'watch it — a separate DSAI Chrome profile, so your main Chrome,',
    'logins, and tabs stay untouched (Chrome 136 blocks attaching',
    'to your main profile; you do not need to close your normal',
    'Chrome, and sign-in optional).',
    detail ? `Right now: ${detail}` : null,
    'Click "Open my Chrome window" and DSAI launches it for you —',
    'no PowerShell, no paste.'
  ].filter(Boolean).join(' ');
}

function visibleChromeNote() {
  return 'Opened in your Chrome window — you can watch it there.';
}

function fallbackNote(settings) {
  return 'Note: I could not open your Chrome window this time, so ' +
    'I used the built-in browser. Open Settings \u2192 Browser and ' +
    'click "Open my Chrome window", then ask me again.';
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


/**
 * Command that launches the dedicated DSAI-profile Chrome with
 * debugging. Windows mirrors tools/start-dsai-chrome.ps1 candidate
 * paths; POSIX uses the usual Chrome/Chromium names. The profile
 * dir is always non-default (Chrome 136 requirement).
 */
function chromeLaunchCommand(settings, deps = {}) {
  const s = normaliseSettings(settings);
  const platform = deps.platform || process.platform;
  const env = deps.env || process.env;
  const exists = deps.existsSync || fs.existsSync;
  const args = [`--remote-debugging-port=${s.cdpPort}`];
  if (platform === 'win32') {
    const localAppData = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    const profileDir = path.join(localAppData, 'DSAI', 'ChromeProfile');
    const candidates = [
      env.ProgramFiles && path.join(env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      env['ProgramFiles(x86)'] && path.join(env['ProgramFiles(x86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe')
    ].filter(Boolean);
    const command = candidates.find((c) => exists(c)) || candidates[0];
    return { command, args: [...args, `--user-data-dir=${profileDir}`, 'http://127.0.0.1:8765/'], profileDir };
  }
  const profileDir = platform === 'darwin'
    ? path.join(os.homedir(), 'Library', 'Application Support', 'DSAI', 'ChromeProfile')
    : path.join(os.homedir(), '.local', 'share', 'dsai', 'chrome-profile');
  const candidates = platform === 'darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  const command = candidates.find((c) => !c.includes('/') || exists(c)) || candidates[0];
  return { command, args: [...args, `--user-data-dir=${profileDir}`, 'http://127.0.0.1:8765/'], profileDir };
}

function launchChrome(settings, deps = {}) {
  const { command, args, profileDir } = chromeLaunchCommand(settings, deps);
  try { fs.mkdirSync(profileDir, { recursive: true }); } catch { /* Chrome creates it */ }
  const spawnImpl = deps.spawn || spawn;
  const child = spawnImpl(command, args, { detached: true, stdio: 'ignore' });
  // Missing Chrome surfaces as an async 'error' event — swallow it
  // so a failed launch can never crash the chat server; the CDP
  // wait then times out and the reply falls back honestly.
  if (child && typeof child.on === 'function') child.on('error', () => {});
  if (child && typeof child.unref === 'function') child.unref();
  return { command, args, profileDir };
}

/**
 * Make visible Chrome ready: probe; if unreachable and the toggle
 * is on (consent given), launch the DSAI-profile window ourselves
 * and wait (bounded) for CDP to answer. Never launches when the
 * toggle is off. Injectable deps for tests.
 */
async function ensureChromeReachable(settings, deps = {}) {
  const s = normaliseSettings(settings);
  if (!s.useMyChrome) {
    return { reachable: false, launched: false, probe: { reachable: false, reason: 'toggle-off' } };
  }
  const probeImpl = deps.probe || ((cfg) => probeCdp(cfg));
  const sleep = deps.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const log = deps.log || (() => {});
  let probe = await probeImpl(s);
  if (probe.reachable) return { reachable: true, launched: false, probe };
  let launched = false;
  try {
    const info = (deps.launch || launchChrome)(s, deps);
    launched = true;
    log(`browser mode: launched DSAI Chrome window (${info.command}) — waiting for CDP on 127.0.0.1:${s.cdpPort}`);
  } catch (error) {
    log(`browser mode: Chrome launch failed (${String(error.message).slice(0, 120)})`);
    return { reachable: false, launched: false, probe };
  }
  const deadline = Date.now() + (deps.timeoutMs ?? 15000);
  while (Date.now() < deadline) {
    await sleep(deps.pollMs ?? 500);
    probe = await probeImpl(s);
    if (probe.reachable) {
      log(`browser mode: DSAI Chrome window reachable (${probe.browser || 'Chrome'})`);
      return { reachable: true, launched, probe };
    }
  }
  log(`browser mode: DSAI Chrome window did not answer CDP in time (${probe.reason})`);
  return { reachable: false, launched, probe };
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
  visibleChromeNote,
  fallbackNote,
  chromeLaunchCommand,
  launchChrome,
  ensureChromeReachable,
  describeProbe,
  probeCdp
};
