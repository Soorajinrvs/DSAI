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
  assert.deepEqual(conversation.loadConversation(dir), { messages: [], updatedAt: null });
});
