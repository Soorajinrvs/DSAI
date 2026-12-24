'use strict';

// Runtime model auto-switching: pick the largest installed model that
// fits the memory available *right now*, and step up slowly when more
// memory frees up. Pure decision logic only — the PowerShell launchers
// (tools/start-dsai.ps1, tools/watch-dsai-model.ps1) mirror these
// thresholds and do the actual starting/stopping, and the web chat
// uses this module to describe the running model in /api/status.
//
// Gates are free system RAM, not total RAM: Windows and the user's
// apps get their share first. When the whole model fits in free VRAM
// the RAM gate relaxes, because system RAM then only holds the KV
// cache and runtime overhead.
//
// The ladder is Qwen3 0.6B -> 1.7B -> 4B -> 8B (Qwen3 has no 2B/3B).
// The two small rungs are a keep-it-alive fallback: noticeably
// weaker, tool use may be shaky, but something always starts — even
// at ~3 GiB free RAM, where the 1.7B fits and the 4B does not — and
// the watcher steps up as soon as RAM allows. The official Qwen
// GGUF repos publish only Q8_0 for the small sizes, hence the
// filenames below.

const MODEL_CATALOG = [
  {
    key: '8b',
    label: 'Qwen3-8B',
    file: 'Qwen3-8B-Q4_K_M.gguf',
    fileGiB: 4.7,
    minFreeRamGiB: 8,
    gpuMinFreeRamGiB: 4,
    setupCommand: 'powershell -ExecutionPolicy Bypass -File .\\tools\\setup-dsai.ps1 -Model 8b'
  },
  {
    key: '4b',
    label: 'Qwen3-4B',
    file: 'Qwen3-4B-Q4_K_M.gguf',
    fileGiB: 2.5,
    minFreeRamGiB: 4,
    gpuMinFreeRamGiB: 3,
    setupCommand: 'powershell -ExecutionPolicy Bypass -File .\\tools\\setup-dsai.ps1 -Model 4b'
  },
  {
    key: '1.7b',
    label: 'Qwen3-1.7B',
    file: 'Qwen3-1.7B-Q8_0.gguf',
    fileGiB: 1.7,
    minFreeRamGiB: 2,
    gpuMinFreeRamGiB: 1.5,
    fallback: true,
    setupCommand: 'powershell -ExecutionPolicy Bypass -File .\\tools\\setup-dsai.ps1 -Model 1.7b'
  },
  {
    key: '0.6b',
    label: 'Qwen3-0.6B',
    file: 'Qwen3-0.6B-Q8_0.gguf',
    fileGiB: 0.6,
    minFreeRamGiB: 1,
    gpuMinFreeRamGiB: 1,
    fallback: true,
    setupCommand: 'powershell -ExecutionPolicy Bypass -File .\\tools\\setup-dsai.ps1 -Model 0.6b'
  }
];

// Step-up hysteresis: free RAM must stay above the threshold for this
// many consecutive watcher checks (one check per minute), and after
// any switch the watcher waits out a cooldown before stepping again.
// "Increment slowly" — never thrash between models.
const STEP_UP_CHECKS = 3;
const STEP_UP_HEADROOM_GIB = 1;
const SWITCH_COOLDOWN_MS = 10 * 60 * 1000;
const WATCH_INTERVAL_SECONDS = 60;

function modelByKey(key) {
  return MODEL_CATALOG.find((model) => model.key === key) || null;
}

function modelByFile(fileName) {
  if (!fileName) return null;
  const base = String(fileName).split(/[\\/]/).pop();
  return MODEL_CATALOG.find((model) => model.file === base) || null;
}

// Identify a running model from llama-server's /v1/models metadata.
// The alias is fixed (cst-qwen3-8b) whichever model is loaded, so the
// parameter count is the honest signal when no state file exists.
function modelFromServerMeta(meta) {
  if (!meta || typeof meta !== 'object') return null;
  const params = Number(meta.n_params);
  if (Number.isFinite(params) && params > 0) {
    if (params >= 6e9) return modelByKey('8b');
    if (params >= 3e9) return modelByKey('4b');
    if (params >= 1.2e9) return modelByKey('1.7b');
    if (params >= 0.3e9) return modelByKey('0.6b');
    return null;
  }
  return modelByFile(meta.model_path || meta.path || '');
}

function requiredFreeRamGiB(model, { freeVramMiB = 0, gpuReserveMiB = 1024 } = {}) {
  const modelMiB = model.fileGiB * 1024;
  if (freeVramMiB >= modelMiB + gpuReserveMiB) return model.gpuMinFreeRamGiB;
  return model.minFreeRamGiB;
}

