'use strict';

const { spawn } = require('node:child_process');
const readline = require('node:readline');
const path = require('node:path');
const { summariseToolOutput, isSearchBotDetectionError, simplifySearchQuery } = require('./dsai-learning');

const root = path.resolve(__dirname, '..');
const powershell = path.join(
  process.env.SystemRoot || 'C:\\Windows',
  'System32',
  'WindowsPowerShell',
  'v1.0',
  'powershell.exe'
);

const CONNECTORS = Object.freeze({
  browser: {
    label: 'Browser control',
    command: process.execPath,
    args: [path.join(__dirname, 'playwright-mcp-filter.js')]
  },
  search: {
    label: 'Web search (sends the query to DuckDuckGo)',
    command: process.env.ComSpec || 'cmd.exe',
    args: ['/d', '/s', '/c', 'npx.cmd -y duckduckgo-websearch']
  },
  outlook: {
    label: 'Outlook desktop, Classic Inbox, and draft creation',
    command: powershell,
    args: [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(__dirname, 'outlook-mcp.ps1')
    ]
  },
  files: {
    label: 'Approved Dropbox, OneDrive, and iCloud text files',
    command: process.execPath,
    args: [path.join(__dirname, 'filesystem-mcp.js')]
  },
  office: {
    label: 'Approved Word and Excel documents',
    command: process.execPath,
    args: [path.join(__dirname, 'office-mcp.js')]
  },
  system: {
    label: 'Local system information',
    command: powershell,
    args: [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(__dirname, 'system-info-mcp.ps1')
    ]
  },
  // Gemini cloud assist, approval-gated. The script itself shows the exact
  // prompt in a Windows dialog and sends nothing on Cancel; the key stays
  // in %USERPROFILE%\.continue\.env and is never read by the web server.
  // Tools: ask_gemini_cloud (one-shot help) and reflect_on_task (Gemini
  // teacher: propose reusable lessons from a redacted task trace as JSON).
  cloud: {
    label: 'Gemini cloud assist (approval required; public, non-sensitive text only)',
    command: powershell,
    args: [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-STA', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(__dirname, 'cloud-assist-mcp.ps1')
    ]
  }
});

class McpClient {
  // initializeTimeoutMs is deliberately much longer than the 30s general
  // request timeout: on Windows a cold MCP server is a whole PowerShell
  // process (cloud/outlook/system) or an `npx @playwright/mcp@latest`
  // check-and-launch (browser), and under the CPU load of the local
  // Qwen3-8B model that can take well over 30s. A 30s initialize with
  // no retry made every follow-up message fail with "MCP request
  // 'initialize' timed out" after the 2-minute idle close had killed
  // the warm servers — the first message worked because its servers
  // were still warm, the next ones had to cold-start. initialize is
  // retried once on a freshly spawned server (see startProcess).
  constructor({ command, args, cwd = root, env = null, requestTimeoutMs = 30000, initializeTimeoutMs = 120000, initializeAttempts = 2 }) {
    this.command = command;
    this.args = args;
    this.env = env;
    this.cwd = cwd;
    this.requestTimeoutMs = requestTimeoutMs;
    this.initializeTimeoutMs = initializeTimeoutMs;
    this.initializeAttempts = initializeAttempts;
    this.child = null;
    this.nextId = 1;
    this.pending = new Map();
    this.startPromise = null;
  }

  async start() {
    // Join an in-flight start instead of spawning a second server, but
    // never return a stale promise for a server that has since died.
    const alive = this.child && this.child.exitCode === null && !this.child.killed;
    if (this.startPromise && alive) return this.startPromise;
    if (this.startPromise && !alive) this.startPromise = null;
    const promise = this.startProcess();
    this.startPromise = promise;
    // A failed start must not poison this client: clear the rejected
    // promise so a later start() can try again instead of re-throwing
    // the old failure forever.
    promise.catch(() => {
      if (this.startPromise === promise) this.startPromise = null;
    });
    return promise;
  }

