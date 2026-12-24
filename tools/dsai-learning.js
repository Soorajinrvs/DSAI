'use strict';

/*
 * DSAI Ultra — shared continuous-learning core.
 *
 * One module, used by the web chat (tools/dsai-web.js) and described to
 * Continue in continue-rules/dsai.md, so both surfaces learn the same way
 * from the same store.
 *
 * Loop: Capture -> Reflect -> Distill -> Store -> Retrieve -> Apply
 *
 *   Capture   every finished task becomes a trace (request, plan, tools
 *             used, answer, outcome, user feedback). Traces are local only.
 *   Reflect   Gemini (the teacher) reviews a redacted trace and proposes
 *             reusable lessons. Local-only fallback extracts a lesson from
 *             an explicit user correction or a tool failure — no cloud call.
 *   Distill   proposals are validated, de-duplicated and checked for
 *             conflicts. Nothing silently overwrites an existing lesson.
 *   Store     layered JSON files, local only (see learningDir below):
 *               traces.jsonl   episodic log, one trace per line
 *               lessons.json   validated lessons / rules / preferences
 *               proposals.json lessons waiting for user review
 *               reviews.json   scheduled self-review reports + proposals
 *               state.json     { learningPaused, counts, lastPrunedAt,
 *                                reviewSchedule, routingOverrides }
 *   Retrieve  before a task, only the top 3-5 lessons matching the task
 *             (same scope / task type / keywords) are injected, so the
 *             8,192-token local context is not flooded.
 *   Apply     the local model works with those lessons; the outcome of
 *             that work is captured again, closing the loop.
 *
 * Self-review (scheduled, scoped — see runSelfReview below): a periodic
 * local pass over recent traces that proposes lesson clean-up
 * (duplicates, stale / low-confidence lessons, conflicts), routing
 * tweaks, and prompt/tool improvements. Every proposal waits for the
 * user to approve it in the Learning panel — a review never rewrites
 * lessons, routing, or prompts by itself. The one thing an approved
 * routing proposal can change is a data-driven routing override in
 * state.json (consulted by decideRoute); approved prompt proposals are
 * recorded as notes for a code/doc edit, never applied silently.
 *
 * Privacy: nothing is sent to Gemini without passing the privacy gate in
 * this file AND the existing Windows approval dialog in
 * tools/cloud-assist-mcp.ps1. Private tasks stay local-only, always.
 * The Gemini API key is never read here; it stays in
 * %USERPROFILE%\.continue\.env and is read only by cloud-assist-mcp.ps1.
 *
 * This module has no side effects on require(). All file access goes
 * through the small store functions below, and only inside learningDir.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const GEMINI_MODEL = 'gemini-3.6-flash';
const LOCAL_CONTEXT_TOKENS = 8192;
const LESSON_BUDGET_TOKENS = 900;
const MAX_LESSONS_PER_TASK = 5;
const MAX_TRACE_CHARS = 12000;
const MAX_TRACES_KEPT = 500;
const MAX_LESSONS_KEPT = 200;
const MAX_REVIEWS_KEPT = 20;
const REVIEW_MIN_TRACES = 5;
const REVIEW_DEFAULT_INTERVAL_HOURS = 168; // weekly
const REVIEW_MAX_TRACES = 100;
const REVIEW_STALE_DAYS = 30;
const REVIEW_KINDS = new Set(['duplicate-merge', 'conflict-resolve', 'retire-stale', 'routing-tweak', 'prompt-improvement', 'lesson-consolidation']);

const LESSON_TYPES = new Set(['rule', 'preference', 'mistake', 'fact', 'workflow']);
const LESSON_SCOPES = new Set(['global', 'project', 'task-type']);
const LESSON_STATUSES = new Set(['proposed', 'active', 'rejected', 'superseded']);
const FEEDBACK_VALUES = new Set(['accepted', 'corrected', 'reasked', 'up', 'down', 'regenerated']);

function defaultLearningDir() {
  if (process.env.DSAI_LEARNING_DIR) return process.env.DSAI_LEARNING_DIR;
  // Windows: %LOCALAPPDATA%\DSAI\learning — outside the repo, never committed.
  // Anything else: ~/.local/share/DSAI/learning.
  const base = process.env.LOCALAPPDATA ||
    path.join(os.homedir(), '.local', 'share');
  return path.join(base, 'DSAI', 'learning');
}

function learningDir(overrides = {}) {
  return overrides.learningDir || defaultLearningDir();
}

function approxTokens(text) {
  if (typeof text !== 'string' || !text) return 0;
  return Math.ceil(text.length / 4);
}

function safeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function normaliseText(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function keywords(text) {
  const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'you', 'please', 'what', 'how', 'when', 'then', 'have', 'does', 'will', 'can', 'use', 'used', 'using']);
  return [...new Set(normaliseText(text).split(' ').filter((w) => w.length > 2 && !stop.has(w)))];
}

/* ------------------------------------------------------------------ */
/* Privacy gate — runs locally, before ANY cloud reflection.           */
/* ------------------------------------------------------------------ */

// Patterns that must never leave this computer in a Gemini prompt.
const SECRET_PATTERNS = [
  /sk-[a-z0-9]{16,}/i,
  /ghp_[a-z0-9]{20,}/i,
  /AIza[0-9A-Za-z_-]{20,}/,
  /xox[baprs]-[a-z0-9-]{10,}/i,
  /(?:api[_-]?key|passwd|password|secret|token)\s*[:=]\s*\S{6,}/i,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b\d{4}[- ]\d{4}[- ]\d{4}[- ]\d{4}\b/
];
const PII_PATTERNS = [
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  /\b\d{3}[- ]\d{3}[- ]\d{4}\b/,
  /\b\d{1,5}\s+[A-Za-z0-9 .'-]+(?:Street|St|Road|Rd|Avenue|Ave|Drive|Dr|Lane|Ln|Court|Ct)\b/i
];
const PRIVATE_MARKERS = [
  'vault', 'passphrase', 'private/', 'private\\', '.vault', '.env',
  'outlook', 'inbox', 'signed-in', 'bank', 'salary', 'account number'
];

function redactText(text) {
  let out = String(text || '');
  for (const pattern of SECRET_PATTERNS) out = out.replace(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`), '[REDACTED SECRET]');
  for (const pattern of PII_PATTERNS) out = out.replace(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`), '[REDACTED]');
  return out;
}

function classifyPrivacy(input) {
  const text = [
    input.request, input.answer, input.correction,
    ...(input.toolResults || []), ...(input.files || [])
  ].filter(Boolean).join('\n');
  const lower = text.toLowerCase();
  const findings = [];
  if (SECRET_PATTERNS.some((p) => p.test(text))) findings.push('secret-or-credential-like text');
  if (/\b(vault|passphrase|\.vault)\b/i.test(text)) findings.push('vault content');
  if (/\b(private|personal)\b.{0,40}\b(email|document|file|code)\b/i.test(text)) findings.push('private email/document/code');
  if (PRIVATE_MARKERS.some((m) => lower.includes(m)) && /outlook|inbox|email/i.test(lower)) findings.push('email content');
  if ((input.capabilities || []).includes('outlook') && /outlook|inbox/i.test(lower)) findings.push('Outlook content');
  return {
    // Block cloud reflection entirely when any of these fire.
    blocked: findings.length > 0,
    findings,
    // Safe, redacted copy for a Gemini reflection prompt — empty when blocked.
    redactedRequest: findings.length ? '' : redactText(input.request || ''),
    redactedTrace: findings.length ? '' : redactText(traceSummaryText(input))
  };
}

function traceSummaryText(trace) {
  return [
    `Request: ${trace.request || ''}`,
    `Task type: ${trace.taskType || 'general'}`,
    `Tools used: ${(trace.toolsUsed || []).join(', ') || 'none'}`,
    `Outcome: ${trace.outcome || 'unknown'}`,
    trace.feedback ? `User feedback: ${trace.feedback}` : '',
    trace.correction ? `User correction: ${trace.correction}` : '',
    `Answer (first 2000 chars): ${(trace.answer || '').slice(0, 2000)}`
  ].filter(Boolean).join('\n');
}

/* ------------------------------------------------------------------ */
/* Deterministic routing — rules first, model judgement second.        */
/* Decides local vs Gemini, and whether a task may be reflected on.    */
/* ------------------------------------------------------------------ */

function detectTaskType(request) {
  const text = String(request || '').toLowerCase();
  if (/\b(code|debug|fix|function|script|compile|error)\b/.test(text)) return 'coding';
  if (/\b(write|draft|email|letter|summary|summarise|summarize|rewrite)\b/.test(text)) return 'writing';
  if (/\b(calc|calculate|total|budget|percent|how much|add|multiply)\b/.test(text)) return 'calculation';
  if (/\b(outlook|email|inbox|send|draft)\b/.test(text)) return 'email';
  if (/\b(file|folder|document|word|excel|spreadsheet)\b/.test(text)) return 'files';
  if (/\b(search|latest|current|news|web|wikipedia|browser|look\s+up)\b/.test(text)) return 'research';
  if (/\b(plan|schedule|organise|organize|project)\b/.test(text)) return 'planning';
  return 'general';
}

