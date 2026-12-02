'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {
  loadAllowedRoots,
  resolveApprovedPath
} = require('./filesystem-mcp');

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_TEXT_CHARS = 30000;
const MAX_CELLS = 1000;
const MAX_CELL_CHARS = 5000;
const WORD_EXTENSION = '.docx';
const EXCEL_EXTENSION = '.xlsx';
const workerPath = path.join(__dirname, 'office-worker.ps1');
const powershell = path.join(
  process.env.SystemRoot || 'C:\\Windows',
  'System32',
  'WindowsPowerShell',
  'v1.0',
  'powershell.exe'
);

const TOOLS = [
  {
    name: 'read_word_document',
    description: 'Read text from a Word .docx file inside an approved sync folder.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to an approved .docx document.' },
        maxChars: { type: 'integer', minimum: 1, maximum: MAX_TEXT_CHARS }
      },
      required: ['path'],
      additionalProperties: false
    }
  },
  {
    name: 'create_word_document',
    description: 'Create a new Word .docx document inside an approved sync folder.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path for a new .docx document.' },
        text: { type: 'string', description: 'Document text, up to 30,000 characters.' }
      },
      required: ['path', 'text'],
      additionalProperties: false
    }
  },
  {
    name: 'replace_word_document_text',
    description: 'Replace all plain text in an existing Word .docx document; a timestamped backup is made first.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to an approved .docx document.' },
        text: { type: 'string', description: 'Complete replacement document text, up to 30,000 characters.' }
      },
      required: ['path', 'text'],
      additionalProperties: false
    }
  },
  {
    name: 'read_excel_workbook',
    description: 'Read displayed cell values from an .xlsx workbook inside an approved sync folder, capped to 100 rows and 20 columns.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to an approved .xlsx workbook.' },
        sheetName: { type: 'string', description: 'Worksheet name; defaults to the first worksheet.' },
        maxRows: { type: 'integer', minimum: 1, maximum: 100 },
        maxColumns: { type: 'integer', minimum: 1, maximum: 20 }
      },
      required: ['path'],
      additionalProperties: false
    }
  },
  {
    name: 'create_excel_workbook',
    description: 'Create a new .xlsx workbook with a bounded 2D array of cell values inside an approved sync folder.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path for a new .xlsx workbook.' },
        sheetName: { type: 'string', description: 'Worksheet name; defaults to DSAI.' },
        data: {
          type: 'array',
          description: 'Rows of strings, numbers, booleans, or null cells; up to 1,000 cells.',
          items: {
            type: 'array',
            items: {
              anyOf: [
                { type: 'string' },
                { type: 'number' },
                { type: 'boolean' },
                { type: 'null' }
              ]
            }
          }
        }
      },
      required: ['path', 'data'],
      additionalProperties: false
    }
  },
  {
    name: 'edit_excel_workbook',
    description: 'Write a bounded 2D array of cell values to an existing .xlsx workbook; a timestamped backup is made first.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to an approved .xlsx workbook.' },
        sheetName: { type: 'string', description: 'Worksheet name; defaults to the first worksheet.' },
        startCell: { type: 'string', description: 'Top-left cell address, for example B2.' },
        data: {
          type: 'array',
          description: 'Rows of strings, numbers, booleans, or null cells; up to 1,000 cells.',
          items: {
            type: 'array',
            items: {
              anyOf: [
                { type: 'string' },
                { type: 'number' },
                { type: 'boolean' },
                { type: 'null' }
              ]
            }
          }
        }
      },
      required: ['path', 'data'],
      additionalProperties: false
    }
  }
];

function makeBackup(filePath) {
  const extension = path.extname(filePath);
  const basename = path.basename(filePath, extension);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let backupPath = path.join(path.dirname(filePath), `${basename}.dsai-backup-${stamp}${extension}`);
  let suffix = 1;
  while (fs.existsSync(backupPath)) {
    backupPath = path.join(path.dirname(filePath), `${basename}.dsai-backup-${stamp}-${suffix}${extension}`);
    suffix++;
  }
  fs.copyFileSync(filePath, backupPath, fs.constants.COPYFILE_EXCL);
  return backupPath;
}

function normalizeText(text) {
  if (typeof text !== 'string' || text.length > MAX_TEXT_CHARS) {
    throw new Error(`text must be a string no longer than ${MAX_TEXT_CHARS} characters.`);
  }
  return text;
}

