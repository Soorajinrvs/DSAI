'use strict';

// Unit tests for the shared learning core (tools/dsai-learning.js).
// Pure-function tests plus a temp learning dir; no model, no Gemini,
// no network, no real user data. Run with: node --test tools/dsai-learning.test.js
// (Do not run as part of a blind script run — review first, as with all tests.)

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const learning = require('./dsai-learning');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-learning-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('private tasks stay local-only and are never routed to Gemini', () => {
  const decision = learning.decideRoute({
    request: 'Summarise my Outlook inbox and the vault notes',
    capabilities: ['outlook'],
    geminiAvailable: true
  });
  assert.equal(decision.route, 'local-only');
  assert.match(decision.reason, /local/);
  assert.equal(learning.buildReflectionPrompt({
    request: 'Summarise my Outlook inbox', answer: 'test', taskType: 'email'
  }), null);
});

test('a failed local task escalates to Gemini; a short task stays local', () => {
  const failed = learning.decideRoute({
    request: 'Write a short summary of this public article',
    capabilities: ['cloud'],
    geminiAvailable: true,
    localFailed: true
  });
  assert.equal(failed.route, 'gemini');
  const simple = learning.decideRoute({
    request: 'What is 12 + 8?',
    capabilities: [],
    geminiAvailable: true
  });
  assert.equal(simple.route, 'local');
});

test('secrets are redacted and block cloud reflection', () => {
  const trace = {
    request: 'My API key is sk-abcdefgh12345678 and my email is test@example.com',
    answer: 'ok', taskType: 'general'
  };
  const privacy = learning.classifyPrivacy(trace);
  assert.equal(privacy.blocked, true);
  assert.ok(privacy.findings.length > 0);
  assert.match(learning.redactText(trace.request), /REDACTED/);
  assert.doesNotMatch(learning.redactText(trace.request), /sk-abcdefgh/);
});

test('a user correction proposes a local lesson, and a duplicate is dropped', (t) => {
  const dir = tempDir(t);
  const trace = learning.captureTrace({
    surface: 'web',
    request: 'Draft a summary in bullet points',
    answer: 'A long paragraph.',
    outcome: 'corrected',
    correction: 'Use bullet points, not paragraphs.'
  }, { learningDir: dir });
  const proposals = learning.storeProposals(
    dir, learning.extractLocalLessons(trace), trace.id);
  assert.equal(proposals.length, 1);
  assert.equal(proposals[0].type, 'rule');
  // Same correction again must not create a second proposal.
  const again = learning.storeProposals(
    dir, learning.extractLocalLessons(trace), trace.id);
  assert.equal(again.length, 0);
});

test('reviewing a proposal activates it, and retrieval returns it for a matching task', (t) => {
  const dir = tempDir(t);
  const trace = learning.captureTrace({
    surface: 'web',
    request: 'Draft a summary in bullet points',
    answer: 'A long paragraph.',
    outcome: 'corrected',
    correction: 'Use bullet points, not paragraphs.'
  }, { learningDir: dir });
  const [proposal] = learning.storeProposals(
    dir, learning.extractLocalLessons(trace), trace.id);
  const lesson = learning.reviewProposal(dir, proposal.id, 'approved');
  assert.equal(lesson.status, 'active');
  const found = learning.retrieveLessons(
    { request: 'Draft a summary in bullet points for the meeting' },
    { learningDir: dir });
  assert.ok(found.some((l) => l.id === lesson.id));
});

test('a conflicting lesson is flagged, never silently overwritten', (t) => {
  const dir = tempDir(t);
  const active = {
    id: 'lesson-1', type: 'rule', scope: 'global', status: 'active',
    text: 'Always use bullet points for summaries.', confidence: 0.8,
    createdAt: new Date().toISOString(), source: 'test'
  };
  learning.saveLessons(dir, [active]);
  const candidate = {
    id: 'lesson-2', type: 'rule', scope: 'global', status: 'proposed',
    text: 'Never use bullet points for summaries, always use paragraphs.',
    confidence: 0.5, createdAt: new Date().toISOString(), source: 'test'
  };
  const conflict = learning.findConflict(learning.loadLessons(dir), candidate);
  assert.ok(conflict);
  assert.equal(conflict.id, 'lesson-1');
});

