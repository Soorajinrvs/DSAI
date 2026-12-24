'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const zlib = require('node:zlib');
const http = require('node:http');
const path = require('node:path');
const { McpRegistry } = require('./dsai-mcp');
const learning = require('./dsai-learning');
const retrieval = require('./dsai-retrieval');
const persona = require('./dsai-persona');
const permissions = require('./dsai-permissions');
const browserVerify = require('./dsai-browser-verify');
const browserSettings = require('./dsai-browser-settings');
const adultSites = require('./dsai-adult-sites');
const gates = require('./dsai-gates');
const modelSwitch = require('./dsai-model-switch');
const automation = require('./dsai-automation');
const conversation = require('./dsai-conversation');
const backup = require('./dsai-backup');
const selfUpdate = require('./dsai-update');
const multipart = require('./dsai-multipart');
const instant = require('./dsai-instant');
const intent = require('./dsai-intent');
const agentThinking = require('./dsai-agent');
const reminders = require('./dsai-reminders');
const todo = require('./dsai-todo');
const storageCare = require('./dsai-storage');
const briefing = require('./dsai-briefing');
const fuzzy = require('./dsai-fuzzy');
const passwordTools = require('./dsai-password');
const textTools = require('./dsai-text');
const habits = require('./dsai-habits');
const answerStyle = require('./dsai-style');
const commandsHelp = require('./dsai-commands');
const systemInfoTools = require('./dsai-system');
const quizTools = require('./dsai-quiz');
const standing = require('./dsai-standing');
const countdowns = require('./dsai-countdown');
const expenses = require('./dsai-expenses');
const water = require('./dsai-water');
const sleep = require('./dsai-sleep');
const mood = require('./dsai-mood');
const workout = require('./dsai-workout');
const journal = require('./dsai-journal');
const weight = require('./dsai-weight');
const savings = require('./dsai-savings');
const steps = require('./dsai-steps');
const reading = require('./dsai-reading');
const plants = require('./dsai-plants');
const subs = require('./dsai-subs');
const fuel = require('./dsai-fuel');
const warranty = require('./dsai-warranty');
const pets = require('./dsai-pets');
const maintenance = require('./dsai-maintenance');
const meds = require('./dsai-meds');
const debts = require('./dsai-debts');
const lent = require('./dsai-lent');
const vehicle = require('./dsai-vehicle');
const inventory = require('./dsai-inventory');
const bills = require('./dsai-bills');
const appointments = require('./dsai-appointments');
const focusLog = require('./dsai-focuslog');
const screen = require('./dsai-screen');
const coffee = require('./dsai-coffee');
const drinks = require('./dsai-drinks');
const serves = require('./dsai-serves');
const energy = require('./dsai-energy');
const stress = require('./dsai-stress');
const pain = require('./dsai-pain');
const productivity = require('./dsai-productivity');
const confidence = require('./dsai-confidence');
const motivation = require('./dsai-motivation');
const calm = require('./dsai-calm');
const happiness = require('./dsai-happiness');
const { Vault, redactSecrets } = require('./dsai-vault');
const { loadAllowedRoots } = require('./filesystem-mcp');
const {
  decideTaskRoute,
  getOutlookSendLimitation,
  isExplicitOutlookAppLaunch
} = require('./dsai-request-routing');

const host = '127.0.0.1';
const port = Number(process.env.DSAI_WEB_PORT || 8765);
const modelUrl = process.env.DSAI_MODEL_URL || 'http://127.0.0.1:8081';
const modelName = 'cst-qwen3-8b';
const webVersion = 210;
const pagePath = path.join(__dirname, 'dsai-web.html');
const maxBodyBytes = 512 * 1024;
const maxToolRounds = 8;
const maxToolCalls = 12;
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const allowedCapabilities = new Set(['browser', 'search', 'outlook', 'files', 'office', 'system', 'cloud']);
const learningDir = learning.learningDir();
const jobs = new Map();
const mcpRegistry = new McpRegistry();
// Inbuilt safe vault: encrypted credential store in the learning
// dir. The master passphrase is never stored; unlock keeps the key
// in this process's memory only, with auto-lock.
const vault = new Vault(learningDir);
let activeJobId = null;
// Model warm-up (web v65): first answer pays system-prompt prefill
// on CPU. One background 1-token request with the plain-chat prefix
// fills the prompt cache before the user asks, so their first
// reply starts writing sooner. Never blocks chat; state is honest
// in /api/status and Diagnostics.
let warmupState = 'not-started';
async function warmModel() {
  if (warmupState === 'warming' || warmupState === 'warm') return warmupState;
  if (activeJobId) return warmupState;
  warmupState = 'warming';
  try {
    const response = await fetch(`${modelUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: intent.buildSystemMessage([]) },
          { role: 'user', content: 'Hello' }
        ],
        max_tokens: 1,
        cache_prompt: true,
        id_slot: 0
      }),
      signal: AbortSignal.timeout(5 * 60 * 1000)
    });
    warmupState = response.ok ? 'warm' : 'failed';
  } catch {
    warmupState = 'failed';
  }
  return warmupState;
}

// System prompt is built per task, scoped to the capabilities the
// intent actually needs (web v52, tools/dsai-intent.js) — plain
// chat no longer pays for Outlook/Office/browser instructions.

// Learning helpers: capture a finished task, then reflect on it.
// Reflection is Gemini-as-teacher (tools/dsai-learning.js) when the user
// enabled the cloud capability and the trace passes the privacy gate;
// otherwise the local-only fallback proposes a lesson from a correction
// or a failure. Either way, proposals wait for user review — they are
// never auto-applied as active lessons.
async function reflectOnTrace(trace, job) {
  if (learning.readState(learningDir).learningPaused) return { status: 'paused', proposals: [] };
  const existingLessons = learning.loadLessons(learningDir);
  // Offline-first reflection: local proposals always come first, from
  // corrections, failures, and repeated tool patterns — no cloud call.
  // Gemini is only a second pass, online, approved, and never for a
  // private trace. If the internet drops mid-task, learning still happens.
  const local = learning.reflectLocally(trace, existingLessons);
  let proposals = learning.storeProposals(learningDir, local.proposals, trace.id);
  const prompt = local.geminiPrompt;
  if (!prompt) return { status: 'blocked-private', proposals };
  if (job.offline) return { status: 'offline-local-fallback', proposals };
  if (!job.capabilities.includes('cloud')) return { status: 'local-only', proposals };
  try {
    // Ensure the cloud connector is loaded (the feedback path can reach
    // here without the agent loop having loaded it).
    await mcpRegistry.getTools(['cloud']);
    const result = await mcpRegistry.callTool('cloud__reflect_on_task', { prompt, traceId: trace.id });
    if (result.isError) return { status: 'offline-local-fallback', proposals };
    const geminiLessons = learning.parseReflectionReply(result.text);
    proposals = [...proposals, ...learning.storeProposals(learningDir, geminiLessons, trace.id)];
    return { status: proposals.length ? 'proposed' : 'no-lesson', proposals };
  } catch {
    return { status: 'offline-local-fallback', proposals };
  }
}

async function finishLearning(job, outcome, answer, errorMessage) {
  // Password jobs (web v63) never enter learning traces.
  if (job.noPersist) return null;
  const latestUser = [...job.messages].reverse().find((m) => m.role === 'user');
  const trace = learning.captureTrace({
    surface: 'web',
    scope: job.projectScope || 'global',
    project: job.project || null,
    request: latestUser ? latestUser.content : '',
    toolsUsed: job.toolsUsed || [],
    answer: answer || errorMessage || '',
    outcome,
    route: job.route ? job.route.route : null,
    feedback: job.feedback || null,
    correction: job.correction || null,
    durationMs: Date.now() - job.createdAt,
    lessonsApplied: job.lessonsApplied || []
  }, { learningDir });
  job.traceId = trace.id;
  // Self-improvement: the lessons this task used earn or lose confidence
  // from its outcome, so retrieval improves over time instead of just
  // accumulating lessons.
  learning.applyLessonOutcome(learningDir, trace.lessonsApplied, outcome);
  const reflection = await reflectOnTrace(trace, job);
  job.reflectionStatus = reflection.status;
  job.learnedFromThisTask = reflection.proposals.length > 0;
  job.proposalCount = reflection.proposals.length;
  return trace;
}

// A progress-only reply after the nudge cap (or in a follow-up job
// with no tool rounds yet) is a give-up, not an answer. Finish honestly
// incomplete: name the unfinished steps from the plan and the request,
// expose the give-up on the job (incomplete flag, unfinished steps,
// nudge/tool counts) so the UI shows it instead of a finished answer,
// and record the outcome as 'incomplete' — never 'completed' — so the
// stall is not learned from as a success.
async function finishIncomplete(job, narration, { progressNudges = 0, toolRounds = 0 } = {}) {
  const steps = Array.isArray(job.plan?.steps) ? job.plan.steps : [];
  // The plan was already made, so the remaining work is every step
  // after it: gather the evidence, do the work, verify the result.
  const unfinishedSteps = steps
    .filter((step) => step.role !== 'planner')
    .map((step) => ({ role: step.role, step: step.step }));
  const toolsText = (job.toolsUsed && job.toolsUsed.length)
    ? job.toolsUsed.join(', ')
    : 'no tools';
  const latestRequest = [...job.messages].reverse().find((m) =>
    m.role === 'user' && !String(m.content || '').startsWith('Continue the task now:')
  )?.content || '';
  const answer = [
    'DSAI could not finish this task. It stopped with only a progress update or a bare error report instead of a final result.',
    `Tools used: ${toolsText}.`,
    unfinishedSteps.length
      ? `Still to do: ${unfinishedSteps.map((step) => `[${step.role}] ${step.step}`).join(' ')}`
      : 'Still to do: finish the work the request asked for and give the final result.',
    latestRequest ? `The request was: "${latestRequest}"` : ''
  ].filter(Boolean).join(' ');
  updateJob(job, 'incomplete', {
    answer,
    incomplete: true,
    unfinishedSteps,
    progressNudges,
    toolRounds
  });
  await finishLearning(job, 'incomplete', answer);
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function readJson(request, limitBytes = maxBodyBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;

    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(chunk);
      }
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function isAllowedOrigin(request) {
  const origin = request.headers.origin;
  return !origin || origin === `http://${request.headers.host}`;
}

// The launchers record which model they started (and why) in a small
// state file; the watcher updates it across auto-switch step-ups.
// Reading it is best-effort: a missing or corrupt file just means
// "unknown", never an error page.
function modelStatePath() {
  if (process.env.DSAI_MODEL_STATE_FILE) return process.env.DSAI_MODEL_STATE_FILE;
  if (process.env.LOCALAPPDATA) {
    return path.join(process.env.LOCALAPPDATA, 'DSAI', 'model-state.json');
  }
  return path.join(learningDir, 'model-state.json');
}

function readModelState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(modelStatePath(), 'utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      state: typeof parsed.state === 'string' ? parsed.state : null,
      modelKey: typeof parsed.modelKey === 'string' ? parsed.modelKey : null,
      modelLabel: typeof parsed.modelLabel === 'string' ? parsed.modelLabel : null,
      message: typeof parsed.message === 'string' ? parsed.message.slice(0, 500) : null,
      freeRamGiB: Number.isFinite(parsed.freeRamGiB) ? parsed.freeRamGiB : null,
      autoSwitch: parsed.autoSwitch === true,
      speculative: parsed.speculative === true,
      manual: parsed.manual === true,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null
    };
  } catch {
    return null;
  }
}

async function getModelInfo() {
  const state = readModelState();
  let ready = false;
  let serverModel = null;
  try {
    const response = await fetch(`${modelUrl}/v1/models`, { signal: AbortSignal.timeout(3000) });
    if (response.ok) {
      const result = await response.json();
      const entry = Array.isArray(result.data)
        ? result.data.find((model) => model.id === modelName)
        : null;
      ready = Boolean(entry);
      if (entry) serverModel = modelSwitch.modelFromServerMeta(entry.meta);
    }
  } catch {
    ready = false;
  }
  // The alias is fixed whichever model is loaded, so identify the
  // running model from server metadata first, then the state file.
  const catalogModel = serverModel
    || (state && state.modelKey ? modelSwitch.modelByKey(state.modelKey) : null);
  return {
    ready,
    key: catalogModel ? catalogModel.key : null,
    label: catalogModel ? catalogModel.label : (state ? state.modelLabel : null),
    state: ready ? 'running' : (state ? state.state : null),
    message: state ? state.message : null,
    freeRamGiB: state ? state.freeRamGiB : null,
    autoSwitch: state ? state.autoSwitch : false,
    speculative: state ? state.speculative : false,
    manual: state ? state.manual : false,
    // Small ladder rungs (0.6B/1.7B) are a keep-it-alive fallback
    // while RAM is tight; the status line says so plainly.
    small: Boolean(catalogModel && catalogModel.fallback)
  };
}

let modelInfoCache = { at: 0, info: null };
async function cachedModelInfo() {
  if (modelInfoCache.info && Date.now() - modelInfoCache.at < 30000) {
    return modelInfoCache.info;
  }
  const info = await getModelInfo();
  modelInfoCache = { at: Date.now(), info };
  return info;
}

async function getModelStatus() {
  return (await getModelInfo()).ready;
}

function updateJob(job, state, details = {}) {
  job.state = state;
  job.updatedAt = Date.now();
  Object.assign(job, details);
  // Conversation persistence (web v36): a finished chat turn is saved
  // to the learning dir so a page refresh, restart, or auto-update
  // restart restores the conversation instead of losing it. Scheduled
  // automation is not a conversation and never overwrites it.
  if (state === 'complete' && !job.scheduled && !job.noPersist &&
      typeof job.answer === 'string' && job.answer &&
      Array.isArray(job.messages) && job.messages.length) {
    try {
      conversation.saveConversation(learningDir, [
        ...job.messages,
        { role: 'assistant', content: job.answer }
      ]);
    } catch { /* persistence must never fail a finished job */ }
  }
}

function waitForApproval(job, approval) {
  updateJob(job, 'approval_required', { approval });
  return new Promise((resolve) => {
    job.resolveApproval = resolve;
    job.approvalTimer = setTimeout(() => {
      if (job.state !== 'approval_required') return;
      job.resolveApproval = null;
      updateJob(job, 'processing', { approval: null });
      resolve({ approved: false, always: false });
    }, 3 * 60 * 1000);
  });
}

// Approval gate shared by model tool calls and harness-run browser
// steps. A category the user chose Always allow for runs without
// prompting; otherwise the prompt offers Allow once / Always allow /
// Decline, and Always allow remembers the category locally.
async function ensureApproved(job, publicName, label, args) {
  return ensureApprovedCategory(job, {
    category: permissions.categoryForTool(publicName),
    tool: publicName,
    label,
    args
  });
}

/*
 * Approval for a category (or a one-off site authorisation).
 * neverAlways hides the Always allow button and ignores it if
 * somehow sent — used for bank account reads, which prompt every
 * time. onAlways runs when the user chooses Always allow (for
 * per-site vault credential authorisations).
 */
async function ensureApprovedCategory(job, options) {
  const category = options.category || null;
  if (category && !options.neverAlways &&
      permissions.isAlwaysAllowed(learningDir, category)) {
    return true;
  }
  const decision = await waitForApproval(job, {
    tool: options.tool || category || 'automation',
    provider: (options.tool || 'automation').split('__', 1)[0],
    label: options.label,
    category,
    categoryLabel: category ? permissions.categoryLabel(category) : null,
    alwaysText: options.neverAlways ? null
      : options.alwaysText || (category
        ? `Always allow will remember: ${permissions.categoryRememberText(category)}. Revoke it anytime in the Permissions panel.`
        : null),
    arguments: options.args || {}
  });
  if (decision.approved && decision.always && !options.neverAlways) {
    if (category) permissions.rememberCategory(learningDir, category);
    if (options.onAlways) options.onAlways();
  }
  return decision.approved;
}

async function requestCompletion(messages, tools, lessonText = '', onPartial = null, cancelSignal = null, capabilities = []) {
  let response;
  try {
    const systemMessages = [{ role: 'system', content: intent.buildSystemMessage(capabilities, [answerStyle.STYLE_LINES[answerStyle.loadStyle(learningDir)], standing.standingPromptLine(learningDir)].filter(Boolean).join(' ')) }];
    const personaPrompt = persona.buildPersonaPrompt(persona.loadPersona(learningDir), persona.loadMemory(learningDir));
    if (personaPrompt) systemMessages.push({ role: 'system', content: personaPrompt });
    else {
      const memoryPrompt = persona.buildMemoryPrompt(persona.loadMemory(learningDir));
      if (memoryPrompt) systemMessages.push({ role: 'system', content: memoryPrompt });
    }
    // Context budget by rung (web v59): small rungs get a lean
    // history/lesson budget so prefill stays fast and the thread
    // stays coherent on modest hardware.
    const budget = modelSwitch.contextBudgetForModel((await cachedModelInfo()).key);
    const trimmedLesson = lessonText
      ? lessonText.slice(0, budget.lessonTokens * 4)
      : '';
    if (trimmedLesson) systemMessages.push({ role: 'system', content: trimmedLesson });
    response = await fetch(`${modelUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        messages: [...systemMessages, ...learning.trimMessagesForContext(messages, trimmedLesson, budget.historyTokens)],
        ...(tools.length ? { tools, tool_choice: 'auto' } : {}),
        max_tokens: budget.maxReplyTokens,
        temperature: answerStyle.temperatureFor(learningDir),
        // Prompt-prefix caching (roadmap 4): the system prompt, persona,
        // plan, and lessons are a stable prefix on every turn, and on CPU
        // re-processing them costs far more than writing a short reply.
        // cache_prompt asks llama.cpp to reuse the slot KV cache for the
        // unchanged prefix; id_slot pins chat to slot 0 (the launcher
        // runs a single slot, and jobs here are already serialised) so
        // the cache is still there next turn. Servers that do not know
        // these fields ignore them.
        cache_prompt: true,
        id_slot: 0,
        // Stream tokens so the chat shows the answer as it is written
        // instead of a spinner for the whole reply. On CPU inference
        // that is the difference between "working" and "stuck".
        stream: true
      }),
      signal: cancelSignal
        ? AbortSignal.any([AbortSignal.timeout(10 * 60 * 1000), cancelSignal])
        : AbortSignal.timeout(10 * 60 * 1000)
    });
  } catch (error) {
    if (cancelSignal && cancelSignal.aborted) {
      throw Object.assign(new Error('Stopped by you.'), { cancelled: true });
    }
    const timedOut = error.name === 'TimeoutError';
    throw new Error(timedOut
      ? 'The local model took too long to respond. It may still be processing; check its status before retrying.'
      : 'Cannot reach the local model server. Start it, then retry.');
  }

  if (!response.ok) {
    const text = await response.text();
    if (/Failed to parse tool call arguments as JSON/i.test(text)) {
      throw new Error(
        'The local model could not format the next browser action, so that action was not run. Earlier steps may have changed the page; check Outlook before retrying. Try a shorter instruction or start a fresh chat.'
      );
    }
    throw new Error(`The local model returned HTTP ${response.status}: ${text.slice(0, 1000)}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream')) {
    // A server that ignores stream:true still works: plain JSON reply.
    let result;
    try {
      result = JSON.parse(await response.text());
    } catch {
      throw new Error('The local model returned an invalid response.');
    }
    const message = result.choices?.[0]?.message;
    if (!message || typeof message !== 'object') {
      throw new Error('The local model response did not contain a message.');
    }
    return message;
  }

  // Server-sent events: accumulate content and tool calls delta by delta.
  let content = '';
  const toolCallsByIndex = new Map();
  const decoder = new TextDecoder();
  let buffer = '';
  const handleEvent = (raw) => {
    const data = raw.split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('');
    if (!data || data === '[DONE]') return;
    let chunk;
    try {
      chunk = JSON.parse(data);
    } catch {
      return; // a malformed keep-alive chunk must not kill the reply
    }
    const delta = chunk.choices?.[0]?.delta;
    if (!delta) return;
    if (typeof delta.content === 'string' && delta.content) {
      content += delta.content;
      if (onPartial) onPartial(content);
    }
    for (const call of delta.tool_calls || []) {
      const index = call.index ?? 0;
      const existing = toolCallsByIndex.get(index) || {
        id: '', type: 'function', function: { name: '', arguments: '' }
      };
      if (call.id) existing.id = call.id;
      if (call.function?.name) existing.function.name += call.function.name;
      if (call.function?.arguments) existing.function.arguments += call.function.arguments;
      toolCallsByIndex.set(index, existing);
    }
  };
  try {
  for await (const part of response.body) {
    buffer += decoder.decode(part, { stream: true });
    let boundary;
    while ((boundary = buffer.indexOf('\n\n')) >= 0) {
      handleEvent(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
    }
  }
  } catch (error) {
    if (cancelSignal && cancelSignal.aborted) {
      throw Object.assign(new Error('Stopped by you.'), { cancelled: true });
    }
    throw error;
  }
  if (buffer.trim()) handleEvent(buffer);

  const toolCalls = [...toolCallsByIndex.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, call]) => call)
    .filter((call) => call.function.name);
  return {
    role: 'assistant',
    content: content || null,
    ...(toolCalls.length ? { tool_calls: toolCalls } : {})
  };
}

