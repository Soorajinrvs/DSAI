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
  const instantAt = web.indexOf('instantAnswer(latestRequest)');
  const triageAt = web.indexOf('job.triage = learning.triageTask');
  assert.ok(instantAt > 0 && instantAt < triageAt,
    'instant answers run before triage/model work');
});

test('money + life maths are exact with assumptions stated (v64)', () => {
  const loan = instantAnswer('loan $300,000 at 6% for 30 years');
  assert.match(loan.answer, /\$1,798\.65 a month/);
  assert.match(loan.answer, /fees not included/);
  const compound = instantAnswer('invest $10,000 at 5% for 10 years');
  assert.match(compound.answer, /\$16,288\.95/);
  assert.match(compound.answer, /annual compounding/);
  assert.match(instantAnswer('$35 an hour annual salary').answer, /\$69,160.00 a year/);
  assert.match(instantAnswer('$80k a year hourly').answer, /\$40\.49 an hour/);
  const age = instantAnswer('how old am I born 12/03/1990', new Date('2026-12-24T10:00:00'));
  assert.match(age.answer, /36 years old/);
  assert.equal(instantAnswer('should I take a loan?'), null);
});

test('unit price, BMI, fuel, pace (v69)', () => {
  const cheaper = instantAnswer('which is cheaper, 500g for $4 or 1kg for $7');
  assert.match(cheaper.answer, /\$8\.00 per kg/);
  assert.match(cheaper.answer, /1kg for \$7\*\* is cheaper/);
  assert.match(instantAnswer('bmi 70kg 175cm').answer, /\*\*22\.9\*\*/);
  assert.match(instantAnswer('bmi 70kg 175cm').answer, /not medical advice/);
  assert.match(instantAnswer('fuel economy 450km 35 litres').answer, /7\.8 L\/100km/);
  assert.match(instantAnswer('pace 10km in 50 minutes').answer, /5:00 per km/);
  assert.match(instantAnswer('run 5km in 25:30 pace').answer, /5:06 per km/);
});

test('timezones, recipe scaling, percentage change (v72)', () => {
  const tz = instantAnswer('3pm in Perth in Sydney', new Date('2026-12-24T10:00:00Z'));
  assert.match(tz.answer, /6:00pm in Sydney/);
  const recipe = instantAnswer('scale recipe from 4 to 6 servings: 200g flour, 2 eggs, 1/2 cup milk');
  assert.match(recipe.answer, /300g flour/);
  assert.match(recipe.answer, /3 eggs/);
  assert.match(recipe.answer, /0\.75 cup milk/);
  assert.match(instantAnswer('percentage change from 80 to 100').answer, /25%/);
  assert.match(instantAnswer('percentage change from 100 to 80').answer, /-20%/);
});

test('random picker: coin, dice, number, list (v75)', () => {
  assert.match(instantAnswer('flip a coin').answer, /\*\*(Heads|Tails)\*\*/);
  assert.match(instantAnswer('roll 2d6').answer, /Rolled 2d6: \*\*\d, \d\*\* \(total \d+\)/);
  const num = instantAnswer('random number between 5 and 5');
  assert.match(num.answer, /\*\*5\*\*/);
  assert.match(instantAnswer('pick from pizza, sushi or burgers').answer,
    /Picked at random from 3: \*\*(pizza|sushi|burgers)\*\*/);
});

test('date maths instant (v101)', () => {
  assert.match(instantAnswer('days between 24/12/2026 and 31/12/2026').answer,
    /7 days/);
  assert.match(instantAnswer('what day is 25/12/2026').answer, /Friday/);
});

test('bill split and tip instant (v103)', () => {
  assert.match(instantAnswer('split $90 between 4 people').answer, /\$22\.50 each/);
  assert.match(instantAnswer('15% tip on $80').answer, /\$12\.00/);
});

test('savings projection instant (v186)', () => {
  assert.match(instantAnswer('save $50 per week for 2 years').answer, /\$5200\.00/);
});

