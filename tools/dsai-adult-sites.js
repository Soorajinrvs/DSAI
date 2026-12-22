'use strict';

/*
 * Adult-content site knowledge (live direction 2026-12-22: "play
 * porn" searched YouTube, which bans it — "it doesnt even know
 * where to find like bellas or whatever").
 *
 * Guardrails: explicit adult request only, never suggested
 * unprompted; navigation/search only — the model generates no
 * explicit content; site age-verification is the user's to
 * complete; gated on the companion adult opt-in
 * (persona.adultConfirmed); nothing logged beyond the request
 * itself; local only. Catalogue is declarative, like automation
 * recipes, so new sites are data, not code.
 */

const ADULT_SITES = Object.freeze([
  {
    id: 'pornhub', name: 'Pornhub', host: 'www.pornhub.com',
    home: 'https://www.pornhub.com/',
    search: (q) => `https://www.pornhub.com/video/search?search=${encodeURIComponent(q)}`,
    aliases: ['pornhub', 'porn hub']
  },
  {
    id: 'xvideos', name: 'XVideos', host: 'www.xvideos.com',
    home: 'https://www.xvideos.com/',
    search: (q) => `https://www.xvideos.com/?k=${encodeURIComponent(q)}`,
    aliases: ['xvideos', 'x videos']
  },
  {
    id: 'xhamster', name: 'xHamster', host: 'xhamster.com',
    home: 'https://xhamster.com/',
    search: (q) => `https://xhamster.com/search/${encodeURIComponent(q)}`,
    aliases: ['xhamster', 'x hamster']
  },
  {
    id: 'brazzers', name: 'Brazzers', host: 'www.brazzers.com',
    home: 'https://www.brazzers.com/',
    search: (q) => `https://www.brazzers.com/search/${encodeURIComponent(q)}`,
    aliases: ['brazzers']
  }
]);

const ADULT_TERMS = /\b(porn|porno|pornhub|xvideos|xhamster|brazzers|adult\s+(?:video|videos|site|sites|content)|xxx)\b/i;

/**
 * Explicit adult request only. Returns { site, query, url } or
 * null. A named site wins; otherwise the first catalogue site.
 * Query is whatever remains after stripping play/open/site words.
 */
function detectAdultRequest(text) {
  const raw = String(text || '').trim();
  if (!raw || raw.length > 160) return null;
  const lower = raw.toLowerCase();
  if (/^(how|why|what|when|where|can|could|should)\b/.test(lower)) return null;
  if (!ADULT_TERMS.test(lower)) return null;
  if (!/\b(play|open|watch|find|search|show|put on|take me)\b/.test(lower)) return null;
  const site = ADULT_SITES.find((s) =>
    s.aliases.some((a) => lower.includes(a))) || ADULT_SITES[0];
  let query = lower
    .replace(/\b(play|open|watch|find|search|show|put on|take me to|me|some|the|a|on|in|please)\b/g, ' ')
    .replace(/\b(porn|porno|xxx|adult|videos?|site|content)\b/g, ' ');
  for (const s of ADULT_SITES) {
    for (const a of s.aliases) query = query.split(a).join(' ');
  }
  query = query.replace(/\s+/g, ' ').trim();
  return { site, query, url: query ? site.search(query) : site.home };
}

function adultGateReply() {
  return 'Adult sites are opt-in: confirm you are an adult in ' +
    'Settings → Companion (adult confirmation), then ask again ' +
    'and I will open it in your Chrome window. Nothing was opened.';
}

function adultOpenedReply(request, verified) {
  const what = request.query
    ? `${request.site.name} search for "${request.query}"`
    : request.site.name;
  return verified
    ? `Opened ${what} in your browser. If the site asks for age ` +
      'verification, that step is yours to complete.'
    : `I tried to open ${what}, but could not confirm the page ` +
      'loaded. Check the browser tab, or ask again.';
}

module.exports = {
  ADULT_SITES,
  detectAdultRequest,
  adultGateReply,
  adultOpenedReply
};
