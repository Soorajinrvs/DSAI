'use strict';

/*
 * DSAI Ultra — verified browser completion (no false "done").
 *
 * Live failure this fixes: asked to "take me to youtube and play
 * shararat", the small model navigated to YouTube, never opened or
 * played the song, and still replied "I have navigated to YouTube
 * and played Shararat."
 *
 * The harness, not model judgement, owns completion claims:
 * - detectMediaPlayRequest recognises play-music/video requests and
 *   extracts the title, deterministically.
 * - parsePageState extracts the observed page state (URL, title,
 *   snapshot text) from a browser tool result.
 * - verifyMediaPlayback only calls playback verified when the
 *   observed state shows a watch page for the requested title AND
 *   a playing indicator (YouTube shows a Pause button while a video
 *   is playing, Play while paused).
 * - findVideoLink / findPlayPauseButton locate click targets in a
 *   Playwright snapshot so the harness can run the whole chain
 *   itself: search, open the matching video, start playback, verify.
 * - claimsBrowserCompletion spots model replies that claim a browser
 *   action finished, so the harness can check observed state before
 *   delivering them.
 *
 * Pure functions only — no I/O — so tests can stub page states.
 */

const STOPWORDS = new Set([
  'the', 'a', 'an', 'on', 'in', 'to', 'me', 'please', 'song', 'video',
  'music', 'track', 'official', 'youtube', 'yotube', 'youtub', 'yt',
  'play', 'playing', 'open', 'take', 'go', 'and', 'for', 'of', 'by',
  'watch', 'listen'
]);

function significantTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

/**
 * Clean a media query the way a person hears it: platform words
 * and typos of them ("youtube", "yotube", "yt", "you tube") are
 * where to play, not part of the title; trailing media nouns
 * ("song", "music video") likewise. Live failure (v26): "play
 * shararat yotube" kept the typo in the query, so title-match
 * verification failed against the correct song's page and the
 * chain bailed before ever handling the pre-roll ad.
 */
function cleanMediaQuery(query) {
  let cleaned = String(query || '').toLowerCase()
    .replace(/\byou\s*tube\b/g, ' ')
    .replace(/\b(youtube|yotube|youtub|yt)\b/g, ' ')
    .replace(/\bplease\b/g, ' ')
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Strip trailing filler repeatedly: "shararat music video",
  // "shararat song on" -> "shararat".
  let previous;
  do {
    previous = cleaned;
    cleaned = cleaned
      .replace(/\s+(song|video|music|track|audio|on|in)$/, '')
      .trim();
  } while (cleaned !== previous);
  return cleaned;
}

/**
 * Recognise a "play X" media request. Returns { site, query } or
 * null. Deliberately conservative: a play verb plus something to
 * play. "take me to youtube and play shararat" -> query "shararat".
 */
function detectMediaPlayRequest(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  // "play <title>", optionally "... on youtube", or
  // "take me to youtube and play <title>".
  const match = lower.match(/\bplay\s+(?:the\s+)?(?:song\s+|video\s+|music\s+)?(.+)$/);
  if (!match) return null;
  const query = cleanMediaQuery(
    match[1].replace(/\bon\s+(youtube|yotube|youtub|yt)\b.*$/, ''));
  if (!query || significantTokens(query).length === 0) return null;
  // Questions about playing ("how do I play...") are not requests.
  if (/^(how|why|what|when|where|can|could|should)\b/.test(lower)) return null;
  return { site: 'youtube', query };
}

/** Clean single-video watch URL: strip radio/playlist params. */
function cleanWatchUrl(url) {
  const m = String(url || '').match(/[?&]v=([\w-]{6,})/) ||
    String(url || '').match(/youtu\.be\/([\w-]{6,})/);
  return m ? `https://www.youtube.com/watch?v=${m[1]}` : url;
}

function youtubeSearchUrl(query) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

/**
 * Extract observed page state from a Playwright MCP tool result.
 * Results carry "Page URL:" / "Page Title:" lines plus an
 * accessibility snapshot. Anything missing stays null — unknown is
 * never upgraded to assumed.
 */
