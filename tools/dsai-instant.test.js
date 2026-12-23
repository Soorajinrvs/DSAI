'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { instantAnswer, evaluateExpression } = require('./dsai-instant');

const now = new Date(2026, 11, 23, 11, 42); // Wed 23 Dec 2026 local

test('instant arithmetic is exact, including precedence and powers', () => {
  assert.match(instantAnswer('what is 12 * 8 + 5?', now).answer, /101/);
  assert.match(instantAnswer('calculate (3 + 4) * 2', now).answer, /14/);
  assert.match(instantAnswer('2^10', now).answer, /1,024/);
  assert.match(instantAnswer('sqrt(144) + 1', now).answer, /13/);
  assert.match(instantAnswer('12 x 8', now).answer, /96/);
  assert.equal(evaluateExpression('1/0'), null);
  assert.equal(evaluateExpression('process.exit(1)'), null);
});

test('instant percentages, tips and splits', () => {
  assert.match(instantAnswer('15% of 240', now).answer, /36/);
  assert.match(instantAnswer('what percent is 30 of 120?', now).answer, /25%/);
  assert.match(instantAnswer('15% tip on $80 split 4', now).answer, /\$92.*\$23 each/s);
  assert.match(instantAnswer('split $90 between 3 people', now).answer, /\$30 each/);
  assert.match(instantAnswer('half of 90', now).answer, /45/);
});

test('instant unit and temperature conversions', () => {
  assert.match(instantAnswer('convert 10 km to miles', now).answer, /6\.2137/);
  assert.match(instantAnswer('how many minutes in 2.5 hours?', now).answer, /150 minutes/);
  assert.match(instantAnswer('100 c to f', now).answer, /212°F/);
  assert.match(instantAnswer('70 kg to lb', now).answer, /154\.323/);
  assert.equal(instantAnswer('convert 10 km to kg', now), null);
});

test('instant date answers use the computer clock', () => {
  assert.match(instantAnswer('what day is it today?', now).answer, /Wednesday,? 23 December 2026/);
  assert.match(instantAnswer('how many days until 2026-12-25?', now).answer, /in 2 days/);
  assert.match(instantAnswer('what day is 2026-12-25?', now).answer, /Friday,? 25 December 2026/);
  assert.match(instantAnswer('how many days between 2026-12-23 and 2027-01-01?', now).answer, /9 days/);
  assert.match(instantAnswer("what's the date in 10 days?", now).answer, /2 January 2027/);
});

test('normal chat is never hijacked by instant answers', () => {
  assert.equal(instantAnswer('write a poem about 12 cats', now), null);
  assert.equal(instantAnswer('what is the population of Perth?', now), null);
  assert.equal(instantAnswer('play shararat on youtube', now), null);
  assert.equal(instantAnswer('remember that my dog is called Rex', now), null);
  assert.equal(instantAnswer('', now), null);
});

test('web chat wires instant answers before the model (v51)', () => {
  const web = fs.readFileSync(path.join(__dirname, 'dsai-web.js'), 'utf8');
  assert.match(web, /require\('\.\/dsai-instant'\)/);
  assert.match(web, /instant\.instantAnswer\(latestRequest\)/);
  const instantAt = web.indexOf('instant.instantAnswer(latestRequest)');
  const triageAt = web.indexOf('job.triage = learning.triageTask');
  assert.ok(instantAt > 0 && instantAt < triageAt,
    'instant answers run before triage/model work');
});
