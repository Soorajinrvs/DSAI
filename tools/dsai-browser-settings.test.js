'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const settings = require('./dsai-browser-settings');
const { buildPlaywrightCommand, ALLOWED_TOOLS } = require('./playwright-mcp-filter');
const { McpRegistry } = require('./dsai-mcp');

test('visible Chrome on by default; explicit off never attaches', () => {
  assert.deepEqual(settings.normaliseSettings(null), { useMyChrome: true, cdpPort: 9222 });
  assert.equal(settings.normaliseSettings({ useMyChrome: false }).useMyChrome, false);
  assert.equal(settings.cdpEndpoint({ useMyChrome: false, cdpPort: 9222 }), null);
  assert.equal(settings.cdpEndpoint(null), null);
  assert.equal(
    settings.cdpEndpoint({ useMyChrome: true, cdpPort: 9222 }),
    'http://127.0.0.1:9222');
});

test('CDP port parsing rejects junk and out-of-range ports', () => {
  assert.equal(settings.normaliseSettings({ useMyChrome: true, cdpPort: '9333' }).cdpPort, 9333);
  assert.equal(settings.normaliseSettings({ cdpPort: 80 }).cdpPort, 9222);
  assert.equal(settings.normaliseSettings({ cdpPort: 99999 }).cdpPort, 9222);
  assert.equal(settings.normaliseSettings({ cdpPort: 'evil' }).cdpPort, 9222);
  assert.equal(settings.normaliseSettings({ useMyChrome: 'yes' }).useMyChrome, true);
});

test('new installs default to visible Chrome; explicit off persists', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-browser-settings-'));
  assert.deepEqual(settings.loadSettings(dir), { useMyChrome: true, cdpPort: 9222 });
  settings.saveSettings(dir, { useMyChrome: false, cdpPort: 9444 });
  assert.deepEqual(settings.loadSettings(dir), { useMyChrome: false, cdpPort: 9444 });
  fs.writeFileSync(path.join(dir, 'browser-settings.json'), 'not json');
  assert.deepEqual(settings.loadSettings(dir), { useMyChrome: true, cdpPort: 9222 });
});

test('probe: toggle off never probes; reachable Chrome reported', async () => {
  let probed = false;
  const off = await settings.probeCdp({ useMyChrome: false }, async () => { probed = true; });
  assert.equal(off.reachable, false);
  assert.equal(probed, false);

  const on = await settings.probeCdp({ useMyChrome: true, cdpPort: 9222 }, async (url) => {
    assert.equal(url, 'http://127.0.0.1:9222/json/version');
    return { ok: true, json: async () => ({ Browser: 'Chrome/131.0' }) };
  });
  assert.deepEqual(on, { reachable: true, browser: 'Chrome/131.0', reason: 'ok' });

  const down = await settings.probeCdp({ useMyChrome: true }, async () => {
    const error = new Error('fetch failed');
    error.cause = { code: 'ECONNREFUSED' };
    throw error;
  });
  assert.equal(down.reachable, false);
  assert.equal(down.reason, 'connection-refused');
});

test('probe diagnostics distinguish refused, timeout, HTTP, bad response', async () => {
  const refused = await settings.probeCdp({ useMyChrome: true }, async () => {
    throw new Error('connect ECONNREFUSED 127.0.0.1:9222');
  });
  assert.equal(refused.reason, 'connection-refused');
  assert.match(settings.describeProbe(refused, { cdpPort: 9222 }),
    /nothing is listening on 127\.0\.0\.1:9222/);

  const timeout = await settings.probeCdp({ useMyChrome: true }, async () => {
    const error = new Error('The operation timed out');
    error.name = 'TimeoutError';
    throw error;
  });
  assert.equal(timeout.reason, 'timeout');
  assert.match(settings.describeProbe(timeout, {}), /no answer .* in time/);

  const http = await settings.probeCdp({ useMyChrome: true }, async () => (
    { ok: false, status: 403, json: async () => ({}) }));
  assert.equal(http.reason, 'http-403');
  assert.match(settings.describeProbe(http, {}), /HTTP 403/);

  const bad = await settings.probeCdp({ useMyChrome: true }, async () => (
    { ok: true, json: async () => ({ hello: 'not chrome' }) }));
  assert.equal(bad.reason, 'bad-response');
  assert.match(settings.describeProbe(bad, {}), /not Chrome debugging/);

  const notJson = await settings.probeCdp({ useMyChrome: true }, async () => (
    { ok: true, json: async () => { throw new Error('nope'); } }));
  assert.equal(notJson.reason, 'bad-response');
});

