'use strict';

/*
 * To-do list + notes (web v58, BACKLOG 75).
 *
 * The everyday organiser people ask a personal AI for, exact and
 * offline: deterministic parsing, local todos.json in the
 * learning dir (included in backup), panel view with tick-off.
 * No model call, so the smallest rung on a modest PC is instant
 * and never invents a list item.
 */

const fs = require('node:fs');
const path = require('node:path');
const { readJsonStore } = require('./dsai-store');

const MAX_ITEMS = 200;

function todoPath(learningDir) {
  return path.join(learningDir, 'todos.json');
}

function loadItems(learningDir) {
  try {
    const parsed = readJsonStore(todoPath(learningDir), {});
    const list = Array.isArray(parsed.items) ? parsed.items : [];
    return list
      .filter((i) => i && typeof i.id === 'string' && typeof i.text === 'string' &&
        ['todo', 'note', 'shopping', 'reading', 'bookmark', 'gratitude', 'gift', 'recipe', 'pantry', 'goal', 'idea', 'packing', 'wishlist', 'quote', 'meeting', 'decision', 'contact', 'project', 'course', 'travel'].includes(i.kind))
      .map((i) => ({ id: i.id, kind: i.kind, text: i.text.slice(0, 300), qty: typeof i.qty === 'string' ? i.qty.slice(0, 30) : null, due: /^\d{4}-\d{2}-\d{2}$/.test(i.due || '') ? i.due : null, done: i.done === true }))
      .slice(-MAX_ITEMS);
  } catch {
    return [];
  }
}

function saveItems(learningDir, items) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = todoPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ items: items.slice(-MAX_ITEMS) }, null, 2));
  fs.renameSync(temp, target);
}

function addItem(learningDir, kind, text, qty = null, due = null) {
  const items = loadItems(learningDir);
  // Shopping duplicates merge quantities instead of listing twice.
  if (kind === 'shopping') {
    const existing = items.find((i) => i.kind === 'shopping' && !i.done &&
      i.text.toLowerCase() === String(text).trim().toLowerCase());
    if (existing) {
      const num = (q) => {
        const match = String(q || '').match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
        return match ? { value: Number(match[1]), unit: match[2] } : null;
      };
      const a = num(existing.qty);
      const b = num(qty);
      if (a && b && a.unit === b.unit) {
        existing.qty = `${a.value + b.value}${a.unit ? ` ${a.unit}` : ''}`;
      } else if (!existing.qty && qty) {
        existing.qty = String(qty).slice(0, 30);
      }
      saveItems(learningDir, items);
      return existing;
    }
  }
  const item = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    text: String(text).replace(/\s+/g, ' ').trim().slice(0, 300),
    qty: qty ? String(qty).slice(0, 30) : null,
    due: /^\d{4}-\d{2}-\d{2}$/.test(due || '') ? due : null,
    done: false
  };
  items.push(item);
  saveItems(learningDir, items);
  return item;
}

function openTodos(learningDir) {
  return loadItems(learningDir).filter((i) => i.kind === 'todo' && !i.done);
}

function setDone(learningDir, idOrIndex, done = true) {
  const items = loadItems(learningDir);
  let target = items.find((i) => i.id === idOrIndex);
  if (!target && Number.isInteger(idOrIndex)) {
    target = items.filter((i) => i.kind === 'todo' && !i.done)[idOrIndex - 1];
  }
  if (!target) return null;
  target.done = done;
  saveItems(learningDir, items);
  return target;
}

function deleteItem(learningDir, idOrIndex) {
  const items = loadItems(learningDir);
  let target = items.find((i) => i.id === idOrIndex);
  if (!target && Number.isInteger(idOrIndex)) {
    target = items.filter((i) => i.kind === 'todo' && !i.done)[idOrIndex - 1];
  }
  if (!target) return null;
  saveItems(learningDir, items.filter((i) => i.id !== target.id));
  return target;
}

