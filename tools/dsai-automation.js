'use strict';

/*
 * DSAI Ultra — automation framework v1.
 *
 * Sunny's direction (2026-12-22): "this is the first step towards
 * automation... login to linkedin or any account, inc banks and
 * getting data and processing... continuous automation and
 * complete the task and back to normal, returning a quick reply
 * for the user in like a small sentence... and make the user
 * happy", plus the vault direction: once authorised, do not
 * disturb the user by asking again and again.
 *
 * A task runs as a deterministic harness chain (works on the
 * smallest model rung):
 *   open site -> detect login state -> vault fill if authorised,
 *   else PAUSE for the user to log in themselves (MFA/OTP/CAPTCHA
 *   always pause) -> extract/process -> verify from page state ->
 *   return the tab to normal -> ONE short "Done: ..." sentence.
 *
 * Safety hard rules, enforced in code:
 * - Read-only by default. State-changing steps are refused by the
 *   framework; financial write actions (transfer/pay/etc.) are
 *   refused outright — v1 ships NO money-movement capability.
 * - Bank/financial sites: read-only data gathering only, after
 *   the user logs in themselves or authorises vault fill;
 *   account numbers masked in replies/logs; no screenshots of
 *   financial pages shown by default.
 * - Passwords come only from the vault, fill directly into the
 *   page by origin match, and never enter model context, chat
 *   replies, screenshots, or logs (redacted everywhere).
 * - Recipes are declarative data where feasible, so a new site
 *   is configuration, not a new chain.
 */

const fs = require('node:fs');
const path = require('node:path');
const { redactSecrets } = require('./dsai-vault');

/* ------------------------------------------------------------------ */
/* Site + recipe catalogue (declarative)                               */
/* ------------------------------------------------------------------ */

const SITES = Object.freeze({
  linkedin: { name: 'LinkedIn', url: 'https://www.linkedin.com/feed/', financial: false },
  facebook: { name: 'Facebook', url: 'https://www.facebook.com/', financial: false },
  instagram: { name: 'Instagram', url: 'https://www.instagram.com/', financial: false },
  github: { name: 'GitHub', url: 'https://github.com/notifications', financial: false },
  gmail: { name: 'Gmail', url: 'https://mail.google.com/mail/u/0/#inbox', financial: false },
  x: { name: 'X', url: 'https://x.com/home', financial: false },
  twitter: { name: 'X', url: 'https://x.com/home', financial: false },
  commbank: { name: 'CommBank', url: 'https://www.commbank.com.au/', financial: true },
  'commonwealth bank': { name: 'CommBank', url: 'https://www.commbank.com.au/', financial: true },
  nab: { name: 'NAB', url: 'https://www.nab.com.au/', financial: true },
  westpac: { name: 'Westpac', url: 'https://www.westpac.com.au/', financial: true },
  anz: { name: 'ANZ', url: 'https://www.anz.com.au/', financial: true },
  ing: { name: 'ING', url: 'https://www.ing.com.au/', financial: true },
  'up bank': { name: 'Up Bank', url: 'https://up.com.au/', financial: true },
  bendigo: { name: 'Bendigo Bank', url: 'https://www.bendigobank.com.au/', financial: true }
});

const RECIPES = Object.freeze({
  'linkedin-digest': {
    id: 'linkedin-digest',
    siteKey: 'linkedin',
    kind: 'digest',
    financial: false,
    loggedInMarkers: [/notifications/i, /messaging/i, /\bme\b/i, /start a post/i],
    extract: 'linkedin'
  },
  'bank-balance': {
    id: 'bank-balance',
    kind: 'balance',
    financial: true,
    loggedInMarkers: [/balance/i, /accounts?/i, /log ?out|sign ?out/i],
    extract: 'bank'
  },
  'account-check': {
    id: 'account-check',
    kind: 'summary',
    financial: false,
    loggedInMarkers: [/log ?out|sign ?out/i, /notifications?/i, /inbox|messages/i],
    extract: 'generic'
  }
});

/**
 * Detect an automation request. Returns
 * { recipeId, siteKey, siteName, url, financial } or null.
 * Deliberately narrow: ordinary chat and media requests never
 * match, and money-movement requests are refused by the caller
 * via detectRefusedRequest.
 */
