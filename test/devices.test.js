import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  KINDS,
  STATE_CHANGED_TRIGGER,
  buildDiscoveredDevices,
  commandEntry,
  createPoller,
  parseDevices,
  pollEntry,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeBus } from './helpers.js';

const config = normalizeConfig({
  gateway_host: '192.168.1.50',
  devices: 'dimmer:1.4.1:Living room;switch:1.5.2:Garden;temperature:1.6:Hall',
});

test('parseDevices reads kind, address and name, and skips bad or duplicate entries', () => {
  const entries = parseDevices(
    'dimmer:1.4.1:Salon; bogus:1.1.1:x;switch:1.5:no channel;dimmer:1.4.1:Dup;temperature:2.3',
  );
  assert.deepEqual(
    entries.map((e) => [e.kind, e.subnet, e.device, e.channel, e.name]),
    [
      ['dimmer', 1, 4, 1, 'Salon'],
      ['temperature', 2, 3, undefined, 'temperature 2.3'],
    ],
  );
});

test('discovered devices carry the mandatory feature fields and stable ids', () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 3);
  for (const device of devices) {
    for (const f of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[key], undefined, `${f.external_id}.${key}`);
      }
    }
  }
  const renamed = buildDiscoveredDevices(gladys, { ...config, devices: 'dimmer:1.4.1:Other name' });
  assert.equal(renamed[0].external_id, devices[0].external_id);
  assert.equal(devices[0].features.length, 2);
});

test('the fake Gladys accepts the publication', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

test('commands go to the bus and the confirmed state is published', async () => {
  const gladys = createFakeGladys();
  const bus = createFakeBus();
  const [dimmer, plug] = parseDevices(config.devices);
  const [dev] = buildDiscoveredDevices(gladys, config);
  const brightness = dev.features.find((f) => f.external_id.endsWith('brightness'));
  const onOff = dev.features.find((f) => f.external_id.endsWith('on-off'));

  await commandEntry(gladys, bus, dimmer, brightness, 40);
  assert.deepEqual(bus.requests[0].data, [1, 40, 0, 0]);
  assert.equal(gladys.fake.states.at(-1).state, 40);

  await commandEntry(gladys, bus, dimmer, onOff, 0);
  assert.deepEqual(bus.requests[1].data, [1, 0, 0, 0]);
  await commandEntry(gladys, bus, dimmer, onOff, 1);
  assert.deepEqual(bus.requests[2].data, [1, 40, 0, 0], 'on restores the last level');

  const plugFeature = buildDiscoveredDevices(gladys, config)[1].features[0];
  await commandEntry(gladys, bus, plug, plugFeature, 1);
  assert.deepEqual(bus.requests[3].data, [2, 100, 0, 0]);
});

test('a bus failure rejects the command', async () => {
  const gladys = createFakeGladys();
  const [dimmer] = parseDevices(config.devices);
  const [dev] = buildDiscoveredDevices(gladys, config);
  await assert.rejects(
    commandEntry(gladys, createFakeBus({ fail: true }), dimmer, dev.features[0], 1),
    /No answer/,
  );
});

test('polling publishes states, and fires state_changed only on a real change', async () => {
  const gladys = createFakeGladys();
  const bus = createFakeBus({ levels: { 1.9: [0, 0] } });
  const entry = parseDevices('switch:1.9.2:Garden')[0];
  await pollEntry(gladys, bus, entry);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read only records the state');
  await pollEntry(gladys, bus, entry);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'no change, no event');
  bus.levels['1.9'][1] = 100;
  await pollEntry(gladys, bus, entry);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, STATE_CHANGED_TRIGGER);
  assert.deepEqual(data, {
    device: gladys.externalIds('switch', '1-9-2').device,
    state: 'on',
    level: 100,
  });
});

test('a temperature read publishes degrees, negative values included', async () => {
  const gladys = createFakeGladys();
  const entry = parseDevices('temperature:1.6:Hall')[0];
  await pollEntry(gladys, createFakeBus({ temperature: -3 }), entry);
  assert.equal(gladys.fake.states.at(-1).state, -3);
  assert.equal(entry.kind, KINDS.TEMPERATURE);
});

test('the poller honours the refresh interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const bus = createFakeBus({ levels: { 1.4: [10] } });
  const poll = createPoller();
  const [dev] = buildDiscoveredDevices(gladys, config);
  const cfg = { ...config, poll_frequency: 300 };
  assert.equal(await poll(gladys, bus, dev, cfg), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, bus, dev, cfg), false);
  t.mock.timers.tick(250_000);
  assert.equal(await poll(gladys, bus, dev, cfg), true);
  assert.equal(await poll(gladys, bus, { external_id: 'unknown' }, cfg), false);
});
