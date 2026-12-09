import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { BUS_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeBus } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig({
  gateway_host: '192.168.1.50',
  devices: 'dimmer:1.4.1:Living room;switch:1.5.2:Garden;temperature:1.6:Hall',
});
const widget = WIDGETS[BUS_STATUS_WIDGET];
const get = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the bus_status content is valid, also unconfigured and with many devices', async () => {
  assert.deepEqual(validateWidgetContent(await get()), []);
  assert.deepEqual(validateWidgetContent(await get(normalizeConfig())), []);
  const many = Array.from({ length: 12 }, (_, i) => `switch:1.${i + 1}.1:S${i}`).join(';');
  assert.deepEqual(validateWidgetContent(await get({ ...config, devices: many })), []);
});

test('the live tiles reference published features', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await get()).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the refresh button reads every device and reports failures', async () => {
  const button = (await get()).components.find((c) => c.type === 'button');
  const run = (bus) =>
    widget.action(gladys, { actionKey: button.action.key, params: {}, settings: {}, config, bus });
  const ok = await run(createFakeBus({ levels: { 1.4: [0], 1.5: [0, 0] } }));
  assert.equal(ok.en, 'Bus read.');
  assert.match((await run(createFakeBus({ fail: true }))).en, /3 device/);
  await assert.rejects(
    widget.action(gladys, {
      actionKey: 'nope',
      params: {},
      settings: {},
      config,
      bus: createFakeBus(),
    }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
