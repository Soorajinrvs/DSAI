'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const style = require('./dsai-style');
const { buildSystemMessage } = require('./dsai-intent');

test('style persists, defaults normal, scopes into prompt', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-style-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(style.loadStyle(dir), 'normal');
  assert.equal(style.saveStyle(dir, 'brief'), 'brief');
  assert.equal(style.loadStyle(dir), 'brief');
  assert.equal(style.saveStyle(dir, 'bogus'), 'brief', 'bogus style keeps current');
  assert.match(buildSystemMessage([], style.STYLE_LINES.brief), /Answer style: brief/);
  assert.doesNotMatch(buildSystemMessage([]), /Answer style/);
});

test('parse style commands only', () => {
  assert.equal(style.parseStyleRequest('answer briefly'), 'brief');
  assert.equal(style.parseStyleRequest('detailed answers'), 'detailed');
  assert.equal(style.parseStyleRequest('normal answers'), 'normal');
  assert.equal(style.parseStyleRequest('briefly explain gravity'), null);
});

test('creativity preset persists and maps to temperature (v85)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-style-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(style.temperatureFor(dir), 0.7);
  style.saveSettings(dir, { creativity: 'precise' });
  assert.equal(style.temperatureFor(dir), 0.2);
  style.saveStyle(dir, 'brief');
  assert.equal(style.loadSettings(dir).creativity, 'precise', 'style save keeps creativity');
  assert.equal(style.saveSettings(dir, { creativity: 'wild' }).creativity, 'precise');
});