function normalizeSheetName(sheetName, fallback) {
  const name = sheetName === undefined ? fallback : sheetName;
  if (typeof name !== 'string' || !name.trim() || name.length > 31 ||
      /[\\/*?:[\]]/.test(name)) {
    throw new Error('sheetName must be 1-31 characters and cannot contain \\ / * ? : [ or ].');
  }
  return name;
}

function normalizeData(data) {
  if (!Array.isArray(data) || !data.length) {
    throw new Error('data must contain at least one row.');
  }
  const rows = [];
  let cellCount = 0;
  for (const row of data) {
    if (!Array.isArray(row) || !row.length) throw new Error('Each data row must contain at least one cell.');
    const normalized = row.map((value) => {
      cellCount++;
      if (cellCount > MAX_CELLS) throw new Error(`data cannot exceed ${MAX_CELLS} cells.`);
      if (value === null || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) {
        return value;
      }
      if (typeof value !== 'string' || value.length > MAX_CELL_CHARS) {
        throw new Error(`Cell values must be strings up to ${MAX_CELL_CHARS} characters, finite numbers, booleans, or null.`);
      }
      if (/^[=+\-@]/.test(value)) {
        throw new Error('Formula-like cell text is not accepted; provide a literal value instead.');
      }
      return value;
    });
    rows.push(normalized);
  }
  if (rows.length > 100 || Math.max(...rows.map((row) => row.length)) > 20) {
    throw new Error('Excel changes are limited to 100 rows and 20 columns per call.');
  }
  return rows;
}

function validateCellAddress(value) {
  if (value === undefined) return 'A1';
  if (typeof value !== 'string' || !/^[A-Za-z]{1,3}[1-9]\d{0,6}$/.test(value)) {
    throw new Error('startCell must be a valid Excel cell address such as B2.');
  }
  const match = /^([A-Za-z]+)(\d+)$/.exec(value);
  let column = 0;
  for (const char of match[1].toUpperCase()) column = column * 26 + char.charCodeAt(0) - 64;
  const row = Number(match[2]);
  if (column > 16384 || row > 1048576) throw new Error('startCell is outside the Excel worksheet bounds.');
  return `${match[1].toUpperCase()}${row}`;
}

function validateDataRange(startCell, data) {
  const match = /^([A-Z]+)(\d+)$/.exec(startCell);
  let startColumn = 0;
  for (const char of match[1]) startColumn = startColumn * 26 + char.charCodeAt(0) - 64;
  const startRow = Number(match[2]);
  const maxColumns = Math.max(...data.map((row) => row.length));
  if (startRow + data.length - 1 > 1048576 ||
      startColumn + maxColumns - 1 > 16384) {
    throw new Error('The data range extends beyond the Excel worksheet bounds.');
  }
}

function createOfficeService({
  roots = loadAllowedRoots(),
  runWorker = (payload) => {
    const result = spawnSync(powershell, [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
      '-File', workerPath
    ], {
      input: JSON.stringify(payload),
      encoding: 'utf8',
      windowsHide: true,
      timeout: 90000,
      maxBuffer: 1024 * 1024
    });
    if (result.error) throw new Error(`Office automation failed: ${result.error.message}`);
    if (result.status !== 0) {
      const details = (result.stderr || result.stdout || '').trim().slice(0, 1000);
      throw new Error(`Office automation exited with code ${result.status}${details ? `: ${details}` : '.'}`);
    }
    let response;
    try {
      response = JSON.parse(result.stdout.trim());
    } catch {
      throw new Error('Office automation returned an invalid response.');
    }
    if (!response || response.ok !== true) {
      throw new Error(response?.error || 'Office automation failed without an error message.');
    }
    return response.value;
  }
} = {}) {
  function resolveOfficeFile(filePath, operation, extension) {
    const mustExist = operation === 'read' || operation === 'edit';
    const resolved = resolveApprovedPath(filePath, roots, { mustExist });
    if (path.extname(resolved.target).toLowerCase() !== extension) {
      throw new Error(`This Office tool supports ${extension} files only.`);
    }
    if (!mustExist && resolved.exists) throw new Error('A file already exists at that path.');
    if (resolved.exists && fs.statSync(resolved.target).size > MAX_FILE_BYTES) {
      throw new Error(`Office files are limited to ${MAX_FILE_BYTES} bytes.`);
    }
    if (!resolved.exists && fs.existsSync(resolved.target)) {
      throw new Error('A file already exists at that path.');
    }
    return resolved;
  }

  function callTool(name, args) {
    if (!args || typeof args !== 'object' || Array.isArray(args)) {
      throw new Error('Tool arguments must be a JSON object.');
    }
    let payload;
    let backup;

    switch (name) {
      case 'read_word_document': {
        const { target } = resolveOfficeFile(args.path, 'read', WORD_EXTENSION);
        const maxChars = args.maxChars === undefined ? MAX_TEXT_CHARS : args.maxChars;
        if (!Number.isInteger(maxChars) || maxChars < 1 || maxChars > MAX_TEXT_CHARS) {
          throw new Error(`maxChars must be an integer from 1 to ${MAX_TEXT_CHARS}.`);
        }
        payload = { action: name, path: target, maxChars };
        break;
      }
      case 'create_word_document':
      case 'replace_word_document_text': {
        const operation = name === 'create_word_document' ? 'create' : 'edit';
        const { target } = resolveOfficeFile(args.path, operation, WORD_EXTENSION);
        const text = normalizeText(args.text);
        if (operation === 'edit') backup = makeBackup(target);
        payload = { action: name, path: target, text };
        break;
      }
      case 'read_excel_workbook': {
        const { target } = resolveOfficeFile(args.path, 'read', EXCEL_EXTENSION);
        const maxRows = args.maxRows === undefined ? 50 : args.maxRows;
        const maxColumns = args.maxColumns === undefined ? 10 : args.maxColumns;
        if (!Number.isInteger(maxRows) || maxRows < 1 || maxRows > 100 ||
            !Number.isInteger(maxColumns) || maxColumns < 1 || maxColumns > 20) {
          throw new Error('maxRows must be 1-100 and maxColumns must be 1-20.');
        }
        payload = {
          action: name,
          path: target,
          sheetName: args.sheetName === undefined ? null : normalizeSheetName(args.sheetName, null),
          maxRows,
          maxColumns
        };
        break;
      }
      case 'create_excel_workbook':
      case 'edit_excel_workbook': {
        const operation = name === 'create_excel_workbook' ? 'create' : 'edit';
        const { target } = resolveOfficeFile(args.path, operation, EXCEL_EXTENSION);
        const data = normalizeData(args.data);
        const sheetName = normalizeSheetName(args.sheetName, operation === 'create' ? 'DSAI' : null);
        const startCell = name === 'edit_excel_workbook' ? validateCellAddress(args.startCell) : 'A1';
        validateDataRange(startCell, data);
        if (operation === 'edit') backup = makeBackup(target);
        payload = { action: name, path: target, sheetName, startCell, data };
        break;
      }
      default:
        throw new Error('Unknown Office tool.');
    }

    const result = runWorker(payload);
    if (backup) result.backup = backup;
    return JSON.stringify(result);
  }

  return { callTool };
}

function sendMessage(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function startServer(service) {
  const readline = require('node:readline');
  const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  lines.on('line', (line) => {
    let request;
    try {
      request = JSON.parse(line);
    } catch {
      sendMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON-RPC message.' } });
      return;
    }
    if (!request || request.jsonrpc !== '2.0' || typeof request.method !== 'string') return;
    if (request.method === 'notifications/initialized') return;
    if (request.method === 'initialize') {
      sendMessage({
        jsonrpc: '2.0',
        id: request.id,
        result: {
          protocolVersion: request.params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'dsai-approved-office', version: '1.0.0' }
        }
      });
    } else if (request.method === 'ping') {
      if (Object.prototype.hasOwnProperty.call(request, 'id')) {
        sendMessage({ jsonrpc: '2.0', id: request.id, result: {} });
      }
    } else if (Object.prototype.hasOwnProperty.call(request, 'id') && request.method === 'tools/list') {
      sendMessage({ jsonrpc: '2.0', id: request.id, result: { tools: TOOLS } });
    } else if (Object.prototype.hasOwnProperty.call(request, 'id') && request.method === 'tools/call') {
      let result;
      try {
        result = { content: [{ type: 'text', text: service.callTool(request.params?.name, request.params?.arguments) }], isError: false };
      } catch (error) {
        result = { content: [{ type: 'text', text: error.message }], isError: true };
      }
      sendMessage({ jsonrpc: '2.0', id: request.id, result });
    } else if (Object.prototype.hasOwnProperty.call(request, 'id')) {
      sendMessage({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Method not found.' } });
    }
  });
}

if (require.main === module) {
  startServer(createOfficeService());
}

module.exports = {
  createOfficeService,
  normalizeData,
  normalizeSheetName,
  validateCellAddress,
  validateDataRange
};
