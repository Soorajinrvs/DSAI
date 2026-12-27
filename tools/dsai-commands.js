'use strict';

/*
 * Deterministic command help (web v78, BACKLOG 95).
 *
 * DSAI has many exact offline commands; people cannot use what
 * they cannot discover. "commands" lists them with examples.
 * Every command here runs on-device with no model call.
 */

function detectCommandsRequest(text) {
  if (typeof text !== 'string' || text.length > 60) return false;
  return /^(commands|command list|list commands|help commands|what commands|exact commands)[.!?]?$/i
    .test(text.trim());
}

function commandsAnswer() {
  return [
    'Exact commands — these run instantly on this computer, no model needed, even offline:',
    '',
    '**Organiser**',
    '- "remind me in 20 minutes to stretch" · "remind me at 7:30pm to…" · "list reminders" · "cancel reminder 1"',
    '- "add buy milk to my list" · "list my todos" · "mark 1 done"',
    '- "add 2 kg potatoes to shopping list" · "shopping list" · "bought milk"',
    '- "note: bins go out Tuesday" · "I did push-ups today" · "my habits"',
    '- "daily briefing" · "pomodoro" · "focus 50" · "break" · "stop focus"',
    '',
    '**Memory & style**',
    '- "remember that…" · "forget…" · "what do you remember?"',
    '- "answer briefly" · "detailed answers" · "normal answers"',
    '',
    '**Instant answers**',
    '- Maths: "15 percent of 240" · "tip 15% on $80" · "square root of 144" · "15% tip on $80 split 4" · "loan $300,000 at 6% for 30 years" · "invest $10,000 at 5% for 10 years"',
    '- "500g for $4 or 1kg for $7 which is cheaper" · "$35 an hour annual salary"',
    '- "3pm in Perth in Sydney" · "how many days until 25/12/2026" · "100 km to miles"',
    '- "bmi 70kg 175cm" · "fuel economy 450km 35 litres" · "pace 10km in 50 minutes"',
    '- "scale recipe from 4 to 6 servings: 200g flour, 2 eggs"',
    '- "flip a coin" · "roll 2d6" · "pick from pizza, sushi or burgers"',
    '',
    '**Trackers (all local, offline)**',
    '- Daily scores: "mood 7/10" · "energy 8/10" · "calm 9/10" · "stress 5/10" · "sleep quality 8/10" — then "my scores" for every 7-day average, "clear mood log" to delete one',
    '- "drank 2 glasses of water" · "slept 7.5 hours" · "walked 8000 steps" · "weight 70kg"',
    '- "spent $25 on groceries" · "expenses this month" · "monthly review" · "weekly review"',
    '- "daily briefing" gathers reminders, habits, wellbeing and what is due',
    '',
    '**Tools**',
    '- "generate a strong password" · "make me a passphrase" (never stored)',
    '- "word count: …" · "summarise this: …" (works on attached files)',
    '- "play Shararat on YouTube" · "check my LinkedIn" · "update yourself"',
    '',
    'Anything else, just ask normally — the local model handles it. Typos in commands are forgiven ("remidn me…" works).'
  ].join('\n');
}

module.exports = { detectCommandsRequest, commandsAnswer };