function detectAutomationRequest(text) {
  if (typeof text !== 'string') return null;
  const t = ` ${text.toLowerCase().replace(/[?!.,]/g, ' ')} `;
  if (t.length > 200) return null;

  const siteKeys = Object.keys(SITES).sort((a, b) => b.length - a.length);
  const siteKey = siteKeys.find((key) =>
    new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t));

  const wantsBalance = /\b(balance|balances|how much (money|do i have)|account summary)\b/.test(t);
  const wantsCheck = /\b(check|digest|summary|summarise|summarize|what'?s new|any (new|updates)|notifications?|messages?|inbox|log ?in|login|open my|look at my)\b/.test(t);

  if (siteKey) {
    const site = SITES[siteKey];
    if (site.financial) {
      if (wantsBalance || wantsCheck) {
        return {
          recipeId: 'bank-balance', siteKey,
          siteName: site.name, url: site.url, financial: true
        };
      }
      return null;
    }
    if (siteKey === 'linkedin' && (wantsCheck || /\blinkedin\b/.test(t))) {
      return {
        recipeId: 'linkedin-digest', siteKey,
        siteName: site.name, url: site.url, financial: false
      };
    }
    if (wantsCheck) {
      return {
        recipeId: 'account-check', siteKey,
        siteName: site.name, url: site.url, financial: false
      };
    }
    return null;
  }

  if (/\b(bank|banking)\b/.test(t) && (wantsBalance || wantsCheck)) {
    // No specific bank named: caller asks which bank / uses a
    // vault entry labelled as a bank if one exists.
    return {
      recipeId: 'bank-balance', siteKey: null,
      siteName: 'your bank', url: null, financial: true, needsSite: true
    };
  }
  if (/\blinkedin\b/.test(t)) {
    const site = SITES.linkedin;
    return {
      recipeId: 'linkedin-digest', siteKey: 'linkedin',
      siteName: site.name, url: site.url, financial: false
    };
  }
  return null;
}

/**
 * Requests v1 refuses outright: money movement and destructive
 * account actions. Returns a plain refusal sentence or null.
 */
