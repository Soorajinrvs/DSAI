'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fuzzy = require('./dsai-fuzzy');
const reminders = require('./dsai-reminders');
const todo = require('./dsai-todo');

test('normalises leading command typos only', () => {
  assert.equal(fuzzy.normalizeCommand('remidn me in 20 minutes to stretch'),
    'remind me in 20 minutes to stretch');
  assert.equal(fuzzy.normalizeCommand('lst my todos'), 'list my todos');
  assert.equal(fuzzy.normalizeCommand('breifing'), 'briefing');
  assert.equal(fuzzy.normalizeCommand('cancle reminder 2'), 'cancel reminder 2');
  assert.equal(fuzzy.normalizeCommand('remind me in 5 minutes'), null, 'correct text untouched');
  assert.equal(fuzzy.normalizeCommand('not that one, the song'), null, 'corrections never rewritten');
  assert.equal(fuzzy.normalizeCommand('what is the population of Perth?'), null);
  assert.equal(fuzzy.normalizeCommand('ad break'), null);
});

test('typo commands parse through the real parsers', () => {
  const now = new Date('2026-12-24T10:00:00');
  const parsed = reminders.parseReminderRequest(
    fuzzy.normalizeCommand('remidn me in 20 minutes to stretch'), now);
  assert.equal(parsed.text, 'stretch');
  assert.deepEqual(todo.parseTodoRequest(fuzzy.normalizeCommand('lst my todos')),
    { action: 'list' });
});
