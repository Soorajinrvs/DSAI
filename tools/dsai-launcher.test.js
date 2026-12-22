'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// Static checks for resilient startup (web v20). The launchers are
// Windows PowerShell, so these assert the ordering and failure-handling
// properties in the source; live Windows behaviour is verified manually.

const webLauncher = fs.readFileSync(path.join(__dirname, 'start-dsai-web.ps1'), 'utf8');
const modelLauncher = fs.readFileSync(path.join(__dirname, 'start-dsai.ps1'), 'utf8');
const page = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');

// 1. Page first: the browser opens before the model is started, so a
// model failure can never leave the user with no page at all.
const pageOpenAt = webLauncher.indexOf('Start-Process $url');
const modelStartAt = webLauncher.indexOf('Starting the local model');
assert.ok(pageOpenAt >= 0, 'web launcher opens the page');
assert.ok(modelStartAt >= 0, 'web launcher starts the model');
assert.ok(pageOpenAt < modelStartAt, 'page opens before the model starts');
const webStartAt = webLauncher.indexOf('dsai-web.js');
assert.ok(webStartAt >= 0 && webStartAt < modelStartAt, 'web server is ensured before the model');

// 2. Model failure is non-fatal: no throw on the model path, a fallback
// to the repo launcher, a saved error log, and a readable pause that
// can be opted out of with -NoPause.
const modelSection = webLauncher.slice(modelStartAt);
assert.ok(!/^\s*throw\b/m.test(modelSection), 'model failure path does not throw');
assert.ok(webLauncher.includes("Join-Path $PSScriptRoot 'start-dsai.ps1'"),
  'falls back to the repo model launcher');
assert.ok(webLauncher.includes('launcher-last-error.txt'), 'model failure is logged to a file');
assert.ok(webLauncher.includes('[switch]$NoPause'), '-NoPause switch exists');
assert.ok(webLauncher.includes('Read-Host'), 'failure pauses so the message stays readable');
assert.ok(webLauncher.includes('UserInteractive'), 'pause only in an interactive console');
// Port safety is preserved: an unrelated process on 8765 is never killed.
assert.ok(webLauncher.includes('No process was stopped'), 'port 8765 safety wording kept');
// Running-version truth (live 2026-12-22): reusing any v14+ server
// hid a downloaded-but-not-restarted update forever. The launcher
// must compare the running version with the disk version and
// restart a stale server itself.
assert.ok(!webLauncher.includes('$webStatus.version -ge 14'),
  'any-v14 reuse is gone');
assert.ok(webLauncher.includes('$webStatus.version -ge $diskVersion'),
  'running version compared with disk version');
assert.ok(webLauncher.includes('const webVersion ='),
  'disk version parsed from dsai-web.js');
assert.ok(webLauncher.includes('restarting it to finish the update'),
  'stale server restart is explained plainly');

// 3. Cache flags are gated on the selected llama-server build's --help
// output; an older build starts without them instead of crashing.
assert.ok(modelLauncher.includes('function Get-ServerHelp'), 'server help probe exists');
assert.ok(modelLauncher.includes("-ArgumentList '--help'"), 'probe runs llama-server --help');
assert.ok(modelLauncher.includes("if ($serverHelp -match '--cache-prompt')"),
  '--cache-prompt only when advertised');
assert.ok(modelLauncher.includes("if ($serverHelp -match '--cache-reuse')"),
  '--cache-reuse only when advertised');
assert.ok(modelLauncher.includes('Get-ServerHelp -Executable $selected.Server'),
  'probe runs against the selected server');
assert.ok(!modelLauncher.includes("'--cache-prompt', '--cache-reuse', '256',"),
  'cache flags are no longer passed unconditionally');
assert.ok(modelLauncher.includes(') + $cacheArgs + $specArgs + @('), 'probed cache + speculative args join the server arguments');

// 3b. Speculative decoding (roadmap 3): 0.6B drafts only for the
// 8B/4B mains (measured slower for 1.7B), gated on the draft file,
// RAM headroom, advertised flags, and an opt-out.
assert.ok(modelLauncher.includes('[switch]$NoSpeculative'), 'speculative opt-out switch');
assert.ok(modelLauncher.includes('[switch]$Speculative'), 'speculative CPU opt-in switch');
assert.ok(modelLauncher.includes('($useGpu -or $Speculative'), 'speculative defaults on GPU only, opt-in on CPU');
assert.ok(modelLauncher.includes("$env:DSAI_SPECULATIVE -ne '0'"), 'speculative env opt-out');
assert.ok(modelLauncher.includes("$chosen.Key -in @('8b', '4b')"), 'draft only for 8B/4B mains');
assert.ok(modelLauncher.includes("'Qwen3-0.6B-Q8_0.gguf'"), 'draft is the 0.6B rung');
assert.ok(modelLauncher.includes("'--spec-type', 'draft-simple'"), 'spec type set when advertised');
assert.ok(modelLauncher.includes("'--spec-draft-n-max', '3'"), 'conservative draft length');

