import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig falls back to the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces form strings and rejects out-of-range values', () => {
  const config = normalizeConfig({
    gateway_host: ' 192.168.1.50 ',
    gateway_port: '6001',
    source_subnet: '300',
    poll_frequency: '10',
  });
  assert.equal(config.gateway_host, '192.168.1.50');
  assert.equal(config.gateway_port, 6001);
  assert.equal(config.source_subnet, DEFAULT_CONFIG.source_subnet);
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
});
