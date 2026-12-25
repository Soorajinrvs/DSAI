'use strict';

/*
 * Scores summary (web v308, BACKLOG 259; trend v310): "my scores" aggregates
 * every 1-10 daily score log (mood, energy, calm, ...) into one
 * local, offline answer with 7-day averages. Reads only the known
 * score stores, so other day-based logs (weight, water, steps)
 * never pollute the summary.
 */

const fs = require('node:fs');
const path = require('node:path');

const SCORE_FILES = [
  'acceptance', 'agility', 'ambition', 'appetite', 'awe', 'balance',
  'calm', 'clarity', 'compassion', 'confidence', 'connection',
  'coordination', 'courage', 'creativity', 'curiosity', 'discipline',
  'drive', 'endurance', 'energy', 'enthusiasm', 'equanimity', 'faith',
  'flexibility', 'flow', 'focus-score', 'forgiveness', 'fresh-air',
  'generosity', 'gratitude-score', 'happiness', 'honesty', 'hope',
  'humility', 'inspiration', 'joy', 'kindness', 'love', 'mindfulness', 'mood',
  'motivation', 'movement', 'nature', 'optimism', 'pain', 'passion',
  'patience', 'peace', 'posture', 'power', 'presence', 'productivity',
  'purpose', 'readiness', 'recovery', 'resilience', 'serenity',
  'silence', 'sleep-quality', 'social', 'solitude', 'speed', 'stamina',
  'stillness', 'strength', 'stress', 'sunlight', 'tranquility',
  'trust', 'vigour', 'vision', 'vitality', 'wisdom', 'wonder', 'zest',
  'determination',
  'perseverance',
  'grit',
  'wellbeing',
  'wellness',
  'health',
  'fitness',
  'nutrition',
  'hydration',
  'rest',
  'relaxation',
  'teamwork',
  'leadership',
  'communication',
  'learning-score',
  'study',
  'coding',
  'writing',
  'music',
  'art',
  'family',
  'friendship',
  'work-score',
  'home-score',
  'money-score',
  'time-score',
  'day-score',
  'week-score',
  'life-score',
  'overall-score',
  'thankfulness',
  'contentment',
  'satisfaction',
  'fulfilment',
  'meaning',
  'belonging',
  'safety-score',
  'comfort',
  'ease',
  'lightness',
  'brightness',
  'warmth',
  'openness',
  'authenticity',
  'integrity',
  'responsibility',
  'reliability',
  'consistency',
  'punctuality',
  'organisation',
  'tidiness',
  'cleanliness',
  'frugality',
  'simplicity',
  'minimalism',
  'sustainability',
  'eco-score',
  'charity',
  'volunteering',
  'community',
  'neighbourliness',
  'hospitality',
  'mentoring',
  'teaching',
  'coaching',
  'listening',
  'empathy',
  'understanding',
  'tolerance',
  'respect',
  'fairness',
  'justice',
  'mercy',
  'grace',
  'dignity',
  'honour',
  'loyalty',
  'devotion',
  'commitment',
  'dedication',
  'sacrifice',
  'service-score',
  'stewardship',
  'craftsmanship',
  'excellence',
  'mastery',
  'skill-score',
  'talent',
  'practice-score',
  'improvement',
  'growth',
  'progress-score',
  'achievement',
  'success-score',
  'win-score',
  'victory',
  'triumph',
  'glory',
  'pride',
  'recognition',
  'appreciation',
  'admiration',
  'encouragement',
  'support-score',
  'care-score',
  'nurture',
  'tenderness',
  'gentleness',
  'softness',
  'affection',
  'fondness',
  'closeness',
  'intimacy',
  'romance',
  'attraction',
  'chemistry',
  'spark-score',
  'desire',
  'longing',
  'yearning',
  'nostalgia',
  'homesickness',
  'loneliness',
  'boredom',
  'tiredness',
  'fatigue',
  'sleepiness',
  'alertness',
  'wakefulness',
  'sharpness',
  'lucidity',
  'memory-score',
  'recall',
  'attention-score',
  'concentration',
  'comprehension',
  'reasoning',
  'logic',
  'analysis',
  'judgement',
  'decision-score',
  'planning',
  'strategy',
  'foresight',
  'insight',
  'intuition',
  'instinct',
  'perception',
  'awareness-score',
  'observation',
  'reflection',
  'contemplation',
  'meditation-score',
  'prayer-score',
  'spirituality',
  'reverence',
  'sacredness',
  'blessedness',
  'holiness',
  'purity',
  'innocence',
  'virtue',
  'goodness',
  'righteousness',
  'morality',
  'ethics',
  'conscience',
  'character-score',
  'nobility',
  'gallantry',
  'chivalry',
  'valour',
  'bravery',
  'heroism',
  'fearlessness',
  'boldness',
  'daring',
  'adventurousness',
  'exploration',
  'discovery',
  'invention',
  'innovation',
  'experimentation',
  'research-score',
  'inquiry',
  'questioning',
  'scepticism',
  'critical-thinking',
  'open-mindedness',
  'adaptability',
  'versatility',
  'resourcefulness',
  'ingenuity',
  'cleverness',
  'intelligence-score',
  'smartness',
  'brightness-score',
  'wit',
  'humour',
  'playfulness',
  'cheerfulness',
  'merriment',
  'laughter-score',
  'smile-score',
  'delight',
  'bliss',
  'euphoria',
  'elation',
  'exhilaration',
  'thrill-score',
  'excitement',
  'anticipation',
  'eagerness',
  'keenness',
  'willingness',
  'preparedness',
  'vigilance',
  'watchfulness',
  'carefulness',
  'caution',
  'prudence',
  'diligence',
  'thoroughness',
  'meticulousness',
  'precision-score',
  'accuracy-score',
  'exactness',
  'neatness',
  'orderliness',
  'system-score',
  'method-score',
  'routine-score',
  'habit-score',
  'ritual-score',
  'structure-score',
  'framework-score',
  'process-score',
  'workflow-score',
  'efficiency-score',
  'effectiveness',
  'output-score',
  'throughput-score',
  'quality-score',
  'standard-score',
  'craft-score',
  'technique',
  'form-score',
  'style-score',
  'flair',
  'panache',
  'elegance',
  'grace-score',
  'poise',
  'composure',
  'demeanour',
  'bearing',
  'charisma',
  'charm-score',
  'magnetism',
  'influence-score',
  'persuasion',
  'negotiation',
  'diplomacy',
  'tact',
  'finesse',
  'subtlety',
  'nuance',
  'delicacy',
  'sensitivity-score',
  'attunement',
  'resonance',
  'harmony-score',
  'concord',
  'unity-score',
  'cohesion',
  'solidarity',
  'fellowship',
  'camaraderie',
  'companionship',
  'togetherness',
  'kinship',
  'brotherhood',
  'sisterhood',
  'neighbour-score',
  'village-score',
  'town-score',
  'city-score',
  'country-score',
  'world-score',
  'earth-score',
  'nature-score',
  'ocean-score',
  'forest-score',
  'garden-score',
  'river-score',
  'mountain-score',
  'sky-score',
  'sun-score',
  'moon-score',
  'star-score',
  'rain-score',
  'wind-score',
  'snow-score',
  'cloud-score',
  'storm-score',
  'thunder-score',
  'lightning-score',
  'rainbow-score',
  'sunrise-score',
  'sunset-score',
  'dawn-score',
  'dusk-score',
  'twilight',
  'daylight-score',
  'morning-score',
  'evening-score',
  'night-score',
  'midday-score',
  'midnight-score',
  'afternoon-score',
  'spring-score',
  'summer-score',
  'autumn-score',
  'winter-score',
  'season-score',
  'weather-score',
  'climate-score',
  'temperature-score',
  'humidity-score',
  'breeze-score',
  'frost-score',
  'dew-score',
  'mist-score',
  'fog-score',
  'hail-score',
  'shade-score',
  'light-score',
  'glow-score',
  'sparkle-score',
  'shine-score',
  'radiance',
  'luminosity',
  'brilliance',
  'splendour',
  'grandeur',
  'majesty',
  'dazzle',
  'glitter-score',
  'shimmer',
  'glimmer',
  'flicker-score',
  'twinkle',
  'beam-score',
  'ray-score',
  'halo-score',
  'aura-score'
];

