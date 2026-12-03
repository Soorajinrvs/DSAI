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
      response.end(JSON.stringify({ data: [{ id: 'cst-qwen3-8b' }] }));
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
  assert.equal(status.version, 16);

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
