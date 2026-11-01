import { EmbedBuilder, Events, Routes } from '@fluxerjs/core';

const COMMAND = /^pr!stats(?:\s|$)/i;
const SUPPORT_FOOTER = 'Join PayRespects Community for support: https://fluxer.gg/Grp4K5GG';
const EMBED_COLOR = 0x9B59B6;

const USER_COOLDOWN_MS = 5000;
const CHANNEL_COOLDOWN_MS = 2000;

const lastUser = new Map();
const lastChannel = new Map();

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
    if (message.author.bot) return;
    if (!isStatsCommand(message.content)) return;
    await runStatsCommand(message, client, instanceName);
  });
}