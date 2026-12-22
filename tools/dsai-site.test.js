'use strict';
// Landing page (site/) guards: parses, zero external assets, honest copy,
// Cloudflare Pages files present. External *links* (GitHub) are fine;
// external *requests* (src=/href= to assets, fonts, CDN) are not.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const site = path.join(__dirname, '..', 'site');
const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');

test('landing page structure parses and carries honest copy', () => {
  for (const needle of ['<!doctype html>', '<title>', 'Your private AI',
    'offline-first', 'modest', 'Screenshot coming soon',
    'setup-dsai.ps1', 'start-dsai-web.ps1', '127.0.0.1:8765',
    'https://github.com/Soorajinrvs/DSAI']) {
    assert.ok(html.includes(needle), `missing: ${needle}`);
  }
  assert.ok(!/as smart as|smarter than/i.test(html.replace('Is it as smart as', '')),
    'no inflated capability claims');
});

test('zero external asset requests', () => {
  assert.ok(!/<script[^>]+src=/i.test(html), 'no external scripts');
  assert.ok(!/<link[^>]+href=/i.test(html), 'no external stylesheets/fonts');
  assert.ok(!/<img[^>]+src="https?:/i.test(html), 'no hotlinked images');
  assert.ok(!/@import|url\(\s*https?:/i.test(html), 'no CSS imports');
  assert.ok(!/fonts\.|cdn\.|googleapis/i.test(html), 'no font/CDN hosts');
});

test('cloudflare pages files present and sane', () => {
  const headers = fs.readFileSync(path.join(site, '_headers'), 'utf8');
  for (const h of ['X-Content-Type-Options: nosniff', 'Content-Security-Policy',
    "default-src 'none'", 'Cache-Control']) {
    assert.ok(headers.includes(h), `missing header: ${h}`);
  }
  const redirects = fs.readFileSync(path.join(site, '_redirects'), 'utf8');
  assert.ok(redirects.includes('/github https://github.com/Soorajinrvs/DSAI'));
  const wrangler = fs.readFileSync(path.join(site, 'wrangler.toml'), 'utf8');
  assert.ok(wrangler.includes('pages_build_output_dir'));
});

test('page is small and mobile-first', () => {
  assert.ok(Buffer.byteLength(html) < 30000, 'single small file');
  assert.ok(html.includes('name="viewport"'));
  assert.ok(html.includes('prefers-color-scheme:dark'), 'dark mode');
});
