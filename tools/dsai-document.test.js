'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { extractDocument } = require('./dsai-document');

/* Minimal zip writer (deflate) so fixtures need no binary files. */
function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, content] of Object.entries(entries)) {
    const nameBuffer = Buffer.from(name, 'utf8');
    const data = Buffer.from(content, 'utf8');
    const compressed = zlib.deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuffer.length, 26);
    locals.push(local, nameBuffer, compressed);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuffer);
    offset += 30 + nameBuffer.length + compressed.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(entries).length, 8);
  eocd.writeUInt16LE(Object.keys(entries).length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, eocd]);
}

test('docx text extracted locally, entities decoded (v681)', () => {
  const buffer = zip({
    'word/document.xml': '<w:document><w:body>' +
      '<w:p><w:r><w:t>Hello &amp; welcome</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t>Second</w:t></w:r><w:r><w:t> paragraph</w:t></w:r></w:p>' +
      '</w:body></w:document>'
  });
  assert.deepEqual(extractDocument('letter.docx', buffer),
    { kind: 'docx', text: 'Hello & welcome\nSecond paragraph' });
});

test('xlsx cells extracted with shared strings (v681)', () => {
  const buffer = zip({
    'xl/sharedStrings.xml': '<sst><si><t>Item</t></si><si><t>Apples</t></si></sst>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData>' +
      '<row><c t="s"><v>0</v></c><c><v>42</v></c></row>' +
      '<row><c t="s"><v>1</v></c><c t="inlineStr"><is><t>fresh</t></is></c></row>' +
      '</sheetData></worksheet>'
  });
  assert.equal(extractDocument('stock.xlsx', buffer).text, 'Item\t42\nApples\tfresh');
});

test('corrupt or wrong-type documents fail plainly (v681)', () => {
  assert.throws(() => extractDocument('x.docx', Buffer.from('not a zip, just text......')),
    /Not a valid document/);
  assert.throws(() => extractDocument('x.pdf', Buffer.alloc(64)), /Only .docx and .xlsx/);
  assert.throws(() => extractDocument('x.docx', zip({ 'other.xml': '<x/>' })),
    /does not look like a Word/);
});

test('web chat wires document attach (v681)', () => {
  const web = fs.readFileSync(path.join(__dirname, 'dsai-web.js'), 'utf8');
  const page = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
  assert.match(web, /\/api\/extract-document/);
  assert.match(page, /\.docx,\.xlsx/);
});
