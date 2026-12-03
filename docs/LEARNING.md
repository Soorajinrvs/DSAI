# DSAI Ultra: Continuous Learning

DSAI Ultra learns from every task it does, in both the web chat and Continue, from one shared local store. It does not get smarter by magic, and it does not change its own trained model weights. It gets smarter by remembering what worked, what failed, and what you corrected — and reusing that on the next task.

## The loop

```
Capture -> Reflect -> Distill -> Store -> Retrieve -> Apply
```

1. **Capture.** Every finished task (and every failed or timed-out task) becomes a trace: the request, the plan and tools used, the answer, the outcome, and your feedback. Traces are local only.
2. **Reflect.** Gemini is the teacher. After a task, Gemini reviews a *redacted* trace and proposes at most 3 reusable lessons as JSON: a rule, a preference, a mistake to avoid, a fact, or a workflow. If Gemini is unavailable, you cancel, or the task is private, a local fallback proposes a lesson from a user correction or a failure instead. Nothing is invented.
3. **Distill.** Proposals are de-duplicated against existing lessons. If a new lesson conflicts with an active one, the conflict is flagged for you — never silently overwritten.
4. **Store.** Layered, local-only JSON files (see below). Proposed lessons wait for your review; approved ones become active.
5. **Retrieve.** Before a task, only the top 3–5 lessons matching that task (same project / task type / keywords) are injected into the prompt, inside a 900-token budget. The local context is 8,192 tokens, so loading everything would crowd out the task itself.
6. **Apply.** The local model works with those lessons. Lessons that helped earn confidence; lessons tied to a failed task lose confidence and are flagged for review. That feedback is how the system measures whether it actually got smarter, instead of just collecting lessons.

## Plan before acting, verify after acting

Every task runs through roles inside one task — planner, researcher, builder, verifier — not separate models:

- **Planner (local):** restate the goal in one sentence and list the checks that would prove it done.
- **Researcher (local, or Gemini for hard reasoning):** gather only the evidence needed; summarise tool output, never paste whole pages into the answer.
- **Builder (local tools):** small, verifiable steps, using the exact tool for the job. Never guess numbers or code — use the calculator, file, or Office tool, and escalate to Gemini when uncertain instead of hallucinating.
- **Verifier:** check the result against the plan checks. Gemini review for hard, non-private tasks (the **Verify answer** button in the web chat); a local checklist otherwise.

## Autonomy: complete the task, do not annoy the user

- Ask **at most one** clarifying question, and only when the task is truly blocked — when the ambiguity changes the outcome and no sensible default exists.
- Otherwise infer a sensible default, say what you assumed in one line, do the work, and show the result.
- A bare "yes" means proceed with the plan already discussed. Never loop on it.
- If you granted access for a scope (files, browser, apps, email), DSAI uses it — it does not re-ask for permission for each sub-step inside that scope.
- A correction after the fact is the normal loop: it becomes a lesson, not a reason to ask more questions next time. DSAI learns your defaults (formats, folders, tone, tools) so it asks less over time.

**Boundary — this never bypasses the hard guards.** The autonomy rule applies inside granted access only. It does not authorise sending, deleting, submitting, or publishing anything externally without the approval the existing design already requires; it does not authorise sending private, vault, or secret content to Gemini; and it never covers passwords or MFA codes. When one of those is needed, DSAI shows the exact action and waits. That is a guard, not a clarification loop.

## What Gemini sees, and what stays local

| Item | Where it lives | Sent to Gemini? |
|---|---|---|
| Task traces | `%LOCALAPPDATA%\DSAI\learning\traces.jsonl` | Only a redacted summary, only after the Windows approval dialog, only if you enabled Gemini |
| Lessons and proposals | `%LOCALAPPDATA%\DSAI\learning\lessons.json`, `proposals.json` | No — local only |
| Project file index | `<project>/.dsai/index/index.json` (inside each project folder) | No — local only, gitignored |
| Learning state (paused, counts) | `%LOCALAPPDATA%\DSAI\learning\state.json` | No |
| Personal memory (`private/MEMORY.md`) | Vault, only when unlocked | No — never automatically |
| Vault, secrets, `.env`, API keys | Outside the repo / in `%USERPROFILE%\.continue\.env` | No — the privacy gate blocks and redacts them first |
| Private email / Outlook content | Local only | No — private tasks are local-only by design |

The privacy gate (`classifyPrivacy` in `tools/dsai-learning.js`) runs locally before any cloud reflection: it blocks the reflection entirely if the trace contains secret-like text, vault content, or private email/document/code, and redacts email addresses, phone-like numbers, and credential-like strings from anything that is sent. The Gemini key is never read by the web server; `tools/cloud-assist-mcp.ps1` reads it from `%USERPROFILE%\.continue\.env` only.

One Gemini model is used everywhere: **gemini-3.6-flash** — in the direct Continue picker and in the cloud-assist script. The old split (a lite model for the approval-gated path, a stronger one for the picker) is gone.

## Storage locations

