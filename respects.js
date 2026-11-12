import { Events } from '@fluxerjs/core';

const USER_COOLDOWN_MS = 3000;
const CHANNEL_COOLDOWN_MS = 1000;

const TRIGGER = /^(?:(#{1,4}|-#)\s+)?f$/i;

const VARIANTS = {
  normal: { prefix: '',    size: '' },
  big:    { prefix: '# ',  size: 'big ' },
  small:  { prefix: '-# ', size: 'smol ' },
};

function variantFor(marker) {
  if (!marker) return VARIANTS.normal;
  return marker === '-#' ? VARIANTS.small : VARIANTS.big;
}

function startCooldown(map, key, ms) {
  const stamp = Date.now();
  map.set(key, stamp);
  setTimeout(() => {
    if (map.get(key) === stamp) map.delete(key);
  }, ms).unref();
}

export function setupRespectsCommand(client, instanceName) {
  const lastUser = new Map();
  const lastChannel = new Map();

  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot) return;

    const match = TRIGGER.exec(message.content?.trim() ?? '');
    if (!match) return;
    const { prefix, size } = variantFor(match[1]);

    const now = Date.now();
    const userKey = `${message.channelId}:${message.author.id}`;
    if (now - (lastUser.get(userKey) ?? 0) < USER_COOLDOWN_MS) return;
    if (now - (lastChannel.get(message.channelId) ?? 0) < CHANNEL_COOLDOWN_MS) return;
    startCooldown(lastUser, userKey, USER_COOLDOWN_MS);
    startCooldown(lastChannel, message.channelId, CHANNEL_COOLDOWN_MS);

    try {
      await message.send(`${prefix}<@${message.author.id}> has paid ${size}respects`);
    } catch (err) {
      if (err?.code && err?.statusCode) {
        console.warn(`[${instanceName}] Couldn't reply in channel ${message.channelId}: ${err.code} (${err.message})`);
      } else {
        console.error(`[${instanceName}] Failed to send:`, err);
      }
    }
  });
}