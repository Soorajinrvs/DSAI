'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  DEFAULT_PERSONA, MAX_PERSONALITY_LENGTH,
  normalizePersona, buildPersonaPrompt, loadPersona, savePersona, resetPersona,
  loadMemory, addMemoryNote, removeMemoryNote, clearMemory, detectMemoryCommand
} = require('./dsai-persona');

// 1. Defaults: off, tasteful, empty prompt.
assert.deepStrictEqual(normalizePersona(), { ...DEFAULT_PERSONA });
assert.strictEqual(normalizePersona(null).enabled, false);
assert.strictEqual(buildPersonaPrompt(), '');
assert.strictEqual(buildPersonaPrompt({ enabled: false, name: 'Example', relationship: 'girlfriend' }), '');

// 2. Girlfriend + romantic + confirmed: prompt carries name,
// relationship, intimacy, personality, and every guardrail.
const prompt = buildPersonaPrompt({
  enabled: true, name: 'Example', relationship: 'girlfriend',
  personality: 'Warm, witty, loves bad puns.', intimacy: 'romantic', adultConfirmed: true
});
assert.ok(prompt.includes('Example'), 'name in prompt');
assert.ok(prompt.includes('girlfriend'), 'relationship in prompt');
assert.ok(prompt.includes('romantic'), 'intimacy in prompt');
assert.ok(prompt.includes('bad puns'), 'personality in prompt');
assert.ok(/not a real person/i.test(prompt), 'clearly-an-AI guardrail');
assert.ok(/guilt-trip/i.test(prompt), 'no dependency-baiting guardrail');
assert.ok(/reset/i.test(prompt), 'easy reset guardrail');
assert.ok(/task mode always overrides/i.test(prompt), 'work overrides persona');

// 3. Adult with confirmation is permitted wording; without
// confirmation romantic AND adult both clamp to tasteful.
const adult = normalizePersona({ enabled: true, relationship: 'partner', intimacy: 'adult', adultConfirmed: true });
assert.strictEqual(adult.intimacy, 'adult');
assert.ok(/adult companionship/i.test(buildPersonaPrompt(adult)));
assert.strictEqual(normalizePersona({ enabled: true, intimacy: 'adult' }).intimacy, 'tasteful');
assert.strictEqual(normalizePersona({ enabled: true, intimacy: 'romantic', adultConfirmed: 'yes' }).intimacy, 'tasteful');
assert.ok(!/adult companionship/i.test(buildPersonaPrompt({ enabled: true, intimacy: 'adult' })));

// 4. Invalid values clamp deterministically, never throw.
const clamped = normalizePersona({ enabled: true, relationship: 'soulmate', intimacy: 'wild', name: 42 });
assert.strictEqual(clamped.relationship, 'assistant');
assert.strictEqual(clamped.intimacy, 'tasteful');
assert.strictEqual(clamped.name, '');
assert.strictEqual(normalizePersona('garbage').enabled, false);

// 5. Personality is capped and control characters are stripped.
const long = normalizePersona({ personality: 'x'.repeat(MAX_PERSONALITY_LENGTH + 200) });
assert.strictEqual(long.personality.length, MAX_PERSONALITY_LENGTH);
const cleaned = normalizePersona({ name: 'Ex\u0007ample\u001b', personality: 'calm\u0000kind' });
assert.strictEqual(cleaned.name, 'Example');
assert.strictEqual(cleaned.personality, 'calmkind');

