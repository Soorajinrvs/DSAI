"use strict";

const { spawn } = require("node:child_process");
const readline = require("node:readline");

const TOOL_DESCRIPTIONS = Object.freeze({
  browser_click: "Click an element identified from the page snapshot.",
  browser_close: "Close the browser and its tabs.",
  browser_fill_form: "Fill multiple page form fields.",
  browser_navigate: "Open a URL in Chrome.",
  browser_press_key: "Press a keyboard key on the page.",
  browser_snapshot: "Read the current page accessibility snapshot.",
  browser_take_screenshot: "Take a screenshot of the current page.",
  browser_tabs: "List, open, close, or select browser tabs.",
  browser_type: "Type text into an editable page element.",
  browser_wait_for: "Wait for page text to appear or disappear."
});
const ALLOWED_TOOLS = new Set(Object.keys(TOOL_DESCRIPTIONS));

function rpcIdKey(id) {
  if (typeof id !== "string" && typeof id !== "number") {
    return null;
  }
  return `${typeof id}:${id}`;
}

function trackToolsListRequest(message, pendingIds) {
  if (
    !message ||
    typeof message !== "object" ||
    message.method !== "tools/list" ||
    !Object.prototype.hasOwnProperty.call(message, "id")
  ) {
    return false;
  }

  const key = rpcIdKey(message.id);
  if (key === null) {
    return false;
  }

  pendingIds.add(key);
  return true;
}

function parseJsonLine(line) {
  let message;
  try {
    message = JSON.parse(line);
  } catch (error) {
    return { message: null, error };
  }

  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0") {
    return { message: null, error: new Error("Expected a JSON-RPC 2.0 object.") };
  }

  return { message, error: null };
}

function filterToolsListResponse(message, pendingIds) {
  if (!message || typeof message !== "object" || !Object.prototype.hasOwnProperty.call(message, "id")) {
    return { message, matchedRequest: false, upstreamCount: null, advertisedCount: null };
  }

  const key = rpcIdKey(message.id);
  if (key === null || !pendingIds.delete(key)) {
    return { message, matchedRequest: false, upstreamCount: null, advertisedCount: null };
  }

  const tools = message.result && message.result.tools;
  if (!Array.isArray(tools)) {
    return { message, matchedRequest: true, upstreamCount: null, advertisedCount: null };
  }

  const visibleTools = tools
    .filter((tool) => tool && typeof tool.name === "string" && ALLOWED_TOOLS.has(tool.name))
    .map((tool) => ({
      ...tool,
      description: TOOL_DESCRIPTIONS[tool.name]
    }));

  return {
    message: {
      ...message,
      result: {
        ...message.result,
        tools: visibleTools
      }
    },
    matchedRequest: true,
    upstreamCount: tools.length,
    advertisedCount: visibleTools.length
  };
}

// "Train together" mode: when DSAI_BROWSER_CDP_ENDPOINT is set (only
// ever by the web server, only when the user toggled "Use my Chrome"
// on and the probe succeeded), attach to the user's real Chrome over
// CDP instead of launching a separate automation browser. Localhost
// endpoints only — anything else is ignored.
function buildPlaywrightCommand(env = process.env) {
  const endpoint = String(env.DSAI_BROWSER_CDP_ENDPOINT || "");
  if (/^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/.test(endpoint)) {
    return `npx.cmd -y @playwright/mcp@latest --cdp-endpoint ${endpoint}`;
  }
  return "npx.cmd -y @playwright/mcp@latest --browser chrome";
}

function startProxy() {
  const pendingToolLists = new Set();
  let protocolFailed = false;
  const child = spawn(
    process.env.ComSpec || "cmd.exe",
    ["/d", "/s", "/c", buildPlaywrightCommand()],
    { stdio: ["pipe", "pipe", "inherit"], windowsHide: true }
  );
  const clientInput = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const upstreamOutput = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });

  clientInput.on("line", (line) => {
    if (!line) {
      return;
    }

    try {
      trackToolsListRequest(JSON.parse(line), pendingToolLists);
    } catch (error) {
      process.stderr.write(`Could not inspect MCP request: ${error.message}\n`);
    }
    child.stdin.write(`${line}\n`);
  });
  clientInput.on("close", () => child.stdin.end());

  upstreamOutput.on("line", (line) => {
    if (!line || protocolFailed) {
      return;
    }

    const parsed = parseJsonLine(line);
    if (parsed.error) {
      protocolFailed = true;
      process.stderr.write(`Playwright MCP returned invalid JSON-RPC output: ${parsed.error.message}\n`);
      process.stdout.write(`${JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Playwright MCP returned invalid JSON-RPC output." }
      })}\n`);
      process.exitCode = 1;
      child.kill();
      clientInput.close();
      process.stdin.destroy();
      return;
    }

    const response = parsed.message;
    const filtered = filterToolsListResponse(response, pendingToolLists);
    if (filtered.matchedRequest) {
      if (filtered.upstreamCount === null && !response.error) {
        process.stderr.write("Playwright MCP tools/list response did not contain a tools array.\n");
      } else if (filtered.upstreamCount !== null) {
        process.stderr.write(
          `Playwright MCP tools filtered: ${filtered.upstreamCount} -> ${filtered.advertisedCount}.\n`
        );
      }
    }
    process.stdout.write(`${JSON.stringify(filtered.message)}\n`);
  });

  child.stdin.on("error", (error) => {
    process.stderr.write(`Could not forward MCP request to Playwright: ${error.message}\n`);
  });
  child.on("error", (error) => {
    process.stderr.write(`Could not start Playwright MCP: ${error.message}\n`);
    process.exitCode = 1;
  });
  child.on("close", (code, signal) => {
    if (signal) {
      process.stderr.write(`Playwright MCP exited after signal ${signal}.\n`);
    } else if (code !== 0) {
      process.stderr.write(`Playwright MCP exited with code ${code}.\n`);
    }
    process.exitCode = code === null ? 1 : code;
    clientInput.close();
    process.stdin.destroy();
  });

  process.once("SIGINT", () => child.kill("SIGINT"));
  process.once("SIGTERM", () => child.kill("SIGTERM"));
}

if (require.main === module) {
  startProxy();
}

module.exports = { filterToolsListResponse, parseJsonLine, trackToolsListRequest, buildPlaywrightCommand, ALLOWED_TOOLS };
