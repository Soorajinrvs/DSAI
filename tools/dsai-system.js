'use strict';

/*
 * Deterministic system info (web v79, BACKLOG 96).
 *
 * "System info" / "how much RAM is free" answered straight from
 * the OS — no model call, no tool round-trip — so a modest-PC
 * user can see exactly why DSAI chose its current model rung.
 */

const fs = require('node:fs');
const os = require('node:os');

function gib(bytes) {
  return Math.round((bytes / (1024 ** 3)) * 10) / 10;
}

function systemInfo(dir) {
  const info = {
    platform: `${os.type()} ${os.release()}`,
    cpuCores: os.cpus().length,
    totalRamGiB: gib(os.totalmem()),
    freeRamGiB: gib(os.freemem()),
    uptimeHours: Math.round((os.uptime() / 3600) * 10) / 10,
    diskFreeGiB: null,
    diskTotalGiB: null
  };
  try {
    const stat = fs.statfsSync(dir || os.homedir());
    info.diskFreeGiB = gib(stat.bavail * stat.bsize);
    info.diskTotalGiB = gib(stat.blocks * stat.bsize);
  } catch { /* disk stats unavailable on this platform */ }
  return info;
}

function detectSystemRequest(text) {
  if (typeof text !== 'string' || text.length > 80) return false;
  return /^(system info|pc info|computer info|how much (ram|memory)( is)?( free)?|free ram|disk space|how much disk( space)?( is)?( free)?)[.!?]?$/i
    .test(text.trim());
}

function formatSystemInfo(info) {
  const lines = [
    `**This computer** — ${info.platform}, ${info.cpuCores} CPU cores.`,
    `- RAM: ${info.freeRamGiB} GiB free of ${info.totalRamGiB} GiB.`,
    `- Uptime: ${info.uptimeHours} hours.`
  ];
  if (info.diskFreeGiB !== null) {
    lines.push(`- Disk: ${info.diskFreeGiB} GiB free of ${info.diskTotalGiB} GiB.`);
  }
  lines.push('DSAI picks its model rung from free RAM, so this is the number that decides how big a model starts.');
  return lines.join('\n');
}

module.exports = { systemInfo, detectSystemRequest, formatSystemInfo };
