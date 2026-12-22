'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const gates = require('./dsai-gates');

test('gate classification: age, geo, login, consent, none', () => {
  assert.equal(gates.classifyGate('Age verification required. I am over 18').kind, 'age');
  assert.equal(gates.classifyGate('This content is not available in your country').kind, 'geo');
  assert.equal(gates.classifyGate('Sign in to continue').kind, 'login');
  assert.equal(gates.classifyGate('We value your privacy. Accept all cookies').kind, 'consent');
  assert.equal(gates.classifyGate('Shararat official video playing').kind, null);
  // Age outranks login when both appear.
  assert.equal(gates.classifyGate('Verify your age. Sign in').kind, 'age');
});

test('banner wording: one action, automatic resume, no VPN provided', () => {
  assert.match(gates.gateBanner('age', 'Example'), /complete it in the Chrome window and I will continue automatically/);
  assert.match(gates.gateBanner('geo', 'Example'), /connect your VPN/);
  assert.match(gates.gateBanner('geo', 'Example'), /DSAI does not provide a VPN/);
  assert.match(gates.gateBanner('login', 'Example'), /log in/);
});

test('pause/resume: clears when gate disappears, banner fired once', async () => {
  const pages = ['Verify your age', 'Verify your age', 'Welcome, videos'];
  let i = 0; let banners = 0;
  const result = await gates.waitForGateClear(pages[0], {
    snapshot: async () => pages[Math.min(++i, pages.length - 1)],
    sleep: async () => {}, pollMs: 1, capMs: 100,
    onGate: () => { banners += 1; }
  });
  assert.equal(result.cleared, true);
  assert.equal(banners, 1);
});

test('geo block: periodic reload retry picks up VPN change', async () => {
  let retries = 0;
  const result = await gates.waitForGateClear(
    'Not available in your region', {
      snapshot: async () => retries >= 1
        ? 'Welcome' : 'Not available in your region',
      retry: async () => { retries += 1; },
      sleep: async () => {}, pollMs: 1, capMs: 100, retryEvery: 2
    });
  assert.equal(result.cleared, true);
  assert.equal(retries, 1);
});

test('gate cap: honest not-cleared, consent never pauses', async () => {
  const stuck = await gates.waitForGateClear('Verify your age', {
    snapshot: async () => 'Verify your age',
    sleep: async () => {}, pollMs: 10, capMs: 25
  });
  assert.equal(stuck.cleared, false);
  const consent = await gates.waitForGateClear('Accept all cookies', {
    snapshot: async () => { throw new Error('must not poll'); }
  });
  assert.equal(consent.cleared, true);
  assert.equal(consent.polls, 0);
});

test('per-site cleared memory is local and remembered', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-gates-'));
  assert.equal(gates.gateRemembered(dir, 'example.com', 'age'), false);
  gates.rememberGateCleared(dir, 'example.com', 'age');
  assert.equal(gates.gateRemembered(dir, 'example.com', 'age'), true);
  assert.equal(gates.gateRemembered(dir, 'other.com', 'age'), false);
});
