# DSAI Backlog

Track every piece of work needed to make DSAI a clean, portable, offline assistant that anyone in the house can use safely.

## Core Items

- [x] **1. Repository skeleton & core docs** — Create folder structure, `README.md`, `.gitignore`, `BACKLOG.md`, `PROGRESS.md`, `docs/LEARN.md`, `docs/BUILD-LOG.md`, and `private/README.md`. *(Done 1 Nov 2026)*
- [x] **2. Blank project starter (`tools/new-project.ps1`)** — Create a clean "New Idea" folder in `Documents\DSAI Projects` with `.continue\rules` and `NOTES.md`, incrementing to "New Idea 2", etc. so it never overwrites existing work. *(Done 2 Nov 2026)*
- [x] **3. Portable start script (`tools/start-dsai.ps1`)** — Start `llama-server.exe` on `127.0.0.1:8081` using relative paths, check port 8081 is free, check at least 4 GiB free RAM, support `-DryRun`, and leave existing Windows Startup shortcut untouched. *(Done 3 Nov 2026)*
- [x] **4. Core AI glossary (`docs/LEARN.md`)** — Start plain-English guide covering LLMs, tokens, context window, and inference. *(Started 1–3 Nov 2026, completed 7 Nov 2026)*
- [x] **5. Finish portable start story & Fix docs (`tools/link-runtime.ps1` & `tools/start-dsai.ps1`)** — Safely link `DSAI\runtime` to `$env:USERPROFILE\.continue\local-llm` using a directory junction so the ~5 GB model is never copied by default. Updated `start-dsai.ps1` to call `link-runtime.ps1` automatically. Stop and ask for confirmation if copying is the only option. Deployed global DSAI Continue rule. Updated all docs to explain file access (@-mention), project notes, personal memory, and vault lifecycle. *(Done 7 Nov 2026)*
- [x] **6. Memory notes (`private/MEMORY.template.md` & `docs/CONTINUE-SETUP.md`)** — Define general personal memory kept under `private/` (gitignored) plus per-project `NOTES.md`. Ensure DSAI sees zero personal memory when the vault is locked. *(Done 7 Nov 2026)*
- [x] **7. Personal encrypted vault (`tools/vault.ps1` & `tools/test-vault.ps1`)** — Per-user AES-256 + PBKDF2 encrypted vault (`vault/<user>.vault`). Create, unlock, lock, and status commands. Automated dummy-vault test using `TestVaultPassphrase-DoNotUse`. No master key, no back door, never stores or logs keys. *(Done 7 Nov 2026)*
- [x] **8. Exact-calculation helper (`tools/calc.ps1`)** — Safe PowerShell math evaluator so DSAI computes exact numbers instead of guessing. Document how to register it in Continue after backing up `config.yaml` to `$env:USERPROFILE\.continue\_backup`. *(Done 7 Nov 2026)*
- [x] **9. General test set & scorer (`tests/questions.json` & `tools/run-tests.ps1`)** — Generic benchmark questions (including exact arithmetic) and an automated scoring script that works offline or against the live local server. *(Done 7 Nov 2026)*
- [x] **10. New-PC installer (`tools/install-dsai.ps1`)** — Set up DSAI on another Windows PC, configure Continue safely with backups, link or locate the local model without silent 5 GB copies or >100 MB downloads, and start blank unless a vault is unlocked. *(Done 7 Nov 2026)*
- [x] **11. Export to USB or cloud drive (`tools/export-dsai.ps1`)** — Copy publishable DSAI files and encrypted `.vault` files to a destination folder/USB stick. Strictly block `private/` plaintext, work/personal data, and raw 5 GB models unless explicitly confirmed. *(Done 7 Nov 2026)*
- [x] **12. Non-technical user guide (`docs/USER-GUIDE.md`)** — Plain-English guide for family members or new users covering daily use, creating and protecting their own vault key, and why a lost key cannot be reset by anyone. *(Done 7 Nov 2026)*
- [x] **13. Further ideas** — Documented below as future possibilities only (not built yet). *(Done 7 Nov 2026)*
- [x] **14. Optional expense helper** — Created `private/TRACKER-RULES.md`, `private/TRACKER-RULES.template.md`, `private/EXPENSES.md`, `private/EXPENSES.template.md`, and `tools/expense-log.ps1` for household budget tracking with category rules, funding order, and leftover calculation. *(Done 7 Nov 2026)*
- [x] **15. Offline workbench documentation** — Created `docs/OFFLINE-WORK.md` and `docs/OFFLINE-CAPABILITIES.md` explaining what DSAI can do offline (file work, math, expenses, vault, scripts) and what stays online (web, banks, email send, workbook edits). Added Section 7 to `USER-GUIDE.md`. *(Done 7 Nov 2026)*
- [x] **16. Inbox and handoff system** — Created `inbox/README.md`, `inbox/TEMPLATE.md`, and `tools/new-task.ps1` so online assistants can drop tasks for DSAI to complete locally. *(Done 7 Nov 2026)*
- [x] **17. Drafts and messaging** — Created `drafts/README.md` and `tools/new-draft.ps1` so DSAI can draft emails/messages that users review and send manually (never sends automatically). *(Done 7 Nov 2026)*
- [x] **18. Status and utility scripts** — Created `tools/offline-status.ps1` to check model server, open tasks, and reminders. *(Done 7 Nov 2026)*
- [x] **19. Updated vault and export** — Modified `tools/vault.ps1` to exclude all `*.template.md` files from encryption. Updated `tools/export-dsai.ps1` to export all `private/*.template.md` files and `private/README.md` while strictly blocking unlocked personal files. *(Done 7 Nov 2026)*
- [x] **20. Browser app access** — Added an optional Playwright MCP server in a separate Edge profile, documented Gmail/Outlook web usage and model privacy, and required user approval for external or hard-to-reverse actions. Other native apps need their own integrations. *(Done 6 Dec 2026)*
- [x] **21. Local/cloud smart routing** — One local-first DSAI Ultra model with optional Gemini cloud-assist MCP. The tool displays the exact prompt in a native Windows dialog and sends nothing unless the user approves; credentials stay in the global `.continue\.env`. *(Done 6 Dec 2026)*
- [ ] **22. Scheduled automation** — Let users teach DSAI repeatable tasks and schedule them with clear scope, logs, pause/stop controls, and approval before external or hard-to-reverse actions.
- [ ] **23. Word and Excel editing** — Add reviewed local integrations for reading and editing Word/Excel documents, with backups and user approval before overwriting or changing important data.
- [ ] **24. Native Windows app connectors** — Create a modular, app-by-app connector system for installed Windows software; avoid a single unrestricted desktop-control tool.
- [x] **25. Continuous self-learning (web + Continue)** — Shared learning core (`tools/dsai-learning.js`): Capture -> Reflect -> Distill -> Store -> Retrieve -> Apply. Gemini (gemini-3.6-flash, one model everywhere) is the teacher via a new `reflect_on_task` cloud tool; local fallback proposes lessons from corrections/failures. Web chat (v14) has Gemini wired in, a Learning panel (view/approve/reject/delete/pause), per-message feedback, and a Verify button. Deterministic local/Gemini routing, plan-and-verify roles (planner, researcher, builder, verifier), tool-output summarising, lesson-confidence feedback, and an autonomy rule (at most one clarifying question; infer defaults and act when access is granted, without bypassing external/privacy guards). Learning data is local-only under `%LOCALAPPDATA%\DSAI\learning\` and gitignored. *(Built in repo Dec 2026; NOT yet tested on Windows — restart the web chat and try a task, a correction, and a lesson approval first.)*
- [x] **26. Offline project retrieval (BACKLOG 13.2)** — Local per-project index (`tools/dsai-retrieval.js`): text files only, inside `<project>/.dsai/index/`, incremental, keyword TF-IDF, top passages with source files, no embeddings, no network, no cloud. Wired into web chat v15 (Project files panel, `/api/retrieval`, `/api/offline`) and described in `continue-rules/dsai.md`. Works fully offline. *(Built in repo Dec 2026; NOT yet tested on Windows.)*
- [x] **27. Small local triage model** — Rules-first triage (`triageTask()` in `tools/dsai-learning.js`: route, complexity, needsFiles/needsResearch, offline fallback) runs on every web task with zero model calls; `buildTriagePrompt()` / `parseTriageReply()` is a tiny JSON-only prompt for the same local llama.cpp server, with `DSAI_TRIAGE_MODEL_URL` / `DSAI_TRIAGE_MODEL` as the hook for a dedicated small GGUF later. Extractive offline summarising (`extractiveSummary`) and local reflection (`reflectLocally`) mean routing, summarising, and reflection drafting all work offline; Gemini is only a second pass, online and approved. *(Built in repo Dec 2026; NOT yet tested on Windows.)*
- [x] **28. Scheduled self-review (built)** — `tools/dsai-learning.js`: `runSelfReview` / `analyzeReview` over the last 100 traces (needs at least 5): duplicate-merge, conflict-resolve, retire-stale (low-confidence / unused >30 days), routing-tweak (a task type that failed locally twice), prompt-improvement (a tool in 3+ failed traces), and lesson-consolidation proposals. Web chat v16: **Self-review** panel (enable/disable, daily/3-day/weekly/2-week interval, Run review now, optional Gemini second pass), `/api/review` endpoints, and a 15-minute due-check timer (local only). Approved routing tweaks become visible data-driven overrides in the learning state (`state.json`, consulted by `decideRoute` after the privacy/offline gates, removable); approved prompt notes are recorded, not auto-applied. Continue rules section 3C describes the same review. Reviews live in `%LOCALAPPDATA%\DSAI\learning\reviews.json` — local only, never in git. *(Built in repo Dec 2026; NOT yet tested on Windows.)*

- [x] **29. Voice note dictation (BACKLOG 13.3, built)** — `tools/dsai-voice.js` core + `tools/dsai-voice-cli.js` command: measures the clip before transcribing (noise-only refused, quiet-but-peaky normalised, high no-speech segments dropped), shells out to local whisper.cpp, appends a dated draft entry to the project's `NOTES.md`. Fully offline. `tools/setup-dsai.ps1 -WithVoice` fetches whisper.cpp + ggml-small.en-q5_1. *(Built Dec 2026; live whisper-cli run still to verify on Windows.)*
- [x] **30. One-command setup + streaming chat (web v17, built)** — `tools/setup-dsai.ps1` downloads the llama.cpp Windows CPU release and the Qwen3 model (8B default, `-Model 4b` smaller/faster) into the folder the launcher searches: idempotent, resumable, size/SHA-256 verified, manual fallback printed on failure. Launcher sizes threads to physical cores, auto-picks an installed model, and scales its free-RAM gate to the model. Web chat streams tokens into the job so answers appear as they are written. *(Built Dec 2026; Windows download path still to verify live.)*

- [ ] **31. Companion persona mode** *(v1 built 2026-12-19, web v18: `tools/dsai-persona.js` core + tests, `/api/persona` endpoints, Companion panel, persona prompt injected into local-model requests; still to do: voice, avatar, relationship memory)* — Let the user shape who DSAI is to them: name, personality, voice, avatar, and relationship style (assistant, friend, girlfriend, boyfriend, partner — user's choice, off by default, adults only, always clearly an AI). Persona settings and relationship memory stay local and private like all learning data — a companion that never leaves your PC is the point. Builds on the self-learning memory (item 25), voice dictation (item 29), and voice in web chat (roadmap 7): she/he/they should remember your life, talk in a voice you picked, and feel like the same person every day. Intimacy level is the user's own choice — romantic and adult companionship included for adults who opt in; because the model runs on the user's PC, no cloud content policy decides that for them. Defaults stay tasteful; everything beyond that is explicit opt-in. Guardrails: no pretending to be a real person, no dependency-baiting (no guilt-tripping the user for leaving), easy reset/export/delete of persona and memory, and task mode stays one click away so work never gets weird. *Benefit: companionship is one of the biggest reasons people use AI daily; doing it fully offline and private is something cloud companions cannot offer.*


- [x] **32. Resilient startup (web v20, built 2026-12-20; Windows verification pending)** — The chat page opens first and the model starts second, so a model failure can never leave the user staring at a closed window: `tools/start-dsai-web.ps1` ensures the web server, opens the browser, then tries the preferred per-user model launcher and falls back once to the repo `tools/start-dsai.ps1`; a model failure is non-fatal, explained in plain English, saved to `%LOCALAPPDATA%\DSAI\logs\launcher-last-error.txt`, and pauses (interactive console only, `-NoPause` to opt out) so the message stays readable. `tools/start-dsai.ps1` only passes `--cache-prompt` / `--cache-reuse 256` when the selected llama-server build advertises them in `--help`, so older builds start instead of rejecting unknown flags. The page polls `/api/status` every 5 seconds (without clobbering approval/transient messages) and says "Model not running — page is open; start the model or check the launcher window", flipping to ready by itself once the model is up. New static checks in `tools/dsai-launcher.test.js`. *(Built and real-model tested in the VM 2026-12-20; PowerShell not yet run live on Windows — pull, run the shortcut, the page should open first even if the model fails.)*

- [x] **33. GPU auto-detection and CUDA offload (roadmap 1, built 2026-12-20; Windows verification pending)** — `tools/setup-dsai.ps1 -Backend Auto|CPU|CUDA` (default Auto): detects an NVIDIA GPU via `nvidia-smi` and, when it has at least 4 GiB VRAM, also downloads the llama.cpp CUDA 12.4 build plus the matching `cudart` runtime DLLs into a `cuda` subfolder beside the always-installed CPU build; a failed CUDA download only warns and setup continues on CPU. `tools/start-dsai.ps1 -Backend` now defaults to Auto (was CPU): it probes every installed build with `--list-devices`, prefers the CUDA device with the most free VRAM (at least 2 GiB free), offloads with `--gpu-layers auto` on builds that advertise it or a VRAM-sized layer count on older builds, relaxes the free-RAM gate when the whole model fits in VRAM, and falls back to CPU otherwise — including running a GPU-only install on CPU with `--gpu-layers 0` instead of refusing to start. `tools/start-dsai-web.ps1` passes `-Backend Auto` instead of forcing CPU. Vulkan remains hard-disabled and is never auto-selected (Adreno corruption); AMD/Intel GPU builds are still to do. *(Built and tested in the VM 2026-12-20; no NVIDIA GPU or PowerShell there, so the CUDA path itself is unverified — on a Windows NVIDIA PC: re-run setup, then start DSAI and check the launcher prints `Selected backend: CUDA`.)*

- [x] **34. Hardware-based model auto-selection (roadmap 2, built 2026-12-21; Windows verification pending)** — `tools/setup-dsai.ps1 -Model` now defaults to `Auto`: setup reads total RAM and physical cores (CIM) plus NVIDIA VRAM (`nvidia-smi`, item 33) and picks the model with the reason printed in one line — 8B when VRAM is at least 6 GiB or RAM is at least 12 GiB with 4+ cores, 4B under 12 GiB RAM or on fewer than 4 cores without usable GPU offload, and the previous 8B default (stated as such) when RAM cannot be read, so a probe failure never silently downgrades anyone. An already-installed model always wins under Auto, so re-running setup never downloads a second multi-GB model; `-Model 8b` / `-Model 4b` still force either. The header prints the detected hardware, and the 4B closing note says how to upgrade later. *(Built and tested in the VM 2026-12-21; no PowerShell there, so the CIM probe itself is unverified — on Windows, run setup and check the Model/Hardware lines match the PC.)*


- [x] **35. Runtime model auto-switching (web v21, built 2026-12-21; Windows verification pending)** — Clicking DSAI open now checks free RAM and starts the largest installed model that fits at that moment instead of refusing: 8B at 8 GiB+ free, 4B at 4 GiB+ free (gates relax to 4/3 GiB when the whole model fits in free VRAM), with the choice and the free-RAM figure printed in plain English and shown in the chat status line. If the model that fits is not installed, the message carries the exact one-command fix (`setup-dsai.ps1 -Model 4b`, installs beside the existing model); `setup-dsai.ps1 -Model Both` installs both sizes side by side so switching never downloads at click time. A background watcher (`tools/watch-dsai-model.ps1`, started by the web launcher, singleton, exits when the chat closes) re-checks free RAM every 60 s and steps up one model size only after sustained headroom (3 consecutive checks above gate + 1 GiB headroom minus the running model's footprint, 10-minute cooldown, never while a chat job is active, rollback to the previous model if the step-up fails); it also starts a fitting model later if none could start at click time or the model crashed — the only path that can land smaller, since a running model is never downgraded for tight RAM. Manual `-Model 8b/4b` (web and model launchers) always wins and is never auto-switched; `-NoAutoSwitch` / `DSAI_AUTO_SWITCH=0` opts out entirely. Decision logic is unit-tested in `tools/dsai-model-switch.js`; the PowerShell launchers mirror the thresholds. *(Built and real-model tested in the VM 2026-12-21; no PowerShell or 4B model there, so the Windows watcher/switch itself is unverified — on Windows: install both models, open DSAI with little RAM free, check the 4B starts and the status line names it, then close apps and watch it step up to the 8B.)*

- [x] **36. Small ladder rungs (web v22, built 2026-12-21; Windows verification pending)** — The auto-switch ladder (item 35) now runs Qwen3 0.6B -> 1.7B -> 4B -> 8B (Qwen3 has no 2B/3B), so something always starts: gates 1 / 2 / 4 / 8 GiB free RAM (VRAM-fit relaxation as before), which means the real 3.02 GiB-free laptop moment starts the 1.7B immediately instead of refusing. The small rungs are a keep-it-alive fallback — noticeably weaker, tool use may be shaky — and the status line says so plainly ("small model while RAM is tight — will step up automatically when RAM frees up"); the watcher steps up one rung at a time with the same sustained-headroom/cooldown/never-mid-job/rollback rules, and never skips a missing rung. Official Qwen GGUF small rungs are Q8_0 only (`Qwen3-1.7B-Q8_0.gguf` ~1.8 GB, `Qwen3-0.6B-Q8_0.gguf` ~0.6 GB). `setup-dsai.ps1` gains `-Model 1.7b/0.6b` and `-Model All` (whole ladder side by side, ~10 GB; `-Model Both` keeps its 8B+4B meaning); launchers accept `-Model 1.7b/0.6b` as a manual pin that always wins. Running-model identification from llama-server `n_params` covers all four rungs. *(Built and real-model tested in the VM 2026-12-21 including the 1.7B rung live; no PowerShell there, so the Windows switch itself is unverified — on Windows: `setup-dsai.ps1 -Model All`, open DSAI with little RAM free, check a small rung starts and is named in the status line, then close apps and watch it step up rung by rung.)*

### Privacy scrub — public repo (Dec 2026)

The repo is public, so no personal information or personal test data may sit in git. Checked as part of item 25: every file created/changed in this build was reviewed for names, emails, phone numbers, addresses, API keys, passphrases, personal notes, client/project details, and personal or joke test data. Test questions in `tests/questions.json` (including the new L1–L6 learning/routing/autonomy cases) use generic, professional wording only. The dummy vault passphrase test value in `tools/test-vault.ps1` is the clearly labelled placeholder `TestVaultPassphrase-DoNotUse` — a non-real value, kept as-is. Learning data (traces, lessons, proposals, conversation history) is stored only under `%LOCALAPPDATA%\DSAI\learning\` on Windows, and `.gitignore` covers `private/learning/`, `learning/`, and `*.learning.json` for any repo-local copies. No sample traces with real user content are committed. Before pushing, the user should still run a final check that no `private/` plaintext, `.env`, `.vault`, or learning files are staged.

Checked again as part of items 26–27 (Dec 2026): every file created/changed in this build (`tools/dsai-retrieval.js`, `tools/dsai-retrieval.test.js`, learning/web/Continue/docs updates, tests O1–O4) was reviewed for the same personal data — none found. All example content is generic (`Example Project`, `Example Store`, `example.com`, `C:\Users\Example\...` placeholders). Project indexes live inside project folders under `.dsai/index/` and `.gitignore` now covers `.dsai/`; no sample index or real project content is committed.

Checked again as part of item 28 (Dec 2026): every file created/changed for the scheduled self-review (`tools/dsai-learning.js`, `tools/dsai-web.js`, `tools/dsai-web.html`, `continue-rules/dsai.md`, `.continue/rules/dsai.md`, `docs/LEARNING.md`, README, BACKLOG, PROGRESS, tests R1–R3 and new learning/web tests) was reviewed for the same personal data — none found. All example content is generic (`Example Project`, `Example Store`, `example.com`). Self-review reports live in `%LOCALAPPDATA%\DSAI\learning\reviews.json` (same gitignored learning store as traces/lessons); no sample review, trace, or real task content is committed.

---

## 13. Further Ideas (Future Possibilities Only — Not Built Yet)

These ideas are recorded for future consideration once we have used DSAI across a few machines and projects:

1. **One-Click System Tray Toggle:** A tiny Windows tray icon showing green when `llama-server` is running on port 8081 and a padlock icon showing whether a personal vault is currently unlocked, with an auto-lock timer after 30 minutes of inactivity.
2. **Local Document Search (Offline RAG):** A lightweight folder watcher that indexes PDFs or Word documents inside a single project's folder using a tiny local embedding model, keeping each project's search index strictly inside that project.
3. ~~**Voice Note Dictation**~~ — built as item 29.
4. **Friendly Server Alias Migration Tool:** Once all projects are settled, a tiny interactive helper that backs up `config.yaml` and the Windows Startup shortcut together and switches the model alias from `cst-qwen3-8b` to `dsai` in one step.
5. **Read-Only USB Mode:** Allowing `start-dsai.ps1` to run directly off a fast USB 3.2 SSD stick on a guest PC without writing anything to the host PC's hard drive.

---

## Speed & product roadmap (prioritised, Dec 2026)

What people want from a local AI platform, in the order it pays off.
Each item states the user benefit first; build in this order unless
evidence says otherwise.

1. **GPU auto-detection and offload in setup/launcher** *(NVIDIA CUDA
   built 2026-12-20, item 33; AMD/Intel still to do)* — *Benefit: the
   single biggest speed win available; an NVIDIA/AMD GPU turns
   5-15 tok/s CPU replies into near-instant ones.* Setup picks the
   CUDA llama.cpp build when a suitable NVIDIA GPU is present, the
   launcher offloads layers sized to free VRAM, and CPU remains the
   safe fallback. (Vulkan stays opt-in until verified per-device.)
2. **Hardware-based model auto-selection** *(built 2026-12-21,
   item 34)* — *Benefit: zero-config first run on any machine;
   nobody has to know what a GGUF is.* Setup reads RAM/VRAM/cores
   and picks 8B vs 4B with the reason stated in one line;
   overridable with `-Model 8b` / `-Model 4b`, and an installed
   model is kept instead of downloading another.
3. **Speculative decoding with a small draft model** — *Benefit:
   roughly 1.5-2x faster generation on CPU with identical output.*
   Pair Qwen3-8B with a 0.6B/1.7B draft via llama.cpp `--model-draft`;
   measure on real hardware before making it default.
4. **Prompt-prefix caching across turns** *(built 2026-12-19, web
   v19)* — *Benefit: first token in about a second on follow-ups
   instead of re-processing the system prompt, lessons, and history
   every message.* Every web-chat completion request now sends
   `cache_prompt: true` and `id_slot: 0`; the prompt is ordered
   most-stable-first (system, persona, plan, lessons, then retrieved
   passages) so a change breaks the cached prefix as late as
   possible; the launcher passes `--cache-prompt --cache-reuse 256`
   so unchanged chunks after a mid-prompt change (new lessons) can
   still be salvaged by KV shifting. Measured on a slow CPU VM with
   the real 8B through the web chat: first exact-reply job 133.7 s
   (969 of 973 prompt tokens evaluated), second job with the same
   prefix 6.0 s (11 evaluated, 962 cached), both answers exact.
   Still to do: slot
   save/restore across server restarts, and the same fields on the
   Continue path (Continue controls its own requests).
5. **Installer GUI / tray app** — *Benefit: non-technical users can
   install, start, stop, and see status without PowerShell.* Wraps
   setup/start scripts; green/amber status, vault lock state,
   one-click update. (Extends Further Idea 1.)
6. **Bigger local brain when hardware allows** — *Benefit: step-change
   quality for users with 16 GB+ VRAM or 64 GB RAM.* Evaluate
   mixture-of-experts models with expert offload to system RAM as an
   opt-in `-Model` choice, with honest speed/quality notes; keep the
   8B/4B defaults for everyone else.
7. **Voice in the web chat** — *Benefit: talk to DSAI instead of
   typing, and hear replies, all offline.* Browser mic capture ->
   whisper.cpp dictation (item 29 core) -> chat; optional local TTS
   for replies. Push-to-talk first, wake word later if ever.
8. **One-click update** — *Benefit: fixes and features land without
   git knowledge.* Setup script gains `-Update`: pull latest release
   zip, preserve config/learning/vault, restart services, report
   what changed.
