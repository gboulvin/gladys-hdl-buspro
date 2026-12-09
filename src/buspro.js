// -----------------------------------------------------------------------------
// HDL Buspro protocol over UDP (the IP gateway listens on port 6000).
//
// Packet layout (big endian):
//   4 bytes  IP address of the sender (informative)
//   10 bytes "HDLMIRACLE"
//   2 bytes  0xAA 0xAA (start code)
//   1 byte   length: from this byte up to the CRC included (11 + data length)
//   1+1+2    sender subnet, device and device type
//   2 bytes  operation code
//   1+1      target subnet and device
//   n bytes  data
//   2 bytes  CRC16-XMODEM of everything from the length byte to the data
// -----------------------------------------------------------------------------

import dgram from 'node:dgram';

export const DEFAULT_PORT = 6000;

export const OPCODES = {
  SCENE_CONTROL: 0x0002,
  SCENE_CONTROL_RESPONSE: 0x0003,
  SINGLE_CHANNEL_CONTROL: 0x0031,
  SINGLE_CHANNEL_CONTROL_RESPONSE: 0x0032,
  READ_CHANNELS_STATUS: 0x0033,
  READ_CHANNELS_STATUS_RESPONSE: 0x0034,
  READ_TEMPERATURE: 0xe3e7,
  READ_TEMPERATURE_RESPONSE: 0xe3e8,
};

// Value of the "success" byte in a single channel control response.
export const SUCCESS_FLAG = 0xf8;

const MAGIC = Buffer.from('HDLMIRACLE', 'ascii');
const START_CODE = [0xaa, 0xaa];
const LENGTH_OFFSET = 16; // 4 (IP) + 10 (magic) + 2 (start code)
// Device type announced by this integration (a generic "PC" on the bus).
const SOURCE_DEVICE_TYPE = 0xfffe;

/** CRC16-XMODEM (polynomial 0x1021, initial value 0). */
export function crc16(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function ipBytes(ip) {
  const parts = String(ip).split('.').map(Number);
  return parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
    ? parts
    : [0, 0, 0, 0];
}

/**
 * Build a Buspro packet.
 * @param {{ opcode: number, subnet: number, device: number, data?: number[],
 *   source?: { ip?: string, subnet: number, device: number } }} spec
 */
export function buildPacket({ opcode, subnet, device, data = [], source }) {
  const body = [
    11 + data.length,
    source.subnet,
    source.device,
    SOURCE_DEVICE_TYPE >> 8,
    SOURCE_DEVICE_TYPE & 0xff,
    opcode >> 8,
    opcode & 0xff,
    subnet,
    device,
    ...data,
  ];
  const crc = crc16(body);
  return Buffer.concat([
    Buffer.from(ipBytes(source.ip)),
    MAGIC,
    Buffer.from(START_CODE),
    Buffer.from(body),
    Buffer.from([crc >> 8, crc & 0xff]),
  ]);
}

/**
 * Parse a Buspro packet. Returns null for anything that is not a valid one
 * (foreign traffic, truncated datagram, bad CRC).
 */
export function parsePacket(buffer) {
  if (buffer.length < LENGTH_OFFSET + 11) return null;
  if (!buffer.subarray(4, 14).equals(MAGIC)) return null;
  if (buffer[14] !== START_CODE[0] || buffer[15] !== START_CODE[1]) return null;
  const length = buffer[LENGTH_OFFSET];
  if (length < 11 || buffer.length !== LENGTH_OFFSET + length) return null;
  const crcOffset = buffer.length - 2;
  if (crc16(buffer.subarray(LENGTH_OFFSET, crcOffset)) !== buffer.readUInt16BE(crcOffset)) {
    return null;
  }
  return {
    subnet: buffer[17],
    device: buffer[18],
    deviceType: buffer.readUInt16BE(19),
    opcode: buffer.readUInt16BE(21),
    targetSubnet: buffer[23],
    targetDevice: buffer[24],
    data: [...buffer.subarray(25, crcOffset)],
  };
}

/**
 * Create a bus: `request(spec, expectedOpcode)` sends a packet to the gateway
 * and resolves the parsed response of the addressed device, or rejects after
 * `timeoutMs`. One short-lived UDP socket per request: no state to recover
 * when the gateway restarts. Unicast only, because broadcasts never leave the
 * integration container.
 */
export function createBus(config, { timeoutMs = 2000 } = {}) {
  const source = { subnet: config.source_subnet, device: config.source_device };
  return {
    request(spec, expectedOpcode) {
      if (!config.gateway_host) {
        return Promise.reject(new Error('The gateway address is not configured'));
      }
      const packet = buildPacket({ ...spec, source });
      return new Promise((resolve, reject) => {
        const socket = dgram.createSocket('udp4');
        const finish = (fn, value) => {
          clearTimeout(timer);
          socket.close();
          fn(value);
        };
        const timer = setTimeout(
          () => finish(reject, new Error(`No answer from ${spec.subnet}.${spec.device}`)),
          timeoutMs,
        );
        socket.on('error', (err) => finish(reject, err));
        socket.on('message', (message) => {
          const reply = parsePacket(message);
          if (
            reply &&
            reply.opcode === expectedOpcode &&
            reply.subnet === spec.subnet &&
            reply.device === spec.device
          ) {
            finish(resolve, reply);
          }
        });
        socket.send(packet, config.gateway_port, config.gateway_host, (err) => {
          if (err) finish(reject, err);
        });
      });
    },
  };
}
