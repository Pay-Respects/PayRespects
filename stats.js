import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EmbedBuilder, Events, Routes } from '@fluxerjs/core';

const COMMAND = /^pr!stats(?:\s|$)/i;
const SUPPORT_FOOTER = 'Join PayRespects Community for support: https://fluxer.gg/Grp4K5GG';
const EMBED_COLOR = 0x9B59B6;

const USER_COOLDOWN_MS = 5000;
const CHANNEL_COOLDOWN_MS = 2000;
const ALLOW_BOT_RESPONSE = process.env.FLUXER_ALLOW_BOT_RESPONSE?.toLowerCase() === 'true';

const lastUser = new Map();
const lastChannel = new Map();

function readFluxerJsVersion() {
  try {
    let dir = path.dirname(fileURLToPath(import.meta.resolve('@fluxerjs/core')));
    for (let i = 0; i < 5; i++) {
      try {
        const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
        if (pkg.name === '@fluxerjs/core') return `v${pkg.version}`;
      } catch {
      }
      dir = path.dirname(dir);
    }
  } catch {
  }
  return 'unknown';
}

const FLUXERJS_VERSION = readFluxerJsVersion();

function startCooldown(map, key, ms) {
  const stamp = Date.now();
  map.set(key, stamp);
  setTimeout(() => {
    if (map.get(key) === stamp) map.delete(key);
  }, ms).unref();
}

export function formatDuration(totalSeconds) {
  let remaining = Math.max(0, Math.floor(totalSeconds));
  const parts = [];
  for (const [label, size] of [['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]]) {
    const value = Math.floor(remaining / size);
    remaining -= value * size;
    if (value > 0 || (label === 'second' && parts.length === 0)) {
      parts.push(`${value} ${label}${value === 1 ? '' : 's'}`);
    }
  }
  return parts.join(', ');
}

export function formatMemory(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function measureRest(client) {
  const start = performance.now();
  try {
    await client.rest.get(Routes.currentUser(), { auth: true });
    return `${Math.round(performance.now() - start)}ms`;
  } catch {
    return 'unavailable';
  }
}

function gatewayPing(client) {
  const ping = client.ws?.ping;
  return typeof ping === 'number' && ping >= 0 ? `${Math.round(ping)}ms` : 'n/a';
}

export function isStatsCommand(content) {
  return COMMAND.test(content?.trim() ?? '');
}

export async function runStatsCommand(message, client, instanceName) {
  const now = Date.now();
  const userKey = `${instanceName}:${message.channelId}:${message.author.id}`;
  const channelKey = `${instanceName}:${message.channelId}`;
  if (now - (lastUser.get(userKey) ?? 0) < USER_COOLDOWN_MS) return;
  if (now - (lastChannel.get(channelKey) ?? 0) < CHANNEL_COOLDOWN_MS) return;
  startCooldown(lastUser, userKey, USER_COOLDOWN_MS);
  startCooldown(lastChannel, channelKey, CHANNEL_COOLDOWN_MS);

  try {
    const rest = await measureRest(client);

    const embed = new EmbedBuilder()
      .setTitle('Pay Respects Stats')
      .setColor(EMBED_COLOR)
      .addFields(
        { name: 'Fluxer REST', value: rest, inline: true },
        { name: 'Fluxer gateway', value: gatewayPing(client), inline: true },
        { name: 'Memory', value: formatMemory(process.memoryUsage().rss), inline: true },
        { name: 'Uptime', value: formatDuration(process.uptime()), inline: true },
        { name: 'Communities', value: String(client.guilds.size), inline: true },
        { name: 'Fluxer.js', value: FLUXERJS_VERSION, inline: true },
      )
      .setFooter({ text: SUPPORT_FOOTER });

    await message.reply({ embeds: [embed] });
  } catch (err) {
    if (err?.code && err?.statusCode) {
      console.warn(`[${instanceName}] Couldn't reply in channel ${message.channelId}: ${err.code} (${err.message})`);
    } else {
      console.error(`[${instanceName}] Failed to send stats:`, err);
    }
  }
}

export function setupStatsCommand(client, instanceName) {
  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot && !ALLOW_BOT_RESPONSE) return;
    if (!isStatsCommand(message.content)) return;
    await runStatsCommand(message, client, instanceName);
  });
}