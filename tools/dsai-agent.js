'use strict';

/*
 * Agent thinking, generalised beyond media (web v56, BACKLOG 59).
 *
 * Media picks already worked like a proper agent: intent first,
 * weighted scoring with visible reasons, completion only on
 * evidence, one self-correction, corrections remembered. Every
 * other task type now gets the same maths:
 *
 * - classifyTask: intent + a stated interpretation + the signals
 *   that fired, so "how I read that" is never a guess.
 * - scoreOptions: weighted candidate scoring with reasons; a
 *   hard-excluded option (wrong kind) never beats a clean one.
 * - verifyWithRetry: attempt -> verify from evidence -> one
 *   self-correction -> verify again. Never claims success the
 *   evidence does not support.
 * - Correction memory per task type, local only
 *   (agent-corrections.json in the learning dir): "no, I meant
 *   ..." is stored against the last task type and fed back into
 *   later tasks of that type.
 */

const fs = require('node:fs');
const path = require('node:path');

const RULES = [
  {
    type: 'update',
    interpretation: 'a request to check for, or apply, a DSAI update',
    signals: [[/\b(update yourself|check for updates?|upgrade yourself)\b/i, 'update wording']]
  },
  {
    type: 'memory',
    interpretation: 'a request to remember, forget, or recall something',
    signals: [
      [/^\s*(remember|forget)\b/i, 'remember/forget wording'],
      [/\b(what do you remember|what did i (tell|ask) you to remember)\b/i, 'recall wording']
    ]
  },
  {
    type: 'automation',
    interpretation: 'an account check to run read-only in the browser',
    signals: [
      [/\b(check my|log ?in to|sign ?in to)\b/i, 'account-check wording'],
      [/\b(linkedin|bank balance|my account|notifications on)\b/i, 'account/site named']
    ]
  },
  {
    type: 'media',
    interpretation: 'a request to play media',
    signals: [
      [/\b(play|watch|listen to)\b/i, 'play wording'],
      [/\b(youtube|yotube|song|video|music)\b/i, 'media named']
    ]
  },
  {
    type: 'research',
    interpretation: 'a research task that needs sources, not a guess',
    signals: [
      [/\b(population of|wikipedia|research|look (it |that )?up|latest|news|weather)\b/i, 'research wording'],
      [/\b(compare|which is bigger|table of)\b/i, 'comparison asked']
    ]
  },
  {
    type: 'office',
    interpretation: 'a Word/Excel document task',
    signals: [[/\b(word|excel|docx|xlsx|spreadsheet|workbook)\b/i, 'office document named']]
  },
  {
    type: 'email',
    interpretation: 'an email task',
    signals: [[/\b(outlook|e-?mail|inbox|mailbox)\b/i, 'email named']]
  },
  {
    type: 'files',
    interpretation: 'a file task in an approved folder',
    signals: [
      [/\b(file|files|folder|document|documents)\b/i, 'file/folder named'],
      [/\.(txt|md|csv|json|log)\b/i, 'file extension named']
    ]
  },
  {
    type: 'system',
    interpretation: 'a question about this computer',
    signals: [[/\b(ram|memory usage|cpu|disk|battery|uptime|system info)\b/i, 'system wording']]
  }
];

function classifyTask(text) {
  const value = typeof text === 'string' ? text : '';
  let best = null;
  for (const rule of RULES) {
    const reasons = [];
    for (const [pattern, label] of rule.signals) {
      if (pattern.test(value)) reasons.push(label);
    }
    if (!reasons.length) continue;
    // First matching rule wins ties: rule order is specificity order
    // (an account check mentioning a site is automation, not media).
    if (!best || reasons.length > best.reasons.length) {
      best = {
        type: rule.type,
        interpretation: rule.interpretation,
        reasons,
        confidence: reasons.length >= 2 ? 'high' : 'medium'
      };
    }
  }
  return best || {
    type: 'chat',
    interpretation: 'a general question or conversation',
    reasons: ['no task signals'],
    confidence: 'medium'
  };
}

function interpretationLine(classification) {
  if (!classification || classification.type === 'chat') return '';
  return `How I read that: ${classification.interpretation} (${classification.reasons.join(', ')}).`;
}

/*
 * Weighted scoring with visible reasons — the media-pick maths for
 * any choice. options: [{ id, label, signals: { name: value },
 * excluded?: bool, excludeReason?: string }]. weights: { name: n }.
 * A signal value of true counts 1, a number counts as itself.
 * Hard rule (same as media): when a clean option exists, excluded
 * options rank below every clean one whatever their score.
 */
