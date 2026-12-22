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
/**
 * Intent first, like an agent: classify what the user actually
 * wants before acting. A bare "play <title>" is a song request;
 * episode/serial words make it an episode request; explicit
 * video words make it a video request. A remembered correction
 * ("not that one, the song") overrides ambiguity and is stated
 * in the reasons so the reply detail shows the maths.
 */
function classifyMediaIntent(query, preference) {
  const q = String(query || '');
  if (hasEpisodeIntent(q)) {
    return { kind: 'episode', reasons: ['episode/serial words in request'] };
  }
  if (preference && preference.kind) {
    return { kind: preference.kind,
      reasons: [`remembered correction: "${q}" means the ${preference.kind}`] };
  }
  if (/\b(video|watch|trailer|clip)\b/i.test(q) &&
      !/\b(song|music|audio)\b/i.test(q)) {
    return { kind: 'video', reasons: ['video words in request'] };
  }
  return { kind: 'song',
    reasons: ['bare title play request defaults to the song'] };
}

/** Does an observed title contradict the classified intent? */
function titleContradictsIntent(title, intent) {
  if (!title || !intent) return false;
  const haystack = normalizeMarkerText(title);
  const episodeTitle = EPISODE_PENALTIES.some(([, p]) => p.test(haystack));
  if (intent.kind === 'song' && episodeTitle) return true;
  if (intent.kind === 'episode' && !episodeTitle &&
      /\b(official\s+(?:video|audio)|music\s+video|full\s+song)\b/i.test(title)) {
    return true;
  }
  return false;
}

/**
 * User correcting a pick: "not that one, the song", "wrong one,
 * I meant the episode". Returns { kind } or null.
 */
function parseMediaCorrection(text) {
  const raw = String(text || '').toLowerCase();
  if (!/\b(not that|wrong one|wrong video|not the|i meant|meant the)\b/.test(raw)) {
    return null;
  }
  if (/\b(song|music|audio)\b/.test(raw)) return { kind: 'song' };
  if (/\b(episode|serial|season|tv)\b/.test(raw)) return { kind: 'episode' };
  if (/\bvideo\b/.test(raw)) return { kind: 'video' };
  return null;
}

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
  return { site: 'youtube', query, intent: classifyMediaIntent(query) };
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
  const url = urlMatch ? urlMatch[1].trim() : null;
  const rawTitle = titleMatch ? titleMatch[1].trim() : null;
  return {
    url,
    // Live v33 (CDP): watch page reported Page Title "YouTube"
    // only, so title verification failed on the correct song.
    // Recover the real title from the snapshot itself.
    title: (isWatchUrl(url) && extractWatchTitle(text, rawTitle)) || rawTitle,
    snapshot: text
  };
}

const GENERIC_TITLES = new Set([
  'youtube', 'youtube music', 'shorts', 'subscriptions', 'home',
  'library', 'history', 'watch later', 'trending', 'explore'
]);

function isGenericTitle(title) {
  const clean = String(title || '').trim().toLowerCase()
    .replace(/^\(\d+\)\s*/, '').replace(/\s*-\s*youtube\s*$/, '').trim();
  return !clean || GENERIC_TITLES.has(clean);
}

/**
 * Real watch-page title from a snapshot, via several routes:
 * substantive document title, og:title meta, the page heading,
 * then a title-like text/link line. CDP snapshots can report
 * Page Title "YouTube" while the heading carries the song name.
 * Returns null when nothing substantive is observed — unknown is
 * never upgraded to assumed.
 */
