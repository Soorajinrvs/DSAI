'use strict';

/*
 * Daily briefing (web v61, BACKLOG 78).
 *
 * One glance, no model call: reminders due, open to-dos, the last
 * scheduled-automation result, and update state — assembled
 * deterministically from local data, so it is instant and exact
 * offline on any hardware. Nothing is invented: empty sections
 * say so plainly.
 */

function detectBriefingRequest(text) {
  if (typeof text !== 'string' || text.length > 120) return false;
  return /^(daily\s+)?briefing[.!?]?$/i.test(text.trim()) ||
    /\b(brief me|what'?s on today|what is on today|my day at a glance)\b/i.test(text);
}

function formatBriefing({ now = new Date(), reminders = [], todos = [],
  notes = [], lastAutomationResult = null, updateMessage = null,
  proposalsWaiting = 0, nextAutomationRun = null, countdowns = [],
  waterGlasses = null, sleepAverage = null, monthSpend = null,
  stepsToday = null, pagesWeek = null, plantsDue = [], expiringSoon = [],
  gratitude = null, budget = null, billsDue = [], appointmentsSoon = [],
  scoresToday = null } = {}) {
  const day = now.toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'long'
  });
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning'
    : hour < 18 ? 'Good afternoon' : 'Good evening';
  const lines = [`**${greeting} — your briefing for ${day}**`, ''];
  const overdue = reminders.filter((r) => r.overdue);
  const upcoming = reminders.filter((r) => !r.overdue);
  lines.push('**Reminders**');
  if (!reminders.length) lines.push('- None set.');
  for (const r of overdue) lines.push(`- OVERDUE: ${r.text}`);
  for (const r of upcoming.slice(0, 5)) {
    lines.push(`- ${r.text} — ${new Date(r.dueAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`);
  }
  lines.push('', '**To do**');
  if (!todos.length) lines.push('- Nothing open. Add one with "add … to my list".');
  todos.slice(0, 7).forEach((item, i) => lines.push(
    `${i + 1}. ${item.text}${item.due ? ` (due ${item.due})` : ''}`));
  if (todos.length > 7) lines.push(`…and ${todos.length - 7} more.`);
  if (notes.length) {
    lines.push('', '**Notes**');
    notes.slice(0, 5).forEach((item) => lines.push(`- ${item.text}`));
  }
  lines.push('', '**Automation**');
  lines.push(lastAutomationResult
    ? `- Last scheduled check: ${lastAutomationResult}`
    : '- No scheduled checks have run.');
  if (nextAutomationRun) {
    lines.push(`- Next scheduled check: ${new Date(nextAutomationRun).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`);
  }
  if (proposalsWaiting > 0) {
    lines.push('', '**Learning**',
      `- ${proposalsWaiting} lesson proposal${proposalsWaiting === 1 ? '' : 's'} waiting for your review in Settings → Learning.`);
  }
  if (countdowns.length) {
    lines.push('', '**Countdowns**');
    for (const c of countdowns.slice(0, 3)) {
      const days = Math.round((Date.parse(`${c.date}T00:00:00Z`) -
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      lines.push(`- ${c.name}: ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : days > 1 ? `in ${days} days` : `${-days} days ago`}`);
    }
  }
  if (appointmentsSoon.length) {
    lines.push('', `**Appointments**\n- ${appointmentsSoon.join('\n- ')}`);
  }
  if (billsDue.length) {
    lines.push('', `**Bills due**\n- ${billsDue.join('\n- ')}`);
  }
  if (gratitude) lines.push('', `**Grateful for**\n- ${gratitude}`);
  if (expiringSoon.length) {
    lines.push('', `**Expiring soon**\n- ${expiringSoon.join('\n- ')}`);
  }
  if (plantsDue.length) {
    lines.push('', `**Plants due**\n- ${plantsDue.join(', ')}`);
  }
  const wellbeing = [];
  if (waterGlasses != null) wellbeing.push(`water today: ${waterGlasses} glasses`);
  if (sleepAverage != null) wellbeing.push(`sleep average: ${sleepAverage.toFixed(1)}h`);
  if (monthSpend != null) wellbeing.push(`spent this month: $${monthSpend.toFixed(2)}` +
    (budget != null ? ` of $${budget.toFixed(2)} budget${monthSpend > budget ? ' — over' : ''}` : ''));
  if (stepsToday != null) wellbeing.push(`steps today: ${stepsToday.toLocaleString('en-AU')}`);
  if (pagesWeek != null) wellbeing.push(`pages this week: ${pagesWeek}`);
  if (scoresToday) wellbeing.push(`scores today: ${scoresToday}`);
  if (wellbeing.length) lines.push('', `**Wellbeing**\n- ${wellbeing.join(' · ')}`);
  if (updateMessage) lines.push('', `**Updates**\n- ${updateMessage}`);
  return lines.join('\n');
}

function detectWeeklyRequest(text) {
  if (typeof text !== 'string' || text.length > 60) return false;
  return /^(weekly summary|week summary|my week|week in review)[.!?]?$/i.test(text.trim());
}

function formatWeekly({ habits = [], todosDone = 0, todosOpen = 0,
  lessonsThisWeek = 0, remindersDone = 0, now = new Date() } = {}) {
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const lines = ['**Your week**', ''];
  if (habits.length) {
    lines.push('**Habits (last 7 days)**');
    for (const habit of habits) {
      const count = habit.days.filter((d) => new Date(`${d}T12:00:00`) >= weekAgo).length;
      lines.push(`- ${habit.name}: ${count} of 7 days`);
    }
    lines.push('');
  }
  lines.push('**Lists**',
    `- To-dos done: ${todosDone} · still open: ${todosOpen}`,
    `- Reminders completed: ${remindersDone}`,
    '', '**Learning**',
    `- Lessons learned this week: ${lessonsThisWeek}`);
  return lines.join('\n');
}

module.exports = { detectBriefingRequest, formatBriefing, detectWeeklyRequest, formatWeekly };
