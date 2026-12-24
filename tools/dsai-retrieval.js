'use strict';

/*
 * DSAI Ultra — offline project retrieval (BACKLOG 13.2 / item 26).
 *
 * Local-only document search over ONE project folder, so file knowledge
 * compounds with chat lessons (tools/dsai-learning.js) instead of living
 * only in the model prompt. Works fully offline: no network, no cloud
 * call, no embedding download, no new model.
 *
 * How it works (deliberately boring, deterministic, and fast on CPU):
 *   - The index lives INSIDE the project folder, at
 *     <project>/.dsai/index/index.json. Project folders live outside the
 *     repo (for example under Documents\DSAI Projects), and `.dsai/` is
 *     gitignored, so index data never lands in the public repo.
 *   - Files are read only inside an approved root (the same
 *     resolveApprovedPath / isProtectedFile rules as
 *     tools/filesystem-mcp.js). Credential, secret, vault, and binary
 *     files are never indexed. Only supported text extensions are read.
 *   - Text is split into ~800-character chunks (paragraph/sentence
 *     boundaries, small overlap). Each chunk stores its source path,
 *     character offset, and term counts.
 *   - Retrieval is keyword scoring with TF-IDF weighting computed at
 *     query time from the index itself — no embeddings, no model call.
 *     A chunk scores for matching the request's keywords, for matching
 *     the file name, and for being a heading. Top chunks are returned
 *     inside a token budget, with their source paths, so the model can
 *     cite them and the user can check them.
 *   - Incremental: a file is only re-read when its size or modified
 *     time changed since the last index. Unchanged files keep their
 *     chunks. Stale entries (deleted files) are dropped on rebuild.
 *
 * Limits (all bounded, so indexing cannot fill a disk or a prompt):
 *   MAX_FILES 500, MAX_CHUNKS_PER_FILE 200, MAX_TOTAL_CHUNKS 5000,
 *   MAX_FILE_BYTES 2 MiB, chunk ~800 chars. Retrieval returns at most
 *   5 chunks inside an 800-token budget by default.
 *
 * If the local triage model (see tools/dsai-learning.js triageTask) is
 * ever a separate small GGUF, it can call retrieve() the same way the
 * web chat does; nothing here depends on which model is running.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { isProtectedFile, resolveApprovedPath, loadAllowedRoots } = require('./filesystem-mcp');

const INDEX_VERSION = 1;
const INDEX_DIR_NAME = '.dsai';
const INDEX_FILE_NAME = 'index.json';
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_FILES = 500;
const MAX_CHUNKS_PER_FILE = 200;
const MAX_TOTAL_CHUNKS = 5000;
const CHUNK_CHARS = 800;
const CHUNK_OVERLAP_CHARS = 100;
const DEFAULT_MAX_CHUNKS = 5;
const DEFAULT_BUDGET_TOKENS = 800;
const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.markdown', '.csv', '.json', '.yaml', '.yml', '.xml',
  '.html', '.htm', '.css', '.js', '.ts', '.jsx', '.tsx', '.py', '.ps1',
  '.log', '.rtf', '.ini', '.toml', '.sql'
]);
// Directories never walked, even inside an approved project folder.
const SKIP_DIRECTORIES = new Set([
  '.dsai', '.git', 'node_modules', '__pycache__', '.venv', 'venv',
  '.continue', 'runtime'
]);

function approxTokens(text) {
  if (typeof text !== 'string' || !text) return 0;
  return Math.ceil(text.length / 4);
}

function normaliseText(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function tokenize(text) {
  const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'you', 'please', 'what', 'how', 'when', 'then', 'have', 'does', 'will', 'can', 'use', 'used', 'using', 'are', 'was', 'were', 'been', 'being', 'also', 'more', 'most', 'such', 'than', 'then']);
  return normaliseText(text).split(' ').filter((w) => w.length > 2 && !stop.has(w));
}

function indexDirForProject(projectRoot) {
  return path.join(projectRoot, INDEX_DIR_NAME, 'index');
}

function indexFileForProject(projectRoot) {
  return path.join(indexDirForProject(projectRoot), INDEX_FILE_NAME);
}

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

// Validate that a project folder is inside an approved root. Throws with
// a plain message otherwise. The web chat calls this before any indexing.
function validateProjectRoot(projectRoot, roots) {
  const allowed = Array.isArray(roots) ? roots : loadAllowedRoots();
  if (typeof projectRoot !== 'string' || !path.isAbsolute(projectRoot)) {
    throw new Error('Provide an absolute project folder path inside an approved folder.');
  }
  const { target } = resolveApprovedPath(projectRoot, allowed, {
    mustExist: true, expectedType: 'directory'
  });
  return target;
}

function isIndexableFile(filePath, stats) {
  if (!stats.isFile()) return false;
  if (stats.size > MAX_FILE_BYTES) return false;
  if (isProtectedFile(filePath)) return false;
  if (!TEXT_EXTENSIONS.has(path.extname(filePath).toLowerCase())) return false;
  return true;
}

function walkProject(projectRoot, maxFiles = MAX_FILES) {
  const files = [];
  const queue = [projectRoot];
  while (queue.length && files.length < maxFiles) {
    const dir = queue.shift();
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue; // Unreadable folder: skip it, do not fail the whole index.
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (files.length >= maxFiles) break;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRECTORIES.has(entry.name.toLowerCase())) continue;
        queue.push(full);
      } else if (entry.isFile()) {
        files.push(full);
      }
    }
  }
  return files;
}

// Split text into chunks at paragraph / sentence boundaries where
// possible, each at most CHUNK_CHARS, with a small overlap so a fact
// split across a boundary still appears whole in one chunk.
function chunkText(text, sourcePath) {
  const chunks = [];
  const paragraphs = String(text).split(/\n\s*\n/).filter((p) => p.trim());
  let buffer = '';
  let bufferStart = 0;
  let offset = 0;
  const flush = () => {
    if (!buffer.trim()) return;
    chunks.push({ text: buffer.trim(), offset: bufferStart });
    buffer = '';
  };
  for (const para of paragraphs) {
    const start = text.indexOf(para, offset);
    if (buffer && buffer.length + para.length + 2 > CHUNK_CHARS) {
      flush();
      // Overlap: carry the tail of the previous chunk forward.
      const tail = chunks.length ? chunks[chunks.length - 1].text.slice(-CHUNK_OVERLAP_CHARS) : '';
      buffer = tail ? `${tail}\n${para}` : para;
      bufferStart = start - (tail ? CHUNK_OVERLAP_CHARS : 0);
    } else {
      if (!buffer) bufferStart = start;
      buffer = buffer ? `${buffer}\n\n${para}` : para;
    }
    offset = start + para.length;
    if (chunks.length >= MAX_CHUNKS_PER_FILE) break;
  }
  flush();
  return chunks.slice(0, MAX_CHUNKS_PER_FILE).map((chunk) => {
    const terms = {};
    for (const word of tokenize(chunk.text)) terms[word] = (terms[word] || 0) + 1;
    return {
      source: sourcePath,
      offset: chunk.offset,
      text: chunk.text,
      terms,
      heading: /^#{1,3}\s/.test(chunk.text) || /^[A-Z][A-Za-z ]{2,60}:?\s*$/.test(chunk.text.split('\n')[0] || '')
    };
  });
}

function emptyIndex(projectRoot) {
  return {
    version: INDEX_VERSION, project: projectRoot, updatedAt: new Date().toISOString(),
    files: {}, chunks: []
  };
}

function loadIndex(projectRoot) {
  try {
    const parsed = JSON.parse(fs.readFileSync(indexFileForProject(projectRoot), 'utf8'));
    if (!parsed || parsed.version !== INDEX_VERSION || !parsed.files || !Array.isArray(parsed.chunks)) {
      return emptyIndex(projectRoot);
    }
    return parsed;
  } catch {
    return emptyIndex(projectRoot);
  }
}

function saveIndex(projectRoot, index) {
  const dir = indexDirForProject(projectRoot);
  fs.mkdirSync(dir, { recursive: true });
  const file = indexFileForProject(projectRoot);
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(index)}\n`, 'utf8');
  fs.renameSync(tmp, file);
  return index;
}

// Build or incrementally update the index for one project folder.
// Returns { filesIndexed, chunks, updated, skipped, totalChunks }.
// Never throws for a single bad file — that file is skipped and counted.
function buildOrUpdateIndex(projectRoot, overrides = {}) {
  const root = validateProjectRoot(projectRoot, overrides.roots);
  const index = loadIndex(root);
  const now = new Date().toISOString();
  const seen = new Set();
  let updated = 0;
  let skipped = 0;
  const allFiles = walkProject(root, overrides.maxFiles || MAX_FILES);
  const newChunks = [];

  for (const filePath of allFiles) {
    seen.add(filePath);
    let stats;
    try { stats = fs.statSync(filePath); } catch { skipped++; continue; }
    if (!isIndexableFile(filePath, stats)) { skipped++; continue; }
    const meta = index.files[filePath];
    if (meta && meta.mtimeMs === stats.mtimeMs && meta.size === stats.size) {
      // Unchanged: keep the stored chunks for this file.
      for (const chunk of index.chunks) {
        if (chunk.source === filePath) newChunks.push(chunk);
      }
      continue;
    }
    let text;
    try {
      const buffer = fs.readFileSync(filePath);
      if (buffer.includes(0)) { skipped++; continue; } // Binary: skip.
      text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch { skipped++; continue; }
    const chunks = chunkText(text, filePath);
    index.files[filePath] = {
      mtimeMs: stats.mtimeMs, size: stats.size, hash: sha256(text),
      chunks: chunks.length, updatedAt: now
    };
    newChunks.push(...chunks);
    updated++;
    if (newChunks.length >= MAX_TOTAL_CHUNKS) break;
  }

  // Drop entries for files that no longer exist on disk. (Do not drop a
  // file merely because indexing stopped early at the chunk cap — it may
  // still be on disk and its old chunks are kept until the next rebuild.)
  for (const filePath of Object.keys(index.files)) {
    if (!fs.existsSync(filePath)) delete index.files[filePath];
  }
  index.chunks = newChunks.slice(0, MAX_TOTAL_CHUNKS);
  index.updatedAt = now;
  saveIndex(root, index);
  return {
    filesIndexed: Object.keys(index.files).length,
    chunks: index.chunks.length,
    updated, skipped, totalChunks: index.chunks.length, updatedAt: now
  };
}

function getIndexStatus(projectRoot, overrides = {}) {
  const root = validateProjectRoot(projectRoot, overrides.roots);
  const index = loadIndex(root);
  return {
    project: root,
    version: index.version,
    updatedAt: index.updatedAt,
    filesIndexed: Object.keys(index.files).length,
    chunks: index.chunks.length,
    indexFile: indexFileForProject(root)
  };
}

function forceReindex(projectRoot, overrides = {}) {
  const root = validateProjectRoot(projectRoot, overrides.roots);
  try { fs.rmSync(indexDirForProject(root), { recursive: true, force: true }); } catch { /* nothing to remove */ }
  return buildOrUpdateIndex(root, overrides);
}

