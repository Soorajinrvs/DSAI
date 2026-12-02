'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readline = require('node:readline');

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_WRITE_CHARS = 500000;
const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.markdown', '.csv', '.json', '.yaml', '.yml', '.xml',
  '.html', '.htm', '.css', '.js', '.ts', '.jsx', '.tsx', '.py', '.ps1',
  '.log', '.rtf', '.ini', '.toml', '.sql'
]);
const BLOCKED_EXTENSIONS = new Set(['.pem', '.key', '.pfx', '.p12', '.kdbx', '.vault']);
const PROTECTED_DIRECTORIES = new Set(['.ssh', '.aws', '.azure', '.gnupg']);
const TOOLS = [
  {
    name: 'list_files',
    description: 'List files in one approved sync folder (not recursive). With no path, list the approved folder roots.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to a directory inside an approved folder. Omit to list approved roots.' },
        maxItems: { type: 'integer', minimum: 1, maximum: 200, description: 'Maximum direct children to return; defaults to 100.' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'read_text_file',
    description: 'Read a bounded UTF-8 text file inside an approved sync folder. Credential, secret, and binary files are blocked.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to a supported text file inside an approved folder.' },
        maxChars: { type: 'integer', minimum: 1, maximum: 30000, description: 'Maximum characters to return; defaults to 12000.' }
      },
      required: ['path'],
      additionalProperties: false
    }
  },
  {
    name: 'create_text_file',
    description: 'Create a new UTF-8 text document inside an approved sync folder. Fails if the target already exists.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to a new supported text file inside an approved folder.' },
        content: { type: 'string', description: 'Text to write to the new file.' }
      },
      required: ['path', 'content'],
      additionalProperties: false
    }
  },
  {
    name: 'edit_text_file',
    description: 'Replace the content of a UTF-8 text file inside an approved sync folder. Creates a timestamped backup before writing.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path to an existing supported text file inside an approved folder.' },
        content: { type: 'string', description: 'Complete replacement text for the file.' }
      },
      required: ['path', 'content'],
      additionalProperties: false
    }
  }
];

function isWithin(root, target) {
  const relative = path.relative(root, target);
  return relative === '' ||
    (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

function isProtectedFile(filePath) {
  const base = path.basename(filePath).toLowerCase();
  const extension = path.extname(base);
  if (BLOCKED_EXTENSIONS.has(extension) || base === '.env' || base.startsWith('.env.')) return true;
  if (filePath.split(/[\\/]/).some((part) => PROTECTED_DIRECTORIES.has(part.toLowerCase()))) return true;
  if (base === '.netrc' || base === '_netrc' || base === '.npmrc' || base === '.pypirc' ||
      /^id_(rsa|dsa|ecdsa|ed25519)(?:\.|$)/i.test(base)) return true;
  return /(^|[._-])(secret|credential|password|token)([._-]|$)/i.test(base);
}

function loadAllowedRoots(configPath = path.join(
  process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
  'DSAI',
  'allowed-folders.json'
)) {
  if (!fs.existsSync(configPath)) return [];
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!config || !Array.isArray(config.allowedRoots)) {
    throw new Error('File-access configuration must contain an allowedRoots array.');
  }

  const roots = [];
  for (const root of config.allowedRoots) {
    if (typeof root !== 'string' || !path.isAbsolute(root)) {
      throw new Error('Every approved file root must be an absolute path.');
    }
    const resolved = fs.realpathSync(root);
    if (!fs.statSync(resolved).isDirectory()) {
      throw new Error(`An approved file root is not a directory: ${root}`);
    }
    if (!roots.includes(resolved)) roots.push(resolved);
  }
  return roots;
}

function resolveApprovedPath(requestedPath, roots, { mustExist, expectedType = 'file' }) {
  if (typeof requestedPath !== 'string' || !path.isAbsolute(requestedPath)) {
    throw new Error('Provide an absolute path inside an approved sync folder.');
  }

  const target = path.resolve(requestedPath);
  const approvedRoot = roots.find((root) => isWithin(root, target));
  if (!approvedRoot) throw new Error('That path is outside the approved sync folders.');
  if (isProtectedFile(target)) throw new Error('Credential and secret files are not accessible.');

  if (fs.existsSync(target)) {
    const resolvedTarget = fs.realpathSync(target);
    if (!isWithin(approvedRoot, resolvedTarget)) {
      throw new Error('The path resolves outside the approved sync folders.');
    }
    if (mustExist) {
      const stats = fs.statSync(resolvedTarget);
      if (expectedType === 'directory' && !stats.isDirectory()) {
        throw new Error('The requested path is not a directory.');
      }
      if (expectedType === 'file' && !stats.isFile()) {
        throw new Error('The requested path is not a regular file.');
      }
    }
    return { target: resolvedTarget, root: approvedRoot, exists: true };
  }

  if (mustExist) throw new Error('The requested path does not exist.');
  const parent = path.dirname(target);
  if (!fs.existsSync(parent)) throw new Error('The parent directory does not exist.');
  const resolvedParent = fs.realpathSync(parent);
  if (!isWithin(approvedRoot, resolvedParent)) {
    throw new Error('The parent directory resolves outside the approved sync folders.');
  }
  return { target, root: approvedRoot, exists: false };
}

function assertTextFile(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  if (!TEXT_EXTENSIONS.has(extension)) {
    throw new Error(`Unsupported file type '${extension || '(no extension)'}'. This tool supports text files only; use a format-specific Office/PDF connector for binary documents.`);
  }
}

function readUtf8(filePath, maxChars) {
  assertTextFile(filePath);
  const stats = fs.statSync(filePath);
  if (stats.size > MAX_FILE_BYTES) {
    throw new Error(`File exceeds the ${MAX_FILE_BYTES}-byte read limit.`);
  }
  const buffer = fs.readFileSync(filePath);
  if (buffer.includes(0)) throw new Error('Binary files cannot be read with the text-file tool.');
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    throw new Error('File is not valid UTF-8 text.');
  }
  return { text: text.slice(0, maxChars), truncated: text.length > maxChars };
}

