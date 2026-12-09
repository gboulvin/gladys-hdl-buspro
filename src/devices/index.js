// -----------------------------------------------------------------------------
// Devices of the HDL bus.
//
// The bus cannot be scanned from the integration container (broadcast never
// leaves it), so the user lists their modules in the `devices` config field:
//
//   dimmer:1.4.1:Living room;switch:1.5.2:Garden plug;temperature:1.6:Hall panel
//
// Each entry is `kind:subnet.device[.channel]:name`, separated by `;`. The
// external id of a device only depends on its bus address (never its name).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { OPCODES, SUCCESS_FLAG } from '../buspro.js';

const logger = createLogger({ name: 'devices' });

export const KINDS = { DIMMER: 'dimmer', SWITCH: 'switch', TEMPERATURE: 'temperature' };
export const STATE_CHANGED_TRIGGER = 'state_changed';

const FEATURE = { ON_OFF: 'on-off', BRIGHTNESS: 'brightness', TEMPERATURE: 'temperature' };

const byte = (n) => Number.isInteger(n) && n >= 0 && n <= 255;

/**
 * Parse the `devices` config field. Invalid entries are skipped (and logged),
 * duplicates of the same address and kind are kept once.
 */
export function parseDevices(text) {
  const entries = new Map();
  for (const raw of String(text ?? '').split(/[;\n]/)) {
    if (!raw.trim()) continue;
    const [kind, address, ...nameParts] = raw.split(':').map((part) => part.trim());
    const [subnet, device, channel] = String(address ?? '')
      .split('.')
      .map(Number);
    const isChannelKind = kind === KINDS.DIMMER || kind === KINDS.SWITCH;
    const valid =
      Object.values(KINDS).includes(kind) &&
      byte(subnet) &&
      byte(device) &&
      (isChannelKind ? Number.isInteger(channel) && channel >= 1 && channel <= 255 : true);
    if (!valid) {
      logger.warn(`Ignoring invalid device entry "${raw.trim()}"`);
      continue;
    }
    const platformId = isChannelKind ? `${subnet}-${device}-${channel}` : `${subnet}-${device}`;
    const id = `${kind}:${platformId}`;
    if (entries.has(id)) continue;
    entries.set(id, {
      kind,
      subnet,
      device,
      channel: isChannelKind ? channel : undefined,
      platformId,
      name: nameParts.join(':') || `${kind} ${address}`,
    });
  }
  return [...entries.values()];
}

const idsOf = (gladys, entry) => gladys.externalIds(entry.kind, entry.platformId);

const feature = (ids, key, name, category, type, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  keep_history: true,
  ...extra,
});

function buildDevice(gladys, entry) {
  const ids = idsOf(gladys, entry);
  const base = { name: entry.name, external_id: ids.device, features: [] };
  const control = { read_only: false, has_feedback: true };
  const poll = { poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES };
  if (entry.kind === KINDS.TEMPERATURE) {
    base.features.push(
      feature(
        ids,
        FEATURE.TEMPERATURE,
        'Temperature',
        DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        {
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: -40,
          max: 100,
          read_only: true,
          has_feedback: false,
        },
      ),
    );
    return { ...base, ...poll };
  }
  const isDimmer = entry.kind === KINDS.DIMMER;
  base.features.push(
    feature(
      ids,
      FEATURE.ON_OFF,
      'On/Off',
      isDimmer ? DEVICE_FEATURE_CATEGORIES.LIGHT : DEVICE_FEATURE_CATEGORIES.SWITCH,
      isDimmer ? DEVICE_FEATURE_TYPES.LIGHT.BINARY : DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      { min: 0, max: 1, ...control },
    ),
  );
  if (isDimmer) {
    base.features.push(
      feature(
        ids,
        FEATURE.BRIGHTNESS,
        'Brightness',
        DEVICE_FEATURE_CATEGORIES.LIGHT,
        DEVICE_FEATURE_TYPES.LIGHT.BRIGHTNESS,
        { unit: DEVICE_FEATURE_UNITS.PERCENT, min: 0, max: 100, ...control },
      ),
    );
  }
  return { ...base, ...poll };
}

/** The discovery payload: one Gladys device per configured entry. */
export function buildDiscoveredDevices(gladys, config) {
  return parseDevices(config.devices).map((entry) => buildDevice(gladys, entry));
}

/** Find the configured entry behind a Gladys device (by external id). */
export function findEntry(gladys, config, device) {
  return parseDevices(config.devices).find(
    (entry) => idsOf(gladys, entry).device === device.external_id,
  );
}

// --- Bus operations ----------------------------------------------------------