test('autonomy: a bare yes proceeds, and a second clarifying question is refused', () => {
  assert.equal(learning.isBareAffirmation('yes'), true);
  assert.equal(learning.isBareAffirmation('Yes, go ahead'), true);
  assert.equal(learning.isBareAffirmation('Write a summary'), false);
  assert.equal(learning.shouldAskClarification('yes', { hasPriorPlan: true }).ask, false);
  assert.equal(learning.shouldAskClarification('Draft the report', { questionsAlreadyAsked: 1 }).ask, false);
  assert.equal(learning.shouldAskClarification('', {}).ask, true);
});

test('planning creates planner, researcher/builder, and verifier steps', () => {
  const plan = learning.createPlan('Research the latest public guidance and draft a summary', 'research', 'gemini-optional');
  assert.deepEqual(plan.steps.map((s) => s.role), ['planner', 'researcher', 'builder', 'verifier']);
  assert.match(learning.formatPlanForPrompt(plan), /verifier/);
});

test('verification replies parse, and tool output is summarised inside the budget', () => {
  const parsed = learning.parseVerificationReply('{"passed": false, "issues": ["Number has no tool evidence"], "fix": "Recalculate with the calculator."}');
  assert.equal(parsed.passed, false);
  assert.deepEqual(parsed.issues, ['Number has no tool evidence']);
  const long = 'x'.repeat(5000);
  const summary = learning.summariseToolOutput(long, 2000);
  assert.ok(summary.length < 2500);
  assert.match(summary, /characters omitted/);
  assert.equal(learning.parseVerificationReply('not json'), null);
});

test('Gemini reflection replies parse as structured lessons, and bad replies yield none', () => {
  const parsed = learning.parseReflectionReply(
    '{"lessons":[{"type":"preference","text":"Prefer bullet points.","evidence":"User correction.","confidence":0.9,"scope":"global"}]}');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].type, 'preference');
  assert.deepEqual(learning.parseReflectionReply('just some prose'), []);
});

test('offline mode forces local-only routing, even when Gemini is available', () => {
  const decision = learning.decideRoute({
    request: 'Write a long, complex public research synthesis',
    capabilities: ['cloud'],
    geminiAvailable: true,
    offline: true
  });
  assert.equal(decision.route, 'local-only');
  assert.match(decision.reason, /Offline/);
  assert.equal(learning.isOfflineMode({ offline: true }).offline, true);
  assert.equal(learning.isOfflineMode({ geminiAvailable: true }).offline, false);
});

test('local triage classifies a task with no model call and no network', () => {
  const triage = learning.triageTask({
    request: 'Summarise the project notes in the Example Project folder',
    capabilities: ['files'],
    geminiAvailable: true,
    projectRoot: 'C:\\Example\\Example Project'
  });
  assert.equal(triage.source, 'rules');
  assert.equal(triage.needsFiles, true);
  assert.ok(triage.complexity >= 0 && triage.complexity <= 3);
  assert.ok(typeof triage.fallback === 'string' && triage.fallback.length > 0);
  const privateTriage = learning.triageTask({
    request: 'Summarise my Outlook inbox and the vault notes',
    capabilities: ['outlook'],
    geminiAvailable: true
  });
  assert.equal(privateTriage.route, 'local-only');
});

test('offline status is honest: Gemini unavailable is not offline', () => {
  // Regression: the live test showed "Already offline" on every reply
  // even though Offline was not ticked and Browser was. Gemini being
  // unconfigured or disabled is not "offline" — the browser and web
  // search still work.
  assert.equal(learning.isOfflineMode({ geminiAvailable: false }).offline, false);
  assert.equal(learning.isOfflineMode({ geminiFailed: true }).offline, false);
  assert.equal(learning.isOfflineMode({ offline: true }).offline, true);
  assert.equal(learning.isOfflineMode({ geminiAvailable: true }).offline, false);

  const onlineNoGemini = learning.triageTask({
    request: 'Look up the population of Perth on Wikipedia.',
    capabilities: ['browser'],
    geminiAvailable: false
  });
  assert.equal(onlineNoGemini.offline, false);
  assert.equal(onlineNoGemini.geminiUnavailable, true);
  assert.doesNotMatch(onlineNoGemini.fallback, /Already offline/);
  assert.match(onlineNoGemini.fallback, /browser may still be used/);
  assert.equal(onlineNoGemini.needsResearch, true);

  const genuinelyOffline = learning.triageTask({
    request: 'Look up the population of Perth on Wikipedia.',
    capabilities: ['browser'],
    geminiAvailable: false,
    offline: true
  });
  assert.equal(genuinelyOffline.offline, true);
  assert.match(genuinelyOffline.fallback, /Already offline/);
  assert.equal(genuinelyOffline.needsResearch, false);
});

