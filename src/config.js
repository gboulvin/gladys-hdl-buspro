// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  gateway_host: '',
  gateway_port: 6000,
  // Address this integration uses on the bus (must be free).
  source_subnet: 1,
  source_device: 254,
  devices: '',
  // Seconds between two reads of the devices. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls.
  poll_frequency: 60,
};

const toInt = (value, fallback, min, max) => {
  const n = Number(value ?? fallback);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    gateway_host: String(raw.gateway_host ?? '').trim(),
    gateway_port: toInt(raw.gateway_port, DEFAULT_CONFIG.gateway_port, 1, 65535),
    source_subnet: toInt(raw.source_subnet, DEFAULT_CONFIG.source_subnet, 0, 255),
    source_device: toInt(raw.source_device, DEFAULT_CONFIG.source_device, 0, 255),
    devices: String(raw.devices ?? ''),
    poll_frequency: toInt(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency, 60, 3600),
  };
}
