'use strict';

/*
 * DSAI Ultra — remembered approval permissions ("Always allow").
 *
 * The approval prompt offers Allow once / Always allow / Decline.
 * "Always allow" approves the action in front of the user AND
 * remembers permission for that action category, so future actions
 * in the same category proceed without prompting. Categories are
 * scoped by the tool/action type that triggered approval — never a
 * blanket "allow everything".
 *
 * Nothing is remembered until the user explicitly chooses Always
 * allow. Remembered categories live in permissions.json inside the
 * local learning directory (beside persona.json), never leave the
 * computer, and are revocable at any time from the Permissions
 * panel in the web chat.
 *
 * This module is pure except for the load/save helpers, which take
 * a directory so tests can use a temp folder.
 */

const fs = require('node:fs');
const path = require('node:path');

// Category catalogue: key -> plain-English label shown in the prompt
// ("Always allow will remember: ...") and in the Permissions panel.
const CATEGORIES = Object.freeze({
  browser: {
    label: 'Browser navigation and actions',
    rememberText: 'browser navigation and actions (opening pages, clicking, typing) without asking each time'
  },
  search: {
    label: 'Web search (query sent to DuckDuckGo)',
    rememberText: 'sending web search queries to DuckDuckGo without asking each time'
  },
  files: {
    label: 'Creating or replacing text files in approved folders',
    rememberText: 'creating or replacing text files inside your approved folders without asking each time'
  },
  office: {
    label: 'Creating or editing Word/Excel documents in approved folders',
    rememberText: 'creating or editing Word/Excel documents inside your approved folders without asking each time'
  },
  'outlook-read': {
    label: 'Reading Outlook Inbox data',
    rememberText: 'reading your Outlook Inbox data without asking each time'
  },
  'outlook-draft': {
    label: 'Saving Outlook email drafts (never sent)',
    rememberText: 'saving Outlook email drafts (never sending) without asking each time'
  },
  cloud: {
    label: 'Sending text to Google Gemini',
    // The cloud script still shows its own Windows dialog with the
    // exact text; Always allow only skips this chat prompt.
    rememberText: 'sending text to Google Gemini without this chat prompt (the Windows dialog still shows the exact text before anything is sent)'
  },
  'account-read': {
    label: 'Reading your logged-in account pages (automation)',
    rememberText: 'reading your logged-in account pages for automation tasks (notifications, balances, summaries — read-only) without asking each time'
  }
});

/**
 * Map a public tool name (provider__original) to its approval
 * category, or null when the tool never needs approval. Scoping is
 * by action type: Outlook reading and draft-saving are separate
 * categories, and no category covers any other.
 */
function categoryForTool(publicName) {
  if (typeof publicName !== 'string') return null;
  const separator = publicName.indexOf('__');
  if (separator < 0) return null;
  const provider = publicName.slice(0, separator);
  const original = publicName.slice(separator + 2);
  switch (provider) {
    case 'browser': return 'browser';
    case 'search': return 'search';
    case 'files': return 'files';
    case 'office': return 'office';
    case 'cloud': return 'cloud';
    case 'outlook':
      if (original === 'open_outlook_app') return null;
      return original === 'create_outlook_draft' ? 'outlook-draft' : 'outlook-read';
    default: return null;
  }
}

function isKnownCategory(category) {
  return typeof category === 'string' &&
    Object.prototype.hasOwnProperty.call(CATEGORIES, category);
}

function categoryLabel(category) {
  return isKnownCategory(category) ? CATEGORIES[category].label : String(category || '');
}

function categoryRememberText(category) {
  return isKnownCategory(category)
    ? CATEGORIES[category].rememberText
    : String(category || '');
}