function extractWatchTitle(snapshot, pageTitle) {
  const text = String(snapshot || '');
  if (pageTitle && !isGenericTitle(pageTitle)) return String(pageTitle).trim();
  const og = text.match(/og:title["']?\s*(?:content=|:)\s*["']([^"']+)["']/i) ||
    text.match(/content=["']([^"']+)["'][^>]*og:title/i) ||
    text.match(/- meta[^:\n]*og:title[^:\n]*:\s*(.+)/i);
  if (og && !isGenericTitle(og[1])) return og[1].trim();
  for (const m of text.matchAll(/heading\s+"((?:[^"\\]|\\.)*)"/gi)) {
    const heading = m[1].replace(/\\"/g, '"').trim();
    if (!isGenericTitle(heading) && heading.length > 2) return heading;
  }
  for (const m of text.matchAll(/- text:\s*(.+)/gi)) {
    const line = m[1].trim();
    if (line.includes('|') && !isGenericTitle(line) && line.length > 8) return line;
  }
  return null;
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
  const effectiveTitle = extractWatchTitle(state.snapshot, state.title) ||
    state.title || null;
  const base = { url: state.url || null, title: effectiveTitle, playback };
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

// Compilation markers (v30 live: "Best Of Alka Yagnik | All Time
// Chartbusters | Shararat | ..." beat the billion-view original
// for the single-token query "shararat"). A compilation that
// merely contains the song is not the song, unless asked for.
const COMPILATION_PENALTIES = [
  ['best of', /\bbest\s+of\b/i], ['jukebox', /\bjukebox\b/i],
  ['compilation', /\bcompilation\b/i], ['all time', /\ball\s*time\b/i],
  ['chartbusters', /\bchartbusters?\b/i],
  ['full album', /\bfull\s+album\b/i], ['mashup', /\bmashup\b/i],
  ['non stop', /\bnon[\s-]?stop\b/i],
  ['top songs', /\btop\s+(?:10|20|30|40|50|100)\b/i],
  ['playlist', /\bplaylist\b/i],
  ['greatest hits', /\bgreatest\s+hits\b/i],
  ['collection', /\b(?:hit\s+)?collection\b/i]
];

// TV/serial markers (live 2026-12-22: "play shararat yotube"
// played "Shararat - Thoda Jaadu, Thodi Nazaakat | Season 1 |
// Episode 1", a StarPlus TV serial, verified playing — the
// wrong Shararat entirely; the user meant the Dhurandhar song).
// A bare "play <title>" is a music request unless the user asks
// for an episode/serial, so episode candidates are excluded
// whenever a clean song candidate exists.
const EPISODE_PENALTIES = [
  ['episode', /\bepisodes?\b/i],
  ['season', /\bseason\s*\d+\b/i],
  ['ep number', /\bep\.?\s*\d+\b/i],
  ['full episode', /\bfull\s+episode\b/i],
  ['serial', /\bserial\b/i],
  ['tv show', /\btv\s*show\b/i],
  ['web series', /\bweb\s*series\b/i],
  ['part episode', /\bpart\s*\d+\s*(?:episode|ep\.?\s*\d+)\b/i]
];

/** Did the user actually ask for an episode/serial? */
function hasEpisodeIntent(query) {
  const q = normalizeMarkerText(query);
  return /\b(episodes?|serial|season|tv show|web series)\b/.test(q) ||
    /\bep \d+\b/.test(q);
}

/**
 * Search query with music context: a bare title ("shararat")
 * also matches TV serials sharing the name, so search
 * "shararat song" — while extraction/verification still match
 * on the title tokens the user said. Episode intent, or a query
 * already carrying music words, searches verbatim.
 */
function mediaSearchQuery(query, intent) {
  const q = String(query || '').trim();
  if (!q || hasEpisodeIntent(q)) return q;
  if (intent && intent.kind === 'episode') return q;
  if (intent && intent.kind === 'video') return q;
  if (/\b(song|music|official|audio|video|lyrics|album)\b/i.test(q)) return q;
  return `${q} song`;
}

/** Hyphens/punctuation -> spaces, so "All-Time" matches "all time". */
function normalizeMarkerText(text) {
  return String(text || '').toLowerCase()
    .replace(/[-\u2010-\u2015_/]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Player progress in seconds from a snapshot ("0:12 / 3:49",
 * slider aria text "12 seconds of 3 minutes 49 seconds"), or
 * null. Progress ADVANCING between two snapshots is playing
 * evidence independent of the Pause button (live v31: paused
 * verdicts with no progress check at all).
 */
function parseProgressSeconds(snapshot) {
  const text = String(snapshot || '');
  const clock = text.match(/\b(?:(\d+):)?([0-5]?\d):([0-5]\d)\s*\/\s*(?:\d+:)?[0-5]?\d:[0-5]\d\b/);
  if (clock) {
    return Number(clock[1] || 0) * 3600 + Number(clock[2]) * 60 +
      Number(clock[3]);
  }
  const aria = text.match(/(\d+)\s+seconds?\s+of\s+(?:(\d+)\s+minutes?\s+)?(\d+)\s+seconds?/i);
  if (aria) return Number(aria[1]);
  return null;
}

/** True when progress moved forward between two snapshots. */
function progressAdvancing(beforeSnapshot, afterSnapshot) {
  const before = parseProgressSeconds(beforeSnapshot);
  const after = parseProgressSeconds(afterSnapshot);
  return before !== null && after !== null && after > before;
}

/**
 * Small pick detail for the chat reply, so a live wrong pick is
 * self-explaining without digging in media-chain.log: top
 * candidates, scores, reasons, which was chosen/excluded.
 */
function formatPickDiagnostics(diagnostics, intent) {
  const top = diagnostics?.top || [];
  const intentLine = intent
    ? `intent=${intent.kind} (${(intent.reasons || []).join('; ')}). `
    : '';
  // Every media reply carries pick detail, including not-found:
  // a missing line on the unconfirmed path (live v33) hid why.
  if (!top.length) {
    return 'Pick detail: ' + intentLine +
      'no matching candidates were extracted from the search page.';
  }
  const lines = top.slice(0, 3).map((c, i) => {
    const tags = [c.chosen ? 'chosen' : null,
      c.excluded ? 'excluded: compilation/variant/episode' : null,
      c.verified ? 'verified' : null,
      c.views ? `${c.views} views` : null].filter(Boolean).join(', ');
    const reasons = (c.reasons || []).join(', ');
    return `${i + 1}. "${c.title}" (score ${c.score}` +
      `${tags ? `; ${tags}` : ''}${reasons ? `; ${reasons}` : ''})`;
  });
  return `Pick detail: ${intentLine}${lines.join(' ')}`;
}

function parseViews(text) {
  // Signed-out/CDP layouts write views many ways: "1bn views",
  // "1B views", "1 billion views", "192M views", "1,234,567
  // views". The old pattern missed "1bn" entirely, so the
  // billion-view original earned no view credit (v30 live).
  const m = String(text || '').match(
    /([\d,.]+)\s*(bn|billion|mn|million|[kmb]|thousand)?\+?\s*(?:views|watching)/i);
  if (!m) return 0;
  const n = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n)) return 0;
  const unit = (m[2] || '').toLowerCase();
  const mult = { k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, million: 1e6,
    b: 1e9, bn: 1e9, billion: 1e9 }[unit] || 1;
  return n * mult;
}

function extractVideoCandidates(snapshot, query, intent) {
  return extractCandidatesWithDiagnostics(snapshot, query, intent).candidates;
}

/**
 * Candidate extraction with diagnostics. Live failure (v28,
 * train-together CDP, signed-out DSAI-profile Chrome, query
 * "shararat" alone): search results visibly contained the
 * billion-view Shararat video, yet extraction returned zero
 * candidates and the chain gave up on the search page. Earlier
 * rounds in the built-in browser with query "shararat music"
 * found candidates, so the signed-out/CDP snapshot shape differs:
 * title text may sit in heading/text lines beside a thumbnail
 * link whose accessible name is only a duration or view badge,
 * /url children may sit deeper in the block, and results may
 * lazy-load after the first snapshot. Extraction therefore:
 * - matches query tokens in the link name OR its surrounding
 *   result block (context matches score below title matches);
 * - searches the link's indented children (up to 40 lines) for
 *   its /url, not a fixed 8-line window;
 * - accepts empty/duration-only link names;
 * - falls back to bare watch URLs anywhere in the raw snapshot,
 *   and finally to the first non-sponsored watch links in page
 *   order — a search page for the query must never yield zero
 *   candidates while watch links exist. Post-open verification
 *   still checks the opened page really is the requested title.
 * Diagnostics count watch links, link lines, candidates and
 * rejection reasons so media-chain.log explains the next failure.
 */
function extractCandidatesWithDiagnostics(snapshot, query, intent) {
  const text = String(snapshot || '');
  const lines = text.split('\n');
  const tokens = significantTokens(query);
  const queryLower = String(query || '').toLowerCase();
  const byId = new Map();
  const diagnostics = {
    snapshotChars: text.length,
    watchLinks: 0,
    linkLines: 0,
    candidates: 0,
    rejected: { sponsored: 0, noUrl: 0, noToken: 0, nonVideo: 0 },
    fallbackUsed: false,
    top: []
  };
  const watchIdsInOrder = [];
  for (const m of text.matchAll(/(?:youtube\.com)?\/(?:watch\?v=|shorts\/)([\w-]{6,})/gi)) {
    if (!watchIdsInOrder.includes(m[1])) watchIdsInOrder.push(m[1]);
  }
  diagnostics.watchLinks = watchIdsInOrder.length;

  const consider = (candidate) => {
    if (!candidate.videoId) return;
    const existing = byId.get(candidate.videoId);
    if (!existing || candidate.score > existing.score) byId.set(candidate.videoId, candidate);
  };
  const indentOf = (line) => (line.match(/^\s*/) || [''])[0].length;
  // A "Sponsored" label condemns only the first watch URL after
  // it (the promoted entry itself); genuine results below the ad
  // have the ad's own URL between label and them. Compact
  // signed-out snapshots put labels within a few lines of genuine
  // results, so plain proximity rejected the real video.
  const sponsoredCondemns = (urlIndex) => {
    const before = text.slice(Math.max(0, urlIndex - 600), urlIndex);
    const labelAt = before.toLowerCase().lastIndexOf('sponsored');
    if (labelAt !== -1) {
      const between = before.slice(labelAt);
      if (!/\/watch\?v=|\/shorts\//i.test(between)) return true;
    }
    // Promoted entries also carry the label just below their URL.
    const after = text.slice(urlIndex + 12, urlIndex + 240).toLowerCase();
    const afterLabel = after.indexOf('sponsored');
    return afterLabel !== -1 &&
      !/\/watch\?v=|\/shorts\//i.test(after.slice(0, afterLabel));
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // link "name" [ref=e123] — name may be empty or absent
    // (thumbnail links in signed-out layouts), other attributes
    // may precede/follow ref; name may contain escaped quotes.
    const linkMatch = line.match(/link\s+"((?:[^"\\]|\\.)*)"\s*(?:\[[^\]]*\]\s*)*\[ref=([^\]]+)\]/i)
      || line.match(/link\s+"((?:[^"\\]|\\.)*)"/i)
      || line.match(/link\s*(?:\[[^\]]*\]\s*)*\[ref=([^\]]+)\]/i);
    if (!linkMatch) continue;
    diagnostics.linkLines++;
    const hasName = linkMatch.length > 2 || /link\s+"/i.test(line);
    const title = hasName ? String(linkMatch[1] || '').replace(/\\"/g, '"').trim() : '';
    const ref = (hasName ? linkMatch[2] : linkMatch[1]) || null;
    // The /url: child lives among the link's indented children;
    // badges/overlays may intervene. Search deeper than the old
    // 8-line window, bounded by indentation so a neighbouring
    // result's URL is never stolen.
    let url = null;
    const sameLine = line.match(/\/url:\s*(\S+)/);
    if (sameLine) url = sameLine[1];
    const baseIndent = indentOf(line);
    for (let j = i + 1; !url && j < Math.min(i + 41, lines.length); j++) {
      if (lines[j].trim() && indentOf(lines[j]) <= baseIndent) break;
      const urlMatch = lines[j].match(/\/url:\s*(\S+)/);
      if (urlMatch) { url = urlMatch[1]; break; }
    }
    if (!url) { diagnostics.rejected.noUrl++; continue; }
    const idMatch = url.match(/[?&]v=([\w-]{6,})/) || url.match(/youtu\.be\/([\w-]{6,})/)
      || url.match(/\/shorts\/([\w-]{6,})/);
    if (!idMatch) { diagnostics.rejected.nonVideo++; continue; }
    const isShort = /\/shorts\//i.test(url);
    // Context window for sponsored/verified/views/title signals.
    const context = lines.slice(Math.max(0, i - 4), Math.min(lines.length, i + 26)).join('\n');
    if (/\bsponsored\b/i.test(title)) { diagnostics.rejected.sponsored++; continue; }
    // A promoted video ad carries "Sponsored" in its own block
    // just below its title link, before any views line. Only look
    // below: the genuine result under an ad has the ad's label
    // above it and must not be skipped; a label further below
    // belongs to a later block.
    const ownBlockLines = lines.slice(i, Math.min(lines.length, i + 7));
    const sponsoredAt = ownBlockLines.findIndex((l) => /\bsponsored\b/i.test(l));
    const viewsAt = ownBlockLines.findIndex((l) => /[\d,.]+\s*[kmb]?\s*views/i.test(l));
    if (sponsoredAt > 0 && (viewsAt === -1 || sponsoredAt < viewsAt)) {
      diagnostics.rejected.sponsored++;
      continue;
    }

    const lowerTitle = title.toLowerCase();
    const lowerContext = context.toLowerCase();
    const matchedTitle = tokens.filter((t) => lowerTitle.includes(t)).length;
    const matchedContext = tokens.filter((t) => lowerContext.includes(t)).length;
    if (tokens.length && matchedContext === 0) { diagnostics.rejected.noToken++; continue; }
    // Own block: lines from this link until the next result's
    // watch link. Views/verified read from here only — the wide
    // context window let a compilation above the original borrow
    // the original's billion views and verified badge (v30 live).
    const ownLines = [];
    for (let j = i; j < Math.min(lines.length, i + 26); j++) {
      if (j > i && /\/url:\s*\S*(?:watch\?v=|shorts\/)/i.test(lines[j]) &&
          !lines[j].includes(idMatch[1])) break;
      ownLines.push(lines[j]);
    }
    const ownBlock = ownLines.join('\n');
    // Effective title first: a title split across heading/text
    // lines beside a duration-only thumbnail link is still this
    // candidate's title. Live v33: the original's title sat in
    // context, so it never counted as "clean", no clean candidate
    // existed, hard exclusion never fired, and the Eclipsa variant
    // won. Borrow from this candidate's own block first, then the
    // lines just above it.
    let displayTitle = title;
    if (!matchedTitle) {
      // Bound the borrow at the next link line: the following
      // result's title link sits inside this block before its
      // /url, and borrowing it would rename this candidate.
      const ownTitleLines = [];
      for (const l of ownLines.slice(1)) {
        if (/^\s*- link\s/i.test(l)) break;
        ownTitleLines.push(l);
      }
      const borrowFrom = [...ownTitleLines,
        ...lines.slice(Math.max(0, i - 4), i)];
      const titleLine = borrowFrom.find((l) =>
        tokens.some((t) => l.toLowerCase().includes(t)) &&
        /heading|text:|link\s+"/i.test(l));
      if (titleLine) {
        const named = titleLine.match(/"((?:[^"\\]|\\.)*)"/);
        const textLine = titleLine.match(/- text:\s*(.+)/i);
        displayTitle = named ? named[1].replace(/\\"/g, '"').trim()
          : textLine ? textLine[1].trim() : title;
      }
    }
    const effectiveTitle = displayTitle || title;
    const lowerEffective = effectiveTitle.toLowerCase();
    const matchedEffective = tokens.filter((t) =>
      lowerEffective.includes(t)).length;
    const reasons = [];
    let score = Math.max(matchedTitle, matchedEffective) * 100 +
      Math.max(0, matchedContext -
        Math.max(matchedTitle, matchedEffective)) * 40;
    if (matchedTitle) reasons.push(`title-match x${matchedTitle}`);
    else if (matchedEffective) reasons.push('borrowed-title-match');
    else if (matchedContext) reasons.push('context-match');
    if (tokens.length && matchedContext === tokens.length) score += 50;
    score -= i * 0.01; // earlier on the page wins ties
    if (isShort && !/\bshorts?\b/.test(queryLower)) { score -= 80; reasons.push('shorts -80'); }
    // Variant/compilation classification reads the EFFECTIVE title
    // (link name + borrowed context title): a marker in either is
    // a marker on this candidate, even when the link name alone
    // looks clean. Markers match on normalised text ("All-Time"
    // -> "all time"), on haystack and query alike.
    const variantHaystack = normalizeMarkerText(
      `${lowerTitle} ${lowerEffective}`);
    const queryNorm = normalizeMarkerText(queryLower);
    let isVariant = isShort && !/\bshorts?\b/.test(queryLower);
    for (const [name, pattern] of VARIANT_PENALTIES) {
      if (pattern.test(variantHaystack) &&
          !queryNorm.includes(normalizeMarkerText(name))) {
        score -= 70; reasons.push(`${name} -70`); isVariant = true;
      }
    }
    let compilationPenalty = 0;
    let isCompilation = false;
    for (const [name, pattern] of COMPILATION_PENALTIES) {
      if (pattern.test(variantHaystack) &&
          !queryNorm.includes(normalizeMarkerText(name))) {
        compilationPenalty += 60; reasons.push(`${name} -60`);
        isCompilation = true;
      }
    }
    score -= Math.min(150, compilationPenalty);
    // TV episode/serial intent: excluded like compilations when
    // a clean song exists, unless the user asked for an episode.
    let isEpisode = false;
    if (!hasEpisodeIntent(queryLower) && !(intent && intent.kind === 'episode')) {
      let episodePenalty = 0;
      for (const [name, pattern] of EPISODE_PENALTIES) {
        if (pattern.test(variantHaystack)) {
          episodePenalty += 90; reasons.push(`${name} -90`);
          isEpisode = true;
        }
      }
      score -= Math.min(180, episodePenalty);
    }
    // Music signals: the song itself advertises as a song.
    if (/\b(official\s+(?:video|audio|music)|music\s+video|full\s+song|song)\b/i
        .test(lowerEffective)) {
      score += 25; reasons.push('music-signal +25');
    }
    // A title that STARTS with the query (the song itself) beats
    // one that merely contains it mid-compilation.
    const titleHead = lowerEffective.replace(/^[^a-z0-9]+/, '');
    if (tokens.length && titleHead.startsWith(tokens[0])) {
      score += 60; reasons.push('title-starts-with-query +60');
    }
    const firstSegment = titleHead.split('|')[0].trim();
    if (firstSegment && firstSegment === queryLower.trim()) {
      score += 40; reasons.push('exact-title-segment +40');
    }
    if (/\bofficial\b/i.test(lowerEffective)) { score += 40; reasons.push('official +40'); }
    const verified = /verified/i.test(ownBlock);
    if (verified) { score += 50; reasons.push('verified +50'); }
    const views = parseViews(ownBlock);
    if (views > 0) {
      const viewScore = Math.max(0, Math.min(72, (Math.log10(views) - 3) * 12));
      score += viewScore;
      reasons.push(`views ${views} +${Math.round(viewScore)}`);
    }
    consider({
      element: displayTitle || query, ref, title: displayTitle || query,
      url: cleanWatchUrl(url.startsWith('http') ? url
        : `https://www.youtube.com${url.startsWith('/') ? '' : '/'}${url}`),
      videoId: idMatch[1], score, matched: matchedContext,
      views, verified, reasons,
      compilation: isCompilation, variant: isVariant, episode: isEpisode,
      clean: matchedEffective > 0 && !isCompilation && !isVariant &&
        !isEpisode
    });
  }

  // Bare watch URLs anywhere in the snapshot (href text, markdown
  // links) as ref-less candidates — direct navigation still works.
  // Wide context: in signed-out layouts the title text can sit
  // far from the URL; sponsored only rejects when the label is
  // immediately beside the URL (a promoted entry), not merely
  // somewhere above on the page (the ad over genuine results).
  for (const m of text.matchAll(/(?:youtube\.com)?\/watch\?v=([\w-]{6,})/gi)) {
    const videoId = m[1];
    if (byId.has(videoId)) continue;
    const around = text.slice(Math.max(0, m.index - 1000), m.index + 1000).toLowerCase();
    if (sponsoredCondemns(m.index)) { diagnostics.rejected.sponsored++; continue; }
    const matched = tokens.filter((t) => around.includes(t)).length;
    if (tokens.length && matched === 0) { diagnostics.rejected.noToken++; continue; }
    consider({
      element: query, ref: null, title: query,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      videoId, score: matched * 100 - 5, matched,
      compilation: false, variant: false, clean: false, reasons: ['bare-url']
    });
  }

  // Last resort: watch links exist but nothing matched — take the
  // first non-sponsored, non-Shorts watch links in page order.
  // This is a search page for the query; the top genuine result
  // is the smart pick, and post-open title verification still
  // guards the completion claim.
  const tokenNear = (at) => tokens.length && tokens.some((t) => {
    const lower = text.toLowerCase();
    let pos = lower.indexOf(t);
    while (pos !== -1) {
      if (Math.abs(pos - at) <= 1500) return true;
      pos = lower.indexOf(t, pos + 1);
    }
    return false;
  });
  if (!byId.size && watchIdsInOrder.length) {
    let added = 0;
    for (const videoId of watchIdsInOrder) {
      if (added >= 3) break;
      const at = text.indexOf(videoId);
      if (!tokenNear(at)) continue;
      if (sponsoredCondemns(at)) continue;
      if (/\/shorts\//i.test(text.slice(Math.max(0, at - 12), at + videoId.length)) &&
          !/\bshorts?\b/.test(queryLower)) continue;
      consider({
        element: query, ref: null, title: query,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        videoId, score: 10 - added, matched: 0, fallback: true,
        compilation: false, variant: false, clean: false,
        reasons: ['fallback']
      });
      added++;
    }
    diagnostics.fallbackUsed = added > 0;
  }

  const ranked = [...byId.values()].sort((a, b) => b.score - a.score);
  // HARD RULE (live v31: hyphenated compilation won again despite
  // penalties): when a clean candidate exists — title matches, no
  // compilation/variant markers — compilations, variants and
  // unknown-title links are excluded outright, not merely
  // penalised. Penalties still order the field when nothing clean
  // exists (e.g. only a compilation carries the song).
  const hasClean = ranked.some((c) => c.clean);
  const candidates = hasClean ? ranked.filter((c) => c.clean) : ranked;
  diagnostics.candidates = candidates.length;
  diagnostics.excluded = ranked.length - candidates.length;
  diagnostics.top = ranked.slice(0, 5).map((c) => ({
    title: c.title, score: Math.round(c.score), matched: c.matched,
    fallback: Boolean(c.fallback),
    views: c.views || 0, verified: Boolean(c.verified),
    compilation: Boolean(c.compilation), variant: Boolean(c.variant),
    episode: Boolean(c.episode),
    excluded: hasClean && !c.clean,
    chosen: candidates.length > 0 && c.videoId === candidates[0].videoId,
    reasons: c.reasons || []
  }));
  return { candidates, diagnostics };
}