  spawnChild() {
    this.child = spawn(this.command, this.args, {
      cwd: this.cwd,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      ...(this.env ? { env: { ...process.env, ...this.env } } : {})
    });
    // Handlers must only act for the child they were wired to: after a
    // failed initialize the retry spawns a fresh child, and a late
    // 'close'/'error' from the old one must not fail the new server's
    // pending requests or clear its reference.
    const child = this.child;

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      process.stderr.write(`[DSAI MCP] ${chunk}`);
    });

    const lines = readline.createInterface({
      input: child.stdout,
      crlfDelay: Infinity
    });
    lines.on('line', (line) => this.handleLine(line));
    lines.on('close', () => {
      if (this.child === child) this.failPending(new Error('MCP server closed its output.'));
    });
    child.on('error', (error) => {
      if (this.child === child) this.failPending(error);
    });
    child.on('close', (code, signal) => {
      if (this.child !== child) return;
      const reason = signal
        ? `MCP server exited after signal ${signal}.`
        : `MCP server exited with code ${code}.`;
      this.failPending(new Error(reason));
      // Only the child reference is cleared here. startPromise is left
      // alone so an in-flight startProcess retry is not disturbed; the
      // start() liveness check above treats a null child as dead.
      this.child = null;
    });
  }

  // End stdin, wait briefly for the child to exit, then force-kill it.
  // Used after a failed initialize so a half-started server (e.g. a
  // Playwright/Chrome launch still holding its profile) is gone before
  // the retry spawns a fresh one — otherwise the two fight and the
  // retry times out the same way.
  async terminateChild() {
    const child = this.child;
    if (!child) return;
    this.child = null;
    this.failPending(new Error('MCP server was restarted after a failed start.'));
    try {
      child.stdin.end();
    } catch {
      // Stdin already closed; the exit wait below still applies.
    }
    if (child.exitCode !== null) return;
    const exited = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), 2000);
      timer.unref();
      child.once('close', () => { clearTimeout(timer); resolve(true); });
    });
    if (!exited && child.exitCode === null && !child.killed) {
      try {
        child.kill();
      } catch {
        // Already gone; the wait below resolves on its own.
      }
      await new Promise((resolve) => {
        if (child.exitCode !== null) {
          resolve();
          return;
        }
        const timer = setTimeout(resolve, 3000);
        timer.unref();
        child.once('close', () => { clearTimeout(timer); resolve(); });
      });
    }
  }

  async startProcess() {
    let lastError = null;
    for (let attempt = 1; attempt <= this.initializeAttempts; attempt++) {
      this.spawnChild();
      try {
        await this.request('initialize', {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'dsai-local-web-chat', version: '1.0.0' }
        }, this.initializeTimeoutMs);
        this.notify('notifications/initialized');
        return;
      } catch (error) {
        lastError = error;
        await this.terminateChild();
      }
    }
    throw new Error(
      `MCP request 'initialize' failed after ${this.initializeAttempts} attempt(s): ${lastError ? lastError.message : 'unknown error'}`
    );
  }

  handleLine(line) {
    if (!line) return;

    let message;
    try {
      message = JSON.parse(line);
    } catch (error) {
      this.failPending(new Error(`MCP server returned invalid JSON: ${error.message}`));
      return;
    }

    if (!message || typeof message !== 'object' ||
        !Object.prototype.hasOwnProperty.call(message, 'id')) {
      return;
    }

    const pending = this.pending.get(message.id);
    if (!pending) return;
    this.pending.delete(message.id);
    clearTimeout(pending.timer);

    if (message.error) {
      pending.reject(new Error(message.error.message || 'MCP request failed.'));
    } else {
      pending.resolve(message.result);
    }
  }

  request(method, params, timeoutMs = this.requestTimeoutMs) {
    if (!this.child || this.child.killed || !this.child.stdin.writable) {
      return Promise.reject(new Error('MCP server is not running.'));
    }

    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`MCP request '${method}' timed out.`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdin.write(`${JSON.stringify({
        jsonrpc: '2.0',
        id,
        method,
        params
      })}\n`, (error) => {
        if (!error) return;
        const pending = this.pending.get(id);
        if (!pending) return;
        this.pending.delete(id);
        clearTimeout(pending.timer);
        pending.reject(error);
      });
    });
  }

  notify(method, params = {}) {
    if (!this.child || this.child.killed || !this.child.stdin.writable) {
      throw new Error('MCP server is not running.');
    }
    this.child.stdin.write(`${JSON.stringify({
      jsonrpc: '2.0',
      method,
      params
    })}\n`);
  }

  failPending(error) {
    for (const [id, pending] of this.pending) {
      clearTimeout(pending.timer);
      pending.reject(error);
      this.pending.delete(id);
    }
  }

  close() {
    this.failPending(new Error('MCP client was closed.'));
    // Clear the references first: a client that is being closed must
    // never be handed out again as "healthy" while its process is
    // still shutting down (its exitCode is still null until it exits).
    this.startPromise = null;
    const child = this.child;
    this.child = null;
    if (!child || child.killed) return;
    child.stdin.end();
    const forceKill = setTimeout(() => {
      if (child.exitCode === null && !child.killed) child.kill();
    }, 3000);
    forceKill.unref();
    child.once('close', () => clearTimeout(forceKill));
  }
}

