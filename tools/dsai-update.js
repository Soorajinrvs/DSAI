'use strict';

/*
 * DSAI Ultra — self-update.
 *
 * Direction (live, 2026-12-22): "keep fixing and keep checking u can
 * reload urself in my pc ... i kno u can find a way to do that
 * instead of me pasting this in my terminal". The user should never
 * have to paste `git pull; kill the 8765 listener; restart` again:
 * DSAI checks for updates herself, shows a plain banner, and on
 * "Update now" (or the chat command "update yourself", or the
 * opt-in auto-update toggle) pulls and restarts herself. The page
 * notices the new version and reloads, saying "Updated to vN".
 *
 * Safety:
 * - Never update mid-job: apply refuses plainly while a task runs.
 * - Local work is never lost. A dirty tree is stashed first
 *   (recoverable, reported); a diverged history gets a backup
 *   branch before any reset — the safe-reset lesson from the
 *   "refusing to merge unrelated histories" laptop incident.
 * - Fast-forward pull when possible; reset to origin/main only
 *   when diverged, after the backup branch exists.
 * - Learning / vault / permissions data live in the learning dir,
 *   outside the repo tree, and are never touched.
 * - Every git call is bounded with a timeout; a failed check
 *   (offline, no git) reports "couldn't check" and never blocks
 *   chat. A failed pull leaves the old version running, honestly.
 * - The restart helper is detached and waits ~2s, so the current
 *   server answers the request before it is replaced.
 * - Running-version truth (live 2026-12-22): git pull can land new
 *   code while the old server process keeps serving — the page
 *   HTML is read from disk per request, so the UI looks new while
 *   behaviour stays old, and a git-only check says "up to date".
 *   The check therefore also compares the RUNNING web version
 *   against the version on disk; a mismatch is "restart-needed",
 *   never "up to date", and apply/auto-update retry the restart.
 *   The restart helper verifies the new server answers with the
 *   expected version and retries stop/start once, logging to
 *   update.log.
 */