function normalizeToolArguments(call) {
  const args = call.function?.arguments;
  let parsed;
  if (typeof args === 'string') {
    try {
      parsed = JSON.parse(args);
    } catch {
      throw new Error(`The model returned invalid arguments for '${call.function?.name}'.`);
    }
  } else {
    parsed = args;
  }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  throw new Error(`The model returned invalid arguments for '${call.function?.name}'.`);
}


// ---- Verified browser completion -------------------------------------
// The harness owns browser completion claims. It records the observed
// page state from every browser tool result, runs media-play requests
// as a deterministic chain (search -> open matching video -> play ->
// verify), and checks the model's final reply against observed state
// before delivering it. A small model therefore cannot claim a song
// is playing when only the YouTube home page opened.
function recordBrowserState(job, publicName, result) {
  if (!publicName.startsWith('browser__')) return;
  const original = publicName.slice('browser__'.length);
  const state = browserVerify.parsePageState(result && result.text);
  if (state.url || state.title) {
    const previous = job.lastBrowserState;
    // A later sparse result (wait/screenshot reporting Page Title
    // "YouTube") must not clobber the substantive title already
    // observed for the same page (live v33 unconfirmed verdict).
    if (previous && state.url && previous.url === state.url &&
        browserVerify.isGenericTitle(state.title) &&
        !browserVerify.isGenericTitle(previous.title)) {
      state.title = previous.title;
      if ((previous.snapshot || '').length > (state.snapshot || '').length) {
        state.snapshot = previous.snapshot;
      }
    }
    job.lastBrowserState = state;
  }
  const mutating = !['browser_snapshot', 'browser_wait_for'].includes(original);
  job.browserMutatedSinceSnapshot = mutating
    ? true
    : false;
  if (!mutating && (state.url || state.title)) job.lastBrowserState = state;
}

async function harnessBrowserCall(job, originalName, args) {
  const publicName = `browser__${originalName}`;
  updateJob(job, 'processing', {
    stage: 'running_tool', stageStartedAt: Date.now(), toolName: publicName
  });
  job.toolsUsed = [...new Set([...(job.toolsUsed || []), publicName])];
  let result;
  try {
    // Raw text: harness snapshots never enter the model context, and
    // the 8,000-char model cap omitted the middle of real YouTube
    // snapshots — exactly where the video links live (v23 live fail).
    result = await mcpRegistry.callTool(publicName, args, { rawText: true });
  } catch (error) {
    result = { text: error.message, isError: true };
  }
  recordBrowserState(job, publicName, result);
  return result;
}

// Deterministic play chain: navigate to search results, open the
// best matching video (sponsored ads skipped, official top match
// preferred), start playback if paused, then verify from the
// observed page state. One approval covers the chain (skipped when
// the user always-allowed browser actions). Every step is logged
// to media-chain.log in the learning dir so a live failure is
// diagnosable from the log alone.
function logMediaStep(job, step) {
  const line = `${new Date().toISOString()} ${step}`;
  job.mediaLog = [...(job.mediaLog || []), line];
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.appendFileSync(path.join(learningDir, 'media-chain.log'), `${line}\n`);
  } catch { /* logging never blocks playback */ }
}

async function dismissBlockers(job, snapshotText) {
  let text = snapshotText;
  for (let attempt = 0; attempt < 2; attempt++) {
    const blocker = browserVerify.findBlockerButton(text);
    if (!blocker) break;
    logMediaStep(job, `dismissing blocker: ${blocker.kind} "${blocker.element}"`);
    const clicked = await harnessBrowserCall(job, 'browser_click', {
      element: blocker.element, ref: blocker.ref
    });
    if (clicked.isError) break;
    await harnessBrowserCall(job, 'browser_wait_for', { time: 1 });
    const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (snap.isError) break;
    text = snap.text;
  }
  return text;
}

// Ad state machine (v26 live: chain stopped in front of a
// skippable pre-roll ad with a visible Skip button). Poll the
// snapshot at short intervals; click Skip the moment it appears;
// wait out unskippable ads; a second ad restarts the same loop.
// Bounded by the cap — past it, return stuck so the reply can say
// plainly it's stuck on an ad. Never conclude paused/unconfirmed
// while an ad is on screen. Every step logged.
async function waitOutAds(job, snapshotText) {
  let text = snapshotText;
  let elapsed = 0;
  let sawAd = false;
  const adStartedAt = Date.now();
  let skipClickedAt = null;
  for (;;) {
    const ad = browserVerify.detectAdState(text);
    const action = browserVerify.planAdAction(ad, elapsed);
    if (action.kind === 'clear') {
      if (sawAd) {
        logMediaStep(job, `ad cleared after ~${elapsed}s of ad handling` +
          (skipClickedAt
            ? ` (skip clicked at +${((skipClickedAt - adStartedAt) / 1000).toFixed(1)}s, ` +
              `cleared ${((Date.now() - skipClickedAt) / 1000).toFixed(1)}s after the click)`
            : ' (no skip click needed)'));
        await captureMediaScreenshot(job, 'ad-cleared');
      }
      return { snapshotText: text, stuckOnAd: false };
    }
    sawAd = true;
    if (action.kind === 'give-up') {
      logMediaStep(job, `ad still playing after ${elapsed}s cap; giving up honestly`);
      return { snapshotText: text, stuckOnAd: true };
    }
    if (action.kind === 'click-skip') {
      // Skip is enabled NOW: click immediately, then verify on a
      // 1s cadence. A failed click retries on the very next poll
      // with a fresh snapshot/ref — never a long sleep.
      logMediaStep(job, `ad playing; Skip enabled, clicking "${action.element}" ` +
        `at +${((Date.now() - adStartedAt) / 1000).toFixed(1)}s`);
      const clicked = await harnessBrowserCall(job, 'browser_click', {
        element: action.element, ref: action.ref
      });
      if (clicked.isError) {
        logMediaStep(job, `skip click failed: ${String(clicked.text).slice(0, 160)}; retrying promptly`);
      } else {
        skipClickedAt = Date.now();
      }
      await harnessBrowserCall(job, 'browser_wait_for', { time: 1 });
      elapsed += 1;
    } else {
      logMediaStep(job, `ad playing, no Skip yet` +
        `${ad.skipInSeconds != null ? ` (skip in ~${ad.skipInSeconds}s)` : ''}` +
        `; waiting ${action.seconds}s (elapsed ${elapsed}s)`);
      await harnessBrowserCall(job, 'browser_wait_for', { time: action.seconds });
      elapsed += action.seconds;
    }
    const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (snap.isError) {
      logMediaStep(job, `snapshot during ad failed: ${String(snap.text).slice(0, 160)}`);
      return { snapshotText: text, stuckOnAd: true };
    }
    text = snap.text;
  }
}

// Bring the video tab to the front in the (CDP) Chrome so the
// user sees it and the player has focus — an unfocused background
// tab swallows keyboard play strategies and may block autoplay
// (v30 live: opened paused, strategies exhausted). Best-effort:
// any failure is logged, never fatal.
async function bringVideoTabToFront(job, candidate) {
  try {
    const listed = await harnessBrowserCall(job, 'browser_tabs', { action: 'list' });
    if (listed.isError) {
      logMediaStep(job, `tab list failed: ${String(listed.text).slice(0, 120)}`);
      return;
    }
    const tabs = browserVerify.parseTabsList(listed.text);
    const index = browserVerify.findVideoTabIndex(tabs, candidate?.videoId);
    logMediaStep(job, `tabs in Chrome: ${tabs.length}` +
      (index != null ? `; video tab is #${index}` : '; video tab not found in list'));
    if (index == null) return;
    const selected = await harnessBrowserCall(job, 'browser_tabs',
      { action: 'select', index });
    logMediaStep(job, selected.isError
      ? `tab select failed: ${String(selected.text).slice(0, 120)}`
      : `video tab #${index} brought to front`);
  } catch (error) {
    logMediaStep(job, `bring-to-front failed: ${String(error.message).slice(0, 120)}`);
  }
}

// Exhaust play strategies until verified playing (v24 live round
// two: video opened paused and stayed paused). One strategy at a
// time, re-snapshot + verify after each, bounded. Raw errors are
// logged only — never shown in chat.
async function ensurePlayback(job, mediaRequest, candidate, snapshotText) {
  let text = snapshotText;
  await bringVideoTabToFront(job, candidate);
  // Ads first: nothing else on the page means anything while a
  // pre-roll is on screen.
  const adResult = await waitOutAds(job, text);
  text = adResult.snapshotText;
  let verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
  if (verification.verified || adResult.stuckOnAd) {
    return { verification, snapshotText: text };
  }
  // Radio/playlist landing: reload as the clean single video.
  const landed = String(job.lastBrowserState?.url || '');
  if (/[?&](list|start_radio|index)=/.test(landed)) {
    logMediaStep(job, `stripping radio/playlist params: ${landed}`);
    const nav = await harnessBrowserCall(job, 'browser_navigate', {
      url: browserVerify.cleanWatchUrl(landed)
    });
    if (!nav.isError) {
      await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
      const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (!snap.isError) text = await dismissBlockers(job, snap.text);
      verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
      if (verification.verified) return { verification, snapshotText: text };
    } else {
      logMediaStep(job, `clean-url navigation failed: ${String(nav.text).slice(0, 160)}`);
    }
  }
  // Click strategies may be tried twice: the first click can
  // merely focus the player in a CDP tab, the second starts it.
  // Only ever planned while not verified playing, and keyboard
  // toggles stay single-shot so they cannot pause a playing video.
  const tried = new Map();
  const attemptKey = (a) => `${a.kind}:${a.element || a.key || ''}`;
  const attemptLimit = (a) =>
    (a.kind === 'click-play' || a.kind === 'click-player') ? 2 : 1;
  for (let round = 0; round < 10 && !verification.verified; round++) {
    const attempts = browserVerify.planPlayAttempts(text)
      .filter((a) => a.kind === 'wait' ||
        (tried.get(attemptKey(a)) || 0) < attemptLimit(a));
    if (!attempts.length) break;
    const attempt = attempts[0];
    tried.set(attemptKey(attempt), (tried.get(attemptKey(attempt)) || 0) + 1);
    logMediaStep(job, `play attempt: ${attempt.kind}` +
      `${attempt.element ? ` "${attempt.element}"` : ''}` +
      `${attempt.key ? ` key=${JSON.stringify(attempt.key)}` : ''}`);
    let result;
    if (attempt.kind === 'click-play' || attempt.kind === 'click-player' ||
        attempt.kind === 'skip-ad') {
      result = await harnessBrowserCall(job, 'browser_click', {
        element: attempt.element, ref: attempt.ref
      });
    } else if (attempt.kind === 'key') {
      result = await harnessBrowserCall(job, 'browser_press_key', { key: attempt.key });
    } else if (attempt.kind === 'navigate-autoplay') {
      result = await harnessBrowserCall(job, 'browser_navigate', {
        url: `${browserVerify.cleanWatchUrl(candidate.url)}&autoplay=1`
      });
    } else { // wait out a short unskippable ad
      result = await harnessBrowserCall(job, 'browser_wait_for', { time: attempt.seconds || 5 });
    }
    if (result.isError) {
      logMediaStep(job, `play attempt failed: ${String(result.text).slice(0, 160)}`);
      continue;
    }
    await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
    const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (snap.isError) {
      logMediaStep(job, `snapshot failed: ${String(snap.text).slice(0, 160)}`);
      break;
    }
    text = await dismissBlockers(job, snap.text);
    // A mid-chain ad (second pre-roll, post-autoplay ad) goes
    // through the same state machine before any conclusion.
    if (browserVerify.detectAdState(text).adPlaying) {
      const adResult = await waitOutAds(job, text);
      text = adResult.snapshotText;
      if (adResult.stuckOnAd) {
        verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
        break;
      }
    }
    verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    const progress = browserVerify.parseProgressSeconds(text);
    logMediaStep(job, `after ${attempt.kind}: ${verification.reason} ` +
      `playback=${verification.playback} progress=${progress === null ? 'unknown' : `${progress}s`}`);
    // Progress advancing between two snapshots is playing evidence
    // even when the Pause button never appears in the snapshot
    // (live v31 paused verdicts had no progress check).
    if (!verification.verified && progress !== null &&
        verification.reason !== 'title-not-observed' &&
        verification.reason !== 'ad-playing') {
      await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
      const again = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (!again.isError) {
        const advanced = browserVerify.progressAdvancing(text, again.text);
        logMediaStep(job, `progress check: ${progress}s -> ` +
          `${browserVerify.parseProgressSeconds(again.text)}s ` +
          `(${advanced ? 'advancing' : 'not advancing'})`);
        text = again.text;
        if (advanced && browserVerify.isWatchUrl(job.lastBrowserState?.url) &&
            !browserVerify.detectAdState(text).adPlaying) {
          verification = {
            verified: true, reason: 'verified-progress',
            url: job.lastBrowserState.url,
            title: job.lastBrowserState.title, playback: 'playing'
          };
          break;
        }
        verification = browserVerify.verifyMediaPlayback(
          mediaRequest, job.lastBrowserState);
      }
    }
    // After autoplay navigation the page is fresh: clicking play
    // there is a new attempt, not a repeat (autoplay AND click).
    if (attempt.kind === 'navigate-autoplay') {
      for (const key of [...tried.keys()]) {
        if (key.startsWith('click-')) tried.delete(key);
      }
    }
  }
  return { verification, snapshotText: text };
}

// Visible Chrome by default (live direction 2026-12-22: work in a
// mystery new browser confuses users). "Use my Chrome" is on for
// new installs; if the DSAI Chrome window is not running, the
// server launches it itself and waits for CDP — no paste, no
// manual step. Only a failed launch falls back to the built-in
// browser, with one plain sentence in the reply. An explicit
// toggle-off is respected silently.
async function resolveBrowserMode(job) {
  const settings = browserSettings.loadSettings(learningDir);
  job.browserSettings = settings;
  if (!settings.useMyChrome) {
    mcpRegistry.setBrowserCdpEndpoint(null);
    job.browserMode = 'built-in';
    return;
  }
  const ready = await browserSettings.ensureChromeReachable(settings, {
    log: (line) => logMediaStep(job, line)
  });
  if (ready.reachable) {
    mcpRegistry.setBrowserCdpEndpoint(browserSettings.cdpEndpoint(settings));
    job.browserMode = 'my-chrome';
    job.browserFallbackNote = browserSettings.visibleChromeNote();
    logMediaStep(job, `browser mode: user's Chrome via CDP (${ready.probe.browser || 'Chrome'}${ready.launched ? ', auto-launched' : ''})`);
  } else {
    mcpRegistry.setBrowserCdpEndpoint(null);
    job.browserMode = 'built-in-fallback';
    job.browserFallbackNote = browserSettings.fallbackNote(settings);
    logMediaStep(job, `browser mode: built-in fallback (CDP ${ready.probe.reason}, launched=${ready.launched})`);
  }
}