class McpRegistry {
  constructor({ connectorConfigs = CONNECTORS, clientOptions = {} } = {}) {
    this.connectorConfigs = connectorConfigs;
    this.clientOptions = clientOptions;
    this.clients = new Map();
    this.tools = new Map();
    this.idleTimer = null;
    this.browserCdpEndpoint = null;
  }

  // "Use my Chrome" toggle: point the browser connector at the user's
  // real Chrome (CDP, localhost) or back to the built-in browser.
  // Changing mode closes the running browser server so the next call
  // respawns in the new mode. Null = built-in, the default.
  setBrowserCdpEndpoint(endpoint) {
    const next = endpoint || null;
    if (next === this.browserCdpEndpoint) return;
    this.browserCdpEndpoint = next;
    const client = this.clients.get('browser');
    if (client) {
      client.close();
      this.clients.delete('browser');
    }
  }

  async getClient(provider) {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    let client = this.clients.get(provider);
    // Reuse only a provably live server: a child whose stdin is closed
    // (e.g. it was told to shut down) looks alive by exitCode alone,
    // but can never answer a request.
    if (client && client.child && client.child.exitCode === null && !client.child.killed &&
        client.child.stdin && client.child.stdin.writable) return client;
    if (client) {
      client.close();
      this.clients.delete(provider);
    }

    const config = this.connectorConfigs[provider];
    if (!config) throw new Error(`Unknown MCP provider '${provider}'.`);
    const env = provider === 'browser' && this.browserCdpEndpoint
      ? { DSAI_BROWSER_CDP_ENDPOINT: this.browserCdpEndpoint } : null;
    client = new McpClient({ ...config, ...this.clientOptions, env });
    try {
      await client.start();
    } catch (error) {
      client.close();
      // Name the provider: the old bare "MCP request 'initialize'
      // timed out." gave no clue which of browser/search/outlook/files/
      // office/system/cloud had failed to start.
      throw new Error(`${provider} MCP failed to start: ${error.message}`);
    }
    this.clients.set(provider, client);
    return client;
  }

  async getTools(providers) {
    const tools = [];
    for (const provider of providers) {
      const client = await this.getClient(provider);
      const result = await client.request('tools/list', {});
      if (!result || !Array.isArray(result.tools)) {
        throw new Error(`${provider} MCP did not return a valid tools list.`);
      }

      for (const tool of result.tools) {
        if (!tool || typeof tool.name !== 'string' ||
            typeof tool.description !== 'string' || !tool.inputSchema) {
          continue;
        }
        const publicName = `${provider}__${tool.name}`;
        this.tools.set(publicName, { provider, originalName: tool.name });
        tools.push({
          type: 'function',
          function: {
            name: publicName,
            description: tool.description,
            parameters: tool.inputSchema
          }
        });
      }
    }
    return tools;
  }