function parsePageState(toolResultText) {
  const text = String(toolResultText || '');
  const urlMatch = text.match(/Page URL:\s*(\S+)/i) || text.match(/- Page URL:\s*(\S+)/i);
  const titleMatch = text.match(/Page Title:\s*(.+)/i);
  return {
    url: urlMatch ? urlMatch[1].trim() : null,
    title: titleMatch ? titleMatch[1].trim() : null,
    snapshot: text
  };
}

function isWatchUrl(url) {
  if (!url) return false;
  return /youtube\.com\/watch\?/i.test(url) ||
    /music\.youtube\.com\/watch\?/i.test(url) ||
    /youtu\.be\//i.test(url) ||
    /youtube\.com\/shorts\//i.test(url);
}

/** Does the observed title/snapshot mention the requested title? */
function titleMatchesQuery(query, state) {
  const tokens = significantTokens(query);
  if (!tokens.length || !state) return false;
  const haystack = `${state.title || ''}\n${state.snapshot || ''}`.toLowerCase();
  // Every significant token must appear (a one-word title like
  // "shararat" must appear verbatim; multi-word titles must match
  // all their words somewhere in the observed page).
  return tokens.every((token) => haystack.includes(token));
}

/**
 * Playing evidence from the snapshot: YouTube's player button reads
 * "Pause" while playing and "Play" while paused. Returns
 * 'playing' | 'paused' | 'unknown'.
 */
function playbackState(state) {
  const snapshot = String(state?.snapshot || '');
  if (/button\s+"Pause\b/i.test(snapshot) || /\bnow playing\b/i.test(snapshot)) {
    return 'playing';
  }
  if (/button\s+"Play\b/i.test(snapshot)) return 'paused';
  return 'unknown';
}

/**
 * Verify a media-play request against observed page state.
 * Verified ONLY when: watch-page URL, requested title observed,
 * and playing evidence present. Everything else is an honest
 * not-verified with the reason, for the reply to state plainly.
 */
function verifyMediaPlayback(request, state) {
  const query = request?.query || '';
  if (!state || (!state.url && !state.title && !state.snapshot)) {
    return { verified: false, reason: 'no-page-state', url: null, title: null, playback: 'unknown' };
  }
  const playback = playbackState(state);
  const base = { url: state.url || null, title: state.title || null, playback };
  if (!isWatchUrl(state.url)) {
    return { ...base, verified: false, reason: 'not-a-watch-page' };
  }
  // An ad on screen is never "playing", whatever the player
  // button says — the ad has its own Pause button.
  if (detectAdState(state.snapshot).adPlaying) {
    return { ...base, verified: false, reason: 'ad-playing' };
  }
  if (!titleMatchesQuery(query, state)) {
    return { ...base, verified: false, reason: 'title-not-observed' };
  }
  if (playback !== 'playing') {
    return { ...base, verified: false, reason: playback === 'paused' ? 'paused' : 'playback-unconfirmed' };
  }
  return { ...base, verified: true, reason: 'verified' };
}

/**
 * Ranked video candidates from a Playwright snapshot of a YouTube
 * search-results page.
 *
 * Real snapshot shape (the v23 live failure): the snapshot is huge,
 * the first result is often a Sponsored ad, then the genuine video
 * (thumbnail link + title link, same /watch?v= URL), then variants
 * (lyrics, Shorts shelf). Link lines look like:
 *   - link "Shararat | Dhurandhar | ..." [ref=e123] [cursor=pointer]:
 *       - /url: /watch?v=abc123
 *       - img "Shararat | Dhurandhar | ..."
 * Accessible names may carry duration/views/channel suffixes and
 * escaped quotes; /url children may sit several lines below.
 *
 * Ranking — pick what a smart person picks: skip sponsored/ad
 * entries and non-video links entirely; prefer the top genuine
 * result whose title matches every query token; official/verified
 * channel and view count break ties; Shorts and lyrics/karaoke/
 * cover/reaction variants are penalised unless the query asks for
 * them. Returns [{ element, ref, title, url, videoId, score }]
 * best first, deduped by video id.
 */
const VARIANT_PENALTIES = [
  ['lyrics', /\blyrics?\b/i], ['karaoke', /\bkaraoke\b/i],
  ['cover', /\bcover\b/i], ['reaction', /\breaction\b/i],
  ['remix', /\bremix\b/i], ['slowed', /\bslowed\b/i],
  ['nightcore', /\bnightcore\b/i], ['8d', /\b8d\b/i],
  ['16d', /\b16d\b/i],
  // Audio-format variants (v26 live: "Shararat - Eclipsa Audio"
  // beat the billion-view original). A format badge is not the
  // song the user asked for unless they named it.
  ['eclipsa', /\beclipsa\b/i], ['dolby', /\bdolby\b/i],
  ['spatial', /\bspatial\s*audio\b/i],
  // Re-upload markers (v24 live round two: an "8K Video" upload —
  // official channel, different upload, 192M views — inside a radio
  // Mix beat the 1bn-view original the user pointed at).
  ['8k', /\b8k\b/i], ['4k video', /\b4k\s*video\b/i],
  ['hd video', /\bhd\s*video\b/i], ['reverb', /\breverb\b/i],
  ['bass boosted', /\bbass\s*boosted\b/i],
  ['sped up', /\bsped\s*up\b/i], ['lofi', /\blo-?fi\b/i],
  ['status', /\bwhatsapp\s*status\b/i],
  ['ringtone', /\bringtone\b/i], ['full screen', /\bfull\s*screen\b/i]
];

function parseViews(text) {
  const m = String(text || '').match(/([\d,.]+)\s*([kmb])?\s*(?:views|watching)/i);
  if (!m) return 0;
  const n = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n)) return 0;
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1;
  return n * mult;
}

