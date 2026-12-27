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
const { readJsonStore } = require('./dsai-store');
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
        customTitle: chat.customTitle === true,
        pinned: chat.pinned === true,
        createdAt: typeof chat.createdAt === 'string' ? chat.createdAt : null,
        updatedAt: typeof chat.updatedAt === 'string' ? chat.updatedAt : null,
        messages
      });
    }
  }
  const wantedActive = parsed && parsed.activeId;
  // No silent eviction (v55): pinned chats are exempt from the cap and
  // the active chat is never dropped from under the user. The cap
  // applies to the newest unpinned, non-active chats.
  const protectedChats = chats.filter((c) => c.pinned || c.id === wantedActive);
  const ordinary = chats.filter((c) => !c.pinned && c.id !== wantedActive);
  const keepOrdinary = Math.max(0, MAX_CHATS - protectedChats.filter((c) => !c.pinned).length);
  const keep = new Set([...protectedChats, ...ordinary.slice(-keepOrdinary)].map((c) => c.id));
  const trimmed = chats.filter((c) => keep.has(c.id));
  const activeId = trimmed.some((c) => c.id === wantedActive)
    ? wantedActive
    : (trimmed.length ? trimmed[trimmed.length - 1].id : null);
  return { activeId, chats: trimmed };
}

function loadStore(learningDir) {
  try {
    const parsed = readJsonStore(conversationsPath(learningDir), null);
    if (parsed) return normalizeStore(parsed);
    throw new Error('no conversations store');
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
    chat = { id: newId(), title: titleFor(clean), customTitle: false, pinned: false, createdAt: now, updatedAt: now, messages: clean };
    store.chats.push(chat);
    store.activeId = chat.id;
  } else {
    chat.messages = clean;
    // A name the user chose survives later saves (v55).
    if (!chat.customTitle) chat.title = titleFor(clean);
    chat.updatedAt = now;
  }
  saveStore(learningDir, store);
  return { id: chat.id, messages: clean, updatedAt: now };
}

// New chat: fresh active conversation, previous ones kept in the list.
function newConversation(learningDir) {
  const store = loadStore(learningDir);
  const now = new Date().toISOString();
  const chat = { id: newId(), title: 'New chat', customTitle: false, pinned: false, createdAt: now, updatedAt: now, messages: [] };
  store.chats.push(chat);
  store.activeId = chat.id;
  saveStore(learningDir, store);
  return { id: chat.id, messages: [], updatedAt: now };
}

function chatSummary(chat, snippet) {
  const summary = {
    id: chat.id,
    title: chat.title,
    pinned: chat.pinned === true,
    updatedAt: chat.updatedAt,
    messageCount: chat.messages.length
  };
  if (snippet) summary.snippet = snippet;
  return summary;
}

function sortedChats(chats) {
  // Pinned first, then most recently updated. Stable for equal times.
  return chats
    .map((chat, index) => ({ chat, index }))
    .sort((a, b) => {
      if (a.chat.pinned !== b.chat.pinned) return a.chat.pinned ? -1 : 1;
      const at = a.chat.updatedAt || '';
      const bt = b.chat.updatedAt || '';
      if (at !== bt) return at < bt ? 1 : -1;
      return b.index - a.index;
    })
    .map(({ chat }) => chat);
}

function listConversations(learningDir, query) {
  const store = loadStore(learningDir);
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
  const chats = [];
  for (const chat of sortedChats(store.chats)) {
    if (!needle) { chats.push(chatSummary(chat)); continue; }
    if (chat.title.toLowerCase().includes(needle)) {
      chats.push(chatSummary(chat));
      continue;
    }
    const hit = chat.messages.find((m) => m.content.toLowerCase().includes(needle));
    if (!hit) continue;
    const at = hit.content.toLowerCase().indexOf(needle);
    const from = Math.max(0, at - 40);
    const snippet = `${from > 0 ? '...' : ''}${hit.content.slice(from, at + needle.length + 60).replace(/\s+/g, ' ')}`;
    chats.push(chatSummary(chat, snippet));
  }
  return { activeId: store.activeId, chats };
}

function renameConversation(learningDir, id, title) {
  const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  if (!clean) return null;
  const store = loadStore(learningDir);
  const chat = store.chats.find((c) => c.id === id);
  if (!chat) return null;
  chat.title = clean;
  chat.customTitle = true;
  saveStore(learningDir, store);
  return chatSummary(chat);
}

function setPinnedConversation(learningDir, id, pinned) {
  const store = loadStore(learningDir);
  const chat = store.chats.find((c) => c.id === id);
  if (!chat) return null;
  chat.pinned = pinned === true;
  saveStore(learningDir, store);
  return chatSummary(chat);
}

function selectConversation(learningDir, id) {
  const store = loadStore(learningDir);
  const chat = store.chats.find((c) => c.id === id);
  if (!chat) return null;
  store.activeId = chat.id;
  saveStore(learningDir, store);
  return { id: chat.id, messages: chat.messages, updatedAt: chat.updatedAt };
}

function duplicateConversation(learningDir, id) {
  const store = loadStore(learningDir);
  const source = store.chats.find((c) => c.id === id);
  if (!source) return null;
  const now = new Date().toISOString();
  const copy = {
    id: newId(),
    title: `${source.title} (copy)`.slice(0, 80),
    customTitle: true,
    pinned: false,
    createdAt: now,
    updatedAt: now,
    messages: source.messages.map((m) => ({ ...m }))
  };
  store.chats.push(copy);
  store.activeId = copy.id;
  saveStore(learningDir, store);
  return { id: copy.id, messages: copy.messages, updatedAt: now };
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

function exportAllMarkdown(learningDir) {
  const store = loadStore(learningDir);
  const lines = ['# DSAI saved chats', ''];
  for (const chat of sortedChats(store.chats)) {
    if (!chat.messages.length) continue;
    lines.push(`## ${chat.title}${chat.pinned ? ' (pinned)' : ''}`, '');
    for (const message of chat.messages) {
      lines.push(message.role === 'user' ? '**You:**' : '**DSAI:**', '', message.content, '');
    }
  }
  return lines.join('\n');
}

function importMarkdown(learningDir, markdown) {
  const text = String(markdown || '');
  const sections = text.split(/^## /m).slice(1);
  const store = loadStore(learningDir);
  let imported = 0;
  for (const section of sections.slice(0, 50)) {
    const lines = section.split('\n');
    const title = lines[0].replace(/ \(pinned\)$/, '').trim().slice(0, 80) || 'Imported chat';
    const messages = [];
    let role = null;
    let buffer = [];
    const flush = () => {
      const content = buffer.join('\n').trim();
      if (role && content) messages.push({ role, content });
      buffer = [];
    };
    for (const line of lines.slice(1)) {
      if (line.trim() === '**You:**') { flush(); role = 'user'; }
      else if (line.trim() === '**DSAI:**') { flush(); role = 'assistant'; }
      else if (role) buffer.push(line);
    }
    flush();
    const clean = normalizeMessages(messages);
    if (!clean.length) continue;
    const now = new Date().toISOString();
    store.chats.push({
      id: newId(), title, customTitle: true, pinned: false,
      createdAt: now, updatedAt: now, messages: clean
    });
    imported += 1;
  }
  if (imported) saveStore(learningDir, store);
  return imported;
}

module.exports = {
  exportAllMarkdown,
  importMarkdown,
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
  renameConversation,
  setPinnedConversation,
  selectConversation,
  duplicateConversation,
  deleteConversation
};
