'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const test = require('node:test');
const { McpRegistry } = require('./dsai-mcp');
const {
  getOutlookSendLimitation,
  isExplicitOutlookAppLaunch
} = require('./dsai-request-routing');

const root = path.resolve(__dirname, '..');
const appPath = path.join(__dirname, 'dsai-web.js');
// Version assertions read the shipped version so a release bump
// never rots this suite (v51).
const shippedVersion = Number(
  fs.readFileSync(appPath, 'utf8').match(/const webVersion = (\d+);/)[1]);

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}

async function findFreePort() {
  const listener = netServer();
  const port = await listen(listener);
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

function netServer() {
  return http.createServer();
}

test('only explicit Outlook app-launch requests are routed directly', () => {
  assert.equal(isExplicitOutlookAppLaunch([
    { role: 'user', content: 'open my outlook app' }
  ], ['browser', 'outlook']), true);
  assert.equal(isExplicitOutlookAppLaunch([
    { role: 'user', content: 'open my outlook app' },
    { role: 'assistant', content: 'Opened Classic Outlook.' },
    { role: 'user', content: 'can u open' }
  ], ['browser', 'outlook']), true);
  assert.equal(isExplicitOutlookAppLaunch([
    { role: 'user', content: 'Open the Outlook website' }
  ], ['browser', 'outlook']), false);
  assert.equal(isExplicitOutlookAppLaunch([
    { role: 'user', content: 'open my outlook app and search unread email' }
  ], ['browser', 'outlook']), false);
  assert.equal(isExplicitOutlookAppLaunch([
    { role: 'user', content: 'can u open' }
  ], ['browser', 'outlook']), false);
  assert.equal(isExplicitOutlookAppLaunch([
    { role: 'user', content: 'open my outlook app' }
  ], ['browser']), false);
});

test('Outlook send requests without the browser get an immediate honest limitation', () => {
  const messages = [
    { role: 'user', content: 'open outlook' },
    { role: 'assistant', content: 'Opened Outlook.' },
    { role: 'user', content: 'after opening up send Hi to Marcelo' }
  ];
  const limitation = getOutlookSendLimitation(messages, ['outlook']);
  assert.match(limitation, /cannot send email/);
  assert.match(limitation, /No email was sent/);
  assert.equal(getOutlookSendLimitation(messages, ['outlook', 'browser']), null);
  assert.equal(getOutlookSendLimitation([
    { role: 'user', content: 'send this summary to my teammate' }
  ], ['outlook']), null);
});

async function waitForStatus(url, child) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (child.exitCode !== null) throw new Error('DSAI web test process exited during startup.');
    try {
      const response = await fetch(`${url}/api/status`, { signal: AbortSignal.timeout(500) });
      if (response.ok) return response.json();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error('DSAI web test process did not become ready.');
}

async function request(label, ...args) {
  try {
    return await fetch(...args);
  } catch (error) {
    throw new Error(`${label}: ${error.message}`, { cause: error });
  }
}

test('MCP registry namespaces tools and requires approval for sensitive actions', async (t) => {
  const serverProgram = `
    const readline = require('node:readline');
    const tools = JSON.parse(process.argv[1]);
    const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    lines.on('line', (line) => {
      const request = JSON.parse(line);
      if (request.method === 'initialize') {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { protocolVersion: '2024-11-05', capabilities: {}, serverInfo: { name: 'fake', version: '1' } } }) + String.fromCharCode(10));
      } else if (request.method === 'tools/list') {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { tools: tools.map((name) => ({ name, description: 'test tool', inputSchema: { type: 'object', properties: {}, additionalProperties: false } })) } }) + String.fromCharCode(10));
      } else if (request.method === 'tools/call') {
        const text = request.params.name === 'browser_snapshot'
          ? '<div>'.repeat(3000)
          : JSON.stringify(request.params.arguments);
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text }] } }) + String.fromCharCode(10));
      }
    });
  `;
  const configFor = (tools) => ({
    command: process.execPath,
    args: ['-e', serverProgram, JSON.stringify(tools)],
    cwd: root
  });
  const registry = new McpRegistry({
    connectorConfigs: {
      browser: configFor(['browser_click', 'browser_navigate_back', 'browser_snapshot']),
      search: configFor(['web_search']),
      outlook: configFor([
        'search_outlook_inbox',
        'read_outlook_message',
        'create_outlook_draft',
        'open_outlook_app'
      ]),
      files: configFor(['list_files', 'read_text_file', 'create_text_file', 'edit_text_file']),
      office: configFor(['read_word_document', 'create_word_document', 'replace_word_document_text']),
      cloud: configFor(['ask_gemini_cloud', 'reflect_on_task'])
    }
  });
  t.after(() => registry.close());

  const tools = await registry.getTools(['browser', 'search', 'outlook', 'files', 'office', 'cloud']);
  assert.deepEqual(
    tools.map((tool) => tool.function.name),
    [
      'browser__browser_click',
      'browser__browser_navigate_back',
      'browser__browser_snapshot',
      'search__web_search',
      'outlook__search_outlook_inbox',
      'outlook__read_outlook_message',
      'outlook__create_outlook_draft',
      'outlook__open_outlook_app',
      'files__list_files',
      'files__read_text_file',
      'files__create_text_file',
      'files__edit_text_file',
      'office__read_word_document',
      'office__create_word_document',
      'office__replace_word_document_text',
      'cloud__ask_gemini_cloud',
      'cloud__reflect_on_task'
    ]
  );
  assert.equal(registry.requiresApproval('browser__browser_click', {}), true);
  assert.equal(registry.requiresApproval('browser__browser_navigate_back', {}), true);
  assert.equal(registry.requiresApproval('browser__browser_snapshot', {}), false);
  assert.equal(registry.requiresApproval('search__web_search', {}), true);
  assert.equal(registry.requiresApproval('outlook__search_outlook_inbox', {}), true);
  assert.equal(registry.requiresApproval('outlook__create_outlook_draft', {
    to: 'person@example.com',
    subject: 'Meeting',
    body: 'Hello'
  }), true);
  assert.equal(registry.requiresApproval('outlook__open_outlook_app', {}), false);
  assert.equal(registry.requiresApproval('files__list_files', {}), false);
  assert.equal(registry.requiresApproval('files__read_text_file', {}), false);
  assert.equal(registry.requiresApproval('files__create_text_file', {}), true);
  assert.equal(registry.requiresApproval('files__edit_text_file', {}), true);
  assert.equal(registry.requiresApproval('office__read_word_document', {}), false);
  assert.equal(registry.requiresApproval('office__create_word_document', {}), true);
  assert.equal(registry.requiresApproval('office__replace_word_document_text', {}), true);
  assert.equal(registry.requiresApproval('cloud__ask_gemini_cloud', { prompt: 'hello' }), true);
  assert.equal(registry.requiresApproval('cloud__reflect_on_task', { prompt: 'hello' }), true);
  const result = await registry.callTool('browser__browser_click', { element: 'play' });
  assert.deepEqual(JSON.parse(result.text), { element: 'play' });
  assert.equal(result.isError, false);
  const snapshot = await registry.callTool('browser__browser_snapshot', {});
  assert.ok(snapshot.text.length < 8100);
  assert.match(snapshot.text, /characters omitted to keep the prompt inside/);
});

test('a failed web search retries once with a simpler query', async (t) => {
  // Regression: DuckDuckGo answered a Fremantle population search with
  // bot detection and the search never retried — the model promised a
  // retry and then stopped, with no number and no source. The registry
  // must retry once itself, with a simplified query.
  const searchProgram = `
    const readline = require('node:readline');
    let calls = 0;
    const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    lines.on('line', (line) => {
      const request = JSON.parse(line);
      if (request.method === 'initialize') {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { protocolVersion: '2024-11-05', capabilities: {}, serverInfo: { name: 'fake-search', version: '1' } } }) + String.fromCharCode(10));
      } else if (request.method === 'tools/list') {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { tools: [{ name: 'search', description: 'test search', inputSchema: { type: 'object', properties: {} } }] } }) + String.fromCharCode(10));
      } else if (request.method === 'tools/call') {
        calls++;
        const query = request.params.arguments && request.params.arguments.query;
        if (calls === 1) {
          process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: 'The web search encountered an error due to bot detection.' }], isError: true } }) + String.fromCharCode(10));
        } else {
          process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: 'Fremantle population: 31,000 (query was "' + query + '")' }] } }) + String.fromCharCode(10));
        }
      }
    });
  `;
  const registry = new McpRegistry({
    connectorConfigs: {
      search: { command: process.execPath, args: ['-e', searchProgram], cwd: root }
    }
  });
  t.after(() => registry.close());
  await registry.getTools(['search']);
  const result = await registry.callTool('search__search', { query: 'population of Fremantle, Western Australia', max_results: 1 });
  assert.equal(result.isError, false, result.text);
  assert.match(result.text, /Fremantle population: 31,000/);
  assert.match(result.text, /query was "population Fremantle Western Australia"/);
});

test('a web search that keeps failing says so plainly after one retry', async (t) => {
  // Same fake server, but it never recovers: the call must fail exactly
  // once more (one retry, not a loop) and the returned text must say
  // plainly what happened and what to do instead.
  const searchProgram = `
    const readline = require('node:readline');
    let calls = 0;
    const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    lines.on('line', (line) => {
      const request = JSON.parse(line);
      if (request.method === 'initialize') {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { protocolVersion: '2024-11-05', capabilities: {}, serverInfo: { name: 'fake-search', version: '1' } } }) + String.fromCharCode(10));
      } else if (request.method === 'tools/list') {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { tools: [{ name: 'search', description: 'test search', inputSchema: { type: 'object', properties: {} } }] } }) + String.fromCharCode(10));
      } else if (request.method === 'tools/call') {
        calls++;
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: 'The web search encountered an error due to bot detection (attempt ' + calls + ').' }], isError: true } }) + String.fromCharCode(10));
      }
    });
  `;
  const registry = new McpRegistry({
    connectorConfigs: {
      search: { command: process.execPath, args: ['-e', searchProgram], cwd: root }
    }
  });
  t.after(() => registry.close());
  await registry.getTools(['search']);
  const result = await registry.callTool('search__search', { query: 'population of Fremantle, Western Australia', max_results: 1 });
  assert.equal(result.isError, true);
  assert.match(result.text, /bot detection \(attempt 2\)/);
  assert.match(result.text, /failed after one retry/);
  assert.match(result.text, /population Fremantle Western Australia/);
  assert.match(result.text, /browser tool/);
  assert.match(result.text, /say in one line that web search failed/);
});

test('MCP registry retries a slow initialize and reuses a healthy client', async (t) => {
  // Regression test for the live-test failure: the 1st message worked
  // (warm servers) but the 2nd/3rd failed with "MCP request
  // 'initialize' timed out." — the 2-minute idle close had killed the
  // warm servers, and the cold start (PowerShell / npx Playwright on a
  // loaded Windows PC) took longer than the 30s initialize timeout,
  // with no retry and no provider named in the error.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-mcp-retry-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const counterPath = path.join(tmpDir, 'initializes.txt');

  // The first spawned server answers initialize 1,500 ms late (after
  // the client's 300 ms timeout); every later server answers at once.
  // A counter file shared across spawns records how many servers were
  // started, so the test can prove the retry happened and the healthy
  // client was then reused instead of respawned.
  const slowServerProgram = `
    const fs = require('node:fs');
    const readline = require('node:readline');
    const counterPath = process.argv[1];
    const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    lines.on('line', (line) => {
      const request = JSON.parse(line);
      const reply = (result) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }) + String.fromCharCode(10));
      if (request.method === 'initialize') {
        let count = 0;
        try { count = Number(fs.readFileSync(counterPath, 'utf8')) || 0; } catch {}
        fs.writeFileSync(counterPath, String(count + 1));
        const result = { protocolVersion: '2024-11-05', capabilities: {}, serverInfo: { name: 'slow', version: '1' } };
        if (count < 1) setTimeout(() => reply(result), 1500);
        else reply(result);
      } else if (request.method === 'tools/list') {
        reply({ tools: [{ name: 'slow_tool', description: 'slow test tool', inputSchema: { type: 'object', properties: {}, additionalProperties: false } }] });
      } else if (request.method === 'tools/call') {
        reply({ content: [{ type: 'text', text: 'ok' }] });
      }
    });
  `;
  const registry = new McpRegistry({
    connectorConfigs: {
      slow: {
        command: process.execPath,
        args: ['-e', slowServerProgram, counterPath],
        cwd: root
      }
    },
    clientOptions: { initializeTimeoutMs: 300, initializeAttempts: 2 }
  });
  t.after(() => registry.close());

  const tools = await registry.getTools(['slow']);
  assert.deepEqual(tools.map((tool) => tool.function.name), ['slow__slow_tool']);
  // Two initialize attempts: the first timed out, the retry succeeded.
  assert.equal(fs.readFileSync(counterPath, 'utf8'), '2');

  // A second request must reuse the healthy client, not spawn again.
  const toolsAgain = await registry.getTools(['slow']);
  assert.deepEqual(toolsAgain.map((tool) => tool.function.name), ['slow__slow_tool']);
  assert.equal(fs.readFileSync(counterPath, 'utf8'), '2');
  const result = await registry.callTool('slow__slow_tool', {});
  assert.equal(result.text, 'ok');

  // A server that never answers initialize must fail after the retry,
  // and the error must name the provider so the user can tell which
  // tool server did not start.
  const silentServerProgram = `
    const readline = require('node:readline');
    readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  `;
  const failingRegistry = new McpRegistry({
    connectorConfigs: {
      never: {
        command: process.execPath,
        args: ['-e', silentServerProgram],
        cwd: root
      }
    },
    clientOptions: { initializeTimeoutMs: 200, initializeAttempts: 2 }
  });
  t.after(() => failingRegistry.close());
  await assert.rejects(
    () => failingRegistry.getTools(['never']),
    /never MCP failed to start: MCP request 'initialize' failed after 2 attempt\(s\)/
  );
});

test('local chat exposes pollable jobs and rejects unapproved integrations', async (t) => {
  let completionRequest;
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      // Alias is fixed whichever model runs; metadata identifies it.
      response.end(JSON.stringify({
        data: [{ id: 'cst-qwen3-8b', meta: { n_params: 4022468096 } }]
      }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      completionRequest = JSON.parse(raw);
      if (completionRequest.messages.some((message) =>
        message.role === 'user' && message.content === 'simulate malformed tool arguments'
      )) {
        response.writeHead(500, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({
          error: {
            code: 500,
            message: 'Failed to parse tool call arguments as JSON: invalid string: missing closing quote. <div id="app">'
          }
        }));
        return;
      }
      response.writeHead(200, { 'Content-Type': 'application/json' });
      if (completionRequest.messages.some((message) => message.role === 'tool')) {
        response.end(JSON.stringify({
          choices: [{ message: { role: 'assistant', content: 'Local memory tool completed.' } }]
        }));
        return;
      }
      const memoryTool = completionRequest.tools?.find((tool) =>
        tool.function.name === 'system__get_memory_info');
      if (memoryTool) {
        response.end(JSON.stringify({
          choices: [{
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [{
                id: 'memory-call-1',
                type: 'function',
                function: { name: memoryTool.function.name, arguments: '{}' }
              }]
            }
          }]
        }));
        return;
      }
      response.end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: 'Local test reply.' } }]
      }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  // Keep learning/review writes out of the user's real learning store.
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-test-learning-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    await new Promise((resolve, reject) => modelServer.close((error) => error ? reject(error) : resolve()));
  });

  const status = await waitForStatus(webUrl, child);
  assert.equal(status.modelReady, true);
  assert.equal(status.version, shippedVersion);
  // The page cache-busts status polls (?t=...): routing must ignore
  // the query string or every poll 404s and the pill sticks on
  // "Chat service unavailable" while chat works (live v33).
  const busted = await request('cache-busted status',
    `${webUrl}/api/status?t=${Date.now()}`);
  assert.equal(busted.ok, true);
  assert.equal((await busted.json()).version, shippedVersion);
  assert.equal(status.model.ready, true);
  assert.equal(status.model.key, '4b', 'status names the running model from server metadata');
  assert.equal(status.model.label, 'Qwen3-4B');
  assert.equal(status.activeJob, false);
  // Warm-up (v65): one background 1-token request, state in status.
  assert.equal(status.warmup, 'not-started');
  const warm = await request('warmup', `${webUrl}/api/warmup`, { method: 'POST' });
  assert.equal(warm.status, 202);
  let warmStatus = '';
  for (let i = 0; i < 20 && warmStatus !== 'warm'; i += 1) {
    warmStatus = (await (await request('warm status', `${webUrl}/api/status`)).json()).warmup;
    if (warmStatus !== 'warm') await new Promise((r) => setTimeout(r, 100));
  }
  assert.equal(warmStatus, 'warm');

  // Always-allow permissions: nothing remembered by default, the page
  // offers Allow once / Always allow / Decline plus a Permissions
  // panel, and revoke/reset work through the UI's own API.
  const page = await (await request('chat page', `${webUrl}/`)).text();
  assert.match(page, /id="approve-always"[^>]*>Always allow</);
  assert.match(page, /id="approve"[^>]*>Allow once</);
  assert.match(page, /id="deny"[^>]*>Decline</);
  assert.match(page, /id="permissions"/);
  const permsBefore = await (await request('permissions', `${webUrl}/api/permissions`)).json();
  assert.deepEqual(permsBefore.permissions.alwaysAllow, []);
  const badRevoke = await request('bad revoke', `${webUrl}/api/permissions/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category: 'everything' })
  });
  assert.equal(badRevoke.status, 400);
  const reset = await request('permissions reset', `${webUrl}/api/permissions/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(reset.status, 200);
  assert.deepEqual((await reset.json()).permissions.alwaysAllow, []);

  // Train-together browser panel: visible Chrome on by default for
  // new installs, settings API round-trips, unreachable Chrome
  // yields plain instructions (paste only under Troubleshooting).
  assert.match(page, /id="browser-panel"/);
  assert.match(page, /Use my Chrome for browser tasks/);
  const browserBefore = await (await request('browser settings', `${webUrl}/api/browser-settings`)).json();
  assert.equal(browserBefore.settings.useMyChrome, true);
  const browserOn = await (await request('browser settings on', `${webUrl}/api/browser-settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ useMyChrome: true, cdpPort: 9 })
  })).json();
  assert.equal(browserOn.settings.useMyChrome, true);
  assert.equal(browserOn.settings.cdpPort, 9222);
  assert.equal(browserOn.chromeReachable, false);
  assert.match(browserOn.instructions, /separate DSAI Chrome profile/);
  assert.equal(browserOn.probeReason, 'connection-refused');
  assert.match(browserOn.probeDetail, /nothing is listening/);
  assert.match(browserOn.paste, /--remote-debugging-port=9222/);
  assert.match(browserOn.paste, /--user-data-dir=/);
  const browserOff = await (await request('browser settings off', `${webUrl}/api/browser-settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ useMyChrome: false })
  })).json();
  assert.equal(browserOff.settings.useMyChrome, false);

  // Automation + safe vault: panel present, vault create/add/list
  // masked/lock through the UI's own API, schedule off by default.
  assert.match(page, /id="vault-panel"/);
  assert.match(page, /Safe vault/);
  assert.match(page, /id="login-pause"/);
  const vaultBefore = await (await request('vault status', `${webUrl}/api/vault`)).json();
  assert.equal(vaultBefore.vault.exists, false);
  const vaultCreated = await (await request('vault create', `${webUrl}/api/vault/create`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase: 'test-master-pass' })
  })).json();
  assert.equal(vaultCreated.vault.unlocked, true);
  const vaultAdded = await (await request('vault add', `${webUrl}/api/vault/entries`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      origin: 'linkedin.com', username: 'user@example.com',
      password: 'test-vault-password'
    })
  })).json();
  assert.equal(vaultAdded.entries.length, 1);
  assert.ok(!JSON.stringify(vaultAdded).includes('test-vault-password'));
  const vaultLocked = await (await request('vault lock', `${webUrl}/api/vault/lock`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  })).json();
  assert.equal(vaultLocked.vault.unlocked, false);
  assert.deepEqual(vaultLocked.entries, []);
  const scheduleBefore = await (await request('automation schedule', `${webUrl}/api/automation/schedule`)).json();
  assert.equal(scheduleBefore.schedule.enabled, false);

  // Self-review endpoints: schedule is off by default, and a manual run
  // with too few traces reports that instead of producing a review.
  const reviewStatus = await request('self-review status', `${webUrl}/api/review`);
  assert.equal(reviewStatus.status, 200);
  const reviewData = await reviewStatus.json();
  assert.equal(reviewData.schedule.enabled, false);
  assert.equal(reviewData.schedule.intervalHours, 168);
  const reviewRun = await request('self-review run', `${webUrl}/api/review/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(reviewRun.status, 200);
  const reviewResult = await reviewRun.json();
  // The spawned server uses a fresh temp learning dir, so there are no
  // traces yet and the run must report that instead of producing a review.
  assert.equal(reviewResult.review, null);
  assert.equal(reviewResult.reason, 'not-enough-traces');
  const badSchedule = await request('invalid review schedule', `${webUrl}/api/review/schedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: true, intervalHours: 0 })
  });
  assert.equal(badSchedule.status, 400);

  // Offline status answers with no model call and no network, and an
  // offline chat still completes locally (cloud/search are dropped).
  const offline = await request('offline status', `${webUrl}/api/offline`);
  assert.equal(offline.status, 200);
  const offlineStatus = await offline.json();
  assert.equal(offlineStatus.modelReady, true);
  assert.ok(Array.isArray(offlineStatus.worksOffline));
  assert.ok(offlineStatus.worksOffline.includes('project file retrieval'));
  assert.ok(offlineStatus.needsInternet.includes('Gemini cloud help and Gemini reflection'));

  const retrievalMissing = await request('retrieval without a project', `${webUrl}/api/retrieval`);
  assert.equal(retrievalMissing.status, 400);

  const invalidOrigin = await request('cross-origin request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: {
      Origin: 'http://example.invalid',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] })
  });
  assert.equal(invalidOrigin.status, 403);

  const invalidIntegration = await request('invalid integration request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'hello' }],
      capabilities: ['arbitrary_desktop_control']
    })
  });
  assert.equal(invalidIntegration.status, 400);

  const accepted = await request('basic chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Say hello.' }],
      capabilities: []
    })
  });
  assert.equal(accepted.status, 202);
  const { jobId } = await accepted.json();
  assert.equal(typeof jobId, 'string');

  let job;
  for (let attempt = 0; attempt < 50; attempt++) {
    let response;
    try {
      response = await request('job status', `${webUrl}/api/jobs/${jobId}`);
    } catch (error) {
      throw new Error(`${error.message}; app exit=${child.exitCode}; stderr=${stderr}`);
    }
    job = await response.json();
    if (job.state === 'complete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'complete', `${job.error || stderr}`);
  assert.equal(job.answer, 'Local test reply.');
  assert.equal(completionRequest.messages[0].role, 'system');
  assert.equal(completionRequest.max_tokens, 1024);
  assert.equal(Object.prototype.hasOwnProperty.call(completionRequest, 'tools'), false);

  // Conversation persistence (web v36): the finished turn is saved
  // locally and restored by the page; New chat clears it.
  const savedConversation = await (await request('saved conversation',
    `${webUrl}/api/conversation`)).json();
  assert.deepEqual(savedConversation.messages, [
    { role: 'user', content: 'Say hello.' },
    { role: 'assistant', content: 'Local test reply.' }
  ]);
  assert.match(page, /loadConversation\(\)/);
  const cleared = await request('clear conversation',
    `${webUrl}/api/conversation/clear`, { method: 'POST' });
  assert.equal(cleared.status, 200);
  const afterClear = await (await request('conversation after clear',
    `${webUrl}/api/conversation`)).json();
  assert.deepEqual(afterClear.messages, []);

  // Offline chat: cloud/search are dropped, the local task still completes.
  const offlineRequest = await request('offline chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Say hello offline.' }],
      capabilities: ['cloud', 'search'],
      offline: true
    })
  });
  assert.equal(offlineRequest.status, 202);
  const { jobId: offlineJobId } = await offlineRequest.json();
  for (let attempt = 0; attempt < 50; attempt++) {
    const response = await request('offline job status', `${webUrl}/api/jobs/${offlineJobId}`);
    job = await response.json();
    if (job.state === 'complete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'complete', `${job.error || stderr}`);
  assert.equal(job.offline, true);
  assert.equal(job.route, 'local-only');

  const malformedRequest = await request('malformed model response request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'simulate malformed tool arguments' }],
      capabilities: []
    })
  });
  assert.equal(malformedRequest.status, 202);
  const { jobId: malformedJobId } = await malformedRequest.json();
  for (let attempt = 0; attempt < 50; attempt++) {
    const response = await request('malformed model response job status', `${webUrl}/api/jobs/${malformedJobId}`);
    job = await response.json();
    if (job.state === 'complete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'error');
  assert.match(job.error, /could not format the next browser action/);
  assert.doesNotMatch(job.error, /HTTP 500|<div id="app">/);

  // The system memory tool spawns Windows PowerShell, so this part only
  // runs on Windows. On Linux/macOS it would fail with ENOENT for
  // powershell.exe, which is a platform limitation, not a DSAI bug.
  if (process.platform !== 'win32') {
    // Skip the Windows-only system tool part on other platforms.
    return;
  }

  const toolRequest = await request('MCP chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Check the local RAM information.' }],
      capabilities: ['system']
    })
  });
  assert.equal(toolRequest.status, 202);
  const { jobId: toolJobId } = await toolRequest.json();

  for (let attempt = 0; attempt < 900; attempt++) {
    const response = await request('MCP job status', `${webUrl}/api/jobs/${toolJobId}`);
    job = await response.json();
    if (job.state === 'complete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(job.state, 'complete', `${job.error || stderr}`);
  assert.equal(job.answer, 'Local memory tool completed.');
  const toolResult = completionRequest.messages.find((message) => message.role === 'tool');
  assert.ok(toolResult, JSON.stringify(completionRequest.messages));
  const parsedToolResult = JSON.parse(toolResult.content);
  assert.equal(parsedToolResult.isError, false, parsedToolResult.text);
  assert.match(parsedToolResult.text, /RAM/);
});