function decideRoute(input) {
  const privacy = classifyPrivacy(input);
  const taskType = input.taskType || detectTaskType(input.request);
  const failedLocally = Boolean(input.localFailed || input.localTimedOut || input.localError);
  const longOrComplex = (input.request || '').length > 1500 ||
    /\b(multi-step|compare|analyse|analyze|synthesis|several files|whole project)\b/i.test(input.request || '') ||
    isMultiStepRequest(input.request) || hasChainedLookupWork(input.request);
  if (privacy.blocked) {
    return { route: 'local-only', taskType, reason: `Private content (${privacy.findings.join('; ')}). Must stay local; never escalate to Gemini.`, privacy };
  }
  // Offline-first: when the user (or the environment) says offline, or
  // Gemini already failed, Gemini is not an option at all — the task
  // stays local and still completes. Gemini is an enhancement, never
  // a dependency for core work.
  if (input.offline === true || process.env.DSAI_OFFLINE === '1' || process.env.DSAI_OFFLINE === 'true') {
    return { route: 'local-only', taskType, reason: 'Offline mode: no internet/Gemini. Work locally with files, lessons, and the project index.', privacy };
  }
  if (!input.geminiAvailable) {
    return { route: 'local-only', taskType, reason: 'Gemini is not configured or the user did not enable cloud help. Work locally.', privacy };
  }
  // User-approved routing overrides from a scheduled self-review
  // (state.json, applied only by approving a review proposal). They sit
  // after the privacy/offline gates above, so no override can ever send
  // private content to Gemini or run while offline. An override that
  // asks for Gemini is ignored when Gemini is not available.
  const override = findRoutingOverride(learningDir(input), taskType, input.geminiAvailable);
  if (override) {
    return { route: override.route, taskType, reason: `Approved self-review override (${override.reason}).`, privacy, routingOverrideId: override.id };
  }
  if (failedLocally) {
    return { route: 'gemini', taskType, reason: 'Local model failed or timed out; escalate to Gemini (after approval) and learn from the failure.', privacy };
  }
  if (longOrComplex || taskType === 'research' || taskType === 'coding') {
    return { route: 'gemini-optional', taskType, reason: 'Long/complex task where Gemini is likely to help; offer escalation, do not force it.', privacy };
  }
  return { route: 'local', taskType, reason: 'Local-sufficient task; keep it on this computer.', privacy };
}

/* ------------------------------------------------------------------ */
/* Store — plain JSON files inside learningDir, local only.            */
/* ------------------------------------------------------------------ */

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function filePaths(dir) {
  return {
    traces: path.join(dir, 'traces.jsonl'),
    lessons: path.join(dir, 'lessons.json'),
    proposals: path.join(dir, 'proposals.json'),
    reviews: path.join(dir, 'reviews.json'),
    state: path.join(dir, 'state.json')
  };
}

function loadReviews(dir) { return readJsonArray(filePaths(dir).reviews); }

function saveReviews(dir, reviews) {
  writeJson(filePaths(dir).reviews, reviews.slice(-MAX_REVIEWS_KEPT));
}

function getReviewSchedule(dir) {
  const state = readState(dir);
  const schedule = state.reviewSchedule || {};
  return {
    enabled: schedule.enabled === true,
    intervalHours: typeof schedule.intervalHours === 'number' ? schedule.intervalHours : REVIEW_DEFAULT_INTERVAL_HOURS,
    lastRunAt: schedule.lastRunAt || state.lastReviewAt || null,
    nextRunAt: schedule.nextRunAt || null,
    lastReviewId: schedule.lastReviewId || null
  };
}

function setReviewSchedule(dir, input = {}) {
  const intervalHours = Number(input.intervalHours);
  if (input.intervalHours !== undefined && (!Number.isFinite(intervalHours) || intervalHours < 1 || intervalHours > 720)) {
    throw new Error('Review interval must be between 1 and 720 hours.');
  }
  const state = readState(dir);
  const previous = state.reviewSchedule || {};
  const enabled = input.enabled === undefined ? (previous.enabled === true) : Boolean(input.enabled);
  const interval = input.intervalHours === undefined
    ? (previous.intervalHours || REVIEW_DEFAULT_INTERVAL_HOURS)
    : intervalHours;
  const lastRunAt = previous.lastRunAt || state.lastReviewAt || null;
  state.reviewSchedule = {
    enabled,
    intervalHours: interval,
    lastRunAt,
    nextRunAt: enabled
      ? new Date((lastRunAt ? Date.parse(lastRunAt) : Date.now()) + interval * 60 * 60 * 1000).toISOString()
      : null,
    lastReviewId: previous.lastReviewId || null
  };
  writeJson(filePaths(dir).state, state);
  return getReviewSchedule(dir);
}

// Routing overrides live in state.json and are applied only when a user
// approves a routing proposal from a self-review. They are visible data,
// not code, and can be removed by rejecting/deleting the override —
// see applyReviewProposal() and removeRoutingOverride().
function loadRoutingOverrides(dir) {
  const state = readState(dir);
  return Array.isArray(state.routingOverrides) ? state.routingOverrides : [];
}

function findRoutingOverride(dir, taskType, geminiAvailable) {
  const overrides = loadRoutingOverrides(dir);
  const match = overrides.find((o) => o.taskType === taskType && (o.route === 'gemini' || o.route === 'gemini-optional' || o.route === 'local'));
  if (!match) return null;
  if ((match.route === 'gemini' || match.route === 'gemini-optional') && !geminiAvailable) return null;
  return match;
}

function removeRoutingOverride(dir, overrideId) {
  const state = readState(dir);
  state.routingOverrides = (state.routingOverrides || []).filter((o) => o.id !== overrideId);
  writeJson(filePaths(dir).state, state);
  return true;
}

function readJsonArray(file, fallback = []) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function readState(dir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePaths(dir).state, 'utf8'));
    return { learningPaused: false, ...parsed };
  } catch {
    return { learningPaused: false, tracesRecorded: 0, lessonsActive: 0, lastPrunedAt: null };
  }
}

function writeJson(file, value) {
  // Write to a temp file in the same folder, then rename, so a crash
  // never leaves a half-written lessons file behind.
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, file);
}

function loadLessons(dir) { return readJsonArray(filePaths(dir).lessons); }
function loadProposals(dir) { return readJsonArray(filePaths(dir).proposals); }

function saveLessons(dir, lessons) {
  writeJson(filePaths(dir).lessons, lessons);
  const state = readState(dir);
  state.lessonsActive = lessons.filter((l) => l.status === 'active').length;
  writeJson(filePaths(dir).state, state);
}

/* ------------------------------------------------------------------ */
/* Capture — turn a finished task into a trace.                        */
/* ------------------------------------------------------------------ */

function captureTrace(input, overrides = {}) {
  const dir = learningDir(overrides);
  const privacy = classifyPrivacy(input);
  const trace = {
    id: input.id || safeId(),
    createdAt: new Date().toISOString(),
    surface: input.surface || 'web', // 'web' | 'continue'
    scope: input.scope || 'global',
    project: input.project || null,
    taskType: input.taskType || detectTaskType(input.request),
    request: String(input.request || '').slice(0, MAX_TRACE_CHARS),
    plan: input.plan || null,
    toolsUsed: Array.isArray(input.toolsUsed) ? [...new Set(input.toolsUsed)] : [],
    answer: String(input.answer || '').slice(0, MAX_TRACE_CHARS),
    outcome: input.outcome || 'unknown', // completed | error | timeout | cancelled | corrected
    route: input.route || null, // local | local-only | gemini-optional | gemini — what the router chose
    feedback: input.feedback || null,
    correction: input.correction ? String(input.correction).slice(0, 4000) : null,
    durationMs: input.durationMs ?? null,
    lessonsApplied: Array.isArray(input.lessonsApplied) ? input.lessonsApplied : [],
    privacyBlocked: privacy.blocked,
    privacyFindings: privacy.findings,
    reflected: false,
    learnedFrom: false
  };
  ensureDir(dir);
  fs.appendFileSync(filePaths(dir).traces, `${JSON.stringify(trace)}\n`, 'utf8');
  // Keep the episodic log bounded: drop the oldest traces past the cap.
  pruneTraces(dir);
  const state = readState(dir);
  state.tracesRecorded = (state.tracesRecorded || 0) + 1;
  writeJson(filePaths(dir).state, state);
  return trace;
}