// Score one chunk against the query terms, TF-IDF style. IDF is computed
// from the index itself (how many chunks contain the term), so common
// words count for little and rare, specific words count for a lot.
function scoreChunk(chunk, queryTerms, docFreq, totalChunks) {
  let score = 0;
  for (const term of queryTerms) {
    const tf = chunk.terms[term] || 0;
    if (!tf) continue;
    const df = docFreq[term] || 1;
    const idf = Math.log(1 + totalChunks / df);
    score += tf * idf;
  }
  if (!score) return 0;
  if (chunk.heading) score *= 1.25;
  const fileName = path.basename(chunk.source).toLowerCase();
  for (const term of queryTerms) {
    if (fileName.includes(term)) score += 1;
  }
  return score;
}

function retrieve(projectRoot, query, overrides = {}) {
  const root = validateProjectRoot(projectRoot, overrides.roots);
  // Incremental update first, so a file edited since the last task is
  // searchable in this one. Updating is cheap for unchanged files.
  buildOrUpdateIndex(root, overrides);
  const index = loadIndex(root);
  const queryTerms = [...new Set(tokenize(query || ''))];
  if (!queryTerms.length || !index.chunks.length) return [];
  const docFreq = {};
  for (const chunk of index.chunks) {
    for (const term of Object.keys(chunk.terms)) docFreq[term] = (docFreq[term] || 0) + 1;
  }
  const maxChunks = overrides.maxChunks || DEFAULT_MAX_CHUNKS;
  const budgetTokens = overrides.budgetTokens || DEFAULT_BUDGET_TOKENS;
  const scored = index.chunks
    .map((chunk) => ({ chunk, score: scoreChunk(chunk, queryTerms, docFreq, index.chunks.length) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
  const picked = [];
  let tokens = 0;
  for (const { chunk, score } of scored) {
    if (picked.length >= maxChunks) break;
    const cost = approxTokens(chunk.text) + 16;
    if (tokens + cost > budgetTokens) break;
    picked.push({ source: chunk.source, offset: chunk.offset, text: chunk.text, score: Math.round(score * 100) / 100 });
    tokens += cost;
  }
  return picked;
}

function formatRetrievedForPrompt(chunks) {
  if (!chunks.length) return '';
  return 'Relevant passages from the project files (local index). Cite them inline as [1], [2] matching the numbers below, and check the source file before quoting a fact:\n' +
    chunks.map((c, i) => `[${i + 1}] (${path.basename(c.source)}) ${c.text}`).join('\n');
}

module.exports = {
  INDEX_VERSION,
  MAX_FILES,
  MAX_TOTAL_CHUNKS,
  DEFAULT_MAX_CHUNKS,
  DEFAULT_BUDGET_TOKENS,
  indexDirForProject,
  indexFileForProject,
  validateProjectRoot,
  buildOrUpdateIndex,
  getIndexStatus,
  forceReindex,
  retrieve,
  formatRetrievedForPrompt,
  chunkText,
  tokenize,
  approxTokens
};