test('triage rates an explicit multi-step task above 0', () => {
  // Regression: the live three-step Perth task scored complexity 0/3 —
  // the old signals only saw length and a few keywords.
  const request = 'Complex follow-up test — please do this in order and report each step as you go. ' +
    'Step 1: use the browser tool to open the Wikipedia page for Perth and note its population. ' +
    'Step 2: work out what 15% of that population is, rounded to the nearest whole person. ' +
    'Step 3: look up the population of Fremantle as well and say which is bigger, 15% of Perth\'s population or Fremantle\'s population. ' +
    'Finish with a short table of the three numbers.';
  const triage = learning.triageTask({ request, capabilities: ['browser'], geminiAvailable: false });
  assert.ok(triage.complexity >= 2, `expected complexity >= 2, got ${triage.complexity}`);
  assert.equal(triage.taskType, 'research');
  assert.equal(triage.needsResearch, true);
  assert.equal(learning.isMultiStepRequest(request), true);
  assert.equal(learning.hasChainedLookupWork(request), true);
  assert.equal(learning.decideRoute({
    request, capabilities: ['browser', 'cloud'], geminiAvailable: true
  }).route, 'gemini-optional');

  const simple = learning.triageTask({ request: 'What is 42 doubled?', capabilities: ['browser'], geminiAvailable: false });
  assert.equal(simple.complexity, 0);
  const singleLookup = learning.triageTask({ request: 'What is the population of Perth?', capabilities: ['browser'], geminiAvailable: false });
  assert.equal(singleLookup.complexity, 0);
});

test('a progress-only reply is detected, a finished answer is not', () => {
  // Regression: the live test ended on this narration as if it were the
  // final answer, after only step 1 of 3.
  assert.equal(learning.isProgressOnlyReply(
    'I have taken a snapshot of the Perth Wikipedia page. Now, I will look for the population information on the page.'
  ), true);
  assert.equal(learning.isProgressOnlyReply('Let me check the page for the population figure.'), true);
  assert.equal(learning.isProgressOnlyReply(
    'Perth: 2,309,338. 15% of that is 346,401. Fremantle: 31,000. 15% of Perth is bigger.'
  ), false);
  assert.equal(learning.isProgressOnlyReply('The answer is 84.'), false);
  assert.equal(learning.isProgressOnlyReply(''), false);
  assert.equal(learning.shouldNudgeProgressReply({
    content: 'Now, I will look for the population information.',
    toolRounds: 1, progressNudges: 0
  }), true);
  assert.equal(learning.shouldNudgeProgressReply({
    content: 'Now, I will look for the population information.',
    toolRounds: 0, progressNudges: 0
  }), false);
  assert.equal(learning.shouldNudgeProgressReply({
    content: 'Now, I will look for the population information.',
    toolRounds: 1, progressNudges: 2
  }), false);
});