// Stage screenshot so the user (and anyone watching the shared DSAI
// tab) sees exactly what DSAI saw. Local only, bounded count/size,
// never blocks the chain.
async function captureMediaScreenshot(job, stage) {
  try {
    const result = await harnessBrowserCall(job, 'browser_take_screenshot', { type: 'png' });
    const image = result.images && result.images[0];
    if (result.isError || !image) {
      logMediaStep(job, `screenshot (${stage}) unavailable`);
      return;
    }
    const buffer = Buffer.from(image.data, 'base64');
    if (!buffer.length || buffer.length > 5 * 1024 * 1024) return;
    const dir = path.join(learningDir, 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    const file = `media-${stage}-${Date.now()}.png`;
    fs.writeFileSync(path.join(dir, file), buffer);
    const kept = fs.readdirSync(dir)
      .filter((name) => /^media-[\w-]+\.png$/.test(name)).sort();
    for (const old of kept.slice(0, Math.max(0, kept.length - 20))) {
      try { fs.unlinkSync(path.join(dir, old)); } catch { /* prune best-effort */ }
    }
    job.mediaScreenshot = { file, stage, at: Date.now(), url: `/api/screenshots/${file}` };
    logMediaStep(job, `screenshot (${stage}) saved: ${file} (${buffer.length} bytes)`);
  } catch (error) {
    logMediaStep(job, `screenshot (${stage}) failed: ${String(error.message).slice(0, 120)}`);
  }
}

/* ---- Remembered media corrections --------------------------------
 * "Not that one, the song" is stored locally (learning dir,
 * gitignored) keyed by title tokens, so the same ambiguity
 * resolves right next time — intent first, like an agent. */
function mediaPreferencesPath() {
  return path.join(learningDir, 'media-preferences.json');
}
function loadMediaPreferences() {
  try {
    const parsed = JSON.parse(fs.readFileSync(mediaPreferencesPath(), 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}
function saveMediaPreference(query, kind) {
  const prefs = loadMediaPreferences();
  prefs.byToken = prefs.byToken || {};
  for (const token of browserVerify.significantTokens(query)) {
    prefs.byToken[token] = { kind, query, at: Date.now() };
  }
  prefs.lastMedia = { query, at: Date.now() };
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.writeFileSync(mediaPreferencesPath(), JSON.stringify(prefs, null, 2));
  } catch { /* remembering never blocks playback */ }
}
function mediaPreferenceFor(query) {
  const prefs = loadMediaPreferences();
  for (const token of browserVerify.significantTokens(query)) {
    if (prefs.byToken && prefs.byToken[token]) return prefs.byToken[token];
  }
  return null;
}

function rememberLastMedia(query) {
  const prefs = loadMediaPreferences();
  prefs.lastMedia = { query, at: Date.now() };
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.writeFileSync(mediaPreferencesPath(), JSON.stringify(prefs, null, 2));
  } catch { /* remembering never blocks playback */ }
}


/* Adult-content routing (explicit request only, adult opt-in
 * gated): navigate/search on an adult site in the visible
 * browser — never YouTube, which bans it. No screenshot (no
 * explicit thumbnails in chat), no query in logs, age
 * verification left to the user. */

/* Seamless gate pause: one banner, user completes age/login/VPN
 * step in the visible Chrome window, DSAI polls and resumes
 * automatically. Never bypasses a gate. */
async function handleGate(job, snapshotText, siteName, retryUrl) {
  const gate = gates.classifyGate(snapshotText);
  if (!gate.kind || gate.kind === 'consent') {
    return { cleared: true, snapshotText };
  }
  logMediaStep(job, `gate: ${gate.kind} — pausing for user`);
  const result = await gates.waitForGateClear(snapshotText, {
    onGate: (kind) => updateJob(job, 'login_required', {
      loginPrompt: gates.gateBanner(kind, siteName)
    }),
    snapshot: async () => {
      const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
      return snap.isError ? snapshotText : snap.text;
    },
    retry: retryUrl
      ? async () => { await harnessBrowserCall(job, 'browser_navigate', { url: retryUrl }); }
      : null
  });
  updateJob(job, 'processing', { stage: 'thinking', loginPrompt: null });
  if (result.cleared && retryUrl) {
    try {
      gates.rememberGateCleared(learningDir, new URL(retryUrl).hostname, gate.kind);
    } catch { /* memory is best-effort */ }
    logMediaStep(job, `gate: ${gate.kind} cleared — resuming`);
  }
  return result;
}

async function openAdultSite(job, request) {
  const approved = await ensureApproved(
    job,
    'browser__browser_navigate',
    `This controls the browser to open ${request.site.name}` +
      (request.query ? ` and search for "${request.query}".` : '.'),
    { site: request.site.id }
  );
  if (!approved) return { declined: true };
  logMediaStep(job, 'adult site navigation (explicit request)');
  const result = await harnessBrowserCall(job, 'browser_navigate', { url: request.url });
  if (result.isError) return { verified: false };
  await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
  const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
  const gated = await handleGate(job, snap.text || '', request.site.name, request.url);
  const state = browserVerify.parsePageState(gated.snapshotText || snap.text || '');
  const verified = Boolean(state.url && state.url.includes(request.site.host.replace(/^www\./, '')));
  return { verified };
}

async function playMediaDeterministic(job, mediaRequest) {
  job.mediaChainAttempted = true;
  // Intent first: classify, biased by any remembered correction.
  mediaRequest.intent = browserVerify.classifyMediaIntent(
    mediaRequest.query, mediaPreferenceFor(mediaRequest.query));
  rememberLastMedia(mediaRequest.query);
  // Pick detail exists from the very start, so even a declined
  // or search-failed reply carries it (live: reply showed none).
  job.mediaPickDetail = browserVerify.formatPickDiagnostics(
    null, mediaRequest.intent);
  const approved = await ensureApproved(
    job,
    'browser__browser_navigate',
    `This controls the browser to search YouTube for "${mediaRequest.query}", open the matching video, and start playback.`,
    { query: mediaRequest.query, site: mediaRequest.site }
  );
  if (!approved) return { declined: true, verification: null };
  logMediaStep(job, `play request: "${mediaRequest.query}"`);

  // Bare titles search with music context ("shararat song") so a
  // TV serial sharing the name does not win the results page;
  // extraction/verification still match the user's title tokens.
  const searchQuery = browserVerify.mediaSearchQuery(mediaRequest.query, mediaRequest.intent);
  logMediaStep(job, `search query: "${searchQuery}"`);
  let result = await harnessBrowserCall(job, 'browser_navigate', {
    url: browserVerify.youtubeSearchUrl(searchQuery)
  });
  if (result.isError) {
    logMediaStep(job, `search navigation failed: ${String(result.text).slice(0, 200)}`);
    return { error: result.text, verification: null, stage: 'search-failed' };
  }
  await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
  result = await harnessBrowserCall(job, 'browser_snapshot', {});
  if (result.isError) return { error: result.text, verification: null, stage: 'search-failed' };
  let snapshotText = await dismissBlockers(job, result.text);
  const searchGate = await handleGate(job, snapshotText, 'YouTube',
    browserVerify.youtubeSearchUrl(searchQuery));
  snapshotText = searchGate.snapshotText;

  // Candidate extraction with lazy-load retry. Live failure (v28,
  // CDP signed-out Chrome, query "shararat"): results were visibly
  // on screen yet extraction found zero candidates — results may
  // render after the first snapshot, and signed-out layouts split
  // title text away from link names. Retry with wait + scroll +
  // fresh snapshot, logging diagnostics each attempt so
  // media-chain.log explains any future zero.
  let candidates = [];
  let bestCandidates = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    candidates = browserVerify.extractVideoCandidates(snapshotText, mediaRequest.query, mediaRequest.intent);
    const diag = browserVerify.candidateDiagnostics(snapshotText, mediaRequest.query, mediaRequest.intent);
    // Pick detail is set on every attempt, so every reply path —
    // playing, paused, unconfirmed, not-found — carries it.
    job.mediaPickDetail = browserVerify.formatPickDiagnostics(diag, mediaRequest.intent);
    if (candidates.length && !bestCandidates.length) bestCandidates = candidates;
    logMediaStep(job, `search attempt ${attempt + 1}: snapshot ${diag.snapshotChars} chars, ` +
      `${diag.watchLinks} watch link(s), ${diag.linkLines} link line(s), ` +
      `${diag.candidates} candidate(s), rejected ` +
      `sponsored=${diag.rejected.sponsored} noUrl=${diag.rejected.noUrl} ` +
      `noToken=${diag.rejected.noToken} nonVideo=${diag.rejected.nonVideo}` +
      `${diag.fallbackUsed ? ', raw-URL fallback used' : ''}; top: ` +
      (diag.top.map((c) => `"${c.title}" score=${c.score}` +
        (c.reasons && c.reasons.length ? ` [${c.reasons.join(', ')}]` : ''))
        .join('; ') || 'none'));
    // Settle only on a clean candidate. If only variants/
    // compilations extracted so far, the clean original may still
    // be lazy-loading below — scroll and look again before
    // settling for a variant (live v33 Eclipsa pick).
    if (candidates.some((c) => c.clean)) { bestCandidates = candidates; break; }
    if (attempt === 2) break;
    logMediaStep(job, candidates.length
      ? 'only variant/compilation/episode candidates so far; scrolling to seek a clean candidate'
      : 'no candidates yet; waiting and scrolling for lazy-loaded results');
    await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
    await harnessBrowserCall(job, 'browser_press_key', { key: 'PageDown' });
    await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
    result = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (result.isError) break;
    snapshotText = await dismissBlockers(job, result.text);
  }
  candidates = bestCandidates.length ? bestCandidates : candidates;
  await captureMediaScreenshot(job, 'search');
  if (!candidates.length) {
    return {
      verification: browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState),
      stage: 'search-no-video'
    };
  }

  let verification = null;
  let stage = 'search-no-video';
  const tryCandidates = candidates.slice(0, 2);
  for (let ci = 0; ci < tryCandidates.length; ci++) {
    const candidate = tryCandidates[ci];
    logMediaStep(job, `trying candidate "${candidate.title}" ${candidate.url}`);
    // Click the snapshot ref when we have one; fall back to direct
    // navigation when the click errors or lands anywhere that is
    // not this video's watch page.
    let opened = false;
    if (candidate.ref) {
      const clicked = await harnessBrowserCall(job, 'browser_click', {
        element: candidate.element, ref: candidate.ref
      });
      if (clicked.isError) {
        logMediaStep(job, `click failed (${String(clicked.text).slice(0, 160)}); navigating directly`);
      } else {
        await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
        const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
        if (!snap.isError) snapshotText = snap.text;
        opened = Boolean(job.lastBrowserState &&
          String(job.lastBrowserState.url || '').includes(`v=${candidate.videoId}`));
        if (!opened) logMediaStep(job, 'click did not land on the video; navigating directly');
      }
    }
    if (!opened) {
      result = await harnessBrowserCall(job, 'browser_navigate', { url: candidate.url });
      if (result.isError) {
        logMediaStep(job, `direct navigation failed: ${String(result.text).slice(0, 160)}`);
        continue;
      }
      await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
      result = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (result.isError) continue;
      snapshotText = result.text;
    }
    snapshotText = await dismissBlockers(job, snapshotText);
    // The user must see the video tab, playing or not.
    await bringVideoTabToFront(job, candidate);
    verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    // Watch title may not have populated yet (Page Title still
    // "YouTube", heading not rendered): wait and re-snapshot
    // before judging title-not-observed (live v33).
    for (let retry = 0; retry < 2 &&
        verification.reason === 'title-not-observed'; retry++) {
      logMediaStep(job, 'watch title not observed yet; waiting and re-snapshotting');
      await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
      const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (snap.isError) break;
      snapshotText = await dismissBlockers(job, snap.text);
      verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    }
    // Verify like an agent: if the opened page contradicts the
    // intent (wanted the song, landed on a TV episode), self-
    // correct once with the next-best candidate before reporting.
    if (browserVerify.titleContradictsIntent(
        verification.title, mediaRequest.intent) &&
        ci < tryCandidates.length - 1) {
      logMediaStep(job, `opened title "${verification.title}" contradicts ` +
        `intent=${mediaRequest.intent.kind}; self-correcting to next candidate`);
      continue;
    }
    const stageFor = (v) => v.verified ? 'playing'
      : v.reason === 'ad-playing' ? 'stuck-on-ad'
      : v.reason === 'paused' ? 'video-opened-paused'
      : v.reason === 'not-a-watch-page' ? 'video-not-opened'
      : 'video-opened-unconfirmed';
    stage = stageFor(verification);
    // Start playback: ads first (skip/wait state machine), then
    // exhaust play strategies, verifying after each. Runs on any
    // watch-page landing that isn't verified yet — an ad or a
    // title mismatch must not bail before playback is attempted
    // (v26 live: typo'd query + ad meant neither happened).
    if (!verification.verified && verification.reason !== 'not-a-watch-page') {
      const ensured = await ensurePlayback(job, mediaRequest, candidate, snapshotText);
      verification = ensured.verification;
      snapshotText = ensured.snapshotText;
      stage = stageFor(verification);
    }
    logMediaStep(job, `candidate result: ${verification.reason} ` +
      `url=${verification.url || 'none'} playback=${verification.playback}`);
    await captureMediaScreenshot(job, verification.verified ? 'playing' : stage);
    if (verification.verified) return { verification, stage };
  }
  return { verification, stage };
}


/* ---- Automation framework v1 -------------------------------------
 * Account tasks (LinkedIn digest, bank balance read-only, generic
 * account check) run as a deterministic harness chain: open site,
 * detect login, vault-fill only when the user authorised that
 * site, otherwise pause for the user to log in themselves
 * (MFA/OTP/CAPTCHA always pause), extract, verify, return the tab
 * to normal, reply with one short sentence. Passwords never enter
 * model context, replies, screenshots, or logs. */
function logAutomationStep(job, step) {
  const secrets = job.automationSecrets || [];
  const line = `${new Date().toISOString()} ` +
    redactSecrets(automation.maskAccountNumbers(step), secrets);
  job.automationLog = [...(job.automationLog || []), line];
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.appendFileSync(path.join(learningDir, 'automation.log'), `${line}\n`);
  } catch { /* logging never blocks automation */ }
}

async function runAutomationChain(job, request) {
  job.automationSecrets = [];
  if (request.needsSite || !request.url) {
    return automation.runAutomation(request, {
      navigate: async () => ({ isError: true }),
      snapshot: async () => ({ text: '', url: null }),
      click: async () => ({}), type: async () => ({}),
      wait: async () => {}, returnToNormal: async () => {}
    });
  }

  const approved = await ensureApprovedCategory(job, {
    category: 'account-read',
    tool: 'automation__account_read',
    neverAlways: request.financial === true,
    label: request.financial
      ? `This opens ${request.siteName} and reads your balances only — read-only, no transfers or payments are possible in this version. Bank checks ask every time.`
      : `This opens ${request.siteName} and reads what is new (notifications/messages) to summarise it in one sentence. Read-only.`,
    args: { site: request.siteName, recipe: request.recipeId }
  });
  if (!approved) {
    return {
      ok: false, state: 'declined',
      reply: `You declined, so ${request.siteName} was not checked.`
    };
  }

  // Vault credential for this origin, if unlocked and present.
  // First use per site prompts; Always allow remembers that exact
  // origin so DSAI does not ask again and again. Banks prompt each
  // login by default; remembering a bank is an explicit choice
  // after the warning in the prompt.
  let vaultEntry = null;
  let credentialAuthorised = false;
  const origin = new URL(request.url).origin;
  if (vault.unlocked) {
    vaultEntry = vault.findForUrl(request.url);
  }
  if (vaultEntry) {
    job.automationSecrets = [vaultEntry.password];
    if (permissions.isSiteCredentialAllowed(learningDir, origin)) {
      credentialAuthorised = true;
      logAutomationStep(job, `vault login authorised for ${origin} (remembered)`);
    } else {
      credentialAuthorised = await ensureApprovedCategory(job, {
        category: null,
        tool: 'automation__vault_login',
        label: request.financial
          ? `Use your saved ${request.siteName} login from the vault? Warning: this is a bank site. Always allow would remember this site and log in without asking next time; balances stay read-only and money cannot move. Revoke anytime in the Permissions panel.`
          : `Use your saved ${request.siteName} login from the vault? The password fills directly into the page and never appears in chat or logs.`,
        alwaysText: `Always allow will remember: vault login for ${new URL(origin).hostname} without asking each time. Revoke it anytime in the Permissions panel.`,
        args: { site: request.siteName, origin },
        onAlways: () => permissions.rememberSiteCredential(learningDir, origin)
      });
      if (!credentialAuthorised) {
        logAutomationStep(job, `vault login declined for ${origin}; pausing for manual login`);
        vaultEntry = null;
        job.automationSecrets = [];
      }
    }
  }

  const deps = {
    navigate: (url) => harnessBrowserCall(job, 'browser_navigate', { url }),
    snapshot: async () => {
      const result = await harnessBrowserCall(job, 'browser_snapshot', {});
      return {
        text: redactSecrets(result.text || '', job.automationSecrets),
        url: job.lastBrowserState ? job.lastBrowserState.url : null,
        isError: result.isError
      };
    },
    click: (target) => harnessBrowserCall(job, 'browser_click', {
      element: target.element, ref: target.ref
    }),
    type: async (target) => {
      // Harness fill: value goes to the page only. The tool result
      // is redacted before it can reach any record.
      const result = await harnessBrowserCall(job, 'browser_type', {
        element: target.element, ref: target.ref,
        text: target.text, submit: false
      });
      if (result && typeof result.text === 'string') {
        result.text = redactSecrets(result.text, job.automationSecrets);
      }
      return result;
    },
    wait: (seconds) => harnessBrowserCall(job, 'browser_wait_for', { time: seconds }),
    requestUserLogin: async (message) => {
      const vaultNote = vault.exists() && !vault.unlocked
        ? ' Your vault is locked — unlock it in the Vault panel if you want DSAI to fill the login next time.'
        : '';
      updateJob(job, 'login_required', { loginPrompt: message + vaultNote });
    },
    userLoginDone: () => job.loginDone === true,
    returnToNormal: async () => {
      // Back to normal: clear the account page from the tab.
      // Financial pages are never left open or screenshotted.
      await harnessBrowserCall(job, 'browser_navigate', { url: 'about:blank' });
    },
    beforeReturn: async () => {
      // Stage screenshot as evidence — never for financial pages.
      if (!request.financial) await captureMediaScreenshot(job, 'automation');
    },
    log: (line) => logAutomationStep(job, line),
    onStage: (state) => {
      if (job.state !== 'login_required' || state !== 'waiting-login') {
        updateJob(job, 'processing', {
          stage: `automation_${state}`, stageStartedAt: Date.now(),
          toolName: null, loginPrompt: null
        });
      }
    }
  };

  const result = await automation.runAutomation(request, deps, {
    vaultEntry: credentialAuthorised ? vaultEntry : null,
    credentialAuthorised
  });
  if (job.browserFallbackNote && result.reply) {
    result.reply = `${result.reply}\n\n${job.browserFallbackNote}`;
  }
  job.automationSecrets = [];
  return result;
}

// Final-answer gate: a media reply is composed by the harness from
// verified state; a general browser completion claim is checked
// against observed state (taking a fresh snapshot when the last
// action was never observed) and corrected when it cannot be
// confirmed. The model's wording never upgrades an unverified
// action into a completed one.
async function gateBrowserClaim(job, content, availableToolNames) {
  const mediaRequest = job.mediaRequest || null;
  if (mediaRequest) {
    let verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    if (!verification.verified && !job.mediaChainAttempted &&
        availableToolNames.has('browser__browser_navigate')) {
      const chain = await playMediaDeterministic(job, mediaRequest);
      if (chain.declined) {
        return {
          answer: `You declined the browser action, so "${mediaRequest.query}" was not played.` +
            (job.mediaPickDetail ? `\n\n${job.mediaPickDetail}` : ''),
          verification: null
        };
      }
      if (chain.verification) { verification = chain.verification; job.mediaStage = chain.stage; }
      else if (chain.error) {
        // Raw tool errors go to media-chain.log only, never chat.
        logMediaStep(job, `chain error (${chain.stage || 'unknown'}): ${String(chain.error).slice(0, 300)}`);
        return {
          answer: browserVerify.plainMediaFailure(mediaRequest.query, chain.stage) +
            (job.mediaPickDetail ? `\n\n${job.mediaPickDetail}` : ''),
          verification: null
        };
      }
    }
    const outcome = browserVerify.describeMediaOutcome(mediaRequest, verification, job.mediaStage);
    // Small pick detail in the reply itself: a live wrong pick is
    // self-explaining without digging in media-chain.log.
    const detail = job.mediaPickDetail ? `\n\n${job.mediaPickDetail}` : '';
    return {
      answer: `${outcome}${detail}` +
        (job.browserFallbackNote ? `\n\n${job.browserFallbackNote}` : ''),
      verification
    };
  }

  if (!browserVerify.claimsBrowserCompletion(content)) return { answer: content };
  const usedBrowser = (job.toolsUsed || []).some((tool) => tool.startsWith('browser__'));
  if (!usedBrowser) {
    return {
      answer: `${content}\n\nCorrection: no browser action actually ran for this request, so I can't confirm that happened.`,
      verification: { verified: false, reason: 'no-browser-action' }
    };
  }
  if (job.browserMutatedSinceSnapshot &&
      availableToolNames.has('browser__browser_snapshot')) {
    const result = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (result.isError || !job.lastBrowserState || !job.lastBrowserState.url) {
      return {
        answer: `${content}\n\nCorrection: I couldn't verify the browser state after that action, so treat the claim above as unconfirmed.`,
        verification: { verified: false, reason: 'state-unobserved' }
      };
    }
  }
  return {
    answer: content,
    verification: {
      verified: Boolean(job.lastBrowserState && job.lastBrowserState.url),
      url: job.lastBrowserState ? job.lastBrowserState.url : null,
      title: job.lastBrowserState ? job.lastBrowserState.title : null
    }
  };
}

