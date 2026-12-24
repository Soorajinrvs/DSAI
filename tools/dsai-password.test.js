'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const pw = require('./dsai-password');

test('generated passwords: length, classes, no ambiguous chars, unique', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i += 1) {
    const password = pw.generatePassword(20);
    assert.equal(password.length, 20);
    assert.match(password, /[a-z]/);
    assert.match(password, /[A-Z]/);
    assert.match(password, /\d/);
    assert.doesNotMatch(password, /[lI1O0]/);
    seen.add(password);
  }
  assert.equal(seen.size, 50);
  assert.equal(pw.generatePassword(4).length, 8, 'minimum length enforced');
  assert.match(pw.generatePassphrase(5), /^[a-z]+(-[a-z]+){4}-\d\d$/);
});

test('strength: common is very weak, long mixed is strong', () => {
  assert.equal(pw.passwordStrength('password').label, 'very weak');
  assert.equal(pw.passwordStrength('abc12345').label, 'weak');
  assert.ok(['strong', 'very strong'].includes(
    pw.passwordStrength(pw.generatePassword(20)).label));
  assert.match(pw.passwordStrength('aaaabbbbcccc').penalties.join(' '), /repeated/);
});

test('parse: generate/passphrase/strength, chat not hijacked', () => {
  assert.deepEqual(pw.parsePasswordRequest('generate a strong password 20 characters'),
    { action: 'generate', length: 20 });
  assert.deepEqual(pw.parsePasswordRequest('make me a passphrase'),
    { action: 'passphrase', words: 5 });
  assert.equal(pw.parsePasswordRequest('how strong is this password: hunter2x').action, 'strength');
  assert.equal(pw.parsePasswordRequest('I forgot my password'), null);
  assert.equal(pw.parsePasswordRequest('what is a password manager?'), null);
});