test('extra repayment estimate (v187)', () => {
  assert.match(
    instantAnswer('extra $200 per month on $300000 at 6% for 30 years').answer,
    /months sooner/);
});

test('everyday phrasings answer instantly, human precision (v681)', () => {
  const at = new Date(2026, 11, 25, 12, 52); // Christmas Day 2026 local
  assert.match(instantAnswer('15 percent of 240', at).answer, /\*\*36\*\*/);
  assert.match(instantAnswer('240 plus 15%', at).answer, /\*\*276\*\*/);
  assert.match(instantAnswer('240 minus 10%', at).answer, /\*\*216\*\*/);
  assert.match(instantAnswer('tip 15% on $80', at).answer, /\$12\.00.*\$92\.00/s);
  assert.match(instantAnswer('square root of 144', at).answer, /\*\*12\*\*/);
  assert.match(instantAnswer('17 squared', at).answer, /\*\*289\*\*/);
  assert.match(instantAnswer('2 to the power of 10', at).answer, /\*\*1,024\*\*/);
  assert.match(instantAnswer('1/3 of 90', at).answer, /\*\*30\*\*/);
  assert.match(instantAnswer('5 feet 10 inches in cm', at).answer, /177\.8 cm/);
  assert.match(instantAnswer('2 hours 30 minutes in minutes', at).answer, /150 minutes/);
  assert.match(instantAnswer('what day is it in 10 days', at).answer, /4 January 2027/);
  assert.match(instantAnswer('days between 1 jan 2027 and 25 dec 2027', at).answer, /358 days/);
  assert.match(instantAnswer('how many days until christmas', at).answer, /Christmas is today/);
  assert.match(instantAnswer('how many days until new year', at).answer, /7 days/);
  assert.match(instantAnswer('what time is it in London', at).answer, /in London/);
  /* Currency: honest offline refusal, never an invented rate. */
  assert.match(instantAnswer('100 usd in aud', at).answer, /will not guess/);
  /* Human precision: no ten-decimal float tails. */
  assert.match(instantAnswer('100 km in miles', at).answer, /62\.1371 miles/);
  assert.doesNotMatch(instantAnswer('100 km in miles', at).answer, /62\.137119/);
  /* Still never hijacks chat. */
  assert.equal(instantAnswer('write a poem about 15 percent of cats', at), null);
});

test('invalid dates are named, not rolled over (v681)', () => {
  assert.match(instantAnswer('what day is 31/02/2026', now).answer, /does not exist/);
  assert.match(instantAnswer('how many days until 31/02/2027', now).answer, /not look like a real date/);
  assert.match(instantAnswer('what day is 29/02/2028', now).answer, /29 February 2028/);
  assert.match(instantAnswer('days between 31/02/2026 and 1/3/2026', now).answer, /does not exist/);
});

test('everyday phrasings round two (v682)', () => {
  const at = new Date(2026, 11, 26, 9, 0, 0); // Sat 26 Dec 2026 local
  assert.match(instantAnswer('how much is 15% of 80', at).answer, /\*\*12\*\*/);
  assert.match(instantAnswer('roll a dice', at).answer, /Rolled 1d6: \*\*[1-6]\*\*/);
  assert.match(instantAnswer('roll 2 dice', at).answer, /Rolled 2d6:.*\(total \d+\)/);
  assert.match(instantAnswer('what day is tomorrow', at).answer, /Tomorrow is Sunday 27 December 2026/);
  assert.match(instantAnswer('what day is yesterday', at).answer, /Yesterday is Friday 25 December 2026/);
  assert.match(instantAnswer('how many days in February 2028', at).answer, /February 2028 has \*\*29 days\*\*/);
  assert.match(instantAnswer('how many days in February 2026', at).answer, /\*\*28 days\*\*/);
  assert.match(instantAnswer('count words in the quick brown fox', at).answer, /\*\*4 words\*\*/);
  assert.match(instantAnswer('how many words in hello', at).answer, /\*\*1 word\*\*/);
  assert.equal(instantAnswer('roll a dice with my friends tomorrow', at), null);
});
