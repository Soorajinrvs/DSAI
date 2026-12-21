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
assert.ok(webLauncher.includes('$webStatus.version -ge 14'), 'web version >= 14 still accepted');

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
assert.ok(modelLauncher.includes(') + $cacheArgs + @('), 'probed cache args join the server arguments');

// 4. The page polls status and explains a not-running model in plain
// English, without clobbering transient status messages.
assert.ok(page.includes('setInterval(() => refreshStatus(false), 5000)'),
  'page polls /api/status every 5 seconds');
assert.ok(page.includes('Model not running — page is open; start the model or check the launcher window'),
  'clearer model-not-running text');
assert.ok(page.includes('MODEL_STATUS_TEXTS.has(statusEl.textContent)'),
  'polling only rewrites model-status text');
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
assert.ok(modelLauncher.includes('36 * $usableMiB / $modelMiB'),
  'older builds get a VRAM-sized layer count');
assert.ok(modelLauncher.includes("running it on CPU (--gpu-layers 0)"),
  'GPU-only install still starts on CPU');
assert.ok(modelLauncher.includes("throw 'Vulkan is disabled"),
  'Vulkan remains hard-disabled, never auto-selected');
assert.ok(webLauncher.includes('-Backend Auto'), 'web launcher passes Auto, not CPU');
assert.ok(!webLauncher.includes('-Backend CPU'), 'web launcher no longer forces CPU');

// 6. Hardware-based model auto-selection (roadmap item 2): setup
// defaults to -Model Auto, probes RAM/cores/VRAM, keeps an installed
// model instead of downloading another, and always states its reason;
// an explicit -Model 8b/4b still overrides the hardware verdict.
assert.ok(setup.includes("[ValidateSet('Auto', '8b', '4b')]"), 'setup -Model Auto/8b/4b');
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
assert.ok(setup.includes('$chosenModel = $modelChoices[$resolvedModel]'),
  'download uses the resolved model, not the raw -Model value');
assert.ok(setup.includes('($modelReason)'), 'setup prints why it picked the model');
assert.ok(setup.includes('Re-run setup with -Model 8b'), '4B note says how to upgrade');
assert.ok(!setup.includes('$chosenModel = $modelChoices[$Model]'),
  'raw -Model Auto can no longer reach the model table');

console.log('dsai-launcher.test.js: all checks passed');
