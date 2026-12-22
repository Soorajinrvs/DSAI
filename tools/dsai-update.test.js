'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const update = require('./dsai-update');

/**
 * Stub git runner: map from joined args (or prefix) to a result.
 * Records every call so tests can assert the exact git sequence.
 */
function stubRunner(responses) {
  const calls = [];
  const runner = async (args) => {
    const key = args.join(' ');
    calls.push(key);
    for (const [prefix, result] of Object.entries(responses)) {
      if (key === prefix || key.startsWith(prefix)) {
        return { ok: true, code: 0, stdout: '', stderr: '', ...result };
      }
    }
    return { ok: false, code: 1, stdout: '', stderr: `unstubbed: ${key}` };
  };
  runner.calls = calls;
  return runner;
}

function baseResponses(overrides = {}) {
  return {
    'fetch origin main': {},
    'rev-parse HEAD': { stdout: 'aaaa1111\n' },
    'rev-parse origin/main': { stdout: 'bbbb2222\n' },
    'rev-list --count HEAD..origin/main': { stdout: '3\n' },
    'rev-list --count origin/main..HEAD': { stdout: '0\n' },
    'log -1 --format=%s origin/main': { stdout: 'DSAI Ultra: shiny improvement\n' },
    'status --porcelain': { stdout: '' },
    ...overrides
  };
}

test('check: behind reports count and latest subject', async () => {
  const runner = stubRunner(baseResponses());
  const check = await update.checkForUpdate({ repoRoot: '/repo', runner });
  assert.equal(check.state, 'behind');
  assert.equal(check.behind, 3);
  assert.equal(check.latestSubject, 'DSAI Ultra: shiny improvement');
  assert.match(check.message, /Update available — 3 new improvements/);
  assert.match(check.message, /shiny improvement/);
});

test('check: up to date when nothing behind', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count HEAD..origin/main': { stdout: '0\n' }
  }));
  const check = await update.checkForUpdate({ repoRoot: '/repo', runner });
  assert.equal(check.state, 'up-to-date');
  assert.equal(check.message, 'DSAI is up to date.');
});

test('check: offline fetch failure is unknown and honest, never throws', async () => {
  const runner = stubRunner({
    'fetch origin main': { ok: false, code: 128, stderr: 'Could not resolve host' }
  });
  const check = await update.checkForUpdate({ repoRoot: '/repo', runner });
  assert.equal(check.state, 'unknown');
  assert.match(check.message, /Couldn't check for updates/);
  assert.match(check.message, /offline/);
});

test('check: diverged when both behind and ahead; dirty detected', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count origin/main..HEAD': { stdout: '2\n' },
    'status --porcelain': { stdout: ' M tools/dsai-web.js\n' }
  }));
  const check = await update.checkForUpdate({ repoRoot: '/repo', runner });
  assert.equal(check.state, 'diverged');
  assert.equal(check.ahead, 2);
  assert.equal(check.dirty, true);
});

test('apply: refuses mid-job and touches nothing', async () => {
  const runner = stubRunner(baseResponses());
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner, isBusy: () => true,
    spawnRestart: () => { throw new Error('must not restart'); }
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'busy');
  assert.match(result.message, /task is still running/);
  assert.deepEqual(runner.calls, []);
});

test('apply: clean fast-forward pull, then restart helper spawned', async () => {
  const runner = stubRunner(baseResponses({
    'pull --ff-only origin main': { stdout: 'Fast-forward\n' }
  }));
  let restartOptions = null;
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner, port: 8765,
    spawnRestart: (options) => { restartOptions = options; }
  });
  assert.equal(result.ok, true);
  assert.equal(result.updated, true);
  assert.equal(result.restarting, true);
  assert.equal(result.from, 'aaaa1111');
  assert.equal(result.to, 'bbbb2222');
  assert.ok(runner.calls.includes('pull --ff-only origin main'));
  assert.equal(restartOptions.port, 8765);
  assert.match(result.message, /restarting myself/);
});

test('apply: dirty tree is stashed before pulling, and reported', async () => {
  const runner = stubRunner(baseResponses({
    'status --porcelain': { stdout: ' M tools/dsai-web.js\n?? scratch.txt\n' },
    'stash push': { stdout: 'Saved working directory\n' },
    'pull --ff-only origin main': {}
  }));
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner, spawnRestart: () => {},
    now: () => new Date('2026-12-22T06:00:00Z')
  });
  assert.equal(result.ok, true);
  assert.equal(result.stashed, true);
  const stashIndex = runner.calls.findIndex((c) => c.startsWith('stash push --include-untracked'));
  const pullIndex = runner.calls.indexOf('pull --ff-only origin main');
  assert.ok(stashIndex >= 0 && stashIndex < pullIndex, 'stash happens before pull');
  assert.match(result.message, /stashed safely/);
});

