import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Events } from '@fluxerjs/core';

const STATUS_BASE_MS = 60_000;
const STATUS_ROTATE_MS = 10_000;

const STATUS_FILE = process.env.STATUS_FILE?.trim()
  ? path.resolve(process.env.STATUS_FILE.trim())
  : fileURLToPath(new URL('./statuses.txt', import.meta.url));

let warnedMissingFile = false;

async function pickStatusLine(avoid) {
  let raw;
  try {
    raw = await readFile(STATUS_FILE, 'utf8');
  } catch (err) {
    if (!warnedMissingFile) {
      warnedMissingFile = true;
      console.warn(`Status file ${STATUS_FILE} could not be read (${err.code ?? err.message}). Only the normal status will be shown.`);
    }
    return null;
  }

  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.slice(0, 128));
  if (lines.length === 0) return null;

  const others = lines.filter((line) => line !== avoid);
  const pool = others.length > 0 ? others : lines;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function setupStatus(name, client, customText) {
  let shown = null;
  let lastPicked = null;
  let overriding = false;
  let cycle = 0;
  let cycleTimer = null;

  const apply = (text) => {
    try {
      client.user.setPresence({ status: 'online', customStatus: { text } });
      shown = text;
    } catch (err) {
      console.error(`[${name}] Failed to set status:`, err?.message ?? err);
    }
  };

  const baseText = () => {
    if (customText) return customText.slice(0, 128);
    const count = client.guilds.size;
    return `Watching ${count} ${count === 1 ? 'Community' : 'Communities'}`;
  };

  const showBase = () => {
    if (!client.user || overriding) return;
    const text = baseText();
    if (text !== shown) apply(text);
  };

  const startOverride = async (mine) => {
    const line = await pickStatusLine(lastPicked);
    if (mine !== cycle || !client.user) return;

    if (line) {
      overriding = true;
      lastPicked = line;
      apply(line);
      cycleTimer = setTimeout(() => endOverride(mine), STATUS_ROTATE_MS).unref();
    } else {
      showBase();
      cycleTimer = setTimeout(() => startOverride(mine), STATUS_BASE_MS).unref();
    }
  };

  const endOverride = (mine) => {
    if (mine !== cycle) return;
    overriding = false;
    showBase();
    cycleTimer = setTimeout(() => startOverride(mine), STATUS_BASE_MS).unref();
  };

  client.on(Events.Ready, () => {
    clearTimeout(cycleTimer);
    const mine = ++cycle;
    overriding = false;
    showBase();
    cycleTimer = setTimeout(() => startOverride(mine), STATUS_BASE_MS).unref();
  });
}
