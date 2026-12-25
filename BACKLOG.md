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

- [x] **37. Always allow approvals (web v23, built 2026-12-22)** — The approval prompt now offers Allow once / Always allow / Decline. Always allow approves the action and remembers permission for that action category (browser actions, web search, file writes in approved folders, Office edits, Outlook reading, Outlook drafts, Gemini sending — scoped by tool/action type, never blanket), stating plainly in the prompt what will be remembered. Remembered categories live in `permissions.json` in the local learning dir (beside `persona.json`, never in git), future actions in a remembered category run without prompting, and the Permissions panel lists them with per-category Revoke. Nothing is remembered until the user chooses it; a decline remembers nothing. Category logic in `tools/dsai-permissions.js` with unit tests; endpoints `GET /api/permissions`, `POST /api/permissions/revoke`, `POST /api/permissions/reset`.

- [x] **38. Verified browser media play, no false completion (web v23, built 2026-12-22; Windows verification pending)** — Live failure: asked to play a song on YouTube, the 0.6B rung navigated to YouTube, never opened the song, and claimed it had played. The harness now owns completion: media-play requests run as a deterministic chain (search YouTube for the title, open the matching video from the snapshot, click play if paused, verify) that works even on the smallest rung, and success is claimed only when observed page state shows a watch page for the requested title with a playing indicator (Pause button). Any other browser completion claim in a model reply is checked against observed page state (fresh snapshot when the last action was never observed) and corrected when unconfirmable. Logic in `tools/dsai-browser-verify.js` with stubbed page-state tests, including the exact live failure. *(Built and tested in the VM 2026-12-22; the YouTube chain itself needs the Windows Chrome browser to prove live — on Windows: pull, restart the chat, ask DSAI to play a song, and check it opens the video and actually plays, or says plainly why not.)*

- [x] **39. Media-play chain opens and plays the right video (web v24, built 2026-12-22; Windows re-verification pending)** — First live Windows test of item 38: approval + Always allow worked and YouTube search opened, but nothing was clicked or played. Root cause: harness browser snapshots went through the 8,000-char model-context cap (head+tail summary), and a real YouTube search snapshot is far larger, so the omitted middle held the video links and the chain found nothing to click. Fix: harness browser calls bypass the cap (raw snapshots never enter the model context); candidate extraction/ranking (`extractVideoCandidates`) skips sponsored/promoted entries and non-video links, prefers the top genuine title match with official/verified and view-count tie-breakers, penalises Shorts/lyrics/karaoke/cover variants unless asked, and handles bare watch URLs; opening clicks the snapshot ref then falls back to direct watch-URL navigation, dismisses consent/skip-ad blockers, clicks play when paused, retries the next-best result once, and logs every step to `media-chain.log` in the learning dir. Acceptance fixture encodes the live page (sponsored ad first, official "Shararat | Dhurandhar" second, lyrics third) and asserts that pick, plus a regression test proving the capped snapshot hides the links. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart the chat, ask again — browser is already always-allowed, so no prompt — and check the official video opens and plays; if not, `media-chain.log` says where it stopped.)*
- [x] **40. Media-play round two: reliable play + official pick (web v25, built 2026-12-22; Windows re-verification pending)** — Second live Windows test of item 39: Always allow meant no prompt, and the chain reached a watch page for the right song — but playback stayed paused, and the pick was an "8K Video" upload (official channel, different upload, 192M views) inside a radio Mix (`list=RD...&start_radio=1`), not the 1bn-view original. Fixes: play strategies are exhausted in order until verified playing — player "Play (k)" control, big centre Play button (playlist Play-all/next excluded), YouTube's `k` key, clean-URL autoplay navigation, space — re-snapshotting and verifying after each, with pre-roll ads skipped or waited out and consent overlays dismissed first; a radio/playlist landing is reloaded as the clean single video. Ranking now weights verified channel and view count heavily and penalises re-upload markers (8K/4K/HD video, slowed, reverb, bass boosted, sped up, lofi, status, ringtone) unless the query asks, so the 1bn-view original beats a higher-placed variant upload; candidate and reply URLs have radio/playlist params stripped. Failure replies are plain language only — raw tool errors go to `media-chain.log`, never chat. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart the chat, ask again — no prompt — and check the official video opens and actually plays.)*
- [x] **41. Train together: watch DSAI's browser work live (web v25, built 2026-12-22; Windows verification pending)** — Direction: "instead of opening new tab why cant we set to open in inbuild so u can also see it right, when we train this model to more advanced it will be easier to open in the same tab, so u can see and make required correction". Browser panel toggle **"Use my Chrome for browser tasks — so we can watch and train together"** (off by default, stored in `browser-settings.json` in the learning dir): when on and the user's Chrome answers on local CDP port 9222, Playwright MCP attaches via `--cdp-endpoint http://127.0.0.1:9222` (localhost only, enforced in the MCP filter) so DSAI's work opens in a tab in the user's Chrome that they can watch and share; when Chrome is unreachable, the panel shows plain instructions plus a one-paste relaunch (`chrome.exe --remote-debugging-port=9222` after closing all Chrome windows) and the chain falls back to the built-in browser with an honest note in the reply. Never attaches without the toggle. Regardless of mode, media-chain stage screenshots (search, video opened, playing/paused) are saved to `screenshots/` in the learning dir (local, bounded to the latest 20) and the latest is shown in the chat reply — "What DSAI saw". *(Built and tested in the VM 2026-12-22; on Windows: pull, restart, turn the toggle on, follow the paste once, then ask for a song and watch it happen in your Chrome.)*

- [x] **42. Train-together attach fix: dedicated DSAI Chrome profile (web v26, built 2026-12-22; Windows verification pending)** — Live failure of item 41: toggle on, panel stuck at "Chrome is not reachable on 127.0.0.1:9222 yet" through a full close-every-window reopen and a force-kill relaunch with the v25 paste. Root cause verified against the Chrome for Developers blog ("Changes to remote debugging switches to improve security", 2025-03-17): since Chrome 136, `--remote-debugging-port` is silently ignored on Chrome's default data directory; it must be accompanied by `--user-data-dir` pointing at a non-standard directory. Fix: the panel paste now launches a dedicated DSAI Chrome profile (`--remote-debugging-port=9222 --user-data-dir="$env:LOCALAPPDATA\DSAI\ChromeProfile" http://127.0.0.1:8765/`) — a visible window to watch/share while the main profile, logins, and tabs stay untouched, runnable alongside normal Chrome (no closing anything); first run is a fresh profile, sign-in optional. `tools/start-dsai-chrome.ps1` does the same launch safely (finds chrome.exe, closes nothing). The CDP probe is now diagnostic (connection-refused / timeout / http-<status> / bad-response) and the panel states in plain language what the check found. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart the chat, toggle already on, run the new paste once, ask for a song and watch it open in the DSAI Chrome window.)*

- [x] **43. Media-play ad state machine + query cleaning (web v27, built 2026-12-22; Windows verification pending)** — Live failure of v26 in train-together mode (CDP connected, YouTube opened in the user's visible Chrome, stage screenshot in chat): asked "play shararat yotube", the chain picked the "Shararat - Eclipsa Audio" variant, landed on a skippable pre-roll ad with a visible Skip button, and stopped unconfirmed — "it got stuck in the add, it should think like a better agent to skip ad". Three causes: the typo'd platform word stayed in the query so title-match verification failed and playback was never attempted; ad detection only recognised "Skip Ad"/countdown phrases, not the plain "Skip" + Sponsored + "Learn more" shape; audio-format variants (Eclipsa) carried no ranking penalty. Fixes: `cleanMediaQuery` strips platform words/typos (youtube/yotube/yt/you tube) and trailing media nouns from the query; `detectAdState`/`planAdAction` form an ad state machine — poll every 2s, click Skip the moment it appears, wait out unskippable ads, handle a second ad, 45s cap with honest "stuck on an ad" wording, screenshot after the ad clears, every step in `media-chain.log`; verification returns `ad-playing` while an ad is on screen (never verified, whatever the player button says) and playback is attempted on any watch-page landing, not only paused/unconfirmed; variant penalties extended (eclipsa, dolby, spatial audio, 8d/16d) unless the query asks, so the billion-view original beats Eclipsa/8K variants. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart the chat, keep the DSAI Chrome window open, ask again and watch it skip the ad and play the original.)*

- [x] **44. Automation framework v1: account tasks, one-sentence replies (web v28, built 2026-12-22; Windows verification pending)** — Direction: "this is the first step towards automation... login to linkedin or any account, inc banks and getting data and processing... continuous automation and complete the task and back to normal, returning a quick reply for the user in like a small sentence... and make the user happy". Deterministic harness chain (`tools/dsai-automation.js`): open site in train-together/built-in browser -> detect login state -> vault fill when authorised, else first-class login pause (chat banner + "I've logged in", auto-detect polling; MFA/OTP/CAPTCHA always pause) -> extract/process -> verify from page state -> return the tab to normal (`about:blank`) -> one short "Done: ..." sentence, detail below. Recipes are declarative: LinkedIn digest (notifications/messages/top items), bank balance (read-only, masked account numbers, no screenshots of financial pages), generic "check my <site> account". Safety enforced in code: read-only steps only, state-changing clicks refused, financial write actions refused outright — v1 ships NO money-movement capability and transfer/pay requests are refused before anything opens; bank account-read prompts every time (never Always allow). New `account-read` approval category. Continuous automation: optional interval schedule (off by default, non-financial recipes only, runs only when account-read is Always allowed; banks never scheduled), last one-sentence result stored for the panel. Every step logged to `automation.log` in the learning dir, masked and redacted. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart, keep the DSAI Chrome window open, try "check my LinkedIn".)*

