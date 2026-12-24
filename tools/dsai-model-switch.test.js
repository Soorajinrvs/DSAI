'use strict';
const assert = require('node:assert');
const {
  MODEL_CATALOG,
  STEP_UP_CHECKS,
  modelByKey,
  modelFromServerMeta,
  requiredFreeRamGiB,
  selectModelForLaunch,
  stepUpThresholdGiB,
  evaluateStepUp
} = require('./dsai-model-switch');

// Catalog gates, the full ladder: 8B needs 8 GiB free RAM, 4B 4 GiB,
// 1.7B 2 GiB, 0.6B 1 GiB. Qwen3 has no 2B/3B, hence these rungs.
assert.equal(modelByKey('8b').minFreeRamGiB, 8);
assert.equal(modelByKey('4b').minFreeRamGiB, 4);
assert.equal(modelByKey('1.7b').minFreeRamGiB, 2);
assert.equal(modelByKey('0.6b').minFreeRamGiB, 1);
assert.deepEqual(MODEL_CATALOG.map((model) => model.key), ['8b', '4b', '1.7b', '0.6b'],
  'catalog is the ladder, largest-first');
assert.equal(modelByKey('1.7b').fallback, true, 'small rungs are marked keep-it-alive');
assert.equal(modelByKey('0.6b').fallback, true);
assert.ok(!modelByKey('4b').fallback && !modelByKey('8b').fallback);

// Launch selection with both models installed.
let pick = selectModelForLaunch({ freeRamGiB: 12, installedKeys: ['8b', '4b'] });
assert.equal(pick.action, 'start');
assert.equal(pick.model.key, '8b', 'plenty of RAM starts the 8B');

pick = selectModelForLaunch({ freeRamGiB: 8, installedKeys: ['8b', '4b'] });
assert.equal(pick.model.key, '8b', 'exactly at the 8 GiB gate starts the 8B');

pick = selectModelForLaunch({ freeRamGiB: 5.5, installedKeys: ['8b', '4b'] });
assert.equal(pick.action, 'start');
assert.equal(pick.model.key, '4b', 'below the 8B gate, the installed 4B starts instead of failing');
assert.match(pick.reason, /5\.5 GiB RAM free/);
assert.match(pick.reason, /step up automatically/);

pick = selectModelForLaunch({ freeRamGiB: 4, installedKeys: ['8b', '4b'] });
assert.equal(pick.model.key, '4b', 'exactly at the 4 GiB gate starts the 4B');

// The real laptop moment: 3.02 GiB free. With the full ladder
// installed the 1.7B starts immediately instead of refusing.
pick = selectModelForLaunch({ freeRamGiB: 3.02, installedKeys: ['8b', '4b', '1.7b', '0.6b'] });
assert.equal(pick.action, 'start', 'at 3.02 GiB free something starts');
assert.equal(pick.model.key, '1.7b', 'the 1.7B is the largest rung that fits at 3.02 GiB');
assert.match(pick.reason, /3\.02 GiB RAM free/);
assert.match(pick.reason, /keep-it-alive/);
assert.match(pick.reason, /step up automatically/);

// Same moment with only the top two installed: the 1.7B would fit
// but is not installed, so the exact one-command fix is the answer.
pick = selectModelForLaunch({ freeRamGiB: 3.02, installedKeys: ['8b', '4b'] });
assert.equal(pick.action, 'not-installed');
assert.equal(pick.model.key, '1.7b');
assert.match(pick.reason, /setup-dsai\.ps1 -Model 1\.7b/);

// Down the ladder: each gate, exactly and just below.
pick = selectModelForLaunch({ freeRamGiB: 2, installedKeys: ['8b', '4b', '1.7b', '0.6b'] });
assert.equal(pick.model.key, '1.7b', 'exactly at the 2 GiB gate starts the 1.7B');
pick = selectModelForLaunch({ freeRamGiB: 1.5, installedKeys: ['8b', '4b', '1.7b', '0.6b'] });
assert.equal(pick.model.key, '0.6b', 'below the 1.7B gate the 0.6B starts');
assert.match(pick.reason, /keep-it-alive/);
pick = selectModelForLaunch({ freeRamGiB: 1, installedKeys: ['8b', '4b', '1.7b', '0.6b'] });
assert.equal(pick.model.key, '0.6b', 'exactly at the 1 GiB gate starts the 0.6B');
pick = selectModelForLaunch({ freeRamGiB: 0.5, installedKeys: ['8b', '4b', '1.7b', '0.6b'] });
assert.equal(pick.action, 'does-not-fit', 'below every gate nothing starts');
assert.match(pick.reason, /page stays open/);
assert.match(pick.reason, /start the model by itself/);
assert.match(pick.reason, /Qwen3-0\.6B/, 'the smallest rung is named');

// Only the 8B installed and it does not fit, but the 4B would:
// the message must carry the exact one-command fix.
pick = selectModelForLaunch({ freeRamGiB: 5.5, installedKeys: ['8b'] });
assert.equal(pick.action, 'not-installed');
assert.equal(pick.model.key, '4b');
assert.match(pick.reason, /setup-dsai\.ps1 -Model 4b/);
assert.match(pick.reason, /beside the existing model/);

