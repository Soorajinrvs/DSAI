'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { neededCapabilities, buildSystemMessage } = require('./dsai-intent');

const ALL = ['browser', 'search', 'outlook', 'files', 'office', 'system', 'cloud'];
const need = (text, enabled = ALL) =>
  neededCapabilities([{ role: 'user', content: text }], enabled);

test('plain chat needs no tools at all', () => {
  assert.deepEqual(need('hello'), []);
  assert.deepEqual(need('write a poem about the sea'), []);
  assert.deepEqual(need('explain photosynthesis simply'), []);
  assert.deepEqual(need('Reply with exactly: READY'), []);
});

test('task words load only the capabilities they call for', () => {
  assert.ok(need('play Shararat on YouTube').includes('browser'));
  assert.ok(need('check my LinkedIn').includes('browser'));
  assert.deepEqual(need('search for the latest news'), ['search']);
  assert.deepEqual(need('open my outlook inbox'), ['browser', 'outlook']);
  assert.deepEqual(need('list the approved folders'), ['files']);
  assert.deepEqual(need('edit the excel spreadsheet'), ['office']);
  assert.deepEqual(need('check the local RAM information'), ['system']);
  assert.deepEqual(need('ask gemini about this'), ['cloud']);
});

test('disabled capabilities are never loaded', () => {
  assert.deepEqual(need('play a song on YouTube', ['search']), []);
  assert.deepEqual(need('hello', []), []);
});

test('follow-ups inherit intent; tool history keeps tools', () => {
  const followUp = neededCapabilities([
    { role: 'user', content: 'open my outlook inbox' },
    { role: 'assistant', content: 'Shall I?' },
    { role: 'user', content: 'yes' }
  ], ALL);
  assert.ok(followUp.includes('outlook'));
  const midTask = neededCapabilities([
    { role: 'user', content: 'hello' },
    { role: 'tool', content: '{}' },
    { role: 'user', content: 'and then?' }
  ], ['files']);
  assert.deepEqual(midTask, ['files']);
});

test('plain-chat prompt is far smaller than the full prompt', () => {
  const plain = buildSystemMessage([]);
  const full = buildSystemMessage(ALL);
  assert.ok(plain.length < 3200, `plain prompt ${plain.length} chars`);
  assert.ok(full.length > plain.length + 1500,
    `full ${full.length} vs plain ${plain.length}`);
  assert.doesNotMatch(plain, /Outlook|Excel|DuckDuckGo|browser_snapshot/);
  assert.match(buildSystemMessage(['browser']), /browser_snapshot/);
  assert.match(plain, /You are DSAI Ultra/);
});

test('web chat gates tools by intent before loading MCP (v52)', () => {
  const web = fs.readFileSync(path.join(__dirname, 'dsai-web.js'), 'utf8');
  assert.match(web, /require\('\.\/dsai-intent'\)/);
  assert.match(web, /intent\.neededCapabilities\(job\.messages, job\.capabilities\)/);
  assert.doesNotMatch(web, /getTools\(job\.capabilities\)/);
  const instantAt = web.indexOf('instant.instantAnswer(latestRequest)');
  const loadAt = web.indexOf('await loadTools()');
  assert.ok(instantAt > 0 && loadAt > instantAt,
    'deterministic answers run before MCP tool loading');
});
