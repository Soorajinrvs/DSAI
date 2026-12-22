'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const automation = require('./dsai-automation');
const permissions = require('./dsai-permissions');

const LINKEDIN_LOGIN = `
- generic [ref=e1]:
  - heading "Sign in" [ref=e2]
  - textbox "Email or phone" [ref=e3]
  - textbox "Password" [ref=e4]
  - button "Sign in" [ref=e5]
`;
const LINKEDIN_FEED = `
- navigation [ref=e1]:
  - link "Home" [ref=e2]
  - link "Messaging 2 unread messages" [ref=e3]
  - link "Notifications 3 new notifications" [ref=e4]
  - button "Me" [ref=e5]
- main [ref=e6]:
  - textbox "Start a post" [ref=e7]
  - link "Ada Lovelace shared an update about analytical engines" [ref=e8]
  - link "Grace Hopper commented on your post about compilers" [ref=e9]
`;
const BANK_LOGIN = `
- heading "Log in" [ref=e1]
- textbox "Client number" [ref=e2]
- textbox "Password" [ref=e3]
- button "Log in" [ref=e4]
`;
const BANK_HOME = `
- heading "Accounts" [ref=e1]
- generic [ref=e2]: Everyday account 123456789
- generic [ref=e3]: Balance $1,234.56
- generic [ref=e4]: Savings account
- generic [ref=e5]: $9,876.54
- button "Log out" [ref=e6]
`;

function stubDeps(snapshots) {
  const calls = { typed: [], clicked: [], stages: [], logs: [], returned: 0, loginPrompts: [] };
  let index = 0;
  const deps = {
    navigate: async () => ({ isError: false }),
    snapshot: async () => snapshots[Math.min(index++, snapshots.length - 1)],
    click: async (target) => { calls.clicked.push(target); return { isError: false }; },
    type: async (target) => { calls.typed.push(target); return { isError: false }; },
    wait: async () => {},
    requestUserLogin: async (message) => { calls.loginPrompts.push(message); },
    userLoginDone: () => false,
    returnToNormal: async () => { calls.returned++; },
    log: (line) => calls.logs.push(line),
    onStage: (state) => calls.stages.push(state)
  };
  return { deps, calls };
}

test('detects LinkedIn, bank, and generic account requests', () => {
  assert.equal(automation.detectAutomationRequest('check my LinkedIn').recipeId, 'linkedin-digest');
  assert.equal(automation.detectAutomationRequest('linkedin digest please').recipeId, 'linkedin-digest');
  const bank = automation.detectAutomationRequest('check my CommBank balance');
  assert.equal(bank.recipeId, 'bank-balance');
  assert.equal(bank.financial, true);
  assert.equal(automation.detectAutomationRequest('check my github notifications').recipeId, 'account-check');
  assert.equal(automation.detectAutomationRequest('what is the weather'), null);
  assert.equal(automation.detectAutomationRequest('play shararat on youtube'), null);
  const unnamed = automation.detectAutomationRequest('check my bank balance');
  assert.equal(unnamed.needsSite, true);
});

test('money movement is refused outright', () => {
  assert.match(
    automation.detectRefusedRequest('transfer $50 from my bank account'),
    /cannot move money/);
  assert.equal(automation.detectRefusedRequest('check my bank balance'), null);
});

test('safety gates refuse financial writes and state changes', () => {
  assert.equal(automation.classifyStep({ action: 'navigate' }).allowed, true);
  assert.equal(automation.classifyStep({ action: 'click', element: 'Notifications' }).allowed, true);
  assert.equal(automation.classifyStep({ action: 'click', element: 'Transfer money' }).allowed, false);
  assert.equal(automation.classifyStep({ action: 'click', element: 'Send message' }).allowed, false);
  assert.equal(automation.classifyStep({ action: 'type', element: 'Password' }).allowed, false);
  assert.equal(automation.classifyStep({ action: 'vault-fill' }).allowed, true);
});

test('account numbers are masked in replies', () => {
  assert.equal(
    automation.maskAccountNumbers('account 123456789 balance $10.00'),
    'account ••••789 balance $10.00');
  assert.ok(!automation.maskAccountNumbers('BSB 062-000').includes('062'));
});

test('login-state detection: login page, feed, MFA', () => {
  const recipe = automation.RECIPES['linkedin-digest'];
  assert.equal(automation.detectLoginState(LINKEDIN_LOGIN, 'https://www.linkedin.com/login', recipe), 'login-needed');
  assert.equal(automation.detectLoginState(LINKEDIN_FEED, 'https://www.linkedin.com/feed/', recipe), 'logged-in');
  assert.equal(
    automation.detectLoginState('Enter the verification code we sent you', 'https://www.linkedin.com/checkpoint', recipe),
    'mfa-or-captcha');
});

test('extractors read counts, balances, and top items', () => {
  const li = automation.extractLinkedIn(LINKEDIN_FEED);
  assert.equal(li.notifications, 3);
  assert.equal(li.messages, 2);
  assert.ok(li.top[0].includes('Ada Lovelace'));
  const bank = automation.extractBank(BANK_HOME);
  assert.equal(bank.accounts.length, 2);
  assert.equal(bank.accounts[0].balance, '$1,234.56');
  assert.ok(!JSON.stringify(bank).includes('123456789'));
});