function loadTraces(dir, limit = 100) {
  try {
    const lines = fs.readFileSync(filePaths(dir).traces, 'utf8').split('\n').filter(Boolean);
    return lines.slice(-limit).map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

function pruneTraces(dir) {
  try {
    const lines = fs.readFileSync(filePaths(dir).traces, 'utf8').split('\n').filter(Boolean);
    if (lines.length <= MAX_TRACES_KEPT) return;
    fs.writeFileSync(filePaths(dir).traces, `${lines.slice(-MAX_TRACES_KEPT).join('\n')}\n`, 'utf8');
  } catch { /* no traces yet — nothing to prune */ }
}

/* ------------------------------------------------------------------ */
/* Reflect / distill — Gemini proposes, local fallback covers the rest.*/
/* ------------------------------------------------------------------ */

function buildReflectionPrompt(trace, existingLessons = []) {
  const privacy = classifyPrivacy(trace);
  if (privacy.blocked) return null; // Never build a cloud prompt for private traces.
  return [
    'You are the teacher for a local assistant. Review the task trace below and propose reusable lessons.',
    'Reply with JSON ONLY, in this exact shape: {"lessons":[{"type":"rule|preference|mistake|fact|workflow","text":"one clear sentence","evidence":"what in the trace supports this","confidence":0.0-1.0,"scope":"global|project|task-type"}]}',
    'Rules: propose at most 3 lessons. Propose nothing if nothing is reusable. Do not invent facts, names, or numbers not in the trace. Do not repeat the answer. A user correction is strong evidence; a tool failure is evidence for a "mistake" lesson.',
    `Existing lessons (do not duplicate these): ${existingLessons.map((l) => l.text).join(' | ') || 'none'}`,
    '--- TRACE (redacted) ---',
    privacy.redactedTrace
  ].join('\n');
}

function parseReflectionReply(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return [];
  let parsed;
  try { parsed = JSON.parse(match[0]); } catch { return []; }
  const raw = Array.isArray(parsed.lessons) ? parsed.lessons : [];
  return raw.slice(0, 3).map((item) => {
    if (!item || typeof item.text !== 'string' || !item.text.trim()) return null;
    const type = LESSON_TYPES.has(item.type) ? item.type : 'rule';
    const scope = LESSON_SCOPES.has(item.scope) ? item.scope : 'global';
    const confidence = typeof item.confidence === 'number'
      ? Math.max(0, Math.min(1, item.confidence)) : 0.5;
    return {
      id: safeId(), type, scope, status: 'proposed',
      text: item.text.trim().slice(0, 500),
      evidence: typeof item.evidence === 'string' ? item.evidence.slice(0, 500) : '',
      confidence, createdAt: new Date().toISOString(), source: 'gemini-reflection'
    };
  }).filter(Boolean);
}

// Local-only fallback: no cloud call. A correction or a failure is
// enough, on its own, to propose a lesson. Never invents one otherwise.
function extractLocalLessons(trace) {
  const lessons = [];
  if (trace.correction) {
    lessons.push({
      id: safeId(), type: 'rule', scope: trace.scope || 'global', status: 'proposed',
      text: `When asked something like "${String(trace.request || '').slice(0, 120)}", prefer the user's correction: ${String(trace.correction).slice(0, 200)}`,
      evidence: 'User correction on this task.', confidence: 0.8,
      createdAt: new Date().toISOString(), source: 'local-correction'
    });
  }
  if (trace.outcome === 'error' || trace.outcome === 'timeout') {
    lessons.push({
      id: safeId(), type: 'mistake', scope: trace.scope || 'global', status: 'proposed',
      text: `A ${trace.taskType || 'general'} task failed (${trace.outcome}) with tools: ${(trace.toolsUsed || []).join(', ') || 'none'}. Try a narrower request, or escalate to Gemini, instead of repeating the same steps.`,
      evidence: `Trace ${trace.id} outcome=${trace.outcome}.`, confidence: 0.6,
      createdAt: new Date().toISOString(), source: 'local-failure'
    });
  }
  return lessons;
}

function findDuplicate(lessons, candidate) {
  const candWords = new Set(keywords(candidate.text));
  if (!candWords.size) return null;
  return lessons.find((lesson) => {
    const words = new Set(keywords(lesson.text));
    const shared = [...candWords].filter((w) => words.has(w)).length;
    return shared / Math.max(candWords.size, words.size) >= 0.6;
  }) || null;
}

function findConflict(lessons, candidate) {
  // Conservative conflict check: same scope + task area, but the new
  // text contains an opposite instruction ("never" vs "always", "do"
  // vs "do not"). Flag it for the user — never auto-resolve.
  const cand = normaliseText(candidate.text);
  return lessons.find((lesson) => {
    if (lesson.status !== 'active' || lesson.scope !== candidate.scope) return false;
    const existing = normaliseText(lesson.text);
    const shared = keywords(lesson.text).filter((w) => keywords(candidate.text).includes(w));
    if (shared.length < 2) return false;
    const opposite = (/never/.test(existing) && /always/.test(cand)) ||
      (/always/.test(existing) && /never/.test(cand)) ||
      (/\bdo not\b/.test(existing) && /\bdo\b/.test(cand) && !/\bdo not\b/.test(cand));
    return opposite;
  }) || null;
}

function storeProposals(dir, proposals, traceId) {
  const existing = loadProposals(dir);
  const lessons = loadLessons(dir);
  const kept = [];
  for (const proposal of proposals) {
    if (findDuplicate(lessons, proposal) || findDuplicate(existing, proposal)) continue;
    const conflict = findConflict(lessons, proposal);
    kept.push({ ...proposal, sourceTraceId: traceId, conflictWith: conflict ? conflict.id : null });
  }
  if (!kept.length) return [];
  writeJson(filePaths(dir).proposals, [...existing, ...kept].slice(-100));
  return kept;
}

function reviewProposal(dir, proposalId, decision, editedText) {
  const proposals = loadProposals(dir);
  const index = proposals.findIndex((p) => p.id === proposalId);
  if (index === -1) return null;
  const [proposal] = proposals.splice(index, 1);
  writeJson(filePaths(dir).proposals, proposals);
  if (decision === 'rejected') {
    const lessons = loadLessons(dir);
    saveLessons(dir, [...lessons, { ...proposal, status: 'rejected', reviewedAt: new Date().toISOString() }]);
    return { ...proposal, status: 'rejected' };
  }
  if (decision !== 'approved') return null;
  const lesson = {
    ...proposal,
    text: typeof editedText === 'string' && editedText.trim() ? editedText.trim().slice(0, 500) : proposal.text,
    status: 'active', reviewedAt: new Date().toISOString()
  };
  const lessons = loadLessons(dir);
  if (lesson.conflictWith) {
    const old = lessons.find((l) => l.id === lesson.conflictWith);
    if (old) old.status = 'superseded';
  }
  saveLessons(dir, [...lessons.filter((l) => l.status === 'active'), lesson].slice(-MAX_LESSONS_KEPT));
  return lesson;
}

function deleteLesson(dir, lessonId) {
  const lessons = loadLessons(dir).filter((l) => l.id !== lessonId);
  saveLessons(dir, lessons);
  writeJson(filePaths(dir).proposals, loadProposals(dir).filter((p) => p.id !== lessonId));
  return true;
}

function setLearningPaused(dir, paused) {
  const state = readState(dir);
  state.learningPaused = Boolean(paused);
  writeJson(filePaths(dir).state, state);
  return state;
}

/* ------------------------------------------------------------------ */
/* Retrieve — top lessons only, inside a token budget.                 */
/* ------------------------------------------------------------------ */

function scoreLesson(lesson, request, taskType, scope, project) {
  let score = 0;
  if (lesson.scope === 'global') score += 1;
  if (lesson.scope === scope) score += 3;
  if (lesson.scope === 'project' && lesson.project === project) score += 3;
  const requestWords = new Set(keywords(request));
  const lessonWords = keywords(lesson.text);
  score += lessonWords.filter((w) => requestWords.has(w)).length * 2;
  if (lesson.taskType === taskType) score += 2;
  score += (lesson.confidence || 0.5);
  return score;
}

function retrieveLessons(input, overrides = {}) {
  const dir = learningDir(overrides);
  if (readState(dir).learningPaused) return [];
  const lessons = loadLessons(dir).filter((l) => l.status === 'active');
  const taskType = input.taskType || detectTaskType(input.request);
  const scored = lessons
    .map((lesson) => ({ lesson, score: scoreLesson(lesson, input.request || '', taskType, input.scope || 'global', input.project || null) }))
    .filter(({ score }) => score >= 3)
    .sort((a, b) => b.score - a.score);
  const picked = [];
  let tokens = 0;
  for (const { lesson } of scored) {
    if (picked.length >= MAX_LESSONS_PER_TASK) break;
    const cost = approxTokens(lesson.text) + 8;
    if (tokens + cost > LESSON_BUDGET_TOKENS) break;
    picked.push(lesson);
    tokens += cost;
  }
  return picked;
}

function formatLessonsForPrompt(lessons) {
  if (!lessons.length) return '';
  return 'What you have learned from earlier tasks (apply these; do not repeat the mistakes they describe):\n' +
    lessons.map((l, i) => `${i + 1}. [${l.type}] ${l.text}`).join('\n');
}

// Trim chat history so system prompt + lessons + history fit the
// 8,192-token local window. Keeps the newest messages; drops the oldest
// user/assistant pairs first. Never drops the latest user message.
function trimMessagesForContext(messages, lessonText = '', historyBudgetTokens = null) {
  const budget = Number.isFinite(historyBudgetTokens) && historyBudgetTokens > 0
    ? historyBudgetTokens
    : LOCAL_CONTEXT_TOKENS - LESSON_BUDGET_TOKENS - 512; // 512 reserved for the reply
  const trimmed = [...messages];
  while (trimmed.length > 1 && approxTokens(JSON.stringify(trimmed)) + approxTokens(lessonText) > budget) {
    trimmed.splice(0, 1);
  }
  return trimmed;
}

/* ------------------------------------------------------------------ */
/* Autonomy — complete the task, do not annoy the user.                */
/* At most ONE clarifying question, only when truly blocked. Otherwise */
/* infer a sensible default, act, report what was assumed, and let a  */
/* correction become a lesson. This never bypasses the hard guards:    */
/* external send/delete/publish still needs approval, and private /   */
/* vault content never goes to Gemini.                                 */
/* ------------------------------------------------------------------ */

const MAX_CLARIFYING_QUESTIONS = 1;
const BARE_AFFIRMATIONS = /^\s*(yes|yeah|yep|yup|ok|okay|go ahead|do it|proceed|continue|sure|please do)\s*[.!?]?\s*$/i;

function isBareAffirmation(text) {
  const normalized = String(text || '').trim().toLowerCase().replace(/[.,!?]+/g, ' ').replace(/\s+/g, ' ').trim();
  return /^(yes|yeah|yep|yup|ok|okay|sure|please do|go ahead|do it|proceed|continue|yes go ahead|yes please|ok go ahead|okay go ahead)$/.test(normalized);
}

// Returns true only when the task is truly blocked: no usable request,
// or the ambiguity changes the outcome and no sensible default exists.
// A short request, a bare "yes", or a missing minor detail is NOT blocked.
function shouldAskClarification(request, context = {}) {
  const text = String(request || '').trim();
  if (!text) return { ask: true, reason: 'No request was given.' };
  if (isBareAffirmation(text)) return { ask: false, reason: 'Bare affirmation: proceed with the plan already discussed.' };
  if (context.questionsAlreadyAsked >= MAX_CLARIFYING_QUESTIONS) {
    return { ask: false, reason: 'Already asked one clarifying question; infer the rest and proceed.' };
  }
  // Truly blocked: the request names no action at all, or it asks for a
  // choice between materially different outcomes with no default.
  if (/^\s*(what|which|should i|help)\b/i.test(text) && text.length < 25 && !context.hasPriorPlan) {
    return { ask: true, reason: 'Request names no action; one question is needed to pick a direction.' };
  }
  return { ask: false, reason: 'Infer sensible defaults, act, and report what was assumed.' };
}

// Defaults learned from past tasks, so DSAI asks less over time.
// Reads active preference-type lessons and returns them as defaults.
function learnedDefaults(dir, request) {
  const lessons = loadLessons(dir).filter((l) => l.status === 'active' && l.type === 'preference');
  const words = new Set(keywords(request || ''));
  return lessons.filter((l) => keywords(l.text).some((w) => words.has(w))).slice(0, 3);
}
/* itself. Grounded, no fake claims: these are explicit steps the     */
/* local model and Gemini take on a task, with the same privacy and    */
/* approval guards as everything else in this file.                    */
/* ------------------------------------------------------------------ */

// Multi-step planning before acting. Roles are jobs inside one task,
// not separate models: planner (local, fast), researcher (local search /
// browser, or Gemini for hard reasoning), builder (local tools/files),
// verifier (Gemini review when the task is hard and not private, else
// a local checklist). The router in decideRoute() picks local vs Gemini
// for each role; private work is always local.
const AGENT_ROLES = ['planner', 'researcher', 'builder', 'verifier'];

function createPlan(request, taskType, route) {
  const type = taskType || detectTaskType(request);
  const steps = [
    { role: 'planner', step: `Restate the goal in one sentence and list the checks that would prove it done. Task type: ${type}.`, tool: null },
  ];
  if (type === 'research' || type === 'coding') {
    steps.push({ role: 'researcher', step: 'Gather only the evidence needed for the plan; summarise tool output, do not paste whole pages into the answer.', tool: type === 'research' ? 'search' : 'files' });
  }
  steps.push({ role: 'builder', step: 'Do the work in small, verifiable steps. Use the exact calculator / file / Office tool for the job; never guess numbers or code from memory.', tool: null });
  steps.push({
    role: 'verifier',
    step: route === 'gemini' || route === 'gemini-optional'
      ? 'Ask Gemini to review the result against the plan checks, then fix what it flags. If Gemini is unavailable or the task is private, run the local checklist instead.'
      : 'Run the local checklist: does the result match the plan checks, are numbers/code exact, and is anything claimed that no tool confirmed?',
    tool: null
  });
  return { taskType: type, route: route || 'local', steps, createdAt: new Date().toISOString() };
}

function formatPlanForPrompt(plan) {
  if (!plan || !Array.isArray(plan.steps)) return '';
  return 'Plan before acting — work through these roles in order, and do not skip the verifier step:\n' +
    plan.steps.map((s, i) => `${i + 1}. [${s.role}] ${s.step}`).join('\n');
}

// Verification / self-critique after acting. Returns a Gemini prompt
// (null when the trace is private — then the caller uses the local
// checklist in createPlan instead). Structured JSON reply only.
function buildVerificationPrompt(trace) {
  const privacy = classifyPrivacy(trace);
  if (privacy.blocked) return null;
  return [
    'You are the verifier for a local assistant. Check the result below against the goal and the plan checks.',
    'Reply with JSON ONLY: {"passed":true|false,"issues":["one concrete issue per item"],"fix":"the single most useful next step, or empty"}.',
    'Rules: do not invent issues. A number or a code claim with no tool evidence is an issue. Do not repeat the answer.',
    '--- GOAL ---',
    privacy.redactedRequest,
    '--- RESULT (redacted, first 4000 chars) ---',
    redactText(String(trace.answer || '').slice(0, 4000))
  ].join('\n');
}

function parseVerificationReply(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]);
    if (typeof parsed.passed !== 'boolean') return null;
    return {
      passed: parsed.passed,
      issues: Array.isArray(parsed.issues) ? parsed.issues.filter((i) => typeof i === 'string').slice(0, 5) : [],
      fix: typeof parsed.fix === 'string' ? parsed.fix.slice(0, 500) : ''
    };
  } catch { return null; }
}

