'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const pets = require('./dsai-pets');

test('pet care log (v130)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-pets-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.deepEqual(pets.parsePetRequest('fed the dog'),
    { action: 'log', verb: 'fed', pet: 'dog' });
  assert.equal(pets.parsePetRequest('walked 8000 steps'), null);
  const events = pets.logPet(dir, 'dog', 'fed');
  assert.match(pets.formatPets(events), /dog fed: just now/);
});