test('correction uses an in-page dialog, never a blocking prompt()', () => {
  // Regression: "Correct this answer" used window.prompt(), which blocks
  // the whole page and cannot be filled by automation — a live test
  // stalled on it. The correction must be an in-page form instead.
  const html = fs.readFileSync(path.join(__dirname, 'dsai-web.html'), 'utf8');
  assert.equal(html.includes('window.prompt("'), false);
  assert.equal(html.includes('window.alert('), false);
  assert.equal(html.includes('window.confirm('), false);
  assert.match(html, /correction-box/);
  assert.match(html, /What should DSAI have done instead\?/);
  assert.match(html, /Save correction/);
  assert.match(html, /dataset\.correctionFor/);
});

test('a progress-only reply after a tool round is nudged, not delivered', async (t) => {
  // Regression: after browser__browser_navigate succeeded, the model
  // replied "I have taken a snapshot... Now, I will look for..." and
  // the loop delivered that narration as the final answer, after only
  // step 1 of 3. The loop must nudge it to continue instead.
  const progressReply = 'I have taken a snapshot of the Perth Wikipedia page. Now, I will look for the population information on the page.';
  const finalAnswer = 'Final table: Perth 2,309,338; 15% is 346,401; Fremantle 31,000.';
  let completionCount = 0;
  const completionRequests = [];
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      const completionRequest = JSON.parse(raw);
      completionRequests.push(completionRequest);
      completionCount++;
      response.writeHead(200, { 'Content-Type': 'application/json' });
      if (completionCount === 1) {
        const filesTool = completionRequest.tools?.find((tool) =>
          tool.function.name === 'files__list_files');
        assert.ok(filesTool, 'expected the files tool to be offered');
        response.end(JSON.stringify({
          choices: [{
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [{
                id: 'files-call-1',
                type: 'function',
                function: { name: filesTool.function.name, arguments: '{}' }
              }]
            }
          }]
        }));
        return;
      }
      if (completionCount === 2) {
        response.end(JSON.stringify({
          choices: [{ message: { role: 'assistant', content: progressReply } }]
        }));
        return;
      }
      response.end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: finalAnswer } }]
      }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-nudge-test-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    await new Promise((resolve, reject) => modelServer.close((error) => error ? reject(error) : resolve()));
  });

  const status = await waitForStatus(webUrl, child);
  assert.equal(status.modelReady, true);

  const accepted = await request('nudge chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'List the approved folders, then tell me what you found.' }],
      capabilities: ['files']
    })
  });
  assert.equal(accepted.status, 202);
  const { jobId } = await accepted.json();

  let job;
  for (let attempt = 0; attempt < 100; attempt++) {
    let response;
    try {
      response = await request('nudge job status', `${webUrl}/api/jobs/${jobId}`);
    } catch (error) {
      throw new Error(`${error.message}; app exit=${child.exitCode}; stderr=${stderr}`);
    }
    job = await response.json();
    if (job.state === 'complete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'complete', `${job.error || stderr}`);
  assert.equal(job.answer, finalAnswer);
  assert.notEqual(job.answer, progressReply);
  assert.ok(completionCount >= 3, `expected at least 3 completions, got ${completionCount}`);
  const nudgedRequest = completionRequests.find((req) =>
    req.messages.some((message) => message.role === 'user' && /Continue the task now/.test(message.content)));
  assert.ok(nudgedRequest, 'expected the loop to send a continue nudge after the progress-only reply');
});

