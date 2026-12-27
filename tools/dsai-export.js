'use strict';

/*
 * CSV export (web v683): your data, in a file Excel and every
 * spreadsheet app can open. Expenses and list items already live
 * locally; this gives them an exit door — no account, no cloud,
 * no lock-in. Cells are quoted per RFC 4180 and formula-like
 * leading characters are neutralised so a label such as
 * "=2+2" can never execute when the file is opened.
 */

function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function buildCsv(rows) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function expensesCsv(expenses) {
  const rows = [['date', 'label', 'amount']];
  for (const e of expenses || []) {
    rows.push([e.date, e.label, Number(e.amount).toFixed(2)]);
  }
  return buildCsv(rows);
}

function itemsCsv(items) {
  const rows = [['kind', 'text', 'quantity', 'due', 'done']];
  for (const i of items || []) {
    rows.push([i.kind, i.text, i.qty || '', i.due || '', i.done ? 'yes' : 'no']);
  }
  return buildCsv(rows);
}

/* "export my expenses as csv" | "download my todo list as a
 * spreadsheet" -> { kind: 'expenses' | 'items' } | null.
 * Whole-message anchored so chat about exporting is not hijacked. */
function parseExportRequest(text) {
  if (typeof text !== 'string' || text.length > 160) return null;
  const value = text.trim().replace(/[.!?]+$/, '');
  const m = value.match(
    /^(?:export|download|save)\s+(?:my\s+)?(expenses?|spending|to-?dos?(?:\s+list)?|lists?|shopping(?:\s+list)?|notes?)\s+(?:as\s+)?(?:a\s+)?(?:csv|spreadsheet|excel(?:\s+file)?)$/i);
  if (!m) return null;
  return { kind: /expense|spending/i.test(m[1]) ? 'expenses' : 'items' };
}

module.exports = { csvCell, buildCsv, expensesCsv, itemsCsv, parseExportRequest };
