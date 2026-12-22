'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const adult = require('./dsai-adult-sites');

test('explicit adult request routes to adult site, not YouTube', () => {
  const bare = adult.detectAdultRequest('play porn');
  assert.equal(bare.site.id, 'pornhub');
  assert.equal(bare.query, '');
  assert.equal(bare.url, 'https://www.pornhub.com/');
  const named = adult.detectAdultRequest('play bella porn on xvideos');
  assert.equal(named.site.id, 'xvideos');
  assert.equal(named.query, 'bella');
  assert.match(named.url, /xvideos\.com\/\?k=bella/);
  const siteOnly = adult.detectAdultRequest('open pornhub');
  assert.equal(siteOnly.site.id, 'pornhub');
});

test('non-explicit or question requests never route adult', () => {
  assert.equal(adult.detectAdultRequest('play shararat'), null);
  assert.equal(adult.detectAdultRequest('what is porn'), null);
  assert.equal(adult.detectAdultRequest('how do I block porn sites'), null);
  assert.equal(adult.detectAdultRequest(''), null);
});

test('gate and opened wording plain, age verification is user step', () => {
  assert.match(adult.adultGateReply(), /confirm you are an adult/);
  assert.match(adult.adultGateReply(), /Nothing was opened/);
  const req = adult.detectAdultRequest('play porn');
  assert.match(adult.adultOpenedReply(req, true), /age verification, that step is yours/);
  assert.match(adult.adultOpenedReply(req, false), /could not confirm/);
});

test('web chain: adult gated on opt-in, no screenshot, no query log', () => {
  const web = fs.readFileSync(path.join(__dirname, 'dsai-web.js'), 'utf8');
  assert.match(web, /detectAdultRequest\(latestRequest\)/);
  assert.match(web, /adultConfirmed/);
  assert.match(web, /adultGateReply\(\)/);
  const chain = web.slice(web.indexOf('async function openAdultSite'),
    web.indexOf('async function playMediaDeterministic'));
  assert.ok(chain.length > 0);
  assert.doesNotMatch(chain, /captureMediaScreenshot/);
  assert.doesNotMatch(chain, /logMediaStep\(job, `[^`]*\$\{request\.query\}/);
});