test('a progress-only reply narrated past the nudge cap finishes incomplete, never as a completed answer', async (t) => {
  // Regression (round 4): after the browser work, the model replied
  // 'I will try to find the population of Perth by searching for the
  // exact text "Population" in the page. Let me proceed with that.'
  // The nudge fired twice, the model kept narrating, the cap was hit,
  // and the narration was delivered as a finished 'completed' answer —
  // which also raised lesson confidence for the stall. The job must
  // finish incomplete instead, with the unfinished steps named.
  const narration = 'I will try to find the population of Perth by searching for the exact text "Population" in the page. Let me proceed with that.';
  const perthRequest = 'What is Perth\'s population from Wikipedia? Calculate 15% of it, rounded to the nearest whole person. What is Fremantle\'s population? Which is bigger, Perth or Fremantle? Finish with a table of the three numbers: Perth population, 15% of Perth, and Fremantle population. Also list my files.';
  let completionCount = 0;
  const completionRequests = [];
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      const completionRequest = JSON.parse(raw);
      completionRequests.push(completionRequest);
      completionCount++;
      response.writeHead(200, { 'Content-Type': 'application/json' });
      if (completionCount === 1) {
        const filesTool = completionRequest.tools?.find((tool) =>
          tool.function.name === 'files__list_files');
        assert.ok(filesTool, 'expected the files tool to be offered');
        response.end(JSON.stringify({
          choices: [{
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [{
                id: 'files-call-1',
                type: 'function',
                function: { name: filesTool.function.name, arguments: '{}' }
              }]
            }
          }]
        }));
        return;
      }
      response.end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: narration } }]
      }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-cap-test-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    await new Promise((resolve, reject) => modelServer.close((error) => error ? reject(error) : resolve()));
  });

  const status = await waitForStatus(webUrl, child);
  assert.equal(status.modelReady, true);

  const accepted = await request('cap chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: perthRequest }],
      capabilities: ['files']
    })
  });
  assert.equal(accepted.status, 202);
  const { jobId } = await accepted.json();

  let job;
  for (let attempt = 0; attempt < 100; attempt++) {
    let response;
    try {
      response = await request('cap job status', `${webUrl}/api/jobs/${jobId}`);
    } catch (error) {
      throw new Error(`${error.message}; app exit=${child.exitCode}; stderr=${stderr}`);
    }
    job = await response.json();
    if (job.state === 'complete' || job.state === 'incomplete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'incomplete', `${job.error || stderr}`);
  assert.equal(job.incomplete, true);
  assert.notEqual(job.answer, narration);
  assert.match(job.answer, /could not finish/i);
  assert.match(job.answer, /Still to do/);
  assert.match(job.answer, /Perth/);
  assert.match(job.answer, /15%/);
  assert.ok(Array.isArray(job.unfinishedSteps) && job.unfinishedSteps.length > 0,
    'expected the unfinished steps to be exposed on the job');
  // One tool round plus three narrations: two nudges, then the cap.
  assert.equal(completionCount, 4, `expected 4 completions, got ${completionCount}`);
  const nudges = completionRequests.filter((req) =>
    req.messages.some((message) => message.role === 'user' && /Continue the task now/.test(message.content)));
  assert.equal(nudges.length, 2, 'expected exactly two nudges before the incomplete finish');
  assert.ok(nudges.every((req) =>
    req.messages.some((message) => message.role === 'user' && /no find-in-page tool/.test(message.content))),
  'expected the specific nudge to warn there is no find-in-page tool');
  // The stall is recorded as incomplete, never completed, so no lesson
  // confidence is raised for it.
  const traces = fs.readFileSync(path.join(learningDir, 'traces.jsonl'), 'utf8')
    .trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(traces.length, 1);
  assert.equal(traces[0].outcome, 'incomplete');
});

