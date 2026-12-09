import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeBus } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({
  gateway_host: '192.168.1.50',
  devices: 'dimmer:1.4.1:Living room;temperature:1.6:Hall',
});

test('activate_scene sends the scene control to the module', async () => {
  const bus = createFakeBus();
  const out = await SCENE_ACTIONS.activate_scene(createFakeGladys(), {
    fields: { subnet: 1, device: 4, area: 2, scene: 3 },
    config,
    bus,
  });
  assert.deepEqual(out, { activated: true });
  assert.deepEqual(bus.requests[0], {
    opcode: 0x0002,
    subnet: 1,
    device: 4,
    data: [2, 3],
    expectedOpcode: 0x0003,
  });
});

test('set_light_level sets the channel and returns the level', async () => {
  const gladys = createFakeGladys();
  const bus = createFakeBus({ levels: { 1.4: [0] } });
  const [dimmer] = buildDiscoveredDevices(gladys, config);
  const out = await SCENE_ACTIONS.set_light_level(gladys, {
    fields: { device: dimmer.external_id, level: 150 },
    config,
    bus,
  });
  assert.deepEqual(out, { level: 100 });
  assert.deepEqual(bus.requests[0].data, [1, 100, 0, 0]);
});

test('set_light_level refuses a sensor and failures propagate', async () => {
  const gladys = createFakeGladys();
  const [dimmer, sensor] = buildDiscoveredDevices(gladys, config);
  await assert.rejects(
    SCENE_ACTIONS.set_light_level(gladys, {
      fields: { device: sensor.external_id, level: 5 },
      config,
      bus: createFakeBus(),
    }),
    /Not a controllable/,
  );
  await assert.rejects(
    SCENE_ACTIONS.set_light_level(gladys, {
      fields: { device: dimmer.external_id, level: 5 },
      config,
      bus: createFakeBus({ fail: true }),
    }),
    /No answer/,
  );
});

test('scene action outputs are declared in the manifest', async () => {
  const declared = Object.fromEntries(manifest.scene_actions.map((a) => [a.key, a.outputs]));
  const gladys = createFakeGladys();
  const bus = createFakeBus({ levels: { 1.4: [0] } });
  const [dimmer] = buildDiscoveredDevices(gladys, config);
  const fieldsOf = {
    activate_scene: { subnet: 1, device: 4, area: 1, scene: 1 },
    set_light_level: { device: dimmer.external_id, level: 10 },
  };
  for (const [key, fields] of Object.entries(fieldsOf)) {
    const out = await SCENE_ACTIONS[key](gladys, { fields, config, bus });
    for (const k of Object.keys(out)) {
      assert.ok(
        declared[key].some((o) => o.key === k),
        `${key}.${k} undeclared`,
      );
    }
  }
});

test('test_connection explains each failure and confirms success', async () => {
  const gladys = createFakeGladys();
  const run = (cfg, bus = createFakeBus({ levels: { 1.4: [0] } })) =>
    ACTIONS.test_connection(gladys, { config: cfg, bus });
  assert.match((await run(normalizeConfig())).en, /gateway address/);
  assert.match((await run(normalizeConfig({ gateway_host: 'x' }))).en, /at least one device/);
  assert.match((await run(config, createFakeBus({ fail: true }))).en, /No answer/);
  const ok = await run(config);
  assert.match(ok.en, /Connection OK/);
  for (const lang of ['fr', 'de', 'es']) assert.ok(ok[lang]);
});