// 6. Save / load / reset round-trip in a temp dir; corrupt file and
// missing file both fall back to defaults.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-persona-test-'));
try {
  assert.deepStrictEqual(loadPersona(dir), { ...DEFAULT_PERSONA }, 'missing file => defaults');
  const saved = savePersona(dir, {
    enabled: true, name: 'Example', relationship: 'friend',
    personality: 'Dry humour.', intimacy: 'tasteful', voice: 'warm', avatar: 'example.png'
  });
  assert.deepStrictEqual(loadPersona(dir), saved, 'round-trip');
  assert.ok(!fs.existsSync(path.join(dir, 'persona.json.tmp')), 'no tmp file left behind');
  fs.writeFileSync(path.join(dir, 'persona.json'), '{not json', 'utf8');
  assert.deepStrictEqual(loadPersona(dir), { ...DEFAULT_PERSONA }, 'corrupt file => defaults');
  savePersona(dir, { enabled: true, name: 'Example' });
  assert.deepStrictEqual(resetPersona(dir), { ...DEFAULT_PERSONA });
  assert.ok(!fs.existsSync(path.join(dir, 'persona.json')), 'reset deletes the file');
  assert.deepStrictEqual(resetPersona(dir), { ...DEFAULT_PERSONA }, 'reset is idempotent');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

// Relationship memory (web v37).
assert.deepStrictEqual(detectMemoryCommand('remember that my dog is called Rex'),
  { action: 'remember', text: 'my dog is called Rex' });
assert.deepStrictEqual(detectMemoryCommand('Please remember my tea order is flat white.'),
  { action: 'remember', text: 'my tea order is flat white' });
assert.deepStrictEqual(detectMemoryCommand('forget about my dog'),
  { action: 'forget', text: 'my dog' });
assert.strictEqual(detectMemoryCommand('what do you remember about me?'), null);
assert.strictEqual(detectMemoryCommand(''), null);

const memDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-persona-memory-test-'));
try {
  assert.deepStrictEqual(loadMemory(memDir), []);
  const first = addMemoryNote(memDir, 'my dog is called Rex');
  assert.strictEqual(first.notes.length, 1);
  const dupe = addMemoryNote(memDir, 'My dog is called Rex');
  assert.strictEqual(dupe.duplicate, true);
  assert.strictEqual(dupe.notes.length, 1, 'duplicates are not stored twice');
  addMemoryNote(memDir, 'I take my tea with no sugar');
  assert.strictEqual(loadMemory(memDir).length, 2);
  const prompt = buildPersonaPrompt(
    { enabled: true, name: 'Example', relationship: 'friend' }, loadMemory(memDir));
  assert.match(prompt, /my dog is called Rex/);
  assert.match(prompt, /stored only on this computer/);
  assert.doesNotMatch(buildPersonaPrompt({ enabled: false }, loadMemory(memDir)), /Rex/,
    'memory never leaks into a disabled persona');
  const removed = removeMemoryNote(memDir, 'my dog');
  assert.strictEqual(removed.removed.length, 1);
  assert.strictEqual(loadMemory(memDir).length, 1);
  assert.strictEqual(removeMemoryNote(memDir, 'nothing matching').removed.length, 0);
  clearMemory(memDir);
  assert.deepStrictEqual(loadMemory(memDir), []);
  clearMemory(memDir); // idempotent
} finally {
  fs.rmSync(memDir, { recursive: true, force: true });
}

console.log('dsai-persona: all checks passed');

// Memory commands do not hijack ordinary chat (v681)
{
  const persona = require('./dsai-persona');
  assert.equal(persona.detectMemoryCommand('remember to buy milk'), null);
  assert.equal(persona.detectMemoryCommand('remember when we went to Perth?'), null);
  assert.equal(persona.detectMemoryCommand('forget it'), null);
  assert.equal(persona.detectMemoryCommand('forget about it, tell me a joke'), null);
  assert.deepEqual(persona.detectMemoryCommand('forget everything'), { action: 'forget-all' });
  assert.equal(persona.detectMemoryCommand('remember that my dog is called Rex').action, 'remember');
  const notes = [{ id: '1', text: 'my dog is called Rex' }];
  for (const q of ["what's my dog called?", "what is my dog's name?", 'what is my dog?']) {
    assert.equal(persona.answerRecall(notes, persona.detectRecallQuestion(q)), 'Your dog is Rex.');
  }
}
