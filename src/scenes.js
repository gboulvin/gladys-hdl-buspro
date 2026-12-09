// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). `fields` arrive resolved; the
// handler returns the declared scalar `outputs`; throwing fails this action
// only. The scene TRIGGER (`state_changed`) is fired by the devices when a
// poll sees a change (see src/devices/index.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { activateScene, findEntry, setLevel, pollEntry, KINDS } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Recall a scene stored in an HDL module (area and scene numbers).
  async activate_scene(gladys, { fields, bus }) {
    logger.info(`Scene action activate_scene <- ${fields.subnet}.${fields.device}`);
    await activateScene(bus, {
      subnet: Number(fields.subnet),
      device: Number(fields.device),
      area: Number(fields.area),
      scene: Number(fields.scene),
    });
    return { activated: true };
  },

  // Set a dimmer or a relay channel to a level.
  async set_light_level(gladys, { fields, config, bus }) {
    const entry = findEntry(gladys, config, { external_id: fields.device });
    if (!entry || entry.kind === KINDS.TEMPERATURE) {
      throw new Error(`Not a controllable device: ${fields.device}`);
    }
    const level = Math.max(0, Math.min(100, Math.round(Number(fields.level))));
    logger.info(`Scene action set_light_level <- ${entry.platformId} = ${level}`);
    await setLevel(bus, entry, level);
    // Re-read so Gladys states (and the state_changed trigger) follow.
    await pollEntry(gladys, bus, entry).catch((err) => logger.warn('Re-read failed', err));
    return { level };
  },
};