// Only the 4B installed, lots of RAM: run the 4B, never download at
// click time.
pick = selectModelForLaunch({ freeRamGiB: 16, installedKeys: ['4b'] });
assert.equal(pick.action, 'start');
assert.equal(pick.model.key, '4b');
assert.match(pick.reason, /not installed/);

// GPU: when the whole 8B fits in free VRAM the RAM gate relaxes.
assert.equal(requiredFreeRamGiB(modelByKey('8b'), { freeVramMiB: 8192 }), 4);
assert.equal(requiredFreeRamGiB(modelByKey('8b'), { freeVramMiB: 4096 }), 8);
pick = selectModelForLaunch({ freeRamGiB: 5, freeVramMiB: 8192, installedKeys: ['8b', '4b'] });
assert.equal(pick.model.key, '8b', 'VRAM fit lets the 8B start on 5 GiB free RAM');

// Only a small rung installed, lots of RAM: run it, never download
// at click time; the reason names the bigger rung as not installed.
pick = selectModelForLaunch({ freeRamGiB: 16, installedKeys: ['0.6b'] });
assert.equal(pick.action, 'start');
assert.equal(pick.model.key, '0.6b');
assert.match(pick.reason, /not installed/);

// Manual choice always wins — and is reported, never overridden.
pick = selectModelForLaunch({ freeRamGiB: 16, installedKeys: ['8b', '4b'], manualKey: '4b' });
assert.equal(pick.action, 'start');
assert.equal(pick.model.key, '4b', 'manual 4b wins even with RAM for the 8B');

pick = selectModelForLaunch({ freeRamGiB: 5.5, installedKeys: ['8b', '4b'], manualKey: '8b' });
assert.equal(pick.action, 'does-not-fit', 'manual 8b is not silently downgraded');
assert.match(pick.reason, /-Model Auto/);

pick = selectModelForLaunch({ freeRamGiB: 16, installedKeys: ['4b'], manualKey: '8b' });
assert.equal(pick.action, 'not-installed');
assert.match(pick.reason, /setup-dsai\.ps1 -Model 8b/);

pick = selectModelForLaunch({ freeRamGiB: 16, installedKeys: ['8b', '4b', '1.7b', '0.6b'], manualKey: '0.6b' });
assert.equal(pick.model.key, '0.6b', 'manual 0.6b wins even with RAM for the 8B');
pick = selectModelForLaunch({ freeRamGiB: 1.5, installedKeys: ['8b', '4b', '1.7b', '0.6b'], manualKey: '1.7b' });
assert.equal(pick.action, 'does-not-fit', 'manual 1.7b is not silently downgraded to the 0.6B');
pick = selectModelForLaunch({ freeRamGiB: 16, installedKeys: ['8b'], manualKey: '2b' });
assert.equal(pick.action, 'error', 'there is no Qwen3 2B rung');
assert.match(pick.reason, /1\.7b/);

// Step-up thresholds, one rung at a time: next gate + 1 GiB headroom
// minus the running model's footprint handed back when it stops.
// 0.6B->1.7B: 2+1-0.6=2.4; 1.7B->4B: 4+1-1.7=3.3;
// 4B->8B: 8+1-2.5=6.5 (the 4B file footprint is credited back).
assert.equal(stepUpThresholdGiB('0.6b'), 2.4);
assert.equal(stepUpThresholdGiB('1.7b'), 3.3);
assert.equal(stepUpThresholdGiB('4b'), 6.5);
assert.equal(stepUpThresholdGiB('8b'), null, 'no step above the 8B');

// Hysteresis: sustained headroom across consecutive checks, one step.
const running4b = { currentKey: '4b', manual: false, autoSwitch: true, consecutiveAbove: 0, lastSwitchAt: null };
let tick = evaluateStepUp({ freeRamGiB: 7, installedKeys: ['8b', '4b'], state: running4b, now: 1000000 });
assert.equal(tick.action, 'wait');
assert.equal(tick.consecutiveAbove, 1);

tick = evaluateStepUp({ freeRamGiB: 7, installedKeys: ['8b', '4b'], state: { ...running4b, consecutiveAbove: 1 }, now: 1060000 });
assert.equal(tick.action, 'wait');
assert.equal(tick.consecutiveAbove, 2);

tick = evaluateStepUp({ freeRamGiB: 7, installedKeys: ['8b', '4b'], state: { ...running4b, consecutiveAbove: 2 }, now: 1120000 });
assert.equal(tick.action, 'step-up', `steps up after ${STEP_UP_CHECKS} sustained checks`);
assert.equal(tick.target.key, '8b');

// A dip resets the counter — no thrashing on a momentary spike.
tick = evaluateStepUp({ freeRamGiB: 5, installedKeys: ['8b', '4b'], state: { ...running4b, consecutiveAbove: 2 }, now: 1120000 });
assert.equal(tick.action, 'none');
assert.equal(tick.consecutiveAbove, 0);

