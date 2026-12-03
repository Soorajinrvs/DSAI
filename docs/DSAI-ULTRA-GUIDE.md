# DSAI Ultra: Setup and Everyday Use

DSAI Ultra is one assistant with a local-first model and optional cloud help. The model picker has one DSAI Ultra entry: it runs on your computer by default. If cloud help would materially improve a task, DSAI can show the exact text it wants to send to Google Gemini in a Windows approval window. Nothing is sent unless you click **Send to Gemini**.

## Set up the local assistant

1. Open the DSAI folder in VS Code.
2. In PowerShell, run the installer:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\tools\install-dsai.ps1
   ```

3. If you already have an older DSAI model list, preview and apply the safe migration. It backs up `config.yaml`, keeps unrelated Continue settings, and consolidates the old DSAI entries into one local DSAI Ultra entry:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1
   powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1 -Apply
   ```

4. Start the local model server:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\tools\start-dsai.ps1
   ```

   The launcher defaults to CPU and requires at least 8 GiB of free physical RAM. Vulkan is currently disabled because Adreno inference either timed out or returned corrupted text, even with FP16 disabled and small batches. CPU inference has produced a valid short chat response; broader correctness and performance still need testing. If startup is refused, close memory-heavy apps and try again; the launcher does not change Windows paging settings.

5. Reload VS Code or Continue, then use **DSAI Ultra** in the model picker.

The local model must already be installed and running. DSAI's installer does not silently download large model files. Old, unused local models are not removed from your computer by the migration.

## Use DSAI Ultra without VS Code

The optional local web chat runs in your browser and connects only to the local model server. Create a desktop shortcut once:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\install-dsai-web-shortcut.ps1
```

Double-click **DSAI Ultra Chat** to start the CPU model and open the chat. The same 8 GiB free-RAM check applies; if it fails while VS Code is open, close VS Code and launch the shortcut again. The chat page and model server keep running independently of VS Code. This does not change the Vulkan inference limitation.

The standalone chat can optionally use the existing browser, DuckDuckGo search, Outlook app launch, Classic Outlook Inbox/draft tools, approved Dropbox/OneDrive/iCloud sync folders, Word/Excel automation, and local memory-information MCP connectors. File roots are configured outside the repository in `%LOCALAPPDATA%\DSAI\allowed-folders.json`; run `tools\configure-dsai-file-access.ps1` to approve detected roots. Text-file tools can list folders and read, create, or edit supported text files; Word/Excel tools support `.docx` and `.xlsx` files through installed Microsoft Office. Local changes in sync folders may propagate to their cloud accounts. Existing documents get a timestamped backup before edits, and each Office or text-file write asks for approval. Word text replacement replaces the whole plain-text body and does not preserve complex formatting. Excel access is limited to displayed values and bounded cell updates; formula-like text is rejected. Outlook can be opened (New or Classic); Inbox search/read and draft creation are supported only in Classic Outlook. Draft creation requires approval of the exact recipient, subject, and body. It cannot send or delete email. No file-delete tool exists, and PDF or other Office formats are not supported. Turn on only integrations needed for a request. Browser navigation and interactive actions, web searches, Outlook reads, and Outlook draft creation show their details and wait for approval. Web-search text is sent to DuckDuckGo. Browser automation can work with websites, but it is not unrestricted control of Windows applications. App support is added per connector; there is no universal connector for every program. Do not enter passwords or MFA codes into chat.

## Optional: enable Gemini cloud assistance

Cloud assistance is off unless the local cloud-assist MCP configuration is loaded and a Gemini key is available.

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/).
2. Open `%USERPROFILE%\.continue\.env` (create the file if needed) and add:

   ```dotenv
   GEMINI_API_KEY=your-key
   ```

3. Save the file and reload Continue's MCP servers or restart VS Code.
4. When DSAI decides cloud help is useful, review the exact text in the Windows dialog. Click **Send to Gemini** to send it, or **Cancel** to send nothing and continue locally.

The cloud tool reads the key from the global `.env`; it is not stored in the repository or a project. Never paste the key into chat or commit it. The free tier may have usage limits and may use requests to improve Google's products; do not approve sensitive information unless you are comfortable with the current terms.

## Work with projects and browser apps

Create a separate folder for each project:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\new-project.ps1
```

Write lasting facts in the project's `NOTES.md` and repeatable workflow instructions in `.continue\rules\project.md`. New projects receive the configured browser and cloud-assist MCP files. The cloud key remains in your global Continue folder.

For Gmail, Outlook, or another website, DSAI opens a dedicated Chrome profile. Sign in yourself the first time; the profile keeps the signed-in session on this PC. DSAI can read, summarize, and draft. It must still show the exact email or external action and get your approval before sending, deleting, submitting, or publishing. Browser and email contents stay local by default. Selecting the Gemini free model sends its task context to Google, so use it only for public, non-sensitive pages—not signed-in email or other personal data.

## What is not available yet

DSAI Ultra does not currently schedule unattended automation, support Gmail/Outlook write APIs, edit PDF files, preserve complex Word formatting during full-text replacement, or control arbitrary native Windows apps. Each additional app needs its own scoped connector and approvals.

## Continuous learning

DSAI Ultra learns from every task — see [docs/LEARNING.md](docs/LEARNING.md). In the web chat, tick **Gemini** to enable cloud help and Gemini reflection (the Windows approval dialog still appears first), use **Helpful / Not helpful / Correct this answer / Verify answer** under any answer, and review proposed lessons in the **Learning** panel. In Continue, the same loop is in the global rules (`continue-rules/dsai.md`, sections 3 and 3B): capture traces, load the top relevant lessons before a task, reflect with `reflect_on_task` on redacted traces, and ask at most one clarifying question. Learning data lives only on your computer, under `%LOCALAPPDATA%\DSAI\learning\`, and is never committed to git. DSAI does not claim to be a superintelligence; the learning loop, planning and verification roles, and lesson-confidence feedback are the grounded steps toward compounding knowledge across tasks.
