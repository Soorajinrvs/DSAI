'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const verify = require('./dsai-browser-verify');

test('detects media play requests and extracts the title', () => {
  assert.deepEqual(
    verify.detectMediaPlayRequest('take me to youtube and play shararat'),
    { site: 'youtube', query: 'shararat' });
  assert.deepEqual(
    verify.detectMediaPlayRequest('play shararat song on youtube'),
    { site: 'youtube', query: 'shararat' });
  assert.deepEqual(
    verify.detectMediaPlayRequest('Please play the video Kesariya'),
    { site: 'youtube', query: 'kesariya' });
  assert.equal(verify.detectMediaPlayRequest('who am i?'), null);
  assert.equal(verify.detectMediaPlayRequest('how do I play guitar?'), null);
  assert.equal(verify.detectMediaPlayRequest('open youtube'), null);
  assert.equal(verify.detectMediaPlayRequest(''), null);
});

test('parses observed page state from a browser tool result', () => {
  const state = verify.parsePageState([
    '### Page',
    '- Page URL: https://www.youtube.com/watch?v=abc123',
    '- Page Title: Shararat - Official Video - YouTube',
    '### Snapshot',
    '- button "Pause (k)" [ref=e10]'
  ].join('\n'));
  assert.equal(state.url, 'https://www.youtube.com/watch?v=abc123');
  assert.match(state.title, /Shararat/);
  assert.equal(verify.playbackState(state), 'playing');
});

const request = { site: 'youtube', query: 'shararat' };

test('verified only on a matching watch page with playing evidence', () => {
  const playing = verify.parsePageState([
    '- Page URL: https://www.youtube.com/watch?v=abc123',
    '- Page Title: Shararat - Official Video - YouTube',
    '- button "Pause (k)" [ref=e10]'
  ].join('\n'));
  const result = verify.verifyMediaPlayback(request, playing);
  assert.equal(result.verified, true);
  assert.match(verify.describeMediaOutcome(request, result), /Playing "Shararat/);
});

test('the live failure is blocked: YouTube home page is not playing', () => {
  // Exactly what happened live: navigated to YouTube, song never
  // opened, model claimed it played. Verification must refuse.
  const home = verify.parsePageState([
    '- Page URL: https://www.youtube.com/',
    '- Page Title: YouTube',
    '- link "Shararat - Official Video" [ref=e20]:',
    '  - /url: /watch?v=abc123'
  ].join('\n'));
  const result = verify.verifyMediaPlayback(request, home);
  assert.equal(result.verified, false);
  assert.equal(result.reason, 'not-a-watch-page');
  const answer = verify.describeMediaOutcome(request, result);
  assert.match(answer, /couldn't get "shararat" playing/);
  assert.doesNotMatch(answer, /^Playing/);
});

test('paused watch page and wrong title are not verified', () => {
  const paused = verify.parsePageState([
    '- Page URL: https://www.youtube.com/watch?v=abc123',
    '- Page Title: Shararat - Official Video - YouTube',
    '- button "Play (k)" [ref=e10]'
  ].join('\n'));
  assert.equal(verify.verifyMediaPlayback(request, paused).reason, 'paused');
  assert.match(
    verify.describeMediaOutcome(request, verify.verifyMediaPlayback(request, paused)),
    /paused, not playing/);

  const wrong = verify.parsePageState([
    '- Page URL: https://www.youtube.com/watch?v=xyz789',
    '- Page Title: Some Other Song - YouTube',
    '- button "Pause (k)" [ref=e10]'
  ].join('\n'));
  assert.equal(verify.verifyMediaPlayback(request, wrong).verified, false);
  assert.equal(verify.verifyMediaPlayback(request, wrong).reason, 'title-not-observed');

  assert.equal(verify.verifyMediaPlayback(request, null).verified, false);
  assert.equal(verify.verifyMediaPlayback(request, null).reason, 'no-page-state');
});

test('finds the matching video link and play button in a snapshot', () => {
  const snapshot = [
    '- link "Kesariya - Official Video" [ref=e11]:',
    '  - /url: /watch?v=aaa111',
    '- link "Shararat - Official Video" [ref=e22]:',
    '  - /url: /watch?v=bbb222',
    '- link "Shorts" [ref=e33]:',
    '  - /url: /shorts/ccc333'
  ].join('\n');
  const link = verify.findVideoLink(snapshot, 'shararat');
  assert.equal(link.ref, 'e22');
  assert.equal(link.url, '/watch?v=bbb222');
  assert.equal(verify.findVideoLink(snapshot, 'nonexistenttitle'), null);

  const paused = '- button "Play (k)" [ref=e10]';
  assert.deepEqual(verify.findPlayPauseButton(paused),
    { element: 'Play (k)', ref: 'e10', state: 'paused' });
  const playing = '- button "Pause (k)" [ref=e10]';
  assert.equal(verify.findPlayPauseButton(playing).state, 'playing');
  assert.equal(verify.findPlayPauseButton('- heading "YouTube"'), null);
});

test('completion claims are detected for the honesty gate', () => {
  assert.equal(verify.claimsBrowserCompletion(
    'I have navigated to YouTube and played Shararat.'), true);
  assert.equal(verify.claimsBrowserCompletion('Now playing your song.'), true);
  assert.equal(verify.claimsBrowserCompletion(
    'The population figure is 2,309,338.'), false);
  assert.equal(verify.claimsBrowserCompletion(
    "I opened YouTube but couldn't get it playing."), true);
});
