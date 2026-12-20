import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('./triggers.json', import.meta.url));
const TRIGGER_FORMAT = /^\/([\s\S]+)\/([a-z]*)$/;
const NAME_FORMAT = /^[A-Za-z][\w-]*$/;

function skip(name, reason) {
  console.warn(`Custom triggers: "${name}" skipped, ${reason}.`);
}

export function loadCustomTriggers(official) {
  let text;
  try {
    text = readFileSync(FILE, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn(`Custom triggers: could not read ${FILE} (${err.code ?? err.message}).`);
    return {};
  }

  text = text.replace(/^\uFEFF/, '').trim();
  if (!text) return {};

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    console.warn(`Custom triggers: ${FILE} is not valid JSON (${err.message}). No custom triggers loaded.`);
    return {};
  }

  if (parsed === null || (Array.isArray(parsed) && parsed.length === 0)) return {};
  if (typeof parsed !== 'object' || Array.isArray(parsed)) {
    console.warn('Custom triggers: the JSON file must be an object like { "name": { "trigger": "/^f$/i", "reply": "..." } }. No custom triggers loaded.');
    return {};
  }

  const loaded = {};

  for (const [name, entry] of Object.entries(parsed)) {
    if (!NAME_FORMAT.test(name) || name in Object.prototype) {
      skip(name, 'the name must start with a letter and only use letters, digits, _ or -');
      continue;
    }
    if (Object.hasOwn(official, name)) {
      skip(name, 'that name is already used by a built-in trigger');
      continue;
    }
    if (typeof entry?.trigger !== 'string' || typeof entry?.reply !== 'string' || !entry.reply) {
      skip(name, 'it needs a "trigger" and a "reply", both text');
      continue;
    }

    const format = TRIGGER_FORMAT.exec(entry.trigger);
    if (!format) {
      skip(name, 'the trigger must look like /pattern/flags, for example "/^f$/i"');
      continue;
    }

    const [, pattern, rawFlags] = format;
    const flags = rawFlags.replace(/[gy]/g, '');
    if (flags !== rawFlags) console.warn(`Custom triggers: "${name}" had the g or y flag, which breaks matching, so it was removed.`);

    let trigger;
    try {
      trigger = new RegExp(pattern, flags);
    } catch (err) {
      skip(name, `the trigger is not a valid pattern (${err.message})`);
      continue;
    }

    if (!pattern.startsWith('^') || !/(?:^|[^\\])(?:\\\\)*\$$/.test(pattern)) {
      console.warn(`Custom triggers: "${name}" loaded, but its pattern should start with ^ and end with $ so it only matches a whole message.`);
    }

    const template = entry.reply;
    loaded[name] = { trigger, reply: (user) => template.replaceAll('${user}', () => user) };
  }

  const count = Object.keys(loaded).length;
  if (count > 0) console.log(`Loaded ${count} custom trigger${count === 1 ? '' : 's'} from triggers.json.`);
  return loaded;
}