// 4. The page polls status and explains a not-running model in plain
// English, without clobbering transient status messages.
assert.ok(page.includes('setInterval(() => refreshStatus(false), 5000)'),
  'page polls /api/status every 5 seconds');
assert.ok(page.includes('Model not running — page is open; start the model or check the launcher window'),
  'clearer model-not-running text');
assert.ok(page.includes('MODEL_STATUS_TEXTS.has(currentStatus)') &&
  page.includes('currentStatus === CHAT_DOWN_TEXT'),
  'polling only rewrites model-status text and recovers from unavailable');
assert.ok(page.includes('refreshStatus(true)'), 'job completion forces a status reset');

// 5. GPU auto-detection (BACKLOG item 33): setup detects NVIDIA and
// installs the CUDA build beside the CPU build; the launcher defaults
// to Auto, prefers CUDA sized to free VRAM, and always falls back to
// CPU. Vulkan is never auto-selected.
const setup = fs.readFileSync(path.join(__dirname, 'setup-dsai.ps1'), 'utf8');
assert.ok(setup.includes("[ValidateSet('Auto', 'CPU', 'CUDA')]"), 'setup -Backend Auto/CPU/CUDA');
assert.ok(setup.includes('nvidia-smi'), 'setup detects NVIDIA via nvidia-smi');
assert.ok(setup.includes('VramMiB -ge 4096'), 'CUDA only when VRAM is worthwhile');
assert.ok(setup.includes(String.raw`^llama-.*-bin-win-cuda-12\.4-x64\.zip$`), 'CUDA 12.4 build pattern');
assert.ok(setup.includes(String.raw`^cudart-llama-bin-win-cuda-12\.4-x64\.zip$`), 'cudart runtime pattern');
assert.ok(setup.includes("'cudart64_12.dll'"), 'cudart marker DLL');
assert.ok(setup.includes("Join-Path $InstallDir 'cuda'"), 'CUDA installs into a cuda subfolder');
assert.ok(setup.includes('DSAI will run on CPU. Re-run setup to retry'),
  'CUDA download failure warns and continues on CPU');
assert.ok(setup.indexOf('bin-win-cpu') < setup.indexOf('bin-win-cuda'),
  'CPU build installs before the optional CUDA build');

assert.ok(modelLauncher.includes("[ValidateSet('Auto', 'CUDA', 'CPU', 'Vulkan')]"),
  'launcher -Backend includes CUDA');
assert.ok(modelLauncher.includes("[string]$Backend = 'Auto'"), 'launcher defaults to Auto');
assert.ok(modelLauncher.includes('(?:CUDA|Vulkan|ROCm|SYCL)'), 'device probe parses CUDA devices');
assert.ok(modelLauncher.includes("$_.Kind -eq 'CUDA' -and $_.FreeMiB -ge 2048"),
  'CUDA needs enough free VRAM');
assert.ok(modelLauncher.includes("if ($serverHelp -match \"'auto', or 'all'\")"),
  '--gpu-layers auto only when the build advertises it');
assert.ok(modelLauncher.includes('$layerCount * $usableMiB / $modelMiB'),
  'older builds get a VRAM-sized layer count');
assert.ok(modelLauncher.includes("running it on CPU (--gpu-layers 0)"),
  'GPU-only install still starts on CPU');
assert.ok(modelLauncher.includes("throw 'Vulkan is disabled"),
  'Vulkan remains hard-disabled, never auto-selected');
assert.ok(webLauncher.includes("@('-Backend', 'Auto')"), 'web launcher passes Auto, not CPU');
assert.ok(!webLauncher.includes('-Backend CPU'), 'web launcher no longer forces CPU');

// 6. Hardware-based model auto-selection (roadmap item 2): setup
// defaults to -Model Auto, probes RAM/cores/VRAM, keeps an installed
// model instead of downloading another, and always states its reason;
// an explicit -Model 8b/4b still overrides the hardware verdict.
assert.ok(setup.includes("[ValidateSet('Auto', '8b', '4b', '1.7b', '0.6b', 'Both', 'All')]"),
  'setup -Model Auto/8b/4b/1.7b/0.6b/Both/All');
