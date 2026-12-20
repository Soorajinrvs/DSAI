'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Static checks for resilient startup (web v20). The launchers are
// Windows PowerShell, so these assert the ordering and failure-handling
// properties in the source; live Windows behaviour is verified manually.

const webLauncher = fs.readFileSync(path.join(__dirname, 'start-dsai-web.ps1'), 'utf8');
const modelLauncher = fs.readFileSync(path.join(__dirname, 'start-dsai.ps1'), 'utf8');
const page = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');

// 1. Page first: the browser opens before the model is started, so a
// model failure can never leave the user with no page at all.
const pageOpenAt = webLauncher.indexOf('Start-Process $url');
const modelStartAt = webLauncher.indexOf('Starting the local CPU model');
assert.ok(pageOpenAt >= 0, 'web launcher opens the page');
assert.ok(modelStartAt >= 0, 'web launcher starts the model');
assert.ok(pageOpenAt < modelStartAt, 'page opens before the model starts');
const webStartAt = webLauncher.indexOf('dsai-web.js');
assert.ok(webStartAt >= 0 && webStartAt < modelStartAt, 'web server is ensured before the model');

// 2. Model failure is non-fatal: no throw on the model path, a fallback
// to the repo launcher, a saved error log, and a readable pause that
// can be opted out of with -NoPause.
const modelSection = webLauncher.slice(modelStartAt);
assert.ok(!/^\s*throw\b/m.test(modelSection), 'model failure path does not throw');
assert.ok(webLauncher.includes("Join-Path $PSScriptRoot 'start-dsai.ps1'"),
  'falls back to the repo model launcher');
assert.ok(webLauncher.includes('launcher-last-error.txt'), 'model failure is logged to a file');
assert.ok(webLauncher.includes('[switch]$NoPause'), '-NoPause switch exists');
assert.ok(webLauncher.includes('Read-Host'), 'failure pauses so the message stays readable');
assert.ok(webLauncher.includes('UserInteractive'), 'pause only in an interactive console');
// Port safety is preserved: an unrelated process on 8765 is never killed.
assert.ok(webLauncher.includes('No process was stopped'), 'port 8765 safety wording kept');
assert.ok(webLauncher.includes('$webStatus.version -ge 14'), 'web version >= 14 still accepted');

// 3. Cache flags are gated on the selected llama-server build's --help
// output; an older build starts without them instead of crashing.
assert.ok(modelLauncher.includes('function Get-CacheArgs'), 'cache-flag probe exists');
assert.ok(modelLauncher.includes("-ArgumentList '--help'"), 'probe runs llama-server --help');
assert.ok(modelLauncher.includes("if ($output -match '--cache-prompt')"),
  '--cache-prompt only when advertised');
assert.ok(modelLauncher.includes("if ($output -match '--cache-reuse')"),
  '--cache-reuse only when advertised');
assert.ok(modelLauncher.includes('Get-CacheArgs -Executable $selected.Server'),
  'probe runs against the selected server');
assert.ok(!modelLauncher.includes("'--cache-prompt', '--cache-reuse', '256',"),
  'cache flags are no longer passed unconditionally');
assert.ok(modelLauncher.includes(') + $cacheArgs + @('), 'probed cache args join the server arguments');

// 4. The page polls status and explains a not-running model in plain
// English, without clobbering transient status messages.
assert.ok(page.includes('setInterval(() => refreshStatus(false), 5000)'),
  'page polls /api/status every 5 seconds');
assert.ok(page.includes('Model not running — page is open; start the model or check the launcher window'),
  'clearer model-not-running text');
assert.ok(page.includes('MODEL_STATUS_TEXTS.has(statusEl.textContent)'),
  'polling only rewrites model-status text');
assert.ok(page.includes('refreshStatus(true)'), 'job completion forces a status reset');

console.log('dsai-launcher.test.js: all checks passed');