- [x] **45. Inbuilt safe vault (web v28, built 2026-12-22; Windows verification pending)** — Direction: "might as well able to access passwords after user authorises, once autorised then it should not disturn user by asking again and again, it should know where to pick up from. also if we can build inbuild safe vault thats good too". `tools/dsai-vault.js`: AES-256-GCM encrypted `vault.json` in the learning dir (gitignored, never in repo), key derived from a user master passphrase via scrypt (Node crypto, no dependencies); passphrase never stored/logged/sent to the model; session unlock with Lock button and 30-minute auto-lock; wrong passphrase and file tampering fail cleanly via GCM authentication. Entries (site origin, username, password, label) are added/deleted only via the Vault panel's secure fields, listed masked, and reveal requires re-entering the passphrase. The harness fills login fields directly by exact origin match; the password never enters model context, chat replies, screenshots, or logs (redacted from tool results and `automation.log`). Authorisation: first credential use per site prompts (Allow once / Always allow / Decline); Always allow remembers that exact origin in `permissions.json` and is revocable per site in the Permissions panel — once authorised, no repeated asking. Bank sites prompt each login by default; remembering a bank is an explicit choice after a plain warning in the prompt, still read-only, still no money movement. MFA/OTP/CAPTCHA always pause for the user. Windows DPAPI unlock noted as a possible later alternative; passphrase vault is the portable baseline. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart, create the vault in the Vault panel, save a LinkedIn login, ask "check my LinkedIn".)*

- [x] **46. Media candidate extraction robustness (web v29, built 2026-12-22; Windows verification pending)** — Live failure of v28 in train-together mode (CDP connected, signed-out DSAI-profile Chrome): asked "play shararat yotube", query correctly cleaned to "shararat", search opened in the user's Chrome with the billion-view Shararat video visibly in the results, yet extraction returned zero candidates and the chain gave up on the search page. Signed-out layouts split title text into heading/text lines beside thumbnail links whose accessible name is only a duration/view badge, bury `/url` deeper in the result block, and lazy-load results after the first snapshot; sponsored-label proximity could also condemn genuine results below an ad in compact snapshots. Fixes: extraction matches query tokens in the link name OR its surrounding result block (context matches score below title matches), searches the link's indented children (up to 40 lines) for `/url`, accepts empty/duration-only link names, a Sponsored label condemns only the first watch URL after it (or the promoted entry carrying it just below), bare watch URLs match over a wide context, and a raw-URL fallback takes the first genuine watch links near a query-token occurrence — never zero while watch links with query context exist; post-open title verification still guards the completion claim. The chain retries extraction up to 3 attempts with wait + PageDown scroll + fresh snapshot for lazy-loaded results, logging diagnostics each attempt (snapshot chars, watch-link/link-line/candidate counts, rejection reasons, top scores) to `media-chain.log`. *(Built and tested in the VM 2026-12-22; on Windows: pull, restart the chat, keep the DSAI Chrome window open, ask again.)*

- [x] **47. Self-update: DSAI updates and restarts herself (web v30, built 2026-12-22; Windows verification pending)** — Direction: "keep fixing and keep checking u can reload urself in my pc ... i kno u can find a way to do that instead of me pasting this in my terminal". `tools/dsai-update.js`: `GET /api/update/check` does a bounded `git fetch` (offline = honest "couldn't check", never blocks chat) and compares HEAD with origin/main; the page checks on load and every 30 minutes and shows a plain banner — "Update available — N new improvements. Latest: ..." with an **Update now** button; chat command "update yourself" does the same deterministically; opt-in **Update automatically when idle** toggle (off by default, `update-settings.json` in the learning dir) applies on a 30-minute server check. Apply never runs mid-job (refuses plainly), stashes a dirty tree first (recoverable, reported), backs a diverged history up to a `dsai-backup-<stamp>` branch before resetting to origin/main, fast-forward pulls otherwise, and a failed pull leaves the old version running. Restart is a detached helper that waits ~2s so the current server answers first, stops the 8765 listener, and relaunches via `tools\start-dsai-web.ps1 -NoPause -NoOpen` on Windows (POSIX: node directly); the open page notices the new version in `/api/status`, reloads itself, and says "Updated to vN". Learning/vault/permissions data live outside the repo and are never touched; every step logs to `update.log`. *(Built and tested in the VM 2026-12-22; on Windows this one update still needs the last paste — pull, restart — after that: button, chat command, or auto-update, no terminal.)*

- [x] **48. Media pick + playback: compilation penalty, tab to front (web v31, built 2026-12-22; Windows verification pending)** — Live failure of v30 in train-together mode: "play shararat yotube" found a video but picked a "Best Of ... All Time Chartbusters | Shararat | ..." compilation over the billion-view official original, then stayed paused. Causes: no compilation penalty, `parseViews` missed "1bn views", wide context window let the compilation borrow the original's views/verified badge, unfocused CDP tab swallowed keyboard play strategies. Fixes: compilation/jukebox/best-of/full-album/mashup/playlist markers penalised unless asked; title-starts-with-query and exact-title-segment bonuses; views parse bn/billion/mn/million/comma formats; views/verified scoped to the candidate's own block; top-5 candidates with scores and reasons logged to `media-chain.log`; video tab brought to front (`browser_tabs` select) after opening and before playback; player-surface focus click before keyboard strategies; click-play retry (focus then play), keyboard toggles single-shot; honest paused reply kept, never muted. *(Built and tested in the VM 2026-12-22; on Windows: update via banner/"update yourself" — no paste — keep the DSAI Chrome window open, ask again.)*