function detectRefusedRequest(text) {
  if (typeof text !== 'string') return null;
  const t = text.toLowerCase();
  if (/\b(transfer|pay|payment|send money|bpay|withdraw|deposit money|close (my )?account)\b/.test(t) &&
      /\b(bank|account|money|\$|dollars?|to)\b/.test(t)) {
    return 'I can check balances read-only, but I cannot move money — no transfers or payments in this version, even with approval.';
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Safety gates                                                        */
/* ------------------------------------------------------------------ */

const FINANCIAL_WRITE_WORDS =
  /\b(transfer|pay|payment|bpay|withdraw|send money|close account|apply|loan|credit card payment)\b/i;
const STATE_CHANGING_WORDS =
  /\b(send|post|publish|delete|remove|submit|confirm|approve|accept|decline|follow|connect|like|comment|share|upload|download|change|update|edit|save)\b/i;

/**
 * Classify a proposed automation step. The framework only ever
 * runs 'read' steps (navigate, snapshot, wait, scroll) plus the
 * vault login fill. Everything else is refused in code.
 */
function classifyStep(step) {
  const action = String((step && step.action) || '').toLowerCase();
  const label = String((step && (step.element || step.label || step.text)) || '');
  if (action === 'vault-fill') return { allowed: true, kind: 'vault-fill' };
  if (['navigate', 'snapshot', 'wait', 'scroll', 'screenshot'].includes(action)) {
    return { allowed: true, kind: 'read' };
  }
  if (FINANCIAL_WRITE_WORDS.test(label) || FINANCIAL_WRITE_WORDS.test(action)) {
    return {
      allowed: false, kind: 'financial-write',
      reason: 'Financial write actions are refused: automation is read-only and v1 cannot move money.'
    };
  }
  if (action === 'click' && !STATE_CHANGING_WORDS.test(label)) {
    // Read-only navigation clicks (open notifications, view
    // account) are allowed; anything that changes state is not.
    return { allowed: true, kind: 'read-click' };
  }
  return {
    allowed: false, kind: 'state-changing',
    reason: `Step "${action} ${label}" could change account state; automation v1 is read-only.`
  };
}

/** Mask account-like digit runs, keeping only the last 3 digits. */
function maskAccountNumbers(text) {
  return String(text ?? '')
    .replace(/\b\d{3}-?\d{3}\b/g, '•••-•••') // BSB shape
    .replace(/\b\d[\d ]{6,}\d\b/g, (match) => {
      const digits = match.replace(/\D/g, '');
      return `••••${digits.slice(-3)}`;
    });
}

/* ------------------------------------------------------------------ */
/* Login-state detection                                               */
/* ------------------------------------------------------------------ */

function detectLoginState(snapshotText, pageUrl, recipe) {
  const text = String(snapshotText || '');
  const url = String(pageUrl || '');
  if (/captcha|verify (you are|you're) (a )?human|security check|two[- ]factor|verification code|one[- ]time (code|password)|authenticator/i.test(text)) {
    return 'mfa-or-captcha';
  }
  const hasPasswordField =
    /textbox[^"\n]*password|type=["']?password|password[^"\n]*textbox/i.test(text);
  const loginUrl = /\/(login|signin|sign-in|auth|uas\/login)/i.test(url);
  const loginWords = /\b(sign in|log in|login)\b/i.test(text) &&
    /\b(password|username|email|mobile|client number|access code)\b/i.test(text);
  const markers = (recipe && recipe.loggedInMarkers) || [];
  const markerHits = markers.filter((re) => re.test(text)).length;
  const logoutVisible = /\b(log ?out|sign ?out)\b/i.test(text);

  if (hasPasswordField || (loginUrl && loginWords)) return 'login-needed';
  if (logoutVisible || markerHits >= 2) return 'logged-in';
  if (loginWords && markerHits === 0) return 'login-needed';
  if (markerHits >= 1 && !hasPasswordField) return 'logged-in';
  return 'unknown';
}

/**
 * Find login fields in a snapshot: username/email textbox,
 * password textbox, and the submit button. Returns refs or nulls.
 * The harness fills these directly; values never enter records.
 */
function findLoginFields(snapshotText) {
  const text = String(snapshotText || '');
  const fields = { username: null, password: null, submit: null };
  for (const line of text.split('\n')) {
    const refMatch = line.match(/\[ref=([^\]]+)\]/);
    if (!refMatch) continue;
    const ref = refMatch[1];
    const lower = line.toLowerCase();
    if (!fields.password && /textbox/.test(lower) && /password/.test(lower)) {
      fields.password = { element: 'Password', ref };
    } else if (!fields.username && /textbox/.test(lower) &&
        /(email|username|user name|mobile|phone|client number|access code|member number|customer)/.test(lower)) {
      fields.username = { element: 'Username', ref };
    } else if (!fields.submit && /button/.test(lower) &&
        /(sign in|log in|login|continue|next)/.test(lower) &&
        !/(google|apple|facebook|microsoft|sso)/.test(lower)) {
      const label = (line.match(/button\s+"([^"]+)"/i) || [])[1] || 'Sign in';
      fields.submit = { element: label, ref };
    }
  }
  return fields;
}

/* ------------------------------------------------------------------ */
/* Extractors (stubbed-snapshot friendly, deterministic)               */
/* ------------------------------------------------------------------ */

function badgeCount(text, labelPattern) {
  // Playwright snapshots render badges near their nav label, e.g.
  //   link "Notifications 3 new notifications" [ref=e12]
  //   generic [ref=e13]: "3"
  const patterns = [
    new RegExp(`${labelPattern}[^"\\n]{0,40}?(\\d+)\\s*(?:new|unread)`, 'i'),
    new RegExp(`(\\d+)\\s*(?:new|unread)[^"\\n]{0,40}?${labelPattern}`, 'i'),
    new RegExp(`${labelPattern}\\s*\\((\\d+)\\)`, 'i')
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return Number(match[1]);
  }
  return null;
}

function topItems(text, limit = 3) {
  const items = [];
  for (const line of String(text).split('\n')) {
    const quoted = line.match(/(?:link|heading|paragraph|text)\s+"([^"]{12,140})"/i);
    if (!quoted) continue;
    const item = quoted[1].trim();
    if (/^(home|my network|jobs|messaging|notifications|me|search|skip to)/i.test(item)) continue;
    if (items.includes(item)) continue;
    items.push(item);
    if (items.length >= limit) break;
  }
  return items;
}

function extractLinkedIn(snapshotText) {
  const text = String(snapshotText || '');
  return {
    notifications: badgeCount(text, 'notifications?'),
    messages: badgeCount(text, '(?:messaging|messages?)'),
    top: topItems(text)
  };
}

function extractBank(snapshotText) {
  const text = String(snapshotText || '');
  const accounts = [];
  const seen = new Set();
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const money = lines[i].match(/\$\s?[\d,]+\.\d{2}/);
    if (!money) continue;
    const context = lines.slice(Math.max(0, i - 3), i + 1).join(' ');
    const labelMatch = context.match(
      /((?:everyday|savings?|offset|transaction|credit card|home loan|term deposit|super|account)[^"'\n]{0,40})/i);
    const label = labelMatch
      ? labelMatch[1].replace(/\s+/g, ' ').trim()
      : 'Account';
    const amount = money[0].replace(/\s/g, '');
    const key = `${label}|${amount}`;
    if (seen.has(key)) continue;
    seen.add(key);
    accounts.push({ label: maskAccountNumbers(label), balance: amount });
    if (accounts.length >= 5) break;
  }
  return { accounts };
}

function extractGeneric(snapshotText) {
  const text = String(snapshotText || '');
  return {
    notifications: badgeCount(text, 'notifications?'),
    messages: badgeCount(text, '(?:messages?|inbox)'),
    top: topItems(text)
  };
}

function extractForRecipe(recipe, snapshotText) {
  switch (recipe && recipe.extract) {
    case 'linkedin': return extractLinkedIn(snapshotText);
    case 'bank': return extractBank(snapshotText);
    default: return extractGeneric(snapshotText);
  }
}

/** One short happy sentence first; detail stays below it. */
function composeReply(request, data, options = {}) {
  const name = request.siteName || 'your account';
  let sentence;
  if (request.recipeId === 'bank-balance') {
    if (data && data.accounts && data.accounts.length) {
      const parts = data.accounts
        .map((a) => `${a.label} ${a.balance}`)
        .join(', ');
      sentence = `Done: ${name} balances — ${parts}.`;
    } else {
      sentence = `Done: opened ${name} and confirmed you are logged in, but no balance was visible on the page.`;
    }
  } else if (request.recipeId === 'linkedin-digest') {
    const n = data && data.notifications;
    const m = data && data.messages;
    if (n === null && m === null) {
      sentence = `Done: checked LinkedIn — no new-notification or message counts were showing.`;
    } else {
      sentence = `Done: LinkedIn — ${n ?? 0} new notification${n === 1 ? '' : 's'}, ${m ?? 0} unread message${m === 1 ? '' : 's'}.`;
    }
  } else {
    const n = data && data.notifications;
    const m = data && data.messages;
    sentence = (n === null && m === null)
      ? `Done: checked ${name} — nothing new was showing.`
      : `Done: ${name} — ${n ?? 0} notification${n === 1 ? '' : 's'}, ${m ?? 0} unread message${m === 1 ? '' : 's'}.`;
  }
  sentence = maskAccountNumbers(sentence);
  const detail = [];
  if (data && Array.isArray(data.top) && data.top.length) {
    detail.push(`Top items:\n${data.top.map((item) => `- ${maskAccountNumbers(item)}`).join('\n')}`);
  }
  if (options.detail) detail.push(options.detail);
  return detail.length ? `${sentence}\n\n${detail.join('\n\n')}` : sentence;
}

/* ------------------------------------------------------------------ */
/* State machine                                                       */
/* ------------------------------------------------------------------ */

/**
 * Run one automation task. All browser/user interaction is
 * injected so tests drive it with stubbed snapshots:
 * deps.navigate(url), deps.snapshot() -> {text,url},
 * deps.click({element,ref}), deps.type({element,ref,text,secret}),
 * deps.wait(seconds), deps.approve(kind, detail) -> bool,
 * deps.requestUserLogin(message) -> void (first-class pause),
 * deps.userLoginDone() -> bool (user clicked "I've logged in"),
 * deps.returnToNormal(), deps.log(line), deps.onStage(state)
 * options: { loginPolls, loginPollSeconds, vaultEntry,
 *            credentialAuthorised }
 * The vault password is used only inside deps.type calls and is
 * redacted from every log line and the reply.
 */
async function runAutomation(request, deps, options = {}) {
  const recipe = RECIPES[request.recipeId] || RECIPES['account-check'];
  const log = (line) => {
    if (deps.log) {
      deps.log(redactSecrets(maskAccountNumbers(line),
        options.vaultEntry ? [options.vaultEntry.password] : []));
    }
  };
  const stage = (state) => { if (deps.onStage) deps.onStage(state); };
  const loginPolls = Number.isFinite(options.loginPolls) ? options.loginPolls : 60;
  const loginPollSeconds = Number.isFinite(options.loginPollSeconds)
    ? options.loginPollSeconds : 5;

  const finish = async (result) => {
    if (result.ok && deps.beforeReturn) {
      try { await deps.beforeReturn(); } catch { /* evidence only */ }
    }
    stage('returning');
    try { await deps.returnToNormal(); } catch { /* best effort */ }
    stage(result.ok ? 'done' : 'failed');
    return result;
  };

  if (!request.url) {
    return {
      ok: false, state: 'needs-site',
      reply: `Which bank should I check? Tell me its name (for example "check my CommBank balance") and I will open it read-only.`
    };
  }

  stage('opening');
  log(`automation ${request.recipeId} -> ${request.url}`);
  const nav = await deps.navigate(request.url);
  if (nav && nav.isError) {
    return finish({
      ok: false, state: 'open-failed',
      reply: `I couldn't open ${request.siteName} just now, so nothing was checked. Try again in a moment.`
    });
  }
  await deps.wait(2);
  let snap = await deps.snapshot();
  let loginState = detectLoginState(snap.text, snap.url, recipe);
  log(`login state: ${loginState} at ${snap.url || request.url}`);

  if (loginState === 'login-needed' && options.vaultEntry &&
      options.credentialAuthorised) {
    stage('vault-login');
    const fields = findLoginFields(snap.text);
    if (fields.username && fields.password) {
      log(`vault fill for ${options.vaultEntry.origin} (values redacted)`);
      await deps.type({
        ...fields.username, text: options.vaultEntry.username, secret: false
      });
      await deps.type({
        ...fields.password, text: options.vaultEntry.password, secret: true
      });
      if (fields.submit) await deps.click(fields.submit);
      await deps.wait(3);
      snap = await deps.snapshot();
      loginState = detectLoginState(snap.text, snap.url, recipe);
      log(`after vault login: ${loginState}`);
    } else {
      log('vault entry exists but login fields were not found; pausing for user');
    }
  }

  if (loginState !== 'logged-in') {
    stage('waiting-login');
    const message = loginState === 'mfa-or-captcha'
      ? `${request.siteName} is asking for a verification step (code or CAPTCHA). Please complete it in the Chrome window — I never bypass those — and I will continue automatically once you are in.`
      : `Please log in to ${request.siteName} in the Chrome window. I never type or store your password unless you saved it in the vault and authorised this site; I will continue automatically once you are in.`;
    if (deps.requestUserLogin) await deps.requestUserLogin(message);
    let loggedIn = false;
    for (let poll = 0; poll < loginPolls; poll++) {
      await deps.wait(loginPollSeconds);
      snap = await deps.snapshot();
      loginState = detectLoginState(snap.text, snap.url, recipe);
      if (loginState === 'logged-in') { loggedIn = true; break; }
      if (deps.userLoginDone && deps.userLoginDone()) {
        // User says they are in; verify from page state anyway.
        snap = await deps.snapshot();
        loginState = detectLoginState(snap.text, snap.url, recipe);
        if (loginState === 'logged-in') { loggedIn = true; break; }
      }
    }
    if (!loggedIn) {
      return finish({
        ok: false, state: 'login-timeout',
        reply: `I opened ${request.siteName} but login was not completed, so nothing was checked. Ask again when you are ready and I will pick it up.`
      });
    }
    log('login detected; continuing');
  }

  stage('extracting');
  snap = await deps.snapshot();
  const data = extractForRecipe(recipe, snap.text);
  stage('verifying');
  const verified = detectLoginState(snap.text, snap.url, recipe) === 'logged-in';
  if (!verified) {
    return finish({
      ok: false, state: 'unverified',
      reply: `I opened ${request.siteName} but could not confirm the logged-in page, so I won't claim a result. Check the tab and ask again.`
    });
  }
  const reply = composeReply(request, data, options);
  log(`automation complete: ${reply.split('\n')[0]}`);
  return finish({ ok: true, state: 'done', data, reply });
}

/* ------------------------------------------------------------------ */
/* Scheduler (off by default)                                          */
/* ------------------------------------------------------------------ */

const SCHEDULE_FILE = 'automation-schedule.json';

function normalizeSchedule(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const intervalMinutes = Number(raw.intervalMinutes);
  return {
    enabled: raw.enabled === true,
    recipeId: RECIPES[raw.recipeId] && !RECIPES[raw.recipeId].financial
      ? raw.recipeId
      : 'linkedin-digest',
    // Financial recipes are never scheduled: bank checks are
    // always user-initiated.
    intervalMinutes: Number.isFinite(intervalMinutes)
      ? Math.min(24 * 60, Math.max(15, Math.round(intervalMinutes)))
      : 60,
    lastRunAt: typeof raw.lastRunAt === 'string' ? raw.lastRunAt : null,
    lastResult: typeof raw.lastResult === 'string'
      ? maskAccountNumbers(raw.lastResult).slice(0, 300)
      : null,
    // Run history (web v41): last 20 scheduled runs, masked the same
    // way, so the panel can show what ran and when — a schedule you
    // cannot audit is a schedule you cannot trust.
    history: Array.isArray(raw.history)
      ? raw.history
        .filter((entry) => entry && typeof entry.at === 'string' &&
          typeof entry.result === 'string')
        .map((entry) => ({
          at: entry.at,
          recipeId: typeof entry.recipeId === 'string' ? entry.recipeId : 'linkedin-digest',
          result: maskAccountNumbers(entry.result).slice(0, 300)
        }))
        .slice(-20)
      : []
  };
}

function schedulePath(dir) {
  return path.join(dir, SCHEDULE_FILE);
}

function loadSchedule(dir) {
  try {
    return normalizeSchedule(JSON.parse(fs.readFileSync(schedulePath(dir), 'utf8')));
  } catch {
    return normalizeSchedule(null);
  }
}

function saveSchedule(dir, input) {
  const schedule = normalizeSchedule(input);
  fs.mkdirSync(dir, { recursive: true });
  const target = schedulePath(dir);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(schedule, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, target);
  return schedule;
}

function nextRunAt(schedule, now = Date.now()) {
  if (!schedule || !schedule.enabled) return null;
  if (!schedule.lastRunAt) return new Date(now).toISOString();
  const last = Date.parse(schedule.lastRunAt);
  if (!Number.isFinite(last)) return new Date(now).toISOString();
  return new Date(last + schedule.intervalMinutes * 60 * 1000).toISOString();
}

// Record a scheduled run: updates lastRunAt/lastResult and appends
// to the capped history in one save.
function recordRun(dir, result) {
  const schedule = loadSchedule(dir);
  const at = new Date().toISOString();
  const entry = {
    at,
    recipeId: schedule.recipeId,
    result: maskAccountNumbers(String(result || '')).slice(0, 300)
  };
  return saveSchedule(dir, {
    ...schedule,
    lastRunAt: at,
    lastResult: entry.result,
    history: [...schedule.history, entry].slice(-20)
  });
}

function scheduleDue(schedule, now = Date.now()) {
  if (!schedule || !schedule.enabled) return false;
  if (!schedule.lastRunAt) return true;
  const last = Date.parse(schedule.lastRunAt);
  if (!Number.isFinite(last)) return true;
  return now - last >= schedule.intervalMinutes * 60 * 1000;
}

module.exports = {
  SITES,
  RECIPES,
  detectAutomationRequest,
  detectRefusedRequest,
  classifyStep,
  maskAccountNumbers,
  detectLoginState,
  findLoginFields,
  extractLinkedIn,
  extractBank,
  extractGeneric,
  extractForRecipe,
  composeReply,
  runAutomation,
  normalizeSchedule,
  loadSchedule,
  saveSchedule,
  scheduleDue,
  nextRunAt,
  recordRun,
  SCHEDULE_FILE
};