const { execFile, spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({ autoUpdate: false });
const CHECK_TIMEOUT_MS = 20 * 1000;
const APPLY_TIMEOUT_MS = 60 * 1000;

function repoRootDefault() {
  return path.resolve(__dirname, '..');
}

/* ---------------- settings (learning dir only) ---------------- */

function normaliseSettings(input) {
  const raw = input && typeof input === 'object' ? input : {};
  return { autoUpdate: raw.autoUpdate === true };
}

function settingsPath(learningDir) {
  return path.join(learningDir, 'update-settings.json');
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

function logUpdate(learningDir, line) {
  if (!learningDir) return;
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.appendFileSync(
      path.join(learningDir, 'update.log'),
      `${new Date().toISOString()} ${line}\n`);
  } catch { /* logging must never break an update */ }
}

/* ---------------- running vs disk version ---------------- */

/**
 * Web version of the code ON DISK (tools/dsai-web.js), or null.
 * The running server reports its own version via /api/status and
 * passes it in as runningVersion; disk > running means an update
 * was downloaded but the restart never took effect.
 */
/* The status endpoint polls this every few seconds; re-reading
   the whole web server file each time stalls slow disks (v681).
   Cache keyed by mtime+size, so a downloaded update is seen the
   moment the file changes. */
let diskVersionCache = { file: null, mtimeMs: 0, size: 0, version: null };
function diskWebVersion(repoRoot) {
  const file = path.join(repoRoot || repoRootDefault(), 'tools', 'dsai-web.js');
  try {
    const stat = fs.statSync(file);
    if (diskVersionCache.file === file &&
        diskVersionCache.mtimeMs === stat.mtimeMs &&
        diskVersionCache.size === stat.size) {
      return diskVersionCache.version;
    }
    const source = fs.readFileSync(file, 'utf8');
    const match = source.match(/const webVersion = (\d+);/);
    const version = match ? Number(match[1]) : null;
    diskVersionCache = { file, mtimeMs: stat.mtimeMs, size: stat.size, version };
    return version;
  } catch {
    return null;
  }
}

function restartNeeded(runningVersion, diskVersion) {
  return Number.isFinite(runningVersion) && Number.isFinite(diskVersion) &&
    diskVersion > runningVersion;
}

/* ---------------- git runner (injectable for tests) ---------------- */

function defaultRunner(args, { cwd, timeoutMs }) {
  return new Promise((resolve) => {
    execFile('git', args, {
      cwd,
      timeout: timeoutMs,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
    }, (error, stdout, stderr) => {
      resolve({
        ok: !error,
        code: error && typeof error.code === 'number' ? error.code : (error ? 1 : 0),
        stdout: String(stdout || ''),
        stderr: String(stderr || (error && error.message) || '')
      });
    });
  });
}

async function git(runner, repoRoot, args, timeoutMs = CHECK_TIMEOUT_MS) {
  try {
    return await runner(args, { cwd: repoRoot, timeoutMs });
  } catch (error) {
    return { ok: false, code: 1, stdout: '', stderr: String(error && error.message || error) };
  }
}

/* ---------------- check ---------------- */

/**
 * Compare local HEAD with origin/main after a bounded fetch.
 * Never throws. States: up-to-date | behind | diverged | unknown.
 * "unknown" (offline, no git, no remote) is honest and non-blocking.
 */
async function checkForUpdate(options = {}) {
  const repoRoot = options.repoRoot || repoRootDefault();
  const runner = options.runner || defaultRunner;
  const learningDir = options.learningDir || null;
  const runningVersion = Number.isFinite(options.runningVersion)
    ? options.runningVersion : null;
  const diskVersion = options.diskVersion !== undefined
    ? options.diskVersion : diskWebVersion(repoRoot);
  const needsRestart = restartNeeded(runningVersion, diskVersion);

  if (options.fetch !== false) {
    const fetched = await git(runner, repoRoot, ['fetch', 'origin', 'main']);
    if (!fetched.ok) {
      // A restart to finish a downloaded update needs no network:
      // surface it even when the fetch fails (offline).
      const result = needsRestart ? {
        state: 'restart-needed', behind: 0, ahead: 0, dirty: false,
        current: null, latest: null, latestSubject: null,
        runningVersion, diskVersion
      } : {
        state: 'unknown', behind: 0, ahead: 0, dirty: false,
        current: null, latest: null, latestSubject: null,
        runningVersion, diskVersion,
        message: "Couldn't check for updates — you may be offline. Chat still works as normal."
      };
      result.message = describeUpdate(result);
      logUpdate(learningDir, `check: ${result.state} (fetch failed: ${fetched.stderr.trim().slice(0, 200)})`);
      return result;
    }
  }

  const head = await git(runner, repoRoot, ['rev-parse', 'HEAD']);
  const remote = await git(runner, repoRoot, ['rev-parse', 'origin/main']);
  if (!head.ok || !remote.ok) {
    const result = {
      state: needsRestart ? 'restart-needed' : 'unknown',
      behind: 0, ahead: 0, dirty: false,
      current: null, latest: null, latestSubject: null,
      runningVersion, diskVersion,
      message: "Couldn't check for updates — this copy has no origin/main to compare with."
    };
    result.message = describeUpdate(result);
    return result;
  }
  const current = head.stdout.trim();
  const latest = remote.stdout.trim();

  const behindRun = await git(runner, repoRoot, ['rev-list', '--count', 'HEAD..origin/main']);
  const aheadRun = await git(runner, repoRoot, ['rev-list', '--count', 'origin/main..HEAD']);
  const behind = behindRun.ok ? Number(behindRun.stdout.trim()) || 0 : 0;
  const ahead = aheadRun.ok ? Number(aheadRun.stdout.trim()) || 0 : 0;
  const subjectRun = await git(runner, repoRoot, ['log', '-1', '--format=%s', 'origin/main']);
  const latestSubject = subjectRun.ok ? subjectRun.stdout.trim() : null;
  const statusRun = await git(runner, repoRoot, ['status', '--porcelain']);
  const dirty = statusRun.ok && statusRun.stdout.trim().length > 0;

  let state = 'up-to-date';
  if (behind > 0 && ahead > 0) state = 'diverged';
  else if (behind > 0) state = 'behind';
  // Git is current but the running process is older than the code
  // on disk: the download landed, the restart did not. That is
  // never "up to date" (live 2026-12-22: panel said up to date
  // while pre-fix behaviour kept serving).
  else if (needsRestart) state = 'restart-needed';

  const result = {
    state, behind, ahead, dirty, current, latest, latestSubject,
    runningVersion, diskVersion,
    restartFailure: state === 'restart-needed'
      ? lastRestartFailure(learningDir) : null,
    restartLog: lastRestartLog(learningDir)
  };
  result.message = describeUpdate(result);
  logUpdate(learningDir,
    `check: ${state} behind=${behind} ahead=${ahead} dirty=${dirty} ` +
    `running=v${runningVersion} disk=v${diskVersion}`);
  return result;
}

/** Plain-language banner / reply text for a check result. */
function describeUpdate(check) {
  if (!check) return "Couldn't check for updates.";
  switch (check.state) {
    case 'behind':
    case 'diverged': {
      const n = check.behind;
      const noun = n === 1 ? 'improvement' : 'improvements';
      const subject = check.latestSubject ? ` Latest: ${check.latestSubject}` : '';
      return `Update available — ${n} new ${noun}.${subject}`;
    }
    case 'restart-needed':
      return 'Update downloaded — restart needed to finish' +
        (check.runningVersion && check.diskVersion
          ? ` (running v${check.runningVersion}, downloaded v${check.diskVersion}).`
          : '.');
    case 'up-to-date':
      return 'DSAI is up to date.';
    default:
      return check.message ||
        "Couldn't check for updates — you may be offline. Chat still works as normal.";
  }
}

/* ---------------- restart helper ---------------- */

function psQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function shQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

/**
 * Detached helper that waits ~2s (so the current server can answer
 * first), stops the web listener, starts the new server, and
 * VERIFIES it answers with the expected version — retrying
 * stop/start once if the old version still answers or nothing
 * does (live 2026-12-22: pull landed, old process kept serving,
 * panel said "up to date"). Every step logs to update.log when a
 * log file is given. Windows goes through
 * tools\\start-dsai-web.ps1 (-NoPause -NoOpen: the open page
 * reloads itself, no new tab); the launcher itself also restarts
 * a stale-version server, so the two layers back each other up.
 * POSIX starts node directly and polls with node fetch.
 * Pure function — unit-tested for both platforms.
 */
function buildRestartHelper(options = {}) {
  const platform = options.platform || process.platform;
  const repoRoot = options.repoRoot || repoRootDefault();
  const port = Number(options.port) || 8765;
  const pid = Number(options.pid) || process.pid;
  const delaySeconds = options.delaySeconds === undefined ? 2 : options.delaySeconds;
  const expectedVersion = Number.isFinite(options.expectedVersion)
    ? options.expectedVersion : null;
  const logFile = options.logFile || null;

  if (platform === 'win32') {
    const launcher = path.win32.join(repoRoot, 'tools', 'start-dsai-web.ps1');
    const expected = expectedVersion === null ? 0 : expectedVersion;
    const logLine = logFile
      ? `function Log($m) { try { Add-Content -LiteralPath ${psQuote(logFile)} -Value ((Get-Date -Format o) + ' restart-helper: ' + $m) } catch {} }`
      : 'function Log($m) {}';
    const lines = [
      logLine,
      // Log BEFORE sleeping: if this line never appears in
      // update.log, the helper never ran at all (live 2026-12-22:
      // Restart now clicked 4x, running stayed v48, no trace).
      `Log 'watchdog alive (pid ' + $PID + ', expected v${expected || '?'}, port ${port})'`,
      `Start-Sleep -Seconds ${delaySeconds}`,
      'for ($attempt = 1; $attempt -le 3; $attempt++) {',
      '  $listenerPids = @(Get-NetTCPConnection -LocalPort ' + port + ' -State Listen -ErrorAction SilentlyContinue | ' +
        'Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -ne $PID })',
      '  foreach ($listenerPid in $listenerPids) {',
      '    Log ("stopping listener PID " + $listenerPid + " (attempt " + $attempt + ")")',
      '    try { Stop-Process -Id $listenerPid -Force -ErrorAction Stop } ' +
        'catch { Log ("Stop-Process failed for PID " + $listenerPid + ": " + $_.Exception.Message) }',
      '    $killDeadline = [datetime]::UtcNow.AddSeconds(5)',
      '    while ([datetime]::UtcNow -lt $killDeadline -and ' +
        '(Get-Process -Id $listenerPid -ErrorAction SilentlyContinue)) { Start-Sleep -Milliseconds 200 }',
      '    if (Get-Process -Id $listenerPid -ErrorAction SilentlyContinue) {',
      // NEVER taskkill /T here: the watchdog is a child of the
      // server being killed, so a tree kill suicides the watchdog
      // before it can start the new server.
      '      Log ("taskkill fallback (no /T) for PID " + $listenerPid)',
      '      & taskkill.exe /PID $listenerPid /F 2>&1 | ForEach-Object { Log ("taskkill: " + $_) }',
      '    }',
      '    if (Get-Process -Id $listenerPid -ErrorAction SilentlyContinue) { ' +
        'Log ("listener PID " + $listenerPid + " still alive after kill attempts") }',
      '  }',
      '  $freeDeadline = [datetime]::UtcNow.AddSeconds(10)',
      '  while ([datetime]::UtcNow -lt $freeDeadline -and ' +
        `(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue)) ` +
        '{ Start-Sleep -Milliseconds 300 }',
      '  if (Get-NetTCPConnection -LocalPort ' + port + ' -State Listen -ErrorAction SilentlyContinue) { ' +
        'Log "port still held after kill; launcher will report the holder" }',
      // Run the launcher in its own powershell -File process and
      // capture its output into update.log, so a launcher throw
      // (identity check, port held, node missing) is visible in
      // the panel instead of vanishing into a hidden window.
      `  try { & powershell.exe -NoProfile -ExecutionPolicy Bypass -File ${psQuote(launcher)} -NoPause -NoOpen 2>&1 | ForEach-Object { Log ("launcher: " + $_) }; Log ("launcher exit code " + $LASTEXITCODE) } catch { Log ("launcher failed: " + $_.Exception.Message) }`,
      '  $verified = $false',
      '  $verifyDeadline = [datetime]::UtcNow.AddSeconds(25)',
      '  while ([datetime]::UtcNow -lt $verifyDeadline) {',
      '    try {',
      `      $status = Invoke-RestMethod -Uri 'http://127.0.0.1:${port}/api/status' -TimeoutSec 2`,
      `      if ($status.version -ge ${expected}) { $verified = $true; break }`,
      '      Log ("still answering v" + $status.version + ", expected v' + (expected || '?') + '")',
      '    } catch { }',
      '    Start-Sleep -Milliseconds 500',
      '  }',
      '  if ($verified) { Log ("verified: new server answering v" + $status.version + " on attempt " + $attempt); break }',
      '  Log ("attempt " + $attempt + " did not verify")',
      '}',
      'if (-not $verified) { Log ("RESTART FAILED after 3 attempts: expected v' + (expected || '?') + ' - panel must show restart-did-not-take, never up to date") }'
    ];
    const script = lines.join('\n');
    // NEVER pass this script via -Command: a multi-line script
    // full of double quotes is mangled by Windows command-line
    // quoting (Node escapes \" which PowerShell does not parse
    // that way), so the helper died instantly and silently with
    // stdio ignored (live 2026-12-22, Restart now x4, no trace
    // in update.log). spawnRestart writes it to a .ps1 file and
    // runs powershell -File instead.
    return {
      command: 'powershell.exe',
      args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File'],
      script,
      scriptExtension: '.ps1'
    };
  }

  const serverFile = path.posix.join(repoRoot.replace(/\\/g, '/'), 'tools', 'dsai-web.js');
  const posixLog = logFile || '/tmp/dsai-web-restart.log';
  const expected = expectedVersion === null ? 0 : expectedVersion;
  const verifyJs =
    `fetch('http://127.0.0.1:${port}/api/status').then(r=>r.json())` +
    `.then(j=>process.exit(j.version>=${expected}?0:1)).catch(()=>process.exit(1))`;
  const lines = [
    `echo "$(date -Is) restart-helper: watchdog alive (expected v${expected || '?'}, port ${port})" >> ${shQuote(posixLog)}`,
    `sleep ${delaySeconds}`,
    'attempt=1',
    'while [ $attempt -le 3 ]; do',
    `  kill ${pid} 2>/dev/null`,
    '  sleep 1',
    `  cd ${shQuote(repoRoot)} && DSAI_WEB_PORT=${port} nohup node ${shQuote(serverFile)} >> ${shQuote(posixLog)} 2>&1 &`,
    '  verified=0',
    '  tries=0',
    '  while [ $tries -lt 25 ]; do',
    `    if node -e ${shQuote(verifyJs)}; then verified=1; break; fi`,
    '    tries=$((tries+1)); sleep 1',
    '  done',
    `  if [ $verified -eq 1 ]; then echo "$(date -Is) restart-helper: verified new server on attempt $attempt" >> ${shQuote(posixLog)}; break; fi`,
    `  echo "$(date -Is) restart-helper: attempt $attempt did not verify" >> ${shQuote(posixLog)}`,
    '  attempt=$((attempt+1))',
    'done'
  ];
  const script = lines.join('\n');
  return { command: 'sh', args: [], script, scriptExtension: '.sh' };
}

function spawnRestart(options = {}) {
  const helper = buildRestartHelper(options);
  // Write the watchdog to a script FILE next to update.log and
  // run it with -File / sh <file>: command-line quoting can no
  // longer mangle it, and the file remains for diagnosis.
  const scriptDir = options.learningDir ||
    (options.logFile ? path.dirname(options.logFile) : null) ||
    require('node:os').tmpdir();
  fs.mkdirSync(scriptDir, { recursive: true });
  const scriptFile = path.join(scriptDir,
    `restart-helper${helper.scriptExtension || '.ps1'}`);
  fs.writeFileSync(scriptFile, `${helper.script}\n`);
  const child = spawn(helper.command, [...helper.args, scriptFile], {
    // detached: libuv uses DETACHED_PROCESS|CREATE_NEW_PROCESS_GROUP
    // on Windows, so the watchdog survives the server's death and
    // is not in its console/process group.
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    cwd: options.repoRoot || repoRootDefault()
  });
  // A spawn failure must never be silent again.
  child.on('error', (error) => {
    logUpdate(options.learningDir ||
      (options.logFile ? path.dirname(options.logFile) : null),
      `restart-helper: SPAWN FAILED (${helper.command} ${scriptFile}): ${error.message}`);
  });
  child.unref();
  logUpdate(options.learningDir ||
    (options.logFile ? path.dirname(options.logFile) : null),
    `restart-helper: watchdog spawned pid=${child.pid} script=${scriptFile}`);
  return { ...helper, scriptFile, pid: child.pid };
}

/**
 * Last restart-helper lines from update.log, so live failures are
 * visible in Diagnostics/panel without anyone pasting a terminal.
 */
let restartLogCache = { file: null, mtimeMs: 0, size: 0, lines: [] };
function lastRestartLog(learningDir, maxLines = 8) {
  if (!learningDir) return [];
  const file = path.join(learningDir, 'update.log');
  try {
    const stat = fs.statSync(file);
    if (restartLogCache.file !== file ||
        restartLogCache.mtimeMs !== stat.mtimeMs ||
        restartLogCache.size !== stat.size) {
      const text = fs.readFileSync(file, 'utf8');
      restartLogCache = {
        file, mtimeMs: stat.mtimeMs, size: stat.size,
        lines: text.split(/\r?\n/).filter((line) => line.includes('restart-helper:'))
      };
    }
    return restartLogCache.lines.slice(-maxLines);
  } catch {
    return [];
  }
}

/** Plain last-failure reason from the restart log, or null. */
function lastRestartFailure(learningDir) {
  const lines = lastRestartLog(learningDir, 40);
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (/verified: new server|verified new server/.test(line)) return null;
    const failed = line.match(/restart-helper: (RESTART FAILED.*|SPAWN FAILED.*|launcher failed:.*|Stop-Process failed.*|still alive after kill.*|port still held.*)$/);
    if (failed) return failed[1];
  }
  return null;
}

