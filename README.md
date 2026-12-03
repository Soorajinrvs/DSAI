# DSAI Ultra

DSAI Ultra is a local-first Windows assistant for Visual Studio Code. Use it to explain code, draft documents, run exact calculations and organise projects. Continue provides the chat interface and llama.cpp runs the model on your PC.

## What changed

The latest upgrade brings local chat and optional Gemini assistance into one **DSAI Ultra** entry in Continue. You can review the exact text in a Windows dialog before sending it to Gemini. The local launcher configures an 8,192-token context window. The launcher requests GPU offload for supported builds.

**Offline-first (new, web chat v16):** DSAI Ultra works with no internet. Tick **Offline** in the web chat, or set `DSAI_OFFLINE=1`: web search and Gemini are skipped and the task still completes locally. Set a **Project files** folder and DSAI searches that project's documents from a local index inside the project folder (`<project>/.dsai/index/`, never committed) — no embeddings, no cloud. Triage, routing, summarising, and learning all run locally too; Gemini reflection is a second pass, only online and approved. A scheduled **self-review** (weekly by default) proposes lesson clean-up, routing tweaks, and prompt improvements — always as proposals for you to approve, never silent self-rewriting. See [docs/LEARNING.md](docs/LEARNING.md). The web chat is version 16.

## Install on Windows

1. Install [VS Code](https://code.visualstudio.com/) and the [Continue extension](https://marketplace.visualstudio.com/items?itemName=Continue.continue). Download this repository using **Code → Download ZIP**, extract it, and open the extracted DSAI folder in VS Code.
2. Download a [Windows llama.cpp release](https://github.com/ggml-org/llama.cpp/releases) matching your hardware. Extract the server and its supporting files into `%USERPROFILE%\.continue\local-llm`. Place the [Qwen3-8B Q4_K_M model](https://huggingface.co/Qwen/Qwen3-8B-GGUF) in its `models` subfolder with the filename `Qwen3-8B-Q4_K_M.gguf`. Allow at least 4 GiB of free RAM for the launcher's startup check.
3. In the VS Code PowerShell terminal, run the installer from the extracted repository folder.

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\install-dsai.ps1
```

4. If you already have a Continue configuration, preview the migration, review it, then apply it. The upgrade script backs up your configuration.

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1
powershell -ExecutionPolicy Bypass -File .\tools\upgrade-dsai-ultra.ps1 -Apply
```

5. Start the server. Once the model has loaded, check the local endpoint.

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\start-dsai.ps1
Invoke-RestMethod http://127.0.0.1:8081/v1/models
```

6. Reload the VS Code window, open Continue and select **DSAI Ultra**. Try “Explain the startup script in three bullet points.” If the endpoint is unavailable, check the launcher output and the latest log in `private/logs`.

### Lightweight chat without opening VS Code

The standalone local chat is available at [http://127.0.0.1:8765/](http://127.0.0.1:8765/) while its server is running. To start it, run this from the DSAI folder in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\start-dsai-web.ps1
```

Or install the **DSAI Ultra Chat** desktop shortcut with `tools\install-dsai-web-shortcut.ps1`. The address uses `127.0.0.1` (localhost), so it is reachable only from this PC, not other devices on your network. The lightweight web page is an alternative interface to the same local model; it does not make inference faster or provide arbitrary control of every Windows app.

## Everyday use

Local chat works offline once the runtime and model are installed. Web search and cloud tools use external services. Offline mode (tick **Offline** in the web chat, or set `DSAI_OFFLINE=1`) drops web search and Gemini and still completes tasks locally from files, lessons, and the project index. For cloud setup, project creation and permissions, see the [DSAI Ultra guide](docs/DSAI-ULTRA-GUIDE.md). For local notes and vault commands, see the [user guide](docs/USER-GUIDE.md). For how DSAI learns from tasks, see [docs/LEARNING.md](docs/LEARNING.md) — lessons live only on your computer, under `%LOCALAPPDATA%\DSAI\learning\`, and are never committed to git. Project file indexes live inside each project folder under `.dsai/index/` and are gitignored too.

## Licence

No licence has been selected for the original project files.
