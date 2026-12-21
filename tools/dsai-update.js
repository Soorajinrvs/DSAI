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

  if (options.fetch !== false) {
    const fetched = await git(runner, repoRoot, ['fetch', 'origin', 'main']);
    if (!fetched.ok) {
      const result = {
        state: 'unknown', behind: 0, ahead: 0, dirty: false,
        current: null, latest: null, latestSubject: null,
        message: "Couldn't check for updates — you may be offline. Chat still works as normal."
      };
      logUpdate(learningDir, `check: unknown (fetch failed: ${fetched.stderr.trim().slice(0, 200)})`);
      return result;
    }
  }

  const head = await git(runner, repoRoot, ['rev-parse', 'HEAD']);
  const remote = await git(runner, repoRoot, ['rev-parse', 'origin/main']);
  if (!head.ok || !remote.ok) {
    return {
      state: 'unknown', behind: 0, ahead: 0, dirty: false,
      current: null, latest: null, latestSubject: null,
      message: "Couldn't check for updates — this copy has no origin/main to compare with."
    };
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

  const result = {
    state, behind, ahead, dirty, current, latest, latestSubject,
    message: describeUpdate({ state, behind, latestSubject })
  };
  logUpdate(learningDir, `check: ${state} behind=${behind} ahead=${ahead} dirty=${dirty}`);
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
 * first), stops the web listener, and starts the new server.
 * Windows goes through tools\start-dsai-web.ps1 (-NoPause -NoOpen:
 * the open page reloads itself, no new tab). POSIX starts node
 * directly. Pure function — unit-tested for both platforms.
 */
function buildRestartHelper(options = {}) {
  const platform = options.platform || process.platform;
  const repoRoot = options.repoRoot || repoRootDefault();
  const port = Number(options.port) || 8765;
  const pid = Number(options.pid) || process.pid;
  const delaySeconds = options.delaySeconds === undefined ? 2 : options.delaySeconds;

  if (platform === 'win32') {
    const launcher = path.win32.join(repoRoot, 'tools', 'start-dsai-web.ps1');
    const script = [
      `Start-Sleep -Seconds ${delaySeconds}`,
      `Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | ` +
        'ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }',
      'Start-Sleep -Milliseconds 500',
      `& ${psQuote(launcher)} -NoPause -NoOpen`
    ].join('; ');
    return {
      command: 'powershell.exe',
      args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
      script
    };
  }

  const serverFile = path.posix.join(repoRoot.replace(/\\/g, '/'), 'tools', 'dsai-web.js');
  const logFile = options.logFile || '/tmp/dsai-web-restart.log';
  const script = [
    `sleep ${delaySeconds}`,
    `kill ${pid} 2>/dev/null`,
    'sleep 1',
    `cd ${shQuote(repoRoot)} && DSAI_WEB_PORT=${port} nohup node ${shQuote(serverFile)} >> ${shQuote(logFile)} 2>&1 &`
  ].join('; ');
  return { command: 'sh', args: ['-c', script], script };
}

function spawnRestart(options = {}) {
  const helper = buildRestartHelper(options);
  const child = spawn(helper.command, helper.args, {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    cwd: options.repoRoot || repoRootDefault()
  });
  child.unref();
  return helper;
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

  const check = await checkForUpdate({ repoRoot, runner, learningDir });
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
        logFile: learningDir ? path.join(learningDir, 'web-restart.log') : undefined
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
  normaliseSettings,
  loadSettings,
  saveSettings,
  checkForUpdate,
  describeUpdate,
  buildRestartHelper,
  spawnRestart,
  applyUpdate,
  detectUpdateCommand
};