function scoreOptions(options, weights) {
  const scored = (options || []).map((option, index) => {
    let score = 0;
    const reasons = [];
    for (const [name, weight] of Object.entries(weights || {})) {
      const raw = option.signals ? option.signals[name] : undefined;
      const value = raw === true ? 1 : (typeof raw === 'number' ? raw : 0);
      if (!value) continue;
      const points = Math.round(weight * value * 10) / 10;
      score += points;
      reasons.push(`${name} ${points > 0 ? '+' : ''}${points}`);
    }
    return {
      id: option.id,
      label: option.label,
      score: Math.round(score * 10) / 10,
      reasons,
      excluded: option.excluded === true,
      excludeReason: option.excludeReason || null,
      index
    };
  });
  const hasClean = scored.some((o) => !o.excluded);
  scored.sort((a, b) => {
    if (hasClean && a.excluded !== b.excluded) return a.excluded ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });
  return scored.map(({ index, ...rest }) => rest);
}

/*
 * Evidence-based completion with one self-correction: attempt,
 * verify from evidence, and if verification fails, correct once
 * and verify again. The caller reports `verified` honestly —
 * a second failure is a failure, not a claim.
 */
async function verifyWithRetry({ attempt, verify, correct }) {
  let result = await attempt(0, null);
  let verdict = await verify(result, 0);
  if (verdict && verdict.ok) {
    return { result, verified: true, attempts: 1, corrected: false, evidence: verdict.evidence || '' };
  }
  if (typeof correct !== 'function') {
    return { result, verified: false, attempts: 1, corrected: false, evidence: (verdict && verdict.evidence) || '', problem: (verdict && verdict.problem) || '' };
  }
  result = await correct(result, verdict);
  verdict = await verify(result, 1);
  return {
    result,
    verified: Boolean(verdict && verdict.ok),
    attempts: 2,
    corrected: true,
    evidence: (verdict && verdict.evidence) || '',
    problem: (verdict && verdict.problem) || ''
  };
}

/* Correction memory, per task type, local only. */

function correctionsPath(learningDir) {
  return path.join(learningDir, 'agent-corrections.json');
}

function loadCorrections(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(correctionsPath(learningDir), 'utf8'));
    const byType = {};
    if (parsed && typeof parsed === 'object') {
      for (const [type, list] of Object.entries(parsed.byType || {})) {
        if (Array.isArray(list)) {
          byType[type] = list.filter((x) => typeof x === 'string' && x.trim()).slice(-20);
        }
      }
    }
    return {
      byType,
      lastType: typeof parsed.lastType === 'string' ? parsed.lastType : null
    };
  } catch {
    return { byType: {}, lastType: null };
  }
}

function saveCorrections(learningDir, store) {
  fs.mkdirSync(learningDir, { recursive: true });
  const target = correctionsPath(learningDir);
  const temp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify(store, null, 2));
  fs.renameSync(temp, target);
  return store;
}

function noteTaskType(learningDir, type) {
  if (!type || type === 'chat') return;
  const store = loadCorrections(learningDir);
  store.lastType = type;
  saveCorrections(learningDir, store);
}

function recordCorrection(learningDir, type, text) {
  const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
  if (!type || !clean) return null;
  const store = loadCorrections(learningDir);
  const list = store.byType[type] || [];
  if (!list.includes(clean)) list.push(clean);
  store.byType[type] = list.slice(-20);
  saveCorrections(learningDir, store);
  return clean;
}

function correctionsFor(learningDir, type) {
  return loadCorrections(learningDir).byType[type] || [];
}

/*
 * "no, I meant the other folder" / "not that, the song version" —
 * a correction of the previous task, not a new task. Media has its
 * own richer correction path; this catches the general case. The
 * captured text is what the user meant instead.
 */
function parseCorrection(text) {
  if (typeof text !== 'string' || text.length > 200) return null;
  const match = text.trim().match(
    /^(?:(?:no|nope|wrong)[,.]\s*|not that(?: one)?[,.\s]+|that'?s not (?:it|right)[,.\s]+)(?:i meant|i mean|it'?s|use|try)?\s*(.+)$/i);
  if (!match) return null;
  const meant = match[1].replace(/[.!]+$/, '').trim();
  if (!meant || meant.length < 2) return null;
  return { meant };
}

module.exports = {
  classifyTask,
  interpretationLine,
  scoreOptions,
  verifyWithRetry,
  correctionsPath,
  loadCorrections,
  noteTaskType,
  recordCorrection,
  correctionsFor,
  parseCorrection
};
