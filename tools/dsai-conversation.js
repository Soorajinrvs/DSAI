'use strict';

/*
 * Conversation persistence for the web chat.
 *
 * Refreshing the page, restarting DSAI, or an auto-update restart used
 * to lose the whole conversation — the page kept messages only in
 * memory. The current conversation now lives in conversation.json
 * inside the learning dir (outside the repo, local only, same privacy
 * rules as lessons/persona/vault): the page restores it on load, and
 * New chat clears it. Only user/assistant text is stored — never tool
 * calls, approvals, screenshots, or secrets.
 */

const fs = require('node:fs');
const path = require('node:path');

// Matches the /api/chat limit so a restored conversation can always
// be sent straight back for the next turn.
const MAX_MESSAGES = 40;
const MAX_CONTENT_LENGTH = 100000;

function conversationPath(learningDir) {
  return path.join(learningDir, 'conversation.json');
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

function loadConversation(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(conversationPath(learningDir), 'utf8'));
    return {
      messages: normalizeMessages(parsed && parsed.messages),
      updatedAt: parsed && typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null
    };
  } catch {
    // Missing or corrupt file: start fresh rather than failing the page.
    return { messages: [], updatedAt: null };
  }
}

function saveConversation(learningDir, messages) {
  const clean = normalizeMessages(messages);
  fs.mkdirSync(learningDir, { recursive: true });
  const record = { messages: clean, updatedAt: new Date().toISOString() };
  const target = conversationPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(record, null, 2));
  fs.renameSync(temp, target);
  return record;
}

function clearConversation(learningDir) {
  try {
    fs.unlinkSync(conversationPath(learningDir));
  } catch {
    // Already gone is fine — New chat must never error.
  }
  return { messages: [], updatedAt: null };
}

module.exports = {
  MAX_MESSAGES,
  MAX_CONTENT_LENGTH,
  conversationPath,
  normalizeMessages,
  loadConversation,
  saveConversation,
  clearConversation
};
