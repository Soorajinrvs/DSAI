'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const journal = require('./dsai-journal');

test('journal entries save and list (v112)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-journal-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(journal.parseJournalRequest('journal: a good day'),
    { action: 'add', text: 'a good day' });
  journal.addEntry(dir, 'a good day');
  assert.match(journal.formatRecent(journal.loadJournal(dir)), /a good day/);
});

test('journal does not hijack book talk (v117 audit)', () => {
  assert.equal(journal.parseJournalRequest('dear diary of a wimpy kid reviews'), null);
});