test('apply: diverged history gets a backup branch before reset', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count origin/main..HEAD': { stdout: '1\n' },
    'branch dsai-backup-': {},
    'reset --hard origin/main': {}
  }));
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner, spawnRestart: () => {},
    now: () => new Date('2026-12-22T06:00:00Z')
  });
  assert.equal(result.ok, true);
  assert.match(result.backupBranch, /^dsai-backup-20261222060000$/);
  const branchIndex = runner.calls.findIndex((c) => c.startsWith('branch dsai-backup-'));
  const resetIndex = runner.calls.indexOf('reset --hard origin/main');
  assert.ok(branchIndex >= 0 && branchIndex < resetIndex, 'backup before reset');
  assert.ok(!runner.calls.some((c) => c.startsWith('pull')), 'no ff pull when diverged');
});

test('apply: pull failure keeps old version, honest message, no restart', async () => {
  const runner = stubRunner(baseResponses({
    'pull --ff-only origin main': { ok: false, code: 1, stderr: 'fatal: not possible to fast-forward' }
  }));
  let restarted = false;
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner,
    spawnRestart: () => { restarted = true; }
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'pull-failed');
  assert.equal(restarted, false);
  assert.match(result.message, /current version keeps running/);
});

test('apply: already up to date does nothing', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count HEAD..origin/main': { stdout: '0\n' }
  }));
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner,
    spawnRestart: () => { throw new Error('must not restart'); }
  });
  assert.equal(result.ok, true);
  assert.equal(result.updated, false);
  assert.ok(!runner.calls.some((c) => c.startsWith('pull')));
});

test('restart helper: Windows stops the listener then runs the launcher', () => {
  const helper = update.buildRestartHelper({
    platform: 'win32', repoRoot: 'C:\\Users\\Example\\DSAI', port: 8765
  });
  assert.equal(helper.command, 'powershell.exe');
  assert.match(helper.script, /Start-Sleep -Seconds 2/);
  assert.match(helper.script, /Get-NetTCPConnection -LocalPort 8765 -State Listen/);
  assert.match(helper.script, /Stop-Process -Id \$listenerPid -Force/);
  assert.match(helper.script, /-File '.*start-dsai-web\.ps1' -NoPause -NoOpen/);
  // Verification + one retry + logging (live 2026-12-22: pull
  // landed, old process kept serving, panel said up to date).
  assert.match(helper.script, /for \(\$attempt = 1; \$attempt -le 3; \$attempt\+\+\)/);
  assert.match(helper.script, /Invoke-RestMethod -Uri 'http:\/\/127\.0\.0\.1:8765\/api\/status'/);
  assert.match(helper.script, /verified: new server answering/);
  assert.match(helper.script, /did not verify/);
});

test('restart helper: Windows verifies expected version and logs to update.log', () => {
  const helper = update.buildRestartHelper({
    platform: 'win32', repoRoot: 'C:\\Users\\Example\\DSAI', port: 8765,
    expectedVersion: 35, logFile: 'C:\\Users\\Example\\learning\\update.log'
  });
  assert.match(helper.script, /\$status\.version -ge 35/);
  assert.match(helper.script, /Add-Content -LiteralPath 'C:\\Users\\Example\\learning\\update\.log'/);
  assert.match(helper.script, /restart-helper: /);
});

test('restart helper: POSIX kills the old pid then starts node detached', () => {
  const helper = update.buildRestartHelper({
    platform: 'linux', repoRoot: '/home/example/DSAI', port: 8765, pid: 4242
  });
  assert.equal(helper.command, 'sh');
  assert.match(helper.script, /watchdog alive/);
  assert.match(helper.script, /kill 4242/);
  assert.match(helper.script, /while \[ \$attempt -le 3 \]/);
  assert.match(helper.script, /verified new server/);
  assert.match(helper.script, /DSAI_WEB_PORT=8765 nohup node '\/home\/example\/DSAI\/tools\/dsai-web\.js'/);
});

test('check: git current but running older than disk is restart-needed, never up to date', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count HEAD..origin/main': { stdout: '0\n' }
  }));
  const check = await update.checkForUpdate({
    repoRoot: '/repo', runner, runningVersion: 33, diskVersion: 35
  });
  assert.equal(check.state, 'restart-needed');
  assert.equal(check.runningVersion, 33);
  assert.equal(check.diskVersion, 35);
  assert.match(check.message, /Update downloaded — restart needed to finish/);
  assert.match(check.message, /running v33, downloaded v35/);
});

test('check: running matches disk and git current is up to date', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count HEAD..origin/main': { stdout: '0\n' }
  }));
  const check = await update.checkForUpdate({
    repoRoot: '/repo', runner, runningVersion: 35, diskVersion: 35
  });
  assert.equal(check.state, 'up-to-date');
});

