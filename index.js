import { readFile } from 'node:fs/promises';
import { X509Certificate } from 'node:crypto';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';
import { Client, Events } from '@fluxerjs/core';

const USER_COOLDOWN_MS = 3000;
const CHANNEL_COOLDOWN_MS = 1000;
const STATUS_BASE_MS = 60_000;
const STATUS_ROTATE_MS = 10_000;

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

const STATUS_FILE = process.env.STATUS_FILE?.trim()
  ? path.resolve(process.env.STATUS_FILE.trim())
  : fileURLToPath(new URL('./statuses.txt', import.meta.url));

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

function clientOptions() {
  return { cache: { guilds: 0 } };
}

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

function setupStatus(name, client, customText) {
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

async function loadCertificates() {
  const files = (process.env.CA_CERTS ?? '').split(',').map((file) => file.trim()).filter(Boolean);
  if (files.length === 0) return;

  if (typeof tls.setDefaultCACertificates !== 'function') {
    console.error('CA_CERTS needs Node.js 22.19+ or 24.5+. On this version, set NODE_EXTRA_CA_CERTS in your terminal instead.');
    return;
  }

  for (const file of files) {
    const fullPath = path.resolve(SCRIPT_DIR, file);
    try {
      const text = await readFile(fullPath, 'utf8');
      const certs = text.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) ?? [];
      if (certs.length === 0) {
        throw Object.assign(new Error('no certificate found'), { code: 'NO_PEM' });
      }
      certs.forEach((cert) => new X509Certificate(cert));
      tls.setDefaultCACertificates([...tls.getCACertificates('default'), ...certs]);
      console.log(`Trusting CA certificate: ${file}${certs.length > 1 ? ` (${certs.length} certificates)` : ''}`);
    } catch (err) {
      const reason =
        err.code === 'ENOENT' ? 'file not found'
        : err.code === 'NO_PEM' ? 'no PEM certificate found, the file must be text starting with -----BEGIN CERTIFICATE-----'
        : `invalid certificate (${err.message})`;
      console.warn(`Could not load CA certificate ${fullPath}: ${reason}. Skipping.`);
    }
  }
}

function loadInstances() {
  const instances = [];

  const officialToken = process.env.FLUXER_BOT_TOKEN?.trim();
  if (officialToken) {
    instances.push({
      name: 'official',
      token: officialToken,
      statusText: process.env.FLUXER_STATUS_TEXT?.trim(),
    });
  }

  const ids = new Set();
  for (const key of Object.keys(process.env)) {
    const m = /^SELFHOST_(.+)_(?:NAME|API_HOST|TOKEN)$/.exec(key);
    if (m) ids.add(m[1]);
  }

  for (const id of ids) {
    const apiHost = process.env[`SELFHOST_${id}_API_HOST`]?.trim();
    const token = process.env[`SELFHOST_${id}_TOKEN`]?.trim();
    const name = process.env[`SELFHOST_${id}_NAME`]?.trim() || `selfhost-${id}`;

    if (apiHost && token) {
      instances.push({
        name,
        token,
        apiHost,
        statusText: process.env[`SELFHOST_${id}_STATUS_TEXT`]?.trim(),
      });
    } else if (apiHost || token) {
      console.warn(`[${name}] SELFHOST_${id}_API_HOST and SELFHOST_${id}_TOKEN must both be set. Skipping.`);
    }
  }

  return instances;
}

function toOrigin(host) {
  const h = host.replace(/\/+$/, '');
  return /^https?:\/\//i.test(h) ? h : `https://${h}`;
}

async function createSelfHostedClient(name, apiHost) {
  const origin = toOrigin(apiHost);
  try {
    return await Client.fromDiscovery(origin, clientOptions());
  } catch (err) {
    console.warn(`[${name}] Discovery failed (${err.message}). Using ${origin} as the API URL directly.`);
    return new Client({ ...clientOptions(), instance: { api: origin } });
  }
}

function attachHandlers(name, client, statusText) {
  const lastUser = new Map();
  const lastChannel = new Map();

  client.on(Events.Ready, () => {
    console.log(`[${name}] Ready as ${client.user?.username}`);
  });

  setupStatus(name, client, statusText);

  client.on('error', (err) => {
    console.error(`[${name}] Gateway error: ${err?.message ?? err}`);
  });

  let everConnected = false;
  let connectionLost = false;

  client.on('error', () => {
    connectionLost = true;
  });

  client.on(Events.ShardDisconnect, () => {
    connectionLost = true;
  });

  client.on(Events.ShardReady, () => {
    if (everConnected && connectionLost) {
      console.log(`[${name}] Reconnected as ${client.user?.username}`);
    }
    everConnected = true;
    connectionLost = false;
  });

  client.on(Events.ShardResumed, () => {
    if (connectionLost) {
      console.log(`[${name}] Reconnected as ${client.user?.username}`);
    }
    connectionLost = false;
  });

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
        console.warn(`[${name}] Couldn't reply in channel ${message.channelId}: ${err.code} (${err.message})`);
      } else {
        console.error(`[${name}] Failed to send:`, err);
      }
    }
  });
}

async function start({ name, token, apiHost, statusText }) {
  const client = apiHost ? await createSelfHostedClient(name, apiHost) : new Client(clientOptions());
  attachHandlers(name, client, statusText);
  await client.login(token);
}

await loadCertificates();

const instances = loadInstances();

if (instances.length === 0) {
  console.error('No instances enabled. Set FLUXER_BOT_TOKEN and/or a SELFHOST_<id>_API_HOST + SELFHOST_<id>_TOKEN pair in .env.');
  process.exit(1);
}

const results = await Promise.allSettled(instances.map(start));

let running = 0;
results.forEach((result, i) => {
  if (result.status === 'fulfilled') running++;
  else console.error(`[${instances[i].name}] Failed to start:`, result.reason?.message ?? result.reason);
});

if (running === 0) process.exit(1);