'use strict';

// Unit tests for offline project retrieval (tools/dsai-retrieval.js).
// Pure local file tests in a temp folder; no model, no Gemini, no
// network, no real user data. Run with: node --test tools/dsai-retrieval.test.js
// (Do not run as part of a blind script run — review first, as with all tests.)

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const retrieval = require('./dsai-retrieval');

function tempProject(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-retrieval-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const full = path.join(dir, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
  return dir;
}

const EXAMPLE_FILES = {
  'NOTES.md': '# Example Project\n\nThe Example Store inventory is counted every Friday. The Friday count uses the stock sheet in the project folder.\n\n## Ordering\n\nOrder more stock when the Friday count is below 20 units.',
  'plan.md': '# Example Plan\n\nThe example launch has three steps: draft, review, and publish. Review happens on Thursday.',
  'data.csv': 'item,units\nExample Widget,42\nExample Gadget,17\n'
};

test('retrieval finds the passage about the Friday inventory count, offline', (t) => {
  const project = tempProject(t, EXAMPLE_FILES);
  const results = retrieval.retrieve(project, 'When is the Example Store inventory counted?', { roots: [os.tmpdir()] });
  assert.ok(results.length >= 1);
  assert.match(results[0].text, /Friday/);
  assert.ok(results[0].source.endsWith('NOTES.md'));
});

test('retrieval returns nothing useful for an unrelated query', (t) => {
  const project = tempProject(t, EXAMPLE_FILES);
  const results = retrieval.retrieve(project, 'zebra astronomy telescope', { roots: [os.tmpdir()] });
  assert.equal(results.length, 0);
});

test('the index is incremental: an unchanged file is not re-read, an edited file is', (t) => {
  const project = tempProject(t, EXAMPLE_FILES);
  const first = retrieval.buildOrUpdateIndex(project, { roots: [os.tmpdir()] });
  assert.equal(first.filesIndexed, 3);
  const second = retrieval.buildOrUpdateIndex(project, { roots: [os.tmpdir()] });
  assert.equal(second.updated, 0);
  fs.writeFileSync(path.join(project, 'plan.md'), '# Example Plan\n\nThe example launch now has four steps: draft, review, approve, and publish.\n');
  const third = retrieval.buildOrUpdateIndex(project, { roots: [os.tmpdir()] });
  assert.equal(third.updated, 1);
  const results = retrieval.retrieve(project, 'how many steps in the example launch', { roots: [os.tmpdir()] });
  assert.ok(results.some((r) => /four steps/.test(r.text)));
});

test('protected and binary files are never indexed', (t) => {
  const project = tempProject(t, {
    'NOTES.md': '# Example Project\n\nThe Friday count is below 20 units.',
    '.env': 'GEMINI_API_KEY=example-not-a-real-key',
    'notes.vault': 'fake vault content',
    'image.png': 'not really a png'
  });
  // Write a genuinely binary file (contains a null byte).
  fs.writeFileSync(path.join(project, 'binary.dat'), Buffer.from([0, 1, 2, 3]));
  const status = retrieval.getIndexStatus(project, { roots: [os.tmpdir()] });
  // getIndexStatus does not build; build first, then check the file list.
  retrieval.buildOrUpdateIndex(project, { roots: [os.tmpdir()] });
  const after = retrieval.getIndexStatus(project, { roots: [os.tmpdir()] });
  assert.equal(after.filesIndexed, 1); // Only NOTES.md: .env/.vault are protected, .png/.dat are not text files.
  const results = retrieval.retrieve(project, 'GEMINI_API_KEY', { roots: [os.tmpdir()] });
  assert.equal(results.length, 0);
});

test('retrieval rejects a project folder outside the approved roots', (t) => {
  const project = tempProject(t, EXAMPLE_FILES);
  assert.throws(
    () => retrieval.validateProjectRoot(project, [path.join(os.tmpdir(), 'dsai-not-approved-xyz')]),
    /outside the approved/
  );
});

test('retrieval output formats with a source file for the prompt', (t) => {
  const project = tempProject(t, EXAMPLE_FILES);
  const results = retrieval.retrieve(project, 'Friday count below 20 units', { roots: [os.tmpdir()] });
  assert.ok(results.length >= 1);
  const formatted = retrieval.formatRetrievedForPrompt(results);
  assert.match(formatted, /NOTES\.md/);
  assert.match(formatted, /20 units/);
  assert.equal(retrieval.formatRetrievedForPrompt([]), '');
});