test('check: restart-needed surfaces even when fetch fails offline', async () => {
  const runner = stubRunner({
    'fetch origin main': { ok: false, code: 128, stderr: 'Could not resolve host' }
  });
  const check = await update.checkForUpdate({
    repoRoot: '/repo', runner, runningVersion: 33, diskVersion: 35
  });
  assert.equal(check.state, 'restart-needed');
});

test('apply: restart-needed restarts only — no pull — with expected version', async () => {
  const runner = stubRunner(baseResponses({
    'rev-list --count HEAD..origin/main': { stdout: '0\n' }
  }));
  let restartOptions = null;
  const result = await update.applyUpdate({
    repoRoot: '/repo', runner, port: 8765,
    runningVersion: 33, diskVersion: 35,
    spawnRestart: (options) => { restartOptions = options; }
  });
  // diskVersion override is check-only; apply reads disk for the
  // helper expectation, so assert the restart happened and no
  // pull/stash/reset was attempted.
  assert.equal(result.ok, true);
  assert.equal(result.updated, true);
  assert.equal(result.reason, 'restart-needed');
  assert.equal(result.restarting, true);
  assert.ok(restartOptions, 'restart helper spawned');
  assert.ok(!runner.calls.some((c) => c.startsWith('pull')));
  assert.ok(!runner.calls.some((c) => c.startsWith('stash')));
  assert.match(result.message, /restarting myself now to finish/);
});

test('diskWebVersion parses the version on disk', () => {
  const version = update.diskWebVersion(path.join(__dirname, '..'));
  assert.equal(typeof version, 'number');
  assert.ok(version >= 35);
});

test('chat command detection is narrow and deterministic', () => {
  assert.deepEqual(update.detectUpdateCommand('update yourself'), { action: 'apply' });
  assert.deepEqual(update.detectUpdateCommand('Update DSAI please.'), { action: 'apply' });
  assert.deepEqual(update.detectUpdateCommand('upgrade yourself'), { action: 'apply' });
  assert.deepEqual(update.detectUpdateCommand('check for updates'), { action: 'check' });
  assert.deepEqual(update.detectUpdateCommand('are you up to date?'), { action: 'check' });
  assert.equal(update.detectUpdateCommand('update my LinkedIn profile'), null);
  assert.equal(update.detectUpdateCommand('what is the latest update on Perth weather'), null);
  assert.equal(update.detectUpdateCommand(''), null);
});

