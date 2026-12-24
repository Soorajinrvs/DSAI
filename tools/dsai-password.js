'use strict';

/*
 * Local password generator + strength check (web v63, BACKLOG 80).
 *
 * Generated on this computer with crypto randomness, shown once,
 * never stored, never logged, never sent anywhere. The web layer
 * marks these jobs noPersist so neither the password nor a
 * strength-check input lands in saved conversations or learning
 * traces.
 */

const crypto = require('node:crypto');

const CLASSES = {
  lower: 'abcdefghjkmnpqrstuvwxyz',
  upper: 'ABCDEFGHJKMNPQRSTUVWXYZ',
  digits: '23456789',
  symbols: '!@#$%^&*()-_=+[]{}'
};
// Ambiguous characters (l, I, 1, O, 0) are excluded above so a
// password read off the screen is typed correctly first time.

const WORDS = [
  'apple', 'river', 'stone', 'cloud', 'tiger', 'maple', 'ocean', 'piano',
  'garden', 'silver', 'bridge', 'candle', 'forest', 'harbor', 'island',
  'jacket', 'kitten', 'lemon', 'meadow', 'needle', 'orange', 'pepper',
  'quartz', 'ribbon', 'saddle', 'temple', 'umbrella', 'valley', 'window',
  'yellow', 'zephyr', 'anchor', 'basket', 'copper', 'desert', 'engine',
  'falcon', 'glacier', 'hammer', 'inkwell', 'jungle', 'kettle', 'ladder',
  'magnet', 'napkin', 'orchard', 'pencil', 'quiver', 'rocket', 'sailor',
  'tulip', 'urchin', 'violin', 'walnut', 'yonder', 'zipper', 'breeze',
  'cobalt', 'dolphin', 'ember', 'fjord', 'granite', 'hollow'
];

function pick(chars) {
  return chars[crypto.randomInt(chars.length)];
}

function generatePassword(length = 16) {
  const size = Math.min(64, Math.max(8, Math.floor(length) || 16));
  const pools = Object.values(CLASSES);
  const all = pools.join('');
  const chars = pools.map((pool) => pick(pool));
  while (chars.length < size) chars.push(pick(all));
  // Fisher-Yates with crypto randomness.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function generatePassphrase(words = 5) {
  const count = Math.min(10, Math.max(3, Math.floor(words) || 5));
  const picked = [];
  for (let i = 0; i < count; i += 1) picked.push(pick(WORDS));
  return `${picked.join('-')}-${crypto.randomInt(10, 100)}`;
}

const COMMON = new Set([
  'password', '123456', '12345678', '123456789', 'qwerty', 'abc123',
  'password1', '111111', '123123', 'admin', 'letmein', 'welcome',
  'monkey', 'dragon', 'football', 'iloveyou', 'sunshine', 'princess'
]);

function passwordStrength(password) {
  const value = typeof password === 'string' ? password : '';
  if (!value) return { bits: 0, label: 'empty', advice: 'Type a password to check.' };
  if (COMMON.has(value.toLowerCase())) {
    return { bits: 0, label: 'very weak', advice: 'That is one of the most common passwords in the world. Change it everywhere.' };
  }
  let pool = 0;
  if (/[a-z]/.test(value)) pool += 26;
  if (/[A-Z]/.test(value)) pool += 26;
  if (/\d/.test(value)) pool += 10;
  if (/[^A-Za-z0-9]/.test(value)) pool += 32;
  let bits = Math.round(value.length * Math.log2(pool || 1));
  const penalties = [];
  if (/(.)\1\1/.test(value)) { bits -= 10; penalties.push('repeated characters'); }
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|qwe|wer|asd)/i.test(value)) {
    bits -= 10; penalties.push('keyboard/number sequences');
  }
  if (/^(19|20)\d\d$/.test(value.slice(-4))) { bits -= 6; penalties.push('a year at the end'); }
  bits = Math.max(0, bits);
  const label = bits < 40 ? 'weak' : bits < 60 ? 'fair' : bits < 80 ? 'strong' : 'very strong';
  const advice = label === 'weak'
    ? 'Make it longer — length beats cleverness. A 5-word passphrase is strong and typeable.'
    : label === 'fair'
      ? 'Decent. Longer is still better, and never reuse it on another site.'
      : 'Good. Keep it unique to one site and store it in the vault.';
  return { bits, label, penalties, advice };
}

function parsePasswordRequest(text) {
  if (typeof text !== 'string' || text.length > 300) return null;
  const value = text.trim();
  const strength = value.match(/^(?:how strong is this password|check (?:this )?password(?: strength)?|password strength)[:\s]+(.+)$/i);
  if (strength) return { action: 'strength', password: strength[1].trim() };
  if (/\bpassphrase\b/i.test(value) && /\b(generate|make|create|give|new)\b/i.test(value)) {
    const words = value.match(/(\d+)\s*words?/i);
    return { action: 'passphrase', words: words ? Number(words[1]) : 5 };
  }
  if (/\bpassword\b/i.test(value) && /\b(generate|make|create|give|new|strong)\b/i.test(value)) {
    const length = value.match(/(\d+)\s*(?:characters?|chars?|long)/i);
    return { action: 'generate', length: length ? Number(length[1]) : 16 };
  }
  return null;
}

module.exports = {
  generatePassword,
  generatePassphrase,
  passwordStrength,
  parsePasswordRequest
};