// Tool mastery: summarise tool output before it enters the prompt.
// Long pages, emails, and files used to be dumped whole (up to 20,000
// chars) into an 8,192-token window. Keep the head and the tail, note
// the omission, and let the model ask for a specific section instead.
function summariseToolOutput(text, limit = 2000) {
  const input = String(text || '');
  if (input.length <= limit) return input;
  const note = `\n[... ${input.length - limit} characters omitted to keep the prompt inside the local context window; ask for a specific section if it is needed ...]\n`;
  const remaining = Math.max(0, limit - note.length);
  const head = Math.floor(remaining * 0.7);
  const tail = remaining - head;
  return `${input.slice(0, head)}${note}${input.slice(-tail)}`;
}

// Self-improvement: lessons feed back into routing and tool choice.
// When a task that used a lesson succeeds, that lesson earns confidence;
// when it fails, it loses confidence and is flagged for review. This is
// how the system measures whether it actually got smarter, instead of
// just collecting lessons.
function applyLessonOutcome(dir, lessonIds, outcome) {
  if (!Array.isArray(lessonIds) || !lessonIds.length) return [];
  const lessons = loadLessons(dir);
  const changed = [];
  for (const lesson of lessons) {
    if (!lessonIds.includes(lesson.id) || lesson.status !== 'active') continue;
    const before = lesson.confidence ?? 0.5;
    lesson.confidence = outcome === 'completed'
      ? Math.min(0.95, before + 0.05)
      : Math.max(0.1, before - 0.1);
    lesson.lastUsedAt = new Date().toISOString();
    if (lesson.confidence < 0.3) lesson.needsReview = true;
    changed.push({ id: lesson.id, before, after: lesson.confidence });
  }
  if (changed.length) saveLessons(dir, lessons);
  return changed;
}

/* ------------------------------------------------------------------ */
/* Local triage + offline reflection — the small, cheap brain.         */
/*                                                                     */
/* Triage is routing, summarising, and drafting reflection prompts.    */
/* It must work OFFLINE, with no Gemini and no new model download.     */
/* So it runs in two tiers, cheapest first:                            */
/*   1. Rules (triageTask): deterministic, zero model calls, always    */
/*      available. This is the triage that runs on every task.         */
/*   2. Local-model triage (buildTriagePrompt / parseTriageReply):     */
/*      a tiny JSON-only prompt sent to the SAME local llama.cpp        */
/*      server (Qwen3-8B) with a small reply budget, when the caller   */
/*      wants a second opinion. No new model is downloaded for this.   */
/*      If a dedicated small triage GGUF is ever placed in the runtime */
/*      folder, set DSAI_TRIAGE_MODEL_URL / DSAI_TRIAGE_MODEL and      */
/*      point the caller at it; the prompt and reply shape are the     */
/*      same, and the rules tier remains the fallback when it is       */
/*      absent. Gemini is never used for triage.                       */
/*                                                                     */
/* Offline reflection (reflectLocally): when Gemini is unavailable,    */
/* cancelled, or the user is offline, lessons still get proposed —     */
/* from corrections, failures, and repeated tool patterns — entirely   */
/* on this computer. The Gemini draft prompt is returned alongside,    */
/* so the same trace can be reflected on by Gemini later, online,      */
/* after approval, without re-capturing the task.                      */
/* ------------------------------------------------------------------ */