assert.ok(setup.includes("[string]$Model = 'Auto'"), 'setup model defaults to Auto');
assert.ok(setup.includes('function Get-HardwareProfile'), 'hardware probe exists');
assert.ok(setup.includes('Win32_ComputerSystem'), 'probe reads total RAM');
assert.ok(setup.includes('NumberOfCores'), 'probe reads physical cores');
assert.ok(setup.includes('function Select-DsaiModel'), 'selection decision is one function');
assert.ok(setup.includes('$VramMiB -ge 6144'), '6 GiB+ VRAM picks the 8B');
assert.ok(setup.includes('$RamGiB -lt 12'), 'under 12 GiB RAM picks the 4B');
assert.ok(setup.includes('$Cores -lt 4'), 'few CPU cores without GPU picks the 4B');
assert.ok(setup.includes('could not read this PC'), 'unknown RAM keeps the 8B default, stated');
assert.ok(setup.includes('function Get-InstalledModelKey'), 'installed-model check exists');
assert.ok(setup.includes('already installed, so setup keeps it'),
  'Auto never downloads a second model over an installed one');
assert.ok(setup.includes('$chosenModel = $modelChoices[$modelKeysToInstall[0]]'),
  'download uses the resolved model, not the raw -Model value');
assert.ok(setup.includes('($modelReason)'), 'setup prints why it picked the model');
assert.ok(setup.includes('Re-run setup with -Model 8b'), '4B note says how to upgrade');
assert.ok(setup.includes('$modelKeysToInstall'), 'setup installs every resolved model key');
assert.ok(!setup.includes('$chosenModel = $modelChoices[$Model]'),
  'raw -Model Auto can no longer reach the model table');

// 7. Runtime model auto-switching (BACKLOG item 35): at click time
// the launcher checks free RAM and starts the largest installed
// model that fits (8B at 8 GiB free, 4B at 4 GiB); a manual -Model
// always wins; a fitting-but-not-installed model produces the exact
// setup command; the background watcher steps up slowly (sustained
// headroom, cooldown, never during a job, never downgrading a
// running model); setup can install both models side by side.
const watcher = fs.readFileSync(path.join(__dirname, 'watch-dsai-model.ps1'), 'utf8');
assert.ok(modelLauncher.includes("[ValidateSet('Auto', '8b', '4b', '1.7b', '0.6b')]"),
  'launcher -Model Auto/8b/4b/1.7b/0.6b');
assert.ok(modelLauncher.includes("[string]$Model = 'Auto'"), 'launcher model defaults to Auto');
assert.ok(modelLauncher.includes('MinFreeRamGiB = 8'), '8B gate is 8 GiB free RAM');
assert.ok(modelLauncher.includes('MinFreeRamGiB = 4'), '4B gate is 4 GiB free RAM');
assert.ok(modelLauncher.includes('largest installed model that fits'),
  'auto selection picks the largest fitting installed model');
assert.ok(modelLauncher.includes('step up automatically if more RAM frees up'),
  'smaller-model start explains the later step-up');
assert.ok(modelLauncher.includes('install it beside the existing model with:'),
  'not-installed fitting model gives the exact setup command');
assert.ok(modelLauncher.includes('setup-dsai.ps1 -Model All'),
  'no model installed points at installing the full ladder');
assert.ok(modelLauncher.includes('start with -Model Auto to use a smaller installed model'),
  'manual model that does not fit is reported, not overridden');
assert.ok(modelLauncher.includes('[switch]$NoAutoSwitch'), 'launcher opt-out switch exists');
assert.ok(modelLauncher.includes("DSAI_AUTO_SWITCH -ne '0'"), 'env opt-out honoured');
assert.ok(modelLauncher.includes('model-state.json'), 'launcher records model state for the UI/watcher');
assert.ok(modelLauncher.includes('Write-RunningModelState'), 'running model state is written');
assert.ok(!modelLauncher.includes('startup requires $requiredGiB GiB free system RAM. Available'),
  'old hard-fail RAM gate is gone');

assert.ok(webLauncher.includes("[string]$Model = 'Auto'"), 'web launcher -Model defaults to Auto');
assert.ok(webLauncher.includes('watch-dsai-model.ps1'), 'web launcher starts the watcher');
assert.ok(webLauncher.includes('Model auto-switch watcher is on'), 'watcher start is announced');
assert.ok(webLauncher.includes("'-Model', $Model"), 'manual model choice reaches the repo launcher');
assert.ok(webLauncher.includes('only it honours those choices'),
  'manual/opt-out bypasses the preferred external launcher');