- **Primary store (both surfaces):** `%LOCALAPPDATA%\DSAI\learning\` on Windows — `traces.jsonl`, `lessons.json`, `proposals.json`, `state.json`. This folder is outside the repo and is never committed. Override with the `DSAI_LEARNING_DIR` environment variable if needed.
- **Nothing learned goes in git.** Task traces, lessons, preferences, self-reviews, and conversation history are local only. See the privacy-scrub note in `BACKLOG.md`.
- **Project knowledge:** lasting project facts still belong in that project's `NOTES.md`, and repeatable instructions in `.continue/rules/project.md`. Lessons can point at a project, but project files are the durable record.

## Using it

**Web chat (http://127.0.0.1:8765/):**
- Tick **Gemini** to enable cloud help and Gemini reflection for a task (the Windows approval dialog still appears first).
- Tick **Offline** to work with no internet: web search and Gemini are skipped, and the task still completes locally.
- Set a **Project files** folder to search that project's files offline. Use **Reindex** after adding or editing many files; the index is local only.
- After an answer, use **Helpful / Not helpful / Correct this answer / Verify answer** under the message. A correction becomes a proposed lesson.
- The **Learning** panel lists active lessons and proposed lessons. Approve, reject, or delete any of them. **Pause learning** stops capture and retrieval until you resume it. **New chat** clears the page (it does not delete lessons).
- The **Self-review** panel runs a periodic local clean-up pass over recent tasks. Enable the schedule, pick the interval, or **Run review now**. Every proposal (duplicate merge, stale-lesson retirement, conflict, routing tweak, prompt note, consolidation) waits for your Approve / Reject — nothing is applied by the review itself.

**Continue (VS Code):**
- The global rules in `continue-rules/dsai.md` (sections 3 and 3B) describe the same loop for the Continue agent: capture traces, load relevant lessons at task start, reflect with `reflect_on_task` on redacted traces, and ask at most one clarifying question.
- The installer and upgrade scripts (`tools/install-dsai.ps1`, `tools/upgrade-dsai-ultra.ps1`) now write system prompts that include the learning and autonomy rules. Re-run the upgrade preview/apply flow to pick them up in an existing `config.yaml` (it backs the file up first).

## Scheduled self-review

Once a week by default (change it in the web chat's **Self-review** panel, or turn it off), DSAI runs a scoped local pass over recent task traces and proposes clean-up. It needs at least 5 traced tasks; with fewer, it reports that and does nothing.

**What a review proposes:**
- **Duplicate lessons** to merge — keep the stronger one, retire the other.
- **Stale or low-confidence lessons** to retire — a lesson that has not been used in the last traced tasks, is over 30 days old, or whose confidence fell below 0.3 after failures. Retiring keeps it in the store as superseded; it is not deleted.
- **Conflicting lessons** to resolve — keep one, retire the other.
- **Routing tweaks** — a task type that failed locally at least twice in the window is offered to Gemini next time. Approving adds one visible routing override to the learning state; it never applies to private or offline tasks, and it can be removed at any time.
- **Prompt / tool improvements** — a tool that appeared in several failed tasks is flagged as a prompt problem. Approving only records the note; the prompt edit itself is a code change.
- **Lesson consolidation** — the same task type corrected twice becomes one proposed rule lesson (which still waits for your review as a normal lesson proposal).

**Proposals only — never silent self-rewriting.** Nothing in a review is applied until you approve that proposal in the Self-review panel (Approve / Reject per proposal). Scheduled runs are local only: aggregated counts and lesson texts, no request text, no trace content sent anywhere. A Gemini second pass happens only if you tick **Include Gemini second pass** on a manual run — it goes through the same Windows approval dialog as every other cloud call, and never for private traces.

**Controls:** enable/disable the schedule, pick the interval (daily / 3 days / weekly / every 2 weeks), **Run review now** for a manual run, and see the latest review's proposals with their evidence. The web chat checks every 15 minutes whether a review is due (local only, no external action). The schedule, last run, and next due time live in `%LOCALAPPDATA%\DSAI\learning\state.json` alongside the routing overrides; the reviews themselves live in `reviews.json` in the same folder — local only, never in git.

**Continue (VS Code):** section 3C of `continue-rules/dsai.md` describes the same review for the Continue agent: when you ask it to review what DSAI learned, it summarises the traces, lists the clean-ups as separate items, and applies none of them until you say so.

## How to review what it learned

Open the **Learning** panel in the web chat, or read the JSON files in `%LOCALAPPDATA%\DSAI\learning\`. Every lesson carries its type, text, evidence, confidence, scope, status (`proposed` / `active` / `rejected` / `superseded`), and the trace it came from. Delete anything you do not want kept; pausing learning stops new capture.

## Offline-first: it must work without internet

DSAI Ultra is offline-first. Gemini is an optional enhancement for hard reasoning, never a dependency for core work. Everything below works with no internet at all:

| Capability | Offline? | How |
|---|---|---|
| Local chat (Qwen3-8B via llama.cpp) | Yes | The model server is on this computer |
| Learning: capture, local reflection, lessons, retrieval | Yes | `reflectLocally` proposes lessons from corrections/failures; Gemini reflection is a second pass, only online and approved |
| Scheduled self-review | Yes | Local analysis of recent traces; proposals only, never applied without approval; Gemini second pass only on a manual run, online and approved |
| Project file retrieval | Yes | Local index inside the project folder (see below) |
| Triage, routing, tool-output summarising | Yes | Rules-first triage in `tools/dsai-learning.js`; extractive summarising, no model call needed |
| File / Office / calculator tools | Yes | Local tools only |
| Web search, browser web pages | No | Needs the internet; skipped in Offline mode |
| Gemini help, Gemini reflection, Gemini verification | No | Needs the internet and approval; skipped offline |

**Offline mode:** tick **Offline** in the web chat, or set `DSAI_OFFLINE=1`. Web search and Gemini are dropped from that task — the task still runs locally. `GET /api/offline` reports what still works, with no model call and no network.

**If the internet drops mid-task:** the task does not stop. Search/Gemini tool failures are fed back as tool errors, the agent finishes from local files, lessons, and the project index, and the answer says in one line which online step was skipped. Reflection then falls back to `offline-local-fallback` (local proposals only), and the Gemini draft prompt is kept so the same trace can be reflected on later, online, after approval — without re-running the task.

## Offline project retrieval

Set a project folder in the web chat's **Project files** panel (it must be inside an approved folder). DSAI builds a local index at `<project>/.dsai/index/index.json`:

- **What is indexed:** supported text files only (`.md`, `.txt`, `.json`, `.py`, `.js`, and the other text extensions in `tools/filesystem-mcp.js`), up to 2 MiB each, 500 files / 5,000 passages per project. Credential, secret, vault, `.env`, and binary files are never indexed — the same `isProtectedFile` rules as the file tools apply.
- **How search works:** text is split into ~800-character passages; retrieval scores passages by keyword TF-IDF against your request, with a bonus for headings and file-name matches. No embeddings, no embedding download, no model call, no network. The top 4 passages (inside an 800-token budget) are injected into the prompt, with their source file names, so the model can cite them and you can check them.
- **Incremental:** a file is only re-read when its size or modified time changed. Use **Reindex** in the panel to force a full rebuild. The index is per project, so one project's files never leak into another project's answers.
- **Where it lives:** inside the project folder, never in the repo. `.dsai/` is gitignored. Deleting `<project>/.dsai/` removes the index; it rebuilds on the next task.

**Continue (VS Code):** the same idea applies with the folder you have open or `@`-mention — see section 3 below. The web chat's index is the searchable version of that: if a fact lives in a project file, DSAI should find it there instead of guessing, and instead of asking you which file to open.

## Toward superintelligence — what this build adds, and what is next

This build does not claim DSAI Ultra is a superintelligence. It adds the grounded pieces that compound toward one: a shared learning loop across both surfaces, deterministic local/Gemini routing, plan-and-verify roles inside each task, long-horizon retrieval from a local lesson store, tool-output summarising so the small local context is not flooded, and lesson-confidence feedback so the system can measure whether it actually improved. The next capabilities, in order, would be:

1. **Offline retrieval over project files (BACKLOG item 13.2) — built in this release:** a local per-project index (`tools/dsai-retrieval.js`, web chat v15) so lessons and file knowledge compound together.
2. **A small local triage model — built in this release, rules tier + local-model prompt:** `triageTask()` (deterministic, zero model calls) runs on every task; `buildTriagePrompt()` / `parseTriageReply()` is a tiny JSON-only prompt for the same local llama.cpp server. A dedicated small GGUF can be pointed at later via `DSAI_TRIAGE_MODEL_URL` / `DSAI_TRIAGE_MODEL` — the prompt and reply shape stay the same, and the rules tier remains the fallback. This frees the 8B model for the work itself.
3. **Scheduled, scoped self-review — built in this release (web chat v16, BACKLOG item 28):** a periodic local pass over recent traces (`tools/dsai-learning.js`: `runSelfReview` / `analyzeReview`) that proposes lesson clean-up, routing tweaks, and prompt improvements, always as proposals for the user to approve — never silent self-rewriting. Approved routing tweaks become visible data-driven overrides in the learning state; scheduled runs are local only, and a Gemini second pass happens only on a manual run, online, after approval.
4. **Next:** scheduled automation with scoped logs and approval before external actions (BACKLOG item 22), and semantic retrieval over project files (a tiny local embedding model) once the keyword index has been used enough to know what it misses.

## What still needs Windows-side testing

This code was written and reviewed in the repo only; nothing was run here. On Windows, after reviewing the diff: restart the web chat (`tools/start-dsai-web.ps1`), check `/api/status` reports version 16, complete a task with Gemini ticked, correct an answer, and confirm a proposed lesson appears in the Learning panel. Then approve it, start a similar task, and confirm the lesson is applied. See `docs/DSAI-ULTRA-GUIDE.md` for the setup steps.