function isOfflineMode(input = {}) {
  // "Offline" means no internet at all: the user (or the environment)
  // said so, so web search and the browser are unavailable. Gemini
  // being unconfigured, disabled, or failed is NOT offline — it only
  // means no cloud help, and the browser and web search still work.
  // The old version treated "Gemini unavailable" as offline, so every
  // reply claimed "Already offline" and told the model to skip online
  // steps even when Browser was ticked and Offline was not.
  if (input.offline === true) return { offline: true, reason: 'Offline mode was requested for this task.' };
  if (process.env.DSAI_OFFLINE === '1' || process.env.DSAI_OFFLINE === 'true') {
    return { offline: true, reason: 'DSAI_OFFLINE is set: no internet/Gemini for any task.' };
  }
  return { offline: false, reason: 'Online: web search and the browser may be used; Gemini only after approval.' };
}

// Explicit multi-step structure: numbered steps ("Step 1... Step 2..."),
// or ordered-steps phrasing ("do this in order", "report each step").
// The old complexity signals only saw length and a few keywords, so a
// short three-step task scored 0/3.
function isMultiStepRequest(request) {
  const text = String(request || '');
  const numberedSteps = new Set((text.match(/\bstep\s*\d+\b/gi) || []).map((s) => s.toLowerCase()));
  if (numberedSteps.size >= 2) return true;
  return numberedSteps.size >= 1 && /\b(in order|each step|step by step)\b/i.test(text);
}

// Chained work: look a number up, do arithmetic on it, then compare it
// with another lookup (e.g. "look up Perth's population, work out 15%
// of it, and say which is bigger, that or Fremantle's population").
function hasChainedLookupWork(request) {
  const text = String(request || '');
  if (!/\b(look\s+up|wikipedia|open the \S+ page)\b/i.test(text)) return false;
  const calculation = /\b\d+\s*%|percent|rounded|work\s+out|calculat\w*\b/i.test(text);
  const comparison = /\bwhich is (bigger|larger|greater|smaller)|compar\w*\b/i.test(text);
  return calculation || comparison;
}