test('settings: auto-update off by default, round-trips in learning dir', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-update-test-'));
  try {
    assert.deepEqual(update.loadSettings(dir), { autoUpdate: false });
    assert.deepEqual(update.saveSettings(dir, { autoUpdate: true }), { autoUpdate: true });
    assert.deepEqual(update.loadSettings(dir), { autoUpdate: true });
    assert.deepEqual(update.saveSettings(dir, { autoUpdate: 'yes' }), { autoUpdate: false });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('describeUpdate: singular improvement wording', () => {
  assert.match(
    update.describeUpdate({ state: 'behind', behind: 1, latestSubject: 'One fix' }),
    /Update available — 1 new improvement\. Latest: One fix/);
});

test('web UI: update panel, banner wording, 30-minute recheck, reload notice', () => {
  const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
  assert.match(html, /id="update-panel"/);
  assert.match(html, /id="update-now"[^>]*>Update now</);
  assert.match(html, /id="update-auto"/);
  assert.match(html, /Update automatically when idle/);
  assert.match(html, /\/api\/update\/check/);
  assert.match(html, /\/api\/update\/apply/);
  assert.match(html, /setInterval\(loadUpdateCheck, 30 \* 60 \* 1000\)/);
  assert.match(html, /Updated to v\$\{updatedTo\}/);
  assert.match(html, /status\.version !== knownVersion/);
  // v32 live: page never reloaded itself after self-update.
  // Reload polling must time out hanging fetches, bypass cache,
  // watch down-then-up, and survive background-tab throttling.
  assert.match(html, /AbortController/);
  assert.match(html, /cache: "no-store"/);
  assert.match(html, /watchForUpdateReload/);
  assert.match(html, /dsai-update-pending/);
  assert.match(html, /sawDown/);
  assert.match(html, /visibilitychange/);
  // Restart-needed truth (live 2026-12-22): panel shows Restart
  // now instead of "up to date" when downloaded > running, page
  // knows its own version, status falls back for old servers.
  assert.match(html, /restart-needed/);
  assert.match(html, /Restart now/);
  assert.match(html, /const PAGE_VERSION = \d+;/);
  assert.match(html, /knownVersion < PAGE_VERSION/);
  assert.match(html, /plainController/);
});

test('web API: update settings round-trip and check shape', async (t) => {
  const { spawn } = require('node:child_process');
  const http = require('node:http');
  const { once } = require('node:events');
  const probe = http.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const webPort = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-update-web-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [path.join(__dirname, 'dsai-web.js')], {
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_LEARNING_DIR: learningDir,
      DSAI_MODEL_URL: 'http://127.0.0.1:9'
    },
    stdio: 'ignore'
  });
  t.after(() => { try { child.kill('SIGTERM'); } catch {} });
  const base = `http://127.0.0.1:${webPort}`;
  let settings = null;
  for (let attempt = 0; attempt < 50 && !settings; attempt++) {
    try {
      const response = await fetch(`${base}/api/update/settings`, {
        signal: AbortSignal.timeout(500)
      });
      if (response.ok) settings = (await response.json()).settings;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.deepEqual(settings, { autoUpdate: false });
  const saved = await fetch(`${base}/api/update/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ autoUpdate: true })
  });
  assert.deepEqual((await saved.json()).settings, { autoUpdate: true });
  const checkResponse = await fetch(`${base}/api/update/check`);
  assert.equal(checkResponse.ok, true);
  const { check } = await checkResponse.json();
  assert.ok(['up-to-date', 'behind', 'diverged', 'unknown', 'restart-needed'].includes(check.state));
  assert.equal(typeof check.runningVersion, 'number');
  assert.equal(typeof check.diskVersion, 'number');
  assert.equal(typeof check.behind, 'number');
  assert.equal(typeof check.message, 'string');
});

test('web UI: update lifecycle states grey out no-op buttons (live 2026-12-22)', () => {
  const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
  // Central renderer + every lifecycle state.
  assert.match(html, /function renderUpdateState\(state, message\)/);
  for (const state of ['checking', 'available', 'restart-needed',
    'downloading', 'restarting', 'ready', 'unknown']) {
    assert.match(html, new RegExp(`"${state}"`), state);
  }
  // Greyed-out styling for disabled buttons.
  assert.match(html, /#update-panel button:disabled/);
  assert.match(html, /grayscale\(1\)/);
  assert.match(html, /cursor: not-allowed/);
  // Ready: clear versioned wording, button disabled with reason.
  assert.match(html, /Up to date — v\$\{version\} ready\./);
  assert.match(html, /Updated to v\$\{updatedTo\} — restarted and ready\./);
  assert.match(html, /Already up to date — nothing to do/);
  // Busy states disable both buttons; available/restart enable.
  assert.match(html, /checkButton\.disabled = busy/);
  assert.match(html, /nowButton\.disabled = false/);
  assert.match(html, /nowButton\.disabled = true/);
  // Initial markup starts greyed while checking.
  assert.match(html, /id="update-now"[^>]*disabled/);
  assert.match(html, /data-state="checking"/);
  // Pill shows version + ready after restart.
  assert.match(html, /v\$\{status\.version\} ready/);
});

test('restart watchdog: file-based spawn, no -Command, no taskkill /T suicide', () => {
  const helper = update.buildRestartHelper({
    platform: 'win32', repoRoot: 'C:\\DSAI', port: 8765,
    expectedVersion: 50, logFile: 'C:\\learning\\update.log'
  });
  assert.ok(!helper.args.includes('-Command'));
  assert.ok(helper.args.includes('-File'));
  assert.equal(helper.scriptExtension, '.ps1');
  assert.ok(!/taskkill\.exe \/PID \$listenerPid \/F \/T/.test(helper.script));
  // Watchdog logs alive BEFORE sleeping, so a silent no-run is visible.
  assert.ok(helper.script.indexOf('watchdog alive') <
    helper.script.indexOf('Start-Sleep'));
  assert.match(helper.script, /launcher exit code/);
});

test('spawnRestart writes script file and logs spawn (POSIX)', async () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-restart-'));
  const result = update.spawnRestart({
    platform: 'linux', repoRoot: '/nonexistent-dsai', port: 9,
    pid: 999999, delaySeconds: 0, expectedVersion: 999,
    learningDir: dir, logFile: path.join(dir, 'update.log')
  });
  assert.ok(fs.existsSync(result.scriptFile));
  assert.match(fs.readFileSync(path.join(dir, 'update.log'), 'utf8'),
    /watchdog spawned pid=/);
});

test('lastRestartFailure surfaces plain reason, clears after verified', () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-restart-'));
  fs.writeFileSync(path.join(dir, 'update.log'),
    't restart-helper: watchdog alive\n' +
    't restart-helper: RESTART FAILED after 3 attempts: expected v50\n');
  assert.match(update.lastRestartFailure(dir), /RESTART FAILED/);
  fs.appendFileSync(path.join(dir, 'update.log'),
    't restart-helper: verified: new server answering v50 on attempt 1\n');
  assert.equal(update.lastRestartFailure(dir), null);
  assert.ok(update.lastRestartLog(dir).length >= 3);
});
