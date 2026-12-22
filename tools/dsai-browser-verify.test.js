'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const verify = require('./dsai-browser-verify');

test('detects media play requests and extracts the title', () => {
  assert.deepEqual(
    verify.detectMediaPlayRequest('take me to youtube and play shararat'),
    { site: 'youtube', query: 'shararat', intent: verify.classifyMediaIntent('shararat') });
  assert.deepEqual(
    verify.detectMediaPlayRequest('play shararat song on youtube'),
    { site: 'youtube', query: 'shararat', intent: verify.classifyMediaIntent('shararat') });
  assert.deepEqual(
    verify.detectMediaPlayRequest('Please play the video Kesariya'),
    { site: 'youtube', query: 'kesariya', intent: verify.classifyMediaIntent('kesariya') });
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

const request = { site: 'youtube', query: 'shararat', intent: verify.classifyMediaIntent('shararat') };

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
    /still paused/);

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
  assert.equal(link.url, 'https://www.youtube.com/watch?v=bbb222');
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

// Realistic YouTube search snapshot modelled on the live 2026-12-22
// page: sponsored ad first, the official video second, lyrics third,
// a Shorts shelf after. Acceptance: pick the official Shararat video.
function liveSearchSnapshot() {
  const filler = Array.from({ length: 220 }, (_, i) =>
    `  - link "Sidebar item ${i}" [ref=e${1000 + i}]:\n    - /url: /feed/item${i}`).join('\n');
  return [
    '### Page',
    '- Page URL: https://www.youtube.com/results?search_query=shararat+music',
    '- Page Title: shararat music - YouTube',
    '### Snapshot',
    '- generic [ref=e1]:',
    filler,
    '  - generic [ref=e2000]:',
    '    - link "Get Free App to Play Daily Music" [ref=e2001] [cursor=pointer]:',
    '      - /url: https://apps-downloader.example.com/landing',
    '      - img "Get Free App to Play Daily Music"',
    '    - text: Try this smart audio app with a free download',
    '    - generic [ref=e2002]: Sponsored',
    '    - text: apps-downloader.example.com',
    '  - generic [ref=e2100]:',
    '    - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev, Jasmine, Madhubanti, Ayesha, Krystle 3 minutes, 49 seconds" [ref=e2101] [cursor=pointer]:',
    '      - /url: /watch?v=official123',
    '      - img "Shararat | Dhurandhar"',
    '      - generic [ref=e2102]: 3:49',
    '    - heading "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev, Jasmine, Madhubanti, Ayesha, Krystle" [level=3] [ref=e2103]:',
    '      - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev, Jasmine, Madhubanti, Ayesha, Krystle" [ref=e2104] [cursor=pointer]:',
    '        - /url: /watch?v=official123',
    '    - generic [ref=e2105]: 1bn views',
    '    - generic [ref=e2106]: 1 yr ago',
    '    - link "Saregama Music" [ref=e2107] [cursor=pointer]:',
    '      - /url: /@saregamamusic',
    '    - img "Verified"',
    '    - generic [ref=e2108]: 4K',
    '  - generic [ref=e2200]:',
    '    - link "Shararat (Lyrics) - Dhurandhar | Shashwat S, Madhubanti B, Jasmine S | Ranveer, Ayesha, Krystle" [ref=e2201] [cursor=pointer]:',
    '      - /url: /watch?v=lyrics4567',
    '      - img "Shararat (Lyrics)"',
    '    - generic [ref=e2202]: 120M views',
    '  - generic [ref=e2300]:',
    '    - heading "Shorts" [level=2] [ref=e2301]',
    '    - link "Shararat dance clip" [ref=e2302] [cursor=pointer]:',
    '      - /url: /shorts/short78901',
    '  - generic [ref=e2400]:',
    '    - link "Shararat - Promoted Video" [ref=e2401] [cursor=pointer]:',
    '      - /url: /watch?v=promoted999',
    '    - generic [ref=e2402]: Sponsored',
    // A real results page keeps going: dozens more results below,
    // which is what pushes the top match into the omitted middle
    // when the snapshot is capped head+tail for the model.
    Array.from({ length: 220 }, (_, i) =>
      `  - link "More result ${i}" [ref=e${3000 + i}]:\n    - /url: /watch?v=more${i}xxxx`).join('\n')
  ].join('\n');
}

test('live page: skips the ad, picks the official Shararat video', () => {
  const snapshot = liveSearchSnapshot();
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat music');
  assert.ok(candidates.length >= 1);
  // The pick a smart person makes: official top genuine match.
  assert.equal(candidates[0].videoId, 'official123');
  assert.equal(candidates[0].url, 'https://www.youtube.com/watch?v=official123');
  assert.ok(candidates[0].ref, 'clickable ref present');
  assert.match(candidates[0].title, /^Shararat \| Dhurandhar/);
  // Ad and promoted video never candidates; lyrics ranks below official.
  assert.ok(!candidates.some((c) => c.videoId === 'promoted999'));
  // Hard rule: lyrics variant excluded while a clean pick exists.
  assert.ok(!candidates.some((c) => c.videoId === 'lyrics4567'));
  assert.equal(verify.findVideoLink(snapshot, 'shararat music').videoId, 'official123');
});

test('root cause: the 8000-char model cap hides the video links', () => {
  // v23 live failure: harness received the model-capped snapshot;
  // head+tail summary omitted the middle holding the video links.
  const { summariseToolOutput } = require('./dsai-learning');
  const snapshot = liveSearchSnapshot();
  assert.ok(snapshot.length > 8000);
  const capped = summariseToolOutput(snapshot, 8000);
  assert.equal(verify.findVideoLink(capped, 'shararat music'), null);
  assert.equal(verify.findVideoLink(snapshot, 'shararat music').videoId, 'official123');
});

test('bare watch URLs and missing refs still yield a navigable candidate', () => {
  const snapshot = [
    '- Page URL: https://www.youtube.com/results?search_query=shararat',
    '- text: Shararat | Dhurandhar official video',
    '- /url: /watch?v=bareurl123'
  ].join('\n');
  const link = verify.findVideoLink(snapshot, 'shararat');
  assert.equal(link.videoId, 'bareurl123');
  assert.equal(link.ref, null);
  assert.equal(link.url, 'https://www.youtube.com/watch?v=bareurl123');
});

test('blocker buttons: skip ad and consent are found, reject preferred', () => {
  assert.deepEqual(
    verify.findBlockerButton('- button "Skip Ad" [ref=e50]'),
    { element: 'Skip Ad', ref: 'e50', kind: 'skip-ad' });
  const consent = [
    '- button "Accept all" [ref=e60]',
    '- button "Reject all" [ref=e61]'
  ].join('\n');
  assert.equal(verify.findBlockerButton(consent).element, 'Reject all');
  assert.equal(verify.findBlockerButton('- button "Play (k)" [ref=e10]'), null);
});

test('honest failure wording names where the chain stopped', () => {
  const searchOnly = verify.verifyMediaPlayback(request, verify.parsePageState([
    '- Page URL: https://www.youtube.com/results?search_query=shararat+music',
    '- Page Title: shararat music - YouTube'
  ].join('\n')));
  assert.match(
    verify.describeMediaOutcome(request, searchOnly, 'search-no-video'),
    /opened YouTube search.*couldn't find a matching video/);
});

// --- Round two (v24 live): right song opened paused, 8K re-upload
// in a radio playlist beat the official upload. ---
test('official verified upload beats an earlier 8K re-upload', () => {
  const snapshot = [
    '- generic [ref=e100]:',
    '  - link "Shararat - 8K Video | Dhurandhar | Ranveer Singh, Shashwat S, Jasmine, Madhubanti, Ayesha, Krystle 3 minutes, 50 seconds" [ref=e101] [cursor=pointer]:',
    '    - /url: /watch?v=reupload8k1&list=RDreupload8k1&start_radio=1',
    '  - generic [ref=e102]: 48M views',
    '  - link "Random Music Channel" [ref=e103]:',
    '    - /url: /@randommusic',
    '- generic [ref=e200]:',
    '  - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev, Jasmine, Madhubanti, Ayesha, Krystle 3 minutes, 49 seconds" [ref=e201] [cursor=pointer]:',
    '    - /url: /watch?v=official123',
    '  - generic [ref=e202]: 1bn views',
    '  - link "Saregama Music" [ref=e203]:',
    '    - /url: /@saregamamusic',
    '  - img "Verified"',
    '- generic [ref=e300]:',
    '  - link "Shararat (Slowed + Reverb) | Dhurandhar" [ref=e301]:',
    '    - /url: /watch?v=slowedreverb1',
    '  - generic [ref=e302]: 90M views'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat music');
  assert.equal(candidates[0].videoId, 'official123');
  assert.ok(!candidates.some((c) => c.videoId === 'reupload8k1'));
  assert.ok(!candidates.some((c) => c.videoId === 'slowedreverb1'));
  // Radio params stripped from every candidate URL.
  for (const c of candidates) {
    assert.doesNotMatch(c.url, /list=|start_radio|index=/);
  }
});

test('cleanWatchUrl strips radio/playlist params', () => {
  assert.equal(
    verify.cleanWatchUrl('https://www.youtube.com/watch?v=v5jVX0QYwQo&list=RDv5jVX0QYwQo&start_radio=1'),
    'https://www.youtube.com/watch?v=v5jVX0QYwQo');
  assert.equal(
    verify.cleanWatchUrl('/watch?v=abc1234567&index=3'),
    'https://www.youtube.com/watch?v=abc1234567');
});

test('play targets: player control first, playlist controls excluded', () => {
  const snapshot = [
    '- button "Play all" [ref=e1]',
    '- button "Play" [ref=e2]',
    '- button "Play (k)" [ref=e3]',
    '- button "Play next (SHIFT+n)" [ref=e4]'
  ].join('\n');
  assert.deepEqual(verify.findPlayTargets(snapshot), [
    { element: 'Play (k)', ref: 'e3' },
    { element: 'Play', ref: 'e2' }
  ]);
});

test('play planner: paused page tries click, k, autoplay, space', () => {
  const paused = '- button "Play (k)" [ref=e10]\n- button "Play" [ref=e11]';
  assert.deepEqual(
    verify.planPlayAttempts(paused).map((a) => a.kind),
    ['click-play', 'click-play', 'key', 'navigate-autoplay', 'key', 'key']);
  const keys = verify.planPlayAttempts(paused)
    .filter((a) => a.kind === 'key').map((a) => a.key);
  assert.deepEqual(keys, ['k', 'k', ' ']);
  // No paused evidence and no play button: never blind-toggle with k first.
  const unknown = verify.planPlayAttempts('- heading "Shararat - YouTube"');
  assert.equal(unknown[0].kind, 'navigate-autoplay');
});

test('play planner: pre-roll ad is skipped or waited out first', () => {
  const skippable = [
    '- button "Skip Ad" [ref=e50]',
    '- button "Play (k)" [ref=e10]',
    '- text: Your video will begin in 5'
  ].join('\n');
  assert.equal(verify.hasAdPlaying(skippable), true);
  assert.equal(verify.planPlayAttempts(skippable)[0].kind, 'skip-ad');
  const unskippable = '- text: Ad will end in 12\n- button "Play (k)" [ref=e10]';
  assert.deepEqual(verify.planPlayAttempts(unskippable),
    [{ kind: 'wait', seconds: 6 }]);
  assert.equal(verify.hasAdPlaying('- button "Play (k)" [ref=e10]'), false);
});

test('paused-then-playing sequence verifies only at the end', () => {
  const base = [
    '- Page URL: https://www.youtube.com/watch?v=official123&list=RDofficial123&start_radio=1',
    '- Page Title: Shararat | Dhurandhar - YouTube'
  ];
  const paused = verify.parsePageState([...base, '- button "Play (k)" [ref=e10]'].join('\n'));
  assert.equal(verify.verifyMediaPlayback(request, paused).reason, 'paused');
  const playing = verify.parsePageState([...base, '- button "Pause (k)" [ref=e10]'].join('\n'));
  const result = verify.verifyMediaPlayback(request, playing);
  assert.equal(result.verified, true);
  // Reply shows the clean single-video URL, not the radio queue.
  assert.match(verify.describeMediaOutcome(request, result),
    /watch\?v=official123\)/);
  assert.doesNotMatch(verify.describeMediaOutcome(request, result), /start_radio/);
});

test('failure replies are plain language, never raw tool errors', () => {
  for (const stage of ['search-failed', 'video-not-opened', undefined]) {
    const answer = verify.plainMediaFailure('shararat music', stage);
    assert.match(answer, /shararat music/);
    assert.doesNotMatch(answer, /Invalid arguments|browser_click|Error:|\{/);
  }
  const paused = verify.verifyMediaPlayback(request, verify.parsePageState([
    '- Page URL: https://www.youtube.com/watch?v=official123',
    '- Page Title: Shararat - YouTube',
    '- button "Play (k)" [ref=e10]'
  ].join('\n')));
  assert.match(verify.describeMediaOutcome(request, paused, 'video-opened-paused'),
    /tried every way I have to start playback, but it's still paused/);
});

// --- v26 live: train-together connected, then stuck on a skippable
// pre-roll ad; Eclipsa variant picked; typo'd query "shararat
// yotube" failed title-match so playback was never attempted. ---
test('query cleaning strips platform words and typos', () => {
  assert.deepEqual(verify.detectMediaPlayRequest('play shararat yotube'),
    { site: 'youtube', query: 'shararat', intent: verify.classifyMediaIntent('shararat') });
  assert.deepEqual(verify.detectMediaPlayRequest('play shararat on yotube'),
    { site: 'youtube', query: 'shararat', intent: verify.classifyMediaIntent('shararat') });
  assert.deepEqual(
    verify.detectMediaPlayRequest('open youtube and play kesariya song'),
    { site: 'youtube', query: 'kesariya', intent: verify.classifyMediaIntent('kesariya') });
  assert.deepEqual(
    verify.detectMediaPlayRequest('play the song shararat youtube video'),
    { site: 'youtube', query: 'shararat', intent: verify.classifyMediaIntent('shararat') });
  assert.equal(verify.cleanMediaQuery('shararat music video'), 'shararat');
  assert.equal(verify.cleanMediaQuery('you tube shararat yt'), 'shararat');
  // Title terms survive cleaning.
  assert.equal(verify.cleanMediaQuery('tum hi ho'), 'tum hi ho');
});

// Live ad snapshot shape: plain "Skip" button, Sponsored label,
// "Learn more" — none of the old "Skip Ad"/countdown phrases.
const liveAdSnapshot = [
  '- Page URL: https://www.youtube.com/watch?v=0PXEYzjZWIQ',
  '- Page Title: Shararat - Eclipsa Audio | Dhurandhar - YouTube',
  '- button "Pause (k)" [ref=e10]',
  '- generic [ref=e20]: Construction Management',
  '- generic [ref=e21]: Sponsored',
  '- button "Learn more" [ref=e22]',
  '- button "Skip" [ref=e23]'
].join('\n');

test('ad detection: live Skip + Sponsored + Learn more is an ad', () => {
  const ad = verify.detectAdState(liveAdSnapshot);
  assert.equal(ad.adPlaying, true);
  assert.deepEqual(ad.skip, { element: 'Skip', ref: 'e23' });
  assert.equal(verify.hasAdPlaying(liveAdSnapshot), true);
  // Never verified while an ad is on screen, Pause button or not.
  const result = verify.verifyMediaPlayback(request,
    verify.parsePageState(liveAdSnapshot));
  assert.equal(result.verified, false);
  assert.equal(result.reason, 'ad-playing');
  assert.match(verify.describeMediaOutcome(request, result, 'stuck-on-ad'),
    /stuck on an ad/);
  assert.doesNotMatch(verify.describeMediaOutcome(request, result),
    /^Playing/);
});

test('ad detection: countdown, Ad 1 of 2, and no false positives', () => {
  const countdown = verify.detectAdState(
    '- text: Your video will begin in 5\n- button "Play (k)" [ref=e10]');
  assert.equal(countdown.adPlaying, true);
  assert.equal(countdown.skip, null);
  assert.equal(countdown.skipInSeconds, 5);
  assert.equal(verify.detectAdState('- text: Ad 1 of 2').adPlaying, true);
  // Playing video with a sidebar sponsored card is not a pre-roll.
  const playing = [
    '- button "Pause (k)" [ref=e10]',
    '- generic [ref=e30]: Sponsored',
    '- link "Some product" [ref=e31]:',
    '  - /url: https://example.com/'
  ].join('\n');
  assert.equal(verify.detectAdState(playing).adPlaying, false);
  assert.equal(verify.detectAdState('- button "Play (k)" [ref=e10]').adPlaying,
    false);
});

// Drive the pure planner the way the harness loop does: plan,
// execute against the next fixture snapshot, repeat.
function runAdMachine(snapshots) {
  let elapsed = 0;
  const actions = [];
  for (let i = 0; i < snapshots.length; i++) {
    const action = verify.planAdAction(
      verify.detectAdState(snapshots[i]), elapsed);
    actions.push(action.kind);
    if (action.kind === 'clear' || action.kind === 'give-up') break;
    elapsed += action.kind === 'wait' ? action.seconds : 1;
  }
  return { actions, elapsed };
}

test('ad machine: skip appears after delay, then playing verifies', () => {
  const adNoSkip = '- text: Your video will begin in 5';
  const adSkip = liveAdSnapshot;
  const playing = [
    '- Page URL: https://www.youtube.com/watch?v=official123',
    '- Page Title: Shararat | Dhurandhar - YouTube',
    '- button "Pause (k)" [ref=e10]'
  ].join('\n');
  const { actions } = runAdMachine([adNoSkip, adNoSkip, adSkip, playing]);
  assert.deepEqual(actions, ['wait', 'wait', 'click-skip', 'clear']);
  assert.equal(
    verify.verifyMediaPlayback(request, verify.parsePageState(playing)).verified,
    true);
});

test('ad machine: unskippable ad waited out, double ad handled', () => {
  const ad = '- text: Ad will end in 12';
  const ad2 = '- text: Ad 2 of 2\n- button "Skip Ad" [ref=e50]';
  const clear = '- button "Play (k)" [ref=e10]';
  const { actions } = runAdMachine([ad, ad, ad, ad2, clear]);
  assert.deepEqual(actions, ['wait', 'wait', 'wait', 'click-skip', 'clear']);
});

test('ad machine: cap gives up honestly, never claims playing', () => {
  const ad = '- text: Ad will end in 60';
  const snapshots = Array.from({ length: 60 }, () => ad);
  const { actions, elapsed } = runAdMachine(snapshots);
  assert.equal(actions[actions.length - 1], 'give-up');
  assert.ok(elapsed >= verify.AD_WAIT_CAP_SECONDS);
  const stuck = verify.verifyMediaPlayback(request, verify.parsePageState([
    '- Page URL: https://www.youtube.com/watch?v=official123',
    '- Page Title: Shararat | Dhurandhar - YouTube',
    ad
  ].join('\n')));
  assert.equal(stuck.reason, 'ad-playing');
  assert.match(verify.describeMediaOutcome(request, stuck, 'stuck-on-ad'),
    /stuck on an ad I couldn't skip or wait out/);
});

test('official original beats Eclipsa and 8K variants', () => {
  const snapshot = [
    '- generic [ref=e100]:',
    '  - link "Shararat - Eclipsa Audio | Dhurandhar | Ranveer, Shashwat, Jasmine, Madhubanti, Ayesha, Krystle 3 minutes, 50 seconds" [ref=e101] [cursor=pointer]:',
    '    - /url: /watch?v=eclipsa1234',
    '  - generic [ref=e102]: 210M views',
    '  - link "Saregama Music" [ref=e103]:',
    '    - /url: /@saregamamusic',
    '  - img "Verified"',
    '- generic [ref=e200]:',
    '  - link "Shararat - 8K Video | Dhurandhar | Ranveer Singh, Shashwat S, Jasmine, Madhubanti, Ayesha, Krystle 3 minutes, 50 seconds" [ref=e201] [cursor=pointer]:',
    '    - /url: /watch?v=reupload8k1',
    '  - generic [ref=e202]: 192M views',
    '  - link "Saregama Music" [ref=e203]:',
    '    - /url: /@saregamamusic',
    '  - img "Verified"',
    '- generic [ref=e300]:',
    '  - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev, Jasmine, Madhubanti, Ayesha, Krystle 3 minutes, 49 seconds" [ref=e301] [cursor=pointer]:',
    '    - /url: /watch?v=official123',
    '  - generic [ref=e302]: 1bn views',
    '  - link "Saregama Music" [ref=e303]:',
    '    - /url: /@saregamamusic',
    '  - img "Verified"'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.equal(candidates[0].videoId, 'official123');
  assert.ok(!candidates.some((c) => c.videoId === 'eclipsa1234'));
  // Asking for the variant by name removes its penalty.
  const asked = verify.extractVideoCandidates(snapshot, 'shararat eclipsa');
  assert.equal(asked[0].videoId, 'eclipsa1234');
});

// --- v28 live failure: CDP signed-out Chrome, query "shararat"
// alone, results visibly on screen (billion-view Shararat
// thumbnail) yet extraction returned zero candidates. Signed-out
// layouts split title text away from link names, bury /url deep
// in the block, and lazy-load results. ---
test('signed-out layout: split title, duration-only link name, deep /url', () => {
  const snapshot = [
    '- Page URL: https://www.youtube.com/results?search_query=shararat',
    '- Page Title: shararat - YouTube',
    '- generic [ref=e100]:',
    '  - link "Get Free App to Play Daily Music" [ref=e101] [cursor=pointer]:',
    '    - /url: https://apps-downloader.example.com/landing',
    '  - generic [ref=e102]: Sponsored',
    '- generic [ref=e200]:',
    '  - link "3:49" [ref=e201] [cursor=pointer]:',
    '    - img "1 BILLION+ VIEWS SHARARAT DHURANDHAR"',
    '    - generic [ref=e202]: 1 BILLION+ VIEWS',
    '    - generic [ref=e203]: 3:49',
    '    - generic [ref=e204]:',
    '      - generic [ref=e205]:',
    '        - generic [ref=e206]:',
    '          - generic [ref=e207]:',
    '            - generic [ref=e208]:',
    '              - generic [ref=e209]:',
    '                - generic [ref=e210]:',
    '                  - generic [ref=e211]:',
    '                    - generic [ref=e212]:',
    '                      - generic [ref=e213]:',
    '                        - /url: /watch?v=official123',
    '  - heading "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev" [level=3] [ref=e220]',
    '  - generic [ref=e221]: 1bn views',
    '  - text: Saregama Music',
    '  - img "Verified"',
    '- generic [ref=e300]:',
    '  - link [ref=e301] [cursor=pointer]:',
    '    - /url: /watch?v=lyrics4567',
    '  - heading "Shararat (Lyrics) - Dhurandhar" [level=3] [ref=e302]',
    '  - generic [ref=e303]: 120M views'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.ok(candidates.length >= 1, 'never zero when the video is on screen');
  assert.equal(candidates[0].videoId, 'official123');
  assert.match(candidates[0].title, /Shararat/);
  const diag = verify.candidateDiagnostics(snapshot, 'shararat');
  assert.ok(diag.watchLinks >= 2);
  assert.ok(diag.candidates >= 1);
  assert.equal(diag.fallbackUsed, false);
});

test('single-token query on the live page fixture picks the original', () => {
  const candidates = verify.extractVideoCandidates(liveSearchSnapshot(), 'shararat');
  assert.equal(candidates[0].videoId, 'official123');
  assert.ok(!candidates.some((c) => c.videoId === 'promoted999'));
});

test('raw-URL fallback: watch links with no token context still yield candidates', () => {
  // Snapshot shape where no title text survives at all (skeleton /
  // stripped aria): first genuine watch links in page order win,
  // sponsored entries excluded, never zero.
  const snapshot = [
    '- Page URL: https://www.youtube.com/results?search_query=shararat',
    '- generic [ref=e1]: Sponsored',
    '- /url: /watch?v=promoted999',
    '- generic [ref=e2]:',
    '- /url: /watch?v=official123',
    '- /url: /shorts/short78901',
    '- /url: /watch?v=second12345'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.ok(candidates.length >= 1);
  assert.equal(candidates[0].videoId, 'official123');
  assert.ok(!candidates.some((c) => c.videoId === 'promoted999'));
  const diag = verify.candidateDiagnostics(snapshot, 'shararat');
  assert.equal(diag.watchLinks, 4);
  assert.ok(diag.top.length >= 1);
});

test('diagnostics explain a genuine zero (no watch links at all)', () => {
  const diag = verify.candidateDiagnostics(
    '- Page URL: https://www.youtube.com/results?search_query=shararat\n- generic [ref=e1]: Loading',
    'shararat');
  assert.equal(diag.watchLinks, 0);
  assert.equal(diag.candidates, 0);
  assert.ok(diag.snapshotChars > 0);
});

// --- v30 live failure: compilation pick + paused in CDP mode.
// Query "shararat" opened "Best Of Alka Yagnik | All Time
// Chartbusters | Shararat | ..." instead of the billion-view
// official original, then stayed paused. ---
test('compilation loses to billion-view original for single-token query', () => {
  const snapshot = [
    '- generic [ref=e100]:',
    '  - link "Best Of Alka Yagnik | All Time Chartbusters | Shararat | Payaliya | Aaja Piya | Track | Nache" [ref=e101] [cursor=pointer]:',
    '    - /url: /watch?v=compil12345',
    '  - generic [ref=e102]: 45M views',
    '- generic [ref=e200]:',
    '  - link "Shararat - Eclipsa Audio | Dhurandhar" [ref=e201] [cursor=pointer]:',
    '    - /url: /watch?v=eclipsa1234',
    '  - generic [ref=e202]: 210M views',
    '  - img "Verified"',
    '- generic [ref=e300]:',
    '  - link "Shararat - 8K Video | Dhurandhar" [ref=e301] [cursor=pointer]:',
    '    - /url: /watch?v=reupload8k1',
    '  - generic [ref=e302]: 192M views',
    '  - img "Verified"',
    '- generic [ref=e400]:',
    '  - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar, Shashwat Sachdev" [ref=e401] [cursor=pointer]:',
    '    - /url: /watch?v=official123',
    '  - generic [ref=e402]: 1bn views',
    '  - link "Saregama Music" [ref=e403]:',
    '    - /url: /@saregamamusic',
    '  - img "Verified"'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.equal(candidates[0].videoId, 'official123');
  // Hard rule (v32 live): clean candidate exists, so compilation
  // and variants are excluded outright, not just penalised.
  assert.deepEqual(candidates.map((c) => c.videoId), ['official123']);
  const diag = verify.candidateDiagnostics(snapshot, 'shararat');
  assert.equal(diag.top.length, 4);
  assert.equal(diag.excluded, 3);
  assert.equal(diag.top.find((c) => c.title.includes('Best Of')).excluded, true);
  assert.equal(diag.top[0].chosen, true);
  assert.match(diag.top[0].reasons.join(','), /title-starts-with-query/);
  assert.match(diag.top[0].reasons.join(','), /views 1000000000/);
  // Asking for a compilation by name removes the penalty/exclusion.
  const asked = verify.extractVideoCandidates(snapshot, 'best of all time chartbusters shararat');
  assert.ok(asked.find((c) => c.videoId === 'compil12345'));
});

test('view counts parse signed-out/CDP formats', () => {
  assert.equal(verify.parseViews('1bn views'), 1e9);
  assert.equal(verify.parseViews('1B views'), 1e9);
  assert.equal(verify.parseViews('1 billion views'), 1e9);
  assert.equal(verify.parseViews('192M views'), 192e6);
  assert.equal(verify.parseViews('1,234,567 views'), 1234567);
  assert.equal(verify.parseViews('no views here'), 0);
});

test('tabs list parsing finds the video tab to bring to front', () => {
  const tabs = verify.parseTabsList([
    '- 0: (current) [DSAI Ultra](http://127.0.0.1:8765/)',
    '- 1: [Shararat | Dhurandhar - YouTube](https://www.youtube.com/watch?v=official123)'
  ].join('\n'));
  assert.equal(tabs.length, 2);
  assert.equal(tabs[0].current, true);
  assert.equal(verify.findVideoTabIndex(tabs, 'official123'), 1);
  assert.equal(verify.findVideoTabIndex(tabs, 'missing1234'), null);
});

test('play plan focuses player surface before keyboard strategies', () => {
  const paused = [
    '- button "Play (k)" [ref=e1]',
    '- generic "Video player" [ref=e2]',
    '- button "Play" [ref=e3]'
  ].join('\n');
  const kinds = verify.planPlayAttempts(paused).map((a) => a.kind);
  assert.equal(kinds[0], 'click-play');
  assert.ok(kinds.indexOf('click-player') > kinds.indexOf('click-play'));
  assert.ok(kinds.indexOf('click-player') < kinds.indexOf('key'));
});

// --- v32 live: hyphenated compilation won again, paused again,
// update page never reloaded itself. ---
test('hyphenated All-Time compilation is excluded when clean exists', () => {
  const snapshot = [
    '- generic [ref=e100]:',
    '  - link "All-Time Chartbusters | Shararat | Gehra Hua | Lutt Le Gaya | Dhurandhar - Title Track | Nache Nache" [ref=e101] [cursor=pointer]:',
    '    - /url: /watch?v=-UiSz_0sADk',
    '  - generic [ref=e102]: 900M views',
    '  - img "Verified"',
    '- generic [ref=e200]:',
    '  - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar" [ref=e201] [cursor=pointer]:',
    '    - /url: /watch?v=official123',
    '  - generic [ref=e202]: 1bn views',
    '  - img "Verified"'
  ].join('\n');
  assert.equal(verify.normalizeMarkerText('All-Time Chartbusters'),
    'all time chartbusters');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.deepEqual(candidates.map((c) => c.videoId), ['official123']);
  const detail = verify.formatPickDiagnostics(
    verify.candidateDiagnostics(snapshot, 'shararat'));
  assert.match(detail, /Pick detail:/);
  assert.match(detail, /chosen/);
  assert.match(detail, /excluded: compilation\/variant/);
  assert.match(detail, /score \d+/);
});

test('compilation still available when nothing clean exists', () => {
  const snapshot = [
    '- link "All-Time Chartbusters | Shararat | Nache Nache" [ref=e1]:',
    '  - /url: /watch?v=compil12345',
    '- generic [ref=e2]: 45M views'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.equal(candidates[0].videoId, 'compil12345');
});

test('progress parsing and advancing verification', () => {
  assert.equal(verify.parseProgressSeconds('- text: 0:12 / 3:49'), 12);
  assert.equal(verify.parseProgressSeconds('- text: 1:02:03 / 2:00:00'), 3723);
  assert.equal(verify.parseProgressSeconds('- slider "Seek"'), null);
  assert.equal(verify.progressAdvancing('0:12 / 3:49', '0:15 / 3:49'), true);
  assert.equal(verify.progressAdvancing('0:12 / 3:49', '0:12 / 3:49'), false);
  assert.equal(verify.progressAdvancing('no clock', '0:15 / 3:49'), false);
});

test('play plan: space after player focus, autoplay then re-click path', () => {
  const paused = [
    '- button "Play (k)" [ref=e1]',
    '- generic "Video player" [ref=e2]',
    '- button "Play" [ref=e3]'
  ].join('\n');
  const plan = verify.planPlayAttempts(paused);
  assert.deepEqual(plan.map((a) => a.kind),
    ['click-play', 'click-play', 'click-player', 'key', 'key',
     'navigate-autoplay', 'key']);
  assert.deepEqual(plan.filter((a) => a.kind === 'key').map((a) => a.key),
    [' ', 'k', 'k']);
});

// --- v33 live: Eclipsa variant picked, watch title only "YouTube",
// no Pick detail on the unconfirmed reply. ---
test('watch title recovered from heading/og/text when Page Title is generic', () => {
  const heading = verify.parsePageState([
    '- Page URL: https://www.youtube.com/watch?v=0PXEYzjZWIQ',
    '- Page Title: YouTube',
    '- heading "Shararat - Eclipsa Audio | Dhurandhar" [level=1] [ref=e1]',
    '- button "Pause (k)" [ref=e10]'
  ].join('\n'));
  assert.match(heading.title, /Shararat - Eclipsa Audio/);
  const result = verify.verifyMediaPlayback(request, heading);
  assert.equal(result.verified, true);
  assert.match(result.title, /Shararat/);

  assert.equal(verify.extractWatchTitle(
    '- meta property="og:title" content="Shararat | Dhurandhar"', 'YouTube'),
    'Shararat | Dhurandhar');
  assert.equal(verify.extractWatchTitle(
    '- text: Shararat | Dhurandhar | Ranveer', '(3) YouTube'),
    'Shararat | Dhurandhar | Ranveer');
  assert.equal(verify.extractWatchTitle(
    '- heading "YouTube" [level=1]', 'YouTube'), null);
  assert.equal(verify.isGenericTitle('YouTube'), true);
  assert.equal(verify.isGenericTitle('Shararat - YouTube'), false);
});

test('borrowed-title original is clean; Eclipsa variant excluded', () => {
  // Signed-out CDP shape: original is a duration-only thumbnail
  // link with its title in a heading; Eclipsa carries its title
  // in the link name. Before v34 the original never counted as
  // clean, hard exclusion never fired, and Eclipsa won.
  const snapshot = [
    '- generic [ref=e100]:',
    '  - link "3:50" [ref=e101] [cursor=pointer]:',
    '    - /url: /watch?v=eclipsa1234',
    '  - heading "Shararat - Eclipsa Audio | Dhurandhar" [ref=e102]',
    '  - generic [ref=e103]: 210M views',
    '- generic [ref=e200]:',
    '  - link "3:49" [ref=e201] [cursor=pointer]:',
    '    - /url: /watch?v=official123',
    '  - heading "Shararat | Dhurandhar | Ranveer, Aditya Dhar" [ref=e202]',
    '  - generic [ref=e203]: 1bn views',
    '  - img "Verified"'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat');
  assert.deepEqual(candidates.map((c) => c.videoId), ['official123']);
  assert.equal(candidates[0].clean, true);
  const diag = verify.candidateDiagnostics(snapshot, 'shararat');
  const eclipsa = diag.top.find((c) => c.title.includes('Eclipsa'));
  assert.equal(eclipsa.variant, true);
  assert.equal(eclipsa.excluded, true);
  assert.match(verify.formatPickDiagnostics(diag), /Pick detail:/);
});

test('pick detail present even when no candidates extracted', () => {
  const detail = verify.formatPickDiagnostics(
    verify.candidateDiagnostics('- generic: Loading', 'shararat'));
  assert.match(detail, /^Pick detail: no matching candidates/);
});

test('ad polling is 1s so Skip is clicked the moment it enables', () => {
  assert.equal(verify.AD_POLL_SECONDS, 1);
  const waiting = verify.planAdAction(
    verify.detectAdState('- text: Your video will begin in 5'), 0);
  assert.deepEqual(waiting, { kind: 'wait', seconds: 1 });
  // The very next poll after Skip appears must plan the click.
  const enabled = verify.planAdAction(
    verify.detectAdState(liveAdSnapshot), 5);
  assert.equal(enabled.kind, 'click-skip');
});

// --- Live 2026-12-22: TV episode beat the song; intent-first fix.
test('episode candidate excluded for song intent; original wins', () => {
  const snapshot = [
    '- generic [ref=e100]:',
    '  - link "Shararat - Thoda Jaadu, Thodi Nazaakat | Season 1 | Episode 1" [ref=e101]:',
    '    - /url: /watch?v=episode1234',
    '  - generic [ref=e102]: StarPlus',
    '  - generic [ref=e103]: 45M views',
    '- generic [ref=e200]:',
    '  - link "Shararat | Dhurandhar | Ranveer, Aditya Dhar" [ref=e201]:',
    '    - /url: /watch?v=official123',
    '  - generic [ref=e202]: 1bn views',
    '  - img "Verified"',
    '- generic [ref=e300]:',
    '  - link "Shararat - Eclipsa Audio | Dhurandhar" [ref=e301]:',
    '    - /url: /watch?v=eclipsa1234',
    '  - generic [ref=e302]: 210M views',
    '- generic [ref=e400]:',
    '  - link "All-Time Chartbusters | Shararat | Nache Nache" [ref=e401]:',
    '    - /url: /watch?v=compil12345',
    '  - generic [ref=e402]: 900M views'
  ].join('\n');
  const intent = verify.classifyMediaIntent('shararat');
  assert.equal(intent.kind, 'song');
  const candidates = verify.extractVideoCandidates(snapshot, 'shararat', intent);
  assert.deepEqual(candidates.map((c) => c.videoId), ['official123']);
  const diag = verify.candidateDiagnostics(snapshot, 'shararat', intent);
  const ep = diag.top.find((c) => c.title.includes('Episode'));
  assert.equal(ep.episode, true);
  assert.equal(ep.excluded, true);
  const detail = verify.formatPickDiagnostics(diag, intent);
  assert.match(detail, /Pick detail: intent=song/);
  assert.match(detail, /chosen/);
});

test('episode intent preserved when user asks for the episode', () => {
  const req = verify.detectMediaPlayRequest('play shararat episode 1');
  assert.equal(req.intent.kind, 'episode');
  assert.equal(verify.mediaSearchQuery(req.query, req.intent), req.query);
  const snapshot = [
    '- link "Shararat - Thoda Jaadu | Season 1 | Episode 1" [ref=e1]:',
    '  - /url: /watch?v=episode1234',
    '- generic [ref=e2]: 45M views'
  ].join('\n');
  const candidates = verify.extractVideoCandidates(
    snapshot, req.query, req.intent);
  assert.equal(candidates[0].videoId, 'episode1234');
  assert.equal(candidates[0].episode, false);
});

test('intent maths: search enrichment, contradiction, correction', () => {
  assert.equal(verify.mediaSearchQuery('shararat'), 'shararat song');
  assert.equal(verify.mediaSearchQuery('shararat official video'),
    'shararat official video');
  assert.equal(verify.classifyMediaIntent('shararat', { kind: 'episode' }).kind,
    'episode');
  assert.match(verify.classifyMediaIntent('shararat', { kind: 'song' })
    .reasons.join(' '), /remembered correction/);
  assert.equal(verify.titleContradictsIntent(
    'Shararat | Season 1 | Episode 1', { kind: 'song' }), true);
  assert.equal(verify.titleContradictsIntent(
    'Shararat | Dhurandhar', { kind: 'song' }), false);
  assert.deepEqual(verify.parseMediaCorrection('not that one, the song'),
    { kind: 'song' });
  assert.deepEqual(verify.parseMediaCorrection('wrong one, I meant the episode'),
    { kind: 'episode' });
  assert.equal(verify.parseMediaCorrection('play shararat'), null);
  const req = verify.detectMediaPlayRequest('play shararat yotube');
  assert.equal(req.query, 'shararat');
  assert.equal(req.intent.kind, 'song');
});