test('fallback wording plain; paste uses dedicated DSAI profile (Chrome 136+)', () => {
  const note = settings.fallbackNote({ useMyChrome: true, cdpPort: 9222 });
  assert.match(note, /could not open your Chrome window.*built-in browser/);
  assert.match(note, /Open my Chrome window/);
  assert.doesNotMatch(note, /PowerShell|paste/i);
  assert.match(settings.visibleChromeNote(), /Opened in your Chrome window/);
  assert.doesNotMatch(note, /Error|ECONNREFUSED|\{/);
  // Chrome 136+ silently ignores --remote-debugging-port on the
  // default data directory; the paste must carry a non-default
  // --user-data-dir or attach can never work (live failure).
  const paste = settings.chromeRelaunchPaste({ cdpPort: 9222 });
  assert.match(paste, /chrome\.exe" --remote-debugging-port=9222/);
  assert.match(paste, /--user-data-dir="\$env:LOCALAPPDATA\\DSAI\\ChromeProfile"/);
  assert.match(paste, /http:\/\/127\.0\.0\.1:8765\/$/);
  const instructions = settings.attachInstructions(
    { useMyChrome: true }, { reachable: false, reason: 'connection-refused' });
  assert.match(instructions, /Chrome 136/);
  assert.match(instructions, /separate DSAI Chrome profile/);
  assert.match(instructions, /main Chrome, logins, and tabs stay untouched/);
  assert.match(instructions, /do not need to close your normal Chrome/);
  assert.match(instructions, /nothing is listening/);
  assert.match(instructions, /Open my Chrome window/);
  assert.match(instructions, /no PowerShell, no paste/);
  assert.match(instructions, /sign-in optional/);
});

test('helper script launches DSAI-profile Chrome, closes nothing', () => {
  const script = fs.readFileSync(
    path.join(__dirname, 'start-dsai-chrome.ps1'), 'utf8');
  assert.match(script, /--remote-debugging-port=/);
  assert.match(script, /DSAI\\ChromeProfile/);
  assert.match(script, /--user-data-dir=/);
  assert.doesNotMatch(script, /Stop-Process|taskkill/i);
});

test('playwright command: CDP only for localhost endpoints', () => {
  assert.match(buildPlaywrightCommand({}), /--browser chrome$/);
  assert.match(
    buildPlaywrightCommand({ DSAI_BROWSER_CDP_ENDPOINT: 'http://127.0.0.1:9222' }),
    /--cdp-endpoint http:\/\/127\.0\.0\.1:9222$/);
  assert.match(
    buildPlaywrightCommand({ DSAI_BROWSER_CDP_ENDPOINT: 'http://example.com:9222' }),
    /--browser chrome$/);
  assert.match(
    buildPlaywrightCommand({ DSAI_BROWSER_CDP_ENDPOINT: 'http://127.0.0.1:9222; rm -rf' }),
    /--browser chrome$/);
});

test('screenshot tool is allowed through the MCP filter', () => {
  assert.equal(ALLOWED_TOOLS.has('browser_take_screenshot'), true);
});

test('registry mode switch closes the running browser client', () => {
  const registry = new McpRegistry();
  let closed = false;
  registry.clients.set('browser', { close: () => { closed = true; } });
  registry.setBrowserCdpEndpoint('http://127.0.0.1:9222');
  assert.equal(closed, true);
  assert.equal(registry.clients.has('browser'), false);
  assert.equal(registry.browserCdpEndpoint, 'http://127.0.0.1:9222');
  registry.setBrowserCdpEndpoint(null);
  assert.equal(registry.browserCdpEndpoint, null);
});


test('auto-launch: toggle on + unreachable launches, waits, attaches', async () => {
  let probes = 0; let launches = 0; const logs = [];
  const ready = await settings.ensureChromeReachable(
    { useMyChrome: true, cdpPort: 9222 },
    {
      probe: async () => (++probes < 3
        ? { reachable: false, reason: 'connection-refused' }
        : { reachable: true, browser: 'Chrome/131', reason: 'ok' }),
      launch: () => { launches += 1; return { command: 'chrome.exe' }; },
      sleep: async () => {},
      log: (line) => logs.push(line)
    });
  assert.equal(ready.reachable, true);
  assert.equal(ready.launched, true);
  assert.equal(launches, 1);
  assert.match(logs.join(' '), /launched DSAI Chrome window/);
});

test('auto-launch: toggle off or already reachable never launches', async () => {
  let launches = 0;
  const launch = () => { launches += 1; return { command: 'chrome' }; };
  const off = await settings.ensureChromeReachable(
    { useMyChrome: false }, { launch, probe: async () => ({ reachable: true }) });
  assert.equal(off.reachable, false);
  assert.equal(off.launched, false);
  const on = await settings.ensureChromeReachable(
    { useMyChrome: true },
    { launch, probe: async () => ({ reachable: true, browser: 'Chrome', reason: 'ok' }) });
  assert.equal(on.reachable, true);
  assert.equal(on.launched, false);
  assert.equal(launches, 0);
});

test('auto-launch: launch failure or timeout falls back honestly', async () => {
  const failed = await settings.ensureChromeReachable(
    { useMyChrome: true },
    {
      probe: async () => ({ reachable: false, reason: 'connection-refused' }),
      launch: () => { throw new Error('no chrome'); },
      sleep: async () => {}
    });
  assert.equal(failed.reachable, false);
  assert.equal(failed.launched, false);
  const timedOut = await settings.ensureChromeReachable(
    { useMyChrome: true },
    {
      probe: async () => ({ reachable: false, reason: 'connection-refused' }),
      launch: () => ({ command: 'chrome' }),
      sleep: async () => {},
      timeoutMs: 1, pollMs: 1
    });
  assert.equal(timedOut.reachable, false);
  assert.equal(timedOut.launched, true);
});

test('launch command: Windows + POSIX use dedicated profile + CDP port', () => {
  const win = settings.chromeLaunchCommand(
    { useMyChrome: true, cdpPort: 9222 },
    { platform: 'win32',
      env: { ProgramFiles: 'C:\\Program Files', LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local' },
      existsSync: () => true });
  assert.match(win.command, /chrome\.exe$/);
  assert.ok(win.args.includes('--remote-debugging-port=9222'));
  assert.ok(win.args.some((a) => a.startsWith('--user-data-dir=') && a.includes('DSAI')));
  const posix = settings.chromeLaunchCommand(
    { useMyChrome: true, cdpPort: 9333 },
    { platform: 'linux', env: {}, existsSync: () => false });
  assert.match(posix.command, /chrome|chromium/);
  assert.ok(posix.args.includes('--remote-debugging-port=9333'));
  assert.ok(posix.args.some((a) => a.startsWith('--user-data-dir=')));
});

test('panel: one-button open flow, plain default-on disclosure', () => {
  const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
  assert.match(html, /id="open-my-chrome"[^>]*>Open my Chrome window</);
  assert.match(html, /launch: true/);
  assert.match(html, /On by default so nothing happens in a mystery browser/);
  assert.match(html, /opens it automatically when a task needs it/);
});
