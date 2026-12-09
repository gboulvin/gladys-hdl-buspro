// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`): the state of the bus at a glance, live
// tiles bound to the device features, and a "read now" button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { buildDiscoveredDevices, parseDevices, pollEntry } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const BUS_STATUS_WIDGET = 'bus_status';
const ACTIONS = { REFRESH: 'refresh' };
// The core caps the size of a widget content: show the first tiles only.
const MAX_TILES = 6;

export const WIDGETS = {
  [BUS_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${BUS_STATUS_WIDGET}`);
      const devices = buildDiscoveredDevices(gladys, config);
      const tiles = devices
        .flatMap((device) =>
          // One tile per device: the brightness for a dimmer, else its first feature.
          [
            device.features.find((f) => f.external_id.endsWith('brightness')) ?? device.features[0],
          ].map((f) => ({
            type: 'value',
            label: device.name.slice(0, 40),
            icon: f.category === 'temperature-sensor' ? 'thermometer' : 'zap',
            device_feature: f.external_id,
          })),
        )
        .slice(0, MAX_TILES);
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Gateway', fr: 'Passerelle', de: 'Gateway', es: 'Pasarela' },
                icon: 'wifi',
                value: config.gateway_host
                  ? `${config.gateway_host}:${config.gateway_port}`
                  : {
                      en: 'Not configured',
                      fr: 'Non configurée',
                      de: 'Nicht konfiguriert',
                      es: 'Sin configurar',
                    },
                color: config.gateway_host ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.WARNING,
              },
              {
                label: { en: 'Devices', fr: 'Appareils', de: 'Geräte', es: 'Dispositivos' },
                icon: 'cpu',
                value: String(devices.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          ...tiles,
          {
            type: 'button',
            label: {
              en: 'Read the bus now',
              fr: 'Lire le bus maintenant',
              de: 'Bus jetzt lesen',
              es: 'Leer el bus ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, bus }) {
      logger.info(`onWidgetAction <- ${BUS_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const results = await Promise.allSettled(
        parseDevices(config.devices).map((entry) => pollEntry(gladys, bus, entry)),
      );
      const failed = results.filter((r) => r.status === 'rejected').length;
      return failed === 0
        ? {
            en: 'Bus read.',
            fr: 'Bus lu.',
            de: 'Bus gelesen.',
            es: 'Bus leído.',
          }
        : {
            en: `${failed} device(s) did not answer.`,
            fr: `${failed} appareil(s) sans réponse.`,
            de: `${failed} Gerät(e) ohne Antwort.`,
            es: `${failed} dispositivo(s) sin respuesta.`,
          };
    },
  },
};

/** Ask the core to re-pull the widgets now (config or connection changed). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
