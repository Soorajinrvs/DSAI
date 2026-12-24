'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const commands = require('./dsai-commands');

test('commands help lists the exact offline commands', () => {
  assert.equal(commands.detectCommandsRequest('commands'), true);
  assert.equal(commands.detectCommandsRequest('list commands'), true);
  assert.equal(commands.detectCommandsRequest('run this command please'), false);
  const answer = commands.commandsAnswer();
  for (const phrase of ['remind me in 20 minutes', 'daily briefing', 'pomodoro',
    'generate a strong password', 'flip a coin', 'answer briefly']) {
    assert.match(answer, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});