function clearKind(learningDir, kind) {
  const items = loadItems(learningDir);
  const kept = items.filter((i) => i.kind !== kind);
  saveItems(learningDir, kept);
  return items.length - kept.length;
}

function removeLast(learningDir) {
  const items = loadItems(learningDir);
  if (!items.length) return null;
  const removed = items[items.length - 1];
  saveItems(learningDir, items.slice(0, -1));
  return removed;
}

function clearDone(learningDir) {
  const items = loadItems(learningDir);
  const kept = items.filter((i) => !(i.kind === 'todo' && i.done));
  saveItems(learningDir, kept);
  return items.length - kept.length;
}

/*
 * { action:'add', kind, text } | { action:'list' } |
 * { action:'done'|'delete', index } | { action:'clear-done' } | null
 */
function parseTodoRequest(text) {
  if (typeof text !== 'string' || text.length > 300) return null;
  const value = text.trim();
  if (/^(list|show|what'?s on|what is on)\b.*\b(to-?dos?|list)\b/i.test(value) ||
      /^my (to-?do )?list[.!?]?$/i.test(value) ||
      /^to-?dos?[.!?]?$/i.test(value)) {
    return { action: 'list' };
  }
  if (/^reading list[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^bookmarks[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^gratitude( journal| list)?[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^gift ideas[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my recipes|recipes)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(pantry|my pantry|inventory)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my goals|goals)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my ideas|ideas)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(packing list|my packing list)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(wishlist|my wishlist)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my quotes|quotes)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(meeting notes|my meetings)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my decisions|decisions)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my contacts|contacts)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my projects|projects)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(my courses|courses)[.!?]?$/i.test(value)) return { action: 'list' };
  if (/^(travel log|my trips|trips)[.!?]?$/i.test(value)) return { action: 'list' };
  let travelMatch = value.match(/^trip[:\s]+(.+)$/i);
  if (travelMatch) {
    return { action: 'add', kind: 'travel', text: cleanText(travelMatch[1]) };
  }
  let courseMatch = value.match(/^course[:\s]+(.+)$/i);
  if (courseMatch) {
    return { action: 'add', kind: 'course', text: cleanText(courseMatch[1]) };
  }
  let projectMatch = value.match(/^project[:\s]+(.+)$/i);
  if (projectMatch) {
    return { action: 'add', kind: 'project', text: cleanText(projectMatch[1]) };
  }
  let contactMatch = value.match(/^contact[:\s]+(.+)$/i);
  if (contactMatch) {
    return { action: 'add', kind: 'contact', text: cleanText(contactMatch[1]) };
  }
  let decisionMatch = value.match(/^(?:decision|decided)[:\s]+(.+)$/i);
  if (decisionMatch) {
    return { action: 'add', kind: 'decision', text: cleanText(decisionMatch[1]) };
  }
  let meetingMatch = value.match(/^meeting[:\s]+(.+)$/i);
  if (meetingMatch) {
    return { action: 'add', kind: 'meeting', text: cleanText(meetingMatch[1]) };
  }
  let quoteMatch = value.match(/^quote[:\s]+(.+)$/i);
  if (quoteMatch) {
    return { action: 'add', kind: 'quote', text: cleanText(quoteMatch[1]) };
  }
  let wishMatch = value.match(/^wishlist[:\s]+(.+)$/i);
  if (wishMatch) {
    return { action: 'add', kind: 'wishlist', text: cleanText(wishMatch[1]) };
  }
  let packingMatch = value.match(/^pack[:\s]+(.+)$/i);
  if (packingMatch) {
    return { action: 'add', kind: 'packing', text: cleanText(packingMatch[1]) };
  }
  let ideaMatch = value.match(/^idea[:\s]+(.+)$/i);
  if (ideaMatch) {
    return { action: 'add', kind: 'idea', text: cleanText(ideaMatch[1]) };
  }
  let goalMatch = value.match(/^goal[:\s]+(.+)$/i);
  if (goalMatch) {
    return { action: 'add', kind: 'goal', text: cleanText(goalMatch[1]) };
  }
  let pantryMatch = value.match(/^pantry[:\s]+(.+)$/i);
  if (pantryMatch) {
    return { action: 'add', kind: 'pantry', text: cleanText(pantryMatch[1]) };
  }
  let recipeMatch = value.match(/^save recipe[:\s]+(.+)$/i);
  if (recipeMatch) {
    return { action: 'add', kind: 'recipe', text: cleanText(recipeMatch[1]) };
  }
  let giftMatch = value.match(/^gift idea[:\s]+(.+)$/i);
  if (giftMatch) {
    return { action: 'add', kind: 'gift', text: cleanText(giftMatch[1]) };
  }
  let gratitudeMatch = value.match(/^(?:grateful for|gratitude)[:\s]+(.+)$/i);
  if (gratitudeMatch) {
    return { action: 'add', kind: 'gratitude', text: cleanText(gratitudeMatch[1]) };
  }
  let bookmarkMatch = value.match(/^bookmark[:\s]+(.+)$/i);
  if (bookmarkMatch) {
    return { action: 'add', kind: 'bookmark', text: cleanText(bookmarkMatch[1]) };
  }
  let readingMatch = value.match(/^(?:save to reading list|read later)[:\s]+(.+)$/i);
  if (readingMatch) {
    return { action: 'add', kind: 'reading', text: cleanText(readingMatch[1]) };
  }
  if (/^clear (completed|done|finished)( to-?dos?)?[.!?]?$/i.test(value)) {
    return { action: 'clear-done' };
  }
  let match = value.match(/^(?:mark|complete|finish)\s+(?:to-?do\s+)?(\d+)(?:\s+(?:as\s+)?done)?[.!?]?$/i) ||
    value.match(/^to-?do\s+(\d+)\s+(?:is\s+)?done[.!?]?$/i);
  if (match) return { action: 'done', index: Number(match[1]) };
  match = value.match(/^(?:delete|remove)\s+(?:to-?do\s+)?(\d+)(?:\s+from\s+(?:my\s+)?list)?[.!?]?$/i);
  if (match && /\b(to-?dos?|list)\b/i.test(value)) return { action: 'delete', index: Number(match[1]) };

  if (/^(?:shopping list|show (?:my )?shopping(?: list)?|list shopping)[.!?]?$/i.test(value)) {
    return { action: 'shopping-list' };
  }
  if (/^clear (?:bought|shopping)[.!?]?$/i.test(value)) {
    return { action: 'clear-bought' };
  }
  match = value.match(/^(?:add|put)\s+(.+?)\s+(?:to|on)\s+(?:my\s+)?shopping(?:\s+list)?[.!?]?$/i) ||
    value.match(/^shopping:\s*(.+)$/i);
  if (match && match[1].trim().length >= 2) {
    const raw = cleanText(match[1]);
    const qtyMatch = raw.match(/^(\d+(?:\.\d+)?\s*(?:x|kg|g|ml|l|pack|packs|dozen)?)\s+(.+)$/i);
    return qtyMatch
      ? { action: 'add', kind: 'shopping', text: qtyMatch[2], qty: qtyMatch[1].trim() }
      : { action: 'add', kind: 'shopping', text: raw, qty: null };
  }
  match = value.match(/^(?:bought|got)\s+(.+?)[.!?]?$/i);
  if (match) return { action: 'bought', text: cleanText(match[1]) };
  match = value.match(/^(?:add\s+(?:a\s+)?note[:\s]+|note:\s*)(.+)$/i) ||
    value.match(/^make\s+(?:a\s+)?note\s+(?:that\s+)?(.+)$/i);
  if (match && match[1].trim().length >= 2) {
    return { action: 'add', kind: 'note', text: cleanText(match[1]) };
  }
  match = value.match(/^(?:add|put)\s+(.+?)\s+(?:to|on)\s+(?:my\s+)?(?:to-?dos?(?:\s+list)?|list)(?:\s+(today|tomorrow|by\s+\d{4}-\d{1,2}-\d{1,2}|by\s+\d{1,2}[/-]\d{1,2}[/-]\d{4}))?[.!?]?$/i) ||
    value.match(/^to-?do[:\s]+(.+)$/i) ||
    value.match(/^add\s+(?:a\s+)?to-?do[:\s]+(.+)$/i);
  if (match && match[1].trim().length >= 2) {
    let text = cleanText(match[2] ? `${match[1]} ${match[2]}` : match[1]);
    let due = null;
    const dueMatch = text.match(/\s+(today|tomorrow)$/i) ||
      text.match(/\s+by\s+(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})$/i);
    if (dueMatch) {
      const now = new Date();
      if (/^today$/i.test(dueMatch[1])) due = now;
      else if (/^tomorrow$/i.test(dueMatch[1])) due = new Date(now.getTime() + 86400000);
      else {
        const parts = dueMatch[1].split(/[/-]/).map(Number);
        const [y, mo, d] = parts[0] > 31
          ? [parts[0], parts[1], parts[2]] : [parts[2], parts[1], parts[0]];
        const candidate = new Date(y, mo - 1, d);
        // 31/02 does not exist: keep the item, drop the fake due date.
        due = candidate.getFullYear() === y && candidate.getMonth() === mo - 1 &&
          candidate.getDate() === d ? candidate : null;
      }
      text = text.slice(0, dueMatch.index).trim();
      const pad = (n) => String(n).padStart(2, '0');
      due = due ? `${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}` : null;
    }
    return { action: 'add', kind: 'todo', text, due };
  }
  return null;
}