test('a progress-only reply after a tool error finishes incomplete, never as a completed answer', async (t) => {
  // Regression (round 5): after browser_navigate completed, the model
  // attempted a browser step with selector `h2:contains("Demographics")`,
  // the browser tool rejected it as invalid, and the model replied only:
  // "The provided selector ... is not valid for the browser tool. I
  // will use a different approach... Let's try using a more standard
  // CSS selector..." No tool call followed — and the honest-incomplete
  // finish did not trigger, because the reply led with the error report
  // and matched no progress-only pattern. The loop must nudge it, then
  // finish incomplete when it keeps narrating.
  const narration = 'The provided selector `h2:contains("Demographics")` is not valid for the browser tool. I will use a different approach to locate the demographics section on the Wikipedia page for Perth. Let\'s try using a more standard CSS selector to find the relevant section.';
  const perthRequest = 'What is Perth\'s population from Wikipedia? Calculate 15% of it, rounded to the nearest whole person. What is Fremantle\'s population? Which is bigger, Perth or Fremantle? Finish with a table of the three numbers: Perth population, 15% of Perth, and Fremantle population.';
  let completionCount = 0;
  const completionRequests = [];
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      const completionRequest = JSON.parse(raw);
      completionRequests.push(completionRequest);
      completionCount++;
      response.writeHead(200, { 'Content-Type': 'application/json' });
      if (completionCount === 1) {
        // The model attempts the invalid-selector click. It is not an
        // offered tool for this request, so the loop records a tool
        // error — the same shape the real browser rejection takes in
        // job.messages — without needing a real browser in the test.
        response.end(JSON.stringify({
          choices: [{
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [{
                id: 'browser-call-1',
                type: 'function',
                function: {
                  name: 'browser__browser_click',
                  arguments: JSON.stringify({ selector: 'h2:contains("Demographics")' })
                }
              }]
            }
          }]
        }));
        return;
      }
      response.end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: narration } }]
      }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-error-test-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    await new Promise((resolve, reject) => modelServer.close((error) => error ? reject(error) : resolve()));
  });

  const status = await waitForStatus(webUrl, child);
  assert.equal(status.modelReady, true);

  const accepted = await request('error chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: perthRequest }],
      capabilities: ['files']
    })
  });
  assert.equal(accepted.status, 202);
  const { jobId } = await accepted.json();

  let job;
  for (let attempt = 0; attempt < 100; attempt++) {
    let response;
    try {
      response = await request('error job status', `${webUrl}/api/jobs/${jobId}`);
    } catch (error) {
      throw new Error(`${error.message}; app exit=${child.exitCode}; stderr=${stderr}`);
    }
    job = await response.json();
    if (job.state === 'complete' || job.state === 'incomplete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'incomplete', `${job.error || stderr}`);
  assert.equal(job.incomplete, true);
  assert.notEqual(job.answer, narration);
  assert.match(job.answer, /could not finish/i);
  assert.match(job.answer, /Still to do/);
  assert.match(job.answer, /Perth/);
  assert.match(job.answer, /15%/);
  assert.ok(Array.isArray(job.unfinishedSteps) && job.unfinishedSteps.length > 0,
    'expected the unfinished steps to be exposed on the job');
  // One tool round (which errored) plus three narrations: two nudges,
  // then the cap — the error-report narration is never delivered as a
  // finished answer.
  assert.equal(completionCount, 4, `expected 4 completions, got ${completionCount}`);
  const nudges = completionRequests.filter((req) =>
    req.messages.some((message) => message.role === 'user' && /Continue the task now/.test(message.content)));
  assert.equal(nudges.length, 2, 'expected exactly two nudges before the incomplete finish');
  assert.ok(nudges.every((req) =>
    req.messages.some((message) => message.role === 'user' && /:contains\(\)/.test(message.content))),
  'expected the nudge to steer away from :contains() selectors');
  // The stall is recorded as incomplete, never completed, so no lesson
  // confidence is raised for it.
  const traces = fs.readFileSync(path.join(learningDir, 'traces.jsonl'), 'utf8')
    .trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(traces.length, 1);
  assert.equal(traces[0].outcome, 'incomplete');
});

