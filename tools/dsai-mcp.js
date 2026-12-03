'use strict';

const { spawn } = require('node:child_process');
const readline = require('node:readline');
const path = require('node:path');
const { summariseToolOutput } = require('./dsai-learning');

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
  constructor({ command, args, cwd = root, requestTimeoutMs = 30000 }) {
    this.command = command;
    this.args = args;
    this.cwd = cwd;
    this.requestTimeoutMs = requestTimeoutMs;
    this.child = null;
    this.nextId = 1;
    this.pending = new Map();
    this.startPromise = null;
  }

  async start() {
    if (this.startPromise) return this.startPromise;
    this.startPromise = this.startProcess();
    return this.startPromise;
  }

  async startProcess() {
    this.child = spawn(this.command, this.args, {
      cwd: this.cwd,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.child.stdout.setEncoding('utf8');
    this.child.stderr.setEncoding('utf8');
    this.child.stderr.on('data', (chunk) => {
      process.stderr.write(`[DSAI MCP] ${chunk}`);
    });

    const lines = readline.createInterface({
      input: this.child.stdout,
      crlfDelay: Infinity
    });
    lines.on('line', (line) => this.handleLine(line));
    lines.on('close', () => this.failPending(new Error('MCP server closed its output.')));
    this.child.on('error', (error) => this.failPending(error));
    this.child.on('close', (code, signal) => {
      const reason = signal
        ? `MCP server exited after signal ${signal}.`
        : `MCP server exited with code ${code}.`;
      this.failPending(new Error(reason));
      this.child = null;
      this.startPromise = null;
    });

    await this.request('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'dsai-local-web-chat', version: '1.0.0' }
    });
    this.notify('notifications/initialized');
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
    const child = this.child;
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
  constructor({ connectorConfigs = CONNECTORS } = {}) {
    this.connectorConfigs = connectorConfigs;
    this.clients = new Map();
    this.tools = new Map();
    this.idleTimer = null;
  }

  async getClient(provider) {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    let client = this.clients.get(provider);
    if (client && client.child && client.child.exitCode === null && !client.child.killed) return client;
    if (client) {
      client.close();
      this.clients.delete(provider);
    }

    const config = this.connectorConfigs[provider];
    if (!config) throw new Error(`Unknown MCP provider '${provider}'.`);
    client = new McpClient(config);
    try {
      await client.start();
    } catch (error) {
      client.close();
      throw error;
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

  scheduleClose(delayMs = 2 * 60 * 1000) {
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

  async callTool(publicName, args) {
    const mapping = this.tools.get(publicName);
    if (!mapping) throw new Error('The model requested an unavailable MCP tool.');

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
    const maxTextLength = mapping.provider === 'browser' ? 8000 : 8000;
    const boundedText = text.length > maxTextLength
      ? summariseToolOutput(text, maxTextLength)
      : text;
    return {
      text: boundedText || (result.isError ? 'The MCP tool reported an error.' : 'The MCP tool returned no text.'),
      isError: result.isError === true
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