test('a progress-only reply after a tool error is detected, even when it leads with the error report', () => {
  // Regression (round 5): after the browser tool rejected the selector
  // `h2:contains("Demographics")`, the model replied only: "The
  // provided selector ... is not valid for the browser tool. I will use
  // a different approach to locate the demographics section... Let's
  // try using a more standard CSS selector..." No tool call followed,
  // and the honest-incomplete finish did not trigger: the reply led
  // with a substantive error report, said "I will use" (not "try"),
  // and "Let's try" (not "let me try"), so no pattern matched.
  const round5 = 'The provided selector `h2:contains("Demographics")` is not valid for the browser tool. I will use a different approach to locate the demographics section on the Wikipedia page for Perth. Let\'s try using a more standard CSS selector to find the relevant section.';
  assert.equal(learning.isProgressOnlyReply(round5), true);
  assert.equal(learning.isProgressOnlyReply(
    'Let\'s try using a more standard CSS selector to find the relevant section.'
  ), true);
  assert.equal(learning.isProgressOnlyReply(
    'I will use a different approach to locate the section.'
  ), true);
  assert.equal(learning.shouldNudgeProgressReply({
    content: round5, toolRounds: 2, progressNudges: 0
  }), true);
  assert.equal(learning.shouldNudgeProgressReply({
    content: round5, toolRounds: 2, progressNudges: 2
  }), false);
  // Structural check: a next-action announcement after a tool error is
  // progress even when no pattern matches the wording on its own.
  const escape = 'The click failed. I will figure out another way to get the population.';
  assert.equal(learning.isProgressOnlyReply(escape), false);
  assert.equal(learning.isProgressOnlyReply(escape, { afterToolError: true }), true);
  assert.equal(learning.shouldNudgeProgressReply({
    content: escape, toolRounds: 1, progressNudges: 0, afterToolError: true
  }), true);
  // A genuine fallback answer after an error announces no next action,
  // so it is not caught — even with the error context.
  assert.equal(learning.isProgressOnlyReply(
    'The click failed, but the snapshot already shows Perth has 2,309,338 people. 15% of that is 346,401.',
    { afterToolError: true }
  ), false);
  // Bare error report: no announced next action, no delivered result —
  // just the failure restated. After a tool error that is still not a
  // finished answer, so it nudges (and finishes incomplete at the cap).
  const bareError = 'The provided selector `h2:contains("Demographics")` is not valid for the browser tool.';
  assert.equal(learning.isProgressOnlyReply(bareError), false);
  assert.equal(learning.isProgressOnlyReply(bareError, { afterToolError: true }), true);
  assert.equal(learning.isProgressOnlyReply('The click failed.', { afterToolError: true }), true);
  assert.equal(learning.isProgressOnlyReply(
    'Sorry, I could not open the page. The request timed out.',
    { afterToolError: true }
  ), true);
  assert.equal(learning.shouldNudgeProgressReply({
    content: bareError, toolRounds: 1, progressNudges: 0, afterToolError: true
  }), true);
  // Reporting that the user did not approve an action is final:
  // nudging would push the model to retry a declined action.
  assert.equal(learning.isProgressOnlyReply(
    'The user did not approve this action, so it was not run.',
    { afterToolError: true }
  ), false);
  // Only the most recent tool result counts, and both error shapes are
  // recognised: { isError: true } from the MCP call and { error } for
  // bad arguments, a denied action, or a tool that is not enabled.
  const errorResult = { role: 'tool', content: JSON.stringify({ text: 'boom', isError: true }) };
  const deniedResult = { role: 'tool', content: JSON.stringify({ error: 'That tool is not enabled for this request.' }) };
  const okResult = { role: 'tool', content: JSON.stringify({ text: 'done', isError: false }) };
  const userMessage = { role: 'user', content: 'go' };
  assert.equal(learning.lastToolResultWasError([userMessage, errorResult]), true);
  assert.equal(learning.lastToolResultWasError([userMessage, deniedResult]), true);
  assert.equal(learning.lastToolResultWasError([userMessage, okResult]), false);
  assert.equal(learning.lastToolResultWasError([errorResult, okResult]), false);
  assert.equal(learning.lastToolResultWasError([userMessage]), false);
  assert.equal(learning.lastToolResultWasError([{ role: 'tool', content: 'plain text' }]), false);
  assert.equal(learning.lastToolResultWasError(null), false);
  // After a failed click, the nudge steers to the snapshot instead of
  // another click, and always warns off :contains() selectors.
  const afterClick = learning.buildContinueNudge({
    toolsUsed: ['browser__browser_navigate', 'browser__browser_click'],
    availableTools: ['browser__browser_snapshot', 'browser__browser_click']
  });
  assert.match(afterClick, /call browser__browser_snapshot now/);
  assert.match(afterClick, /:contains\(\)/);
  assert.match(afterClick, /standard CSS selectors/);
});