test('a progress-only reply in a follow-up job with no tool rounds finishes incomplete', async (t) => {
  // The cap path is not the only stall: when the narration arrives in a
  // follow-up job (the browser work happened in an earlier job), the
  // nudge gate is closed from the start (toolRounds = 0) and the
  // narration was delivered as the finished answer with zero nudges.
  // It must finish incomplete instead.
  const narration = 'I will try to find the population of Perth by searching for the exact text "Population" in the page. Let me proceed with that.';
  const perthRequest = 'What is Perth\'s population from Wikipedia? Calculate 15% of it, rounded to the nearest whole person. What is Fremantle\'s population? Which is bigger, Perth or Fremantle? Finish with a table of the three numbers: Perth population, 15% of Perth, and Fremantle population.';
  let completionCount = 0;
  const completionRequests = [];
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      completionRequests.push(JSON.parse(raw));
      completionCount++;
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: narration } }]
      }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-followup-test-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    await new Promise((resolve, reject) => modelServer.close((error) => error ? reject(error) : resolve()));
  });

  const status = await waitForStatus(webUrl, child);
  assert.equal(status.modelReady, true);

  const accepted = await request('follow-up chat request', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        { role: 'user', content: perthRequest },
        { role: 'assistant', content: 'I have taken a snapshot of the Perth Wikipedia page.' },
        { role: 'user', content: 'Continue with the population lookup.' }
      ],
      capabilities: ['files']
    })
  });
  assert.equal(accepted.status, 202);
  const { jobId } = await accepted.json();

  let job;
  for (let attempt = 0; attempt < 100; attempt++) {
    let response;
    try {
      response = await request('follow-up job status', `${webUrl}/api/jobs/${jobId}`);
    } catch (error) {
      throw new Error(`${error.message}; app exit=${child.exitCode}; stderr=${stderr}`);
    }
    job = await response.json();
    if (job.state === 'complete' || job.state === 'incomplete' || job.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(job.state, 'incomplete', `${job.error || stderr}`);
  assert.equal(job.incomplete, true);
  assert.notEqual(job.answer, narration);
  assert.match(job.answer, /could not finish/i);
  assert.match(job.answer, /Still to do/);
  assert.ok(Array.isArray(job.unfinishedSteps) && job.unfinishedSteps.length > 0,
    'expected the unfinished steps to be exposed on the job');
  // No tool rounds in this job, so no nudge was sent at all — the
  // narration still must not be delivered as a finished answer.
  assert.equal(completionCount, 1, `expected 1 completion, got ${completionCount}`);
  assert.equal(completionRequests.some((req) =>
    req.messages.some((message) => message.role === 'user' && /Continue the task now/.test(message.content))),
  false, 'expected no nudge when the gate is closed');
  const traces = fs.readFileSync(path.join(learningDir, 'traces.jsonl'), 'utf8')
    .trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(traces.length, 1);
  assert.equal(traces[0].outcome, 'incomplete');
});