function fits(model, freeRamGiB, options = {}) {
  return freeRamGiB >= requiredFreeRamGiB(model, options);
}

// Launch-time selection. installedKeys: model keys present on disk.
// manualKey: an explicit user choice (-Model 8b/4b/1.7b/0.6b) — it
// always wins
// and is never silently switched; if it does not fit or is not
// installed, that is reported, not overridden.
function selectModelForLaunch({ freeRamGiB, freeVramMiB = 0, installedKeys = [], manualKey = null } = {}) {
  const installed = MODEL_CATALOG.filter((model) => installedKeys.includes(model.key));
  if (manualKey) {
    const manual = modelByKey(manualKey);
    if (!manual) return { action: 'error', reason: `Unknown model '${manualKey}'. Use Auto, 8b, 4b, 1.7b, or 0.6b.` };
    if (!installedKeys.includes(manualKey)) {
      return {
        action: 'not-installed',
        model: manual,
        reason: `You asked for the ${manual.label}, but it is not installed. Install it beside any existing model with: ${manual.setupCommand}`
      };
    }
    const required = requiredFreeRamGiB(manual, { freeVramMiB });
    if (freeRamGiB < required) {
      return {
        action: 'does-not-fit',
        model: manual,
        requiredGiB: required,
        reason: `You asked for the ${manual.label}, which needs ${required} GiB free RAM; ${freeRamGiB} GiB is free. Close some apps, or start with -Model Auto to use a smaller installed model.`
      };
    }
    return {
      action: 'start',
      model: manual,
      requiredGiB: required,
      reason: `Using the ${manual.label} because you asked for it (-Model ${manual.key}); ${freeRamGiB} GiB RAM free.`
    };
  }

  const fittingInstalled = installed.filter((model) => fits(model, freeRamGiB, { freeVramMiB }));
  if (fittingInstalled.length > 0) {
    const chosen = fittingInstalled[0]; // catalog is largest-first
    const bigger = MODEL_CATALOG.filter((model) => model.fileGiB > chosen.fileGiB);
    const skipped = bigger
      .map((model) => installedKeys.includes(model.key)
        ? `the ${model.label} needs ${requiredFreeRamGiB(model, { freeVramMiB })} GiB free`
        : `the ${model.label} is not installed`)
      .join('; ');
    const smallNote = chosen.fallback
      ? ' This is a small keep-it-alive model while RAM is tight — noticeably weaker, and tool use may be shaky.'
      : '';
    return {
      action: 'start',
      model: chosen,
      requiredGiB: requiredFreeRamGiB(chosen, { freeVramMiB }),
      reason: skipped
        ? `${freeRamGiB} GiB RAM free, so DSAI is starting the ${chosen.label} for now (${skipped}).${smallNote} It will step up automatically if more RAM frees up.`
        : `${freeRamGiB} GiB RAM free, so DSAI is starting the ${chosen.label}.${smallNote}`
    };
  }

  // Nothing installed fits. If a smaller catalog model would fit but
  // is not installed, say exactly how to get it — that one command is
  // the fix, and it installs beside the existing model.
  const fittingNotInstalled = MODEL_CATALOG.filter(
    (model) => !installedKeys.includes(model.key) && fits(model, freeRamGiB, { freeVramMiB })
  );
  if (fittingNotInstalled.length > 0) {
    const wanted = fittingNotInstalled[0];
    return {
      action: 'not-installed',
      model: wanted,
      requiredGiB: requiredFreeRamGiB(wanted, { freeVramMiB }),
      reason: `${freeRamGiB} GiB RAM free: the installed model needs more, but the ${wanted.label} would fit. It is not installed yet — install it beside the existing model with: ${wanted.setupCommand} Then run the shortcut again.`
    };
  }

  const smallest = MODEL_CATALOG[MODEL_CATALOG.length - 1];
  return {
    action: 'does-not-fit',
    model: null,
    requiredGiB: requiredFreeRamGiB(smallest, { freeVramMiB }),
    reason: `Only ${freeRamGiB} GiB RAM is free; even the smallest model (${smallest.label}) needs ${requiredFreeRamGiB(smallest, { freeVramMiB })} GiB free. The chat page stays open and DSAI will start the model by itself when enough RAM frees up — closing some apps speeds that up.`
  };
}

// The next size up from the running model, or null at the top.
function nextModelUp(currentKey) {
  const index = MODEL_CATALOG.findIndex((model) => model.key === currentKey);
  if (index <= 0) return null;
  return MODEL_CATALOG[index - 1];
}