assert.ok(watcher.includes('Local\\DSAI-ModelWatcher'), 'watcher is a singleton');
assert.ok(watcher.includes('$stepUpChecks = 3'), 'step-up needs 3 sustained checks');
assert.ok(watcher.includes('$cooldownSeconds = 600'), 'step-up cooldown is 10 minutes');
assert.ok(watcher.includes('$IntervalSeconds = 60'), 'watcher checks every minute');
assert.ok(watcher.includes('downgraded just because RAM got tight'),
  'watcher never downgrades a running model');
assert.ok(watcher.includes('Step-up deferred: a chat job is active'),
  'step-up never interrupts an active job');
assert.ok(watcher.includes("'-AutoSwitchManaged'"), 'step-up restart stays auto-managed');
assert.ok(watcher.includes('restarting the $($current.Label)'),
  'failed step-up rolls back to the previous model');
assert.ok(watcher.includes('not watcher-managed; leaving it alone'),
  'watcher never kills a model it does not own');
assert.ok(watcher.includes('Web chat unreachable for 3 checks'),
  'watcher exits when the chat closes');
assert.ok(setup.includes("resolvedModel -eq 'Both'"), 'setup Both installs both models');
assert.ok(setup.includes('side by side'), 'setup explains side-by-side install');

// 8. Small ladder rungs (BACKLOG item 36): Qwen3 0.6B/1.7B join the
// ladder below the 4B so something always starts (1.7B at 2 GiB free
// covers the real 3.02 GiB laptop moment; 0.6B at 1 GiB). Official
// Qwen GGUF small rungs are Q8_0 only. Setup -Model All installs the
// whole ladder, Both keeps its 8B+4B meaning, and the status line
// plainly names a small rung running while RAM is tight.
assert.ok(modelLauncher.includes('MinFreeRamGiB = 2'), '1.7B gate is 2 GiB free RAM');
assert.ok(modelLauncher.includes('MinFreeRamGiB = 1'), '0.6B gate is 1 GiB free RAM');
assert.ok(modelLauncher.includes('Qwen3-1.7B-Q8_0.gguf'), 'launcher knows the 1.7B Q8_0 file');
assert.ok(modelLauncher.includes('Qwen3-0.6B-Q8_0.gguf'), 'launcher knows the 0.6B Q8_0 file');
assert.ok(modelLauncher.includes('keep-it-alive model while RAM is tight'),
  'small-rung start is explained honestly');
assert.ok(modelLauncher.includes('setup-dsai.ps1 -Model All'),
  'no model installed points at the full ladder');
assert.ok(modelLauncher.includes('Layers = 28'), 'small rungs carry their layer count for GPU sizing');
assert.ok(watcher.includes('MinFreeRamGiB = 2'), 'watcher knows the 1.7B gate');
assert.ok(watcher.includes('MinFreeRamGiB = 1'), 'watcher knows the 0.6B gate');
assert.ok(watcher.includes('Qwen3-0.6B-Q8_0.gguf'), 'watcher knows the whole ladder');
assert.ok(webLauncher.includes("[ValidateSet('Auto', '8b', '4b', '1.7b', '0.6b')]"),
  'web launcher -Model includes the small rungs');
assert.ok(setup.includes("resolvedModel -eq 'All'"), 'setup All installs the whole ladder');
assert.ok(setup.includes("@('8b', '4b', '1.7b', '0.6b')"), 'All is every rung side by side');
assert.ok(setup.includes("@('8b', '4b')"), 'Both keeps its 8B+4B meaning');
assert.ok(setup.includes('Qwen/Qwen3-1.7B-GGUF'), 'setup downloads the official 1.7B');
assert.ok(setup.includes('Qwen/Qwen3-0.6B-GGUF'), 'setup downloads the official 0.6B');
assert.ok(setup.includes('something always'), 'setup explains why the ladder matters');
assert.ok(page.includes('small model while RAM is tight'),
  'status line names a small rung running while RAM is tight');
assert.ok(page.includes('will step up automatically when RAM frees up'),
  'status line promises the automatic step-up');

console.log('dsai-launcher.test.js: all checks passed');

// Live 2026-12-22: stale v30 served through v46 because the
// launcher refused to stop a server whose command-line path did
// not match exactly. /api/status identity must be enough, and
// stopping must force-kill with a taskkill fallback.
assert.ok(webLauncher.includes('$runningIsDsai'),
  'launcher trusts /api/status identity for the stale server');
assert.ok(webLauncher.includes('Stop-Process -Id $processId -Force'),
  'launcher force-stops the stale server');
assert.ok(webLauncher.includes('taskkill.exe /PID $processId /F /T'),
  'launcher has a taskkill fallback');
assert.ok(!webLauncher.includes("process.kill($processId, 'SIGTERM')"),
  'no fragile cross-process SIGTERM on Windows');
