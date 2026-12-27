'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const todo = require('./dsai-todo');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-todo-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('parses add/list/done/delete/note; chat not hijacked', () => {
  assert.deepEqual(todo.parseTodoRequest('add buy milk to my list'),
    { action: 'add', kind: 'todo', text: 'buy milk', due: null });
  assert.deepEqual(todo.parseTodoRequest('note: bins go out on Tuesday'),
    { action: 'add', kind: 'note', text: 'bins go out on Tuesday' });
  assert.deepEqual(todo.parseTodoRequest('list my todos'), { action: 'list' });
  assert.deepEqual(todo.parseTodoRequest('mark 2 done'), { action: 'done', index: 2 });
  assert.deepEqual(todo.parseTodoRequest('delete todo 1'), { action: 'delete', index: 1 });
  assert.equal(todo.parseTodoRequest('add the numbers together'), null);
  assert.equal(todo.parseTodoRequest('delete 1'), null);
  assert.equal(todo.parseTodoRequest('what should I do today?'), null);
});

test('store: add, done by number, clear done, format', (t) => {
  const dir = tempDir(t);
  todo.addItem(dir, 'todo', 'buy milk');
  todo.addItem(dir, 'todo', 'call the bank');
  todo.addItem(dir, 'note', 'bins Tuesday');
  assert.equal(todo.openTodos(dir).length, 2);
  const done = todo.setDone(dir, 1);
  assert.equal(done.text, 'buy milk');
  assert.equal(todo.openTodos(dir).length, 1);
  assert.match(todo.formatList(todo.loadItems(dir)), /1\. call the bank/);
  assert.match(todo.formatList(todo.loadItems(dir)), /Notes:/);
  assert.equal(todo.clearDone(dir), 1);
  assert.equal(todo.deleteItem(dir, 1).text, 'call the bank');
  assert.match(todo.formatList([]), /empty/);
});

test('shopping list: quantities, bought by name, clear bought (v67)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('add 2 kg potatoes to shopping list'),
    { action: 'add', kind: 'shopping', text: 'potatoes', qty: '2 kg' });
  assert.deepEqual(todo.parseTodoRequest('shopping list'), { action: 'shopping-list' });
  todo.addItem(dir, 'shopping', 'milk', '2');
  todo.addItem(dir, 'shopping', 'bread');
  assert.match(todo.formatShopping(todo.loadItems(dir)), /1\. 2 milk/);
  assert.equal(todo.markBought(dir, 'milk').text, 'milk');
  assert.match(todo.formatShopping(todo.loadItems(dir)), /Bought: milk/);
  assert.equal(todo.clearBought(dir), 1);
  assert.equal(todo.markBought(dir, 'eggs'), null);
});

test('ordinary chat is not hijacked by list parsers (v89 audit)', () => {
  assert.equal(todo.parseTodoRequest('note that the meeting moved'), null);
  assert.equal(todo.parseTodoRequest('shopping for a new car'), null);
  assert.deepEqual(todo.parseTodoRequest('note: bins Tuesday'),
    { action: 'add', kind: 'note', text: 'bins Tuesday' });
});

test('to-do due dates parse and show overdue (v93)', (t) => {
  const dir = tempDir(t);
  const parsed = todo.parseTodoRequest('add pay rent tomorrow to my list');
  assert.equal(parsed.text, 'pay rent');
  assert.match(parsed.due, /^\d{4}-\d{2}-\d{2}$/);
  todo.addItem(dir, 'todo', 'old task', null, '2020-01-01');
  assert.match(todo.formatList(todo.loadItems(dir)), /overdue/);
});

test('shopping duplicates merge quantities (v94)', (t) => {
  const dir = tempDir(t);
  todo.addItem(dir, 'shopping', 'milk', '1');
  const merged = todo.addItem(dir, 'shopping', 'Milk', '2');
  assert.equal(merged.qty, '3');
  assert.equal(todo.loadItems(dir).filter((i) => i.kind === 'shopping').length, 1);
});

test('reading list save and list (v99)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('read later: an article about bees'),
    { action: 'add', kind: 'reading', text: 'an article about bees' });
  todo.addItem(dir, 'reading', 'an article about bees');
  assert.match(todo.formatList(todo.loadItems(dir)), /Reading list:/);
});

test('bookmarks save and list (v106)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('bookmark: example.com/recipes'),
    { action: 'add', kind: 'bookmark', text: 'example.com/recipes' });
  todo.addItem(dir, 'bookmark', 'example.com/recipes');
  assert.match(todo.formatList(todo.loadItems(dir)), /Bookmarks:/);
});

test('gratitude journal (v109)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('grateful for: a quiet morning'),
    { action: 'add', kind: 'gratitude', text: 'a quiet morning' });
  todo.addItem(dir, 'gratitude', 'a quiet morning');
  assert.match(todo.formatList(todo.loadItems(dir)), /Grateful for:/);
});

test('gift ideas list (v123)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('gift idea: a plant for Mum'),
    { action: 'add', kind: 'gift', text: 'a plant for Mum' });
  todo.addItem(dir, 'gift', 'a plant for Mum');
  assert.match(todo.formatList(todo.loadItems(dir)), /Gift ideas:/);
});

test('recipe box (v124)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('save recipe: lentil soup, 20 min'),
    { action: 'add', kind: 'recipe', text: 'lentil soup, 20 min' });
  todo.addItem(dir, 'recipe', 'lentil soup, 20 min');
  assert.match(todo.formatList(todo.loadItems(dir)), /Recipes:/);
});