// Free RAM needed (while the current model is still running) before a
// step-up is safe. Stopping the current model hands its footprint
// back, so the threshold credits that, then adds headroom so the
// bigger model does not start right at the edge.
function stepUpThresholdGiB(currentKey, { freeVramMiB = 0 } = {}) {
  const current = modelByKey(currentKey);
  const next = nextModelUp(currentKey);
  if (!current || !next) return null;
  const required = requiredFreeRamGiB(next, { freeVramMiB });
  return Math.max(0, required + STEP_UP_HEADROOM_GIB - current.fileGiB);
}

// One watcher tick. state: { currentKey, manual, autoSwitch,
// consecutiveAbove, lastSwitchAt }. Returns the decision plus the
// updated consecutive-above counter. Never downgrades a running
// model; a failed/stopped model is handled by selectModelForLaunch.
function evaluateStepUp({ freeRamGiB, freeVramMiB = 0, installedKeys = [], state = {}, now = Date.now() } = {}) {
  const currentKey = state.currentKey || null;
  const base = { consecutiveAbove: 0, thresholdGiB: null, target: null };
  if (state.autoSwitch === false) return { ...base, action: 'none', reason: 'Auto-switching is off.' };
  if (state.manual) return { ...base, action: 'none', reason: 'A manually chosen model is never auto-switched.' };
  if (!currentKey) return { ...base, action: 'none', reason: 'No model is running; launch selection applies.' };
  const next = nextModelUp(currentKey);
  if (!next) return { ...base, action: 'none', reason: 'Already running the largest model.' };
  if (!installedKeys.includes(next.key)) {
    return { ...base, action: 'none', reason: `The ${next.label} is not installed, so there is nothing to step up to. Install it with: ${next.setupCommand}` };
  }
  const threshold = stepUpThresholdGiB(currentKey, { freeVramMiB });
  if (state.lastSwitchAt && now - state.lastSwitchAt < SWITCH_COOLDOWN_MS) {
    return { ...base, thresholdGiB: threshold, action: 'wait', reason: 'Cooling down after the last switch.' };
  }
  if (freeRamGiB < threshold) {
    return {
      ...base,
      thresholdGiB: threshold,
      action: 'none',
      reason: `${freeRamGiB} GiB free; stepping up to the ${next.label} needs ${threshold} GiB free sustained.`
    };
  }
  const consecutiveAbove = (state.consecutiveAbove || 0) + 1;
  if (consecutiveAbove < STEP_UP_CHECKS) {
    return {
      consecutiveAbove,
      thresholdGiB: threshold,
      target: next,
      action: 'wait',
      reason: `Enough RAM for the ${next.label} (${freeRamGiB} GiB free); waiting for it to stay that way (${consecutiveAbove}/${STEP_UP_CHECKS} checks).`
    };
  }
  return {
    consecutiveAbove,
    thresholdGiB: threshold,
    target: next,
    action: 'step-up',
    reason: `${freeRamGiB} GiB RAM has stayed free, so DSAI is stepping up to the ${next.label}. The chat page stays open.`
  };
}

/*
 * Context budget by rung (web v59): a 0.6B keep-it-alive model on a
 * low-RAM PC must not drown in 8k tokens of history — prefill on CPU
 * is the wait the user feels, and small models lose the thread in
 * long prompts. History, lesson text and reply length scale with
 * the rung; the 8B keeps the previous budget unchanged.
 */
const CONTEXT_BUDGETS = {
  '0.6b': { historyTokens: 1200, lessonTokens: 300, maxReplyTokens: 512 },
  '1.7b': { historyTokens: 2000, lessonTokens: 450, maxReplyTokens: 768 },
  '4b': { historyTokens: 4000, lessonTokens: 700, maxReplyTokens: 1024 },
  '8b': { historyTokens: 6800, lessonTokens: 900, maxReplyTokens: 1024 }
};

function contextBudgetForModel(key) {
  return CONTEXT_BUDGETS[key] || CONTEXT_BUDGETS['8b'];
}

module.exports = {
  CONTEXT_BUDGETS,
  contextBudgetForModel,
  MODEL_CATALOG,
  STEP_UP_CHECKS,
  STEP_UP_HEADROOM_GIB,
  SWITCH_COOLDOWN_MS,
  WATCH_INTERVAL_SECONDS,
  modelByKey,
  modelByFile,
  modelFromServerMeta,
  requiredFreeRamGiB,
  fits,
  selectModelForLaunch,
  nextModelUp,
  stepUpThresholdGiB,
  evaluateStepUp
};