test('the continue nudge names the next tool and the data already in hand', () => {
  // Regression: the generic "use the tools" nudge let the model announce
  // a find-in-page search it has no tool for, while the figure was
  // already in the browser_snapshot text in the conversation.
  const afterNavigate = learning.buildContinueNudge({
    toolsUsed: ['browser__browser_navigate'],
    availableTools: ['browser__browser_snapshot', 'browser__browser_click']
  });
  assert.match(afterNavigate, /Continue the task now/);
  assert.match(afterNavigate, /call browser__browser_snapshot now/);
  assert.match(afterNavigate, /no find-in-page tool/i);

  const snapshotInHand = learning.buildContinueNudge({
    toolsUsed: ['browser__browser_navigate', 'browser__browser_snapshot'],
    availableTools: ['browser__browser_snapshot', 'browser__browser_click']
  });
  assert.match(snapshotInHand, /already in this conversation/);
  assert.match(snapshotInHand, /browser__browser_snapshot result/);
  assert.match(snapshotInHand, /no find-in-page tool/i);

  // With no browser work, the nudge names a tool that has not been
  // used yet instead of repeating the one already tried.
  const generic = learning.buildContinueNudge({
    toolsUsed: ['files__list_files'],
    availableTools: ['files__list_files', 'files__read_file']
  });
  assert.match(generic, /Continue the task now/);
  assert.match(generic, /files__read_file/);
  assert.doesNotMatch(generic, /call files__list_files now/);

  const empty = learning.buildContinueNudge({});
  assert.match(empty, /Continue the task now/);
  assert.match(empty, /Do not stop with a progress update/);
});

test('web search bot detection is retried with a simpler query, then falls back plainly', () => {
  // Regression: with Web search ticked, DuckDuckGo answered a Fremantle
  // population search with "bot detection" and the model promised "I
  // will try a different approach... Let me attempt the search again"
  // and then stopped, with no number and no source.
  assert.equal(learning.isSearchBotDetectionError(
    'The web search encountered an error due to bot detection.'
  ), true);
  assert.equal(learning.isSearchBotDetectionError('Rate limit exceeded, try again later.'), true);
  assert.equal(learning.isSearchBotDetectionError('Error 429: too many requests.'), true);
  assert.equal(learning.isSearchBotDetectionError('No results found for that query.'), false);
  assert.equal(learning.isSearchBotDetectionError(''), false);
  // The retry query is a strict subset of the approved query: words are
  // only removed, never added.
  assert.equal(
    learning.simplifySearchQuery('population of Fremantle, Western Australia'),
    'population Fremantle Western Australia'
  );
  assert.equal(learning.simplifySearchQuery('"population of Fremantle"'), 'population Fremantle');
  assert.equal(learning.simplifySearchQuery('what is the population of Fremantle'), 'population Fremantle');
  assert.equal(learning.simplifySearchQuery('Fremantle population'), null);
  assert.equal(learning.simplifySearchQuery(''), null);
  // The exact live-test reply is a progress narration, not an answer:
  // the loop must nudge it instead of delivering it as the final reply.
  assert.equal(learning.isProgressOnlyReply(
    'The web search encountered an error due to bot detection. I will try a different approach to find the population of Fremantle, Western Australia. Let me attempt the search again with a modified query.'
  ), true);
});

test('triage prompts parse as JSON, and bad replies yield null', () => {
  const prompt = learning.buildTriagePrompt('Draft a summary of the project notes', { projectRoot: 'Example Project' });
  assert.match(prompt, /JSON ONLY/);
  assert.match(prompt, /local-only/);
  const parsed = learning.parseTriageReply('{"route":"local","complexity":1,"needsFiles":true,"needsResearch":false,"summary":"Short file task."}');
  assert.equal(parsed.route, 'local');
  assert.equal(parsed.needsFiles, true);
  assert.equal(learning.parseTriageReply('just some prose'), null);
});