test('state machine: login pause -> user logs in -> digest -> return to normal', async () => {
  const request = automation.detectAutomationRequest('check my LinkedIn');
  const { deps, calls } = stubDeps([
    { text: LINKEDIN_LOGIN, url: 'https://www.linkedin.com/login' },
    { text: LINKEDIN_LOGIN, url: 'https://www.linkedin.com/login' },
    { text: LINKEDIN_FEED, url: 'https://www.linkedin.com/feed/' },
    { text: LINKEDIN_FEED, url: 'https://www.linkedin.com/feed/' }
  ]);
  const result = await automation.runAutomation(request, deps, { loginPolls: 5, loginPollSeconds: 0 });
  assert.equal(result.ok, true);
  assert.match(result.reply, /^Done: LinkedIn — 3 new notifications, 2 unread messages\./);
  assert.equal(calls.loginPrompts.length, 1);
  assert.match(calls.loginPrompts[0], /log in to LinkedIn/i);
  assert.equal(calls.returned, 1);
  assert.deepEqual(calls.stages, ['opening', 'waiting-login', 'extracting', 'verifying', 'returning', 'done']);
  assert.equal(calls.typed.length, 0); // never types credentials without vault authorisation
});

test('vault fill: authorised entry logs in, password redacted everywhere', async () => {
  const request = automation.detectAutomationRequest('check my LinkedIn');
  const { deps, calls } = stubDeps([
    { text: LINKEDIN_LOGIN, url: 'https://www.linkedin.com/login' },
    { text: LINKEDIN_FEED, url: 'https://www.linkedin.com/feed/' },
    { text: LINKEDIN_FEED, url: 'https://www.linkedin.com/feed/' }
  ]);
  const vaultEntry = {
    origin: 'https://www.linkedin.com',
    username: 'user@example.com',
    password: 's3cret-linkedin-pw'
  };
  const result = await automation.runAutomation(request, deps, {
    vaultEntry, credentialAuthorised: true, loginPolls: 2, loginPollSeconds: 0
  });
  assert.equal(result.ok, true);
  assert.equal(calls.typed.length, 2);
  assert.equal(calls.typed[1].secret, true);
  assert.equal(calls.clicked.length, 1);
  assert.equal(calls.loginPrompts.length, 0);
  assert.ok(!result.reply.includes('s3cret-linkedin-pw'));
  assert.ok(!calls.logs.join('\n').includes('s3cret-linkedin-pw'));
});

test('bank balance: read-only, masked, one sentence', async () => {
  const request = automation.detectAutomationRequest('check my CommBank balance');
  const { deps, calls } = stubDeps([
    { text: BANK_HOME, url: 'https://www.commbank.com.au/accounts' },
    { text: BANK_HOME, url: 'https://www.commbank.com.au/accounts' }
  ]);
  const result = await automation.runAutomation(request, deps, {});
  assert.equal(result.ok, true);
  assert.match(result.reply, /^Done: CommBank balances — /);
  assert.ok(result.reply.includes('$1,234.56'));
  assert.ok(!result.reply.includes('123456789'));
  assert.equal(calls.returned, 1);
});

test('login timeout is honest and returns to normal', async () => {
  const request = automation.detectAutomationRequest('check my LinkedIn');
  const { deps, calls } = stubDeps([
    { text: LINKEDIN_LOGIN, url: 'https://www.linkedin.com/login' }
  ]);
  const result = await automation.runAutomation(request, deps, { loginPolls: 2, loginPollSeconds: 0 });
  assert.equal(result.ok, false);
  assert.equal(result.state, 'login-timeout');
  assert.match(result.reply, /login was not completed/);
  assert.equal(calls.returned, 1);
});

test('scheduler is off by default and never schedules banks', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sched-'));
  const schedule = automation.loadSchedule(dir);
  assert.equal(schedule.enabled, false);
  assert.equal(automation.scheduleDue(schedule), false);
  const saved = automation.saveSchedule(dir, {
    enabled: true, recipeId: 'bank-balance', intervalMinutes: 30
  });
  assert.equal(saved.recipeId, 'linkedin-digest'); // financial coerced away
  assert.equal(automation.scheduleDue(saved, Date.now()), true);
  const later = automation.saveSchedule(dir, {
    ...saved, lastRunAt: new Date().toISOString()
  });
  assert.equal(automation.scheduleDue(later, Date.now()), false);
});

test('scheduled run history is capped, masked, and next run is computed', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-sched-history-'));
  automation.saveSchedule(dir, { enabled: true, recipeId: 'linkedin-digest', intervalMinutes: 60 });
  for (let i = 0; i < 25; i++) {
    automation.recordRun(dir, `Run ${i} account 123456789012 done`);
  }
  const schedule = automation.loadSchedule(dir);
  assert.equal(schedule.history.length, 20);
  assert.match(schedule.history[0].result, /Run 5/);
  assert.doesNotMatch(schedule.history[0].result, /123456789012/);
  assert.equal(schedule.lastResult, schedule.history.at(-1).result);
  const next = automation.nextRunAt(schedule, Date.parse(schedule.lastRunAt));
  assert.equal(Date.parse(next) - Date.parse(schedule.lastRunAt), 60 * 60 * 1000);
  assert.equal(automation.nextRunAt({ ...schedule, enabled: false }), null);
});

test('per-site credential authorisation: remember, check, revoke', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-perm-'));
  const origin = 'https://www.linkedin.com';
  assert.equal(permissions.isSiteCredentialAllowed(dir, origin), false);
  permissions.rememberSiteCredential(dir, origin);
  assert.equal(permissions.isSiteCredentialAllowed(dir, origin), true);
  // Category remember must not wipe site authorisations.
  permissions.rememberCategory(dir, 'account-read');
  assert.equal(permissions.isSiteCredentialAllowed(dir, origin), true);
  assert.equal(permissions.isAlwaysAllowed(dir, 'account-read'), true);
  const described = permissions.describePermissions(dir);
  assert.equal(described.rememberedSites[0].origin, origin);
  permissions.revokeSiteCredential(dir, origin);
  assert.equal(permissions.isSiteCredentialAllowed(dir, origin), false);
  assert.equal(permissions.isSiteCredentialAllowed(dir, 'not a url'), false);
});
