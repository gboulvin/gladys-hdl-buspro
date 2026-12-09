import { OPCODES } from '../src/buspro.js';

/**
 * A fake bus: records the requests and answers like an HDL module would.
 * `levels` maps "subnet.device" to the channel levels it reports.
 */
export function createFakeBus({ levels = {}, temperature = 21, fail = false } = {}) {
  const requests = [];
  return {
    requests,
    levels,
    async request(spec, expectedOpcode) {
      requests.push({ ...spec, expectedOpcode });
      if (fail) throw new Error('No answer');
      const key = `${spec.subnet}.${spec.device}`;
      switch (spec.opcode) {
        case OPCODES.READ_CHANNELS_STATUS: {
          const channels = levels[key] ?? [];
          return { data: [channels.length, ...channels] };
        }
        case OPCODES.SINGLE_CHANNEL_CONTROL: {
          const [channel, level] = spec.data;
          (levels[key] ??= [])[channel - 1] = level;
          return { data: [channel, 0xf8, level] };
        }
        case OPCODES.READ_TEMPERATURE:
          return { data: [0, temperature < 0 ? 256 + temperature : temperature] };
        default:
          return { data: spec.data };
      }
    },
  };
}
