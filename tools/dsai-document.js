'use strict';

/*
 * Local Word/Excel reading (web v681, BACKLOG 23).
 *
 * .docx and .xlsx are zip archives of XML. Reading them needs no
 * Microsoft Office install and no network — important on the
 * modest, licence-free PCs DSAI is built for. This extractor is
 * deliberately small and defensive: entry-count and inflated-size
 * caps (zip bombs), no path handling at all (entries are read by
 * exact name from memory, never written to disk), and text caps
 * so a huge document cannot flood the model's context.
 */

const zlib = require('node:zlib');

const MAX_ENTRIES = 512;
const MAX_ENTRY_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_BYTES = 24 * 1024 * 1024;
const MAX_TEXT_CHARS = 30000;
const MAX_ROWS = 200;
const MAX_COLUMNS = 20;

function readZipEntries(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new Error('Not a valid document file.');
  }
  // Find the End Of Central Directory record (scan the tail).
  let eocd = -1;
  const scanFrom = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= scanFrom; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a valid document file.');
  const count = buffer.readUInt16LE(eocd + 10);
  if (count > MAX_ENTRIES) throw new Error('Document has too many parts to read safely.');
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = new Map();
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (offset + 46 > buffer.length ||
        buffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error('Document archive is damaged.');
    }
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const size = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;
    if (size > MAX_ENTRY_BYTES) continue;
    total += size;
    if (total > MAX_TOTAL_BYTES) {
      throw new Error('Document is too large to read safely.');
    }
    if (localOffset + 30 > buffer.length ||
        buffer.readUInt32LE(localOffset) !== 0x04034b50) continue;
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const data = buffer.subarray(dataStart, dataStart + compressedSize);
    try {
      const inflated = method === 0 ? Buffer.from(data)
        : method === 8 ? zlib.inflateRawSync(data, { maxOutputLength: MAX_ENTRY_BYTES })
        : null;
      if (inflated) entries.set(name, inflated);
    } catch { /* skip unreadable part */ }
  }
  return entries;
}

function decodeXml(text) {
  return String(text)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, '&');
}

function capText(text) {
  const clean = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return clean.length > MAX_TEXT_CHARS
    ? clean.slice(0, MAX_TEXT_CHARS) + '\n…[document truncated]'
    : clean;
}

function extractDocx(buffer) {
  const entries = readZipEntries(buffer);
  const document = entries.get('word/document.xml');
  if (!document) throw new Error('That does not look like a Word .docx document.');
  const xml = document.toString('utf8');
  const paragraphs = xml.split(/<w:p[\s>]/).slice(1).map((paragraph) => {
    const withBreaks = paragraph
      .replace(/<w:tab\s*\/>/g, '\t')
      .replace(/<w:br\s*\/>/g, '\n');
    const runs = [...withBreaks.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
      .map((match) => decodeXml(match[1]));
    // Preserve tabs/breaks that sat between runs, approximately.
    return runs.join('').trim();
  }).filter(Boolean);
  return capText(paragraphs.join('\n'));
}

function extractXlsx(buffer) {
  const entries = readZipEntries(buffer);
  const shared = [];
  const sharedXml = entries.get('xl/sharedStrings.xml');
  if (sharedXml) {
    for (const item of sharedXml.toString('utf8').split(/<si>/).slice(1)) {
      const runs = [...item.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
        .map((match) => decodeXml(match[1]));
      shared.push(runs.join(''));
    }
  }
  const sheetName = [...entries.keys()]
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
    .sort()[0];
  if (!sheetName) throw new Error('That does not look like an Excel .xlsx workbook.');
  const xml = entries.get(sheetName).toString('utf8');
  const rows = [];
  for (const rowMatch of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    if (rows.length >= MAX_ROWS) break;
    const cells = [];
    for (const cellMatch of rowMatch[1].matchAll(/<c(?:\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      if (cells.length >= MAX_COLUMNS) break;
      const cellTag = cellMatch[0];
      const inner = cellMatch[1] || '';
      const type = (cellTag.match(/\bt="([^"]+)"/) || [])[1] || 'n';
      let value = '';
      if (type === 'inlineStr') {
        value = [...inner.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
          .map((match) => decodeXml(match[1])).join('');
      } else {
        const raw = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (raw !== undefined) {
          value = type === 's' ? (shared[Number(raw)] || '') : decodeXml(raw);
        }
      }
      cells.push(String(value).replace(/\s+/g, ' ').trim().slice(0, 500));
    }
    if (cells.some(Boolean)) rows.push(cells.join('\t'));
  }
  return capText(rows.join('\n'));
}

/* Returns { kind: 'docx'|'xlsx', text } or throws with a plain
   message the chat can show as-is. */
function extractDocument(fileName, buffer) {
  const name = String(fileName || '').toLowerCase();
  if (name.endsWith('.docx')) return { kind: 'docx', text: extractDocx(buffer) };
  if (name.endsWith('.xlsx')) return { kind: 'xlsx', text: extractXlsx(buffer) };
  throw new Error('Only .docx and .xlsx documents can be read this way.');
}

module.exports = { extractDocument, extractDocx, extractXlsx, readZipEntries, MAX_TEXT_CHARS };