test('pantry list (v133)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('pantry: rice, lentils, oats'),
    { action: 'add', kind: 'pantry', text: 'rice, lentils, oats' });
  todo.addItem(dir, 'pantry', 'rice, lentils, oats');
  assert.match(todo.formatList(todo.loadItems(dir)), /Pantry:/);
});

test('goals list (v136)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('goal: run 5k by June'),
    { action: 'add', kind: 'goal', text: 'run 5k by June' });
  todo.addItem(dir, 'goal', 'run 5k by June');
  assert.match(todo.formatList(todo.loadItems(dir)), /Goals:/);
});

test('ideas list (v138)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('idea: a solar kettle'),
    { action: 'add', kind: 'idea', text: 'a solar kettle' });
  todo.addItem(dir, 'idea', 'a solar kettle');
  assert.match(todo.formatList(todo.loadItems(dir)), /Ideas:/);
});

test('packing list (v140)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('pack: passport, charger'),
    { action: 'add', kind: 'packing', text: 'passport, charger' });
  todo.addItem(dir, 'packing', 'passport, charger');
  assert.match(todo.formatList(todo.loadItems(dir)), /Packing:/);
});

test('wishlist (v141)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('wishlist: a good kettle'),
    { action: 'add', kind: 'wishlist', text: 'a good kettle' });
  todo.addItem(dir, 'wishlist', 'a good kettle');
  assert.match(todo.formatList(todo.loadItems(dir)), /Wishlist:/);
});

test('quotes collection (v144)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('quote: less but better'),
    { action: 'add', kind: 'quote', text: 'less but better' });
  todo.addItem(dir, 'quote', 'less but better');
  assert.match(todo.formatList(todo.loadItems(dir)), /Quotes:/);
});

test('meeting notes (v146)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('meeting: budget agreed, review Friday'),
    { action: 'add', kind: 'meeting', text: 'budget agreed, review Friday' });
  todo.addItem(dir, 'meeting', 'budget agreed, review Friday');
  assert.match(todo.formatList(todo.loadItems(dir)), /Meetings:/);
});

test('decision log (v147)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('decision: go with the smaller venue'),
    { action: 'add', kind: 'decision', text: 'go with the smaller venue' });
  todo.addItem(dir, 'decision', 'go with the smaller venue');
  assert.match(todo.formatList(todo.loadItems(dir)), /Decisions:/);
});

test('undo removes last item (v151)', (t) => {
  const dir = tempDir(t);
  todo.addItem(dir, 'note', 'first');
  todo.addItem(dir, 'note', 'second');
  assert.equal(todo.removeLast(dir).text, 'second');
  assert.equal(todo.loadItems(dir).length, 1);
});

test('clear by kind (v152)', (t) => {
  const dir = tempDir(t);
  todo.addItem(dir, 'note', 'a');
  todo.addItem(dir, 'idea', 'b');
  assert.equal(todo.clearKind(dir, 'note'), 1);
  assert.equal(todo.loadItems(dir)[0].kind, 'idea');
});

test('contacts list (v169)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('contact: Alex, plumber'),
    { action: 'add', kind: 'contact', text: 'Alex, plumber' });
  todo.addItem(dir, 'contact', 'Alex, plumber');
  assert.match(todo.formatList(todo.loadItems(dir)), /Contacts:/);
});

test('projects list (v179)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('project: rebuild the shed'),
    { action: 'add', kind: 'project', text: 'rebuild the shed' });
  todo.addItem(dir, 'project', 'rebuild the shed');
  assert.match(todo.formatList(todo.loadItems(dir)), /Projects:/);
});

test('courses list (v181)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('course: first aid refresher'),
    { action: 'add', kind: 'course', text: 'first aid refresher' });
  todo.addItem(dir, 'course', 'first aid refresher');
  assert.match(todo.formatList(todo.loadItems(dir)), /Courses:/);
});

test('travel log (v182)', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(todo.parseTodoRequest('trip: Albany in March'),
    { action: 'add', kind: 'travel', text: 'Albany in March' });
  todo.addItem(dir, 'travel', 'Albany in March');
  assert.match(todo.formatList(todo.loadItems(dir)), /Trips:/);
});

test('impossible due date keeps the item, drops the fake date (v681)', () => {
  assert.deepEqual(todo.parseTodoRequest('add pay rent by 31/02/2027 to my list'),
    { action: 'add', kind: 'todo', text: 'pay rent', due: null });
  assert.equal(todo.parseTodoRequest('add pay rent by 28/02/2027 to my list').due, '2027-02-28');
});

test('everyday todo phrasings (v682)', () => {
  assert.deepEqual(todo.parseTodoRequest('add buy milk to my todo'),
    { action: 'add', kind: 'todo', text: 'buy milk', due: null });
  assert.deepEqual(todo.parseTodoRequest('put call dentist on my todos'),
    { action: 'add', kind: 'todo', text: 'call dentist', due: null });
  const tomorrow = todo.parseTodoRequest('add call dentist to my list tomorrow');
  assert.equal(tomorrow.text, 'call dentist');
  assert.match(tomorrow.due, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(todo.parseTodoRequest('add pay rent to my to-do list by 2027-01-05').due,
    '2027-01-05');
  /* Bare "note that ..." stays chat (v89 anti-hijack); the explicit
     "make a note" form is the note command. */
  assert.equal(todo.parseTodoRequest('note that the gate code is 1234'), null);
  assert.deepEqual(todo.parseTodoRequest('make a note that bins go out Tuesday'),
    { action: 'add', kind: 'note', text: 'bins go out Tuesday' });
  /* Shopping still wins its own phrasing. */
  assert.equal(todo.parseTodoRequest('add milk to shopping list').kind, 'shopping');
});