/** Normalize any input into { alwaysAllow, siteCredentials }. */
function normalizePermissions(input) {
  const raw = input && typeof input === 'object' ? input : {};
  const list = Array.isArray(raw.alwaysAllow) ? raw.alwaysAllow : [];
  const alwaysAllow = [...new Set(list.filter(isKnownCategory))].sort();
  // Per-site vault credential-use authorisations ("once authorised,
  // do not disturb the user by asking again and again"). Stored as
  // exact origins, e.g. "https://www.linkedin.com". Revocable per
  // site in the Permissions panel.
  const sites = Array.isArray(raw.siteCredentials) ? raw.siteCredentials : [];
  const siteCredentials = [...new Set(sites.filter(isValidOrigin))].sort();
  return { alwaysAllow, siteCredentials };
}

function isValidOrigin(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') &&
      url.origin === value;
  } catch {
    return false;
  }
}

function permissionsPath(dir) {
  return path.join(dir, 'permissions.json');
}

/** Load permissions.json from dir; missing/corrupt => nothing remembered. */
function loadPermissions(dir) {
  try {
    return normalizePermissions(JSON.parse(fs.readFileSync(permissionsPath(dir), 'utf8')));
  } catch {
    return { alwaysAllow: [], siteCredentials: [] };
  }
}

/** Save normalized permissions to dir/permissions.json (write-then-rename). */
function savePermissions(dir, input) {
  const permissions = normalizePermissions(input);
  fs.mkdirSync(dir, { recursive: true });
  const target = permissionsPath(dir);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(permissions, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, target);
  return permissions;
}

function isAlwaysAllowed(dir, category) {
  if (!isKnownCategory(category)) return false;
  return loadPermissions(dir).alwaysAllow.includes(category);
}

/** Remember a category (the Always allow choice). Returns the new state. */
function rememberCategory(dir, category) {
  if (!isKnownCategory(category)) return loadPermissions(dir);
  const current = loadPermissions(dir);
  return savePermissions(dir, {
    ...current,
    alwaysAllow: [...current.alwaysAllow, category]
  });
}

/** Forget one remembered category. Returns the new state. */
function revokeCategory(dir, category) {
  const current = loadPermissions(dir);
  return savePermissions(dir, {
    ...current,
    alwaysAllow: current.alwaysAllow.filter((entry) => entry !== category)
  });
}

/** Forget every remembered category and site authorisation. */
function resetPermissions(dir) {
  return savePermissions(dir, { alwaysAllow: [], siteCredentials: [] });
}

/*
 * Per-site vault credential use. First use on a site prompts;
 * Always allow remembers that exact origin so DSAI does not ask
 * again and again. Bank/financial sites prompt each login by
 * default — remembering one is an explicit user choice after a
 * plain warning, and is still revocable here.
 */
function isSiteCredentialAllowed(dir, origin) {
  if (!isValidOrigin(origin)) return false;
  return loadPermissions(dir).siteCredentials.includes(origin);
}

function rememberSiteCredential(dir, origin) {
  if (!isValidOrigin(origin)) return loadPermissions(dir);
  const current = loadPermissions(dir);
  return savePermissions(dir, {
    ...current,
    siteCredentials: [...current.siteCredentials, origin]
  });
}

function revokeSiteCredential(dir, origin) {
  const current = loadPermissions(dir);
  return savePermissions(dir, {
    ...current,
    siteCredentials: current.siteCredentials.filter((entry) => entry !== origin)
  });
}

/** Panel/API view: remembered categories and site authorisations. */
function describePermissions(dir) {
  const { alwaysAllow, siteCredentials } = loadPermissions(dir);
  return {
    alwaysAllow,
    remembered: alwaysAllow.map((category) => ({
      category,
      label: categoryLabel(category)
    })),
    siteCredentials,
    rememberedSites: siteCredentials.map((origin) => ({
      origin,
      label: `Vault login for ${new URL(origin).hostname}`
    }))
  };
}

module.exports = {
  CATEGORIES,
  categoryForTool,
  isKnownCategory,
  categoryLabel,
  categoryRememberText,
  normalizePermissions,
  loadPermissions,
  savePermissions,
  isAlwaysAllowed,
  rememberCategory,
  revokeCategory,
  resetPermissions,
  isValidOrigin,
  isSiteCredentialAllowed,
  rememberSiteCredential,
  revokeSiteCredential,
  describePermissions
};