function extractVideoCandidates(snapshot, query) {
  const text = String(snapshot || '');
  const lines = text.split('\n');
  const tokens = significantTokens(query);
  const queryLower = String(query || '').toLowerCase();
  const byId = new Map();

  const consider = (candidate) => {
    if (!candidate.videoId) return;
    const existing = byId.get(candidate.videoId);
    if (!existing || candidate.score > existing.score) byId.set(candidate.videoId, candidate);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // link "name" [ref=e123] — other attributes may precede/follow ref;
    // name may contain escaped quotes.
    const linkMatch = line.match(/link\s+"((?:[^"\\]|\\.)*)"\s*(?:\[[^\]]*\]\s*)*\[ref=([^\]]+)\]/i)
      || line.match(/link\s+"((?:[^"\\]|\\.)*)"/i);
    if (!linkMatch) continue;
    const title = linkMatch[1].replace(/\\"/g, '"').trim();
    const ref = linkMatch[2] || null;
    // The /url: child follows within a few lines (img children etc.
    // may intervene); stop at the next link.
    let url = null;
    for (let j = i + 1; j < Math.min(i + 9, lines.length); j++) {
      const urlMatch = lines[j].match(/\/url:\s*(\S+)/);
      if (urlMatch) { url = urlMatch[1]; break; }
      if (/^\s*-\s*link\s+"/i.test(lines[j])) break;
    }
    if (!url) continue;
    const idMatch = url.match(/[?&]v=([\w-]{6,})/) || url.match(/youtu\.be\/([\w-]{6,})/)
      || url.match(/\/shorts\/([\w-]{6,})/);
    if (!idMatch) continue; // channel/playlist/ad/external link
    const isShort = /\/shorts\//i.test(url);
    // Context window for sponsored/verified/views signals.
    const context = lines.slice(Math.max(0, i - 6), Math.min(lines.length, i + 20)).join('\n');
    if (/\bsponsored\b/i.test(title)) continue;
    // A promoted video ad carries "Sponsored" in its own block below
    // its title link. Only look below: the genuine result under an ad
    // has the ad's Sponsored label above it and must not be skipped.
    const ownBlock = lines.slice(i, Math.min(lines.length, i + 9)).join('\n');
    if (/\bsponsored\b/i.test(ownBlock)) continue;

    const lowerTitle = title.toLowerCase();
    const matched = tokens.filter((t) => lowerTitle.includes(t)).length;
    if (tokens.length && matched === 0) continue;
    let score = matched * 100;
    if (tokens.length && matched === tokens.length) score += 50;
    score -= i * 0.01; // earlier on the page wins ties
    if (isShort && !/\bshorts?\b/.test(queryLower)) score -= 80;
    for (const [name, pattern] of VARIANT_PENALTIES) {
      if (pattern.test(lowerTitle) && !queryLower.includes(name)) score -= 70;
    }
    // Official/verified + views must outweigh a variant upload that
    // merely sits higher on the page (v24 live round two). The
    // billion-view original is the pick a smart person makes.
    if (/\bofficial\b/i.test(lowerTitle)) score += 40;
    if (/verified/i.test(context)) score += 50;
    const views = parseViews(context);
    if (views > 0) score += Math.max(0, Math.min(72, (Math.log10(views) - 3) * 12));
    consider({
      element: title, ref, title,
      url: cleanWatchUrl(url.startsWith('http') ? url
        : `https://www.youtube.com${url.startsWith('/') ? '' : '/'}${url}`),
      videoId: idMatch[1], score, matched
    });
  }

  // Bare watch URLs anywhere in the snapshot (href text, markdown
  // links) as ref-less candidates — direct navigation still works.
  for (const m of text.matchAll(/(?:youtube\.com)?\/watch\?v=([\w-]{6,})/gi)) {
    const videoId = m[1];
    if (byId.has(videoId)) continue;
    const around = text.slice(Math.max(0, m.index - 300), m.index + 100).toLowerCase();
    if (/\bsponsored\b/.test(around)) continue;
    const matched = tokens.filter((t) => around.includes(t)).length;
    if (tokens.length && matched === 0) continue;
    consider({
      element: query, ref: null, title: query,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      videoId, score: matched * 100 - 5, matched
    });
  }

  return [...byId.values()].sort((a, b) => b.score - a.score);
}

