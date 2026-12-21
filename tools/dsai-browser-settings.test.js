'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const settings = require('./dsai-browser-settings');
const { buildPlaywrightCommand, ALLOWED_TOOLS } = require('./playwright-mcp-filter');
const { McpRegistry } = require('./dsai-mcp');

test('toggle off by default: no CDP endpoint, never attaches', () => {
  assert.deepEqual(settings.normaliseSettings(null), { useMyChrome: false, cdpPort: 9222 });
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
  assert.equal(settings.normaliseSettings({ useMyChrome: 'yes' }).useMyChrome, false);
});

test('settings persist locally and corrupt files fall back to off', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-browser-settings-'));
  assert.deepEqual(settings.loadSettings(dir), { useMyChrome: false, cdpPort: 9222 });
  settings.saveSettings(dir, { useMyChrome: true, cdpPort: 9444 });
  assert.deepEqual(settings.loadSettings(dir), { useMyChrome: true, cdpPort: 9444 });
  fs.writeFileSync(path.join(dir, 'browser-settings.json'), 'not json');
  assert.deepEqual(settings.loadSettings(dir), { useMyChrome: false, cdpPort: 9222 });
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
    throw new Error('ECONNREFUSED');
  });
  assert.equal(down.reachable, false);
});

test('fallback wording and relaunch paste are plain and exact', () => {
  const note = settings.fallbackNote({ useMyChrome: true, cdpPort: 9222 });
  assert.match(note, /Use my Chrome.*built-in browser this time/);
  assert.doesNotMatch(note, /Error|ECONNREFUSED|\{/);
  assert.match(settings.chromeRelaunchPaste({ cdpPort: 9222 }),
    /chrome\.exe" --remote-debugging-port=9222/);
  assert.match(settings.attachInstructions({ useMyChrome: true }),
    /Close every Chrome window first/);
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