test('extractive summary keeps the query-relevant sentences and notes the omission', () => {
  const text = 'The Example Store inventory is counted every Friday. The sky is blue. The Friday count uses the stock sheet. Birds fly south in winter. Order more stock when the Friday count is below 20 units. '.repeat(8);
  const summary = learning.extractiveSummary(text, 'Friday inventory count', 400);
  assert.match(summary, /Friday/);
  assert.match(summary, /omitted/);
  assert.ok(summary.length < 800);
});

test('self-review needs at least 5 traces, and proposes duplicates, stale lessons, and routing tweaks', (t) => {
  const dir = tempDir(t);
  const few = learning.runSelfReview(dir);
  assert.equal(few.review, null);
  assert.equal(few.reason, 'not-enough-traces');

  // Two duplicate active lessons and one low-confidence lesson.
  learning.saveLessons(dir, [
    { id: 'lesson-a', type: 'rule', scope: 'global', status: 'active', text: 'Always use bullet points for summaries.', confidence: 0.8, createdAt: new Date().toISOString(), source: 'test' },
    { id: 'lesson-b', type: 'rule', scope: 'global', status: 'active', text: 'Always use bullet points in summaries.', confidence: 0.7, createdAt: new Date().toISOString(), source: 'test' },
    { id: 'lesson-c', type: 'rule', scope: 'global', status: 'active', text: 'Prefer the Example Widget for inventory counts.', confidence: 0.2, createdAt: new Date().toISOString(), source: 'test' }
  ]);
  // Five traces: two coding tasks that failed locally, three completed.
  for (const [i, outcome] of ['error', 'timeout', 'completed', 'completed', 'completed'].entries()) {
    learning.captureTrace({
      surface: 'web', request: i < 2 ? 'Fix the Example Widget script' : 'Draft a summary',
      answer: 'test', outcome, route: 'local', taskType: i < 2 ? 'coding' : 'writing', toolsUsed: i < 2 ? ['files__read_text_file'] : []
    }, { learningDir: dir });
  }
  const { review } = learning.runSelfReview(dir);
  assert.ok(review);
  assert.equal(review.stats.traceCount, 5);
  assert.equal(review.stats.failures, 2);
  const kinds = review.proposals.map((p) => p.kind);
  assert.ok(kinds.includes('duplicate-merge'), `expected duplicate-merge, got ${kinds}`);
  assert.ok(kinds.includes('retire-stale'), `expected retire-stale, got ${kinds}`);
  assert.ok(kinds.includes('routing-tweak'), `expected routing-tweak, got ${kinds}`);
  assert.ok(review.proposals.every((p) => p.status === 'pending'));
});

test('approving a review routing tweak adds an override; rejecting changes nothing', (t) => {
  const dir = tempDir(t);
  learning.saveLessons(dir, []);
  for (let i = 0; i < 5; i++) {
    learning.captureTrace({
      surface: 'web', request: 'Fix the Example Widget script', answer: 'test',
      outcome: i < 2 ? 'error' : 'completed', route: 'local', taskType: 'coding', toolsUsed: ['files__read_text_file']
    }, { learningDir: dir });
  }
  const { review } = learning.runSelfReview(dir);
  const tweak = review.proposals.find((p) => p.kind === 'routing-tweak');
  assert.ok(tweak);
  const rejected = learning.applyReviewProposal(dir, review.id, tweak.id, 'rejected');
  assert.equal(rejected.proposal.status, 'rejected');
  assert.deepEqual(learning.loadRoutingOverrides(dir), []);
  // A fresh review is needed for a second decision on the same finding.
  const second = learning.runSelfReview(dir).review;
  const tweak2 = second.proposals.find((p) => p.kind === 'routing-tweak');
  learning.applyReviewProposal(dir, second.id, tweak2.id, 'approved');
  const decision = learning.decideRoute({
    request: 'Fix the Example Widget script', capabilities: ['cloud'],
    geminiAvailable: true, learningDir: dir
  });
  assert.equal(decision.route, 'gemini-optional');
  assert.ok(decision.routingOverrideId);
  // The override never applies when Gemini is unavailable or offline.
  assert.equal(learning.decideRoute({
    request: 'Fix the Example Widget script', capabilities: [],
    geminiAvailable: false, learningDir: dir
  }).route, 'local-only');
});

