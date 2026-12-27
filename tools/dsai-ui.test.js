'use strict';
// Classy UI shell (web v32): chat-first layout, hero chips, settings
// drawer, theme toggle. Static source checks in the same style as the
// launcher/update UI tests — every pre-existing control id and API
// hook must survive the reskin.
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');

test('offline-first: no external assets, fonts, or CDN references', () => {
  assert.equal(/https?:\/\//.test(html), false, 'no external URLs');
  assert.equal(/<link\b/.test(html), false, 'no stylesheet/font links');
  assert.equal(/@import/.test(html), false, 'no CSS imports');
  assert.equal(/src="(?!data:)/.test(html), false, 'no external scripts/images');
});

test('every pre-existing control id survives the reskin', () => {
  const ids = [
    'status', 'notice', 'update-panel', 'update-status', 'update-now',
    'update-check', 'update-auto', 'integrations', 'offline-mode',
    'retrieval', 'retrieval-state', 'project-root', 'set-project',
    'reindex-project', 'clear-project', 'retrieval-status', 'learning',
    'learning-state', 'toggle-learning', 'refresh-learning', 'new-chat',
    'lessons-list', 'review', 'review-state', 'review-enabled',
    'review-interval', 'save-review-schedule', 'run-review',
    'review-gemini', 'review-status', 'reviews-list', 'companion',
    'persona-state', 'persona-enabled', 'persona-name',
    'persona-relationship', 'persona-intimacy', 'persona-adult',
    'persona-personality', 'save-persona', 'reset-persona',
    'persona-status', 'approval', 'approval-description',
    'approval-details', 'approval-always-text', 'approve',
    'approve-always', 'deny', 'permissions', 'permissions-state',
    'permissions-list', 'permissions-status', 'browser-panel',
    'use-my-chrome', 'browser-status', 'browser-instructions',
    'browser-paste', 'login-pause', 'login-pause-text', 'login-done',
    'vault-panel', 'vault-status', 'vault-unlock-row',
    'vault-passphrase', 'vault-create', 'vault-unlock', 'vault-lock',
    'vault-entries', 'vault-add-row', 'vault-site', 'vault-username',
    'vault-password', 'vault-add', 'automation-schedule',
    'automation-interval', 'automation-status', 'messages',
    'chat-form', 'prompt', 'send', 'hint'
  ];
  for (const id of ids) {
    assert.match(html, new RegExp(`id="${id}"`), `id ${id} present`);
  }
});

test('hero empty state: one short line plus suggestion chips that send', () => {
  assert.match(html, /id="hero"/);
  assert.match(html, /Your private AI\./);
  for (const prompt of [
    'What can you do?', 'Write a polite email asking to reschedule a meeting',
    'Explain photosynthesis simply', 'Update yourself'
  ]) {
    assert.match(html, new RegExp(`data-prompt="${prompt.replace('?', '\\?')}"`));
  }
  assert.match(html, /querySelectorAll\("\.chip\[data-prompt\]"\)/);
  assert.match(html, /form\.requestSubmit\(\)/);
  // Hero hides once the conversation starts, returns on New chat.
  assert.match(html, /hero\.hidden = true/);
  assert.match(html, /hero\.hidden = false/);
  // No login wall on a friend's first click (v54).
  assert.doesNotMatch(html, /data-prompt="Check my LinkedIn"/);
  assert.match(html, /First answer can take a minute/);
});

test('settings drawer holds the panels; long text behind "?" details', () => {
  assert.match(html, /id="drawer"/);
  assert.match(html, /id="settings-open"[^>]*aria-expanded="false"/);
  assert.match(html, /id="settings-close"/);
  assert.match(html, /id="drawer-backdrop"/);
  assert.match(html, /function openDrawer\(\)/);
  assert.match(html, /function closeDrawer\(\)/);
  assert.match(html, /event\.key === "Escape"/);
  // Closed drawer is inert (no invisible tab stops), focus returns.
  assert.match(html, /id="drawer"[^>]*inert/);
  assert.match(html, /removeAttribute\("inert"\)/);
  assert.match(html, /settingsOpen\.focus\(\)/);
  // Screen readers hear finished replies, not stream ticks.
  assert.match(html, /id="reply-announcer"[^>]*aria-live="polite"/);
  assert.doesNotMatch(html, /id="messages" aria-live/);
  // Panels live inside the drawer, after it opens in the document.
  const drawerAt = html.indexOf('id="drawer"');
  for (const panel of ['browser-panel', 'vault-panel', 'permissions',
    'companion', 'learning', 'retrieval', 'review']) {
    assert.ok(html.indexOf(`id="${panel}"`) > drawerAt, `${panel} in drawer`);
  }
  // Explanations are collapsed by default, not walls of text.
  assert.ok((html.match(/<details class="why">/g) || []).length >= 6,
    'why-details present');
  assert.equal(/<details class="why" open>/.test(html), false,
    'why-details start closed');
});

test('theme: system preference by default, toggle persists locally', () => {
  assert.match(html, /@media \(prefers-color-scheme: light\)/);
  assert.match(html, /:root\[data-theme="light"\]/);
  assert.match(html, /id="theme-toggle"/);
  assert.match(html, /localStorage\.getItem\("dsai-theme"\)/);
  assert.match(html, /localStorage\.setItem\("dsai-theme", next\)/);
});

test('approval is a modal card with the three choices intact', () => {
  assert.match(html, /id="approval" class="overlay"/);
  assert.match(html, /role="alertdialog"/);
  assert.match(html, /id="approve"[^>]*>Allow once</);
  assert.match(html, /id="approve-always"[^>]*>Always allow</);
  assert.match(html, /id="deny"[^>]*>Decline</);
});

test('composer: mic where supported, Done results prominent, neat shots', () => {
  assert.match(html, /id="mic"[^>]*hidden/);
  assert.match(html, /SpeechRecognition \|\| window\.webkitSpeechRecognition/);
  assert.match(html, /function setAnswerText\(/);
  assert.match(html, /done-line/);
  assert.match(html, /figure\.className = "shot"/);
  assert.match(html, /growComposer/);
});

test('status pill keeps the exact model-status wording hooks', () => {
  assert.match(html, /id="status" role="status"/);
  assert.match(html, /small model while RAM is tight/);
  assert.match(html, /Connected to your Chrome/);
});

test('status pill recovers from unavailable on a successful poll', () => {
  // Live v33: pill stuck on "Chat service unavailable" while chat
  // worked. A successful poll must clear it without a reload.
  assert.match(html, /currentStatus === CHAT_DOWN_TEXT/);
  assert.match(html, /\/api\/status\?t=/);
});

test('screenshot View full screen opens lightbox; Pick detail expander distinct', () => {
  assert.match(html, /id="lightbox" role="dialog" aria-modal="true"/);
  assert.match(html, /id="lightbox-img"/);
  assert.match(html, /id="lightbox-caption"/);
  assert.match(html, /id="lightbox-close"/);
  assert.match(html, /function openLightbox\(/);
  assert.match(html, /function closeLightbox\(/);
  assert.match(html, /event\.key === "Escape" && !lightboxEl\.hidden/);
  assert.match(html, /showMore\.textContent = "View full screen"/);
  assert.match(html, /img\.addEventListener\("click", expand\)/);
  // Reply detail (Pick detail) expandable under its own label:
  // two identical "Show more" controls hid it live (2026-12-22).
  assert.match(html, /reply-detail/);
  assert.match(html, /summary\.textContent = "Pick detail"/);
  assert.doesNotMatch(html, /textContent = "Show more"/);
});

test('chat polish: copy answer, export chat, read replies aloud (web v39)', () => {
  assert.match(html, /copy\.textContent = "Copy"/);
  assert.match(html, /navigator\.clipboard\.writeText\(answerText/);
  assert.match(html, /id="export-chat"/);
  assert.match(html, /dsai-chat-\$\{new Date\(\)\.toISOString\(\)\.slice\(0, 10\)\}\.md/);
  assert.match(html, /id="speak-toggle"/);
  assert.match(html, /localStorage\.getItem\("dsai-speak"\)/);
  assert.match(html, /function speakReply\(text\)/);
  assert.match(html, /new SpeechSynthesisUtterance\(clean\)/); assert.match(html, /utterance\.rate/);
  // Pick detail is never read aloud.
  assert.match(html, /split\("\\n\\nPick detail:"\)\[0\]/);
});

test('stop button cancels the running job (web v40)', () => {
  assert.match(html, /id="stop" type="button" aria-label="Stop"/);
  assert.match(html, /\/api\/jobs\/\$\{activeJobId\}\/cancel/);
  assert.match(html, /job\.state === "cancelled"/);
});

test('chat management: delete button + right-click context menu', () => {
  const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
  assert.match(html, /id="delete-chat"[^>]*>Delete chat</);
  assert.match(html, /id="chat-context-menu"/);
  assert.match(html, /id="ctx-delete-chat"[^>]*>Delete chat</);
  assert.match(html, /id="ctx-new-chat"[^>]*>New chat</);
  assert.match(html, /id="ctx-copy"[^>]*>Copy message</);
  assert.match(html, /addEventListener\("contextmenu"/);
  assert.match(html, /Delete this chat\?/);
  assert.match(html, /Lessons DSAI learned stay/);
  assert.match(html, /\/api\/conversation\/clear/);
});

test('diagnostics panel and keyboard shortcuts (web v42)', () => {
  assert.match(html, /id="diagnostics-text"/);
  assert.match(html, /speculative decoding on/);
  assert.match(html, /event\.key\.toLowerCase\(\) === "k"/);
  assert.match(html, /event\.key === "Escape" && activeJobId/);
});

test('regenerate replaces the last exchange and records feedback (web v44)', () => {
  assert.match(html, /regen\.textContent = "Regenerate"/);
  assert.match(html, /sendFeedback\(jobId, "regenerated"\)/);
  assert.match(html, /form\.requestSubmit\(\)/);
});

test('lesson search filter and counts (web v45)', () => {
  assert.match(html, /id="lesson-search"/);
  assert.match(html, /div\.dataset\.search/);
  assert.match(html, /activeCount/);
});

test('attach a text file, read locally with a size cap (web v46)', () => {
  assert.match(html, /id="attach" type="button" aria-label="Attach a text file"/);
  assert.match(html, /id="attach-file" type="file"/);
  assert.match(html, /isDocument \? 5 \* 1024 \* 1024 : 100 \* 1024/);
  assert.match(html, /extract-document/);
  assert.match(html, /Attached file: \$\{file\.name\}/);
});

test('page script parses — duplicate blocks must never kill the page (live v46)', () => {
  const vm = require('node:vm');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length >= 1);
  for (const [, source] of scripts) {
    new vm.Script(source); // throws on SyntaxError
  }
  assert.equal((html.match(/const attachFile/g) || []).length, 1);
});

test('send never form-submits, even if the script fails', () => {
  assert.match(html, /<form id="chat-form" onsubmit="return false">/);
  assert.match(html, /event\.preventDefault\(\);/);
});

test('restart that did not take is honest, never up to date (live v30 deadlock)', () => {
  assert.match(html, /Restart didn't take — running v/);
  assert.match(html, /Retry restart/);
  assert.match(html, /running v\$\{status\.version\}, downloaded v\$\{PAGE_VERSION\}/);
  assert.match(html, /Can't reach DSAI server — retrying/);
  assert.match(html, /Screenshot could not be loaded/);
});

test('chat search, rename and pin controls (v55)', () => {
  assert.match(html, /id="chat-search"/);
  assert.match(html, /\/api\/conversations\/rename/);
  assert.match(html, /\/api\/conversations\/pin/);
  assert.match(html, /No chats match that search/);
});

test('reminders panel and due announcement (v57)', () => {
  assert.match(html, /id="reminders-panel"/);
  assert.match(html, /\/api\/reminders/);
  assert.match(html, /Reminder: /);
});

test('todo panel (v58)', () => {
  assert.match(html, /id="todo-panel"/);
  assert.match(html, /\/api\/todo/);
});

test('page version matches server version (no drift)', () => {
  const server = fs.readFileSync(path.join(__dirname, 'dsai-web.js'), 'utf8');
  const pageVersion = Number(html.match(/const PAGE_VERSION = (\d+);/)[1]);
  const webVersion = Number(server.match(/const webVersion = (\d+);/)[1]);
  assert.equal(pageVersion, webVersion);
  assert.match(html, /@media print/);
});