function makeBackup(filePath) {
  const directory = path.dirname(filePath);
  const extension = path.extname(filePath);
  const basename = path.basename(filePath, extension);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let backupPath = path.join(directory, `${basename}.dsai-backup-${stamp}${extension}`);
  let suffix = 1;
  while (fs.existsSync(backupPath)) {
    backupPath = path.join(directory, `${basename}.dsai-backup-${stamp}-${suffix}${extension}`);
    suffix++;
  }
  fs.copyFileSync(filePath, backupPath, fs.constants.COPYFILE_EXCL);
  return backupPath;
}

function createFileService(roots) {
  if (!Array.isArray(roots)) throw new Error('Approved folder roots are invalid.');

  function callTool(name, args) {
    if (!args || typeof args !== 'object' || Array.isArray(args)) {
      throw new Error('Tool arguments must be a JSON object.');
    }

    if (name === 'list_files') {
      if (args.path === undefined) return JSON.stringify(roots);
      const { target } = resolveApprovedPath(args.path, roots, {
        mustExist: true,
        expectedType: 'directory'
      });
      const maxItems = args.maxItems === undefined ? 100 : args.maxItems;
      if (!Number.isInteger(maxItems) || maxItems < 1 || maxItems > 200) {
        throw new Error('maxItems must be an integer from 1 to 200.');
      }
      const allEntries = fs.readdirSync(target, { withFileTypes: true })
        .filter((entry) => !isProtectedFile(path.join(target, entry.name)));
      const entries = allEntries.slice(0, maxItems).map((entry) => ({
        name: entry.name,
        type: entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : 'other'
      }));
      return JSON.stringify({ path: target, entries, truncated: allEntries.length > maxItems });
    }

    if (name === 'read_text_file') {
      const maxChars = args.maxChars === undefined ? 12000 : args.maxChars;
      if (!Number.isInteger(maxChars) || maxChars < 1 || maxChars > 30000) {
        throw new Error('maxChars must be an integer from 1 to 30000.');
      }
      const { target } = resolveApprovedPath(args.path, roots, { mustExist: true });
      return JSON.stringify({ path: target, ...readUtf8(target, maxChars) });
    }

    if (name === 'create_text_file' || name === 'edit_text_file') {
      if (typeof args.content !== 'string' || args.content.length > MAX_WRITE_CHARS) {
        throw new Error(`content must be text no longer than ${MAX_WRITE_CHARS} characters.`);
      }
      const mustExist = name === 'edit_text_file';
      const { target, exists } = resolveApprovedPath(args.path, roots, { mustExist });
      assertTextFile(target);
      if (mustExist !== exists) {
        throw new Error(mustExist
          ? 'The file does not exist.'
          : 'The file already exists; use edit_text_file to replace it.');
      }
      if (exists && fs.statSync(target).size > MAX_FILE_BYTES) {
        throw new Error(`File exceeds the ${MAX_FILE_BYTES}-byte edit limit.`);
      }

      let backup;
      if (exists) backup = makeBackup(target);
      fs.writeFileSync(target, args.content, { encoding: 'utf8', flag: exists ? 'w' : 'wx' });
      return JSON.stringify({ path: target, created: !exists, ...(backup ? { backup } : {}) });
    }

    throw new Error('Unknown file tool.');
  }

  return { callTool };
}

function sendMessage(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function startServer(service, roots) {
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
          serverInfo: { name: 'dsai-approved-files', version: '1.0.0' }
        }
      });
      return;
    }
    if (request.method === 'ping') {
      if (Object.prototype.hasOwnProperty.call(request, 'id')) {
        sendMessage({ jsonrpc: '2.0', id: request.id, result: {} });
      }
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(request, 'id')) return;
    if (request.method === 'tools/list') {
      sendMessage({
        jsonrpc: '2.0',
        id: request.id,
        result: { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) }
      });
      return;
    }
    if (request.method === 'tools/call') {
      let result;
      try {
        const text = service.callTool(request.params?.name, request.params?.arguments);
        result = { content: [{ type: 'text', text }], isError: false };
      } catch (error) {
        result = { content: [{ type: 'text', text: error.message }], isError: true };
      }
      sendMessage({ jsonrpc: '2.0', id: request.id, result });
      return;
    }
    sendMessage({
      jsonrpc: '2.0',
      id: request.id,
      error: { code: -32601, message: 'Method not found.' }
    });
  });
}

if (require.main === module) {
  const roots = loadAllowedRoots();
  startServer(createFileService(roots), roots);
}

module.exports = {
  MAX_FILE_BYTES,
  TEXT_EXTENSIONS,
  createFileService,
  isProtectedFile,
  loadAllowedRoots,
  resolveApprovedPath
};