  // 15 minutes, not 2: chat messages in a real session are minutes
  // apart, and a cold MCP start on Windows (PowerShell, or npx
  // Playwright + Chrome) is the expensive, failure-prone step. Keeping
  // warm servers for a quarter of an hour costs a few idle processes
  // and avoids re-paying that startup on every follow-up message.
  scheduleClose(delayMs = 15 * 60 * 1000) {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.close(), delayMs);
    this.idleTimer.unref();
  }

  requiresApproval(publicName, args) {
    const mapping = this.tools.get(publicName);
    if (!mapping) throw new Error('The model requested an unavailable MCP tool.');

    if (mapping.provider === 'outlook') return mapping.originalName !== 'open_outlook_app';
    if (mapping.provider === 'search') return true;
    // Gemini: always require the web approval step as well as the script's
    // own Windows approval dialog. Nothing reaches Google without two
    // explicit approvals, and private traces never reach this point —
    // tools/dsai-learning.js blocks them before a prompt is built.
    if (mapping.provider === 'cloud') return true;
    if (mapping.provider === 'files') {
      return mapping.originalName === 'create_text_file' || mapping.originalName === 'edit_text_file';
    }
    if (mapping.provider === 'office') {
      return mapping.originalName.startsWith('create_') ||
        mapping.originalName.startsWith('replace_') ||
        mapping.originalName.startsWith('edit_');
    }
    if (mapping.provider !== 'browser') return false;

    const mutatingTools = new Set([
      'browser_click',
      'browser_close',
      'browser_drag',
      'browser_fill_form',
      'browser_handle_dialog',
      'browser_navigate_back',
      'browser_press_key',
      'browser_select_option',
      'browser_tabs',
      'browser_type'
    ]);
    return mutatingTools.has(mapping.originalName) || mapping.originalName === 'browser_navigate';
  }

  async callTool(publicName, args, options = {}) {
    const mapping = this.tools.get(publicName);
    if (!mapping) throw new Error('The model requested an unavailable MCP tool.');

    const result = await this.callToolOnce(mapping, args, options);
    // Search only: DuckDuckGo blocks automated queries ("bot detection")
    // and the search server has no retry of its own, so one block used
    // to end the task — the model promised a retry and then stopped,
    // with no number and no source. Retry once here, with a simpler
    // query, reusing the approval already granted for this search: the
    // simplified query is a strict subset of the approved query's
    // words, so no new content is sent to DuckDuckGo.
    if (mapping.provider === 'search' && isSearchBotDetectionError(result.text)) {
      const originalQuery = args && typeof args.query === 'string' ? args.query : null;
      const simplified = simplifySearchQuery(originalQuery);
      if (simplified) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        let retried;
        try {
          retried = await this.callToolOnce(mapping, { ...args, query: simplified });
        } catch (error) {
          retried = { text: error.message, isError: true };
        }
        if (!retried.isError && !isSearchBotDetectionError(retried.text)) return retried;
        return {
          text: `${retried.text} Web search failed after one retry with a simpler query ("${simplified}"). Use the browser tool to open the source page directly, or finish from local files, lessons, and the project index and say in one line that web search failed. Do not stop with a progress update.`,
          isError: true
        };
      }
      // No simpler query exists (the query was already minimal): say
      // plainly that search failed and what to do instead, so the model
      // cannot stall on a bare error.
      return {
        text: `${result.text} Web search failed and the query cannot be simplified further. Use the browser tool to open the source page directly, or finish from local files, lessons, and the project index and say in one line that web search failed. Do not stop with a progress update.`,
        isError: true
      };
    }
    return result;
  }

  async callToolOnce(mapping, args, options = {}) {
    const client = await this.getClient(mapping.provider);
    const result = await client.request('tools/call', {
      name: mapping.originalName,
      arguments: args
    }, 5 * 60 * 1000);
    if (!result || !Array.isArray(result.content)) {
      throw new Error(`${mapping.provider} MCP returned an invalid tool result.`);
    }

    const text = result.content
      .filter((item) => item && item.type === 'text' && typeof item.text === 'string')
      .map((item) => item.text)
      .join('\n');
    // Tool mastery: summarise long output instead of dumping it whole into
    // the 8,192-token local window. Browser results were already capped at
    // 8,000 chars; other tools were capped at 20,000 — larger than the
    // usable context once system prompt + history are counted.
    // Harness calls (options.rawText) bypass the cap: they never feed the
    // snapshot to the model, and the cap was the live v23 media failure —
    // a real YouTube search snapshot is far over 8,000 chars, so the
    // head+tail summary omitted the middle where the video links live and
    // the play chain found nothing to click. A generous sanity bound
    // still applies so a pathological page cannot exhaust memory.
    const maxTextLength = options.rawText ? 2_000_000 : 8000;
    const boundedText = text.length > maxTextLength
      ? summariseToolOutput(text, maxTextLength)
      : text;
    // Screenshot image blocks go to harness callers only (rawText):
    // base64 must never enter the model context.
    const images = options.rawText
      ? result.content
        .filter((item) => item && item.type === 'image' && typeof item.data === 'string')
        .map((item) => ({ data: item.data, mimeType: item.mimeType || 'image/png' }))
      : [];
    return {
      text: boundedText || (result.isError ? 'The MCP tool reported an error.' : 'The MCP tool returned no text.'),
      isError: result.isError === true,
      ...(images.length ? { images } : {})
    };
  }

  close() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    for (const client of this.clients.values()) client.close();
    this.clients.clear();
    this.tools.clear();
  }
}

module.exports = { CONNECTORS, McpClient, McpRegistry };