/** Extraction diagnostics for media-chain.log. */
function candidateDiagnostics(snapshot, query, intent) {
  return extractCandidatesWithDiagnostics(snapshot, query, intent).diagnostics;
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
// Poll every second during an ad so Skip is clicked the moment
// it enables (user: "the agent should be clicking skip ad
// when the time comes"), not up to 2s late.
const AD_POLL_SECONDS = 1;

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
 * Parse a browser_tabs list result. Playwright MCP prints lines
 * like "- 0: (current) [DSAI Ultra](http://127.0.0.1:8765/)".
 * Tolerant of shape drift; unknown lines are skipped.
 */
function parseTabsList(text) {
  const tabs = [];
  for (const line of String(text || '').split('\n')) {
    const m = line.match(/^\s*-\s*(\d+):\s*(\(current\)\s*)?(?:\[([^\]]*)\]\(([^)]*)\)|(\S.*))?/i);
    if (!m) continue;
    tabs.push({
      index: Number(m[1]),
      current: Boolean(m[2]),
      title: (m[3] || '').trim(),
      url: (m[4] || m[5] || '').trim()
    });
  }
  return tabs;
}

/** Index of the tab showing this video, or null. */
function findVideoTabIndex(tabs, videoId) {
  if (!Array.isArray(tabs) || !videoId) return null;
  const hit = tabs.find((t) => String(t.url || '').includes(`v=${videoId}`) ||
    String(t.url || '').includes(`/shorts/${videoId}`));
  return hit ? hit.index : null;
}