/** Read the level (0-100) of a channel. */
async function readLevel(bus, entry) {
  const reply = await bus.request(
    { opcode: OPCODES.READ_CHANNELS_STATUS, subnet: entry.subnet, device: entry.device },
    OPCODES.READ_CHANNELS_STATUS_RESPONSE,
  );
  // data[0] is the channel count, then one level per channel.
  const level = reply.data[entry.channel];
  if (!Number.isInteger(level) || entry.channel >= reply.data.length) {
    throw new Error(`Channel ${entry.channel} of ${entry.subnet}.${entry.device} not reported`);
  }
  return Math.min(100, level);
}

/** Set the level (0-100) of a channel; resolves the level the module reports. */
export async function setLevel(bus, entry, level) {
  const reply = await bus.request(
    {
      opcode: OPCODES.SINGLE_CHANNEL_CONTROL,
      subnet: entry.subnet,
      device: entry.device,
      data: [entry.channel, level, 0, 0],
    },
    OPCODES.SINGLE_CHANNEL_CONTROL_RESPONSE,
  );
  if (reply.data[1] !== undefined && reply.data[1] !== SUCCESS_FLAG) {
    throw new Error(`The module refused the command (${entry.subnet}.${entry.device})`);
  }
  return reply.data[2] ?? level;
}

/** Recall a scene (area, scene numbers) stored in a module. */
export async function activateScene(bus, { subnet, device, area, scene }) {
  await bus.request(
    { opcode: OPCODES.SCENE_CONTROL, subnet, device, data: [area, scene] },
    OPCODES.SCENE_CONTROL_RESPONSE,
  );
}

async function readTemperature(bus, entry) {
  const reply = await bus.request(
    { opcode: OPCODES.READ_TEMPERATURE, subnet: entry.subnet, device: entry.device, data: [0] },
    OPCODES.READ_TEMPERATURE_RESPONSE,
  );
  const raw = reply.data[1];
  if (raw === undefined) throw new Error('Temperature missing from the answer');
  // Signed byte, degrees Celsius.
  return raw > 127 ? raw - 256 : raw;
}

// Last level seen per device, to restore it on "on" and to detect changes.
const lastLevels = new Map();
const lastOn = new Map();

async function publishLevel(gladys, entry, level) {
  const ids = idsOf(gladys, entry);
  const on = level > 0;
  await gladys.publishState(ids.feature(FEATURE.ON_OFF), on ? 1 : 0);
  if (entry.kind === KINDS.DIMMER) {
    await gladys.publishState(ids.feature(FEATURE.BRIGHTNESS), level);
  }
  if (on) lastLevels.set(ids.device, level);
  const previous = lastOn.get(ids.device);
  lastOn.set(ids.device, on);
  // A change nobody asked for in Gladys (wall button, other controller) is what
  // scenes want to react to; the first read only records the initial state.
  if (previous !== undefined && previous !== on) {
    await gladys.publishSceneEvent(STATE_CHANGED_TRIGGER, {
      device: ids.device,
      state: on ? 'on' : 'off',
      level,
    });
  }
}

/** Read the device on the bus and publish its states (and the trigger). */
export async function pollEntry(gladys, bus, entry) {
  if (entry.kind === KINDS.TEMPERATURE) {
    const value = await readTemperature(bus, entry);
    await gladys.publishState(idsOf(gladys, entry).feature(FEATURE.TEMPERATURE), value);
    return;
  }
  await publishLevel(gladys, entry, await readLevel(bus, entry));
}

/** Run a Gladys command (`onSetValue`). */
export async function commandEntry(gladys, bus, entry, feature_, value) {
  const ids = idsOf(gladys, entry);
  const key = feature_.external_id;
  let level;
  if (key === ids.feature(FEATURE.ON_OFF)) {
    level = value === 1 ? (lastLevels.get(ids.device) ?? 100) : 0;
    if (entry.kind === KINDS.SWITCH) level = value === 1 ? 100 : 0;
  } else if (key === ids.feature(FEATURE.BRIGHTNESS)) {
    level = Math.max(0, Math.min(100, Math.round(Number(value))));
  } else {
    throw new Error(`Unknown feature ${key}`);
  }
  await publishLevel(gladys, entry, await setLevel(bus, entry, level));
}

/**
 * Create the `onPoll` dispatcher honouring the user's refresh interval: Gladys
 * polls once a minute at most, slower intervals are applied by skipping polls.
 * Resolves `true` when the device was read.
 */
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, bus, device, config) {
    const entry = findEntry(gladys, config, device);
    if (!entry) return false;
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await pollEntry(gladys, bus, entry);
    lastReads.set(device.external_id, now);
    return true;
  };
}