// Cooldown after a switch blocks the next step.
tick = evaluateStepUp({
  freeRamGiB: 12,
  installedKeys: ['8b', '4b'],
  state: { ...running4b, consecutiveAbove: 5, lastSwitchAt: 1000000 },
  now: 1000000 + 60 * 1000
});
assert.equal(tick.action, 'wait');
assert.match(tick.reason, /Cooling down/);

// Never downgrade, never switch a manual model, respect opt-out,
// and never step up to a model that is not installed.
tick = evaluateStepUp({ freeRamGiB: 1, installedKeys: ['8b', '4b'], state: { currentKey: '8b', autoSwitch: true }, now: 1 });
assert.equal(tick.action, 'none', 'low RAM never downgrades a running 8B');

tick = evaluateStepUp({ freeRamGiB: 12, installedKeys: ['8b', '4b'], state: { currentKey: '4b', manual: true, autoSwitch: true, consecutiveAbove: 9 }, now: 1 });
assert.equal(tick.action, 'none', 'manual model is never auto-switched');

tick = evaluateStepUp({ freeRamGiB: 12, installedKeys: ['8b', '4b'], state: { currentKey: '4b', autoSwitch: false, consecutiveAbove: 9 }, now: 1 });
assert.equal(tick.action, 'none', 'opt-out disables step-up');

tick = evaluateStepUp({ freeRamGiB: 12, installedKeys: ['4b'], state: { ...running4b, consecutiveAbove: 9 }, now: 1 });
assert.equal(tick.action, 'none', 'no step-up to a model that is not installed');
assert.match(tick.reason, /setup-dsai\.ps1 -Model 8b/);

// The step-up chain climbs the whole ladder one rung at a time,
// never skipping: 0.6B -> 1.7B -> 4B -> 8B, each after sustained
// headroom. Simulate a laptop slowly freeing RAM.
const ladder = ['8b', '4b', '1.7b', '0.6b'];
let chainState = { currentKey: '0.6b', manual: false, autoSwitch: true, consecutiveAbove: 0, lastSwitchAt: null };
let chainNow = 10000000;
for (const expectedTarget of ['1.7b', '4b', '8b']) {
  let decision = null;
  for (let check = 0; check < STEP_UP_CHECKS; check++) {
    decision = evaluateStepUp({
      freeRamGiB: 12, installedKeys: ladder, state: chainState, now: chainNow
    });
    chainState = { ...chainState, consecutiveAbove: decision.consecutiveAbove };
    chainNow += 60 * 1000;
  }
  assert.equal(decision.action, 'step-up');
  assert.equal(decision.target.key, expectedTarget, `one rung at a time to ${expectedTarget}`);
  chainState = {
    currentKey: expectedTarget, manual: false, autoSwitch: true,
    consecutiveAbove: 0, lastSwitchAt: chainNow
  };
  chainNow += 11 * 60 * 1000; // outlast the cooldown before the next rung
}
tick = evaluateStepUp({ freeRamGiB: 12, installedKeys: ladder, state: chainState, now: chainNow });
assert.equal(tick.action, 'none', 'top of the ladder stays put');

// A missing middle rung blocks the chain honestly (no skipping):
// running the 0.6B with only the 4B/8B above it installed.
tick = evaluateStepUp({
  freeRamGiB: 12, installedKeys: ['8b', '4b', '0.6b'],
  state: { currentKey: '0.6b', autoSwitch: true, consecutiveAbove: 9 }, now: 1
});
assert.equal(tick.action, 'none', 'no skipping over a missing rung');
assert.match(tick.reason, /setup-dsai\.ps1 -Model 1\.7b/);

// Running-model identification from llama-server metadata (the alias
// is fixed whichever model is loaded). Parameter counts are the real
// Qwen3 totals including embeddings.
assert.equal(modelFromServerMeta({ n_params: 8190735360 }).key, '8b');
assert.equal(modelFromServerMeta({ n_params: 4022468096 }).key, '4b');
assert.equal(modelFromServerMeta({ n_params: 1720574976 }).key, '1.7b');
assert.equal(modelFromServerMeta({ n_params: 596049920 }).key, '0.6b');
assert.equal(modelFromServerMeta({}), null);
assert.equal(modelFromServerMeta(null), null);

console.log('dsai-model-switch.test.js: all checks passed');

// Context budget by rung (v59).
const { contextBudgetForModel } = require('./dsai-model-switch');
assert.ok(contextBudgetForModel('0.6b').historyTokens < contextBudgetForModel('1.7b').historyTokens);
assert.ok(contextBudgetForModel('1.7b').historyTokens < contextBudgetForModel('8b').historyTokens);
assert.ok(contextBudgetForModel('0.6b').maxReplyTokens < contextBudgetForModel('8b').maxReplyTokens);
assert.deepEqual(contextBudgetForModel('unknown'), contextBudgetForModel('8b'));
assert.deepEqual(contextBudgetForModel(null), contextBudgetForModel('8b'));
