'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  createOfficeService,
  normalizeData,
  normalizeSheetName,
  validateCellAddress,
  validateDataRange
} = require('./office-mcp');

test('Office tools restrict paths and back up existing documents before edits', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-office-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-office-outside-'));
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });
  const documentPath = path.join(root, 'report.docx');
  const outsidePath = path.join(outside, 'outside.docx');
  fs.writeFileSync(documentPath, 'original');
  fs.writeFileSync(outsidePath, 'outside');
  const workerCalls = [];
  const service = createOfficeService({
    roots: [root],
    runWorker: (payload) => {
      workerCalls.push(payload);
      return { path: payload.path, edited: true };
    }
  });

  const result = JSON.parse(service.callTool('replace_word_document_text', {
    path: documentPath,
    text: 'replacement'
  }));
  assert.equal(fs.readFileSync(result.backup, 'utf8'), 'original');
  assert.equal(workerCalls[0].action, 'replace_word_document_text');
  assert.equal(workerCalls[0].text, 'replacement');
  assert.throws(
    () => service.callTool('read_word_document', { path: outsidePath }),
    /outside the approved sync folders/
  );
  assert.throws(
    () => service.callTool('create_word_document', { path: documentPath, text: 'duplicate' }),
    /already exists/
  );
});

test('Excel helper validation bounds cells and rejects formula-like values', () => {
  assert.deepEqual(normalizeData([['header', 5], ['row', null]]), [
    ['header', 5],
    ['row', null]
  ]);
  assert.throws(() => normalizeData([['=HYPERLINK("https://example.invalid")']]), /Formula-like/);
  assert.throws(() => normalizeSheetName('invalid/name', 'Sheet1'), /sheetName/);
  assert.equal(normalizeSheetName(undefined, 'DSAI'), 'DSAI');
  assert.equal(validateCellAddress('b2'), 'B2');
  assert.throws(() => validateCellAddress('XFE1'), /bounds/);
  assert.throws(() => validateDataRange('XFD1', [['one', 'two']]), /data range/);
});