// A reply that narrates progress instead of delivering the result:
// "I have taken a snapshot of the Perth Wikipedia page. Now, I will
// look for the population information on the page." The model promised
// a next step but made no tool call, so the agent loop must nudge it
// to continue instead of delivering the narration as the final answer.
const PROGRESS_ONLY_PATTERNS = [
  /\bnow,?\s+i will\b/i,
  /\bnext,?\s+i('ll| will)\b/i,
  /\bi will (now\s+)?(look|check|search|find|open|fetch|read)\b/i,
  /\blet me (look|check|search|find|open|fetch|read)\b/i,
  /\bi('m| am) (going to|about to) (look|check|search|find|open)\b/i,
  // A promised retry is the same stall in different words: "I will try
  // a different approach... Let me attempt the search again with a
  // modified query." No tool was called, so there is nothing to deliver.
  /\bi('ll| will) try\b/i,
  /\blet me (attempt|try)\b/i,
  /\btry(ing)? a different approach\b/i,
  // Round 5: the reply led with an error report and announced the next
  // step as "I will use a different approach... Let's try using a more
  // standard CSS selector" — "use" and "let's try" were not in the list.
  /\buse a different approach\b/i,
  /\blet'?s (try|use)\b/i
];

// Structural stall signal: after a tool error, any announced next
// action is progress, not a result — even when the reply leads with
// the error report. Round 5: "The provided selector
// `h2:contains(\"Demographics\")` is not valid for the browser tool. I
// will use a different approach... Let's try using a more standard CSS
// selector..." The error report is context, not a delivered result;
// the reply announces the next step and calls no tool. A genuine
// fallback answer after an error ("the snapshot already shows ...")
// announces no next action, so it is not caught. The announcement
// itself is the signal: a reply whose purpose is to announce the next
// step is not a final answer, whether or not it also quotes a figure.
const NEXT_ACTION_AFTER_ERROR_PATTERNS = [
  /\bi('ll| will) (use|try|take|attempt|locate|find|look|check|search|open|fetch|read|switch|figure)\b/i,
  /\blet'?s (try|use|look|check|search|find|open|switch)\b/i,
  /\blet me (attempt|try|use|look|check|search|find|open|fetch|read|switch)\b/i,
  /\buse a different approach\b/i,
  /\btry(ing)? a different approach\b/i,
  /\ba different approach\b/i,
  /\bi('m| am) (going to|about to) (use|try|look|check|search|find|open|switch)\b/i
];

// The remaining escape after a tool error: a bare error report with
// no announced next action at all — "The provided selector
// `h2:contains(\"Demographics\")` is not valid for the browser tool."
// and nothing else. That reports the failure; it does not do the task,
// so it is progress, not a result, and the loop should nudge for a
// different step (or finish honestly incomplete at the cap) instead
// of delivering it as a completed answer. Two guards keep genuine
// finals out: a reply that delivers a result alongside the error
// ("the click failed, but the snapshot already shows ... 2,309,338")
// is an answer, and a reply reporting that the user did not approve
// an action is final — nudging there would push the model to retry
// something the user just declined.
const BARE_ERROR_REPORT_PATTERNS = [
  /\b(failed|failure|error|invalid|not valid|rejected|timed out|timeout)\b/i,
  /\b(unable to|could not|couldn't|can ?not|cannot) (open|load|find|locate|access|complete|reach|read|fetch)\b/i,
  /\b(no matching element|element not found|not found|not enabled|permission denied|access denied)\b/i
];
const DELIVERED_RESULT_AFTER_ERROR =
  /\b(but|however|already shows|shows that|answer is|result is|total is|equals)\b|\d{1,3}(,\d{3})+|\d+(\.\d+)?\s*%/i;
const USER_DID_NOT_APPROVE =
  /\b(not approved|did not approve|didn't approve|approval (was )?(denied|declined)|you declined)\b/i;

function isBareErrorReport(reply) {
  if (reply.length > 400) return false;
  if (USER_DID_NOT_APPROVE.test(reply)) return false;
  if (DELIVERED_RESULT_AFTER_ERROR.test(reply)) return false;
  return BARE_ERROR_REPORT_PATTERNS.some((pattern) => pattern.test(reply));
}

function isProgressOnlyReply(text, { afterToolError = false } = {}) {
  const reply = String(text || '').trim();
  // A real answer is long or contains delivered results; a progress
  // narration is short and only promises the next step.
  if (!reply || reply.length > 600) return false;
  if (PROGRESS_ONLY_PATTERNS.some((pattern) => pattern.test(reply))) return true;
  if (afterToolError) {
    if (NEXT_ACTION_AFTER_ERROR_PATTERNS.some((pattern) => pattern.test(reply))) return true;
    return isBareErrorReport(reply);
  }
  return false;
}

// Did the most recent tool result in the conversation report an error?
// Tool messages carry JSON: { text, isError: true } from the MCP call
// or the loop's catch, or { error: '...' } for bad arguments, a denied
// action, or a tool that is not enabled. Only the most recent tool
// message counts: a success after an error means the model recovered.
function lastToolResultWasError(messages) {
  const list = Array.isArray(messages) ? messages : [];
  for (let i = list.length - 1; i >= 0; i--) {
    const message = list[i];
    if (!message || message.role !== 'tool') continue;
    let parsed = null;
    try {
      parsed = JSON.parse(String(message.content || ''));
    } catch {
      return false;
    }
    if (!parsed || typeof parsed !== 'object') return false;
    return parsed.isError === true || typeof parsed.error === 'string';
  }
  return false;
}

// Continue-nudge decision for the agent loop: only after at least one
// tool round (the model has started the work), and bounded so a model
// that keeps narrating still finishes instead of looping forever.
const MAX_PROGRESS_NUDGES = 2;

function shouldNudgeProgressReply({ content, toolRounds = 0, progressNudges = 0, afterToolError = false } = {}) {
  if (toolRounds < 1) return false;
  if (progressNudges >= MAX_PROGRESS_NUDGES) return false;
  return isProgressOnlyReply(content, { afterToolError });
}

// The continue nudge must name the next tool and the data already in
// hand. A generic "use the tools" nudge lets the model announce an
// action it has no tool for — round 4: "I will try to find the
// population of Perth by searching for the exact text 'Population' in
// the page", when there is no find-in-page tool and the figure was
// already in the browser_snapshot text in the conversation.
function buildContinueNudge({ toolsUsed = [], availableTools = [] } = {}) {
  const used = Array.isArray(toolsUsed) ? toolsUsed : [];
  const available = Array.isArray(availableTools) ? availableTools : [];
  const notYetUsed = available.filter((tool) => !used.includes(tool));
  const lastTool = used[used.length - 1] || null;
  const snapshotInHand = used.includes('browser__browser_snapshot');
  const lines = ['Continue the task now:'];
  if (snapshotInHand) {
    lines.push('the page text is already in this conversation, in the browser__browser_snapshot result — read the answer from that text and give the final result now.');
  } else if ((lastTool === 'browser__browser_navigate' || lastTool === 'browser__browser_click') && available.includes('browser__browser_snapshot')) {
    lines.push('call browser__browser_snapshot now to read the page, then give the final result from the snapshot text.');
  } else if (notYetUsed.length) {
    lines.push(`call one of these tools now to do the next step: ${notYetUsed.slice(0, 4).join(', ')}.`);
  } else if (available.length) {
    lines.push(`call one of these tools now to do the next step: ${available.slice(0, 4).join(', ')}.`);
  } else {
    lines.push('use the tools to do the next step, then give the final result the user asked for.');
  }
  lines.push('There is no find-in-page tool, so do not announce searching the page for text.');
  // Round 5: after the browser tool rejected `h2:contains("Demographics")`,
  // the model announced it would try "a more standard CSS selector" and
  // stopped. Steer it to standard selectors — or to the snapshot text —
  // and away from jQuery-style :contains() syntax, which is always rejected.
  lines.push('Use only standard CSS selectors — never jQuery-style :contains() selectors, which the browser tool rejects. Prefer reading the answer from the browser_snapshot text over clicking around the page.');
  lines.push('Do not stop with a progress update.');
  return lines.join(' ');
}

// Web search: DuckDuckGo blocks automated queries ("bot detection"),
// and the search MCP server has no retry of its own — one block ends
// the search. The agent loop must retry once with a simpler query and,
// if that also fails, say so plainly instead of stalling.
const SEARCH_BOT_DETECTION_PATTERNS = [
  /bot detection/i,
  /detected as a bot/i,
  /unusual traffic/i,
  /rate.?limit/i,
  /too many requests/i,
  /temporarily blocked/i,
  /captcha/i
];

function isSearchBotDetectionError(text) {
  const input = String(text || '');
  return SEARCH_BOT_DETECTION_PATTERNS.some((pattern) => pattern.test(input));
}

// Stopwords dropped when simplifying a search query. The simplified
// query is a strict subset of the approved query's words: words are
// only removed, never added, so a retry never sends content the user
// did not already approve searching for.
const SEARCH_QUERY_STOPWORDS = new Set([
  'what', 'whats', "what's", 'is', 'are', 'was', 'were', 'the', 'a', 'an',
  'of', 'in', 'on', 'for', 'to', 'how', 'many', 'much', 'do', 'does', 'did',
  'give', 'me', 'tell', 'please', 'find', 'search', 'look', 'up', 'and', 'or'
]);

function simplifySearchQuery(query) {
  const words = String(query || '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const kept = words.filter((word) => !SEARCH_QUERY_STOPWORDS.has(word.toLowerCase()));
  const simplified = kept.slice(0, 8).join(' ');
  if (!simplified) return null;
  if (simplified.toLowerCase() === String(query || '').trim().toLowerCase()) return null;
  return simplified;
}

// Rules-first triage. No model call, no network. Returns everything the
// agent loop needs to decide: route, complexity (0 simple – 3 hard),
// whether project files / research are needed, and whether tool output
// should be summarised before it enters the prompt.
function triageTask(input) {
  const request = String(input.request || '');
  const taskType = input.taskType || detectTaskType(request);
  const privacy = classifyPrivacy(input);
  const route = decideRoute({ ...input, taskType });
  const lower = request.toLowerCase();
  let complexity = 0;
  if (request.length > 600) complexity++;
  if (request.length > 1500) complexity++;
  if (/\b(multi-step|compare|analyse|analyze|synthesis|several files|whole project|plan|research)\b/i.test(request)) complexity++;
  if ((input.toolsUsed || []).length >= 3) complexity = Math.max(complexity, 2);
  // Explicit steps and chained lookup work are complexity too, however
  // short the request is: "Step 1... Step 2... Step 3" plus a look-up,
  // a percentage, and a comparison is a multi-step task, not a 0/3.
  if (isMultiStepRequest(request)) complexity++;
  if (hasChainedLookupWork(request)) complexity++;
  const needsFiles = /\b(file|folder|document|project|notes|codebase|in the project)\b/i.test(request) ||
    Boolean(input.projectRoot || input.project);
  const needsResearch = taskType === 'research' || /\b(latest|current|news|search|web)\b/i.test(request);
  // Internet drops mid-task: a task that needed search/browser is not
  // dead — it degrades to local files, lessons, and the project index.
  const offline = isOfflineMode(input);
  // Gemini unavailable is a routing fact, not offline mode: the browser
  // and web search still work. Keep it separate so the fallback never
  // claims the task is already offline when it is not.
  const geminiUnavailable = input.geminiAvailable === false || input.geminiFailed === true;
  const geminiReason = input.geminiFailed === true
    ? 'Gemini failed or was cancelled; continuing locally.'
    : 'Gemini is not configured or the user did not enable cloud help.';
  return {
    source: 'rules',
    route: route.route,
    routeReason: route.reason,
    taskType,
    complexity: Math.min(3, complexity),
    needsFiles,
    needsResearch: needsResearch && !offline.offline,
    needsSummary: request.length > 600 || (input.toolsUsed || []).length >= 2,
    privacyBlocked: privacy.blocked,
    offline: offline.offline,
    offlineReason: offline.offline ? offline.reason : null,
    geminiUnavailable,
    geminiReason: geminiUnavailable ? geminiReason : null,
    // What to do if the online part fails part-way through.
    fallback: offline.offline
      ? 'Already offline: complete the task from local files, lessons, and the project index; say which online step was skipped.'
      : geminiUnavailable
        ? 'Gemini is not available: work locally, but web search and the browser may still be used. If an online step fails, finish from local files, lessons, and the project index, and say which online step was skipped.'
        : 'If search/Gemini fails mid-task, do not stop: finish from local files, lessons, and the project index, and say which online step was skipped.',
    confidence: privacy.blocked ? 0.9 : 0.7
  };
}

// Tiny JSON-only prompt for a local-model triage pass. The reply budget
// is small on purpose (triage is not the work itself). The caller sends
// this to the local model server — or to DSAI_TRIAGE_MODEL_URL when a
// dedicated small triage model is configured — and parses it with
// parseTriageReply(). Rules (triageTask) remain the fallback.
function buildTriagePrompt(request, context = {}) {
  return [
    'You are a triage router for a local assistant. Classify the request below.',
    'Reply with JSON ONLY: {"route":"local|local-only|gemini-optional|gemini","complexity":0-3,"needsFiles":true|false,"needsResearch":true|false,"summary":"one short sentence"}.',
    'Rules: route "local-only" for private email, vault, secret, or personal-document content. Route "gemini" only if the local model already failed or the task is long and complex. Otherwise prefer "local".',
    `Project files available: ${context.projectRoot ? 'yes' : 'no'}. Lessons available: ${context.lessonCount ?? 0}.`,
    `Request: ${String(request || '').slice(0, 2000)}`
  ].join('\n');
}

function parseTriageReply(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]);
    const route = ['local', 'local-only', 'gemini-optional', 'gemini'].includes(parsed.route) ? parsed.route : 'local';
    return {
      source: 'local-model',
      route,
      complexity: typeof parsed.complexity === 'number' ? Math.max(0, Math.min(3, parsed.complexity)) : 1,
      needsFiles: parsed.needsFiles === true,
      needsResearch: parsed.needsResearch === true,
      summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 200) : ''
    };
  } catch { return null; }
}

// Extractive summariser — offline, no model. Picks the sentences most
// relevant to the query (keyword overlap, then position), keeps them in
// original order, and notes what was omitted. Used by the triage tier
// to shrink tool output before it reaches the 8B model.
function extractiveSummary(text, query = '', limit = 1200) {
  const input = String(text || '');
  if (input.length <= limit) return input;
  const queryWords = new Set(keywords(query));
  const sentences = input.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 20);
  if (!sentences.length) return summariseToolOutput(input, limit);
  const scored = sentences.map((sentence, i) => {
    const words = keywords(sentence);
    const hits = words.filter((w) => queryWords.has(w)).length;
    return { sentence, index: i, score: hits * 2 + (i < 3 ? 0.5 : 0) + (words.length > 5 ? 0.25 : 0) };
  }).sort((a, b) => b.score - a.score);
  const pickedIndexes = new Set();
  let chars = 0;
  for (const { sentence, index } of scored) {
    if (chars + sentence.length > limit) break;
    pickedIndexes.add(index);
    chars += sentence.length + 1;
  }
  const ordered = sentences.filter((_, i) => pickedIndexes.has(i));
  return `${ordered.join(' ')}\n[... ${input.length - chars} characters omitted by local extractive summary; ask for a specific section if it is needed ...]`;
}

// Local-only reflection: propose lessons without any cloud call, and
// return the Gemini draft prompt for later (online, approved) use.
// A correction or a failure is enough to propose a lesson; a completed
// task that used two or more tools proposes a workflow lesson from what
// actually worked. Nothing is invented from a plain success.
function reflectLocally(trace, existingLessons = []) {
  const proposals = extractLocalLessons(trace);
  if (trace.outcome === 'completed' && Array.isArray(trace.toolsUsed) && trace.toolsUsed.length >= 2) {
    proposals.push({
      id: safeId(), type: 'workflow', scope: trace.scope || 'global', status: 'proposed',
      text: `For ${trace.taskType || 'general'} tasks, the steps that worked were: ${trace.toolsUsed.join(', ')}. Reuse that order instead of starting from scratch.`,
      evidence: `Trace ${trace.id} completed with tools: ${trace.toolsUsed.join(', ')}.`,
      confidence: 0.55, createdAt: new Date().toISOString(), source: 'local-workflow'
    });
  }
  return {
    source: 'local',
    proposals,
    // Same prompt Gemini would get online — kept so the user can still
    // ask Gemini to reflect later, after approval, without re-running
    // the task. Null for private traces (never built, never sent).
    geminiPrompt: buildReflectionPrompt(trace, existingLessons),
    offline: true
  };
}

/* ------------------------------------------------------------------ */
/* Scheduled self-review — a periodic, scoped local pass over recent  */
/* traces. Proposes lesson clean-up, routing tweaks, and prompt/tool   */
/* improvements. ALWAYS proposals: nothing here changes a lesson, a    */
/* route, or a prompt by itself. The user approves each proposal in    */
/* the Learning panel (applyReviewProposal). Scheduled runs are local   */
/* only; a Gemini second pass happens only on a manual run, online,    */
/* after the Windows approval dialog, and never for private traces.    */
/* ------------------------------------------------------------------ */

function countBy(items, keyFn) {
  const counts = {};
  for (const item of items) {
    const key = keyFn(item) || 'unknown';
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function markLessonStatus(dir, lessonId, status) {
  const lessons = loadLessons(dir);
  const lesson = lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  lesson.status = status;
  lesson.reviewedAt = new Date().toISOString();
  saveLessons(dir, lessons);
  return lesson;
}

// Pure analysis over traces + lessons: stats plus proposed clean-ups.
// No file writes, no cloud calls, no request text leaves this function
// except inside the evidence strings of its own proposals.
function analyzeReview(traces, lessons, proposals) {
  const active = lessons.filter((l) => l.status === 'active');
  const stats = {
    traceCount: traces.length,
    byOutcome: countBy(traces, (t) => t.outcome),
    byTaskType: countBy(traces, (t) => t.taskType),
    byRoute: countBy(traces, (t) => t.route),
    corrections: traces.filter((t) => t.feedback === 'corrected' || t.correction).length,
    failures: traces.filter((t) => t.outcome === 'error' || t.outcome === 'timeout').length,
    activeLessons: active.length,
    pendingProposals: proposals.length
  };
  const found = [];
  const add = (proposal) => {
    if (proposal && typeof proposal.text === 'string' && proposal.text.trim()) found.push({ ...proposal, id: safeId(), status: 'pending' });
  };

  // 1. Duplicates among active lessons — merge, keep the stronger one.
  const seenPairs = new Set();
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const key = [active[i].id, active[j].id].sort().join('|');
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      if (findDuplicate([active[i]], active[j])) {
        const keep = (active[i].confidence || 0.5) >= (active[j].confidence || 0.5) ? active[i] : active[j];
        const drop = keep === active[i] ? active[j] : active[i];
        add({
          kind: 'duplicate-merge', action: `Keep "${keep.text}" and retire its duplicate.`,
          targetLessonIds: [keep.id, drop.id],
          text: `These two active lessons say the same thing: "${keep.text}" and "${drop.text}". Approving keeps the stronger one and retires the other.`,
          evidence: `Duplicate pair in the active lesson store (keyword overlap >= 0.6).`,
          confidence: 0.8
        });
      }
    }
  }

  // 2. Conflicts among active lessons — resolve, keep one, retire the other.
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      if (findConflict([active[i]], active[j])) {
        add({
          kind: 'conflict-resolve', action: `Keep "${active[i].text}" and retire "${active[j].text}".`,
          targetLessonIds: [active[i].id, active[j].id],
          text: `These two active lessons contradict each other: "${active[i].text}" vs "${active[j].text}". Approve to keep the first and retire the second; reject to keep both and decide later.`,
          evidence: 'Conflicting instructions in the active lesson store (opposite wording, same scope).',
          confidence: 0.7
        });
      }
    }
  }

  // 3. Stale / low-confidence lessons — retire, do not delete silently.
  const now = Date.now();
  for (const lesson of active) {
    const ageDays = lesson.createdAt ? (now - Date.parse(lesson.createdAt)) / 86400000 : 0;
    const used = traces.some((t) => (t.lessonsApplied || []).includes(lesson.id));
    const lowConfidence = (lesson.confidence ?? 0.5) < 0.3 || lesson.needsReview === true;
    const stale = !used && ageDays > REVIEW_STALE_DAYS && (lesson.confidence ?? 0.5) < 0.6;
    if (lowConfidence || stale) {
      add({
        kind: 'retire-stale', action: `Retire "${lesson.text}".`,
        targetLessonIds: [lesson.id],
        text: `Retire this lesson: "${lesson.text}". ${lowConfidence ? 'Its confidence fell below 0.3 or it was flagged for review after failures.' : `It has not been used in the last ${traces.length} traced tasks and is over ${REVIEW_STALE_DAYS} days old.`} Retiring keeps it in the store as superseded — it is not deleted.`,
        evidence: `Lesson confidence ${(lesson.confidence ?? 0.5).toFixed(2)}, used in this window: ${used ? 'yes' : 'no'}, age ${Math.round(ageDays)} days.`,
        confidence: lowConfidence ? 0.8 : 0.6
      });
    }
  }

  // 4. Routing tweaks — a task type that repeatedly failed locally
  // should be offered to Gemini next time (after approval, and never
  // for private traces: failures on private traces are excluded, since
  // decideRoute() would have forced them local-only anyway).
  const failedByType = {};
  for (const trace of traces) {
    if ((trace.outcome === 'error' || trace.outcome === 'timeout') &&
        (trace.route === 'local' || trace.route === 'local-only') &&
        !trace.privacyBlocked) {
      failedByType[trace.taskType] = (failedByType[trace.taskType] || 0) + 1;
    }
  }
  for (const [taskType, count] of Object.entries(failedByType)) {
    if (count < 2) continue;
    add({
      kind: 'routing-tweak', action: `Route ${taskType} tasks to gemini-optional after a local failure pattern.`,
      targetLessonIds: [],
      text: `${count} ${taskType} tasks failed locally in this review window. Approve to add a routing override: ${taskType} tasks are offered to Gemini (after approval) instead of staying local. The override is stored in state.json, never applies to private or offline tasks, and can be removed by rejecting it here.`,
      evidence: `${count} failed/timeout traces of type ${taskType} with route local/local-only.`,
      confidence: 0.7,
      taskType, route: 'gemini-optional'
    });
  }

  // 5. Prompt / tool improvements — a tool that appears in several
  // failed traces is a prompt problem, not a lesson. Recorded as a
  // proposal only; applying it means editing the prompt or tool docs.
  const toolFailures = {};
  for (const trace of traces) {
    if (trace.outcome === 'error' || trace.outcome === 'timeout') {
      for (const tool of trace.toolsUsed || []) toolFailures[tool] = (toolFailures[tool] || 0) + 1;
    }
  }
  for (const [tool, count] of Object.entries(toolFailures)) {
    if (count < 3) continue;
    add({
      kind: 'prompt-improvement', action: `Review the prompt guidance for ${tool}.`,
      targetLessonIds: [],
      text: `The ${tool} tool appeared in ${count} failed tasks in this window. Consider adding prompt guidance for it (narrower arguments, a retry rule, or a fallback) — this proposal only records the finding; the prompt edit itself is a code change for the user to make.`,
      evidence: `${count} failed traces used ${tool}.`,
      confidence: 0.6
    });
  }

  // 6. Lesson consolidation — the same task type corrected twice means
  // the corrections should become one rule, not two one-off fixes.
  const correctionsByType = {};
  for (const trace of traces) {
    if (trace.correction) correctionsByType[trace.taskType] = (correctionsByType[trace.taskType] || 0) + 1;
  }
  for (const [taskType, count] of Object.entries(correctionsByType)) {
    if (count < 2) continue;
    add({
      kind: 'lesson-consolidation', action: `Consolidate the repeated ${taskType} corrections into one rule lesson.`,
      targetLessonIds: [],
      text: `The user corrected ${count} ${taskType} tasks in this window. Approve to propose one consolidated rule lesson from those corrections (it still waits for your review as a normal lesson proposal).`,
      evidence: `${count} traces of type ${taskType} carry a user correction.`,
      confidence: 0.65,
      taskType
    });
  }

  return { stats, proposals: found.slice(0, 12) };
}

function runSelfReview(dir, options = {}) {
  const maxTraces = options.maxTraces || REVIEW_MAX_TRACES;
  const traces = loadTraces(dir, maxTraces);
  if (traces.length < REVIEW_MIN_TRACES) {
    return { review: null, reason: 'not-enough-traces', traceCount: traces.length, minTraces: REVIEW_MIN_TRACES };
  }
  const lessons = loadLessons(dir);
  const proposals = loadProposals(dir);
  const { stats, proposals: found } = analyzeReview(traces, lessons, proposals);
  const review = {
    id: safeId(),
    createdAt: new Date().toISOString(),
    source: options.source || 'local',
    status: found.length ? 'pending' : 'no-proposals',
    scope: {
      traceCount: traces.length,
      since: traces[0] ? traces[0].createdAt : null,
      until: traces[traces.length - 1] ? traces[traces.length - 1].createdAt : null,
      taskTypes: Object.keys(stats.byTaskType)
    },
    stats,
    proposals: found,
    appliedNotes: []
  };
  const reviews = loadReviews(dir);
  saveReviews(dir, [...reviews, review]);
  const state = readState(dir);
  state.lastReviewAt = review.createdAt;
  const schedule = state.reviewSchedule || {};
  schedule.lastRunAt = review.createdAt;
  schedule.lastReviewId = review.id;
  if (schedule.enabled) {
    schedule.nextRunAt = new Date(Date.parse(review.createdAt) + (schedule.intervalHours || REVIEW_DEFAULT_INTERVAL_HOURS) * 60 * 60 * 1000).toISOString();
  }
  state.reviewSchedule = schedule;
  writeJson(filePaths(dir).state, state);
  return { review };
}

function getReview(dir, reviewId) {
  return loadReviews(dir).find((r) => r.id === reviewId) || null;
}

function reviewDue(dir, now = new Date()) {
  const schedule = getReviewSchedule(dir);
  if (!schedule.enabled) return { due: false, reason: 'Scheduled self-review is off.' };
  if (!schedule.nextRunAt) return { due: true, reason: 'Scheduled self-review has never run.' };
  if (Date.parse(schedule.nextRunAt) <= now.getTime()) return { due: true, reason: `Next review was due ${schedule.nextRunAt}.` };
  return { due: false, reason: `Next review is due ${schedule.nextRunAt}.` };
}

function runSelfReviewIfDue(dir, options = {}) {
  const due = reviewDue(dir);
  if (!due.due) return { review: null, reason: due.reason };
  return runSelfReview(dir, { ...options, source: 'scheduled-local' });
}

// Gemini second pass for a review: aggregated stats + proposal texts
// only — no request text, no trace content, no lesson text that the
// privacy gate blocks. Returns null when there is nothing safe to send.
function buildReviewPrompt(review) {
  if (!review || !Array.isArray(review.proposals)) return null;
  const text = [
    `Self-review summary: ${review.stats.traceCount} traces, outcomes ${JSON.stringify(review.stats.byOutcome)}, failures ${review.stats.failures}, corrections ${review.stats.corrections}.`,
    ...review.proposals.map((p) => `${p.kind}: ${p.text}`)
  ].join('\n');
  const check = classifyPrivacy({ request: text, answer: '', toolResults: [], files: [] });
  if (check.blocked) return null;
  return [
    'You are reviewing a local assistant\'s self-review. The summary below is aggregated counts and proposed clean-ups only — no user content.',
    'Reply with JSON ONLY: {"proposals":[{"kind":"duplicate-merge|conflict-resolve|retire-stale|routing-tweak|prompt-improvement|lesson-consolidation","text":"one clear sentence","evidence":"what supports this","confidence":0.0-1.0}]}',
    'Rules: propose at most 3 extra proposals. Propose nothing if nothing is reusable. Do not invent facts, names, or numbers not in the summary. Do not repeat an existing proposal.',
    '--- SELF-REVIEW SUMMARY (redacted) ---',
    redactText(text)
  ].join('\n');
}

function parseReviewReply(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return [];
  let parsed;
  try { parsed = JSON.parse(match[0]); } catch { return []; }
  const raw = Array.isArray(parsed.proposals) ? parsed.proposals : [];
  return raw.slice(0, 3).map((item) => {
    if (!item || typeof item.text !== 'string' || !item.text.trim() || !REVIEW_KINDS.has(item.kind)) return null;
    return {
      id: safeId(), kind: item.kind, status: 'pending',
      action: typeof item.action === 'string' ? item.action.slice(0, 300) : '',
      targetLessonIds: Array.isArray(item.targetLessonIds) ? item.targetLessonIds.filter((id) => typeof id === 'string') : [],
      text: item.text.trim().slice(0, 500),
      evidence: typeof item.evidence === 'string' ? item.evidence.slice(0, 500) : '',
      confidence: typeof item.confidence === 'number' ? Math.max(0, Math.min(1, item.confidence)) : 0.5,
      source: 'gemini-review'
    };
  }).filter(Boolean);
}

function addReviewProposals(dir, reviewId, proposals) {
  const reviews = loadReviews(dir);
  const review = reviews.find((r) => r.id === reviewId);
  if (!review) return null;
  const existingTexts = new Set(review.proposals.map((p) => normaliseText(p.text)));
  const kept = proposals.filter((p) => !existingTexts.has(normaliseText(p.text)));
  review.proposals.push(...kept);
  if (review.status === 'no-proposals' && kept.length) review.status = 'pending';
  saveReviews(dir, reviews);
  return review;
}

// Apply one review proposal after the user approves it. Rejection only
// marks the proposal rejected — nothing changes. Approval applies by
// kind, and only by kind: lesson clean-ups change lesson status,
// routing tweaks add one data-driven override, prompt improvements are
// recorded as notes (the prompt edit is a code change), and
// consolidations become a normal lesson proposal for review.
function applyReviewProposal(dir, reviewId, proposalId, decision) {
  const reviews = loadReviews(dir);
  const review = reviews.find((r) => r.id === reviewId);
  if (!review) return null;
  const proposal = review.proposals.find((p) => p.id === proposalId);
  if (!proposal || proposal.status !== 'pending') return null;
  if (decision === 'rejected') {
    proposal.status = 'rejected';
    proposal.reviewedAt = new Date().toISOString();
  } else if (decision === 'approved') {
    proposal.status = 'approved';
    proposal.reviewedAt = new Date().toISOString();
    if (proposal.kind === 'duplicate-merge' || proposal.kind === 'conflict-resolve') {
      const [keepId, dropId] = proposal.targetLessonIds || [];
      if (dropId) markLessonStatus(dir, dropId, 'superseded');
      if (keepId) markLessonStatus(dir, keepId, 'active');
    } else if (proposal.kind === 'retire-stale') {
      for (const id of proposal.targetLessonIds || []) markLessonStatus(dir, id, 'superseded');
    } else if (proposal.kind === 'routing-tweak') {
      const state = readState(dir);
      const overrides = Array.isArray(state.routingOverrides) ? state.routingOverrides : [];
      const route = proposal.route === 'gemini' || proposal.route === 'gemini-optional' ? proposal.route : 'gemini-optional';
      const next = overrides.filter((o) => o.taskType !== proposal.taskType);
      next.push({
        id: safeId(), taskType: proposal.taskType || 'general', route,
        reason: proposal.text.slice(0, 300),
        reviewId, proposalId, createdAt: new Date().toISOString()
      });
      state.routingOverrides = next.slice(-10);
      writeJson(filePaths(dir).state, state);
    } else if (proposal.kind === 'lesson-consolidation') {
      const traces = loadTraces(dir, REVIEW_MAX_TRACES);
      const corrections = traces.filter((t) => t.correction && t.taskType === proposal.taskType).slice(-3);
      if (corrections.length) {
        storeProposals(dir, [{
          id: safeId(), type: 'rule', scope: 'global', status: 'proposed',
          text: `For ${proposal.taskType} tasks, apply what the user corrected repeatedly: ${corrections.map((c) => String(c.correction).slice(0, 120)).join('; ')}`,
          evidence: `Consolidated from ${corrections.length} corrected ${proposal.taskType} traces in self-review ${reviewId}.`,
          confidence: 0.65, createdAt: new Date().toISOString(), source: 'self-review-consolidation'
        }], reviewId);
      }
    } else if (proposal.kind === 'prompt-improvement') {
      review.appliedNotes.push(`Approved prompt note (needs a code/doc edit, not applied automatically): ${proposal.text}`);
    }
  } else {
    return null;
  }
  if (review.proposals.every((p) => p.status !== 'pending')) review.status = 'reviewed';
  saveReviews(dir, reviews);
  return { review, proposal };
}

module.exports = {
  GEMINI_MODEL,
  LOCAL_CONTEXT_TOKENS,
  LESSON_BUDGET_TOKENS,
  MAX_LESSONS_PER_TASK,
  LESSON_TYPES,
  FEEDBACK_VALUES,
  defaultLearningDir,
  learningDir,
  approxTokens,
  keywords,
  redactText,
  classifyPrivacy,
  detectTaskType,
  decideRoute,
  buildReflectionPrompt,
  parseReflectionReply,
  extractLocalLessons,
  findDuplicate,
  findConflict,
  captureTrace,
  loadTraces,
  loadLessons,
  loadProposals,
  saveLessons,
  storeProposals,
  reviewProposal,
  deleteLesson,
  readState,
  setLearningPaused,
  retrieveLessons,
  formatLessonsForPrompt,
  trimMessagesForContext,
  AGENT_ROLES,
  createPlan,
  formatPlanForPrompt,
  buildVerificationPrompt,
  parseVerificationReply,
  summariseToolOutput,
  applyLessonOutcome,
  MAX_CLARIFYING_QUESTIONS,
  isBareAffirmation,
  shouldAskClarification,
  learnedDefaults,
  isOfflineMode,
  triageTask,
  isMultiStepRequest,
  hasChainedLookupWork,
  isProgressOnlyReply,
  shouldNudgeProgressReply,
  lastToolResultWasError,
  buildContinueNudge,
  MAX_PROGRESS_NUDGES,
  isSearchBotDetectionError,
  simplifySearchQuery,
  buildTriagePrompt,
  parseTriageReply,
  extractiveSummary,
  reflectLocally,
  REVIEW_MIN_TRACES,
  REVIEW_DEFAULT_INTERVAL_HOURS,
  REVIEW_KINDS,
  loadReviews,
  getReview,
  getReviewSchedule,
  setReviewSchedule,
  loadRoutingOverrides,
  removeRoutingOverride,
  analyzeReview,
  runSelfReview,
  reviewDue,
  runSelfReviewIfDue,
  buildReviewPrompt,
  parseReviewReply,
  addReviewProposals,
  applyReviewProposal
};
