'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mp = require('./dsai-multipart');
const persona = require('./dsai-persona');

const PERTH = "What is Perth's population from Wikipedia? Calculate 15% of it, rounded to the nearest whole person. What is Fremantle's population? Which is bigger, Perth or Fremantle? Finish with a table of the three numbers: Perth population, 15% of Perth, and Fremantle population.";

test('Perth task: multipart, adaptive budget, plan', () => {
  const d = mp.detectMultipart(PERTH);
  assert.equal(d.isMultipart, true);
  assert.ok(d.parts.length >= 4);
  const b = mp.planBudget(PERTH);
  assert.ok(b.maxRounds > 8 && b.maxCalls > 12, JSON.stringify(b));
  assert.match(mp.planText(PERTH), /complete EVERY part/);
  const simple = mp.planBudget('hello');
  assert.equal(simple.maxRounds, 8);
});

test('Perth task: parse, extract, calculate, table', () => {
  const task = mp.parsePopulationTask(PERTH);
  assert.deepEqual(task.places, ['Perth', 'Fremantle']);
  assert.equal(task.percent, 15);
  assert.equal(task.wantsTable, true);
  assert.equal(mp.extractPopulation('Population (2021 census) 2,309,338'), 2309338);
  assert.equal(mp.extractPopulation('Fremantle population of 31,997 residents'), 31997);
  assert.equal(mp.percentOf(2309338, 15), 346401);
  const ans = mp.formatPopulationAnswer(task, { Perth: 2309338, Fremantle: 31997 });
  assert.match(ans, /Perth is bigger/);
  assert.match(ans, /\| Perth population \| 2,309,338 \|/);
  assert.match(ans, /\| 15% of Perth \| 346,401 \|/);
  assert.match(ans, /\| Fremantle population \| 31,997 \|/);
});

test('memory: remember persists, panel source, deterministic recall', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mem-'));
  const cmd = persona.detectMemoryCommand('remember that my test word is Rex');
  assert.deepEqual(cmd, { action: 'remember', text: 'my test word is Rex' });
  persona.addMemoryNote(dir, cmd.text);
  // Panel reads loadMemory — same store.
  assert.equal(persona.loadMemory(dir).length, 1);
  const recall = persona.detectRecallQuestion('what is my test word?');
  assert.equal(persona.answerRecall(persona.loadMemory(dir), recall), 'Your test word is Rex.');
  assert.match(persona.buildMemoryPrompt(persona.loadMemory(dir)), /test word is Rex/);
  const forget = persona.detectMemoryCommand('forget my test word');
  persona.removeMemoryNote(dir, forget.text);
  assert.equal(persona.loadMemory(dir).length, 0);
});

test('capabilities: deterministic DSAI-specific answer', () => {
  assert.equal(mp.detectCapabilitiesQuestion('what can you do?'), true);
  assert.equal(mp.detectCapabilitiesQuestion('play shararat'), false);
  const a = mp.capabilitiesAnswer();
  for (const s of ['Browser', 'vault', 'remember that', 'offline', '0.6B']) assert.match(a, new RegExp(s.replace('.', '\\.')));
});

test('web wiring: ungated memory, recall, capabilities, budget, no narrower give-up', () => {
  const src = fs.readFileSync(path.join(__dirname, 'dsai-web.js'), 'utf8');
  assert.ok(!/memoryCommand && persona\.loadPersona/.test(src), 'memory must not be persona-gated');
  assert.match(src, /detectRecallQuestion/);
  assert.match(src, /capabilitiesAnswer/);
  assert.match(src, /planBudget\(latestRequest/);
  assert.ok(!/Try a narrower request/.test(src), 'never give up narrower');
  assert.match(src, /parsePopulationTask/);
});
