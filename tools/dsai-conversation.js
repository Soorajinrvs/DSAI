'use strict';

/*
 * Conversation persistence for the web chat.
 *
 * Refreshing the page, restarting DSAI, or an auto-update restart used
 * to lose the whole conversation — the page kept messages only in
 * memory. Conversations now live in conversations.json inside the
 * learning dir (outside the repo, local only, same privacy rules as
 * lessons/persona/vault): the page restores the active chat on load,
 * New chat starts a fresh one without deleting the old, and the chat
 * list in the drawer switches between saved conversations. Only
 * user/assistant text is stored — never tool calls, approvals,
 * screenshots, or secrets.
 *
 * The v36 single-conversation file (conversation.json) migrates into
 * the list on first read.
 */

const fs = require('node:fs');
const path = require('node:path');

// Matches the /api/chat limit so a restored conversation can always
// be sent straight back for the next turn.
const MAX_MESSAGES = 40;
const MAX_CONTENT_LENGTH = 100000;
const MAX_CHATS = 30;

function conversationPath(learningDir) {
  return path.join(learningDir, 'conversation.json');
}

function conversationsPath(learningDir) {
  return path.join(learningDir, 'conversations.json');
}

function normalizeMessages(messages) {
  if (!Array.isArray(messages)) return [];
  const clean = [];
  for (const message of messages) {
    if (!message || !['user', 'assistant'].includes(message.role) ||
        typeof message.content !== 'string' || !message.content.trim()) {
      continue;
    }
    clean.push({
      role: message.role,
      content: message.content.slice(0, MAX_CONTENT_LENGTH)
    });
  }
  return clean.slice(-MAX_MESSAGES);
}

function titleFor(messages) {
  const firstUser = messages.find((m) => m.role === 'user');
  if (!firstUser) return 'New chat';
  const oneLine = firstUser.content.replace(/\s+/g, ' ').trim();
  return oneLine.length > 60 ? `${oneLine.slice(0, 57)}...` : oneLine;
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeStore(parsed) {
  const chats = [];
  if (parsed && Array.isArray(parsed.chats)) {
    for (const chat of parsed.chats) {
      if (!chat || typeof chat.id !== 'string') continue;
      const messages = normalizeMessages(chat.messages);
      chats.push({
        id: chat.id,
        title: typeof chat.title === 'string' && chat.title ? chat.title.slice(0, 80) : titleFor(messages),
        createdAt: typeof chat.createdAt === 'string' ? chat.createdAt : null,
        updatedAt: typeof chat.updatedAt === 'string' ? chat.updatedAt : null,
        messages
      });
    }
  }
  const trimmed = chats.slice(-MAX_CHATS);
  const activeId = trimmed.some((c) => c.id === (parsed && parsed.activeId))
    ? parsed.activeId
    : (trimmed.length ? trimmed[trimmed.length - 1].id : null);
  return { activeId, chats: trimmed };
}

function loadStore(learningDir) {
  try {
    return normalizeStore(JSON.parse(fs.readFileSync(conversationsPath(learningDir), 'utf8')));
  } catch {
    // Migrate the v36 single conversation, if present.
    try {
      const legacy = JSON.parse(fs.readFileSync(conversationPath(learningDir), 'utf8'));
      const messages = normalizeMessages(legacy && legacy.messages);
      if (messages.length) {
        const chat = {
          id: newId(),
          title: titleFor(messages),
          createdAt: legacy.updatedAt || null,
          updatedAt: legacy.updatedAt || null,
          messages
        };
        return { activeId: chat.id, chats: [chat] };
      }
    } catch { /* no legacy file either */ }
    return { activeId: null, chats: [] };
  }
}

function saveStore(learningDir, store) {
  const clean = normalizeStore(store);
  fs.mkdirSync(learningDir, { recursive: true });
  const target = conversationsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(clean, null, 2));
  fs.renameSync(temp, target);
  return clean;
}

function activeChat(store) {
  return store.chats.find((c) => c.id === store.activeId) || null;
}

function loadConversation(learningDir) {
  const chat = activeChat(loadStore(learningDir));
  if (!chat) return { id: null, messages: [], updatedAt: null };
  return { id: chat.id, messages: chat.messages, updatedAt: chat.updatedAt };
}

function saveConversation(learningDir, messages) {
  const store = loadStore(learningDir);
  const clean = normalizeMessages(messages);
  const now = new Date().toISOString();
  let chat = activeChat(store);
  if (!chat) {
    chat = { id: newId(), title: titleFor(clean), createdAt: now, updatedAt: now, messages: clean };
    store.chats.push(chat);
    store.activeId = chat.id;
  } else {
    chat.messages = clean;
    chat.title = titleFor(clean);
    chat.updatedAt = now;
  }
  saveStore(learningDir, store);
  return { id: chat.id, messages: clean, updatedAt: now };
}

// New chat: fresh active conversation, previous ones kept in the list.
function newConversation(learningDir) {
  const store = loadStore(learningDir);
  const now = new Date().toISOString();
  const chat = { id: newId(), title: 'New chat', createdAt: now, updatedAt: now, messages: [] };
  store.chats.push(chat);
  store.activeId = chat.id;
  saveStore(learningDir, store);
  return { id: chat.id, messages: [], updatedAt: now };
}

function listConversations(learningDir) {
  const store = loadStore(learningDir);
  return {
    activeId: store.activeId,
    chats: [...store.chats].reverse().map((chat) => ({
      id: chat.id,
      title: chat.title,
      updatedAt: chat.updatedAt,
      messageCount: chat.messages.length
    }))
  };
}

function selectConversation(learningDir, id) {
  const store = loadStore(learningDir);
  const chat = store.chats.find((c) => c.id === id);
  if (!chat) return null;
  store.activeId = chat.id;
  saveStore(learningDir, store);
  return { id: chat.id, messages: chat.messages, updatedAt: chat.updatedAt };
}

function deleteConversation(learningDir, id) {
  const store = loadStore(learningDir);
  const before = store.chats.length;
  store.chats = store.chats.filter((c) => c.id !== id);
  if (store.activeId === id) {
    store.activeId = store.chats.length ? store.chats[store.chats.length - 1].id : null;
  }
  saveStore(learningDir, store);
  return { deleted: store.chats.length < before, ...loadConversation(learningDir) };
}

// v36 compatibility: clear deletes the active chat.
function clearConversation(learningDir) {
  const store = loadStore(learningDir);
  if (store.activeId) deleteConversation(learningDir, store.activeId);
  try { fs.unlinkSync(conversationPath(learningDir)); } catch { /* idempotent */ }
  return loadConversation(learningDir);
}

module.exports = {
  MAX_MESSAGES,
  MAX_CONTENT_LENGTH,
  MAX_CHATS,
  conversationPath,
  conversationsPath,
  normalizeMessages,
  loadConversation,
  saveConversation,
  clearConversation,
  newConversation,
  listConversations,
  selectConversation,
  deleteConversation
};
