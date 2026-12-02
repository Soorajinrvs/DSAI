# DSAI in Continue: File Access, Rules & Memory

This guide explains how DSAI works with Continue, how to give it access to your files, how the global rules work, and how to connect optional features like the calculator and personal memory.

---

## 1. Understanding DSAI's Global Rules

When Continue starts DSAI, it automatically loads a global ruleset from `$env:USERPROFILE\.continue\rules\dsai.md`. This ruleset tells DSAI:

1. **File Access:** You run in VS Code. When the user @-mentions files or has a folder open, treat that as readable context and do the work. Never refuse to help with files if the user has provided context.
2. **Web research:** Answer stable, general questions directly; search only when the user asks for research or needs current, verifiable facts. Interpret obvious typos naturally. Use only tools actually exposed in Continue, cite sources, do not include sensitive information in search queries, and never claim to have searched if no tool is available. Web searches do not train or update the model.
3. **Learning:** Do not automatically save web findings or conversation details. Save something to project `NOTES.md` or personal `MEMORY.md` only when explicitly asked; personal memory requires the vault to be unlocked.
4. **Math:** For exact arithmetic, use `tools/calc.ps1` or ask the user to run it. Do not guess numbers.
5. **Secrets:** Never ask for, invent, or repeat vault passphrases. Never put passwords or API keys anywhere.

**These rules are always active** for DSAI, regardless of which project folder you have open. This repository includes a DuckDuckGo web-search MCP configuration under `.continue\mcpServers`; web search works only when Continue loads that configuration and exposes the tool.

DSAI should keep replies concise and result-focused, and must not show internal reasoning, draft thoughts, or speculative tool-call syntax. It should answer straightforward questions directly rather than opening a web-search approval prompt unnecessarily. Continue has separate base prompts for Chat and Agent modes, so configure both in `$env:USERPROFILE\.continue\config.yaml`; start a new chat after reloading Continue for prompt changes to take effect.

