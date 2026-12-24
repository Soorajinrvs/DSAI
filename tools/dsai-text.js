'use strict';

/*
 * Text tools (web v66, BACKLOG 83): word/character count, reading
 * time, and an extractive summary — deterministic and offline.
 * The summary picks the sentences carrying the text's most
 * frequent meaningful words and keeps their original order; it
 * never invents a sentence the text did not contain.
 */

const STOP_WORDS = new Set((
  'the a an and or but if then else of at by for with about into through ' +
  'after over between out against during without before under around among ' +
  'is are was were be been being have has had do does did will would shall ' +
  'should can could may might must i you he she it we they this that these ' +
  'those as to in on from not no yes so than too very just'
).split(' '));

function textStats(text) {
  const value = typeof text === 'string' ? text : '';
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const sentences = value.split(/[.!?]+/).filter((s) => s.trim()).length;
  return {
    words,
    characters: value.length,
    charactersNoSpaces: value.replace(/\s/g, '').length,
    sentences,
    readingMinutes: words / 200,
    speakingMinutes: words / 130
  };
}

function splitSentences(text) {
  return (String(text).match(/[^.!?]+[.!?]+["')\]]*\s*/g) || [])
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 4);
}

function extractiveSummary(text, maxSentences = 3) {
  const sentences = splitSentences(text);
  if (!sentences.length) return null;
  if (sentences.length <= maxSentences) return sentences.join(' ');
  const frequency = new Map();
  for (const word of String(text).toLowerCase().match(/[a-z][a-z'-]+/g) || []) {
    if (STOP_WORDS.has(word) || word.length < 3) continue;
    frequency.set(word, (frequency.get(word) || 0) + 1);
  }
  const scored = sentences.map((sentence, index) => {
    const words = sentence.toLowerCase().match(/[a-z][a-z'-]+/g) || [];
    const score = words.reduce((sum, w) => sum + (frequency.get(w) || 0), 0) /
      Math.sqrt(Math.max(1, words.length));
    // Lead sentences carry topic weight in most writing.
    return { sentence, index, score: score * (index === 0 ? 1.5 : 1) };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence)
    .join(' ');
}

/*
 * { action:'count'|'summary', text } | null. Attached-file text
 * (the --- Attached file: name --- block) is used when present.
 */
function parseTextRequest(text) {
  if (typeof text !== 'string' || text.length > 120000) return null;
  const attached = text.match(/--- Attached file: [^-]+---\n([\s\S]*?)\n--- End of attached file ---/);
  const body = attached ? attached[1] : null;
  const head = attached ? text.slice(0, attached.index) : text;
  let match = head.match(/^(?:word count|count (?:the )?words)(?:\s+in)?\s*:\s*([\s\S]+)$/i) || head.match(/^how many words (?:in )?(?:this|the following)[:\s]+([\s\S]+)$/i) ||
    head.match(/^(?:reading time|how long (?:to|does it take to) read)[:\s]+([\s\S]+)$/i);
  if (match) return { action: 'count', text: body || match[1].trim() };
  if (/^(?:word count|count (?:the )?words|reading time)\s*$/i.test(head.trim()) && body) {
    return { action: 'count', text: body };
  }
  match = head.match(/^(?:summarise|summarize|summary of|tl;?dr)[:\s]+([\s\S]+)$/i);
  // A short tail is a topic for the model ("summarise the history
  // of Rome"), not text to extract sentences from.
  if (match && (body || match[1].trim().length >= 140)) {
    return { action: 'summary', text: body || match[1].trim() };
  }
  if (/^(?:summarise|summarize)(?:\s+this)?\s*$/i.test(head.trim()) && body) {
    return { action: 'summary', text: body };
  }
  return null;
}

function formatStats(stats) {
  const reading = stats.readingMinutes < 1
    ? 'under a minute'
    : `about ${Math.round(stats.readingMinutes)} minute${Math.round(stats.readingMinutes) === 1 ? '' : 's'}`;
  return `**${stats.words.toLocaleString()} words**, ${stats.characters.toLocaleString()} characters ` +
    `(${stats.charactersNoSpaces.toLocaleString()} without spaces), ${stats.sentences} sentence${stats.sentences === 1 ? '' : 's'}. ` +
    `Reading time ${reading} at an average pace.`;
}

function csvToMarkdown(csv) {
  const rows = String(csv).trim().split(/\r?\n/).filter((r) => r.trim())
    .map((row) => row.split(',').map((cell) => cell.trim().replace(/\|/g, '\\|')));
  if (rows.length < 2) return null;
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (row) => [...row, ...Array(width - row.length).fill('')];
  const lines = [
    `| ${pad(rows[0]).join(' | ')} |`,
    `| ${Array(width).fill('---').join(' | ')} |`,
    ...rows.slice(1).map((row) => `| ${pad(row).join(' | ')} |`)
  ];
  return lines.join('\n');
}

function convertCase(text, mode) {
  const value = String(text);
  if (mode === 'upper') return value.toUpperCase();
  if (mode === 'lower') return value.toLowerCase();
  if (mode === 'title') {
    return value.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }
  if (mode === 'sentence') {
    const lower = value.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return value;
}

function parseConvertRequest(text) {
  if (typeof text !== 'string' || text.length > 120000) return null;
  const attached = text.match(/--- Attached file: [^-]+---\n([\s\S]*?)\n--- End of attached file ---/);
  const body = attached ? attached[1] : null;
  const head = attached ? text.slice(0, attached.index) : text;
  let match = head.match(/^(?:csv to (?:markdown )?table|table from csv)[:\s]+([\s\S]+)$/i);
  if (match) return { action: 'csv-table', text: body || match[1].trim() };
  match = head.match(/^(?:format json|pretty json|json format)[:\s]+([\s\S]+)$/i);
  if (match) return { action: 'json', text: body || match[1].trim() };
  match = head.match(/^(uppercase|lowercase|title case|sentence case)[:\s]+([\s\S]+)$/i);
  if (match) {
    const mode = { uppercase: 'upper', lowercase: 'lower', 'title case': 'title', 'sentence case': 'sentence' }[match[1].toLowerCase()];
    return { action: 'case', mode, text: body || match[2].trim() };
  }
  return null;
}

module.exports = {
  textStats, extractiveSummary, parseTextRequest, formatStats,
  csvToMarkdown, convertCase, parseConvertRequest
};