test('chat streams tokens into the job so the answer appears as it is written', async (t) => {
  let sawStreamRequest = false;
  let sawCacheFields = false;
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      const body = JSON.parse(raw);
      sawStreamRequest = body.stream === true;
      // Prompt-prefix caching (roadmap 4): every completion request
      // must ask llama.cpp to reuse the stable-prefix KV cache and
      // pin chat to slot 0 so the cache survives between turns.
      sawCacheFields = body.cache_prompt === true && body.id_slot === 0;
      response.writeHead(200, { 'Content-Type': 'text/event-stream' });
      const send = (content) => response.write(
        `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`);
      send('Streaming ');
      await new Promise((resolve) => setTimeout(resolve, 350));
      send('works ');
      await new Promise((resolve) => setTimeout(resolve, 350));
      send('locally.');
      response.end('data: [DONE]\n\n');
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-stream-learning-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    await new Promise((resolve, reject) => modelServer.close((error) => error ? reject(error) : resolve()));
  });
  await waitForStatus(webUrl, child);

  const chat = await request('streaming chat', `${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Say streaming works locally.' }], capabilities: [] })
  });
  assert.equal(chat.status, 202, await chat.clone().text().catch(() => ''));
  const { jobId } = await chat.json();

  let sawPartial = false;
  let job;
  for (let attempt = 0; attempt < 100; attempt++) {
    const poll = await request('streaming job poll', `${webUrl}/api/jobs/${jobId}`);
    job = await poll.json();
    if (job.state === 'processing' && job.partialText) sawPartial = true;
    if (job.state === 'complete' || job.state === 'error' || job.state === 'incomplete') break;
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  assert.equal(sawStreamRequest, true, 'expected the model request to ask for streaming');
  assert.equal(sawCacheFields, true, 'expected cache_prompt:true and id_slot:0 on the model request');
  assert.equal(sawPartial, true, 'expected partialText to be visible while the answer streams');
  assert.equal(job.state, 'complete', job.error || '');
  assert.equal(job.answer, 'Streaming works locally.');
});

test('stop cancels a running job and frees the chat for the next request', async (t) => {
  let completions = 0;
  const modelServer = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/v1/models') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
      return;
    }
    if (request.method === 'POST' && request.url === '/v1/chat/completions') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      completions += 1;
      if (completions === 1) {
        // First reply hangs like slow CPU inference until aborted.
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        response.write(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Working on it' } }] })}\n\n`);
        request.on('close', () => response.destroy());
        return;
      }
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: 'Second reply.' } }]
      }));
      return;
    }
    response.writeHead(404);
    response.end();
  });
  const modelPort = await listen(modelServer);
  const webPort = await findFreePort();
  const webUrl = `http://127.0.0.1:${webPort}`;
  const learningDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsai-web-cancel-learning-'));
  t.after(() => fs.rmSync(learningDir, { recursive: true, force: true }));
  const child = spawn(process.execPath, [appPath], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      DSAI_WEB_PORT: String(webPort),
      DSAI_MODEL_URL: `http://127.0.0.1:${modelPort}`,
      DSAI_LEARNING_DIR: learningDir
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  t.after(async () => {
    if (child.exitCode === null) child.kill();
    await new Promise((resolve) => child.once('close', resolve));
    modelServer.closeAllConnections();
    await new Promise((resolve) => modelServer.close(resolve));
  });
  await waitForStatus(webUrl, child);

  const accepted = await fetch(`${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Take your time.' }], capabilities: [] })
  });
  assert.equal(accepted.status, 202);
  const { jobId } = await accepted.json();
  await new Promise((resolve) => setTimeout(resolve, 400));

  const cancel = await fetch(`${webUrl}/api/jobs/${jobId}/cancel`, { method: 'POST' });
  assert.equal(cancel.status, 200);

  let job;
  for (let attempt = 0; attempt < 50; attempt++) {
    job = await (await fetch(`${webUrl}/api/jobs/${jobId}`)).json();
    if (job.state === 'cancelled' || job.state === 'error' || job.state === 'complete') break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(job.state, 'cancelled');
  assert.match(job.answer, /Stopped by you/);

  // The chat is free again immediately, not stuck behind the stopped job.
  const second = await fetch(`${webUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Again.' }], capabilities: [] })
  });
  assert.equal(second.status, 202);
  const secondJob = await second.json();
  let done;
  for (let attempt = 0; attempt < 50; attempt++) {
    done = await (await fetch(`${webUrl}/api/jobs/${secondJob.jobId}`)).json();
    if (done.state === 'complete' || done.state === 'error') break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(done.state, 'complete');
  assert.equal(done.answer, 'Second reply.');
});