async function runAgent(job) {
  try {
    updateJob(job, 'processing', {
      stage: 'preparing_tools',
      stageStartedAt: Date.now(),
      toolName: null
    });
    let toolRounds = 0;
    let toolCallCount = 0;
    let progressNudges = 0;
    job.toolsUsed = [];
    const latestRequest = [...job.messages].reverse().find((m) => m.role === 'user')?.content || '';
    // Agent thinking (web v56): intent first for every task type,
    // with a stated interpretation — the media-pick maths applied
    // everywhere, not just to song picks.
    job.agent = agentThinking.classifyTask(latestRequest);
    // General correction memory: "no, I meant ..." is stored
    // against the previous task type and fed into later tasks of
    // that type. Media keeps its own richer replay path below.
    const genericCorrection = browserVerify.parseMediaCorrection(latestRequest)
      ? null
      : agentThinking.parseCorrection(latestRequest);
    if (genericCorrection) {
      const lastType = agentThinking.loadCorrections(learningDir).lastType;
      if (lastType) {
        agentThinking.recordCorrection(learningDir, lastType, genericCorrection.meant);
        const answer = `Got it — remembered for ${lastType} tasks: ${genericCorrection.meant}. ` +
          'Ask again and I will do it that way. (Stored only on this computer.)';
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'completed', answer);
        return;
      }
    }
    agentThinking.noteTaskType(learningDir, job.agent.type);
    // Intent first (web v52): deterministic answers below run
    // before any MCP server starts, and tool schemas are loaded
    // only for capabilities this request actually calls for.
    // Plain chat on a small rung stays fast and unconfused.
    let tools = [];
    let availableToolNames = new Set();
    const loadTools = async () => {
      const needed = intent.neededCapabilities(job.messages, job.capabilities);
      const browserChain = latestRequest.length <= 200 && (
        automation.detectAutomationRequest(latestRequest) ||
        adultSites.detectAdultRequest(latestRequest) ||
        browserVerify.detectMediaPlayRequest(latestRequest) ||
        browserVerify.parseMediaCorrection(latestRequest) ||
        multipart.parsePopulationTask(latestRequest));
      if (browserChain && job.capabilities.includes('browser') &&
          !needed.includes('browser')) {
        needed.push('browser');
      }
      job.toolCapabilities = needed;
      if (needed.includes('browser')) await resolveBrowserMode(job);
      tools = needed.length ? await mcpRegistry.getTools(needed) : [];
      availableToolNames = new Set(tools.map((tool) => tool.function.name));
    };
    // Companion relationship memory (web v37): "remember that ..." /
    // "forget ..." with companion mode on is handled deterministically
    // by the harness — stored exactly, confirmed in one line, no model
    // call. Persona-gated so work tasks are never hijacked.
    const memoryCommand = persona.detectMemoryCommand(latestRequest);
    if (memoryCommand) {
      let answer;
      if (memoryCommand.action === 'remember') {
        const result = persona.addMemoryNote(learningDir, memoryCommand.text);
        answer = result.duplicate
          ? `I already remember that: ${result.added.text}.`
          : `Got it — I'll remember: ${result.added.text}. (Stored only on this computer; see Companion panel.)`;
      } else {
        const result = persona.removeMemoryNote(learningDir, memoryCommand.text);
        answer = result.removed.length
          ? `Forgotten: ${result.removed.map((n) => n.text).join('; ')}.`
          : `I don't have anything remembered matching "${memoryCommand.text}".`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Deterministic recall + capabilities: latest-request intent
    // resets context (no bleed from previous task), no model guess.
    const recall = persona.detectRecallQuestion(latestRequest);
    if (recall) {
      const answer = persona.answerRecall(persona.loadMemory(learningDir), recall);
      if (answer) {
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'completed', answer);
        return;
      }
    }
    // What's new (web v100): recent PROGRESS headings.
    if (/^(what'?s new|what is new|recent updates|changelog)[.!?]?$/i.test(latestRequest)) {
      let answer = `You are running DSAI Ultra web v${webVersion}.`;
      try {
        const progress = fs.readFileSync(
          path.join(__dirname, '..', 'PROGRESS.md'), 'utf8');
        const headings = [...progress.matchAll(/^## (.+)$/gm)]
          .slice(0, 8).map((m) => `- ${m[1]}`);
        if (headings.length) {
          answer += `\n\nRecent improvements:\n${headings.join('\n')}`;
        }
      } catch { /* progress file optional */ }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Search memory (web v97): lessons + notes, exact, no model.
    const memorySearch = latestRequest.match(
      /^(?:search memory|search your memory|what do you know about)[:\s]+(.+?)[.!?]?$/i);
    if (memorySearch && latestRequest.length <= 160) {
      const query = memorySearch[1].trim();
      const lessons = learning.retrieveLessons(
        { request: query }, { learningDir });
      const notes = todo.loadItems(learningDir).filter((i) => i.kind === 'note' &&
        i.text.toLowerCase().includes(query.toLowerCase()));
      const lines = [];
      if (lessons.length) {
        lines.push('From what I have learned:',
          ...lessons.map((l, i) => `${i + 1}. ${l.text}`));
      }
      if (notes.length) {
        lines.push('', 'From your notes:', ...notes.map((n) => `- ${n.text}`));
      }
      const answer = lines.length
        ? lines.join('\n')
        : `Nothing in my memory matches "${query}" yet.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Export organiser (web v114).
    if (/^export (my )?(organiser|lists|data)[.!?]?$/i.test(latestRequest)) {
      const sections = ['# DSAI organiser export', ''];
      sections.push(todo.formatList(todo.loadItems(learningDir)), '');
      sections.push(todo.formatShopping(todo.loadItems(learningDir)), '');
      sections.push(countdowns.formatCountdowns(
        countdowns.loadCountdowns(learningDir)), '');
      sections.push(expenses.monthSummary(
        expenses.loadExpenses(learningDir)), '');
      sections.push(journal.formatRecent(journal.loadJournal(learningDir), 20), '');
      sections.push(subs.formatSubs(subs.loadSubs(learningDir)), '');
      sections.push(warranty.formatWarranties(
        warranty.loadWarranties(learningDir)), '');
      sections.push(plants.formatPlants(plants.loadPlants(learningDir)), '');
      sections.push(maintenance.formatMaintenance(
        maintenance.loadMaintenance(learningDir)), '');
      sections.push(savings.formatSavings(savings.loadSavings(learningDir)), '');
      sections.push(debts.formatDebts(debts.loadDebts(learningDir)), '');
      sections.push(lent.formatLent(lent.loadLent(learningDir)), '');
      sections.push(inventory.formatInventory(
        inventory.loadInventory(learningDir)));
      const answer = sections.join('\n');
      job.noPersist = true;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weekly review (web v135): all trackers in one exact summary.
    if (/^(weekly review|my week|week in review)[.!?]?$/i.test(latestRequest)) {
      const lines = ['**Your week**'];
      const habitList = habits.loadHabits(learningDir);
      if (habitList.length) {
        lines.push('', '**Habits**',
          ...habitList.map((h) => `- ${h.name}: ${habits.streakFor(h.days)}-day streak`));
      }
      const sleepAvg = sleep.weekAverage(sleep.loadSleep(learningDir));
      const moodAvg = mood.weekAverage(mood.loadMood(learningDir));
      const pages = reading.weekTotal(reading.loadReading(learningDir));
      const workoutSummary = workout.weekSummary(workout.loadWorkouts(learningDir));
      const wellbeing = [];
      if (sleepAvg) wellbeing.push(`sleep ${sleepAvg.toFixed(1)}h avg`);
      if (moodAvg) wellbeing.push(`mood ${moodAvg.toFixed(1)}/10 avg`);
      if (pages) wellbeing.push(`${pages} pages read`);
      if (workoutSummary) wellbeing.push(workoutSummary);
      const focusWeek = focusLog.weekTotal(focusLog.loadFocus(learningDir));
      if (focusWeek) wellbeing.push(`${focusWeek} focus minutes`);
      const screenWeek = screen.weekTotal(screen.loadScreen(learningDir));
      if (screenWeek) wellbeing.push(`${screenWeek} screen minutes`);
      if (wellbeing.length) lines.push('', `**Wellbeing**\n- ${wellbeing.join(' · ')}`);
      lines.push('', expenses.monthSummary(expenses.loadExpenses(learningDir)));
      const answer = lines.join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Monthly review (web v143).
    if (/^(monthly review|my month|month in review)[.!?]?$/i.test(latestRequest)) {
      const lines = ['**Your month**', '',
        expenses.monthSummary(expenses.loadExpenses(learningDir))];
      const fuelMonth = fuel.monthSummary(fuel.loadFuel(learningDir));
      if (fuelMonth) {
        lines.push('', `Fuel: $${fuelMonth.cost.toFixed(2)} across ${fuelMonth.fills} fills.`);
      }
      lines.push('', subs.formatSubs(subs.loadSubs(learningDir)));
      lines.push('', savings.formatSavings(savings.loadSavings(learningDir)));
      const answer = lines.join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Search organiser (web v149): lists, journal, countdowns.
    const organiserSearch = latestRequest.match(
      /^search (?:my )?(?:organiser|lists)[:\s]+(.+?)[.!?]?$/i);
    if (organiserSearch && latestRequest.length <= 160) {
      const query = organiserSearch[1].trim().toLowerCase();
      const hits = [];
      for (const item of todo.loadItems(learningDir)) {
        if (item.text.toLowerCase().includes(query)) {
          hits.push(`- [${item.kind}] ${item.text}`);
        }
      }
      for (const entry of journal.loadJournal(learningDir)) {
        if (entry.text.toLowerCase().includes(query)) {
          hits.push(`- [journal ${entry.date}] ${entry.text}`);
        }
      }
      for (const c of countdowns.loadCountdowns(learningDir)) {
        if (c.name.toLowerCase().includes(query)) {
          hits.push(`- [countdown] ${c.name}: ${countdowns.effectiveDate(c)}`);
        }
      }
      const answer = hits.length
        ? `Found ${hits.length} match${hits.length === 1 ? '' : 'es'}:\n${hits.slice(0, 20).join('\n')}`
        : `Nothing in your organiser matches "${organiserSearch[1].trim()}".`;
      job.noPersist = true;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Data stats (web v150).
    if (/^(data stats|my data|how much data)[.!?]?$/i.test(latestRequest)) {
      const items = todo.loadItems(learningDir);
      const byKind = {};
      for (const item of items) byKind[item.kind] = (byKind[item.kind] || 0) + 1;
      const lines = [
        '**Your data on this computer**',
        `- Chats: ${conversation.listConversations(learningDir).chats.length}`,
        `- Lessons: ${learning.loadLessons(learningDir).length}`,
        `- Organiser items: ${items.length}` +
          (Object.keys(byKind).length
            ? ` (${Object.entries(byKind).map(([k, v]) => `${k} ${v}`).join(', ')})`
            : ''),
        `- Reminders: ${reminders.loadReminders(learningDir).filter((r) => !r.done).length} open`,
        `- Journal entries: ${journal.loadJournal(learningDir).length}`,
        `- Countdowns: ${countdowns.loadCountdowns(learningDir).length}`
      ];
      const answer = lines.join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Undo last organiser item (web v151).
    if (/^undo( last)?[.!?]?$/i.test(latestRequest)) {
      const removed = todo.removeLast(learningDir);
      const answer = removed
        ? `Undone: removed [${removed.kind}] ${removed.text}.`
        : 'Nothing to undo.';
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Clear a list kind (web v152).
    const clearKindMatch = latestRequest.match(
      /^clear (?:my )?(notes|ideas|goals|quotes|bookmarks|recipes|pantry|wishlist|packing|gift ideas|reading list)[.!?]?$/i);
    if (clearKindMatch) {
      const kindMap = {
        notes: 'note', ideas: 'idea', goals: 'goal', quotes: 'quote',
        bookmarks: 'bookmark', recipes: 'recipe', pantry: 'pantry',
        wishlist: 'wishlist', packing: 'packing',
        'gift ideas': 'gift', 'reading list': 'reading'
      };
      const kind = kindMap[clearKindMatch[1].toLowerCase()];
      const removed = todo.clearKind(learningDir, kind);
      const answer = `Cleared ${removed} ${clearKindMatch[1].toLowerCase()} item${removed === 1 ? '' : 's'}.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Random saved quote/gratitude (web v153).
    if (/^(random quote|a quote|inspire me)[.!?]?$/i.test(latestRequest)) {
      const pool = todo.loadItems(learningDir)
        .filter((i) => i.kind === 'quote' || i.kind === 'gratitude');
      const answer = pool.length
        ? pool[Math.floor(Math.random() * pool.length)].text
        : 'No saved quotes yet. Try "quote: less but better".';
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // On this day (web v154): journal entries from past years.
    if (/^on this day[.!?]?$/i.test(latestRequest)) {
      const today = journal.todayKey();
      const monthDay = today.slice(5);
      const entries = journal.loadJournal(learningDir)
        .filter((e) => e.date.slice(5) === monthDay && e.date !== today);
      const answer = entries.length
        ? ['On this day:', ...entries.map((e) => `- ${e.date}: ${e.text}`)].join('\n')
        : 'No journal entries from this day in past years yet.';
      job.noPersist = true;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Year review (web v157).
    if (/^(year review|my year|year in review)[.!?]?$/i.test(latestRequest)) {
      const year = String(new Date().getFullYear());
      const journalCount = journal.loadJournal(learningDir)
        .filter((e) => e.date.startsWith(year)).length;
      const expenseTotal = expenses.loadExpenses(learningDir)
        .filter((e) => e.date.startsWith(year))
        .reduce((sum, e) => sum + e.amount, 0);
      const habitDays = habits.loadHabits(learningDir)
        .reduce((sum, h) => sum + h.days.filter((d) => d.startsWith(year)).length, 0);
      const answer = [
        `**Your ${year} so far**`,
        `- Journal entries: ${journalCount}`,
        `- Expenses recorded: $${expenseTotal.toFixed(2)}`,
        `- Habit days: ${habitDays}`,
        `- Chats saved: ${conversation.listConversations(learningDir).chats.length}`,
        `- Lessons learned: ${learning.loadLessons(learningDir).length}`
      ].join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Keyboard shortcuts (web v183).
    if (/^(shortcuts|keyboard shortcuts)[.!?]?$/i.test(latestRequest)) {
      const answer = [
        '**Keyboard shortcuts**',
        '- Ctrl/Cmd+K: focus the message box',
        '- Ctrl/Cmd+Shift+O: new chat',
        '- Enter: send · Shift+Enter: new line',
        '- Escape: stop the current reply / close menus'
      ].join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    if (multipart.detectCapabilitiesQuestion(latestRequest)) {
      const answer = multipart.capabilitiesAnswer();
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Password tools (web v63): generated on-device, shown once,
    // never stored — job.noPersist keeps it out of saved chats and
    // learning traces.
    const passwordRequest = passwordTools.parsePasswordRequest(latestRequest);
    if (passwordRequest) {
      job.noPersist = true;
      let answer;
      if (passwordRequest.action === 'strength') {
        const result = passwordTools.passwordStrength(passwordRequest.password);
        answer = `Strength: ${result.label} (about ${result.bits} bits). ${result.advice}` +
          (result.penalties && result.penalties.length ? ` Weak spots: ${result.penalties.join(', ')}.` : '') +
          '\n\nThis check was not saved. Still, avoid typing real passwords into any chat.';
      } else if (passwordRequest.action === 'passphrase') {
        answer = `Here is a passphrase generated on this computer:\n\n\`${passwordTools.generatePassphrase(passwordRequest.words)}\`\n\n` +
          'It is not saved anywhere — copy it into the vault or your password manager now. Refreshing this page clears it from view.';
      } else {
        answer = `Here is a ${passwordRequest.length}-character password generated on this computer:\n\n\`${passwordTools.generatePassword(passwordRequest.length)}\`\n\n` +
          'It is not saved anywhere — copy it into the vault or your password manager now. Refreshing this page clears it from view.';
      }
      updateJob(job, 'complete', { answer });
      return;
    }
    // Text tools (web v66): count/reading-time/extractive summary,
    // deterministic and offline, including attached text.
    const textRequest = textTools.parseTextRequest(latestRequest);
    if (textRequest && textRequest.text) {
      let answer;
      if (textRequest.action === 'count') {
        answer = textTools.formatStats(textTools.textStats(textRequest.text));
      } else {
        const summary = textTools.extractiveSummary(textRequest.text);
        answer = summary
          ? `Summary (the text's own key sentences, picked on this computer):\n\n${summary}`
          : 'That text is too short to summarise — it needs a few full sentences.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Habit streaks (web v68): deterministic, local, no guilt.
    const habitRequest = habits.parseHabitRequest(latestRequest);
    if (habitRequest && (habitRequest.action !== 'maybe-record' ||
        habits.loadHabits(learningDir).some(
          (h) => h.name.toLowerCase() === habitRequest.name.toLowerCase()))) {
      let answer;
      if (habitRequest.action === 'list') {
        answer = habits.formatHabits(habits.loadHabits(learningDir));
      } else if (habitRequest.action === 'track') {
        habits.trackHabit(learningDir, habitRequest.name);
        answer = `Tracking habit: ${habitRequest.name}. Say "I did ${habitRequest.name} today" to record a day.`;
      } else {
        const result = habits.recordHabit(learningDir, habitRequest.name);
        answer = result.already
          ? `${result.name} is already recorded for today — ${result.streak}-day streak.`
          : `Recorded: ${result.name} today. That's a ${result.streak}-day streak (${result.total} day${result.total === 1 ? '' : 's'} total).`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Answer style (web v70): brief/normal/detailed, persisted.
    const styleRequest = answerStyle.parseStyleRequest(latestRequest);
    if (styleRequest) {
      answerStyle.saveStyle(learningDir, styleRequest);
      const answer = styleRequest === 'brief'
        ? 'Brief answers on — I will lead with the answer and keep it short. Say "normal answers" to undo.'
        : styleRequest === 'detailed'
          ? 'Detailed answers on — reasoning and caveats included. Say "normal answers" to undo.'
          : 'Normal answer style restored.';
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Command help (web v78): discoverability for exact commands.
    if (commandsHelp.detectCommandsRequest(latestRequest)) {
      const answer = commandsHelp.commandsAnswer();
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // System info (web v79): straight from the OS, no model call.
    if (systemInfoTools.detectSystemRequest(latestRequest)) {
      const answer = systemInfoTools.formatSystemInfo(
        systemInfoTools.systemInfo(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Quiz me (web v80): recall practice from active lessons.
    const quizRequest = quizTools.detectQuizRequest(latestRequest);
    if (quizRequest) {
      let answer;
      if (quizRequest === 'answer') {
        const quiz = quizTools.loadQuiz(learningDir);
        answer = quiz
          ? `The missing word was **${quiz.answer}**.\n\nLesson: ${quiz.lesson}`
          : 'No quiz is waiting. Say "quiz me" to start one.';
      } else {
        const quiz = quizTools.makeQuiz(learning.loadLessons(learningDir));
        if (!quiz) {
          answer = 'No lessons to quiz from yet — they build up as we work together. Check Settings → Learning.';
        } else {
          quizTools.saveQuiz(learningDir, quiz);
          answer = `Fill in the blank from a lesson DSAI learned:\n\n> ${quiz.question}\n\nSay "show answer" when ready.`;
        }
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Standing instructions (web v82).
    const standingRequest = standing.parseStandingRequest(latestRequest);
    if (standingRequest) {
      let answer;
      if (standingRequest.action === 'list') {
        const list = standing.loadStanding(learningDir);
        answer = list.length
          ? `Standing instructions:\n${list.map((i, n) => `${n + 1}. ${i}`).join('\n')}\nSay "clear standing instruction N" to remove one.`
          : 'No standing instructions. Try "standing instruction: always use Australian spelling".';
      } else if (standingRequest.action === 'add') {
        const added = standing.addStanding(learningDir, standingRequest.text);
        answer = `Standing instruction saved: ${added}. It now applies to every chat (stored only on this computer).`;
      } else if (standingRequest.index) {
        const removed = standing.clearStanding(learningDir, standingRequest.index);
        answer = removed ? `Removed standing instruction: ${removed}.` : 'That number was not found.';
      } else {
        const cleared = standing.clearStanding(learningDir, null);
        answer = cleared ? `Cleared ${cleared} standing instruction${cleared === 1 ? '' : 's'}.` : 'No standing instructions to clear.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weekly summary (web v84): deterministic local counts.
    if (briefing.detectWeeklyRequest(latestRequest)) {
      const items = todo.loadItems(learningDir);
      const weekAgo = Date.now() - 7 * 86400000;
      const answer = briefing.formatWeekly({
        habits: habits.loadHabits(learningDir),
        todosDone: items.filter((i) => i.kind === 'todo' && i.done).length,
        todosOpen: items.filter((i) => i.kind === 'todo' && !i.done).length,
        remindersDone: reminders.loadReminders(learningDir).filter((r) => r.done).length,
        lessonsThisWeek: learning.loadLessons(learningDir)
          .filter((l) => l.createdAt && Date.parse(l.createdAt) >= weekAgo).length
      });
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Text converters (web v87): CSV table, JSON, case.
    const convertRequest = textTools.parseConvertRequest(latestRequest);
    if (convertRequest && convertRequest.text) {
      let answer;
      if (convertRequest.action === 'csv-table') {
        const table = textTools.csvToMarkdown(convertRequest.text);
        answer = table || 'That does not look like CSV with a header row and at least one data row.';
      } else if (convertRequest.action === 'json') {
        try {
          answer = '```json\n' + JSON.stringify(JSON.parse(convertRequest.text), null, 2) + '\n```';
        } catch (error) {
          answer = `That is not valid JSON: ${error.message}`;
        }
      } else {
        answer = textTools.convertCase(convertRequest.text, convertRequest.mode);
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Countdowns (web v88).
    const countdownRequest = countdowns.parseCountdownRequest(latestRequest);
    if (countdownRequest) {
      let answer;
      if (countdownRequest.action === 'list') {
        answer = countdowns.formatCountdowns(countdowns.loadCountdowns(learningDir));
      } else if (countdownRequest.action === 'delete') {
        const list = countdowns.loadCountdowns(learningDir);
        const kept = list.filter(
          (c) => c.name.toLowerCase() !== countdownRequest.name.toLowerCase());
        countdowns.saveCountdowns(learningDir, kept);
        answer = kept.length < list.length
          ? `Deleted countdown: ${countdownRequest.name}.`
          : `No countdown named "${countdownRequest.name}".`;
      } else {
        const added = countdowns.addCountdown(
          learningDir, countdownRequest.name, countdownRequest.date,
          countdownRequest.annual);
        const days = countdowns.daysUntil(countdowns.effectiveDate(added));
        answer = `Countdown set: ${added.name} on ${countdowns.effectiveDate(added)}${added.annual ? ' (yearly)' : ''} (${days} days to go). It will show in your daily briefing.`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Expenses (web v95).
    const expenseRequest = expenses.parseExpenseRequest(latestRequest);
    if (expenseRequest) {
      let answer;
      if (expenseRequest.action === 'summary') {
        answer = expenses.monthSummary(expenses.loadExpenses(learningDir));
      } else if (expenseRequest.action === 'balance') {
        const prefix = new Date().toISOString().slice(0, 7);
        const month = expenses.loadExpenses(learningDir)
          .filter((e) => e.date.startsWith(prefix));
        const spent = month.filter((e) => e.amount > 0)
          .reduce((sum, e) => sum + e.amount, 0);
        const earned = -month.filter((e) => e.amount < 0)
          .reduce((sum, e) => sum + e.amount, 0);
        answer = `This month: earned ${expenses.money(earned)}, ` +
          `spent ${expenses.money(spent)}, net ${expenses.money(earned - spent)}.`;
      } else if (expenseRequest.action === 'income') {
        const added = expenses.addExpense(
          learningDir, -expenseRequest.amount, `income: ${expenseRequest.label}`);
        answer = `Income recorded: ${expenses.money(expenseRequest.amount)} from ${expenseRequest.label}.`;
      } else if (expenseRequest.action === 'all') {
        answer = expenses.allTimeSummary(expenses.loadExpenses(learningDir));
      } else {
        const added = expenses.addExpense(
          learningDir, expenseRequest.amount, expenseRequest.label);
        const total = expenses.monthSummary(expenses.loadExpenses(learningDir))
          .split('\n')[0];
        answer = `Recorded ${expenses.money(added.amount)} on ${added.label}. ${total}`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Water tracker (web v102).
    const waterRequest = water.parseWaterRequest(latestRequest);
    if (waterRequest) {
      const answer = waterRequest.action === 'status'
        ? `You have had ${water.loadWater(learningDir)[water.todayKey()] || 0} glasses of water today.`
        : `Logged. That is ${water.addGlass(learningDir, waterRequest.glasses)} glasses of water today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sleep log (web v104).
    const sleepRequest = sleep.parseSleepRequest(latestRequest);
    if (sleepRequest) {
      let answer;
      if (sleepRequest.action === 'log') {
        const days = sleep.logSleep(learningDir, sleepRequest.hours);
        const avg = sleep.weekAverage(days);
        answer = `Logged ${sleepRequest.hours} hours of sleep.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)} hours.` : '');
      } else {
        const days = sleep.loadSleep(learningDir);
        const avg = sleep.weekAverage(days);
        answer = avg
          ? `Your 7-day sleep average is ${avg.toFixed(1)} hours.`
          : 'No sleep logged yet. Try "slept 7.5 hours".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mood log (web v108).
    const moodRequest = mood.parseMoodRequest(latestRequest);
    if (moodRequest) {
      let answer;
      if (moodRequest.action === 'log') {
        const days = mood.logMood(learningDir, moodRequest.score);
        const avg = mood.weekAverage(days);
        answer = `Mood logged: ${moodRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mood.weekAverage(mood.loadMood(learningDir));
        answer = avg
          ? `Your 7-day mood average is ${avg.toFixed(1)}/10.`
          : 'No mood logged yet. Try "mood 7/10" or "feeling good".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Workout log (web v110).
    const workoutRequest = workout.parseWorkoutRequest(latestRequest);
    if (workoutRequest) {
      let answer;
      if (workoutRequest.action === 'log') {
        const list = workout.logWorkout(
          learningDir, workoutRequest.exercise, workoutRequest.reps);
        answer = `Logged ${workoutRequest.reps} ${workoutRequest.exercise}. ` +
          `This week: ${workout.weekSummary(list)}.`;
      } else {
        const summary = workout.weekSummary(workout.loadWorkouts(learningDir));
        answer = summary
          ? `Workouts this week: ${summary}.`
          : 'No workouts logged this week. Try "did 20 push-ups".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Journal (web v112). Private: never persisted to chats.
    const journalRequest = journal.parseJournalRequest(latestRequest);
    if (journalRequest) {
      job.noPersist = true;
      const answer = journalRequest.action === 'add'
        ? (journal.addEntry(learningDir, journalRequest.text),
          'Journal entry saved on this computer.')
        : journal.formatRecent(journal.loadJournal(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weight log (web v115).
    const weightRequest = weight.parseWeightRequest(latestRequest);
    if (weightRequest) {
      let answer;
      if (weightRequest.action === 'log') {
        const days = weight.logWeight(learningDir, weightRequest.kg);
        const t = weight.trend(days);
        answer = `Weight logged: ${weightRequest.kg} kg.` +
          (t ? ` Change since first entry: ${t.change > 0 ? '+' : ''}${t.change} kg.` : '');
      } else {
        const t = weight.trend(weight.loadWeight(learningDir));
        answer = t
          ? `Latest ${t.last} kg; change since first entry ${t.change > 0 ? '+' : ''}${t.change} kg over ${t.entries} entries.`
          : 'No weight logged yet. Try "weight 72.5 kg".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Savings goal (web v116).
    const savingsRequest = savings.parseSavingsRequest(latestRequest);
    if (savingsRequest) {
      let answer;
      if (savingsRequest.action === 'goal') {
        const existing = savings.loadSavings(learningDir);
        const next = {
          name: savingsRequest.name, goal: savingsRequest.goal,
          saved: existing ? existing.saved : 0
        };
        savings.saveSavings(learningDir, next);
        answer = `Savings goal set. ${savings.formatSavings(next)}`;
      } else if (savingsRequest.action === 'budget') {
        savings.saveBudget(learningDir, savingsRequest.monthly);
        const prefix = new Date().toISOString().slice(0, 7);
        const spent = expenses.loadExpenses(learningDir)
          .filter((e) => e.date.startsWith(prefix) && e.amount > 0)
          .reduce((sum, e) => sum + e.amount, 0);
        answer = `Monthly budget set: $${savingsRequest.monthly.toFixed(2)}. ` +
          `Spent so far this month: $${spent.toFixed(2)}` +
          (spent > savingsRequest.monthly ? ' — over budget.' : '.');
      } else if (savingsRequest.action === 'add') {
        const existing = savings.loadSavings(learningDir);
        if (!existing) {
          answer = savings.formatSavings(null);
        } else {
          existing.saved = Math.round((existing.saved + savingsRequest.amount) * 100) / 100;
          savings.saveSavings(learningDir, existing);
          answer = savings.formatSavings(existing);
        }
      } else {
        answer = savings.formatSavings(savings.loadSavings(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Steps log (web v118).
    const stepsRequest = steps.parseStepsRequest(latestRequest);
    if (stepsRequest) {
      const answer = stepsRequest.action === 'status'
        ? `You have logged ${(steps.loadSteps(learningDir)[steps.todayKey()] || 0).toLocaleString('en-AU')} steps today.`
        : `Logged. That is ${steps.addSteps(learningDir, stepsRequest.steps).toLocaleString('en-AU')} steps today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reading progress (web v119).
    const readingRequest = reading.parseReadingRequest(latestRequest);
    if (readingRequest) {
      let answer;
      if (readingRequest.action === 'add') {
        const today = reading.addPages(learningDir, readingRequest.pages);
        const week = reading.weekTotal(reading.loadReading(learningDir));
        answer = `Logged ${readingRequest.pages} pages. Today: ${today}; this week: ${week}.`;
      } else {
        const week = reading.weekTotal(reading.loadReading(learningDir));
        answer = week
          ? `You have read ${week} pages this week.`
          : 'No pages logged this week. Try "read 30 pages".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Plant care (web v121).
    const plantRequest = plants.parsePlantRequest(latestRequest);
    if (plantRequest) {
      const answer = plantRequest.action === 'status'
        ? plants.formatPlants(plants.loadPlants(learningDir))
        : (plants.waterPlant(learningDir, plantRequest.name, plantRequest.everyDays),
          `Watered: ${plantRequest.name}. I will flag it in your briefing when due.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Subscriptions (web v122).
    const subsRequest = subs.parseSubsRequest(latestRequest);
    if (subsRequest) {
      let answer;
      if (subsRequest.action === 'add') {
        answer = subs.formatSubs(subs.addSub(
          learningDir, subsRequest.name, subsRequest.monthly));
      } else if (subsRequest.action === 'remove') {
        const list = subs.loadSubs(learningDir);
        const kept = list.filter(
          (x) => x.name.toLowerCase() !== subsRequest.name.toLowerCase());
        subs.saveSubs(learningDir, kept);
        answer = kept.length < list.length
          ? `Removed subscription: ${subsRequest.name}.\n${subs.formatSubs(kept)}`
          : `No subscription named "${subsRequest.name}".`;
      } else {
        answer = subs.formatSubs(subs.loadSubs(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fuel log (web v125).
    const fuelRequest = fuel.parseFuelRequest(latestRequest);
    if (fuelRequest) {
      let answer;
      if (fuelRequest.action === 'add') {
        const entries = fuel.addFuel(
          learningDir, fuelRequest.cost, fuelRequest.litres);
        const month = fuel.monthSummary(entries);
        answer = `Fuel logged: $${fuelRequest.cost.toFixed(2)} for ${fuelRequest.litres} litres ` +
          `($${(fuelRequest.cost / fuelRequest.litres).toFixed(2)}/L). ` +
          `This month: $${month.cost.toFixed(2)} across ${month.fills} fill${month.fills === 1 ? '' : 's'}.`;
      } else {
        const month = fuel.monthSummary(fuel.loadFuel(learningDir));
        answer = month
          ? `Fuel this month: $${month.cost.toFixed(2)} for ${month.litres} litres across ${month.fills} fills.`
          : 'No fuel logged this month. Try "fuel $60 for 40 litres".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Warranty tracker (web v127).
    const warrantyRequest = warranty.parseWarrantyRequest(latestRequest);
    if (warrantyRequest) {
      const answer = warrantyRequest.action === 'add'
        ? warranty.formatWarranties(warranty.addWarranty(
            learningDir, warrantyRequest.item, warrantyRequest.expires))
        : warranty.formatWarranties(warranty.loadWarranties(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Pet care (web v130).
    const petRequest = pets.parsePetRequest(latestRequest);
    if (petRequest) {
      const answer = petRequest.action === 'status'
        ? pets.formatPets(pets.loadPets(learningDir))
        : (pets.logPet(learningDir, petRequest.pet, petRequest.verb),
          `Logged: ${petRequest.verb} ${petRequest.pet}.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Maintenance (web v131).
    const maintenanceRequest = maintenance.parseMaintenanceRequest(latestRequest);
    if (maintenanceRequest) {
      const answer = maintenanceRequest.action === 'status'
        ? maintenance.formatMaintenance(maintenance.loadMaintenance(learningDir))
        : (maintenance.doneTask(learningDir, maintenanceRequest.name,
            maintenanceRequest.everyDays),
          `Done: ${maintenanceRequest.name}. I will flag it when due again.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Medication log (web v132).
    const medRequest = meds.parseMedRequest(latestRequest);
    if (medRequest) {
      const answer = medRequest.action === 'status'
        ? meds.formatMeds(meds.loadMeds(learningDir))
        : (meds.logMed(learningDir, medRequest.name),
          `Logged: took ${medRequest.name}.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Debts (web v164).
    const debtRequest = debts.parseDebtRequest(latestRequest);
    if (debtRequest) {
      let answer;
      if (debtRequest.action === 'add') {
        answer = debts.formatDebts(debts.addDebt(
          learningDir, debtRequest.who, debtRequest.amount));
      } else if (debtRequest.action === 'settle') {
        const list = debts.loadDebts(learningDir);
        let settled = 0;
        for (const d of list) {
          if (!d.settled && d.who.toLowerCase() === debtRequest.who.toLowerCase()) {
            d.settled = true;
            settled += 1;
          }
        }
        debts.saveDebts(learningDir, list);
        answer = settled
          ? `Settled with ${debtRequest.who}.\n${debts.formatDebts(list)}`
          : `No open debt with ${debtRequest.who}.`;
      } else {
        answer = debts.formatDebts(debts.loadDebts(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Lent items (web v165).
    const lentRequest = lent.parseLentRequest(latestRequest);
    if (lentRequest) {
      let answer;
      if (lentRequest.action === 'add') {
        answer = lent.formatLent(lent.addLent(
          learningDir, lentRequest.item, lentRequest.who));
      } else if (lentRequest.action === 'return') {
        const items = lent.loadLent(learningDir);
        let returned = 0;
        for (const i of items) {
          if (!i.returned &&
              i.who.toLowerCase() === lentRequest.who.toLowerCase() &&
              i.item.toLowerCase().includes(lentRequest.item.toLowerCase())) {
            i.returned = true;
            returned += 1;
          }
        }
        lent.saveLent(learningDir, items);
        answer = returned
          ? `Returned.\n${lent.formatLent(items)}`
          : 'No matching lent item found.';
      } else {
        answer = lent.formatLent(lent.loadLent(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Vehicle log (web v167).
    const vehicleRequest = vehicle.parseVehicleRequest(latestRequest);
    if (vehicleRequest) {
      const answer = vehicleRequest.action === 'add'
        ? vehicle.formatVehicle(vehicle.addReading(learningDir, vehicleRequest.km))
        : vehicle.formatVehicle(vehicle.loadVehicle(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Home inventory (web v168).
    const inventoryRequest = inventory.parseInventoryRequest(latestRequest);
    if (inventoryRequest) {
      const answer = inventoryRequest.action === 'add'
        ? inventory.formatInventory(inventory.addItem(
            learningDir, inventoryRequest.name, inventoryRequest.value))
        : inventory.formatInventory(inventory.loadInventory(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Bills (web v174).
    const billRequest = bills.parseBillRequest(latestRequest);
    if (billRequest) {
      let answer;
      if (billRequest.action === 'add') {
        answer = bills.formatBills(bills.addBill(
          learningDir, billRequest.name, billRequest.amount, billRequest.due));
      } else if (billRequest.action === 'pay') {
        const list = bills.loadBills(learningDir);
        let paid = 0;
        for (const b of list) {
          if (!b.paid && b.name.toLowerCase().includes(billRequest.name.toLowerCase())) {
            b.paid = true;
            paid += 1;
          }
        }
        bills.saveBills(learningDir, list);
        answer = paid
          ? `Paid.\n${bills.formatBills(list)}`
          : `No unpaid bill matching "${billRequest.name}".`;
      } else {
        answer = bills.formatBills(bills.loadBills(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Appointments (web v177).
    const appointmentRequest = appointments.parseAppointmentRequest(latestRequest);
    if (appointmentRequest) {
      const answer = appointmentRequest.action === 'add'
        ? appointments.formatAppointments(appointments.addAppointment(
            learningDir, appointmentRequest.name, appointmentRequest.date,
            appointmentRequest.time))
        : appointments.formatAppointments(
            appointments.loadAppointments(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Focus minutes log (web v190).
    const focusLogRequest = focusLog.parseFocusLogRequest(latestRequest);
    if (focusLogRequest) {
      let answer;
      if (focusLogRequest.action === 'add') {
        const today = focusLog.addMinutes(learningDir, focusLogRequest.minutes);
        const week = focusLog.weekTotal(focusLog.loadFocus(learningDir));
        answer = `Focus logged. Today: ${today} minutes; this week: ${week} minutes.`;
      } else {
        const week = focusLog.weekTotal(focusLog.loadFocus(learningDir));
        answer = week
          ? `Focus time this week: ${week} minutes.`
          : 'No focus time logged this week. Try "focused 25 minutes".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Screen time log (web v191).
    const screenRequest = screen.parseScreenRequest(latestRequest);
    if (screenRequest) {
      let answer;
      if (screenRequest.action === 'add') {
        const today = screen.addMinutes(learningDir, screenRequest.minutes);
        const week = screen.weekTotal(screen.loadScreen(learningDir));
        answer = `Screen time logged. Today: ${today} minutes; this week: ${week} minutes.`;
      } else {
        const week = screen.weekTotal(screen.loadScreen(learningDir));
        answer = week
          ? `Screen time this week: ${week} minutes.`
          : 'No screen time logged this week. Try "screen time 120 minutes".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Coffee log (web v193).
    const coffeeRequest = coffee.parseCoffeeRequest(latestRequest);
    if (coffeeRequest) {
      const answer = coffeeRequest.action === 'status'
        ? `You have had ${coffee.loadCoffee(learningDir)[coffee.todayKey()] || 0} cups of coffee today.`
        : `Logged. That is ${coffee.addCup(learningDir, coffeeRequest.cups)} cups of coffee today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Alcohol log (web v194).
    const drinkRequest = drinks.parseDrinkRequest(latestRequest);
    if (drinkRequest) {
      const answer = drinkRequest.action === 'status'
        ? `You have logged ${drinks.loadDrinks(learningDir)[drinks.todayKey()] || 0} drinks today.`
        : `Logged. That is ${drinks.addDrink(learningDir, drinkRequest.drinks)} drinks today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fruit and veg log (web v196).
    const serveRequest = serves.parseServeRequest(latestRequest);
    if (serveRequest) {
      const answer = serveRequest.action === 'status'
        ? `You have logged ${serves.loadServes(learningDir)[serves.todayKey()] || 0} serves of fruit/veg today.`
        : `Logged. That is ${serves.addServe(learningDir, serveRequest.serves)} serves today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Energy log (web v198).
    const energyRequest = energy.parseEnergyRequest(latestRequest);
    if (energyRequest) {
      let answer;
      if (energyRequest.action === 'log') {
        const days = energy.logEnergy(learningDir, energyRequest.score);
        const avg = energy.weekAverage(days);
        answer = `Energy logged: ${energyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = energy.weekAverage(energy.loadEnergy(learningDir));
        answer = avg
          ? `Your 7-day energy average is ${avg.toFixed(1)}/10.`
          : 'No energy logged yet. Try "energy 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Stress log (web v200).
    const stressRequest = stress.parseStressRequest(latestRequest);
    if (stressRequest) {
      let answer;
      if (stressRequest.action === 'log') {
        const days = stress.logStress(learningDir, stressRequest.score);
        const avg = stress.weekAverage(days);
        answer = `Stress logged: ${stressRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = stress.weekAverage(stress.loadStress(learningDir));
        answer = avg
          ? `Your 7-day stress average is ${avg.toFixed(1)}/10.`
          : 'No stress logged yet. Try "stress 5/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Pain log (web v202). Personal record only, not medical advice.
    const painRequest = pain.parsePainRequest(latestRequest);
    if (painRequest) {
      let answer;
      if (painRequest.action === 'log') {
        const days = pain.logPain(learningDir, painRequest.score);
        const avg = pain.weekAverage(days);
        answer = `Pain logged: ${painRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '') +
          ' (Personal record only — not medical advice.)';
      } else {
        const avg = pain.weekAverage(pain.loadPain(learningDir));
        answer = avg
          ? `Your 7-day pain average is ${avg.toFixed(1)}/10.`
          : 'No pain logged yet. Try "pain 3/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Productivity log (web v204).
    const productivityRequest =
      productivity.parseProductivityRequest(latestRequest);
    if (productivityRequest) {
      let answer;
      if (productivityRequest.action === 'log') {
        const days = productivity.logProductivity(
          learningDir, productivityRequest.score);
        const avg = productivity.weekAverage(days);
        answer = `Productivity logged: ${productivityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = productivity.weekAverage(
          productivity.loadProductivity(learningDir));
        answer = avg
          ? `Your 7-day productivity average is ${avg.toFixed(1)}/10.`
          : 'No productivity logged yet. Try "productivity 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Confidence log (web v205).
    const confidenceRequest = confidence.parseConfidenceRequest(latestRequest);
    if (confidenceRequest) {
      let answer;
      if (confidenceRequest.action === 'log') {
        const days = confidence.logConfidence(
          learningDir, confidenceRequest.score);
        const avg = confidence.weekAverage(days);
        answer = `Confidence logged: ${confidenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = confidence.weekAverage(
          confidence.loadConfidence(learningDir));
        answer = avg
          ? `Your 7-day confidence average is ${avg.toFixed(1)}/10.`
          : 'No confidence logged yet. Try "confidence 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Motivation log (web v207).
    const motivationRequest = motivation.parseMotivationRequest(latestRequest);
    if (motivationRequest) {
      let answer;
      if (motivationRequest.action === 'log') {
        const days = motivation.logMotivation(
          learningDir, motivationRequest.score);
        const avg = motivation.weekAverage(days);
        answer = `Motivation logged: ${motivationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = motivation.weekAverage(
          motivation.loadMotivation(learningDir));
        answer = avg
          ? `Your 7-day motivation average is ${avg.toFixed(1)}/10.`
          : 'No motivation logged yet. Try "motivation 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Calm log (web v208).
    const calmRequest = calm.parseCalmRequest(latestRequest);
    if (calmRequest) {
      let answer;
      if (calmRequest.action === 'log') {
        const days = calm.logCalm(learningDir, calmRequest.score);
        const avg = calm.weekAverage(days);
        answer = `Calm logged: ${calmRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = calm.weekAverage(calm.loadCalm(learningDir));
        answer = avg
          ? `Your 7-day calm average is ${avg.toFixed(1)}/10.`
          : 'No calm logged yet. Try "calm 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Happiness log (web v210).
    const happinessRequest = happiness.parseHappinessRequest(latestRequest);
    if (happinessRequest) {
      let answer;
      if (happinessRequest.action === 'log') {
        const days = happiness.logHappiness(
          learningDir, happinessRequest.score);
        const avg = happiness.weekAverage(days);
        answer = `Happiness logged: ${happinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = happiness.weekAverage(
          happiness.loadHappiness(learningDir));
        answer = avg
          ? `Your 7-day happiness average is ${avg.toFixed(1)}/10.`
          : 'No happiness logged yet. Try "happiness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Daily briefing (web v61): deterministic assembly of local
    // reminders, to-dos, notes, last automation result, update
    // state. No model call, no network.
    if (briefing.detectBriefingRequest(latestRequest) ||
        briefing.detectBriefingRequest(fuzzy.normalizeCommand(latestRequest) || '')) {
      const items = todo.loadItems(learningDir);
      const disk = selfUpdate.diskWebVersion();
      const answer = briefing.formatBriefing({
        reminders: reminders.openReminders(learningDir),
        todos: items.filter((i) => i.kind === 'todo' && !i.done),
        notes: items.filter((i) => i.kind === 'note'),
        lastAutomationResult: automation.loadSchedule(learningDir).lastResult || null,
        nextAutomationRun: automation.nextRunAt(automation.loadSchedule(learningDir)),
        proposalsWaiting: learning.loadProposals(learningDir).length,
        countdowns: countdowns.loadCountdowns(learningDir).map((c) => ({
          name: c.name, date: countdowns.effectiveDate(c) })),
        waterGlasses: water.loadWater(learningDir)[water.todayKey()] ?? null,
        sleepAverage: sleep.weekAverage(sleep.loadSleep(learningDir)),
        stepsToday: steps.loadSteps(learningDir)[steps.todayKey()] ?? null,
        pagesWeek: reading.weekTotal(reading.loadReading(learningDir)) || null,
        plantsDue: plants.duePlants(plants.loadPlants(learningDir))
          .filter((p) => p.due).map((p) => p.name),
        budget: savings.loadBudget(learningDir),
        appointmentsSoon: appointments.loadAppointments(learningDir)
          .map((a) => ({
            name: a.name, time: a.time,
            days: Math.round((Date.parse(`${a.date}T00:00:00Z`) - Date.now()) / 86400000)
          }))
          .filter((a) => a.days >= 0 && a.days <= 7)
          .map((a) => `${a.name} ${a.days === 0 ? 'today' : a.days === 1 ? 'tomorrow' : `in ${a.days} days`}${a.time ? ` ${a.time}` : ''}`),
        billsDue: bills.loadBills(learningDir)
          .filter((b) => !b.paid)
          .map((b) => ({
            name: b.name, amount: b.amount,
            days: Math.round((Date.parse(`${b.due}T00:00:00Z`) - Date.now()) / 86400000)
          }))
          .filter((b) => b.days <= 14)
          .map((b) => `${b.name} $${b.amount.toFixed(2)} ${b.days < 0 ? 'overdue' : `in ${b.days} days`}`),
        gratitude: (() => {
          const entries = todo.loadItems(learningDir)
            .filter((i) => i.kind === 'gratitude');
          return entries.length ? entries[entries.length - 1].text : null;
        })(),
        expiringSoon: warranty.loadWarranties(learningDir)
          .map((w) => ({
            item: w.item,
            days: Math.round((Date.parse(`${w.expires}T00:00:00Z`) -
              Date.now()) / 86400000)
          }))
          .filter((w) => w.days >= 0 && w.days <= 90)
          .map((w) => `${w.item} in ${w.days} days`),
        monthSpend: (() => {
          const prefix = new Date().toISOString().slice(0, 7);
          const month = expenses.loadExpenses(learningDir)
            .filter((e) => e.date.startsWith(prefix));
          return month.length
            ? month.reduce((sum, e) => sum + e.amount, 0) : null;
        })(),
        updateMessage: disk > webVersion
          ? `Update downloaded (v${disk}) — restart needed to finish. Say "update yourself".`
          : `Running v${webVersion}. Say "check for updates" anytime.`
      });
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Focus timer (web v73): Pomodoro cycles on the reminder engine.
    const focusRequest = reminders.parseFocusRequest(latestRequest);
    if (focusRequest) {
      let answer;
      if (focusRequest.action === 'stop') {
        const pending = reminders.openReminders(learningDir)
          .filter((r) => /^(Focus|Break):/.test(r.text));
        for (const r of pending) reminders.deleteReminder(learningDir, r.id);
        answer = pending.length ? 'Focus timer stopped.' : 'No focus timer was running.';
      } else {
        const minutes = Math.min(180, Math.max(1, focusRequest.minutes));
        const label = focusRequest.action === 'focus'
          ? 'Focus: block done — say "break" for a 5-minute break, or "focus" for another block.'
          : 'Break: over — say "focus" for the next block.';
        const added = reminders.addReminder(
          learningDir, label, new Date(Date.now() + minutes * 60000));
        answer = focusRequest.action === 'focus'
          ? `Focus block started: ${minutes} minutes (until ${reminders.formatDue(added)}). Keep this page open; I will announce it here. Say "stop focus" anytime.`
          : `Break started: ${minutes} minutes. I will announce when it is over.`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reminders + timers (web v57): deterministic, offline, no
    // model call — an everyday task the smallest rung never fumbles.
    const reminderRequest = reminders.parseReminderRequest(latestRequest) ||
      reminders.parseReminderRequest(fuzzy.normalizeCommand(latestRequest) || '');
    if (reminderRequest) {
      let answer;
      if (reminderRequest.action === 'list') {
        answer = reminders.formatReminderList(reminders.openReminders(learningDir));
      } else if (reminderRequest.action === 'cancel') {
        const removed = reminders.deleteReminder(learningDir, reminderRequest.index);
        answer = removed ? `Cancelled reminder: ${removed.text}.` : 'That reminder number was not found. Say "list reminders" to see them.';
      } else {
        const added = reminders.addReminder(learningDir, reminderRequest.text, reminderRequest.dueAt, reminderRequest.repeat);
        answer = `Reminder set: ${added.text} — ${reminders.formatDue(added)}${added.repeat ? `, repeating ${added.repeat}` : ''}. ` +
          'Keep this page open and I will announce it here when due; overdue reminders are shown when you return.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // To-do + notes (web v58): deterministic, offline, local.
    let todoRequest = todo.parseTodoRequest(latestRequest) ||
      todo.parseTodoRequest(fuzzy.normalizeCommand(latestRequest) || '');
    // "Bought a house" is conversation unless it is on the list.
    if (todoRequest && todoRequest.action === 'bought' &&
        !todo.loadItems(learningDir).some((i) => i.kind === 'shopping' && !i.done &&
          i.text.toLowerCase().includes(todoRequest.text.toLowerCase()))) {
      todoRequest = null;
    }
    if (todoRequest) {
      let answer;
      if (todoRequest.action === 'list') {
        answer = todo.formatList(todo.loadItems(learningDir));
      } else if (todoRequest.action === 'shopping-list') {
        answer = todo.formatShopping(todo.loadItems(learningDir));
      } else if (todoRequest.action === 'bought') {
        const bought = todo.markBought(learningDir, todoRequest.text);
        answer = bought ? `Ticked off: ${bought.text}.` : `I could not find "${todoRequest.text}" on your shopping list.`;
      } else if (todoRequest.action === 'clear-bought') {
        const cleared = todo.clearBought(learningDir);
        answer = cleared ? `Cleared ${cleared} bought item${cleared === 1 ? '' : 's'}.` : 'Nothing bought to clear.';
      } else if (todoRequest.action === 'add') {
        const added = todo.addItem(learningDir, todoRequest.kind, todoRequest.text, todoRequest.qty, todoRequest.due);
        answer = added.kind === 'note' ? `Note saved: ${added.text}.`
          : added.kind === 'shopping' ? `Added to shopping list: ${added.qty ? `${added.qty} ` : ''}${added.text}.`
          : `Added to your list: ${added.text}${added.due ? ` (due ${added.due})` : ''}.`;
      } else if (todoRequest.action === 'done') {
        const done = todo.setDone(learningDir, todoRequest.index);
        answer = done ? `Done: ${done.text}.` : 'That number was not found. Say "list my todos" to see them.';
      } else if (todoRequest.action === 'delete') {
        const removed = todo.deleteItem(learningDir, todoRequest.index);
        answer = removed ? `Removed: ${removed.text}.` : 'That number was not found. Say "list my todos" to see them.';
      } else {
        const cleared = todo.clearDone(learningDir);
        answer = cleared ? `Cleared ${cleared} completed item${cleared === 1 ? '' : 's'}.` : 'No completed items to clear.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Instant answers (web v51): exact arithmetic, percentages,
    // unit conversions and date/time — deterministic, no model
    // call, so even the smallest rung on a modest PC is exact
    // and immediate for these. Whole-message match only.
    const instantResult = instant.instantAnswer(latestRequest);
    if (instantResult) {
      updateJob(job, 'complete', { answer: instantResult.answer });
      await finishLearning(job, 'completed', instantResult.answer);
      return;
    }
    await loadTools();
    // Triage first, locally, with no model call and no network: route,
    // complexity, whether project files / research are needed, and what
    // to do if the internet drops mid-task. Gemini is never triage.
    job.triage = learning.triageTask({
      request: latestRequest,
      capabilities: job.capabilities,
      geminiAvailable: !job.offline && job.capabilities.includes('cloud'),
      offline: job.offline,
      projectRoot: job.projectRoot || null,
      project: job.project || null
    });
    // Retrieve: only the top 3-5 relevant lessons, inside a token budget.
    // The routing decision is logged on the job so the user can see why
    // a task stayed local or was offered to Gemini.
    job.route = decideTaskRoute(job.messages, job.capabilities, {
      geminiAvailable: !job.offline && job.capabilities.includes('cloud'),
      offline: job.offline
    });
    const retrievedLessons = learning.retrieveLessons({
      request: latestRequest,
      scope: job.projectScope || 'global',
      project: job.project || null
    }, { learningDir });
    job.lessonsApplied = retrievedLessons.map((l) => l.id);
    // Offline project retrieval: relevant passages from the project's
    // local index (inside the project folder, no cloud). Runs even when
    // offline — that is the point. Retrieval failure never blocks the task.
    job.retrieval = [];
    job.retrievalSources = [];
    if (job.projectRoot && job.triage.needsFiles) {
      try {
        job.retrieval = retrieval.retrieve(job.projectRoot, latestRequest, { maxChunks: 4, budgetTokens: 800 });
        job.retrievalSources = job.retrieval.map((c) => c.source);
      } catch { job.retrieval = []; job.retrievalSources = []; }
    }
    job.plan = learning.createPlan(latestRequest, job.route.taskType, job.route.route);
    job.budget = multipart.planBudget(latestRequest, { maxRounds: maxToolRounds, maxCalls: maxToolCalls });
    // Order matters for prompt-prefix caching: most stable first.
    // The plan changes only with task type/route, lessons change only
    // when learning does, and retrieved project passages change with
    // every question — so retrieval goes last, where a change breaks
    // the cached prefix as late as possible.
    const planWorthIt = multipart.detectMultipart(latestRequest).isMultipart ||
      (job.triage && job.triage.complexity > 0) ||
      (job.toolCapabilities && job.toolCapabilities.length > 0);
    const typeCorrections = agentThinking.correctionsFor(learningDir, job.agent.type);
    job.lessonText = [
      typeCorrections.length
        ? `User corrections for ${job.agent.type} tasks (apply these): ${typeCorrections.join('; ')}`
        : '',
      multipart.planText(latestRequest),
      planWorthIt ? learning.formatPlanForPrompt(job.plan) : '',
      learning.formatLessonsForPrompt(retrievedLessons),
      retrieval.formatRetrievedForPrompt(job.retrieval)
    ].filter(Boolean).join('\n');

    // Self-update chat command ("update yourself" / "check for
    // updates"): deterministic, no model call, no terminal paste.
    // Apply pulls first and completes the job with a plain answer,
    // then spawns the detached restart helper — the page notices
    // the new version, reloads, and says "Updated to vN".
    const updateCommand = latestRequest.length <= 80
      ? selfUpdate.detectUpdateCommand(latestRequest)
      : null;
    if (updateCommand) {
      let answer;
      let updated = false;
      if (updateCommand.action === 'check') {
        const check = await selfUpdate.checkForUpdate({
          learningDir, runningVersion: webVersion
        });
        answer = check.behind > 0 || check.state === 'restart-needed'
          ? `${check.message} Say "update yourself" and I will finish it and restart myself — no terminal needed.`
          : check.message;
      } else {
        const result = await selfUpdate.applyUpdate({
          learningDir,
          port,
          runningVersion: webVersion,
          restart: false,
          isBusy: () => Boolean(activeJobId && activeJobId !== job.id)
        });
        answer = result.message;
        updated = result.updated === true;
      }
      const readLine = agentThinking.interpretationLine(job.agent);
      if (readLine) answer = `${answer}\n\n${readLine}`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      if (updated) {
        const timer = setTimeout(() => {
          try {
            selfUpdate.spawnRestart({
              learningDir,
              port,
              expectedVersion: selfUpdate.diskWebVersion(),
              logFile: path.join(learningDir, 'update.log')
            });
          } catch { /* update is downloaded; a manual restart still works */ }
        }, 1500);
        if (typeof timer.unref === 'function') timer.unref();
      }
      return;
    }

    // Automation requests (account checks, LinkedIn digest, bank
    // balance read-only) run as a deterministic harness chain with
    // login pause / vault fill, verified extraction, return to
    // normal, and a one-sentence reply. Money movement is refused
    // outright before anything opens.
    const refused = automation.detectRefusedRequest(latestRequest);
    if (refused) {
      updateJob(job, 'complete', { answer: refused });
      await finishLearning(job, 'incomplete', refused);
      return;
    }
    job.automationRequest = latestRequest.length <= 200
      ? automation.detectAutomationRequest(latestRequest)
      : null;
    if (job.automationRequest) {
      if (!job.capabilities.includes('browser') ||
          !availableToolNames.has('browser__browser_navigate') ||
          !availableToolNames.has('browser__browser_snapshot')) {
        const answer = 'Tick Browser in the integrations row, then ask again — automation opens the site in Chrome, pauses for your login if needed, and replies with one short sentence.';
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'incomplete', answer);
        return;
      }
      const result = await runAutomationChain(job, job.automationRequest);
      job.automationState = result.state;
      const readLine = agentThinking.interpretationLine(job.agent);
      const reply = readLine ? `${result.reply}\n\n${readLine}` : result.reply;
      updateJob(job, 'complete', { answer: reply, loginPrompt: null });
      await finishLearning(job, result.ok ? 'completed' : 'incomplete', reply);
      return;
    }


    // Adult requests route to an adult site, never YouTube — but
    // only on explicit request and only with the companion adult
    // opt-in confirmed. Checked before media detection so "play
    // porn" is never a YouTube search.
    const adultRequest = latestRequest.length <= 160
      ? adultSites.detectAdultRequest(latestRequest) : null;
    if (adultRequest) {
      if (!persona.loadPersona(learningDir).adultConfirmed) {
        const answer = adultSites.adultGateReply();
        updateJob(job, 'complete', { answer });
        return;
      }
      if (!job.capabilities.includes('browser') ||
          !availableToolNames.has('browser__browser_navigate')) {
        const answer = 'Tick Browser in the integrations row, then ask again.';
        updateJob(job, 'complete', { answer });
        return;
      }
      const opened = await openAdultSite(job, adultRequest);
      let answer = opened.declined
        ? 'You declined the browser action, so nothing was opened.'
        : adultSites.adultOpenedReply(adultRequest, opened.verified);
      if (!opened.declined && job.browserFallbackNote) {
        answer = `${answer}\n\n${job.browserFallbackNote}`;
      }
      updateJob(job, 'complete', { answer });
      return;
    }

    // Population multi-part chain: fetch each place once (reuse),
    // deterministic calculator, comparison + table. Falls through
    // to the model with adaptive budget if extraction fails.
    const popTask = multipart.parsePopulationTask(latestRequest);
    if (popTask && job.capabilities.includes('browser') &&
        availableToolNames.has('browser__browser_navigate') &&
        availableToolNames.has('browser__browser_snapshot')) {
      const populations = {};
      for (const place of popTask.places) {
        const nav = await harnessBrowserCall(job, 'browser_navigate', { url: multipart.wikiUrl(place) });
        if (nav.isError) continue;
        await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
        const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
        if (!snap.isError) {
          const n = multipart.extractPopulation(snap.text);
          if (n) populations[place] = n;
        }
      }
      if (Object.keys(populations).length) {
        const readLine = agentThinking.interpretationLine(job.agent);
        const answer = multipart.formatPopulationAnswer(popTask, populations) +
          (readLine ? `\n\n${readLine}` : '');
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'completed', answer);
        return;
      }
    }

    // Media-play requests run as a deterministic harness chain, not
    // model improvisation: on the smallest rung the model navigated
    // to YouTube, never played the song, and claimed it had. The
    // chain searches, opens the matching video, starts playback,
    // and only claims success from verified page state.
    job.mediaRequest = latestRequest.length <= 160
      ? browserVerify.detectMediaPlayRequest(latestRequest)
      : null;
    // Remember corrections: "not that one, the song" stores a
    // local preference for the last media title and replays it
    // with the corrected intent, so the ambiguity resolves right
    // this time and every next time.
    if (!job.mediaRequest && latestRequest.length <= 160) {
      const correction = browserVerify.parseMediaCorrection(latestRequest);
      const lastMedia = loadMediaPreferences().lastMedia;
      if (correction && lastMedia && lastMedia.query) {
        saveMediaPreference(lastMedia.query, correction.kind);
        job.mediaRequest = {
          site: 'youtube', query: lastMedia.query,
          intent: browserVerify.classifyMediaIntent(
            lastMedia.query, { kind: correction.kind })
        };
        job.mediaCorrectionNote =
          `Got it — remembered: "${lastMedia.query}" means the ` +
          `${correction.kind}. Playing that now.`;
      }
    }
    if (job.mediaRequest && job.capabilities.includes('browser') &&
        availableToolNames.has('browser__browser_navigate') &&
        availableToolNames.has('browser__browser_snapshot') &&
        availableToolNames.has('browser__browser_click')) {
      const chain = await playMediaDeterministic(job, job.mediaRequest);
      let answer;
      if (chain.declined) {
        answer = `You declined the browser action, so "${job.mediaRequest.query}" was not played.`;
      } else if (chain.error) {
        logMediaStep(job, `chain error (${chain.stage || 'unknown'}): ${String(chain.error).slice(0, 300)}`);
        answer = browserVerify.plainMediaFailure(job.mediaRequest.query, chain.stage);
      } else {
        job.browserVerification = chain.verification;
        answer = browserVerify.describeMediaOutcome(job.mediaRequest, chain.verification, chain.stage);
      }
      // Pick detail on EVERY media reply path — playing, paused,
      // unconfirmed, not-found, error, declined (live v33: the
      // unconfirmed reply carried none, hiding why).
      if (job.mediaCorrectionNote) {
        answer = `${job.mediaCorrectionNote}\n\n${answer}`;
      }
      if (job.mediaPickDetail) answer = `${answer}\n\n${job.mediaPickDetail}`;
      if (job.browserFallbackNote) answer = `${answer}\n\n${job.browserFallbackNote}`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, chain.verification && chain.verification.verified ? 'completed' : 'incomplete', answer);
      return;
    }

    while (true) {
      updateJob(job, 'processing', {
        stage: 'thinking',
        stageStartedAt: Date.now(),
        toolName: null,
        partialText: ''
      });
      const assistant = await requestCompletion(job.messages, tools, job.lessonText || '',
        (partial) => { job.partialText = partial; },
        job.abortController ? job.abortController.signal : null,
        job.toolCapabilities || []);
      const toolCalls = Array.isArray(assistant.tool_calls) ? assistant.tool_calls : [];

      if (!toolCalls.length) {
        if (typeof assistant.content !== 'string' || !assistant.content.trim()) {
          throw new Error('The local model returned no text. Try rephrasing the request.');
        }
        // The model narrated progress ("I have taken a snapshot... Now,
        // I will look for...") instead of doing the next step: that is
        // not a finished answer. Nudge it to continue, naming the next
        // tool and the data already in hand, bounded so a model that
        // keeps narrating still finishes instead of looping forever.
        // Structural check: if the most recent tool result was an
        // error, a short reply that announces a next action is
        // progress, not a result — even when it leads with the error
        // report (round 5: the browser tool rejected the selector and
        // the model announced "I will use a different approach...").
        const afterToolError = learning.lastToolResultWasError(job.messages);
        if (learning.shouldNudgeProgressReply({ content: assistant.content, toolRounds, progressNudges, afterToolError })) {
          progressNudges++;
          job.messages.push({ role: 'assistant', content: assistant.content });
          job.messages.push({
            role: 'user',
            content: learning.buildContinueNudge({ toolsUsed: job.toolsUsed, availableTools: [...availableToolNames] })
          });
          continue;
        }
        if (learning.isProgressOnlyReply(assistant.content, { afterToolError })) {
          // The nudge gate is closed — the cap was reached, or this
          // follow-up job has had no tool rounds yet — so a
          // progress-only reply is not a finished answer. Finish
          // honestly incomplete instead of delivering the narration
          // as 'completed': a stall must not be learned from as a
          // success.
          await finishIncomplete(job, assistant.content, { progressNudges, toolRounds });
          return;
        }
        const gated = await gateBrowserClaim(job, assistant.content, availableToolNames);
        if (gated.verification) job.browserVerification = gated.verification;
        updateJob(job, 'complete', { answer: gated.answer });
        await finishLearning(job, 'completed', gated.answer);
        return;
      }

      toolRounds++;
      const budget = job.budget || { maxRounds: maxToolRounds, maxCalls: maxToolCalls };
      if (toolRounds > budget.maxRounds) {
        // Budget spent: finish from evidence gathered, never give up.
        job.messages.push({ role: 'user', content: 'Tool budget reached. Give the final answer now from evidence already gathered, completing every part you can and stating plainly any part not confirmed. Include the requested table/format.' });
        const final = await requestCompletion(job.messages, [], job.lessonText || '', null, null, job.toolCapabilities || []);
        const answer = (final.content || '').trim() || 'I gathered evidence but could not finish every part — ask me to continue and I will pick up from here.';
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'incomplete', answer);
        return;
      }

      const assistantMessage = {
        role: 'assistant',
        content: assistant.content || null,
        tool_calls: toolCalls
      };
      job.messages.push(assistantMessage);

      for (const call of toolCalls) {
        toolCallCount++;
        if (toolCallCount > (job.budget ? job.budget.maxCalls : maxToolCalls)) {
          job.messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify({ error: 'Tool budget reached — answer from evidence already gathered.' }) });
          continue;
        }
        const callId = call.id;
        const publicName = call.function?.name;
        if (typeof callId !== 'string' || !callId ||
            typeof publicName !== 'string') {
          throw new Error('The model returned an invalid tool call.');
        }

        let args;
        try {
          args = normalizeToolArguments(call);
        } catch (error) {
          job.messages.push({
            role: 'tool',
            tool_call_id: callId,
            content: JSON.stringify({ error: error.message })
          });
          continue;
        }

        if (!availableToolNames.has(publicName)) {
          job.messages.push({
            role: 'tool',
            tool_call_id: callId,
            content: JSON.stringify({ error: 'That tool is not enabled for this request.' })
          });
          continue;
        }

        if (mcpRegistry.requiresApproval(publicName, args)) {
          const provider = publicName.split('__', 1)[0];
          const approved = await ensureApproved(job, publicName,
            provider === 'search'
              ? 'This sends the query to DuckDuckGo.'
              : provider === 'outlook'
                ? publicName === 'outlook__create_outlook_draft'
                  ? 'This saves an email draft. Review the exact recipients, subject, and body; it will not be sent.'
                  : 'This reads private Inbox data. The email connector cannot send or delete email.'
                : provider === 'files'
                  ? 'This will create or replace a file inside an approved sync folder. Review the exact path and content before allowing it.'
                    : provider === 'office'
                      ? 'This will create or edit a Word or Excel document inside an approved sync folder. Review the exact path and content before allowing it.'
                      : provider === 'cloud'
                        ? 'This sends the exact text to Google Gemini (gemini-3.6-flash) after the Windows dialog. Private traces are never sent; cancel in either window to stay local.'
                    : 'This controls the browser. Review the destination or action before allowing it.',
            args);
          if (!approved) {
            job.messages.push({
              role: 'tool',
              tool_call_id: callId,
              content: JSON.stringify({ error: 'The user did not approve this action. Do not retry it.' })
            });
            continue;
          }
        }

        updateJob(job, 'processing', {
          stage: 'running_tool',
          stageStartedAt: Date.now(),
          toolName: publicName
        });
        let result;
        const cacheKey = publicName + ':' + JSON.stringify(args);
        job.toolCache = job.toolCache || new Map();
        if (job.toolCache.has(cacheKey)) {
          result = job.toolCache.get(cacheKey);
        } else {
          try {
            job.toolsUsed = [...new Set([...(job.toolsUsed || []), publicName])];
            result = await mcpRegistry.callTool(publicName, args);
          } catch (error) {
            result = { text: error.message, isError: true };
          }
          if (!result.isError) job.toolCache.set(cacheKey, result);
        }
        recordBrowserState(job, publicName, result);
        job.messages.push({
          role: 'tool',
          tool_call_id: callId,
          content: JSON.stringify(result)
        });
      }
    }
  } catch (error) {
    if (job.cancelled || error.cancelled) {
      // Stopped by the user: a clean end, not an error, and the
      // partial text (if any) stays visible.
      updateJob(job, 'cancelled', {
        answer: job.partialText
          ? `${job.partialText}\n\n(Stopped by you.)`
          : 'Stopped by you.'
      });
      try { await finishLearning(job, 'incomplete', job.answer); } catch { /* best-effort */ }
      return;
    }
    updateJob(job, 'error', { error: error.message || 'The local assistant task failed.' });
    // A failure is itself a learning signal: capture it so the next
    // similar task can be narrower, or escalated to Gemini, instead of
    // repeating the same steps. Reflection is best-effort here.
    try { await finishLearning(job, /timed out|too long/i.test(error.message || '') ? 'timeout' : 'error', '', error.message); } catch { /* learning must never mask the task error */ }
  } finally {
    if (activeJobId === job.id) {
      activeJobId = null;
      mcpRegistry.scheduleClose();
    }
  }
}

async function runDirectOutlookLaunch(job) {
  try {
    const toolName = 'outlook__open_outlook_app';
    updateJob(job, 'processing', {
      stage: 'running_tool',
      stageStartedAt: Date.now(),
      toolName
    });
    const tools = await mcpRegistry.getTools(['outlook']);
    if (!tools.some((tool) => tool.function.name === toolName)) {
      throw new Error('The Outlook app launcher is not available.');
    }
    const result = await mcpRegistry.callTool(toolName, {});
    if (result.isError) throw new Error(result.text);
    const launch = JSON.parse(result.text);
    if (launch.opened !== true) throw new Error('Windows did not confirm that Outlook opened.');
    const answer = launch.activated
      ? `${launch.alreadyRunning ? 'Brought' : 'Opened'} ${launch.edition || 'Outlook'} to the foreground.`
      : `${launch.edition || 'Outlook'} is open, but Windows did not confirm that its window came to the foreground.`;
    updateJob(job, 'complete', { answer });
  } catch (error) {
    updateJob(job, 'error', { error: error.message || 'Could not open Outlook.' });
  } finally {
    if (activeJobId === job.id) {
      activeJobId = null;
      mcpRegistry.scheduleClose();
    }
  }
}

function completeDirectResponse(job, answer) {
  updateJob(job, 'complete', { answer });
  if (activeJobId === job.id) {
    activeJobId = null;
    mcpRegistry.scheduleClose();
  }
}

function cleanJobs() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, job] of jobs) {
    if (job.updatedAt < cutoff && job.state !== 'processing' && job.state !== 'approval_required') {
      jobs.delete(id);
    }
  }
}

async function handleChat(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (activeJobId) {
    sendJson(response, 409, { error: 'Another local model request is still running. Wait for it to finish.' });
    return;
  }

  const body = await readJson(request);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw Object.assign(new Error('Request body must be a JSON object.'), { status: 400 });
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 40) {
    sendJson(response, 400, { error: 'Send between 1 and 40 chat messages.' });
    return;
  }
  const messages = body.messages.map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role) ||
        typeof message.content !== 'string' || message.content.length > 100000) {
      throw Object.assign(new Error('Each message must have a supported role and text content.'), { status: 400 });
    }
    return { role: message.role, content: message.content };
  });
  const requestedCapabilities = body.capabilities === undefined ? ['browser'] : body.capabilities;
  if (!Array.isArray(requestedCapabilities) ||
      requestedCapabilities.some((provider) => !allowedCapabilities.has(provider))) {
    throw Object.assign(new Error('One or more selected integrations are not available.'), { status: 400 });
  }
  // Offline mode: the user (or DSAI_OFFLINE) says no internet. Search and
  // Gemini need the internet, so they are dropped — the task still runs
  // locally with files, lessons, and the project index. This is a mode,
  // not an error.
  const offlineRequested = body.offline === true ||
    process.env.DSAI_OFFLINE === '1' || process.env.DSAI_OFFLINE === 'true';
  const capabilities = offlineRequested
    ? [...new Set(requestedCapabilities)].filter((c) => c !== 'cloud' && c !== 'search')
    : [...new Set(requestedCapabilities)];
  // Optional project folder for offline retrieval. It must be inside an
  // approved root; anything else is rejected before any file is read.
  let projectRoot = null;
  let project = null;
  if (body.projectRoot !== undefined && body.projectRoot !== null && body.projectRoot !== '') {
    try {
      projectRoot = retrieval.validateProjectRoot(body.projectRoot, loadAllowedRoots());
      project = path.basename(projectRoot);
    } catch (error) {
      sendJson(response, 400, { error: error.message });
      return;
    }
  }

  cleanJobs();
  const job = {
    id: crypto.randomUUID(),
    messages,
    capabilities,
    offline: offlineRequested,
    projectRoot,
    project,
    state: 'processing',
    stage: 'preparing_tools',
    stageStartedAt: Date.now(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    abortController: new AbortController(),
    cancelled: false
  };
  jobs.set(job.id, job);
  activeJobId = job.id;
  if (isExplicitOutlookAppLaunch(messages, job.capabilities)) {
    runDirectOutlookLaunch(job);
  } else {
    const limitation = getOutlookSendLimitation(messages, job.capabilities);
    if (limitation) {
      completeDirectResponse(job, limitation);
    } else {
      runAgent(job);
    }
  }
  sendJson(response, 202, { jobId: job.id });
}

// Stop button (web v40): cancel the running job. Aborts the model
// request and releases any pending approval as a decline, so the
// job ends cleanly instead of the user waiting minutes on CPU.
async function handleCancel(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) { sendJson(response, 404, { error: 'This task has expired. Start a new request.' }); return; }
  if (['complete', 'error', 'cancelled', 'incomplete'].includes(job.state)) {
    sendJson(response, 200, { state: job.state, alreadyFinished: true });
    return;
  }
  job.cancelled = true;
  if (job.abortController) job.abortController.abort();
  if (job.resolveApproval) {
    const resolve = job.resolveApproval;
    job.resolveApproval = null;
    if (job.approvalTimer) clearTimeout(job.approvalTimer);
    resolve({ approved: false, always: false });
  }
  sendJson(response, 200, { state: 'cancelling' });
}

async function handleApproval(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) {
    sendJson(response, 404, { error: 'This task has expired. Start a new request.' });
    return;
  }
  if (job.state !== 'approval_required' || typeof job.resolveApproval !== 'function') {
    sendJson(response, 409, { error: 'This task is not waiting for approval.' });
    return;
  }

  const body = await readJson(request);
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      typeof body.approved !== 'boolean' ||
      (body.always !== undefined && typeof body.always !== 'boolean')) {
    sendJson(response, 400, { error: 'Choose Allow once, Always allow, or Decline.' });
    return;
  }
  if (job.state !== 'approval_required' || typeof job.resolveApproval !== 'function') {
    sendJson(response, 409, { error: 'The approval request has expired.' });
    return;
  }
  clearTimeout(job.approvalTimer);
  const resolve = job.resolveApproval;
  job.resolveApproval = null;
  updateJob(job, 'processing', { approval: null });
  // Always allow only counts alongside an approval; a decline never
  // remembers anything.
  resolve({ approved: body.approved, always: body.approved && body.always === true });
  sendJson(response, 202, { accepted: true });
}

function getPublicJob(job) {
  return {
    state: job.state,
    ...(job.state === 'processing' ? {
      stage: job.stage,
      stageElapsedMs: Date.now() - (job.stageStartedAt || job.createdAt),
      toolName: job.toolName || undefined,
      // Tokens streamed so far this round, so the chat can show the
      // answer being written instead of a bare spinner.
      ...(job.partialText ? { partialText: job.partialText } : {})
    } : {}),
    ...(job.state === 'approval_required' ? { approval: job.approval } : {}),
    ...(job.state === 'login_required' ? { loginPrompt: job.loginPrompt } : {}),
    ...(job.state === 'complete' || job.state === 'cancelled' ? { answer: job.answer } : {}),
    ...(job.browserVerification ? { browserVerification: job.browserVerification } : {}),
    ...(job.mediaScreenshot ? { mediaScreenshot: job.mediaScreenshot } : {}),
    ...(job.browserMode ? { browserMode: job.browserMode } : {}),
    ...(job.state === 'incomplete' ? {
      answer: job.answer,
      incomplete: true,
      unfinishedSteps: job.unfinishedSteps || [],
      progressNudges: job.progressNudges ?? 0,
      toolRounds: job.toolRounds ?? 0
    } : {}),
    ...(job.state === 'error' ? { error: job.error } : {}),
    ...(job.route ? { route: job.route.route, routeReason: job.route.reason } : {}),
    ...(job.triage ? {
      triage: { route: job.triage.route, complexity: job.triage.complexity, needsFiles: job.triage.needsFiles, offline: job.triage.offline, fallback: job.triage.fallback }
    } : {}),
    ...(job.offline ? { offline: true } : {}),
    ...(job.retrievalSources && job.retrievalSources.length ? { retrievalSources: [...new Set(job.retrievalSources)] } : {}),
    ...(job.traceId ? { traceId: job.traceId } : {}),
    ...(typeof job.learnedFromThisTask === 'boolean' ? {
      learnedFromThisTask: job.learnedFromThisTask,
      reflectionStatus: job.reflectionStatus || null,
      proposalCount: job.proposalCount || 0
    } : {})
  };
}

function learningSummary() {
  const state = learning.readState(learningDir);
  return {
    paused: state.learningPaused === true,
    lessons: learning.loadLessons(learningDir),
    proposals: learning.loadProposals(learningDir),
    recentTraces: learning.loadTraces(learningDir, 10).map((t) => ({
      id: t.id, createdAt: t.createdAt, surface: t.surface, taskType: t.taskType,
      request: String(t.request || '').slice(0, 200), outcome: t.outcome,
      feedback: t.feedback, privacyBlocked: t.privacyBlocked
    })),
    state
  };
}


/* Companion persona (BACKLOG item 31): user-shaped relationship
   style, off by default, stored only in the local learning dir.
   Saving normalizes (romantic/adult clamp to tasteful without the
   adult confirmation); reset deletes persona.json. */
async function handlePersona(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/persona') {
    sendJson(response, 200, { persona: persona.loadPersona(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona') {
    const body = await readJson(request);
    sendJson(response, 200, { persona: persona.savePersona(learningDir, body || {}) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona/reset') {
    // Easy reset means everything: persona and relationship memory.
    persona.clearMemory(learningDir);
    sendJson(response, 200, { persona: persona.resetPersona(learningDir), memory: [] });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/persona/memory') {
    sendJson(response, 200, { memory: persona.loadMemory(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona/memory') {
    const body = await readJson(request);
    const result = persona.addMemoryNote(learningDir, body && body.text);
    if (!result.added) {
      sendJson(response, 400, { error: 'Give a short note to remember.' });
      return;
    }
    sendJson(response, 200, { memory: result.notes });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona/memory/delete') {
    const body = await readJson(request);
    const result = persona.removeMemoryNote(learningDir, body && body.id);
    sendJson(response, 200, { memory: result.notes, removed: result.removed.length });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* Remembered approval permissions ("Always allow"): stored only in
   permissions.json in the local learning dir, revocable here. */
async function handlePermissions(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/permissions') {
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/permissions/revoke') {
    const body = await readJson(request);
    if (!body || !permissions.isKnownCategory(body.category)) {
      sendJson(response, 400, { error: 'Provide a known permission category to revoke.' });
      return;
    }
    permissions.revokeCategory(learningDir, body.category);
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/permissions/revoke-site') {
    const body = await readJson(request);
    if (!body || !permissions.isValidOrigin(body.origin)) {
      sendJson(response, 400, { error: 'Provide a site origin to revoke.' });
      return;
    }
    permissions.revokeSiteCredential(learningDir, body.origin);
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/permissions/reset') {
    permissions.resetPermissions(learningDir);
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}


/* Inbuilt safe vault: encrypted credentials in the learning dir.
   Passphrases and passwords arrive only from the local chat UI,
   are never logged, and list responses are masked. Reveal needs
   the master passphrase re-entered. */
async function handleVault(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  try {
    if (request.method === 'GET' && request.url === '/api/vault') {
      sendJson(response, 200, {
        vault: vault.status(),
        entries: vault.unlocked ? vault.list() : []
      });
      return;
    }
    const body = request.method === 'POST' ? await readJson(request) : null;
    if (request.method === 'POST' && request.url === '/api/vault/create') {
      sendJson(response, 200, { vault: vault.create(body && body.passphrase) });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/unlock') {
      const status = vault.unlock(body && body.passphrase);
      sendJson(response, 200, { vault: status, entries: vault.list() });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/lock') {
      sendJson(response, 200, { vault: vault.lock(), entries: [] });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/entries') {
      const entry = vault.add(body || {});
      sendJson(response, 200, { entry, entries: vault.list() });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/entries/delete') {
      vault.remove(body && body.id);
      sendJson(response, 200, { entries: vault.list() });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/reveal') {
      sendJson(response, 200, vault.reveal(body && body.id, body && body.passphrase));
      return;
    }
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* Automation schedule: off by default, non-financial recipes
   only. A due run still needs account-read Always allow and a
   logged-in session; otherwise it is skipped and recorded. */
async function handleAutomationSchedule(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/automation/schedule') {
    const schedule = automation.loadSchedule(learningDir);
    sendJson(response, 200, { schedule: { ...schedule, nextRunAt: automation.nextRunAt(schedule) } });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/automation/schedule') {
    const body = await readJson(request);
    const current = automation.loadSchedule(learningDir);
    const schedule = automation.saveSchedule(learningDir, { ...current, ...(body || {}) });
    sendJson(response, 200, { schedule: { ...schedule, nextRunAt: automation.nextRunAt(schedule) } });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* Self-update: DSAI checks GitHub, shows a plain banner, and on
   "Update now" (or the auto-update toggle, when idle) pulls and
   restarts herself — the user never pastes terminal commands.
   Localhost-only like every other endpoint; never mid-job. */
let updateApplying = false;
async function handleUpdate(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/update/check') {
    const check = await selfUpdate.checkForUpdate({
      learningDir, runningVersion: webVersion
    });
    sendJson(response, 200, { check, settings: selfUpdate.loadSettings(learningDir) });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/update/settings') {
    sendJson(response, 200, { settings: selfUpdate.loadSettings(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/update/settings') {
    const body = await readJson(request);
    sendJson(response, 200, { settings: selfUpdate.saveSettings(learningDir, body || {}) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/update/apply') {
    if (activeJobId || updateApplying) {
      sendJson(response, 409, {
        error: 'A task is still running, so DSAI did not update. Try again when it finishes.'
      });
      return;
    }
    updateApplying = true;
    try {
      const result = await selfUpdate.applyUpdate({
        learningDir,
        port,
        runningVersion: webVersion,
        isBusy: () => Boolean(activeJobId)
      });
      sendJson(response, 200, { result });
    } finally {
      updateApplying = false;
    }
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

async function handleLoginDone(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) {
    sendJson(response, 404, { error: 'This task has expired. Start a new request.' });
    return;
  }
  job.loginDone = true;
  sendJson(response, 202, { accepted: true });
}

/* "Train together" browser settings: visible Chrome by default,
   server auto-launches the DSAI profile window when needed. */
async function handleBrowserSettings(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/browser-settings') {
    const settings = browserSettings.loadSettings(learningDir);
    const probe = settings.useMyChrome
      ? await browserSettings.probeCdp(settings) : { reachable: false };
    sendJson(response, 200, {
      settings, chromeReachable: probe.reachable,
      probeReason: probe.reason || null,
      probeDetail: settings.useMyChrome
        ? browserSettings.describeProbe(probe, settings) : null,
      instructions: settings.useMyChrome && !probe.reachable
        ? browserSettings.attachInstructions(settings, probe) : null,
      paste: browserSettings.chromeRelaunchPaste(settings)
    });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/browser-settings') {
    const body = await readJson(request);
    const settings = browserSettings.saveSettings(learningDir, body || {});
    if (!settings.useMyChrome) mcpRegistry.setBrowserCdpEndpoint(null);
    // One-button flow: "Open my Chrome window" turns the toggle on
    // and launches the window server-side — never PowerShell.
    const probe = !settings.useMyChrome
      ? { reachable: false }
      : body && body.launch
        ? (await browserSettings.ensureChromeReachable(settings)).probe
        : await browserSettings.probeCdp(settings);
    sendJson(response, 200, {
      settings, chromeReachable: probe.reachable,
      probeReason: probe.reason || null,
      probeDetail: settings.useMyChrome
        ? browserSettings.describeProbe(probe, settings) : null,
      instructions: settings.useMyChrome && !probe.reachable
        ? browserSettings.attachInstructions(settings, probe) : null,
      paste: browserSettings.chromeRelaunchPaste(settings)
    });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

function handleScreenshot(request, response, file) {
  if (!isAllowedOrigin(request) || !/^media-[\w-]+\.png$/.test(file)) {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }
  const full = path.join(learningDir, 'screenshots', file);
  fs.readFile(full, (error, data) => {
    if (error) { sendJson(response, 404, { error: 'Not found.' }); return; }
    response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    response.end(data);
  });
}

async function handleLearning(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/learning/export') {
    const lessons = learning.loadLessons(learningDir);
    const proposals = learning.loadProposals(learningDir);
    const lines = ['# DSAI lessons', '', `Active: ${lessons.length} · Proposed: ${proposals.length}`, ''];
    lines.push('## Active lessons', '');
    for (const lesson of lessons) {
      lines.push(`- [${lesson.type || 'lesson'}] ${lesson.text}` +
        (typeof lesson.confidence === 'number' ? ` (confidence ${lesson.confidence})` : ''));
    }
    lines.push('', '## Proposed lessons (waiting for review)', '');
    for (const proposal of proposals) {
      lines.push(`- [${proposal.type || 'lesson'}] ${proposal.text}`);
    }
    response.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="dsai-lessons.md"'
    });
    response.end(lines.join('\n'));
    return;
  }
  if (request.method === 'GET' && request.url === '/api/learning') {
    sendJson(response, 200, learningSummary());
    return;
  }
  if (request.method === 'POST' && request.url === '/api/learning/pause') {
    const body = await readJson(request);
    const state = learning.setLearningPaused(learningDir, body && body.paused === true);
    sendJson(response, 200, { paused: state.learningPaused === true });
    return;
  }
  const reviewMatch = request.method === 'POST' &&
    request.url.match(/^\/api\/learning\/lessons\/([A-Za-z0-9-]+)\/review$/);
  if (reviewMatch) {
    const body = await readJson(request);
    if (!body || !['approved', 'rejected'].includes(body.decision)) {
      sendJson(response, 400, { error: 'Decision must be approved or rejected.' });
      return;
    }
    const result = learning.reviewProposal(learningDir, reviewMatch[1], body.decision, body.editedText);
    if (!result) { sendJson(response, 404, { error: 'That lesson proposal was not found.' }); return; }
    sendJson(response, 200, { lesson: result });
    return;
  }
  const deleteMatch = request.method === 'DELETE' &&
    request.url.match(/^\/api\/learning\/lessons\/([A-Za-z0-9-]+)$/);
  if (deleteMatch) {
    learning.deleteLesson(learningDir, deleteMatch[1]);
    sendJson(response, 200, { deleted: true });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* ------------------------------------------------------------------ */
/* Scheduled self-review — manual run, schedule control, and proposal  */
/* review. Scheduled (timer) runs are local only. A Gemini second pass */
/* happens only on a manual run when the user ticks Gemini AND the     */
/* cloud capability is enabled — it goes through the same approval     */
/* dialog as every other cloud call, and never for private traces.     */
/* Nothing in a review is applied until the user approves it here.     */
/* ------------------------------------------------------------------ */

function reviewSummary(review) {
  if (!review) return null;
  return {
    id: review.id,
    createdAt: review.createdAt,
    source: review.source,
    status: review.status,
    traceCount: review.scope ? review.scope.traceCount : 0,
    stats: review.stats || null,
    pendingProposals: review.proposals.filter((p) => p.status === 'pending').length,
    totalProposals: review.proposals.length,
    appliedNotes: review.appliedNotes || []
  };
}

async function runWebReview({ withGemini = false, source = 'manual' } = {}) {
  const result = learning.runSelfReview(learningDir, { source });
  if (!result.review) return result;
  const review = result.review;
  if (!withGemini) return { review };
  // Gemini second pass: aggregated summary only, no trace content.
  const prompt = learning.buildReviewPrompt(review);
  if (!prompt) return { review, geminiStatus: 'blocked-private' };
  try {
    await mcpRegistry.getTools(['cloud']);
    const response = await mcpRegistry.callTool('cloud__reflect_on_task', { prompt, traceId: review.id });
    if (response.isError) return { review, geminiStatus: 'offline-local-fallback' };
    const extra = learning.parseReviewReply(response.text);
    if (extra.length) learning.addReviewProposals(learningDir, review.id, extra);
    return { review: learning.getReview(learningDir, review.id) || review, geminiStatus: extra.length ? 'proposed' : 'no-extra-proposals' };
  } catch {
    return { review, geminiStatus: 'offline-local-fallback' };
  }
}

async function handleReview(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/review') {
    const reviews = learning.loadReviews(learningDir);
    const latest = reviews[reviews.length - 1] || null;
    sendJson(response, 200, {
      schedule: learning.getReviewSchedule(learningDir),
      due: learning.reviewDue(learningDir),
      latest: reviewSummary(latest),
      reviews: reviews.map(reviewSummary).reverse()
    });
    return;
  }
  const oneMatch = request.method === 'GET' &&
    request.url.match(/^\/api\/review\/([A-Za-z0-9-]+)$/);
  if (oneMatch) {
    const review = learning.getReview(learningDir, oneMatch[1]);
    if (!review) { sendJson(response, 404, { error: 'That review was not found.' }); return; }
    sendJson(response, 200, { review });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/review/run') {
    const body = await readJson(request).catch(() => ({}));
    // withGemini is set only by the UI checkbox; the cloud tool itself
    // still shows its Windows approval dialog before anything is sent.
    const withGemini = body && body.withGemini === true;
    const result = await runWebReview({ withGemini, source: withGemini ? 'manual-gemini' : 'manual' });
    if (!result.review) {
      sendJson(response, 200, { review: null, reason: result.reason, traceCount: result.traceCount, minTraces: result.minTraces });
      return;
    }
    sendJson(response, 200, { review: result.review, geminiStatus: result.geminiStatus || 'local-only' });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/review/schedule') {
    const body = await readJson(request);
    if (!body || typeof body !== 'object') {
      sendJson(response, 400, { error: 'Provide enabled and intervalHours.' });
      return;
    }
    try {
      const schedule = learning.setReviewSchedule(learningDir, body);
      sendJson(response, 200, { schedule });
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }
  const proposalMatch = request.method === 'POST' &&
    request.url.match(/^\/api\/review\/([A-Za-z0-9-]+)\/proposals\/([A-Za-z0-9-]+)\/review$/);
  if (proposalMatch) {
    const body = await readJson(request);
    if (!body || !['approved', 'rejected'].includes(body.decision)) {
      sendJson(response, 400, { error: 'Decision must be approved or rejected.' });
      return;
    }
    const result = learning.applyReviewProposal(learningDir, proposalMatch[1], proposalMatch[2], body.decision);
    if (!result) { sendJson(response, 404, { error: 'That review proposal was not found, or was already decided.' }); return; }
    sendJson(response, 200, { review: result.review, proposal: result.proposal });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Verification / self-critique, on demand (button in the UI, not automatic,
// so a task never triggers a surprise second Gemini approval dialog).
// Private answers get the local checklist instead of a cloud call.
async function handleVerify(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) { sendJson(response, 404, { error: 'This task has expired. Start a new request.' }); return; }
  const latestUser = [...job.messages].reverse().find((m) => m.role === 'user');
  const trace = {
    request: latestUser ? latestUser.content : '',
    answer: job.answer || '',
    taskType: job.route ? job.route.taskType : undefined,
    capabilities: job.capabilities
  };
  const prompt = learning.buildVerificationPrompt(trace);
  if (!prompt) {
    sendJson(response, 200, {
      verifiedBy: 'local-checklist',
      passed: null,
      issues: [],
      fix: 'Private task: check the result against the plan yourself — do the numbers/code match what a tool confirmed, and is anything claimed that no tool confirmed?'
    });
    return;
  }
  if (!job.capabilities.includes('cloud')) {
    sendJson(response, 200, {
      verifiedBy: 'local-checklist',
      passed: null,
      issues: [],
      fix: 'Enable Gemini in the tools list to get a Gemini verification, or check the result against the plan yourself.'
    });
    return;
  }
  try {
    await mcpRegistry.getTools(['cloud']);
    const result = await mcpRegistry.callTool('cloud__ask_gemini_cloud', { prompt });
    if (result.isError) { sendJson(response, 200, { verifiedBy: 'gemini', passed: null, issues: [], fix: result.text }); return; }
    const parsed = learning.parseVerificationReply(result.text);
    sendJson(response, 200, { verifiedBy: 'gemini', ...(parsed || { passed: null, issues: [], fix: result.text.slice(0, 500) }) });
  } catch (error) {
    sendJson(response, 200, { verifiedBy: 'gemini', passed: null, issues: [], fix: error.message });
  }
}

async function handleFeedback(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) { sendJson(response, 404, { error: 'This task has expired. Start a new request.' }); return; }
  const body = await readJson(request);
  if (!body || typeof body !== 'object' || !learning.FEEDBACK_VALUES.has(body.feedback)) {
    sendJson(response, 400, { error: 'Feedback must be accepted, corrected, reasked, up, down, or regenerated.' });
    return;
  }
  job.feedback = body.feedback;
  job.correction = typeof body.correction === 'string' ? body.correction.slice(0, 4000) : null;
  // A correction must create/update a lesson, not just be forgotten.
  // Re-capture the task with the correction attached; the local fallback
  // proposes a lesson from it, and Gemini reflection is offered only if
  // the cloud capability was enabled and the trace passes the privacy gate.
  const latestUser = [...job.messages].reverse().find((m) => m.role === 'user');
  const trace = learning.captureTrace({
    surface: 'web',
    request: latestUser ? latestUser.content : '',
    toolsUsed: job.toolsUsed || [],
    answer: job.answer || '',
    outcome: body.feedback === 'corrected' ? 'corrected' : 'completed',
    feedback: body.feedback,
    correction: job.correction,
    lessonsApplied: job.lessonsApplied || []
  }, { learningDir });
  job.traceId = trace.id;
  const reflection = await reflectOnTrace(trace, job);
  job.reflectionStatus = reflection.status;
  job.learnedFromThisTask = reflection.proposals.length > 0;
  job.proposalCount = reflection.proposals.length;
  sendJson(response, 200, {
    learnedFromThisTask: job.learnedFromThisTask,
    reflectionStatus: job.reflectionStatus,
    proposalCount: job.proposalCount
  });
}

// Saved conversation: restore on page load, clear on New chat.
// Local only — the file lives in the learning dir, never the repo.
async function handleConversation(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/conversation') {
    sendJson(response, 200, conversation.loadConversation(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversation/clear') {
    sendJson(response, 200, conversation.clearConversation(learningDir));
    return;
  }
  if (request.method === 'GET' && request.url === '/api/conversations/export') {
    response.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="dsai-chats.md"'
    });
    response.end(conversation.exportAllMarkdown(learningDir));
    return;
  }
  if (request.method === 'GET' && request.url.startsWith('/api/conversations')) {
    const query = new URL(request.url, 'http://127.0.0.1').searchParams.get('q') || '';
    sendJson(response, 200, conversation.listConversations(learningDir, query));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/import') {
    const body = await readJson(request, 4 * 1024 * 1024);
    const imported = conversation.importMarkdown(learningDir, body && body.markdown);
    sendJson(response, 200, { imported });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/new') {
    sendJson(response, 200, conversation.newConversation(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/select') {
    const body = await readJson(request);
    const selected = conversation.selectConversation(learningDir, body && body.id);
    if (!selected) { sendJson(response, 404, { error: 'That chat was not found.' }); return; }
    sendJson(response, 200, selected);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/rename') {
    const body = await readJson(request);
    const renamed = conversation.renameConversation(learningDir, body && body.id, body && body.title);
    if (!renamed) { sendJson(response, 404, { error: 'That chat was not found, or the name was empty.' }); return; }
    sendJson(response, 200, renamed);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/pin') {
    const body = await readJson(request);
    const pinned = conversation.setPinnedConversation(learningDir, body && body.id, body && body.pinned);
    if (!pinned) { sendJson(response, 404, { error: 'That chat was not found.' }); return; }
    sendJson(response, 200, pinned);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/duplicate') {
    const body = await readJson(request);
    const copy = conversation.duplicateConversation(learningDir, body && body.id);
    if (!copy) { sendJson(response, 404, { error: 'That chat was not found.' }); return; }
    sendJson(response, 200, copy);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/delete') {
    const body = await readJson(request);
    sendJson(response, 200, conversation.deleteConversation(learningDir, body && body.id));
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Reminders (web v57): page polls for due reminders, announces in
// chat, marks done. Local only.
async function handleReminders(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/reminders') {
    sendJson(response, 200, { reminders: reminders.openReminders(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/reminders/done') {
    const body = await readJson(request);
    sendJson(response, 200, { done: reminders.finishReminder(learningDir, body && body.id) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/reminders/delete') {
    const body = await readJson(request);
    const removed = reminders.deleteReminder(learningDir, body && body.id);
    sendJson(response, 200, { deleted: Boolean(removed) });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// To-do + notes (web v58): panel list, tick off, delete. Local only.
async function handleTodo(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/todo') {
    sendJson(response, 200, { items: todo.loadItems(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/todo/done') {
    const body = await readJson(request);
    const done = todo.setDone(learningDir, body && body.id, !(body && body.done === false));
    sendJson(response, 200, { done: Boolean(done) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/todo/delete') {
    const body = await readJson(request);
    sendJson(response, 200, { deleted: Boolean(todo.deleteItem(learningDir, body && body.id)) });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Storage care (web v60): sizes by category; cleanup deletes only
// logs/traces/helpers, never lessons, chats, or the vault.
async function handleStorage(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/storage') {
    sendJson(response, 200, storageCare.storageReport(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/storage/clear-logs') {
    sendJson(response, 200, storageCare.clearLogs(learningDir));
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Answer style (web v70).
async function handleAnswerStyle(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/answer-style') {
    sendJson(response, 200, answerStyle.loadSettings(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/answer-style') {
    const body = await readJson(request);
    sendJson(response, 200, answerStyle.saveSettings(learningDir, body || {}));
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Local backup/restore (web v47): lessons, persona, memory, chats,
// permissions, schedule — never the vault or raw traces.
async function handleBackup(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/backup') {
    sendJson(response, 200, backup.exportBackup(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/backup/restore') {
    try {
      const body = await readJson(request, 8 * 1024 * 1024);
      const restored = backup.restoreBackup(learningDir, body);
      sendJson(response, 200, { restored });
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Offline status + project retrieval status. No model call, no network:
// this endpoint answers even when the internet is down, which is when
// the user most needs to know what still works.
async function handleOffline(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  sendJson(response, 200, {
    version: webVersion,
    modelReady: await getModelStatus(),
    offlineForced: process.env.DSAI_OFFLINE === '1' || process.env.DSAI_OFFLINE === 'true',
    worksOffline: ['local chat', 'lessons and learning', 'project file retrieval', 'local triage and routing', 'file and Office tools', 'instant answers and calculator', 'reminders, lists, habits and daily briefing', 'password generator and text tools', 'scheduled self-review (local)'],
    needsInternet: ['web search', 'browser web pages', 'Gemini cloud help and Gemini reflection'],
    learningPaused: learning.readState(learningDir).learningPaused === true
  });
}

async function handleRetrieval(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  try {
    if (request.method === 'GET' && request.url.startsWith('/api/retrieval')) {
      const url = new URL(request.url, `http://${request.headers.host}`);
      const projectRoot = url.searchParams.get('projectRoot');
      if (!projectRoot) { sendJson(response, 400, { error: 'Provide a projectRoot query parameter.' }); return; }
      sendJson(response, 200, retrieval.getIndexStatus(projectRoot));
      return;
    }
    if (request.method === 'POST' && request.url === '/api/retrieval/reindex') {
      const body = await readJson(request);
      if (!body || typeof body.projectRoot !== 'string') {
        sendJson(response, 400, { error: 'Provide a projectRoot.' }); return;
      }
      sendJson(response, 200, retrieval.forceReindex(body.projectRoot));
      return;
    }
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

const server = http.createServer(async (request, response) => {
  if (!allowedHosts.has(request.headers.host)) {
    sendJson(response, 403, { error: 'This service is available only on this computer.' });
    return;
  }

  // Route on the pathname: the page cache-busts /api/status?t=...
  // (v33), and exact-matching request.url made every status poll
  // 404 — pill stuck on "Chat service unavailable" while chat
  // worked, and the update reload watcher never saw a version.
  const routePath = String(request.url || '').split('?')[0];
  try {
    if (request.method === 'GET' && routePath === '/') {
      const page = fs.readFileSync(pagePath);
      const useGzip = /\bgzip\b/.test(request.headers['accept-encoding'] || '');
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...(useGzip ? { 'Content-Encoding': 'gzip' } : {}),
        'Content-Security-Policy': "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
      });
      response.end(useGzip ? zlib.gzipSync(page) : page);
      return;
    }

    if (request.method === 'POST' && routePath === '/api/warmup') {
      if (!isAllowedOrigin(request)) {
        sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
        return;
      }
      const state = warmupState;
      if (state === 'not-started' || state === 'failed') {
        warmModel().catch(() => {});
      }
      sendJson(response, 202, { warmup: warmupState });
      return;
    }

    if (request.method === 'GET' && routePath === '/api/status') {
      const model = await getModelInfo();
      sendJson(response, 200, {
        modelReady: model.ready,
        contextBudget: modelSwitch.contextBudgetForModel(model.key),
        warmup: warmupState,
        version: webVersion,
        diskVersion: selfUpdate.diskWebVersion(),
        restartLog: selfUpdate.lastRestartLog(learningDir),
        restartFailure: selfUpdate.lastRestartFailure(learningDir),
        model,
        activeJob: Boolean(activeJobId)
      });
      return;
    }

    if (request.method === 'GET' && routePath === '/api/offline') {
      await handleOffline(request, response);
      return;
    }

    if (request.url.startsWith('/api/retrieval')) {
      await handleRetrieval(request, response);
      return;
    }

    if (request.method === 'POST' && routePath === '/api/chat') {
      await handleChat(request, response);
      return;
    }

    if (request.method === 'GET' && /^\/api\/jobs\/[0-9a-f-]+$/i.test(request.url)) {
      const jobId = request.url.slice('/api/jobs/'.length);
      const job = jobs.get(jobId);
      if (!job) {
        sendJson(response, 404, { error: 'This task has expired. Start a new request.' });
      } else {
        sendJson(response, 200, getPublicJob(job));
      }
      return;
    }

    const cancelMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/cancel$/i);
    if (cancelMatch) {
      await handleCancel(request, response, cancelMatch[1]);
      return;
    }

    const approvalMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/approval$/i);
    if (approvalMatch) {
      await handleApproval(request, response, approvalMatch[1]);
      return;
    }

    const feedbackMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/feedback$/i);
    if (feedbackMatch) {
      await handleFeedback(request, response, feedbackMatch[1]);
      return;
    }

    const verifyMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/verify$/i);
    if (verifyMatch) {
      await handleVerify(request, response, verifyMatch[1]);
      return;
    }

    if (request.url.startsWith('/api/backup')) {
      await handleBackup(request, response);
      return;
    }

    if (request.url.startsWith('/api/answer-style')) {
      await handleAnswerStyle(request, response);
      return;
    }
    if (request.url.startsWith('/api/storage')) {
      await handleStorage(request, response);
      return;
    }
    if (request.url.startsWith('/api/todo')) {
      await handleTodo(request, response);
      return;
    }
    if (request.url.startsWith('/api/reminders')) {
      await handleReminders(request, response);
      return;
    }
    if (request.url.startsWith('/api/conversation')) {
      await handleConversation(request, response);
      return;
    }

    if (request.url.startsWith('/api/persona')) {
      await handlePersona(request, response);
      return;
    }

    if (request.url.startsWith('/api/permissions')) {
      await handlePermissions(request, response);
      return;
    }

    if (request.url.startsWith('/api/vault')) {
      await handleVault(request, response);
      return;
    }

    if (request.url.startsWith('/api/automation')) {
      await handleAutomationSchedule(request, response);
      return;
    }

    if (request.url.startsWith('/api/update')) {
      await handleUpdate(request, response);
      return;
    }

    const loginDoneMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/login-done$/i);
    if (loginDoneMatch) {
      await handleLoginDone(request, response, loginDoneMatch[1]);
      return;
    }

    if (request.url.startsWith('/api/browser-settings')) {
      await handleBrowserSettings(request, response);
      return;
    }

    const screenshotMatch = request.method === 'GET' &&
      request.url.match(/^\/api\/screenshots\/([\w.-]+)$/);
    if (screenshotMatch) {
      handleScreenshot(request, response, screenshotMatch[1]);
      return;
    }

    if (request.url.startsWith('/api/learning')) {
      await handleLearning(request, response);
      return;
    }

    if (request.url.startsWith('/api/review')) {
      await handleReview(request, response);
      return;
    }

    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    if (!response.headersSent) {
      sendJson(response, error.status || 500, {
        error: error.status ? error.message : 'The local chat service encountered an error.'
      });
    } else {
      response.destroy();
    }
  }
});

server.requestTimeout = 10 * 60 * 1000;
server.listen(port, host, () => {
  process.stdout.write(`DSAI local chat v${webVersion} listening at http://${host}:${port}\n`);
});

// Scheduled self-review timer: every 15 minutes, check whether a review
// is due and, if so, run it locally only — never Gemini, never any
// external action, and nothing is applied without user approval in the
// Learning panel. Unref'd so the timer alone never keeps the process up.
const reviewTimer = setInterval(() => {
  try {
    const result = learning.runSelfReviewIfDue(learningDir, { source: 'scheduled-local' });
    if (result.review) process.stdout.write(`DSAI self-review ${result.review.id}: ${result.review.proposals.length} proposal(s) awaiting review.\n`);
  } catch (error) {
    process.stdout.write(`DSAI self-review failed (local only, no data sent): ${error.message}\n`);
  }
}, 15 * 60 * 1000);
reviewTimer.unref();

// Automation schedule timer (off by default): a due non-financial
// recipe runs only when account-read is Always allowed and no job
// is active; the one-sentence result is stored in the schedule
// file for the panel. Bank recipes are never scheduled.
const automationTimer = setInterval(async () => {
  try {
    const schedule = automation.loadSchedule(learningDir);
    if (!automation.scheduleDue(schedule) || activeJobId) return;
    if (!permissions.isAlwaysAllowed(learningDir, 'account-read')) {
      automation.recordRun(learningDir,
        'Skipped: account-read is not Always allowed, so scheduled automation did not run.');
      return;
    }
    const request = automation.detectAutomationRequest(
      schedule.recipeId === 'linkedin-digest' ? 'check my LinkedIn' : 'check my github notifications');
    if (!request || request.financial) return;
    cleanJobs();
    const job = {
      id: crypto.randomUUID(),
      messages: [{ role: 'user', content: `Scheduled automation: ${schedule.recipeId}` }],
      capabilities: ['browser'],
      offline: false,
      projectRoot: null,
      project: null,
      state: 'processing',
      stage: 'automation_scheduled',
      stageStartedAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      scheduled: true
    };
    jobs.set(job.id, job);
    activeJobId = job.id;
    try {
      await resolveBrowserMode(job);
      const result = await runAutomationChain(job, request);
      updateJob(job, 'complete', { answer: result.reply, loginPrompt: null });
      automation.recordRun(learningDir, result.reply.split('\n')[0]);
      process.stdout.write(`DSAI scheduled automation: ${result.reply.split('\n')[0]}\n`);
    } finally {
      if (activeJobId === job.id) {
        activeJobId = null;
        mcpRegistry.scheduleClose();
      }
    }
  } catch (error) {
    process.stdout.write(`DSAI scheduled automation failed (local only): ${error.message}\n`);
  }
}, 5 * 60 * 1000);
automationTimer.unref();

// Self-update auto-check (opt-in toggle, off by default): every
// 30 minutes, if auto-update is on and no job is running, check
// and apply when an update is waiting. The open page notices the
// new version, reloads, and says "Updated to vN". Never mid-job.
const updateTimer = setInterval(async () => {
  try {
    if (activeJobId || updateApplying) return;
    if (!selfUpdate.loadSettings(learningDir).autoUpdate) return;
    const check = await selfUpdate.checkForUpdate({
      learningDir, runningVersion: webVersion
    });
    // Restart-needed counts: a downloaded update whose restart
    // never took effect must be retried, not read as up to date.
    if ((check.behind <= 0 && check.state !== 'restart-needed') ||
        activeJobId || updateApplying) return;
    updateApplying = true;
    try {
      const result = await selfUpdate.applyUpdate({
        learningDir,
        port,
        runningVersion: webVersion,
        isBusy: () => Boolean(activeJobId)
      });
      process.stdout.write(`DSAI auto-update: ${result.message}\n`);
    } finally {
      updateApplying = false;
    }
  } catch (error) {
    process.stdout.write(`DSAI auto-update failed (local only): ${error.message}\n`);
  }
}, 30 * 60 * 1000);
updateTimer.unref();

function shutdown() {
  mcpRegistry.close();
  server.close(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
