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

// Catalog gates: 8B needs 8 GiB free RAM, 4B needs 4 GiB.
assert.equal(modelByKey('8b').minFreeRamGiB, 8);
assert.equal(modelByKey('4b').minFreeRamGiB, 4);
assert.equal(MODEL_CATALOG[0].key, '8b', 'catalog is largest-first');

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

pick = selectModelForLaunch({ freeRamGiB: 3.02, installedKeys: ['8b', '4b'] });
assert.equal(pick.action, 'does-not-fit', 'below every gate nothing starts');
assert.match(pick.reason, /page stays open/);
assert.match(pick.reason, /start the model by itself/);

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

// Step-up threshold: 8 GiB gate + 1 GiB headroom - the 4B footprint
// handed back when it stops = 6.5 GiB free while the 4B runs.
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

// Running-model identification from llama-server metadata (the alias
// is fixed whichever model is loaded).
assert.equal(modelFromServerMeta({ n_params: 8190735360 }).key, '8b');
assert.equal(modelFromServerMeta({ n_params: 4022468096 }).key, '4b');
assert.equal(modelFromServerMeta({}), null);
assert.equal(modelFromServerMeta(null), null);

console.log('dsai-model-switch.test.js: all checks passed');
