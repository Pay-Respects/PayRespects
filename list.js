import { Events } from '@fluxerjs/core';
import { VARIANTS } from './respects.js';

const PAGE_SIZE = 10;
const USER_COOLDOWN_MS = 3000;
const COMMAND = /^pr!list(?:\s+(\d+))?$/i;
const ALLOW_BOT_RESPONSE = process.env.FLUXER_ALLOW_BOT_RESPONSE?.toLowerCase() === 'true';

function regexToExample(regex) {
  const src = regex.source;
  const tokens = [];

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];

    if (ch === '^' || ch === '$') continue;

    if (ch === '\\') {
      const next = src[++i];
      tokens.push(next === 's' ? ' ' : next);
    } else if (ch === '{') {
      const end = src.indexOf('}', i);
      const min = parseInt(src.slice(i + 1, end), 10) || 1;
      const last = tokens[tokens.length - 1];
      if (last !== undefined) tokens.push(...Array(min - 1).fill(last));
      i = end;
    } else if (ch === '*' || ch === '?') {
      tokens.pop();
    } else if (ch === '+') {

    } else {
      tokens.push(ch);
    }
  }

  return tokens.join('');
}

export function setupListCommand(client, instanceName) {
  const lastUser = new Map();

  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot && !ALLOW_BOT_RESPONSE) return;

    const match = COMMAND.exec(message.content?.trim() ?? '');
    if (!match) return;

    const now = Date.now();
    if (now - (lastUser.get(message.author.id) ?? 0) < USER_COOLDOWN_MS) return;
    lastUser.set(message.author.id, now);

    const triggers = Object.values(VARIANTS).map(({ trigger }) => regexToExample(trigger));
    const totalPages = Math.max(1, Math.ceil(triggers.length / PAGE_SIZE));
    const page = match[1] ? parseInt(match[1], 10) : 1;

    try {
      if (page < 1 || page > totalPages) {
        await message.send(`That page doesn't exist. Pick a page from 1 to ${totalPages}.`);
        return;
      }

      const start = (page - 1) * PAGE_SIZE;
      const lines = triggers
        .slice(start, start + PAGE_SIZE)
        .map((t, i) => `${start + i + 1}. \`${t}\``);

      await message.send(
        `**Respect triggers**\n${lines.join('\n')}\n-# Page ${page}/${totalPages}` +
          (page < totalPages ? ` • pr!list ${page + 1} for more` : '')
      );
    } catch (err) {
      console.error(`[${instanceName}] Failed to send list:`, err);
    }
  });
}