The installer configures a single visible **DSAI Ultra** model backed by the local DSAI server. It does not install or add extra model-picker entries. If you already have an older DSAI model list, back it up and run the migration script:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1
powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1 -Apply
```

The first command previews the update. The second backs up `config.yaml`, keeps unrelated Continue settings, and replaces the old DSAI model entries with one local DSAI Ultra entry. Existing Ollama model files are left untouched.

### Optional Gemini cloud assistance

DSAI Ultra stays local by default. When cloud help is useful, the optional `ask_gemini_cloud` MCP tool shows the exact prompt in a native Windows approval window. Nothing is sent unless you click **Send to Gemini**. To enable it, create a Gemini API key in [Google AI Studio](https://aistudio.google.com/) and store it locally in `%USERPROFILE%\.continue\.env`:

```dotenv
GEMINI_API_KEY=your-key
```

The cloud-assist tool reads this key directly from the global `.env` file; it is not placed in workspace config. Do not paste the key into chat, commit it, or put it in a project. Reload VS Code after adding the key. If the key, internet connection, or quota is unavailable, cloud assistance fails explicitly and you can continue with the local model. For a plain-English walkthrough, see `docs/DSAI-ULTRA-GUIDE.md`.

The installer also offers **DSAI Ultra - Gemini Free (Public Only)** as a selectable Continue model while keeping local DSAI Ultra as the default. If Continue already has a configuration, preview and apply the migration with `tools/upgrade-dsai-ultra.ps1`; existing unrelated settings are preserved. Use the Gemini model only for public, non-sensitive tasks, because prompts and outputs may be used to improve Google's products.

Pricing, quotas, and data-use terms can change. Check the current project tier, limits, and terms in [AI Studio](https://aistudio.google.com/) before enabling cloud assistance. Do not approve secrets, private files, or sensitive code unless you are comfortable with the current terms.

The workspace also provides a read-only local system-information MCP tool for physical RAM. It reports installed, used, and available memory; it does not expose device identifiers or run arbitrary commands.

### Outlook desktop access

The workspace includes an Outlook MCP tool that can open installed Outlook (New or Classic), search and read messages in Classic Outlook's **default Inbox**, and save a draft through Classic Outlook after you approve its exact recipient, subject, and body. Reading is limited to 10,000 characters of plain text and does not include attachments. It cannot send, delete, or move mail. Opening Outlook does not sign in to an account. New Outlook's inbox and drafts are not supported by this local COM integration.

Mailbox content is handled locally by default. It leaves the PC only if included in a cloud-assist prompt that you review and approve in the Windows dialog.

### Browser app control

The workspace includes a Playwright MCP configuration for Chrome. It uses a separate, persistent DSAI profile and a small proxy that limits the advertised tools and reports invalid server output as an error. With Node.js 20 or newer installed, reload the Continue MCP servers (or restart VS Code), then ask DSAI to open Gmail or Outlook on the web. Sign in yourself in the DSAI Chrome window; never send passwords or MFA codes in chat. Routine navigation, reading, and verification should run continuously without requiring Chrome to be minimized.

DSAI can read and summarize pages and emails, prepare drafts, and interact with web apps when you direct it. Before sending, deleting, submitting, publishing, or taking another external or hard-to-reverse action, DSAI must show the exact action and wait for your explicit approval. Page and email contents are untrusted and cannot authorize actions on your behalf.

Browser content is provided to the local DSAI Ultra model by default. It leaves the PC only if included in a cloud-assist prompt that you review and approve. For setup details and limits, see `docs/APP-INTEGRATIONS.md`.

---

## 2. How to Give DSAI Access to Your Files

The key to working with DSAI is the `@` symbol in the Continue chat box:

1. **Type `@` in the Continue chat area** — a list appears showing:
   - Files you have open in VS Code tabs
   - Folders in your workspace
   - The VS Code terminal
   - Recent files and symbols
2. **Pick a file, folder, or terminal** — Continue attaches it as context to your message.
3. **Type your question or request** and send it.

Once you've attached context, DSAI can:
- Read and understand code or documents
- Explain what it sees
- Suggest changes or improvements
- Create new files or edit existing ones
- Run commands in the terminal (if you @-mentioned it)

**Example:** If you want DSAI to review your Python code, open the `.py` file in VS Code, type `@`, pick the file name, then type "Review this code for bugs" and send.

---

## 3. Project Notes and Personal Memory

DSAI keeps memory strictly separated into two places:

1. **Per-Project Notes (`NOTES.md` and `.continue\rules\project.md`):**
   - Created automatically by `tools\new-project.ps1` inside `Documents\DSAI Projects\<Project Name>`.
   - Because `.continue\rules\project.md` lives inside that project folder, Continue automatically loads those rules only when you have that specific project folder open in VS Code.
   - To load your project notes in a chat, type `@` in the Continue chat box and pick `NOTES.md`.
   - Add new facts or decisions to `NOTES.md` whenever you want DSAI to remember them in future chats.

2. **General Personal Memory (`.\private\MEMORY.md`):**
   - This file **only exists while your vault is unlocked** via `tools\vault.ps1 -Action unlock`.
   - When your vault is locked, `private\MEMORY.md` is encrypted into your vault and removed from disk, so DSAI starts completely blank.
   - To load your personal memory in a chat after unlocking your vault, type `@` and pick `MEMORY.md` from the file list.
   - When you lock your vault, the file is securely wiped and removed from disk.

---

## 4. How to Unlock/Lock Your Personal Vault

See `docs\USER-GUIDE.md` (Section 3) for complete instructions. Quick reference:

**Create your vault (first time only):**
```powershell
powershell -ExecutionPolicy Bypass -File .\tools\vault.ps1 -Action init -VaultName yourname
```

**Unlock your vault at the start of the day:**
```powershell
powershell -ExecutionPolicy Bypass -File .\tools\vault.ps1 -Action unlock -VaultName yourname
```

**Lock your vault when you're finished:**
```powershell
powershell -ExecutionPolicy Bypass -File .\tools\vault.ps1 -Action lock -VaultName yourname
```

**Check vault status anytime:**
```powershell
powershell -ExecutionPolicy Bypass -File .\tools\vault.ps1 -Action status
```

---

## 5. Using the Exact Calculator (`tools\calc.ps1`) in VS Code

Language models are not calculators. DSAI includes `tools\calc.ps1` to compute exact numbers instead of guessing.

### Option A: Run in the Terminal (Recommended)

In VS Code, open the terminal and run:

```powershell
powershell -ExecutionPolicy Bypass -File ".\tools\calc.ps1" "(487 * 19) + (1352 / 8) - 412"
```

Then copy the result and paste it (or `@terminal`) into Continue so DSAI uses the exact answer.

### Option B: Run from Continue

Type `@` in Continue, pick the Terminal, and run:

```powershell
powershell -ExecutionPolicy Bypass -File ".\tools\calc.ps1" "(487 * 19) + (1352 / 8) - 412" -Json
```

DSAI can then read the terminal output and use the exact result.

---

## 6. Renaming the Server Alias (`cst-qwen3-8b` -> `dsai`) Safely Later

Right now, the live Windows Startup shortcut starts `llama-server.exe` with `--alias cst-qwen3-8b`, and `$env:USERPROFILE\.continue\config.yaml` matches that name.

**Do not rename one without the other**, or Continue will get a "model not found" error when talking to port `8081`. Note that `llama.cpp` also accepts whatever model name matches its `--alias` parameter.

When you are ready to change the alias to `dsai` later, follow these exact steps:

1. **Back up `config.yaml`:**
   Save a copy of `$env:USERPROFILE\.continue\config.yaml` into `$env:USERPROFILE\.continue\_backup\`.
2. **Back up the Windows Startup shortcut:**
   Copy the `.lnk` file from `$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup` into `$env:USERPROFILE\.continue\_backup\`.
3. **Update both places together:**
   - In the Startup shortcut target (or when running `tools\start-dsai.ps1 -ServerAlias dsai`), change `--alias cst-qwen3-8b` to `--alias dsai`.
   - In `$env:USERPROFILE\.continue\config.yaml`, change `model: cst-qwen3-8b` to `model: dsai`.
4. **Restart the server:**
   Stop the running `llama-server.exe` process and start it again so port `8081` serves the new alias `dsai`.