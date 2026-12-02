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

   The launcher defaults to CPU and requires at least 8 GiB of free physical RAM. Vulkan is currently disabled because Adreno inference either timed out or returned corrupted text, even with FP16 disabled and small batches. The CPU inference path has not yet been validated on this machine either. If startup is refused, close memory-heavy apps and try again; the launcher does not change Windows paging settings.

5. Reload VS Code or Continue, then use **DSAI Ultra** in the model picker.

The local model must already be installed and running. DSAI's installer does not silently download large model files. Old, unused local models are not removed from your computer by the migration.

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

DSAI Ultra does not currently schedule unattended automation, fully edit Word or Excel files, or control arbitrary native Windows apps. Those integrations need their own scoped implementation and are tracked in `BACKLOG.md`.
