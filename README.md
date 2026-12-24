# DSAI Ultra

**Your own AI assistant that runs entirely on your PC.** Private,
offline-first, and it learns from every task you give it — no account,
no subscription, no data leaving your machine unless you explicitly
approve it.

DSAI Ultra pairs a local [Qwen3](https://huggingface.co/Qwen) model
(served by [llama.cpp](https://github.com/ggml-org/llama.cpp)) with a
self-learning loop: it captures each task, reflects on what worked,
distils lessons, and applies them next time. An optional Gemini
"teacher" can help it reflect — only online, only with your approval
of the exact prompt, and never a dependency. Turn the internet off
and DSAI still works.

## Quickstart (2 minutes + download time)

You need Windows 10/11 and about 6 GB of free disk (3 GB with the
smaller model). Then, in PowerShell from this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1
powershell -ExecutionPolicy Bypass -File .\tools\start-dsai.ps1
powershell -ExecutionPolicy Bypass -File .\tools\start-dsai-web.ps1
```

Open <http://127.0.0.1:8765> and start chatting. Answers stream in
token by token, so you see progress immediately instead of waiting
for the full reply.

Setup downloads everything itself — the llama.cpp runtime and the
model — verifies sizes and checksums, resumes interrupted downloads,
and skips anything already installed. Re-running it is always safe.

Options:

```powershell
# Setup picks the model for your hardware by default (8B when RAM/VRAM
# can carry it, the smaller/faster 4B on modest PCs) and says why.
# Force any rung of the ladder (8b/4b/1.7b/0.6b), install the top two
# side by side (~7.5 GB) with -Model Both, or the whole ladder
# (~10 GB) with -Model All so DSAI can always auto-switch to the
# model that fits free RAM — something starts even at ~3 GiB free:
powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model 4b
powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model 8b
powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model Both
powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model All

# Add offline voice dictation (whisper.cpp, ~200 MB extra)
powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -WithVoice
```

Prefer VS Code? Install the
[Continue extension](https://marketplace.visualstudio.com/items?itemName=Continue.continue),
reload the window, and pick **DSAI Ultra** — setup already wrote the
config (backing up any existing one first).

## What it does

- **Local web chat** — a classy chat-first page: hero with
  one-tap suggestion chips, settings drawer for every panel,
  dark/light themes, minimal words — with streaming answers,
  conversation persistence (refresh/restart keeps the chat; New chat
  clears it), prompt-prefix
  caching (follow-ups reuse the system-prompt KV cache instead of
  re-processing it), resilient startup (the page opens first and
  flips to ready when the model is up, even if the model fails),
  runtime model auto-switching (below), tool use (files,
  browser, Office documents, exact calculator), and approval dialogs
  before anything consequential — Allow once, Always allow, or
  Decline. Always allow remembers that kind of action (browser,
  search, files, Office, Outlook, Gemini) on this computer only, so
  DSAI stops asking for it; revoke it anytime in the Permissions
  panel. DSAI's browser work happens in a visible Chrome window by
  default ("Use my Chrome", on for new installs; DSAI launches the
  window itself when needed — a dedicated DSAI profile, since
  Chrome blocks attaching to your main profile, which stays
  untouched) so you can watch and correct it live instead of
  wondering where a mystery browser came from; stage
  screenshots appear in the chat either
  way. Browser completion claims are verified against the actual
  page state: ask DSAI to play a song and it searches YouTube,
  skips sponsored ads and pre-roll ads, opens the top genuine
  matching video (the official upload over lyrics/Shorts/
  compilation variants), brings the tab to the front, starts
  playback,
  and only says it is playing once
  the watch page and playing state are confirmed — otherwise it
  says plainly what happened.
- **Runtime model auto-switching** — when you click to open DSAI it
  checks free RAM and starts the largest installed model that fits
  right now, on the ladder Qwen3 0.6B → 1.7B → 4B → 8B (8B needs
  8 GiB free, 4B 4 GiB, 1.7B 2 GiB, 0.6B 1 GiB; less when the model
  fits in GPU VRAM), so a busy laptop gets a smaller model instead
  of a refusal — at 3 GiB free the 1.7B starts immediately. The
  small rungs are a keep-it-alive fallback: noticeably weaker, and
  tool use may be shaky, until the step-up lands. A background
  watcher re-checks every minute and steps up one rung at a time
  once enough RAM has stayed free — never mid-reply, never
  downgrading a running model, and the chat page stays open across
  the switch (the status line names the running model, and says
  plainly when a small model is running while RAM is tight). Pin a
  model with `start-dsai-web.ps1 -Model 8b` (or `4b`/`1.7b`/`0.6b`),
  or turn the whole behaviour off with `-NoAutoSwitch` /
  `DSAI_AUTO_SWITCH=0`. Install the whole ladder once
  (`setup-dsai.ps1 -Model All`) and switching never downloads
  anything at click time.
- **Continue integration** — the same assistant inside VS Code, with
  project rules and per-project notes.
- **Self-learning loop** — Capture → Reflect → Distill → Store →
  Retrieve → Apply. Lessons live only on your PC
  (`%LOCALAPPDATA%\DSAI\learning\`), are proposed for your review, and
  are never committed to git. A scheduled self-review proposes
  clean-ups; nothing is applied silently. See
  [docs/LEARNING.md](docs/LEARNING.md).
- **Offline-first** — tick **Offline** (or set `DSAI_OFFLINE=1`) and
  web search and Gemini are skipped while the task still completes
  locally. Project files are searched from a local index inside the
  project folder — no embeddings service, no cloud.
- **Companion persona mode** — shape who DSAI is to you in the
  **Companion** panel: name, personality, and relationship style
  (assistant, friend, girlfriend, boyfriend, partner). Off by
  default, stored only on your PC, always clearly an AI, easy to
  reset, and task mode overrides it when you ask for work. Intimacy
  level (tasteful / romantic / adult) is your choice; romantic and
  adult need an explicit adult confirmation.
- **Voice dictation** — dictate ideas into a project's `NOTES.md`
  fully offline with whisper.cpp:

  ```powershell
  node .\tools\dsai-voice-cli.js voice-note.wav --project C:\path\to\project
  ```

  The clip is measured before transcription: background-noise-only
  recordings are refused with a plain "no intelligible speech"
  instead of an invented transcript.
- **Optional Gemini teacher** — for reflection and hard tasks, behind
  a dialog showing the exact prompt. Private content is gated
  locally and never sent.
- **Self-update** — DSAI checks for updates herself and shows a
  plain banner when one is waiting. Click **Update now** (or say
  "update yourself" in chat, or tick **Update automatically when
  idle**) and she downloads the update and restarts herself; the
  page reloads and says "Updated to vN". No terminal, no git
  commands. She never updates mid-task, local changes are stashed
  safely first, and a diverged copy is backed up to a branch
  before anything is reset — your learning, vault, and
  permissions are never touched.
- **Automation with a safe vault** — ask "check my LinkedIn" or
  "check my CommBank balance" and DSAI opens the site in Chrome,
  logs in from its encrypted vault if you authorised that site
  (otherwise it pauses for you to log in; MFA/CAPTCHA always
  pause), reads what's new, returns the tab to normal, and
  replies in one short sentence. Read-only by design: bank checks
  show masked balances and money movement is refused outright.
  The vault is AES-256-GCM encrypted with your master passphrase,
  stored only on your PC; once a site is authorised DSAI does not
  ask again and again, and you can revoke any site anytime.
- **Everyday organiser, exact and offline** — reminders and timers
  ("remind me in 20 minutes to…"), to-do list, shopping list with
  quantities, notes, habit streaks, and a one-glance "daily
  briefing". These are deterministic: no model call, instant and
  exact even on the smallest rung, stored only on your PC and
  included in the local backup. Typo-tolerant, too — "remidn me"
  still works.
- **Instant answers** — arithmetic, percentages and bill splits,
  unit/temperature conversions, dates, loan repayments, compound
  growth, salary conversion, unit-price comparisons, BMI, fuel
  economy and running pace are worked out exactly on-device with
  assumptions stated. Plus a local password/passphrase generator
  (never stored) and text tools (word count, reading time,
  extractive summary of attached text).
- **Chat that keeps up** — search, rename and pin saved chats
  (pinned chats are never silently evicted), brief/normal/detailed
  answer style, Markdown tables and code in replies, and a context
  budget that scales with the running model rung so small models
  stay fast.
- **Encrypted vault, exact calculator, project starters** — see the
  [user guide](docs/USER-GUIDE.md) and
  [DSAI Ultra guide](docs/DSAI-ULTRA-GUIDE.md).

## Speed: honest expectations

A local 8B model on CPU will not match a frontier cloud model, and
this README won't pretend otherwise. What to expect:

| Setup | Typical generation speed |
|---|---|
| Qwen3-8B Q4_K_M, modern 8-core CPU | ~5–15 tokens/sec |
| Qwen3-4B Q4_K_M, same CPU | roughly double the 8B |
| Either model with GPU offload (NVIDIA CUDA build) | several times faster again |

First-token delay depends on prompt length (the system prompt,
lessons, and history are processed before generation starts), which
is why answers stream: you see text within seconds and can judge
early whether it is on track. The launcher sizes inference threads
to your physical cores, and auto-switching (above) already picks the
model that fits your free RAM — on a busy machine that is the 4B,
which is also the single biggest speed lever on CPU-only machines;
quality drops somewhat, especially multi-step tool use. The [backlog](BACKLOG.md) tracks the bigger speed items
(speculative decoding and friends) with the user benefit for each.

Hardware guidance: 16 GB RAM is comfortable for the 8B; 8 GB works
with the 4B. An SSD makes model loading much faster. Everything runs
on `127.0.0.1` only — reachable from your PC, not your network.

## Privacy

- Learning data, traces, lessons, and project indexes stay on your
  machine and are gitignored.
- Gemini is optional, approval-gated per prompt, and blocked from
  private/vault/secret content by a local privacy gate.
- The personal vault is AES-256 encrypted; DSAI starts blank until
  you unlock it.

## Manual install (fallback)

If setup cannot download (offline PC, locked-down network), the same
result by hand:

1. Download the Windows CPU zip
   (`llama-...-bin-win-cpu-x64.zip`) from
   [llama.cpp releases](https://github.com/ggml-org/llama.cpp/releases)
   and extract it into `%USERPROFILE%\.continue\local-llm`.
2. Download
   [Qwen3-8B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-8B-GGUF)
   (or the 4B from
   [Qwen/Qwen3-4B-GGUF](https://huggingface.co/Qwen/Qwen3-4B-GGUF))
   into `%USERPROFILE%\.continue\local-llm\models\`.
3. Run `powershell -ExecutionPolicy Bypass -File .\tools\install-dsai.ps1`.
4. Start the model and chat as in the quickstart. The launcher finds
   whichever model you installed.

Existing Continue configuration? Preview and apply the migration
(backups are made automatically):

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1
powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1 -Apply
```

## Development

```powershell
node --test tools\dsai-adult-sites.test.js tools\dsai-agent.test.js tools\dsai-automation.test.js tools\dsai-briefing.test.js tools\dsai-backup.test.js tools\dsai-browser-settings.test.js tools\dsai-browser-verify.test.js tools\dsai-commands.test.js tools\dsai-conversation.test.js tools\dsai-countdown.test.js tools\dsai-expenses.test.js tools\dsai-water.test.js tools\dsai-sleep.test.js tools\dsai-mood.test.js tools\dsai-workout.test.js tools\dsai-journal.test.js tools\dsai-weight.test.js tools\dsai-savings.test.js tools\dsai-steps.test.js tools\dsai-reading.test.js tools\dsai-plants.test.js tools\dsai-subs.test.js tools\dsai-fuel.test.js tools\dsai-warranty.test.js tools\dsai-pets.test.js tools\dsai-maintenance.test.js tools\dsai-meds.test.js tools\dsai-debts.test.js tools\dsai-lent.test.js tools\dsai-vehicle.test.js tools\dsai-inventory.test.js tools\dsai-bills.test.js tools\dsai-appointments.test.js tools\dsai-focuslog.test.js tools\dsai-screen.test.js tools\dsai-coffee.test.js tools\dsai-drinks.test.js tools\dsai-serves.test.js tools\dsai-energy.test.js tools\dsai-stress.test.js tools\dsai-pain.test.js tools\dsai-productivity.test.js tools\dsai-confidence.test.js tools\dsai-motivation.test.js tools\dsai-calm.test.js tools\dsai-happiness.test.js tools\dsai-gates.test.js tools\dsai-habits.test.js tools\dsai-instant.test.js tools\dsai-intent.test.js tools\dsai-launcher.test.js tools\dsai-learning.test.js tools\dsai-markdown.test.js tools\dsai-model-switch.test.js tools\dsai-multipart.test.js tools\dsai-password.test.js tools\dsai-permissions.test.js tools\dsai-persona.test.js tools\dsai-quiz.test.js tools\dsai-reminders.test.js tools\dsai-todo.test.js tools\dsai-standing.test.js tools\dsai-storage.test.js tools\dsai-retrieval.test.js tools\dsai-site.test.js tools\dsai-style.test.js tools\dsai-system.test.js tools\dsai-text.test.js tools\dsai-ui.test.js tools\dsai-update.test.js tools\dsai-vault.test.js tools\dsai-voice-cli.test.js tools\dsai-voice.test.js tools\dsai-web.test.js tools\dsai-fuzzy.test.js tools\filesystem-mcp.test.js tools\office-mcp.test.js tests\test-playwright-mcp-filter.js
```

See [BACKLOG.md](BACKLOG.md) for the roadmap and
[PROGRESS.md](PROGRESS.md) for what shipped when.

## Troubleshooting

- **First answer is slow** — the model loads into RAM on first use;
  after that answers stream. On a modest PC DSAI auto-picks a
  smaller model rung that fits your free RAM.
- **Page opens but says the model is not running** — keep the
  launcher window open; the page flips to ready by itself once the
  model is up. The error is saved to
  `%LOCALAPPDATA%\DSAI\logs\launcher-last-error.txt`.
- **Port already in use** — another DSAI is probably already running;
  open <http://127.0.0.1:8765> instead of starting a second copy.
- **Where is my data?** Learning, memory, chats and the encrypted
  vault live under `%LOCALAPPDATA%\DSAI\` on your PC only — never in
  this repo. Back them up from Settings → Diagnostics.
- **Uninstall** — delete this folder and `%LOCALAPPDATA%\DSAI\`;
  nothing else is installed system-wide.

## Website

Live at <https://dsai-ccg.pages.dev> (Cloudflare Pages; every push
to `main` redeploys it).

A static landing page lives in [`site/`](site/index.html): one small
HTML file, zero external assets, dark/light, honest copy, install
steps (`site/_headers`, `site/_redirects`, `site/wrangler.toml`).
DSAI itself never runs on Cloudflare — it is local by design; the
site is only the front door.

## FAQ

**Does it work offline?** Yes — chat, organiser commands, memory and
tools run on your computer. Gemini and web search are optional
extras you can turn on.

**How much RAM do I need?** The smallest model runs with about
1 GiB free; DSAI picks the largest model that fits your free RAM
and steps up when more frees up.

**Where is my data?** On your computer only — chats, lessons,
lists, journal and vault never leave the machine unless you export
or back them up yourself.

**What can I type besides questions?** Type `commands` in the chat
for the full list of exact offline commands (reminders, lists,
expenses, timers, conversions and more).

## Licence

No licence has been selected for the original project files.
