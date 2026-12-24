'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const text = require('./dsai-text');

test('stats are exact', () => {
  const stats = text.textStats('One two three. Four five!');
  assert.equal(stats.words, 5);
  assert.equal(stats.sentences, 2);
  assert.match(text.formatStats(stats), /\*\*5 words\*\*/);
});

test('extractive summary keeps original sentences in order', () => {
  const body = [
    'Cats are independent animals that sleep for long hours each day.',
    'Dogs need daily walks and plenty of attention from their owners.',
    'Cats groom themselves carefully and cats rarely need baths at all.',
    'Fish live in water and need a clean tank with a good filter.',
    'Many people keep cats because cats fit small homes very well.'
  ].join(' ');
  const summary = text.extractiveSummary(body, 2);
  assert.ok(body.includes(summary.split('. ')[0].replace(/\.$/, '') + '.') ||
    body.includes(summary));
  assert.match(summary, /[Cc]ats/);
  assert.equal(text.extractiveSummary('Too short.'), null);
});

test('parse: count/summary/attached, chat not hijacked', () => {
  assert.equal(text.parseTextRequest('word count: one two three').action, 'count');
  assert.equal(text.parseTextRequest('summarise this: ' + 'Long text here. '.repeat(10)).action, 'summary');
  const attached = 'summarise this\n--- Attached file: notes.txt ---\n' +
    'Alpha beta gamma delta. '.repeat(6) + '\n--- End of attached file ---';
  const parsed = text.parseTextRequest(attached);
  assert.equal(parsed.action, 'summary');
  assert.match(parsed.text, /Alpha/);
  assert.equal(text.parseTextRequest('summarise the history of Rome'), null);
  assert.equal(text.parseTextRequest('how many words are in the dictionary?'), null);
});

test('converters: CSV table, case, JSON parse (v87)', () => {
  const table = text.csvToMarkdown('name,age\nAda,36\nBo,4');
  assert.match(table, /\| name \| age \|/);
  assert.match(table, /\| Ada \| 36 \|/);
  assert.equal(text.csvToMarkdown('only-one-row'), null);
  assert.equal(text.convertCase('hello WORLD', 'title'), 'Hello World');
  assert.equal(text.convertCase('HELLO', 'lower'), 'hello');
  assert.deepEqual(text.parseConvertRequest('uppercase: hello'),
    { action: 'case', mode: 'upper', text: 'hello' });
  assert.equal(text.parseConvertRequest('format json: {"a":1}').action, 'json');
});
