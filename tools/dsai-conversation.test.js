'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const conversation = require('./dsai-conversation');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-conversation-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('conversation survives save and reload, user and assistant only', (t) => {
  const dir = tempDir(t);
  assert.deepEqual(conversation.loadConversation(dir).messages, []);
  conversation.saveConversation(dir, [
    { role: 'user', content: 'hello' },
    { role: 'assistant', content: 'hi there' },
    { role: 'tool', content: 'tool output must not persist' },
    { role: 'system', content: 'system prompt must not persist' },
    { role: 'user', content: '   ' },
    { role: 'user', content: 42 }
  ]);
  const loaded = conversation.loadConversation(dir);
  assert.deepEqual(loaded.messages, [
    { role: 'user', content: 'hello' },
    { role: 'assistant', content: 'hi there' }
  ]);
  assert.equal(typeof loaded.updatedAt, 'string');
});

test('conversation keeps only the most recent messages within the chat limit', (t) => {
  const dir = tempDir(t);
  const many = Array.from({ length: 60 }, (_, i) => ({
    role: i % 2 ? 'assistant' : 'user',
    content: `message ${i}`
  }));
  conversation.saveConversation(dir, many);
  const loaded = conversation.loadConversation(dir);
  assert.equal(loaded.messages.length, conversation.MAX_MESSAGES);
  assert.equal(loaded.messages[0].content, 'message 20');
  assert.equal(loaded.messages.at(-1).content, 'message 59');
});

test('clear removes the conversation and never errors when absent', (t) => {
  const dir = tempDir(t);
  conversation.clearConversation(dir);
  conversation.saveConversation(dir, [{ role: 'user', content: 'hello' }]);
  conversation.clearConversation(dir);
  assert.deepEqual(conversation.loadConversation(dir).messages, []);
  assert.equal(fs.existsSync(conversation.conversationPath(dir)), false);
});

test('corrupt conversation file loads as empty instead of failing', (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(conversation.conversationPath(dir), '{not json');
  assert.deepEqual(conversation.loadConversation(dir).messages, []);
});

test('multiple chats: new keeps old, list/select/delete work', (t) => {
  const dir = tempDir(t);
  conversation.saveConversation(dir, [
    { role: 'user', content: 'first topic' },
    { role: 'assistant', content: 'answer one' }
  ]);
  conversation.newConversation(dir);
  assert.deepEqual(conversation.loadConversation(dir).messages, []);
  conversation.saveConversation(dir, [
    { role: 'user', content: 'second topic' },
    { role: 'assistant', content: 'answer two' }
  ]);
  const list = conversation.listConversations(dir);
  assert.equal(list.chats.length, 2);
  assert.equal(list.chats[0].title, 'second topic');
  assert.equal(list.chats[1].title, 'first topic');
  const first = conversation.selectConversation(dir, list.chats[1].id);
  assert.equal(first.messages[0].content, 'first topic');
  assert.equal(conversation.loadConversation(dir).messages[0].content, 'first topic');
  assert.equal(conversation.selectConversation(dir, 'missing'), null);
  const afterDelete = conversation.deleteConversation(dir, list.chats[1].id);
  assert.equal(afterDelete.deleted, true);
  assert.equal(conversation.listConversations(dir).chats.length, 1);
  assert.equal(conversation.loadConversation(dir).messages[0].content, 'second topic');
});

test('v36 single conversation file migrates into the chat list', (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(conversation.conversationPath(dir), JSON.stringify({
    messages: [{ role: 'user', content: 'legacy hello' }],
    updatedAt: '2026-12-22T00:00:00.000Z'
  }));
  const loaded = conversation.loadConversation(dir);
  assert.equal(loaded.messages[0].content, 'legacy hello');
  assert.equal(conversation.listConversations(dir).chats[0].title, 'legacy hello');
});

test('rename survives later saves; empty rename refused (v55)', (t) => {
  const dir = tempDir(t);
  conversation.saveConversation(dir, [{ role: 'user', content: 'original topic' }]);
  const id = conversation.listConversations(dir).chats[0].id;
  assert.equal(conversation.renameConversation(dir, id, '  My   notes  ').title, 'My notes');
  assert.equal(conversation.renameConversation(dir, id, '   '), null);
  assert.equal(conversation.renameConversation(dir, 'missing', 'x'), null);
  conversation.saveConversation(dir, [
    { role: 'user', content: 'original topic' },
    { role: 'assistant', content: 'more' },
    { role: 'user', content: 'a different later question' }
  ]);
  assert.equal(conversation.listConversations(dir).chats[0].title, 'My notes');
});

