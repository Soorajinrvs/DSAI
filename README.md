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
  quantities, notes, habit streaks, expenses and budgets, bills,
  appointments, and a one-glance "daily briefing" plus weekly,
  monthly and yearly reviews. Trackers cover water, sleep, steps,
  weight, workouts and dozens of 1–10 daily scores ("mood 7/10",
  "energy 8/10", "calm 9/10"); "my scores" gathers every score's
  7-day average and week-on-week trend in one answer, and
  "commands" lists everything exact. These are deterministic: no
  model call, instant and exact even on the smallest rung, stored
  only on your PC and included in the local backup.
  Typo-tolerant, too — "remidn me" still works.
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
node --test tools\dsai-adult-sites.test.js tools\dsai-agent.test.js tools\dsai-automation.test.js tools\dsai-briefing.test.js tools\dsai-backup.test.js tools\dsai-browser-settings.test.js tools\dsai-browser-verify.test.js tools\dsai-commands.test.js tools\dsai-conversation.test.js tools\dsai-countdown.test.js tools\dsai-expenses.test.js tools\dsai-water.test.js tools\dsai-sleep.test.js tools\dsai-mood.test.js tools\dsai-workout.test.js tools\dsai-journal.test.js tools\dsai-weight.test.js tools\dsai-savings.test.js tools\dsai-steps.test.js tools\dsai-reading.test.js tools\dsai-plants.test.js tools\dsai-subs.test.js tools\dsai-fuel.test.js tools\dsai-warranty.test.js tools\dsai-pets.test.js tools\dsai-maintenance.test.js tools\dsai-meds.test.js tools\dsai-debts.test.js tools\dsai-lent.test.js tools\dsai-vehicle.test.js tools\dsai-inventory.test.js tools\dsai-bills.test.js tools\dsai-appointments.test.js tools\dsai-focuslog.test.js tools\dsai-screen.test.js tools\dsai-coffee.test.js tools\dsai-drinks.test.js tools\dsai-serves.test.js tools\dsai-energy.test.js tools\dsai-stress.test.js tools\dsai-pain.test.js tools\dsai-productivity.test.js tools\dsai-confidence.test.js tools\dsai-motivation.test.js tools\dsai-calm.test.js tools\dsai-happiness.test.js tools\dsai-gratitude-score.test.js tools\dsai-social.test.js tools\dsai-focus-score.test.js tools\dsai-sleep-quality.test.js tools\dsai-appetite.test.js tools\dsai-creativity.test.js tools\dsai-patience.test.js tools\dsai-kindness.test.js tools\dsai-courage.test.js tools\dsai-honesty.test.js tools\dsai-discipline.test.js tools\dsai-resilience.test.js tools\dsai-optimism.test.js tools\dsai-balance.test.js tools\dsai-clarity.test.js tools\dsai-purpose.test.js tools\dsai-connection.test.js tools\dsai-presence.test.js tools\dsai-acceptance.test.js tools\dsai-forgiveness.test.js tools\dsai-compassion.test.js tools\dsai-joy.test.js tools\dsai-peace.test.js tools\dsai-love.test.js tools\dsai-hope.test.js tools\dsai-faith.test.js tools\dsai-trust.test.js tools\dsai-humility.test.js tools\dsai-generosity.test.js tools\dsai-wisdom.test.js tools\dsai-curiosity.test.js tools\dsai-wonder.test.js tools\dsai-awe.test.js tools\dsai-flow.test.js tools\dsai-mindfulness.test.js tools\dsai-equanimity.test.js tools\dsai-serenity.test.js tools\dsai-tranquility.test.js tools\dsai-stillness.test.js tools\dsai-silence.test.js tools\dsai-solitude.test.js tools\dsai-nature.test.js tools\dsai-sunlight.test.js tools\dsai-fresh-air.test.js tools\dsai-movement.test.js tools\dsai-posture.test.js tools\dsai-flexibility.test.js tools\dsai-strength.test.js tools\dsai-endurance.test.js tools\dsai-stamina.test.js tools\dsai-agility.test.js tools\dsai-coordination.test.js tools\dsai-speed.test.js tools\dsai-power.test.js tools\dsai-recovery.test.js tools\dsai-readiness.test.js tools\dsai-vitality.test.js tools\dsai-vigour.test.js tools\dsai-zest.test.js tools\dsai-enthusiasm.test.js tools\dsai-passion.test.js tools\dsai-drive.test.js tools\dsai-ambition.test.js tools\dsai-vision.test.js tools\dsai-scores.test.js tools\dsai-inspiration.test.js tools\dsai-determination.test.js tools\dsai-perseverance.test.js tools\dsai-grit.test.js tools\dsai-wellbeing.test.js tools\dsai-wellness.test.js tools\dsai-health.test.js tools\dsai-fitness.test.js tools\dsai-nutrition.test.js tools\dsai-hydration.test.js tools\dsai-rest.test.js tools\dsai-relaxation.test.js tools\dsai-teamwork.test.js tools\dsai-leadership.test.js tools\dsai-communication.test.js tools\dsai-learning-score.test.js tools\dsai-study.test.js tools\dsai-coding.test.js tools\dsai-writing.test.js tools\dsai-music.test.js tools\dsai-art.test.js tools\dsai-family.test.js tools\dsai-friendship.test.js tools\dsai-work-score.test.js tools\dsai-home-score.test.js tools\dsai-money-score.test.js tools\dsai-time-score.test.js tools\dsai-day-score.test.js tools\dsai-week-score.test.js tools\dsai-life-score.test.js tools\dsai-overall-score.test.js tools\dsai-thankfulness.test.js tools\dsai-contentment.test.js tools\dsai-satisfaction.test.js tools\dsai-fulfilment.test.js tools\dsai-meaning.test.js tools\dsai-belonging.test.js tools\dsai-safety-score.test.js tools\dsai-comfort.test.js tools\dsai-ease.test.js tools\dsai-lightness.test.js tools\dsai-brightness.test.js tools\dsai-warmth.test.js tools\dsai-openness.test.js tools\dsai-authenticity.test.js tools\dsai-integrity.test.js tools\dsai-responsibility.test.js tools\dsai-reliability.test.js tools\dsai-consistency.test.js tools\dsai-punctuality.test.js tools\dsai-organisation.test.js tools\dsai-tidiness.test.js tools\dsai-cleanliness.test.js tools\dsai-frugality.test.js tools\dsai-simplicity.test.js tools\dsai-minimalism.test.js tools\dsai-sustainability.test.js tools\dsai-eco-score.test.js tools\dsai-charity.test.js tools\dsai-volunteering.test.js tools\dsai-community.test.js tools\dsai-neighbourliness.test.js tools\dsai-hospitality.test.js tools\dsai-mentoring.test.js tools\dsai-teaching.test.js tools\dsai-coaching.test.js tools\dsai-listening.test.js tools\dsai-empathy.test.js tools\dsai-understanding.test.js tools\dsai-tolerance.test.js tools\dsai-respect.test.js tools\dsai-fairness.test.js tools\dsai-justice.test.js tools\dsai-mercy.test.js tools\dsai-grace.test.js tools\dsai-dignity.test.js tools\dsai-honour.test.js tools\dsai-loyalty.test.js tools\dsai-devotion.test.js tools\dsai-commitment.test.js tools\dsai-dedication.test.js tools\dsai-sacrifice.test.js tools\dsai-service-score.test.js tools\dsai-stewardship.test.js tools\dsai-craftsmanship.test.js tools\dsai-excellence.test.js tools\dsai-mastery.test.js tools\dsai-skill-score.test.js tools\dsai-talent.test.js tools\dsai-practice-score.test.js tools\dsai-improvement.test.js tools\dsai-growth.test.js tools\dsai-progress-score.test.js tools\dsai-achievement.test.js tools\dsai-success-score.test.js tools\dsai-win-score.test.js tools\dsai-victory.test.js tools\dsai-triumph.test.js tools\dsai-glory.test.js tools\dsai-pride.test.js tools\dsai-recognition.test.js tools\dsai-appreciation.test.js tools\dsai-admiration.test.js tools\dsai-encouragement.test.js tools\dsai-support-score.test.js tools\dsai-care-score.test.js tools\dsai-nurture.test.js tools\dsai-tenderness.test.js tools\dsai-gentleness.test.js tools\dsai-softness.test.js tools\dsai-affection.test.js tools\dsai-fondness.test.js tools\dsai-closeness.test.js tools\dsai-intimacy.test.js tools\dsai-romance.test.js tools\dsai-attraction.test.js tools\dsai-chemistry.test.js tools\dsai-spark-score.test.js tools\dsai-desire.test.js tools\dsai-longing.test.js tools\dsai-yearning.test.js tools\dsai-nostalgia.test.js tools\dsai-homesickness.test.js tools\dsai-loneliness.test.js tools\dsai-boredom.test.js tools\dsai-tiredness.test.js tools\dsai-fatigue.test.js tools\dsai-sleepiness.test.js tools\dsai-alertness.test.js tools\dsai-wakefulness.test.js tools\dsai-sharpness.test.js tools\dsai-lucidity.test.js tools\dsai-memory-score.test.js tools\dsai-recall.test.js tools\dsai-attention-score.test.js tools\dsai-concentration.test.js tools\dsai-comprehension.test.js tools\dsai-reasoning.test.js tools\dsai-logic.test.js tools\dsai-analysis.test.js tools\dsai-judgement.test.js tools\dsai-decision-score.test.js tools\dsai-planning.test.js tools\dsai-strategy.test.js tools\dsai-foresight.test.js tools\dsai-insight.test.js tools\dsai-intuition.test.js tools\dsai-instinct.test.js tools\dsai-perception.test.js tools\dsai-awareness-score.test.js tools\dsai-observation.test.js tools\dsai-reflection.test.js tools\dsai-contemplation.test.js tools\dsai-meditation-score.test.js tools\dsai-prayer-score.test.js tools\dsai-spirituality.test.js tools\dsai-reverence.test.js tools\dsai-sacredness.test.js tools\dsai-blessedness.test.js tools\dsai-holiness.test.js tools\dsai-purity.test.js tools\dsai-innocence.test.js tools\dsai-virtue.test.js tools\dsai-goodness.test.js tools\dsai-righteousness.test.js tools\dsai-morality.test.js tools\dsai-ethics.test.js tools\dsai-conscience.test.js tools\dsai-character-score.test.js tools\dsai-nobility.test.js tools\dsai-gallantry.test.js tools\dsai-chivalry.test.js tools\dsai-valour.test.js tools\dsai-bravery.test.js tools\dsai-heroism.test.js tools\dsai-fearlessness.test.js tools\dsai-boldness.test.js tools\dsai-daring.test.js tools\dsai-adventurousness.test.js tools\dsai-exploration.test.js tools\dsai-discovery.test.js tools\dsai-invention.test.js tools\dsai-innovation.test.js tools\dsai-experimentation.test.js tools\dsai-research-score.test.js tools\dsai-inquiry.test.js tools\dsai-questioning.test.js tools\dsai-scepticism.test.js tools\dsai-critical-thinking.test.js tools\dsai-open-mindedness.test.js tools\dsai-adaptability.test.js tools\dsai-versatility.test.js tools\dsai-resourcefulness.test.js tools\dsai-ingenuity.test.js tools\dsai-cleverness.test.js tools\dsai-intelligence-score.test.js tools\dsai-smartness.test.js tools\dsai-brightness-score.test.js tools\dsai-wit.test.js tools\dsai-humour.test.js tools\dsai-playfulness.test.js tools\dsai-cheerfulness.test.js tools\dsai-merriment.test.js tools\dsai-laughter-score.test.js tools\dsai-smile-score.test.js tools\dsai-delight.test.js tools\dsai-bliss.test.js tools\dsai-euphoria.test.js tools\dsai-elation.test.js tools\dsai-exhilaration.test.js tools\dsai-thrill-score.test.js tools\dsai-excitement.test.js tools\dsai-anticipation.test.js tools\dsai-eagerness.test.js tools\dsai-keenness.test.js tools\dsai-willingness.test.js tools\dsai-preparedness.test.js tools\dsai-vigilance.test.js tools\dsai-watchfulness.test.js tools\dsai-carefulness.test.js tools\dsai-caution.test.js tools\dsai-prudence.test.js tools\dsai-diligence.test.js tools\dsai-thoroughness.test.js tools\dsai-meticulousness.test.js tools\dsai-precision-score.test.js tools\dsai-accuracy-score.test.js tools\dsai-exactness.test.js tools\dsai-neatness.test.js tools\dsai-orderliness.test.js tools\dsai-system-score.test.js tools\dsai-method-score.test.js tools\dsai-routine-score.test.js tools\dsai-habit-score.test.js tools\dsai-ritual-score.test.js tools\dsai-structure-score.test.js tools\dsai-framework-score.test.js tools\dsai-process-score.test.js tools\dsai-workflow-score.test.js tools\dsai-efficiency-score.test.js tools\dsai-effectiveness.test.js tools\dsai-output-score.test.js tools\dsai-throughput-score.test.js tools\dsai-quality-score.test.js tools\dsai-standard-score.test.js tools\dsai-craft-score.test.js tools\dsai-technique.test.js tools\dsai-form-score.test.js tools\dsai-style-score.test.js tools\dsai-flair.test.js tools\dsai-panache.test.js tools\dsai-elegance.test.js tools\dsai-grace-score.test.js tools\dsai-poise.test.js tools\dsai-composure.test.js tools\dsai-demeanour.test.js tools\dsai-bearing.test.js tools\dsai-charisma.test.js tools\dsai-charm-score.test.js tools\dsai-magnetism.test.js tools\dsai-influence-score.test.js tools\dsai-persuasion.test.js tools\dsai-negotiation.test.js tools\dsai-diplomacy.test.js tools\dsai-tact.test.js tools\dsai-finesse.test.js tools\dsai-subtlety.test.js tools\dsai-nuance.test.js tools\dsai-delicacy.test.js tools\dsai-sensitivity-score.test.js tools\dsai-attunement.test.js tools\dsai-resonance.test.js tools\dsai-harmony-score.test.js tools\dsai-concord.test.js tools\dsai-unity-score.test.js tools\dsai-cohesion.test.js tools\dsai-solidarity.test.js tools\dsai-fellowship.test.js tools\dsai-camaraderie.test.js tools\dsai-companionship.test.js tools\dsai-togetherness.test.js tools\dsai-kinship.test.js tools\dsai-brotherhood.test.js tools\dsai-sisterhood.test.js tools\dsai-neighbour-score.test.js tools\dsai-village-score.test.js tools\dsai-town-score.test.js tools\dsai-city-score.test.js tools\dsai-country-score.test.js tools\dsai-world-score.test.js tools\dsai-earth-score.test.js tools\dsai-nature-score.test.js tools\dsai-ocean-score.test.js tools\dsai-forest-score.test.js tools\dsai-garden-score.test.js tools\dsai-river-score.test.js tools\dsai-mountain-score.test.js tools\dsai-sky-score.test.js tools\dsai-sun-score.test.js tools\dsai-moon-score.test.js tools\dsai-star-score.test.js tools\dsai-rain-score.test.js tools\dsai-wind-score.test.js tools\dsai-snow-score.test.js tools\dsai-cloud-score.test.js tools\dsai-storm-score.test.js tools\dsai-thunder-score.test.js tools\dsai-lightning-score.test.js tools\dsai-rainbow-score.test.js tools\dsai-sunrise-score.test.js tools\dsai-sunset-score.test.js tools\dsai-dawn-score.test.js tools\dsai-dusk-score.test.js tools\dsai-twilight.test.js tools\dsai-daylight-score.test.js tools\dsai-morning-score.test.js tools\dsai-evening-score.test.js tools\dsai-night-score.test.js tools\dsai-midday-score.test.js tools\dsai-midnight-score.test.js tools\dsai-afternoon-score.test.js tools\dsai-spring-score.test.js tools\dsai-summer-score.test.js tools\dsai-autumn-score.test.js tools\dsai-winter-score.test.js tools\dsai-season-score.test.js tools\dsai-weather-score.test.js tools\dsai-climate-score.test.js tools\dsai-temperature-score.test.js tools\dsai-humidity-score.test.js tools\dsai-breeze-score.test.js tools\dsai-frost-score.test.js tools\dsai-dew-score.test.js tools\dsai-mist-score.test.js tools\dsai-fog-score.test.js tools\dsai-hail-score.test.js tools\dsai-shade-score.test.js tools\dsai-light-score.test.js tools\dsai-glow-score.test.js tools\dsai-sparkle-score.test.js tools\dsai-shine-score.test.js tools\dsai-radiance.test.js tools\dsai-luminosity.test.js tools\dsai-brilliance.test.js tools\dsai-splendour.test.js tools\dsai-grandeur.test.js tools\dsai-majesty.test.js tools\dsai-dazzle.test.js tools\dsai-glitter-score.test.js tools\dsai-shimmer.test.js tools\dsai-glimmer.test.js tools\dsai-flicker-score.test.js tools\dsai-twinkle.test.js tools\dsai-beam-score.test.js tools\dsai-ray-score.test.js tools\dsai-halo-score.test.js tools\dsai-aura-score.test.js tools\dsai-gates.test.js tools\dsai-habits.test.js tools\dsai-instant.test.js tools\dsai-intent.test.js tools\dsai-launcher.test.js tools\dsai-learning.test.js tools\dsai-markdown.test.js tools\dsai-model-switch.test.js tools\dsai-multipart.test.js tools\dsai-password.test.js tools\dsai-permissions.test.js tools\dsai-persona.test.js tools\dsai-quiz.test.js tools\dsai-reminders.test.js tools\dsai-todo.test.js tools\dsai-standing.test.js tools\dsai-storage.test.js tools\dsai-retrieval.test.js tools\dsai-site.test.js tools\dsai-style.test.js tools\dsai-system.test.js tools\dsai-text.test.js tools\dsai-ui.test.js tools\dsai-update.test.js tools\dsai-vault.test.js tools\dsai-voice-cli.test.js tools\dsai-voice.test.js tools\dsai-web.test.js tools\dsai-fuzzy.test.js tools\filesystem-mcp.test.js tools\office-mcp.test.js tests\test-playwright-mcp-filter.js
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