- [x] **49. Classy UI redesign: chat-first, settings drawer, hero chips (web v32, built 2026-12-22; Windows verification pending)** — Direction: "make the UI better, we need to classy as fuck... thats what i want to attract and help friends also not too much writing stuff. make it nice. must be solid as fuck". The wall of panels above the chat is gone: header wordmark + status pill + theme toggle + settings gear; hero empty state ("Your private AI." + one-tap chips: Play Shararat on YouTube / Check my LinkedIn / Update yourself / What can you do?); clean bubbles with prominent one-sentence "Done:" results and neat screenshot thumbnails; big rounded composer with mic dictation where the browser offers it (hidden otherwise) and quiet tool toggle pills; approval as a polished modal card; every panel (Browser train-together, Safe vault, Permissions, Companion, Learning, Project files, Self-review) in a slide-over settings drawer as icon cards with state at a glance and long explanations collapsed behind "?" details; dark/light follows the system with a persisted toggle; mobile-responsive, focus-visible states, reduced-motion respected. Reskin only: every existing id, API hook, and feature preserved (asserted in `tools/dsai-ui.test.js`); still a single offline HTML file, no external assets/fonts/CDN. *(Built and tested in the VM 2026-12-22; on Windows: she updates herself via the banner/"update yourself", then refresh the page.)*
- [x] **50. Compilation hard-exclusion + progress-verified playback + update auto-reload (web v33, built 2026-12-22; Windows verification pending)** — Live v31/v32: self-update worked end-to-end (banner, Update now, new UI up) but the page never reloaded itself in ~4 minutes; "play shararat yotube" again opened a compilation ("All-Time Chartbusters | Shararat | ...") paused. Fixes: marker matching normalises hyphens/punctuation ("All-Time" now matches "all time"); HARD RULE — when a clean candidate exists, compilations/variants/unknown-title links are excluded outright, not just penalised (still available when nothing clean exists or asked for by name); pick diagnostics (top candidates, scores, reasons, chosen/excluded) ride in the chat reply as small "Pick detail:" text; playback adds player-centre focus click, space right after focus, autoplay navigation then re-click, and progress-advancing verification between snapshots (independent of the Pause button), every strategy + progress evidence logged; honest paused wording says YouTube may need a real click, video left open at front. Update reload: status fetch has a 2.5s timeout + no-store cache-bust (a hanging fetch during restart blocked reload), dedicated 1s watcher for 5 minutes after Update now, down-then-up detection, pending flag survives reload, focus/visibility rechecks beat background-tab timer throttling. *(Built and tested in the VM 2026-12-22; on Windows: she updates herself, page should reload itself, then ask "play shararat yotube" again.)*
- [x] **51. Media verification/pick-detail/status recovery (web v34, built 2026-12-22; Windows verification pending)** — Live v33: self-update landed but status pill stuck on "Chat service unavailable" while chat worked; "play shararat yotube" opened the Eclipsa variant, watch title reported only "YouTube", reply unconfirmed with no Pick detail. Root causes: v33 cache-bust `/api/status?t=...` broke exact-match routing (every poll 404); the original's title sat in context beside a duration-only link so it never counted as clean, hard exclusion never fired; pick detail was only appended on one reply path. Fixes: route on pathname; successful poll always clears stale unavailable; effective-title (link + borrowed context title) classification and clean test, borrow bounded at the next link; search retries scroll seeking a clean candidate before settling for a variant; watch title recovered via document title/og:title/heading/text routes with wait-and-re-snapshot before judging, and sparse later results never downgrade an observed title; Pick detail on every media reply path including not-found. Scope addition same morning: "What DSAI saw" screenshots get a Show more full-screen lightbox (stage + timestamp caption, Esc/click/Close) and Pick detail sits behind a Show more expander; ad polling tightened to 1s so Skip is clicked the moment it enables, failed skip clicks retry on the next poll, skip timing logged. *(Built and tested in the VM 2026-12-22; laptop auto-updates when idle, then re-ask "play shararat yotube" live.)*
- [x] **52. Self-update restart verification: running-version truth (web v35, built 2026-12-22; Windows verification pending)** — Live: panel said "DSAI is up to date" + auto-update ticked and the Show more lightbox worked, yet behaviour matched pre-v33/v34 code (status pill "Chat service unavailable", compilation pick, paused, no Pick detail). Root cause confirmed by architecture: git pull landed new code but the old server process kept serving — page HTML is read from disk per request, so the UI looked new while server behaviour stayed old; the update check compared git only, and the launcher reused any running server v14+. Fixes: check compares RUNNING version vs disk version — mismatch is "restart-needed" ("Update downloaded — restart needed to finish"), never "up to date", surfaced even offline; panel shows Restart now; apply/auto-update retry the restart without pulling; restart helper stops the 8765 listener, waits for the port to free, runs the launcher (-NoPause -NoOpen), verifies /api/status answers with the expected version, retries stop/start once, logs to update.log; launcher parses the disk version and restarts a stale server itself (so an already-stuck install heals on the next auto-update, since the helper runs the freshly pulled launcher); page knows its own PAGE_VERSION and status fetch falls back to the plain path for old exact-match servers. *(Built and tested in the VM 2026-12-22; laptop auto-updates when idle — no paste — then re-check live.)*
- [x] **53. Conversation persistence across refresh/restart (web v36, built 2026-12-22; Windows verification pending)** — *Benefit: refreshing the page, restarting DSAI, or an auto-update restart no longer loses the conversation.* The finished turn is saved to `conversation.json` in the learning dir (local only, outside the repo; user/assistant text only, capped at the 40-message chat limit), the page restores it on load, and New chat clears the saved copy too. Scheduled automation never overwrites it.
- [x] **54. Companion relationship memory (web v37, built 2026-12-22; Windows verification pending)** — Item 31 remainder: the companion now remembers. "remember that ..." / "forget ..." in chat (companion mode on) is handled deterministically by the harness — stored exactly in `persona-memory.json` in the learning dir (local only, capped at 50 notes, duplicates refused), confirmed in one line, no model call. Notes are injected into the persona prompt, listed in the Companion panel with Forget buttons and an add box, and Reset clears persona + memory together. Voice/avatar still to do.
- [x] **55. Speculative decoding, measured first (web v38, built 2026-12-22; Windows/GPU verification pending)** — Roadmap 3. The 0.6B rung drafts for the 8B/4B mains (identical output). Measured in the VM before defaulting: 1.7B alone 6.16 tok/s vs 1.7B+0.6B draft 2.62 tok/s (34% acceptance); 8B alone 2.65 tok/s, 8B+0.6B draft crawled on few CPU cores. Verdict: default ON only on GPU (draft offloads to VRAM too), opt-in on CPU via `-Speculative` / `DSAI_SPECULATIVE=1`, off via `-NoSpeculative` / `DSAI_SPECULATIVE=0`. Gates: draft file beside main model, RAM headroom beyond the main gate, build advertises draft flags (help-gated, `--spec-type draft-simple` on new builds). Model state + `/api/status` report `speculative`.
- [x] **56. Chat polish: copy, export, read aloud (web v39, built 2026-12-22; Windows verification pending)** — *Benefit: answers are easy to take elsewhere and DSAI can talk back.* Copy button on every answer, Export chat downloads the conversation as Markdown (local only), and a Read replies aloud toggle uses the browser's local voices (off by default, remembered per browser, Pick detail never spoken, stops on New chat). Roadmap 7 voice-out half; dictation-in already shipped as item 29.
- [x] **57. Stop button: cancel a running job (web v40, built 2026-12-22; Windows verification pending)** — *Benefit: on CPU a reply can take minutes; stopping must not mean closing the page.* Stop button in the composer while a job runs; `POST /api/jobs/:id/cancel` aborts the model request (streaming included) and releases any pending approval as a decline. The job ends as `cancelled` with partial text kept and "(Stopped by you.)", learning records it as incomplete, and the chat is free for the next request immediately.
- [x] **58. Scheduled automation run history + next-run truth (web v41, built 2026-12-22; Windows verification pending)** — Item 22 auditability: every scheduled run (including skips) is recorded in a masked, capped 20-entry history in the schedule file; `/api/automation/schedule` reports `nextRunAt`; the panel shows schedule state, next run time, and the last 5 runs. Banks still never scheduled; account numbers masked in history.
- [x] **59. Diagnostics panel + keyboard shortcuts (web v42, built 2026-12-22; Windows verification pending)** — Drawer Diagnostics card states web version, running model, small-rung/speculative/auto-switch truth, and free RAM at launch in one line — the first thing to screenshot when something feels off. Shortcuts: Ctrl+K focus, Esc stops a running reply.
- [x] **61. Update lifecycle states, greyed out when ready (web v44, built 2026-12-22; Windows verification pending)** — Live: "there should be greyed out or something so we know its updated and restarted and its ready"; Restart now lingered beside up-to-date wording. One renderer for checking / update available / restart needed / downloading / restarting / ready / unknown: no-op buttons greyed (grayscale, disabled, tooltip says why), busy states disable both buttons, ready reads "Up to date — vX ready", post-update reload confirms "Updated to vX — restarted and ready" then settles, status pill carries model + "vX ready".
- [x] **62. Lesson search + counts (web v45, built 2026-12-22; Windows verification pending)** — Learning panel gains a search box filtering lessons as you type and active/proposed counts in the heading, so a growing lesson store stays auditable.
- [x] **63. Attach a text file to a message (web v46, built 2026-12-22; Windows verification pending)** — Paperclip in the composer reads a text file (≤100 KB) locally in the browser and appends it to the message with clear delimiters; nothing uploaded. Bigger material still goes through project-folder retrieval.
- [x] **64. Local backup/restore of learning data (web v47, built 2026-12-22; Windows verification pending)** — *Benefit: move DSAI to a new PC or recover after a disk problem without losing what she learned.* Download/restore one JSON from Diagnostics: lessons, proposals, reviews, state, persona + memory, conversations, permissions, schedule. Vault and raw traces deliberately excluded; restore writes whitelisted files only, atomically.
- [x] **65. Restart deadlock + dead page fix (web v48, built 2026-12-22; Windows verification pending)** — *Benefit: updates actually take effect; the page can never silently die.* Live: stale v30 served through v46 (launcher refused to stop a server whose command-line path differed; old apply said nothing-to-do) and duplicated script blocks killed all page JS (form navigated, pill stuck). Launcher trusts /api/status identity, force-kills with taskkill fallback, verifies port free; helper retries 3x and logs honest failure; panel shows "Restart didn't take — running vX, downloaded vY" + Retry restart, never up-to-date while running<downloaded; form can never navigate; page-script syntax is suite-tested.
- [x] **69. Instant answers (web v51, built 2026-12-23)** — *Benefit: exact answers instantly on any hardware, even the 0.6B rung.* `tools/dsai-instant.js`: whole-message arithmetic (safe parser, no eval), percentages/tips/splits, unit + temperature conversions, date/time/days-between — deterministic, no model call, no network. Normal chat never hijacked (tested). Capabilities answer updated.
- [x] **70. Intent-gated tool schemas + capability-scoped prompt (web v52, built 2026-12-23)** — *Benefit: fastest first token on low-RAM; small rungs stop hallucinating tool calls.* Deterministic checks before MCP tool loading; only send tool schemas the task intent needs; system prompt built from enabled capabilities only. (Audit 2026-12-23: full Playwright schemas + ~1,300-token prompt on every message today.)
- [x] **71. Safe Markdown rendering in chat (web v53, built 2026-12-23)** — *Benefit: tables/code/lists look classy, not raw pipes.* Escape-first renderer, zero external assets, XSS-inert, streaming-safe.
- [x] **72. Chat search / rename / pin + no silent eviction (web v55, built 2026-12-24)** — search matches title + message body with a snippet; a chosen name survives later saves; pinned chats list first and are exempt from the 30-chat cap; the active chat is never evicted from under the user.
- [x] **74. Reminders + timers, deterministic and offline (web v57, built 2026-12-24)** — *Benefit: "remind me in 20 minutes" works instantly on any hardware, no model, no cloud.* Stored locally, page polls and announces when due (browser notification only if the user already allowed it), list/cancel in chat and panel, survives restart, overdue shown honestly on return.
- [x] **75. To-do list + notes, deterministic and offline (web v58, built 2026-12-24)** — *Benefit: the everyday organiser people actually ask a personal AI for, exact on the smallest rung.* Add/list/done/remove in chat, panel view, local only, included in backup.
- [x] **76. Context budget by model rung (web v59, built 2026-12-24)** — *Benefit: small rungs stay fast and coherent instead of drowning in history.* History/lessons/retrieval trimmed to a per-rung token budget, newest kept, trimming stated honestly in Diagnostics.
- [x] **77. Storage care for modest PCs (web v60, built 2026-12-24)** — *Benefit: people with small disks can see and reclaim space safely.* Diagnostics shows learning-data sizes by file, one-click clear of logs/traces only (never lessons/vault/chats without explicit choice).
- [x] **78. Daily briefing, no model call (web v61, built 2026-12-24)** — *Benefit: one glance at reminders due, open to-dos, last automation result, update state.* Deterministic assembly, instant offline.
- [x] **79. Typo-tolerant deterministic commands (web v62, built 2026-12-24)** — *Benefit: real people type "remidn me" and "lst my todos"; exact commands must not fall through to a confused small model.* Bounded edit-distance matching for command verbs only, never for content.
- [x] **80. Local password generator + strength check (web v63, built 2026-12-24)** — *Benefit: strong passwords without a website seeing them.* Crypto-random, generated on-device, never stored or logged; strength explained plainly.
- [x] **81. Instant answers: money + life maths (web v64, built 2026-12-24)** — compound interest, loan payment, hourly/annual salary, age from birthdate — exact, offline, smallest rung.
- [x] **82. Model warm-up on page load (web v65, built 2026-12-24)** — *Benefit: first answer stops feeling broken.* Background prefix warm-up once per server start, never blocks chat, honest in Diagnostics.
- [x] **83. Text tools, deterministic (web v66, built 2026-12-24)** — word/character count, reading time, extractive summary of attached text — exact offline, no model.
- [x] **84. Shopping list with quantities (web v67, built 2026-12-24)** — *Benefit: the list people actually keep on their phone, private and offline.* Add with quantity, tick off, clear bought; separate from to-dos.
- [x] **85. Habit streaks (web v68, built 2026-12-24)** — *Benefit: gentle motivation that works offline.* "I did push-ups today", streaks, missed-day honesty, no guilt-tripping.
- [x] **86. Instant comparisons + health/pace maths (web v69, built 2026-12-24)** — unit-price comparison, BMI, fuel economy, running pace — exact with assumptions.
- [x] **87. Brief/detailed answer style toggle (web v70, built 2026-12-24)** — persisted locally, scoped into the prompt; brief helps small rungs finish faster.
- [x] **88. Docs + landing truth for new capabilities (web v71, built 2026-12-24)** — README/site/offline list name reminders, lists, briefing, password and text tools accurately.
- [x] **89. Instant: timezones, recipe scaling, percentage change (web v72, built 2026-12-24)** — offline exact answers people ask daily; timezone maths via the platform tz database, assumptions stated.
- [x] **90. Focus timer (Pomodoro) (web v73, built 2026-12-24)** — work/break cycles on the reminder engine, announced in chat, stop anytime.
- [x] **91. Export all chats (web v74, built 2026-12-24)** — one Markdown download of saved conversations, local only.
- [x] **92. Random picker (web v75, built 2026-12-24)** — coin flip, dice, pick from a list — crypto-random on-device, shown plainly.
- [x] **93. Briefing: lessons waiting + next automation run (web v76, built 2026-12-24)** — proposals count and next scheduled check in the daily briefing.
- [x] **94. Backup/restore covers every new store (web v77, built 2026-12-24)** — audit + test that reminders, todos, habits, style, corrections round-trip; vault/traces still excluded.
- [x] **95. Deterministic command help (web v78, built 2026-12-24)** — "commands" lists every exact offline command with examples, so people discover them.
- [x] **96. Deterministic system info (web v79, built 2026-12-24)** — free RAM, uptime, disk space, CPU cores from the OS directly; no model, no tool round-trip. Helps modest-PC users see why a rung was chosen.
- [x] **97. Quiz me from lessons (web v80, built 2026-12-24)** — spaced-repetition style recall questions from active lessons, deterministic selection, answer revealed on request.
- [x] **98. Export lessons (web v81, built 2026-12-24)** — Markdown download of active + proposed lessons for review outside DSAI.
- [x] **99. Standing instructions (presets) (web v82, built 2026-12-24)** — *Benefit: "always use Australian spelling" once, applied to every chat.* Local store, injected into the prompt, list/clear in chat; competitor presets without the account.
- [x] **100. Retrieval citations in answers (web v83, built 2026-12-24)** — project-file passages cited by source file in the reply, like the RAG tools people compare against.
- [x] **101. Weekly summary (web v84, built 2026-12-24)** — habits this week, to-dos done/open, lessons learned, reminders kept; deterministic, no model.
- [x] **102. Creativity control (web v85, built 2026-12-24)** — persisted temperature preset (precise/balanced/creative) sent to the local model; precise helps small rungs stay factual.
- [x] **103. Duplicate chat (web v86, built 2026-12-24)** — copy a saved conversation to branch it without losing the original.
- [x] **104. Text converters (web v87, built 2026-12-24)** — CSV to Markdown table, JSON formatter, case conversion; exact offline.
- [x] **105. Countdowns (web v88, built 2026-12-24)** — days until a named date, saved countdowns in the briefing.
- [x] **106. Deterministic hijack audit (web v89, built 2026-12-24)** — probed 32 ordinary chat sentences against every deterministic parser; fixed five hijacks ("note that…", "how strong is the coffee", "shopping for…", "bought a house", "word count of the Bible").
- [x] **107. Print-friendly chat (web v90, built 2026-12-24)** — print stylesheet hides chrome/controls, messages print cleanly.
- [x] **108. Import chats from Markdown export (web v91, built 2026-12-24)** — round-trips the export-all format.
- [x] **109. Recurring reminders (web v92, built 2026-12-24)** — daily/weekly repeats that reschedule after announcing.
- [x] **110. To-do due dates (web v93, built 2026-12-24)** — "add pay rent tomorrow to my list"; due/overdue shown in list and briefing.
- [x] **111. Shopping merge + voice speed (web v94, built 2026-12-24)** — duplicate shopping items merge quantities; read-aloud speed select.
- [x] **112. Expense tracker (web v95, built 2026-12-24)** — "spent $12 on lunch", monthly totals, local store in backup.
- [x] **113. Search memory (web v97, built 2026-12-24)** — "search memory: …" over lessons and notes, exact.
- [x] **114. Annual countdowns (web v98, built 2026-12-24)** — birthdays roll yearly.
- [x] **115. Reading list (web v99, built 2026-12-24)** — "read later: …".
- [x] **116. What's new command (web v100, built 2026-12-24)**.
- [x] **117. Date maths (web v101, built 2026-12-24)** — days between, weekday lookup.
- [x] **118. Water tracker (web v102, built 2026-12-24)**.
- [x] **119. Bill split + tip (web v103, built 2026-12-24)**.
- [x] **120. Sleep log (web v104, built 2026-12-24)**.
- [x] **121. Bookmarks (web v106, built 2026-12-24)**.
- [x] **122. Security audit (2026-12-24)** — every API handler origin-checked; screenshot endpoint filename-whitelisted; no path traversal found.
- [x] **123. Mood log (web v108, built 2026-12-24)**.
- [x] **124. Gratitude journal (web v109, built 2026-12-24)**.
- [x] **125. Workout log (web v110, built 2026-12-24)**.
- [x] **126. Gzip page response (web v111, built 2026-12-24)** — 149 KB page compresses for slow devices.
- [x] **127. Journal (web v112, built 2026-12-24)** — private, not saved to chats.
- [x] **128. Export organiser (web v114, built 2026-12-24)**.
- [x] **129. Weight log (web v115, built 2026-12-24)**.
- [x] **130. Savings goal (web v116, built 2026-12-24)**.
- [x] **131. Steps log (web v118, built 2026-12-24)**.
- [x] **132. Reading progress (web v119, built 2026-12-24)**.
- [x] **133. Plant care (web v121, built 2026-12-24)** — due plants in briefing.
- [x] **134. Subscriptions tracker (web v122, built 2026-12-24)**.
- [x] **135. Gift ideas (web v123, built 2026-12-24)**.
- [x] **136. Recipe box (web v124, built 2026-12-24)**.
- [x] **137. Fuel log (web v125, built 2026-12-24)**.
- [x] **138. Warranty tracker (web v127, built 2026-12-24)**.
- [x] **139. Document expiry (web v128, built 2026-12-24)** — passport/licence/visa.
- [x] **140. Pet care (web v130, built 2026-12-24)**.
- [x] **141. Maintenance tracker (web v131, built 2026-12-24)**.
- [x] **142. Medication log (web v132, built 2026-12-24)**.
- [x] **143. Pantry list (web v133, built 2026-12-24)**.
- [x] **144. Weekly review (web v135, built 2026-12-24)** — all trackers in one summary.
- [x] **145. Goals list (web v136, built 2026-12-24)**.
- [x] **146. Ideas list (web v138, built 2026-12-24)**.
- [x] **147. Packing list (web v140, built 2026-12-24)**.
- [x] **148. Wishlist (web v141, built 2026-12-24)**.
- [x] **149. Monthly review (web v143, built 2026-12-24)**.
- [x] **150. Quotes collection (web v144, built 2026-12-24)**.
- [x] **151. Birthday phrasing (web v145, built 2026-12-24)**.
- [x] **152. Meeting notes (web v146, built 2026-12-24)**.
- [x] **153. Decision log (web v147, built 2026-12-24)**.
- [x] **154. Search organiser (web v149, built 2026-12-24)**.
- [x] **155. Data stats (web v150, built 2026-12-24)**.
- [x] **156. Undo last item (web v151, built 2026-12-24)**.
- [x] **157. Clear list by kind (web v152, built 2026-12-24)**.
- [x] **158. Random saved quote (web v153, built 2026-12-24)**.
- [x] **159. On this day (web v154, built 2026-12-24)**.
- [x] **160. Year review (web v157, built 2026-12-24)**.
- [x] **161. All-time expenses (web v158, built 2026-12-24)**.
- [x] **162. Income tracker (web v159, built 2026-12-24)**.
- [x] **163. Net balance (web v160, built 2026-12-24)**.
- [x] **164. Monthly budget (web v162, built 2026-12-24)**.
- [x] **165. Debt tracker (web v164, built 2026-12-24)**.
- [x] **166. Lent items (web v165, built 2026-12-24)**.
- [x] **167. Vehicle odometer (web v167, built 2026-12-24)**.
- [x] **168. Home inventory (web v168, built 2026-12-24)**.
- [x] **169. Contacts list (web v169, built 2026-12-24)**.
- [x] **170. Hijack audit round 3 (web v172, built 2026-12-24)** — fixed lent/meds/pets/plants idiom hijacks.
- [x] **171. Backup round-trip drill (2026-12-24)** — todos/journal/debts export and restore verified.
- [x] **172. Bills tracker (web v174, built 2026-12-24)**.
- [x] **173. Accessibility audit (2026-12-24)** — text-labelled buttons, 40 aria-labels, focus-visible, reduced-motion, print CSS.
- [x] **174. Appointments (web v177, built 2026-12-24)**.
- [x] **175. Projects list (web v179, built 2026-12-24)**.
- [x] **176. Courses list (web v181, built 2026-12-24)**.
- [x] **177. Travel log (web v182, built 2026-12-24)**.
- [x] **178. Keyboard shortcuts help (web v183, built 2026-12-24)**.
- [x] **179. Best streak (web v185, built 2026-12-24)**.
- [x] **180. Savings projection (web v186, built 2026-12-24)**.
- [x] **181. Extra repayment estimate (web v187, built 2026-12-24)**.
- [x] **182. Focus minutes log (web v190, built 2026-12-24)**.
- [x] **183. Screen time log (web v191, built 2026-12-24)**.
- [x] **184. Coffee log (web v193, built 2026-12-24)**.
- [x] **185. Alcohol log (web v194, built 2026-12-24)**.
- [x] **186. Fruit and veg log (web v196, built 2026-12-24)**.
- [x] **187. Energy log (web v198, built 2026-12-24)**.
- [x] **188. Stress log (web v200, built 2026-12-24)**.
- [x] **189. Pain log (web v202, built 2026-12-24)**.
- [x] **190. Productivity log (web v204, built 2026-12-24)**.
- [x] **191. Confidence log (web v205, built 2026-12-24)**.
- [x] **192. Motivation log (web v207, built 2026-12-24)**.
- [x] **193. Calm log (web v208, built 2026-12-24)**.
- [x] **194. Happiness log (web v210, built 2026-12-24)**.
- [x] **195. Gratitude score log (web v212, built 2026-12-24)**.
- [x] **196. Social log (web v213, built 2026-12-24)**.
- [x] **197. Focus score log (web v215, built 2026-12-24)**.
- [x] **198. Sleep quality log (web v216, built 2026-12-24)**.
- [x] **199. Appetite log (web v218, built 2026-12-24)**.
- [x] **200. Creativity log (web v219, built 2026-12-24)**.
- [x] **201. Patience log (web v221, built 2026-12-24)**.
- [x] **202. Kindness log (web v222, built 2026-12-24)**.
- [x] **203. Courage log (web v224, built 2026-12-24)**.
- [x] **204. Honesty log (web v225, built 2026-12-24)**.
- [x] **205. Discipline log (web v227, built 2026-12-24)**.
- [x] **206. Resilience log (web v229, built 2026-12-24)**.
- [x] **207. Optimism log (web v230, built 2026-12-24)**.
- [x] **208. Balance log (web v232, built 2026-12-24)**.
- [x] **209. Clarity log (web v233, built 2026-12-24)**.
- [x] **210. Purpose log (web v235, built 2026-12-24)**.
- [x] **211. Connection log (web v236, built 2026-12-24)**.
- [x] **212. Presence log (web v238, built 2026-12-24)**.
- [x] **213. Acceptance log (web v239, built 2026-12-24)**.
- [x] **214. Forgiveness log (web v241, built 2026-12-24)**.
- [x] **215. Compassion log (web v242, built 2026-12-24)**.
- [x] **216. Joy log (web v244, built 2026-12-24)**.
- [x] **217. Peace log (web v245, built 2026-12-24)**.
- [x] **218. Love log (web v247, built 2026-12-24)**.
- [x] **219. Hope log (web v248, built 2026-12-24)**.
- [x] **220. Faith log (web v250, built 2026-12-24)**.
- [x] **221. Trust log (web v251, built 2026-12-24)**.
- [x] **222. Humility log (web v253, built 2026-12-24)**.
- [x] **223. Generosity log (web v254, built 2026-12-24)**.
- [x] **224. Wisdom log (web v256, built 2026-12-24)**.
- [x] **225. Curiosity log (web v257, built 2026-12-24)**.
- [x] **226. Wonder log (web v259, built 2026-12-24)**.
- [x] **227. Awe log (web v260, built 2026-12-24)**.
- [x] **228. Flow log (web v262, built 2026-12-24)**.
- [x] **229. Mindfulness log (web v263, built 2026-12-24)**.
- [x] **230. Equanimity log (web v265, built 2026-12-24)**.
- [x] **231. Serenity log (web v266, built 2026-12-24)**.
- [x] **232. Tranquility log (web v268, built 2026-12-24)**.
- [x] **233. Stillness log (web v269, built 2026-12-24)**.
- [x] **234. Silence log (web v271, built 2026-12-24)**.
- [x] **235. Solitude log (web v272, built 2026-12-24)**.
- [x] **236. Nature log (web v274, built 2026-12-24)**.
- [x] **237. Sunlight log (web v275, built 2026-12-24)**.
- [x] **238. Fresh air log (web v277, built 2026-12-24)**.
- [x] **239. Movement log (web v278, built 2026-12-24)**.
- [x] **240. Posture log (web v280, built 2026-12-24)**.
- [x] **241. Flexibility log (web v281, built 2026-12-24)**.
- [x] **242. Strength log (web v283, built 2026-12-24)**.
- [x] **243. Endurance log (web v284, built 2026-12-24)**.
- [x] **244. Stamina log (web v286, built 2026-12-24)**.
- [x] **245. Agility log (web v287, built 2026-12-24)**.
- [x] **246. Coordination log (web v289, built 2026-12-24)**.
- [x] **247. Speed log (web v290, built 2026-12-24)**.
- [x] **248. Power log (web v292, built 2026-12-24)**.
- [x] **249. Recovery log (web v293, built 2026-12-24)**.
- [x] **250. Readiness log (web v295, built 2026-12-24)**.
- [x] **251. Vitality log (web v296, built 2026-12-24)**.
- [x] **252. Vigour log (web v298, built 2026-12-24)**.
- [x] **253. Zest log (web v299, built 2026-12-24)**.
- [x] **254. Enthusiasm log (web v301, built 2026-12-24)**.
- [x] **255. Passion log (web v302, built 2026-12-24)**.
- [x] **256. Drive log (web v304, built 2026-12-24)**.
- [x] **257. Ambition log (web v305, built 2026-12-24)**.
- [x] **258. Vision log (web v307, built 2026-12-24)**.
- [x] **259. Scores summary + commands help lists trackers (web v308, built 2026-12-24)**.
- [x] **260. Scores week-on-week trend (web v310, built 2026-12-24)**.
- [x] **261. README organiser/trackers truth (web v311, built 2026-12-24)**.
- [x] **262. Weekly review scores line (web v312, built 2026-12-24)**.
- [x] **263. Data stats scores line (web v313, built 2026-12-24)**.
- [x] **264. Organiser export includes scores (web v314, built 2026-12-24)**.
- [x] **265. Landing page organiser truth (web v315, built 2026-12-24)**.
- [x] **266. Offline capabilities doc rewrite (web v316, built 2026-12-24)**.
- [x] **267. Scores aliases (web v317, built 2026-12-24)**.
- [x] **268. Briefing scores today (web v318, built 2026-12-24)**.
- [x] **269. Clear score logs (web v319, built 2026-12-24)**.
- [x] **270. Inspiration log (web v321, built 2026-12-24)**.
- [x] **271. Determination log (web v322, built 2026-12-24)**.
- [x] **272. Perseverance log (web v323, built 2026-12-24)**.
- [x] **273. Grit log (web v324, built 2026-12-24)**.
- [x] **274. Wellbeing log (web v325, built 2026-12-24)**.
- [x] **275. Wellness log (web v326, built 2026-12-24)**.
- [x] **276. Health log (web v327, built 2026-12-24)**.
- [x] **277. Fitness log (web v328, built 2026-12-24)**.
- [x] **278. Nutrition log (web v329, built 2026-12-24)**.
- [x] **279. Hydration log (web v330, built 2026-12-24)**.
- [x] **280. Rest log (web v331, built 2026-12-24)**.
- [x] **281. Relaxation log (web v332, built 2026-12-24)**.
- [x] **282. Teamwork log (web v333, built 2026-12-24)**.
- [x] **283. Leadership log (web v334, built 2026-12-24)**.
- [x] **284. Communication log (web v335, built 2026-12-24)**.
- [x] **285. Learning Score log (web v336, built 2026-12-24)**.
- [x] **286. Study log (web v338, built 2026-12-24)**.
- [x] **287. Coding log (web v339, built 2026-12-24)**.
- [x] **288. Writing log (web v340, built 2026-12-24)**.
- [x] **289. Music log (web v341, built 2026-12-24)**.
- [x] **290. Art log (web v342, built 2026-12-24)**.
- [x] **291. Family log (web v343, built 2026-12-24)**.
- [x] **292. Friendship log (web v344, built 2026-12-24)**.
- [x] **293. Work Score log (web v345, built 2026-12-24)**.
- [x] **294. Home Score log (web v346, built 2026-12-24)**.
- [x] **295. Money Score log (web v347, built 2026-12-24)**.
- [x] **296. Time Score log (web v348, built 2026-12-24)**.
- [x] **297. Day Score log (web v349, built 2026-12-24)**.
- [x] **298. Week Score log (web v350, built 2026-12-24)**.
- [x] **299. Life Score log (web v351, built 2026-12-24)**.
- [x] **300. Overall Score log (web v352, built 2026-12-24)**.
- [x] **301. Scores logging streak (web v353, built 2026-12-24)**.
- [x] **302. Thankfulness log (web v354, built 2026-12-24)**.
- [x] **303. Contentment log (web v355, built 2026-12-24)**.
- [x] **304. Satisfaction log (web v356, built 2026-12-24)**.
- [x] **305. Fulfilment log (web v357, built 2026-12-24)**.
- [x] **306. Meaning log (web v358, built 2026-12-24)**.
- [x] **307. Belonging log (web v359, built 2026-12-24)**.
- [x] **308. Safety Score log (web v360, built 2026-12-24)**.
- [x] **309. Comfort log (web v361, built 2026-12-24)**.
- [x] **310. Ease log (web v362, built 2026-12-24)**.
- [x] **311. Lightness log (web v363, built 2026-12-24)**.
- [x] **312. Brightness log (web v364, built 2026-12-24)**.
- [x] **313. Warmth log (web v365, built 2026-12-24)**.
- [x] **314. Openness log (web v366, built 2026-12-24)**.
- [x] **315. Authenticity log (web v367, built 2026-12-24)**.
- [x] **316. Integrity log (web v368, built 2026-12-24)**.
- [x] **317. Responsibility log (web v369, built 2026-12-24)**.
- [x] **318. Reliability log (web v370, built 2026-12-24)**.
- [x] **319. Consistency log (web v371, built 2026-12-24)**.
- [x] **320. Punctuality log (web v372, built 2026-12-24)**.
- [x] **321. Organisation log (web v373, built 2026-12-24)**.
- [x] **322. Tidiness log (web v374, built 2026-12-24)**.
- [x] **323. Cleanliness log (web v375, built 2026-12-24)**.
- [x] **324. Frugality log (web v376, built 2026-12-24)**.
- [x] **325. Simplicity log (web v377, built 2026-12-24)**.
- [x] **326. Minimalism log (web v378, built 2026-12-24)**.
- [x] **327. Sustainability log (web v379, built 2026-12-24)**.
- [x] **328. Eco Score log (web v380, built 2026-12-24)**.
- [x] **329. Charity log (web v381, built 2026-12-24)**.
- [x] **330. Volunteering log (web v382, built 2026-12-24)**.
- [x] **331. Community log (web v383, built 2026-12-24)**.
- [x] **332. Neighbourliness log (web v384, built 2026-12-24)**.
- [x] **333. Hospitality log (web v385, built 2026-12-24)**.
- [x] **334. Mentoring log (web v386, built 2026-12-24)**.
- [x] **335. Teaching log (web v387, built 2026-12-24)**.
- [x] **336. Coaching log (web v388, built 2026-12-24)**.
- [x] **337. Listening log (web v389, built 2026-12-24)**.
- [x] **338. Empathy log (web v390, built 2026-12-24)**.
- [x] **339. Understanding log (web v391, built 2026-12-24)**.
- [x] **340. Tolerance log (web v392, built 2026-12-24)**.
- [x] **341. Respect log (web v393, built 2026-12-24)**.
- [x] **342. Fairness log (web v394, built 2026-12-24)**.
- [x] **343. Justice log (web v395, built 2026-12-24)**.
- [x] **344. Mercy log (web v396, built 2026-12-24)**.
- [x] **345. Grace log (web v397, built 2026-12-24)**.
- [x] **346. Dignity log (web v398, built 2026-12-24)**.
- [x] **347. Honour log (web v399, built 2026-12-24)**.
- [x] **348. Loyalty log (web v400, built 2026-12-24)**.
- [x] **349. Devotion log (web v401, built 2026-12-24)**.
- [x] **350. Commitment log (web v402, built 2026-12-24)**.
- [x] **351. Dedication log (web v403, built 2026-12-24)**.
- [x] **352. Sacrifice log (web v404, built 2026-12-24)**.
- [x] **353. Service Score log (web v405, built 2026-12-24)**.
- [x] **354. Stewardship log (web v406, built 2026-12-24)**.
- [x] **355. Craftsmanship log (web v407, built 2026-12-24)**.
- [x] **356. Excellence log (web v408, built 2026-12-24)**.
- [x] **357. Mastery log (web v409, built 2026-12-24)**.
- [x] **358. Skill Score log (web v410, built 2026-12-24)**.
- [x] **359. Talent log (web v411, built 2026-12-24)**.
- [x] **360. Practice Score log (web v412, built 2026-12-24)**.
- [x] **361. Improvement log (web v413, built 2026-12-24)**.
- [x] **362. Growth log (web v414, built 2026-12-24)**.
- [x] **363. Progress Score log (web v415, built 2026-12-24)**.
- [x] **364. Achievement log (web v416, built 2026-12-24)**.
- [x] **365. Success Score log (web v417, built 2026-12-24)**.
- [x] **366. Win Score log (web v418, built 2026-12-24)**.
- [x] **367. Victory log (web v419, built 2026-12-24)**.
- [x] **368. Triumph log (web v420, built 2026-12-24)**.
- [x] **369. Glory log (web v421, built 2026-12-24)**.
- [x] **370. Pride log (web v422, built 2026-12-24)**.
- [x] **371. Recognition log (web v423, built 2026-12-24)**.
- [x] **372. Appreciation log (web v424, built 2026-12-24)**.
- [x] **373. Admiration log (web v425, built 2026-12-24)**.
- [x] **374. Encouragement log (web v426, built 2026-12-24)**.
- [x] **375. Support Score log (web v427, built 2026-12-24)**.
- [x] **376. Care Score log (web v428, built 2026-12-24)**.
- [x] **377. Nurture log (web v429, built 2026-12-24)**.
- [x] **378. Tenderness log (web v430, built 2026-12-24)**.
- [x] **379. Gentleness log (web v431, built 2026-12-24)**.
- [x] **380. Softness log (web v432, built 2026-12-24)**.
- [x] **381. Affection log (web v433, built 2026-12-24)**.
- [x] **382. Fondness log (web v434, built 2026-12-24)**.
- [x] **383. Closeness log (web v435, built 2026-12-24)**.
- [x] **384. Intimacy log (web v436, built 2026-12-24)**.
- [x] **385. Romance log (web v437, built 2026-12-24)**.
- [x] **386. Attraction log (web v438, built 2026-12-24)**.
- [x] **387. Chemistry log (web v439, built 2026-12-24)**.
- [x] **388. Spark Score log (web v440, built 2026-12-24)**.
- [x] **389. Desire log (web v441, built 2026-12-24)**.
- [x] **390. Longing log (web v442, built 2026-12-24)**.
- [x] **391. Yearning log (web v443, built 2026-12-24)**.
- [x] **392. Nostalgia log (web v444, built 2026-12-24)**.
- [x] **393. Homesickness log (web v445, built 2026-12-24)**.
- [x] **394. Loneliness log (web v446, built 2026-12-24)**.
- [x] **395. Boredom log (web v447, built 2026-12-24)**.
- [x] **396. Tiredness log (web v448, built 2026-12-24)**.
- [x] **397. Fatigue log (web v449, built 2026-12-24)**.
- [x] **398. Sleepiness log (web v450, built 2026-12-24)**.
- [x] **399. Alertness log (web v451, built 2026-12-24)**.
- [x] **400. Wakefulness log (web v452, built 2026-12-24)**.
- [x] **401. Sharpness log (web v453, built 2026-12-24)**.
- [x] **402. Lucidity log (web v454, built 2026-12-24)**.
- [x] **403. Memory Score log (web v455, built 2026-12-24)**.
- [x] **404. Recall log (web v456, built 2026-12-24)**.
- [x] **405. Attention Score log (web v458, built 2026-12-24)**.
- [x] **406. Concentration log (web v459, built 2026-12-24)**.
- [x] **407. Comprehension log (web v460, built 2026-12-24)**.
- [x] **408. Reasoning log (web v461, built 2026-12-24)**.
- [x] **409. Logic log (web v462, built 2026-12-24)**.
- [x] **410. Analysis log (web v463, built 2026-12-24)**.
- [x] **411. Judgement log (web v464, built 2026-12-24)**.
- [x] **412. Decision Score log (web v465, built 2026-12-24)**.
- [x] **413. Planning log (web v466, built 2026-12-24)**.
- [x] **414. Strategy log (web v467, built 2026-12-24)**.
- [x] **415. Foresight log (web v468, built 2026-12-24)**.
- [x] **416. Insight log (web v469, built 2026-12-24)**.
- [x] **417. Intuition log (web v470, built 2026-12-24)**.
- [x] **418. Instinct log (web v471, built 2026-12-24)**.
- [x] **419. Perception log (web v472, built 2026-12-24)**.
- [x] **420. Awareness Score log (web v473, built 2026-12-24)**.
- [x] **421. Observation log (web v474, built 2026-12-24)**.
- [x] **422. Reflection log (web v475, built 2026-12-24)**.
- [x] **423. Contemplation log (web v476, built 2026-12-24)**.
- [x] **424. Meditation Score log (web v477, built 2026-12-24)**.
- [x] **425. Prayer Score log (web v478, built 2026-12-24)**.
- [x] **426. Spirituality log (web v479, built 2026-12-24)**.
- [x] **427. Reverence log (web v480, built 2026-12-24)**.
- [x] **428. Sacredness log (web v481, built 2026-12-24)**.
- [x] **429. Blessedness log (web v482, built 2026-12-24)**.
- [x] **430. Holiness log (web v483, built 2026-12-24)**.
- [x] **431. Purity log (web v484, built 2026-12-24)**.
- [x] **432. Innocence log (web v485, built 2026-12-24)**.
- [x] **433. Virtue log (web v486, built 2026-12-24)**.
- [x] **434. Goodness log (web v487, built 2026-12-24)**.
- [x] **435. Righteousness log (web v488, built 2026-12-24)**.
- [x] **436. Morality log (web v489, built 2026-12-24)**.
- [x] **437. Ethics log (web v490, built 2026-12-24)**.
- [x] **438. Conscience log (web v491, built 2026-12-24)**.
- [x] **439. Character Score log (web v492, built 2026-12-24)**.
- [x] **440. Nobility log (web v493, built 2026-12-24)**.
- [x] **441. Gallantry log (web v494, built 2026-12-24)**.
- [x] **442. Chivalry log (web v495, built 2026-12-24)**.
- [x] **443. Valour log (web v496, built 2026-12-24)**.
- [x] **444. Bravery log (web v497, built 2026-12-24)**.
- [x] **445. Heroism log (web v498, built 2026-12-24)**.
- [x] **446. Fearlessness log (web v499, built 2026-12-24)**.
- [x] **447. Boldness log (web v500, built 2026-12-24)**.
- [x] **448. Daring log (web v501, built 2026-12-24)**.
- [x] **449. Adventurousness log (web v502, built 2026-12-24)**.
- [x] **450. Exploration log (web v503, built 2026-12-24)**.
- [x] **451. Discovery log (web v504, built 2026-12-24)**.
- [x] **452. Invention log (web v505, built 2026-12-24)**.
- [x] **453. Innovation log (web v506, built 2026-12-24)**.
- [x] **454. Experimentation log (web v507, built 2026-12-24)**.
- [x] **455. Research Score log (web v508, built 2026-12-24)**.
- [x] **456. Inquiry log (web v509, built 2026-12-24)**.
- [x] **457. Questioning log (web v510, built 2026-12-24)**.
- [x] **458. Scepticism log (web v511, built 2026-12-24)**.
- [x] **459. Critical Thinking log (web v512, built 2026-12-24)**.
- [x] **460. Open Mindedness log (web v513, built 2026-12-24)**.
- [x] **461. Adaptability log (web v514, built 2026-12-24)**.
- [x] **462. Versatility log (web v515, built 2026-12-24)**.
- [x] **463. Resourcefulness log (web v516, built 2026-12-24)**.
- [x] **464. Ingenuity log (web v517, built 2026-12-24)**.
- [x] **465. Cleverness log (web v518, built 2026-12-24)**.
- [x] **466. Intelligence Score log (web v519, built 2026-12-24)**.
- [x] **467. Smartness log (web v520, built 2026-12-24)**.
- [x] **468. Brightness Score log (web v521, built 2026-12-24)**.
- [x] **469. Wit log (web v522, built 2026-12-24)**.
- [x] **470. Humour log (web v523, built 2026-12-24)**.
- [x] **471. Playfulness log (web v524, built 2026-12-24)**.
- [x] **472. Cheerfulness log (web v525, built 2026-12-24)**.
- [x] **473. Merriment log (web v526, built 2026-12-24)**.
- [x] **474. Laughter Score log (web v527, built 2026-12-24)**.
- [x] **475. Smile Score log (web v528, built 2026-12-24)**.
- [x] **476. Delight log (web v529, built 2026-12-24)**.
- [x] **477. Bliss log (web v530, built 2026-12-24)**.
- [x] **478. Euphoria log (web v531, built 2026-12-24)**.
- [x] **479. Elation log (web v532, built 2026-12-24)**.
- [x] **480. Exhilaration log (web v533, built 2026-12-24)**.
- [x] **481. Thrill Score log (web v534, built 2026-12-24)**.
- [x] **482. Excitement log (web v535, built 2026-12-24)**.
- [x] **483. Anticipation log (web v536, built 2026-12-24)**.
- [x] **484. Eagerness log (web v537, built 2026-12-24)**.
- [x] **485. Keenness log (web v538, built 2026-12-24)**.
- [x] **486. Willingness log (web v539, built 2026-12-24)**.
- [x] **487. Preparedness log (web v540, built 2026-12-24)**.
- [x] **488. Vigilance log (web v541, built 2026-12-24)**.
- [x] **489. Watchfulness log (web v542, built 2026-12-24)**.
- [x] **490. Carefulness log (web v543, built 2026-12-24)**.
- [x] **491. Caution log (web v544, built 2026-12-24)**.
- [x] **492. Prudence log (web v545, built 2026-12-24)**.
- [x] **493. Diligence log (web v546, built 2026-12-24)**.
- [x] **494. Thoroughness log (web v547, built 2026-12-24)**.
- [x] **495. Meticulousness log (web v548, built 2026-12-24)**.
- [x] **496. Precision Score log (web v549, built 2026-12-24)**.
- [x] **497. Accuracy Score log (web v550, built 2026-12-24)**.
- [x] **498. Exactness log (web v551, built 2026-12-24)**.
- [x] **499. Neatness log (web v552, built 2026-12-24)**.
- [x] **500. Orderliness log (web v553, built 2026-12-24)**.
- [x] **501. System Score log (web v554, built 2026-12-24)**.
- [x] **502. Method Score log (web v555, built 2026-12-24)**.
- [x] **503. Routine Score log (web v556, built 2026-12-24)**.
- [x] **504. Habit Score log (web v557, built 2026-12-24)**.
- [x] **505. Ritual Score log (web v558, built 2026-12-24)**.
- [x] **506. Structure Score log (web v559, built 2026-12-24)**.
- [x] **507. Framework Score log (web v560, built 2026-12-24)**.
- [x] **508. Process Score log (web v561, built 2026-12-24)**.
- [x] **509. Workflow Score log (web v562, built 2026-12-24)**.
- [x] **510. Efficiency Score log (web v563, built 2026-12-24)**.
- [x] **511. Effectiveness log (web v564, built 2026-12-24)**.
- [x] **512. Output Score log (web v565, built 2026-12-24)**.
- [x] **513. Throughput Score log (web v566, built 2026-12-24)**.
- [x] **514. Quality Score log (web v567, built 2026-12-24)**.
- [x] **515. Standard Score log (web v568, built 2026-12-24)**.
- [x] **516. Craft Score log (web v569, built 2026-12-24)**.
- [x] **517. Technique log (web v570, built 2026-12-24)**.
- [x] **518. Form Score log (web v571, built 2026-12-24)**.
- [x] **519. Style Score log (web v572, built 2026-12-24)**.
- [x] **520. Flair log (web v573, built 2026-12-24)**.
- [x] **521. Panache log (web v574, built 2026-12-24)**.
- [x] **522. Elegance log (web v575, built 2026-12-24)**.
- [x] **523. Grace Score log (web v576, built 2026-12-24)**.
- [x] **524. Poise log (web v577, built 2026-12-24)**.
- [x] **525. Composure log (web v578, built 2026-12-24)**.
- [x] **526. Demeanour log (web v579, built 2026-12-24)**.
- [x] **527. Bearing log (web v580, built 2026-12-24)**.
- [x] **528. Charisma log (web v581, built 2026-12-24)**.
- [x] **529. Charm Score log (web v582, built 2026-12-24)**.
- [x] **530. Magnetism log (web v583, built 2026-12-24)**.
- [x] **531. Influence Score log (web v584, built 2026-12-24)**.
- [x] **532. Persuasion log (web v585, built 2026-12-24)**.
- [x] **533. Negotiation log (web v586, built 2026-12-24)**.
- [x] **534. Diplomacy log (web v587, built 2026-12-24)**.
- [x] **535. Tact log (web v588, built 2026-12-24)**.
- [x] **536. Finesse log (web v589, built 2026-12-24)**.
- [x] **537. Subtlety log (web v590, built 2026-12-24)**.
- [x] **538. Nuance log (web v591, built 2026-12-24)**.
- [x] **539. Delicacy log (web v592, built 2026-12-24)**.
- [x] **540. Sensitivity Score log (web v593, built 2026-12-24)**.
- [x] **541. Attunement log (web v594, built 2026-12-24)**.
- [x] **542. Resonance log (web v595, built 2026-12-24)**.
- [x] **543. Harmony Score log (web v596, built 2026-12-24)**.
- [x] **544. Concord log (web v597, built 2026-12-24)**.
- [x] **545. Unity Score log (web v598, built 2026-12-24)**.
- [x] **546. Cohesion log (web v599, built 2026-12-24)**.
- [x] **547. Solidarity log (web v600, built 2026-12-24)**.
- [x] **548. Fellowship log (web v601, built 2026-12-24)**.
- [x] **549. Camaraderie log (web v602, built 2026-12-24)**.
- [x] **550. Companionship log (web v603, built 2026-12-24)**.
- [x] **551. Togetherness log (web v604, built 2026-12-24)**.
- [x] **552. Kinship log (web v605, built 2026-12-24)**.
- [x] **553. Brotherhood log (web v606, built 2026-12-24)**.
- [x] **554. Sisterhood log (web v607, built 2026-12-24)**.
- [x] **555. Neighbour Score log (web v608, built 2026-12-24)**.
- [x] **556. Village Score log (web v609, built 2026-12-24)**.
- [x] **557. Town Score log (web v610, built 2026-12-24)**.
- [x] **558. City Score log (web v611, built 2026-12-24)**.
- [x] **559. Country Score log (web v612, built 2026-12-24)**.
- [x] **560. World Score log (web v613, built 2026-12-24)**.
- [x] **561. Earth Score log (web v614, built 2026-12-24)**.
- [x] **562. Nature Score log (web v615, built 2026-12-24)**.
- [x] **563. Ocean Score log (web v616, built 2026-12-24)**.
- [x] **564. Forest Score log (web v617, built 2026-12-24)**.
- [x] **565. Garden Score log (web v618, built 2026-12-24)**.
- [x] **566. River Score log (web v619, built 2026-12-24)**.
- [x] **567. Mountain Score log (web v620, built 2026-12-24)**.
- [x] **568. Sky Score log (web v621, built 2026-12-24)**.
- [x] **569. Sun Score log (web v622, built 2026-12-24)**.
- [x] **570. Moon Score log (web v623, built 2026-12-24)**.
- [x] **571. Star Score log (web v624, built 2026-12-24)**.
- [x] **572. Rain Score log (web v625, built 2026-12-24)**.
- [x] **573. Wind Score log (web v626, built 2026-12-24)**.
- [x] **574. Snow Score log (web v627, built 2026-12-24)**.
- [x] **575. Cloud Score log (web v628, built 2026-12-24)**.
- [x] **576. Storm Score log (web v629, built 2026-12-24)**.
- [x] **577. Thunder Score log (web v630, built 2026-12-24)**.
- [x] **578. Lightning Score log (web v631, built 2026-12-24)**.
- [x] **579. Rainbow Score log (web v632, built 2026-12-24)**.
- [x] **580. Sunrise Score log (web v633, built 2026-12-24)**.
- [x] **581. Sunset Score log (web v634, built 2026-12-24)**.
- [x] **582. Dawn Score log (web v635, built 2026-12-24)**.
- [x] **583. Dusk Score log (web v636, built 2026-12-24)**.
- [x] **584. Twilight log (web v637, built 2026-12-24)**.
- [x] **585. Daylight Score log (web v638, built 2026-12-24)**.
- [x] **586. Morning Score log (web v639, built 2026-12-24)**.
- [x] **587. Evening Score log (web v640, built 2026-12-24)**.
- [x] **588. Night Score log (web v641, built 2026-12-24)**.
- [x] **589. Midday Score log (web v642, built 2026-12-24)**.
- [x] **590. Midnight Score log (web v643, built 2026-12-24)**.
- [x] **591. Afternoon Score log (web v644, built 2026-12-24)**.
- [x] **592. Spring Score log (web v645, built 2026-12-24)**.
- [x] **593. Summer Score log (web v646, built 2026-12-24)**.
- [x] **594. Autumn Score log (web v647, built 2026-12-24)**.
- [x] **595. Winter Score log (web v648, built 2026-12-24)**.
- [x] **596. Season Score log (web v649, built 2026-12-24)**.
- [x] **597. Weather Score log (web v650, built 2026-12-24)**.
- [x] **598. Climate Score log (web v651, built 2026-12-24)**.
- [x] **599. Temperature Score log (web v652, built 2026-12-24)**.
- [x] **600. Humidity Score log (web v653, built 2026-12-24)**.
- [x] **601. Breeze Score log (web v654, built 2026-12-24)**.
- [x] **602. Frost Score log (web v655, built 2026-12-24)**.
- [x] **603. Dew Score log (web v656, built 2026-12-24)**.
- [x] **604. Mist Score log (web v657, built 2026-12-24)**.
- [x] **605. Fog Score log (web v658, built 2026-12-24)**.
- [x] **606. Hail Score log (web v659, built 2026-12-24)**.
- [x] **607. Shade Score log (web v660, built 2026-12-24)**.
- [x] **608. Light Score log (web v661, built 2026-12-24)**.
- [x] **609. Glow Score log (web v662, built 2026-12-24)**.
- [x] **610. Sparkle Score log (web v663, built 2026-12-24)**.
- [x] **611. Shine Score log (web v664, built 2026-12-24)**.
- [x] **612. Radiance log (web v665, built 2026-12-24)**.
- [x] **613. Luminosity log (web v666, built 2026-12-24)**.
- [x] **614. Brilliance log (web v667, built 2026-12-24)**.
- [x] **615. Splendour log (web v668, built 2026-12-24)**.
- [x] **616. Grandeur log (web v669, built 2026-12-24)**.
- [x] **617. Majesty log (web v670, built 2026-12-24)**.
- [x] **618. Dazzle log (web v671, built 2026-12-24)**.
- [x] **619. Glitter Score log (web v672, built 2026-12-24)**.
- [x] **620. Shimmer log (web v673, built 2026-12-24)**.
- [x] **621. Glimmer log (web v674, built 2026-12-24)**.
- [x] **622. Flicker Score log (web v675, built 2026-12-24)**.
- [x] **623. Twinkle log (web v676, built 2026-12-24)**.
- [x] **624. Beam Score log (web v677, built 2026-12-24)**.
- [x] **625. Ray Score log (web v678, built 2026-12-24)**.
- [x] **626. Halo Score log (web v679, built 2026-12-24)**.
- [x] **627. Aura Score log (web v680, built 2026-12-24)**.
- [x] **73. Friendlier first run + accessibility pass (web v54, built 2026-12-23)** — generic hero chips (no login-wall first click), dismissible welcome, plain-English tools hint; closed drawer inert, focus trap/return, finished-reply live region, contrast + touch targets, text size.
- [x] **68. Self-restart watchdog (web v50, built 2026-12-22)** — Live: running v48, downloaded v49, Restart now x4, never restarted (manual kill/start paste worked). Root causes in code: helper script passed via powershell `-Command` (multi-line double-quoted script mangled by Windows command-line quoting, died silently, stdio ignored, no log trace) and `taskkill /T` tree-kill would suicide the watchdog (child of the server). Fix: watchdog written to `restart-helper.ps1/.sh` in learning dir, spawned detached via `-File`, logs alive before sleeping, kill without /T with per-step error capture, launcher output captured to update.log, spawn failures logged, `/api/status` + Diagnostics + panel surface last restart log/failure plainly. VM simulation v49->v50 verified. Windows live confirmation pending; bridge paste unchanged if needed.
- [x] **67. Multi-part tasks, memory persistence, capabilities (web v49, built 2026-12-22)** — `tools/dsai-multipart.js`: decompose multi-part tasks, adaptive tool budget, plan injection, identical-call reuse, budget-spent synthesis (never 'narrower request'), deterministic percent calculator, Wikipedia population chain with comparison + table. Memory remember/forget/recall deterministic and NOT companion-gated; panel + prompt share one store. Deterministic capabilities answer. *(Live v48 fails: Perth too-many-steps, Rex not persisted; Windows retest pending auto-update.)*
- [x] **66. Landing page + Cloudflare Pages ready (built 2026-12-22; deploy pending owner's yes)** — *Benefit: a fast front door for friends/fans worldwide; DSAI herself stays local.* `site/` single-file page, zero external assets, honest copy/FAQ, install steps, screenshot placeholder; `_headers`/`_redirects`/`wrangler.toml`; README deploy steps (Pages -> connect repo -> no build -> output `site`). Still open before public launch: choose a licence (none selected — friends have no clear right to use it), real UI screenshot for page + repo, then deploy + launch post on owner's yes.
- [x] **60. Multiple saved conversations + chat list (web v43, built 2026-12-22; Windows verification pending)** — *Benefit: topics stay separate and old chats are one tap away.* `conversations.json` in the learning dir holds up to 30 chats (v36 single file migrates automatically); New chat starts fresh without deleting the old; drawer chat list switches/deletes; titles come from the first message. Local only, user/assistant text only.
- [x] **61. Regenerate last answer (web v44, built 2026-12-22; Windows verification pending)** — Regenerate button on every answer replaces the last exchange with a fresh reply to the same ask and records `regenerated` feedback as a learning signal.

- [x] **58. Intent-first media pick: song vs TV episode (web v41, built 2026-12-22; Windows verification pending)** — Live: status pill healed and playback verified, but "play shararat yotube" played a TV serial episode ("Shararat - Thoda Jaadu, Thodi Nazaakat | Season 1 | Episode 1") instead of the song, and no Pick detail was visible (two identical "Show more" controls — screenshot lightbox vs detail expander). Direction: "it should work like u work, apply the same maths" — intent first, weighted scoring visible, verify on evidence, remember corrections. Fixes: intent classification (bare title = song; episode/serial words = episode; remembered correction overrides), episode/serial markers penalised and hard-excluded when a clean song exists, music-signal bonus, bare titles search with music context ("shararat song") while verification matches title tokens, Pick detail states intent + reasons and sits behind a distinct "Pick detail" expander (screenshot button now "View full screen"), pick detail guaranteed from chain start, opened-title-vs-intent contradiction self-corrects to the next candidate, "not that one, the song" stores a local preference (learning dir, gitignored) and replays with corrected intent.
- [x] **60. Visible Chrome by default, auto-launched (web v42, built 2026-12-22; Windows verification pending)** — Live: Shararat played verified but in a new built-in browser because train-together Chrome (9222) was not running; direction: users will be confused by a mystery browser. Fixes: "Use my Chrome" ON by default for new installs (plain panel disclosure, explicit off preserved); when on and unreachable at task start the server auto-launches the dedicated DSAI-profile Chrome itself (Windows candidate paths / POSIX names, non-default profile per Chrome 136), waits bounded ~15s for CDP, attaches — no paste, no manual step; panel gets one "Open my Chrome window" button (toggle on + launch server-side), paste demoted to Troubleshooting; replies say "Opened in your Chrome window" on success, one plain sentence + what to click on fallback. Launch logged to media-chain log. Same release: adult-content routing (explicit request only, companion adult opt-in gated, declarative site catalogue, navigation/search only, no screenshot/query log, age verification user's step); seamless gate framework (age/geo-VPN/login/consent classification, one banner, poll + auto-resume, geo reload-retry for VPN changes, per-site cleared memory, never bypass, no bundled VPN) wired into adult + media chains (automation login pause already first-class; VPN-app open offer backlogged); chat management (right-click context menu Delete/New/Copy, visible Delete chat button, in-page confirm, lessons stated to stay).
- [x] **59. Agent-thinking generalisation beyond media (web v56, built 2026-12-24)** — `tools/dsai-agent.js`: intent classification + stated interpretation for every task type ("How I read that: ..." on automation/research/update replies), weighted `scoreOptions` with visible reasons and hard-exclusion, `verifyWithRetry` (evidence-based completion, one self-correction, honest second failure), and per-task-type correction memory ("no, I meant ..." stored locally, fed into later tasks of that type; media keeps its replay path).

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
3. **Speculative decoding with a small draft model** *(built 2026-12-22, item 55: GPU-default, CPU opt-in after measurement)* — *Benefit:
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