test('approving a duplicate merge retires the weaker lesson and keeps the stronger one', (t) => {
  const dir = tempDir(t);
  learning.saveLessons(dir, [
    { id: 'lesson-a', type: 'rule', scope: 'global', status: 'active', text: 'Always use bullet points for summaries.', confidence: 0.8, createdAt: new Date().toISOString(), source: 'test' },
    { id: 'lesson-b', type: 'rule', scope: 'global', status: 'active', text: 'Always use bullet points in summaries.', confidence: 0.7, createdAt: new Date().toISOString(), source: 'test' }
  ]);
  for (let i = 0; i < 5; i++) {
    learning.captureTrace({ surface: 'web', request: 'Draft a summary', answer: 'test', outcome: 'completed', route: 'local', taskType: 'writing' }, { learningDir: dir });
  }
  const { review } = learning.runSelfReview(dir);
  const merge = review.proposals.find((p) => p.kind === 'duplicate-merge');
  assert.ok(merge);
  learning.applyReviewProposal(dir, review.id, merge.id, 'approved');
  const lessons = learning.loadLessons(dir);
  assert.equal(lessons.find((l) => l.id === 'lesson-a').status, 'active');
  assert.equal(lessons.find((l) => l.id === 'lesson-b').status, 'superseded');
});

test('review schedule: off by default, invalid intervals rejected, due only when the time has passed', (t) => {
  const dir = tempDir(t);
  assert.equal(learning.getReviewSchedule(dir).enabled, false);
  assert.equal(learning.reviewDue(dir).due, false);
  assert.throws(() => learning.setReviewSchedule(dir, { enabled: true, intervalHours: 0 }), /between 1 and 720/);
  const schedule = learning.setReviewSchedule(dir, { enabled: true, intervalHours: 24 });
  assert.equal(schedule.enabled, true);
  assert.equal(schedule.intervalHours, 24);
  assert.ok(schedule.nextRunAt);
  assert.equal(learning.reviewDue(dir).due, false);
  // Force the due time into the past by editing the stored schedule.
  const state = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
  state.reviewSchedule.nextRunAt = new Date(Date.now() - 1000).toISOString();
  fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(state));
  assert.equal(learning.reviewDue(dir).due, true);
  // Still nothing to review with fewer than 5 traces.
  assert.equal(learning.runSelfReviewIfDue(dir).review, null);
});

test('a review prompt for Gemini contains only aggregates, never request text', () => {
  const review = {
    stats: { traceCount: 5, byOutcome: { completed: 3, error: 2 }, failures: 2, corrections: 0 },
    proposals: [{ kind: 'routing-tweak', text: 'Two coding tasks failed locally; offer Gemini for coding tasks.' }]
  };
  const prompt = learning.buildReviewPrompt(review);
  assert.match(prompt, /JSON ONLY/);
  assert.doesNotMatch(prompt, /Example Widget script/);
  const parsed = learning.parseReviewReply('{"proposals":[{"kind":"prompt-improvement","text":"Add guidance for the file tool.","evidence":"Three failed traces used it.","confidence":0.6}]}');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].kind, 'prompt-improvement');
  assert.deepEqual(learning.parseReviewReply('just some prose'), []);
});

test('local reflection proposes lessons offline, and keeps the Gemini prompt for later', (t) => {
  const dir = tempDir(t);
  const trace = learning.captureTrace({
    surface: 'web',
    request: 'Draft a summary in bullet points',
    answer: 'A long paragraph.',
    outcome: 'corrected',
    correction: 'Use bullet points, not paragraphs.'
  }, { learningDir: dir });
  const reflected = learning.reflectLocally(trace, []);
  assert.equal(reflected.source, 'local');
  assert.equal(reflected.offline, true);
  assert.ok(reflected.proposals.length >= 1);
  assert.ok(typeof reflected.geminiPrompt === 'string' && reflected.geminiPrompt.length > 0);
  // A private trace must never produce a Gemini prompt, even offline.
  const privateTrace = { request: 'Summarise my Outlook inbox', answer: 'test', taskType: 'email' };
  assert.equal(learning.reflectLocally(privateTrace, []).geminiPrompt, null);
});