/** Best video link for the query, or null. See extractVideoCandidates. */
function findVideoLink(snapshot, query) {
  return extractVideoCandidates(snapshot, query)[0] || null;
}

/** Find the player's Play/Pause button ref in a snapshot. */
function findPlayPauseButton(snapshot) {
  const text = String(snapshot || '');
  const pause = text.match(/button\s+"(Pause[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i);
  if (pause) return { element: pause[1], ref: pause[2], state: 'playing' };
  const play = text.match(/button\s+"(Play[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i);
  if (play) return { element: play[1], ref: play[2], state: 'paused' };
  return null;
}

/**
 * All plausible player Play buttons, best first: the player's own
 * "Play (k)" control, then exact "Play" (big centre button), then
 * "Play video". Playlist controls (Play all/next/shuffle) excluded —
 * clicking those was a plausible v24 failure.
 */
function findPlayTargets(snapshot) {
  const text = String(snapshot || '');
  const targets = [];
  for (const m of text.matchAll(/button\s+"((?:[^"\\]|\\.)*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/gi)) {
    const name = m[1].replace(/\\"/g, '"').trim();
    if (!/^play\b/i.test(name)) continue;
    if (/^play\s+(all|next|shuffle|previous)\b/i.test(name)) continue;
    let rank = 3;
    if (/^play\s*\(k\)$/i.test(name)) rank = 0;
    else if (/^play$/i.test(name)) rank = 1;
    else if (/^play\s+video\b/i.test(name)) rank = 2;
    targets.push({ element: name, ref: m[2], rank });
  }
  return targets.sort((a, b) => a.rank - b.rank)
    .map(({ element, ref }) => ({ element, ref }));
}

/**
 * Pre-roll ad state on a watch page. Think like a better agent:
 * an ad on screen is a stage to get through — poll, click Skip
 * the moment it appears, wait out unskippable ads — never a
 * reason to conclude "paused/unconfirmed" and stop. Live failure
 * (v26): ad with a visible plain "Skip" button (not "Skip Ad"),
 * "Sponsored" label and "Learn more"; the old detector looked
 * only for "Skip Ad"/countdown phrases, saw no ad, and the chain
 * gave up in front of it.
 *
 * Signals are deliberately strong ones, so a sidebar sponsored
 * card on a playing video never reads as a pre-roll: a Skip
 * button needs corroborating ad text, "Skip Ad(s)" stands alone,
 * countdown/"Ad 1 of 2"/advertiser phrases stand alone.
 * Returns { adPlaying, skip: {element, ref}|null,
 *           skipInSeconds: number|null }.
 */
function detectAdState(snapshot) {
  const text = String(snapshot || '');
  const skipMatch = text.match(
    /button\s+"(Skip(?:\s+Ads?)?[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i);
  const namedSkipAd = skipMatch && /^skip\s+ads?\b/i.test(skipMatch[1]);
  const countdown = text.match(
    /(?:your video will begin in|video will play after (?:the )?ad in|ad will end in|skip(?:ping)? in)\s*(\d+)/i);
  const adPhrases = Boolean(countdown) ||
    /your video will begin in/i.test(text) ||
    /video will play after (?:the )?ad/i.test(text) ||
    /\bad \d+ of \d+\b/i.test(text) ||
    /visit advertiser/i.test(text);
  const sponsoredPlayer = /\bsponsored\b/i.test(text) &&
    (/button\s+"Learn more/i.test(text) || /link\s+"Learn more/i.test(text));
  const adPlaying = Boolean(namedSkipAd || adPhrases ||
    (skipMatch && sponsoredPlayer));
  return {
    adPlaying,
    skip: adPlaying && skipMatch
      ? { element: skipMatch[1], ref: skipMatch[2] } : null,
    skipInSeconds: countdown ? Number(countdown[1]) : null
  };
}

/** Pre-roll ad evidence on a watch page. */
function hasAdPlaying(snapshot) {
  return detectAdState(snapshot).adPlaying;
}

const AD_WAIT_CAP_SECONDS = 45;
const AD_POLL_SECONDS = 2;

/**
 * One step of the ad state machine. Pure planner; the harness
 * executes it, re-snapshots, and plans again — so a Skip button
 * that enables ~5s in gets clicked on the poll that first sees
 * it, an unskippable ad is waited out, a second ad restarts the
 * same loop, and the cap produces an honest give-up instead of
 * an endless wait or a false "playing".
 */
function planAdAction(adState, elapsedSeconds, capSeconds = AD_WAIT_CAP_SECONDS) {
  if (!adState || !adState.adPlaying) return { kind: 'clear' };
  if (elapsedSeconds >= capSeconds) return { kind: 'give-up' };
  if (adState.skip) {
    return { kind: 'click-skip', element: adState.skip.element, ref: adState.skip.ref };
  }
  return { kind: 'wait', seconds: AD_POLL_SECONDS };
}

/**
 * Ordered play strategies for the observed snapshot. Pure planner;
 * the harness executes one, re-snapshots, verifies, and only moves
 * to the next while still not playing. Keyboard 'k' is YouTube's
 * play/pause toggle — only planned when paused evidence exists, so
 * it can never pause a video that is already playing.
 */
function planPlayAttempts(snapshot) {
  const text = String(snapshot || '');
  const ad = detectAdState(text);
  if (ad.adPlaying) {
    return ad.skip
      ? [{ kind: 'skip-ad', element: ad.skip.element, ref: ad.skip.ref },
         { kind: 'wait', seconds: 6 }]
      : [{ kind: 'wait', seconds: 6 }];
  }
  const attempts = findPlayTargets(text).slice(0, 2)
    .map((t) => ({ kind: 'click-play', element: t.element, ref: t.ref }));
  const state = playbackState({ snapshot: text });
  if (state === 'paused' || attempts.length) {
    attempts.push({ kind: 'key', key: 'k' });
  }
  attempts.push({ kind: 'navigate-autoplay' });
  attempts.push({ kind: 'key', key: 'k' });
  attempts.push({ kind: 'key', key: ' ' });
  return attempts;
}

/** Plain-language failure for a chain error; raw errors stay in the log. */
function plainMediaFailure(query, stage) {
  const title = query || 'that';
  if (stage === 'search-failed') {
    return `I couldn't open YouTube search for "${title}", so nothing is playing. Check the browser tab and ask me again.`;
  }
  return `I couldn't get "${title}" playing — the browser step didn't complete. Nothing is playing; ask me again, or open YouTube and press play yourself.`;
}

/**
 * Find a blocker-dismiss button: cookie consent or skippable ad.
 * Returns { element, ref, kind } or null. Consent prefers the
 * privacy-preserving choice ("Reject all") when offered.
 */
function findBlockerButton(snapshot) {
  const text = String(snapshot || '');
  const patterns = [
    ['skip-ad', /button\s+"(Skip Ads?[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i],
    ['consent', /button\s+"(Reject all[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i],
    ['consent', /button\s+"(Accept all[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i],
    ['consent', /button\s+"(I agree[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i],
    ['dismiss', /button\s+"(No thanks[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i]
  ];
  for (const [kind, pattern] of patterns) {
    const m = text.match(pattern);
    if (m) return { element: m[1], ref: m[2], kind };
  }
  return null;
}

const COMPLETION_CLAIM_PATTERNS = [
  /\b(i have|i've|i)\s+(navigated|opened|played|started|searched|clicked|submitted|sent|posted|downloaded|closed)\b/i,
  /\b(now playing|is playing|playing now|playback (has )?started)\b/i,
  /\b(done|completed|finished)\b.*\b(youtube|video|song|page|browser)\b/i
];

/** Does this reply claim a browser action already completed? */
function claimsBrowserCompletion(text) {
  const reply = String(text || '');
  return COMPLETION_CLAIM_PATTERNS.some((pattern) => pattern.test(reply));
}

/**
 * Plain-English honest outcome for a media request, composed by
 * the harness from observed state — never from the model's claim.
 */
function describeMediaOutcome(request, verification, stage) {
  const query = request?.query || 'that';
  if (verification.verified) {
    const title = verification.title
      ? verification.title.replace(/\s*-\s*YouTube\s*$/i, '')
      : query;
    return `Playing "${title}" on YouTube now${verification.url ? ` (${cleanWatchUrl(verification.url)})` : ''}. I verified the watch page is open and playback is running.`;
  }
  const observed = verification.url
    ? ` The browser is on ${cleanWatchUrl(verification.url)}${verification.title ? ` ("${verification.title}")` : ''}.`
    : '';
  switch (verification.reason) {
    case 'not-a-watch-page':
      return stage === 'search-no-video'
        ? `I opened YouTube search for "${query}" but couldn't find a matching video to open, so nothing is playing.${observed} Try asking again with the exact title.`
        : `I opened YouTube but couldn't get "${query}" playing — no video page opened.${observed} Try asking again, or click the video yourself and press play.`;
    case 'title-not-observed':
      return `I opened a video page but couldn't confirm it's "${query}", so I won't claim it's playing.${observed} Check the tab, or ask again with the exact title.`;
    case 'ad-playing':
      return `I opened "${query}" on YouTube but it's stuck on an ad I couldn't skip or wait out, so the song isn't playing yet.${observed} Click Skip in the tab, or ask me again.`;
    case 'paused':
      return `I opened "${query}" on YouTube and tried to start playback, but it's still paused — the browser may be blocking autoplay.${observed} Press play in the tab, or ask me again.`;
    case 'playback-unconfirmed':
      return `I opened "${query}" on YouTube but couldn't confirm playback actually started.${observed} Check the tab — if it's paused, press play.`;
    default:
      return `I couldn't confirm "${query}" is playing — the browser didn't report a page I can verify. Try asking again.`;
  }
}

module.exports = {
  detectMediaPlayRequest,
  cleanMediaQuery,
  detectAdState,
  planAdAction,
  hasAdPlaying,
  AD_WAIT_CAP_SECONDS,
  AD_POLL_SECONDS,
  youtubeSearchUrl,
  parsePageState,
  isWatchUrl,
  titleMatchesQuery,
  playbackState,
  verifyMediaPlayback,
  findVideoLink,
  extractVideoCandidates,
  findPlayPauseButton,
  findPlayTargets,
  hasAdPlaying,
  planPlayAttempts,
  plainMediaFailure,
  cleanWatchUrl,
  findBlockerButton,
  claimsBrowserCompletion,
  describeMediaOutcome,
  significantTokens
};