/* ---------------- apply ---------------- */

/**
 * Pull the update and (by default) spawn the restart helper.
 * Refuses while busy. Stashes a dirty tree; backs up a diverged
 * history to a branch before resetting. Never throws; a failure
 * leaves the old version running and says so plainly.
 */
async function applyUpdate(options = {}) {
  const repoRoot = options.repoRoot || repoRootDefault();
  const runner = options.runner || defaultRunner;
  const learningDir = options.learningDir || null;
  const isBusy = options.isBusy || (() => false);
  const restart = options.restart !== false;
  const doSpawnRestart = options.spawnRestart || spawnRestart;
  const stamp = (options.now ? options.now() : new Date())
    .toISOString().replace(/[-:T]/g, '').slice(0, 14);

  if (isBusy()) {
    logUpdate(learningDir, 'apply: refused, a task is running');
    return {
      ok: false, updated: false, reason: 'busy',
      message: 'A task is still running, so I did not update. Ask again when it finishes and I will update myself.'
    };
  }

  const check = await checkForUpdate({
    repoRoot, runner, learningDir,
    runningVersion: options.runningVersion,
    diskVersion: options.diskVersion
  });
  if (check.state === 'restart-needed') {
    // Code already downloaded; only the restart is missing. No
    // pull, no stash — just restart into the disk version, with
    // the helper verifying the new server actually answers.
    let restarting = false;
    if (restart) {
      try {
        doSpawnRestart({
          repoRoot,
          port: options.port,
          pid: options.pid,
          platform: options.platform,
          expectedVersion: check.diskVersion,
          learningDir,
          logFile: learningDir ? path.join(learningDir, 'update.log') : undefined
        });
        restarting = true;
      } catch (error) {
        logUpdate(learningDir, `apply: restart-needed spawn failed: ${error.message}`);
      }
    }
    logUpdate(learningDir,
      `apply: restart-needed running=v${check.runningVersion} disk=v${check.diskVersion} restarting=${restarting}`);
    return {
      ok: true, updated: true, reason: 'restart-needed', check, restarting,
      message: restarting
        ? 'Update already downloaded — restarting myself now to finish it. This page will reload when the new version is up.'
        : 'Update already downloaded — restarting myself now to finish it.'
    };
  }
  if (check.state === 'unknown') {
    return {
      ok: false, updated: false, reason: 'unknown', check,
      message: `${check.message} Nothing was changed.`
    };
  }
  if (check.state === 'up-to-date') {
    return {
      ok: true, updated: false, check,
      message: 'DSAI is already up to date — nothing to do.'
    };
  }

  let stashed = false;
  if (check.dirty) {
    const stash = await git(runner, repoRoot,
      ['stash', 'push', '--include-untracked', '-m', `dsai-self-update-${stamp}`],
      APPLY_TIMEOUT_MS);
    if (!stash.ok) {
      logUpdate(learningDir, `apply: stash failed: ${stash.stderr.trim().slice(0, 200)}`);
      return {
        ok: false, updated: false, reason: 'stash-failed', check,
        message: 'You have local changes and I could not stash them safely, so I stopped. Nothing was changed.'
      };
    }
    stashed = true;
    logUpdate(learningDir, 'apply: local changes stashed');
  }

  let backupBranch = null;
  let pulled;
  if (check.state === 'diverged') {
    backupBranch = `dsai-backup-${stamp}`;
    const branch = await git(runner, repoRoot, ['branch', backupBranch, 'HEAD'], APPLY_TIMEOUT_MS);
    if (!branch.ok) {
      logUpdate(learningDir, `apply: backup branch failed: ${branch.stderr.trim().slice(0, 200)}`);
      return {
        ok: false, updated: false, reason: 'backup-failed', check, stashed,
        message: 'This copy has diverged and I could not back it up first, so I stopped. Nothing was changed.'
      };
    }
    logUpdate(learningDir, `apply: diverged history backed up to ${backupBranch}`);
    pulled = await git(runner, repoRoot, ['reset', '--hard', 'origin/main'], APPLY_TIMEOUT_MS);
  } else {
    pulled = await git(runner, repoRoot, ['pull', '--ff-only', 'origin', 'main'], APPLY_TIMEOUT_MS);
  }

  if (!pulled.ok) {
    logUpdate(learningDir, `apply: pull failed: ${pulled.stderr.trim().slice(0, 300)}`);
    return {
      ok: false, updated: false, reason: 'pull-failed', check, stashed, backupBranch,
      message: 'The update download failed, so the current version keeps running. Nothing was lost' +
        (stashed ? ' — your local changes are safe in the git stash.' : '.')
    };
  }

  const notes = [];
  if (stashed) notes.push('Your local changes were stashed safely (recoverable with git stash list).');
  if (backupBranch) notes.push(`Your previous version is backed up on branch ${backupBranch}.`);

  let restarting = false;
  if (restart) {
    try {
      doSpawnRestart({
        repoRoot,
        port: options.port,
        pid: options.pid,
        platform: options.platform,
        expectedVersion: diskWebVersion(repoRoot),
        learningDir,
          logFile: learningDir ? path.join(learningDir, 'update.log') : undefined
      });
      restarting = true;
    } catch (error) {
      logUpdate(learningDir, `apply: restart spawn failed: ${error.message}`);
    }
  }
  logUpdate(learningDir,
    `apply: updated ${String(check.current).slice(0, 7)} -> ${String(check.latest).slice(0, 7)} restarting=${restarting}`);

  return {
    ok: true, updated: true, check, stashed, backupBranch, restarting,
    from: check.current, to: check.latest,
    message: (restarting
      ? 'Update downloaded — restarting myself now. This page will reload when the new version is up.'
      : 'Update downloaded — restarting myself now.') +
      (notes.length ? ` ${notes.join(' ')}` : '')
  };
}

/* ---------------- chat command ---------------- */

/**
 * Deterministic chat commands, narrow on purpose:
 * "update yourself" / "update dsai" / "upgrade yourself" -> apply
 * "check for updates" / "are you up to date" -> check
 */
function detectUpdateCommand(text) {
  const value = String(text || '').trim().toLowerCase().replace(/[.!?]+$/, '');
  if (!value || value.length > 80) return null;
  if (/^(please )?(update|upgrade) (yourself|dsai( ultra)?|the app)( now| please)?$/.test(value) ||
      /^(please )?(update|upgrade) now$/.test(value)) {
    return { action: 'apply' };
  }
  if (/^(please )?check for updates( please)?$/.test(value) ||
      /^are you up to date$/.test(value) ||
      /^(please )?check if (there is|there's) an update$/.test(value)) {
    return { action: 'check' };
  }
  return null;
}

module.exports = {
  DEFAULT_SETTINGS,
  diskWebVersion,
  normaliseSettings,
  loadSettings,
  saveSettings,
  checkForUpdate,
  describeUpdate,
  buildRestartHelper,
  spawnRestart,
  lastRestartLog,
  lastRestartFailure,
  applyUpdate,
  detectUpdateCommand
};