function label(name) {
  return name.replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function loadDays(learningDir, name) {
  try {
    const parsed = JSON.parse(
      fs.readFileSync(path.join(learningDir, `${name}.json`), 'utf8'));
    const days = parsed && typeof parsed.days === 'object' ? parsed.days : {};
    const clean = {};
    for (const [date, score] of Object.entries(days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(score)) {
        clean[date] = Math.max(1, Math.min(10, score));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function summarise(learningDir, now = new Date()) {
  const rows = [];
  for (const name of SCORE_FILES) {
    const days = loadDays(learningDir, name);
    const dates = Object.keys(days).sort();
    if (!dates.length) continue;
    const week = [];
    const prior = [];
    for (let i = 0; i < 14; i += 1) {
      const key = todayKey(new Date(now.getTime() - i * 86400000));
      if (days[key] == null) continue;
      if (i < 7) week.push(days[key]); else prior.push(days[key]);
    }
    rows.push({
      name: label(name),
      latest: days[dates[dates.length - 1]],
      latestDate: dates[dates.length - 1],
      weekAverage: week.length
        ? week.reduce((a, b) => a + b, 0) / week.length
        : null,
      priorAverage: prior.length
        ? prior.reduce((a, b) => a + b, 0) / prior.length
        : null,
      entries: dates.length
    });
  }
  rows.sort((a, b) => (b.weekAverage || 0) - (a.weekAverage || 0));
  return rows;
}

function loggingStreak(learningDir, now = new Date()) {
  const dates = new Set();
  for (const name of SCORE_FILES) {
    for (const date of Object.keys(loadDays(learningDir, name))) {
      dates.add(date);
    }
  }
  let streak = 0;
  for (let i = 0; ; i += 1) {
    const key = todayKey(new Date(now.getTime() - i * 86400000));
    if (dates.has(key)) streak += 1;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

function formatSummary(rows, streak = 0) {
  if (!rows.length) {
    return 'No scores logged yet. Try "mood 7/10", "energy 8/10" ' +
      'or "calm 9/10", then ask "my scores".';
  }
  const lines = ['Your scores (7-day average, latest)' +
    (streak > 1 ? ` — ${streak}-day logging streak` : '') + ':', ''];
  for (const row of rows) {
    const avg = row.weekAverage == null
      ? 'no entries this week'
      : `${row.weekAverage.toFixed(1)}/10`;
    let trend = '';
    if (row.weekAverage != null && row.priorAverage != null) {
      const diff = row.weekAverage - row.priorAverage;
      if (diff >= 0.5) trend = ` · up ${diff.toFixed(1)} on last week`;
      else if (diff <= -0.5) {
        trend = ` · down ${Math.abs(diff).toFixed(1)} on last week`;
      } else trend = ' · steady vs last week';
    }
    lines.push(`- **${row.name}**: ${avg}${trend} · latest ${row.latest}/10 ` +
      `(${row.latestDate}, ${row.entries} ` +
      `${row.entries === 1 ? 'entry' : 'entries'})`);
  }
  return lines.join('\n');
}

function clearScore(learningDir, name) {
  try {
    fs.unlinkSync(path.join(learningDir, `${name}.json`));
    return true;
  } catch {
    return false;
  }
}

function parseClearScoresRequest(text) {
  if (typeof text !== 'string' || text.length > 80) return null;
  const value = text.trim();
  if (/^(clear|delete) (all )?(my )?scores[.!?]?$/i.test(value)) {
    return { action: 'clear-all' };
  }
  const match = value.match(
    /^(?:clear|delete) (?:my )?([a-z][a-z -]*?) (?:log|scores?)[.!?]?$/i);
  if (match) {
    const name = match[1].trim().toLowerCase().replace(/\s+/g, '-');
    if (SCORE_FILES.includes(name)) return { action: 'clear', name };
  }
  return null;
}

function parseScoresRequest(text) {
  if (typeof text !== 'string' || text.length > 60) return null;
  if (/^(my scores|scores summary|score summary|wellbeing scores|all my scores|scores this week|how are my scores|show my scores)[.!?]?$/i
    .test(text.trim())) {
    return { action: 'summary' };
  }
  return null;
}

module.exports = {
  SCORE_FILES, label, loadDays, summarise, formatSummary,
  parseScoresRequest, clearScore, parseClearScoresRequest, loggingStreak
};
