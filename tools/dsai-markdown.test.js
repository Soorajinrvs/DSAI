'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Extract the page's renderer between its markers and run it as-is,
// so the shipped code is what gets tested (web v53).
const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
const start = html.indexOf('/* markdown:start');
const end = html.indexOf('/* markdown:end */');
assert.ok(start > 0 && end > start, 'markdown renderer markers present');
const context = {};
vm.runInNewContext(
  html.slice(start, end) + '\nthis.renderMarkdown = renderMarkdown;', context);
const render = context.renderMarkdown;

test('markdown tables render as real tables (Perth shape)', () => {
  const out = render([
    '| Item | Number |', '| --- | ---: |',
    '| Perth population | 2,309,338 |', '| 15% of Perth | 346,401 |'
  ].join('\n'));
  assert.match(out, /<table>/);
  assert.match(out, /<th>Item<\/th>/);
  assert.match(out, /<td>2,309,338<\/td>/);
});

test('markdown headings, bold, lists, code and links', () => {
  const out = render(
    '# Title\n\nSome **bold** and `code` and [site](https://example.com).\n\n- one\n- two\n\n1. first\n2. second\n\n```\nconst x = 1 < 2;\n```');
  assert.match(out, /<h3>Title<\/h3>/);
  assert.match(out, /<strong>bold<\/strong>/);
  assert.match(out, /<code>code<\/code>/);
  assert.match(out, /<a href="https:\/\/example\.com"/);
  assert.match(out, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  assert.match(out, /<ol><li>first<\/li>/);
  assert.match(out, /const x = 1 &lt; 2;/);
});

test('markdown rendering is XSS-inert', () => {
  const out = render(
    '<script>alert(1)</script> <img src=x onerror=alert(2)> ' +
    '[click](javascript:alert(3)) **<b>bold</b>**');
  assert.doesNotMatch(out, /<script>/);
  assert.doesNotMatch(out, /<img/);
  assert.doesNotMatch(out, /href="javascript:/);
  assert.match(out, /&lt;script&gt;/);
});

test('plain text still reads plainly; page wires the renderer', () => {
  assert.equal(render('Hello there.'), '<p>Hello there.</p>');
  assert.match(html, /body\.innerHTML = renderMarkdown\(main\)/);
  assert.match(html, /role === "assistant" && !isError/);
});
