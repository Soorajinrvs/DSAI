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
  'music', 'track', 'official', 'youtube', 'yt', 'play', 'playing',
  'open', 'take', 'go', 'and', 'for', 'of', 'by'
]);

function significantTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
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
  let query = match[1]
    .replace(/\bon\s+(youtube|yt)\b.*$/, '')
    .replace(/\bplease\b/g, '')
    .replace(/[.!?]+$/, '')
    .trim();
  // Strip a trailing media noun: "play shararat song" -> "shararat".
  query = query.replace(/\s+(song|video|music|track)$/, '').trim();
  if (!query || significantTokens(query).length === 0) return null;
  // Questions about playing ("how do I play...") are not requests.
  if (/^(how|why|what|when|where|can|could|should)\b/.test(lower)) return null;
  const site = /\b(youtube|yt)\b/.test(lower) ? 'youtube' : 'youtube';
  return { site, query };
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
  if (!titleMatchesQuery(query, state)) {
    return { ...base, verified: false, reason: 'title-not-observed' };
  }
  if (playback !== 'playing') {
    return { ...base, verified: false, reason: playback === 'paused' ? 'paused' : 'playback-unconfirmed' };
  }
  return { ...base, verified: true, reason: 'verified' };
}

/**
 * Find the best video link for the query in a Playwright snapshot.
 * Snapshot lines look like:
 *   - link "Shararat - Official Video" [ref=e123]:
 *       - /url: /watch?v=abc123
 * Returns { element, ref, title, url } or null. Prefers links whose
 * text contains every significant query token; falls back to the
 * first watch link only when no token match exists.
 */
function findVideoLink(snapshot, query) {
  const text = String(snapshot || '');
  const lines = text.split('\n');
  const tokens = significantTokens(query);
  const candidates = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const linkMatch = line.match(/link\s+"([^"]+)"\s*\[ref=([^\]]+)\]/i);
    if (!linkMatch) continue;
    // The /url: child line, when present, follows within a few lines.
    let url = null;
    for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
      const urlMatch = lines[j].match(/\/url:\s*(\S+)/);
      if (urlMatch) { url = urlMatch[1]; break; }
      if (/link\s+"/i.test(lines[j])) break;
    }
    if (url && !/\/watch\?|youtu\.be\/|\/shorts\//i.test(url)) continue;
    const title = linkMatch[1];
    const lowerTitle = title.toLowerCase();
    const matched = tokens.filter((token) => lowerTitle.includes(token)).length;
    candidates.push({ element: title, ref: linkMatch[2], title, url, matched });
  }
  if (!candidates.length) return null;
  const full = candidates.find((c) => tokens.length > 0 && c.matched === tokens.length);
  if (full) return full;
  const partial = candidates
    .filter((c) => c.matched > 0)
    .sort((a, b) => b.matched - a.matched)[0];
  return partial || null;
}

/** Find the player's Play/Pause button ref in a snapshot. */
function findPlayPauseButton(snapshot) {
  const text = String(snapshot || '');
  const pause = text.match(/button\s+"(Pause[^"]*)"\s*\[ref=([^\]]+)\]/i);
  if (pause) return { element: pause[1], ref: pause[2], state: 'playing' };
  const play = text.match(/button\s+"(Play[^"]*)"\s*\[ref=([^\]]+)\]/i);
  if (play) return { element: play[1], ref: play[2], state: 'paused' };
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
function describeMediaOutcome(request, verification) {
  const query = request?.query || 'that';
  if (verification.verified) {
    const title = verification.title
      ? verification.title.replace(/\s*-\s*YouTube\s*$/i, '')
      : query;
    return `Playing "${title}" on YouTube now${verification.url ? ` (${verification.url})` : ''}. I verified the watch page is open and playback is running.`;
  }
  const observed = verification.url
    ? ` The browser is on ${verification.url}${verification.title ? ` ("${verification.title}")` : ''}.`
    : '';
  switch (verification.reason) {
    case 'not-a-watch-page':
      return `I opened YouTube but couldn't get "${query}" playing — no video page opened.${observed} Try asking again, or click the video yourself and press play.`;
    case 'title-not-observed':
      return `I opened a video page but couldn't confirm it's "${query}", so I won't claim it's playing.${observed} Check the tab, or ask again with the exact title.`;
    case 'paused':
      return `I opened "${query}" on YouTube but playback is paused, not playing.${observed} Press play in the tab, or ask me again.`;
    case 'playback-unconfirmed':
      return `I opened "${query}" on YouTube but couldn't confirm playback actually started.${observed} Check the tab — if it's paused, press play.`;
    default:
      return `I couldn't confirm "${query}" is playing — the browser didn't report a page I can verify. Try asking again.`;
  }
}

module.exports = {
  detectMediaPlayRequest,
  youtubeSearchUrl,
  parsePageState,
  isWatchUrl,
  titleMatchesQuery,
  playbackState,
  verifyMediaPlayback,
  findVideoLink,
  findPlayPauseButton,
  claimsBrowserCompletion,
  describeMediaOutcome,
  significantTokens
};