function cleanText(text) {
  return text.replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '');
}

function markBought(learningDir, text) {
  const items = loadItems(learningDir);
  const needle = String(text).toLowerCase();
  const target = items.find((i) => i.kind === 'shopping' && !i.done &&
    i.text.toLowerCase().includes(needle));
  if (!target) return null;
  target.done = true;
  saveItems(learningDir, items);
  return target;
}

function clearBought(learningDir) {
  const items = loadItems(learningDir);
  const kept = items.filter((i) => !(i.kind === 'shopping' && i.done));
  saveItems(learningDir, kept);
  return items.length - kept.length;
}

function formatShopping(items) {
  const open = items.filter((i) => i.kind === 'shopping' && !i.done);
  const bought = items.filter((i) => i.kind === 'shopping' && i.done);
  if (!open.length && !bought.length) {
    return 'Your shopping list is empty. Try "add milk to shopping list".';
  }
  const lines = ['Shopping list:'];
  if (!open.length) lines.push('- All bought. Say "clear bought" to tidy up.');
  open.forEach((i, n) => lines.push(`${n + 1}. ${i.qty ? `${i.qty} ` : ''}${i.text}`));
  if (bought.length) lines.push(`Bought: ${bought.map((i) => i.text).join(', ')}.`);
  lines.push('Say "bought milk" to tick an item off.');
  return lines.join('\n');
}