test('search matches title and body with a snippet; pinned first (v55)', (t) => {
  const dir = tempDir(t);
  conversation.saveConversation(dir, [
    { role: 'user', content: 'garden plan' },
    { role: 'assistant', content: 'Plant tomatoes after the last frost.' }
  ]);
  conversation.newConversation(dir);
  conversation.saveConversation(dir, [{ role: 'user', content: 'budget chat' }]);
  const byBody = conversation.listConversations(dir, 'TOMATOES');
  assert.equal(byBody.chats.length, 1);
  assert.equal(byBody.chats[0].title, 'garden plan');
  assert.match(byBody.chats[0].snippet, /tomatoes/);
  assert.equal(conversation.listConversations(dir, 'budget').chats.length, 1);
  assert.equal(conversation.listConversations(dir, 'nothing-matches-this').chats.length, 0);
  const garden = byBody.chats[0];
  conversation.setPinnedConversation(dir, garden.id, true);
  const list = conversation.listConversations(dir);
  assert.equal(list.chats[0].id, garden.id);
  assert.equal(list.chats[0].pinned, true);
  assert.equal(conversation.setPinnedConversation(dir, 'missing', true), null);
});

test('pinned and active chats are never silently evicted (v55)', (t) => {
  const dir = tempDir(t);
  conversation.saveConversation(dir, [{ role: 'user', content: 'keep me pinned' }]);
  const pinnedId = conversation.listConversations(dir).chats[0].id;
  conversation.setPinnedConversation(dir, pinnedId, true);
  for (let i = 0; i < conversation.MAX_CHATS + 5; i += 1) {
    conversation.newConversation(dir);
    conversation.saveConversation(dir, [{ role: 'user', content: `chat ${i}` }]);
  }
  const list = conversation.listConversations(dir);
  assert.ok(list.chats.some((c) => c.id === pinnedId), 'pinned chat kept beyond the cap');
  assert.ok(list.chats.some((c) => c.id === list.activeId), 'active chat kept');
  assert.ok(list.chats.filter((c) => !c.pinned).length <= conversation.MAX_CHATS);
});

test('export all chats as Markdown (v74)', (t) => {
  const dir = tempDir(t);
  conversation.saveConversation(dir, [
    { role: 'user', content: 'first question' },
    { role: 'assistant', content: 'first answer' }
  ]);
  const id = conversation.listConversations(dir).chats[0].id;
  conversation.setPinnedConversation(dir, id, true);
  const md = conversation.exportAllMarkdown(dir);
  assert.match(md, /# DSAI saved chats/);
  assert.match(md, /\(pinned\)/);
  assert.match(md, /\*\*You:\*\*/);
  assert.match(md, /first answer/);
});

test('duplicate chat branches without touching the original (v86)', (t) => {
  const dir = tempDir(t);
  conversation.saveConversation(dir, [{ role: 'user', content: 'branch me' }]);
  const id = conversation.listConversations(dir).chats[0].id;
  const copy = conversation.duplicateConversation(dir, id);
  assert.notEqual(copy.id, id);
  assert.equal(copy.messages[0].content, 'branch me');
  const list = conversation.listConversations(dir);
  assert.equal(list.chats.length, 2);
  assert.match(list.chats.find((c) => c.id === copy.id).title, /\(copy\)/);
  assert.equal(conversation.duplicateConversation(dir, 'missing'), null);
});

test('export/import round-trip (v91)', (t) => {
  const source = tempDir(t);
  const target = tempDir(t);
  conversation.saveConversation(source, [
    { role: 'user', content: 'round trip question' },
    { role: 'assistant', content: 'round trip answer' }
  ]);
  const md = conversation.exportAllMarkdown(source);
  assert.equal(conversation.importMarkdown(target, md), 1);
  const list = conversation.listConversations(target);
  assert.equal(list.chats.length, 1);
  const selected = conversation.selectConversation(target, list.chats[0].id);
  assert.equal(selected.messages[1].content, 'round trip answer');
  assert.equal(conversation.importMarkdown(target, 'not an export'), 0);
});
