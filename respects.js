import { Events } from '@fluxerjs/core';
import { loadCustomTriggers } from './customtriggers.js';

const USER_COOLDOWN_MS = 3000;
const CHANNEL_COOLDOWN_MS = 1000;
const ALLOW_BOT_RESPONSE = process.env.FLUXER_ALLOW_BOT_RESPONSE?.toLowerCase() === 'true';

export const VARIANTS = {
  normal: { trigger: /^f$/i, reply: (user) => `${user} has paid respects` },
  big:    { trigger: /^#{1,4}\s+f$/i, reply: (user) => `# ${user} has paid big respects` },
  small:  { trigger: /^-#\s+f$/i, reply: (user) => `-# ${user} has paid smol respects` },
  bold:   { trigger: /^\*\*f\*\*$/i, reply: (user) => `**${user} was pretty bold to pay respects**` },
  italic: { trigger: /^\*f\*$/i, reply: (user) => `*${user} has paid fancy respects*` },
  tip: { trigger: /^> \[!TIP\]\s+F$/i, reply: (user) => `> [!TIP] ${user} has tipped respects` },
  caution: { trigger: /^> \[!CAUTION\]\s+F$/i, reply: (user) => `> [!CAUTION] ${user} cautiously paid respects` },
  note: { trigger: /^> \[!NOTE\]\s+F$/i, reply: (user) => `> [!NOTE] ${user} has noted respects` },
  warning: { trigger: /^> \[!WARNING\]\s+F$/i, reply: (user) => `> [!WARNING] ${user} has dangerously paid respects` },
  important: { trigger: /^> \[!IMPORTANT\]\s+F$/i, reply: (user) => `> [!IMPORTANT] ${user} has paid important respects` },
  list: { trigger: /^-\s+f$/i, reply: (user) => `- ${user} has listed their respects` },
  secret: { trigger: /^\|\|f\|\|$/i, reply: (user) => `||${user} has secretly paid respects||` },
  exclaim: { trigger: /^f!$/i, reply: (user) => `${user} enthusiastically pays respects` },
  question: { trigger: /^f\?$/i, reply: (user) => `${user} is questioning the respects` },
  love: { trigger: /^f\s+<3$/i, reply: (user) => `${user} has paid heartfelt respects` },
  turbo: { trigger: /^f>>>$/i, reply: (user) => `${user} has paid respects at T U R B O speed` },
  unpay: { trigger: /^-f$/i, reply: (user) => `${user} has taken back their respects` },
  lazy: { trigger: /^f<<<$/i, reply: (user) => `${user} has paid respects lazily` },
  ghost: { trigger: /^~~f~~$/i, reply: (user) => `${user} has ghosted their respects` },
  exe: { trigger: /^f\.exe$/i, reply: (user) => `${user} has executed their respects` },
  salute: { trigger: /^f\s+o7$/i, reply: (user) => `${user} has saluted while paying respects` },
  wave: { trigger: /^f~$/i, reply: (user) => `${user} has paid wavy respects` },
  plus: { trigger: /^f\+$/i, reply: (user) => `${user} has added extra respects` },
  elevated: { trigger: /^f\^$/i, reply: (user) => `${user} has elevated their respects` },
  money: { trigger: /^f\$$/i, reply: (user) => `${user} has paid expensive respects` },
  confused: { trigger: /^f\?!$/i, reply: (user) => `${user} has paid questionable respects` },
  silly: { trigger: /^f\s+:3$/i, reply: (user) => `${user} has paid silly respects` },
  devious: { trigger: /^f\s+>:3$/i, reply: (user) => `${user} has paid devious respects` },
};

Object.assign(VARIANTS, loadCustomTriggers(VARIANTS));

function senderName(client, message) {
  const raw = client._getMessageCache?.(message.channelId)?.get(message.id)?.author;
  return raw?.global_name || raw?.username || message.author.globalName || message.author.username;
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
    if (message.author.bot && !ALLOW_BOT_RESPONSE) return;

    const content = message.content?.trim() ?? '';
    const variant = Object.values(VARIANTS).find(({ trigger }) => trigger.test(content));
    if (!variant) return;

    const now = Date.now();
    const userKey = `${message.channelId}:${message.author.id}`;
    if (now - (lastUser.get(userKey) ?? 0) < USER_COOLDOWN_MS) return;
    if (now - (lastChannel.get(message.channelId) ?? 0) < CHANNEL_COOLDOWN_MS) return;
    startCooldown(lastUser, userKey, USER_COOLDOWN_MS);
    startCooldown(lastChannel, message.channelId, CHANNEL_COOLDOWN_MS);

    const sender = message.author.bot || message.webhookId
      ? `**${senderName(client, message).replace(/[@<]/g, '$&\u200b')}**`
      : `<@${message.author.id}>`;

    try {
      await message.send(variant.reply(sender));
    } catch (err) {
      if (err?.code && err?.statusCode) {
        console.warn(`[${instanceName}] Couldn't reply in channel ${message.channelId}: ${err.code} (${err.message})`);
      } else {
        console.error(`[${instanceName}] Failed to send:`, err);
      }
    }
  });
}