function formatList(items) {
  const todos = items.filter((i) => i.kind === 'todo' && !i.done);
  const notes = items.filter((i) => i.kind === 'note');
  const reading = items.filter((i) => i.kind === 'reading' && !i.done);
  const bookmarks = items.filter((i) => i.kind === 'bookmark');
  const gratitude = items.filter((i) => i.kind === 'gratitude');
  const gifts = items.filter((i) => i.kind === 'gift' && !i.done);
  const recipes = items.filter((i) => i.kind === 'recipe');
  const pantry = items.filter((i) => i.kind === 'pantry');
  const goals = items.filter((i) => i.kind === 'goal' && !i.done);
  const ideas = items.filter((i) => i.kind === 'idea');
  const packing = items.filter((i) => i.kind === 'packing' && !i.done);
  const wishlist = items.filter((i) => i.kind === 'wishlist' && !i.done);
  const quotes = items.filter((i) => i.kind === 'quote');
  const meetings = items.filter((i) => i.kind === 'meeting');
  const decisions = items.filter((i) => i.kind === 'decision');
  const contacts = items.filter((i) => i.kind === 'contact');
  const projects = items.filter((i) => i.kind === 'project' && !i.done);
  const courses = items.filter((i) => i.kind === 'course' && !i.done);
  const trips = items.filter((i) => i.kind === 'travel');
  if (!todos.length && !notes.length && !reading.length && !bookmarks.length &&
      !gratitude.length && !gifts.length && !recipes.length && !pantry.length &&
      !goals.length && !ideas.length && !packing.length && !wishlist.length &&
      !quotes.length && !meetings.length && !decisions.length && !contacts.length &&
      !projects.length && !courses.length && !trips.length) {
    return 'Your list is empty. Try "add buy milk to my list" or "note: bins go out on Tuesday".';
  }
  const lines = [];
  if (todos.length) {
    const todayKey = new Date().toISOString().slice(0, 10);
    lines.push('To do:', ...todos.map((i, n) =>
      `${n + 1}. ${i.text}${i.due ? ` (due ${i.due}${i.due < todayKey ? ' — overdue' : i.due === todayKey ? ' — today' : ''})` : ''}`));
    lines.push('Say "mark 1 done" or "delete todo 1".');
  }
  if (notes.length) {
    lines.push('Notes:', ...notes.map((i) => `- ${i.text}`));
  }
  if (reading.length) {
    lines.push('Reading list:', ...reading.map((i) => `- ${i.text}`));
  }
  if (bookmarks.length) {
    lines.push('Bookmarks:', ...bookmarks.map((i) => `- ${i.text}`));
  }
  if (gratitude.length) {
    lines.push('Grateful for:', ...gratitude.slice(-7).map((i) => `- ${i.text}`));
  }
  if (gifts.length) {
    lines.push('Gift ideas:', ...gifts.map((i) => `- ${i.text}`));
  }
  if (recipes.length) {
    lines.push('Recipes:', ...recipes.map((i) => `- ${i.text}`));
  }
  if (pantry.length) {
    lines.push('Pantry:', ...pantry.map((i) => `- ${i.text}`));
  }
  if (goals.length) {
    lines.push('Goals:', ...goals.map((i) => `- ${i.text}`));
  }
  if (ideas.length) {
    lines.push('Ideas:', ...ideas.map((i) => `- ${i.text}`));
  }
  if (packing.length) {
    lines.push('Packing:', ...packing.map((i) => `- ${i.text}`));
  }
  if (wishlist.length) {
    lines.push('Wishlist:', ...wishlist.map((i) => `- ${i.text}`));
  }
  if (quotes.length) {
    lines.push('Quotes:', ...quotes.map((i) => `- ${i.text}`));
  }
  if (meetings.length) {
    lines.push('Meetings:', ...meetings.slice(-7).map((i) => `- ${i.text}`));
  }
  if (decisions.length) {
    lines.push('Decisions:', ...decisions.slice(-7).map((i) => `- ${i.text}`));
  }
  if (contacts.length) {
    lines.push('Contacts:', ...contacts.map((i) => `- ${i.text}`));
  }
  if (projects.length) {
    lines.push('Projects:', ...projects.map((i) => `- ${i.text}`));
  }
  if (courses.length) {
    lines.push('Courses:', ...courses.map((i) => `- ${i.text}`));
  }
  if (trips.length) {
    lines.push('Trips:', ...trips.map((i) => `- ${i.text}`));
  }
  return lines.join('\n');
}

module.exports = {
  MAX_ITEMS,
  todoPath,
  loadItems,
  addItem,
  openTodos,
  setDone,
  deleteItem,
  clearDone,
  removeLast,
  clearKind,
  markBought,
  clearBought,
  formatShopping,
  parseTodoRequest,
  formatList
};
