'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const exporter = require('./dsai-export');

test('csv cells quote commas, quotes and newlines (v683)', () => {
  assert.equal(exporter.csvCell('milk'), 'milk');
  assert.equal(exporter.csvCell('milk, eggs'), '"milk, eggs"');
  assert.equal(exporter.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(exporter.csvCell(null), '');
});

test('formula-like labels are neutralised, never executed (v683)', () => {
  assert.equal(exporter.csvCell('=2+2'), "'=2+2");
  assert.equal(exporter.csvCell('@SUM(A1:A9)'), "'@SUM(A1:A9)");
  assert.equal(exporter.csvCell('-5'), "'-5");
});

test('expenses and items export with headers (v683)', () => {
  const csv = exporter.expensesCsv([
    { date: '2026-12-26', label: 'lunch, with team', amount: 12.5 }
  ]);
  assert.match(csv, /^date,label,amount\r\n2026-12-26,"lunch, with team",12\.50\r\n$/);
  const items = exporter.itemsCsv([
    { kind: 'todo', text: 'buy milk', qty: null, due: '2026-12-27', done: false }
  ]);
  assert.match(items, /^kind,text,quantity,due,done\r\ntodo,buy milk,,2026-12-27,no\r\n$/);
  assert.match(exporter.expensesCsv([]), /^date,label,amount\r\n$/);
});

test('export phrasings parse, chat does not hijack (v683)', () => {
  assert.deepEqual(exporter.parseExportRequest('export my expenses as csv'),
    { kind: 'expenses' });
  assert.deepEqual(exporter.parseExportRequest('download my todo list as a spreadsheet'),
    { kind: 'items' });
  assert.deepEqual(exporter.parseExportRequest('download my todos as excel'),
    { kind: 'items' });
  assert.equal(exporter.parseExportRequest('how do I export a csv from Excel'), null);
});
