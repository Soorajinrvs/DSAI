"use strict";

const assert = require("node:assert/strict");
const { filterToolsListResponse, parseJsonLine, trackToolsListRequest } = require("../tools/playwright-mcp-filter");

const validLine = parseJsonLine('{"jsonrpc":"2.0","id":9,"result":{}}');
assert.equal(validLine.error, null);
assert.deepEqual(validLine.message, { jsonrpc: "2.0", id: 9, result: {} });

const invalidLine = parseJsonLine("{invalid");
assert.equal(invalidLine.message, null);
assert.match(invalidLine.error.message, /JSON/i);
const invalidMessage = parseJsonLine('{"jsonrpc":"1.0","id":9}');
assert.equal(invalidMessage.message, null);
assert.match(invalidMessage.error.message, /JSON-RPC 2.0/);

const pending = new Set();
assert.equal(trackToolsListRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" }, pending), true);
assert.equal(trackToolsListRequest({ jsonrpc: "2.0", method: "notifications/initialized" }, pending), false);

const original = {
  jsonrpc: "2.0",
  id: 1,
  result: {
    nextCursor: "next",
    tools: [
      { name: "browser_navigate", description: "Long upstream description.", inputSchema: { type: "object" } },
      { name: "browser_snapshot", description: "Long snapshot description.", inputSchema: { type: "object" } },
      { name: "browser_run_code_unsafe", description: "Unsafe.", inputSchema: { type: "object" } },
      { name: "page_registered_tool", description: "Dynamic.", inputSchema: { type: "object" } }
    ]
  }
};
const result = filterToolsListResponse(original, pending);

assert.equal(result.matchedRequest, true);
assert.equal(result.upstreamCount, 4);
assert.equal(result.advertisedCount, 2);
assert.deepEqual(result.message.result.tools.map((tool) => tool.name), ["browser_navigate", "browser_snapshot"]);
assert.equal(result.message.result.tools[0].description, "Open a URL in Chrome.");
assert.deepEqual(result.message.result.tools[0].inputSchema, { type: "object" });
assert.equal(result.message.result.nextCursor, "next");
assert.equal(original.result.tools.length, 4);

const untrackedResponse = { jsonrpc: "2.0", id: 2, result: { tools: original.result.tools } };
assert.strictEqual(filterToolsListResponse(untrackedResponse, pending).message, untrackedResponse);

assert.equal(trackToolsListRequest({ jsonrpc: "2.0", id: "error", method: "tools/list" }, pending), true);
const errorResponse = { jsonrpc: "2.0", id: "error", error: { code: -1, message: "Unavailable" } };
assert.strictEqual(filterToolsListResponse(errorResponse, pending).message, errorResponse);
assert.equal(pending.size, 0);

console.log("Playwright MCP tool filtering checks passed.");