/**
 * The player surface itself (centre of the video), for a focus
 * click before keyboard strategies — in CDP mode the tab may not
 * have focus, so 'k'/space go nowhere (v30 live: opened paused,
 * strategies exhausted, still paused).
 */
function findPlayerSurface(snapshot) {
  const text = String(snapshot || '');
  const m = text.match(
    /(?:button|generic|application)\s+"([^"]*(?:video player|player|watch video)[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i)
    // The video element itself, when the snapshot names it.
    || text.match(/(?:generic|img)\s+"([^"]*\bvideo\b[^"]*)"(?:\s*\[[^\]]*\])*\s*\[ref=([^\]]+)\]/i);
  return m ? { element: m[1], ref: m[2] } : null;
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
  // Focus the player surface before keyboard strategies: an
  // unfocused CDP tab swallows 'k'/space (v30 live paused).
  const surface = findPlayerSurface(text);
  if (surface) attempts.push({ kind: 'click-player', element: surface.element, ref: surface.ref });
  const state = playbackState({ snapshot: text });
  if (state === 'paused' || attempts.length) {
    // Space right after the player-focus click (centre click may
    // only focus in CDP Chrome; space then toggles play), then
    // YouTube's 'k'. Both only with paused evidence / a play
    // target present, so neither can pause a playing video.
    if (surface) attempts.push({ kind: 'key', key: ' ' });
    attempts.push({ kind: 'key', key: 'k' });
  }
  // Autoplay navigation, then the harness re-plans on the fresh
  // page and clicks play there too (click attempts reset).
  attempts.push({ kind: 'navigate-autoplay' });
  attempts.push({ kind: 'key', key: 'k' });
  if (!surface && (state === 'paused' || attempts.length)) {
    attempts.push({ kind: 'key', key: ' ' });
  }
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
      return `I opened "${query}" on YouTube and tried every way I have to start playback, but it's still paused — YouTube may need a real click from you in that tab (the video is left open at the front).${observed} Press play there, or ask me again.`;
    case 'playback-unconfirmed':
      return `I opened "${query}" on YouTube but couldn't confirm playback actually started.${observed} Check the tab — if it's paused, press play.`;
    default:
      return `I couldn't confirm "${query}" is playing — the browser didn't report a page I can verify. Try asking again.`;
  }
}

module.exports = {
  detectMediaPlayRequest,
  cleanMediaQuery,
  hasEpisodeIntent,
  mediaSearchQuery,
  classifyMediaIntent,
  titleContradictsIntent,
  parseMediaCorrection,
  detectAdState,
  planAdAction,
  hasAdPlaying,
  AD_WAIT_CAP_SECONDS,
  AD_POLL_SECONDS,
  youtubeSearchUrl,
  parsePageState,
  extractWatchTitle,
  isGenericTitle,
  isWatchUrl,
  titleMatchesQuery,
  playbackState,
  verifyMediaPlayback,
  findVideoLink,
  extractVideoCandidates,
  candidateDiagnostics,
  findPlayPauseButton,
  findPlayTargets,
  parseTabsList,
  findVideoTabIndex,
  findPlayerSurface,
  parseViews,
  normalizeMarkerText,
  parseProgressSeconds,
  progressAdvancing,
  formatPickDiagnostics,
  hasAdPlaying,
  planPlayAttempts,
  plainMediaFailure,
  cleanWatchUrl,
  findBlockerButton,
  claimsBrowserCompletion,
  describeMediaOutcome,
  significantTokens
};
