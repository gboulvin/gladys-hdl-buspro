import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPCODES, buildPacket, crc16, parsePacket } from '../src/buspro.js';

const source = { ip: '192.168.1.10', subnet: 1, device: 254 };

test('crc16 is CRC16-XMODEM', () => {
  assert.equal(crc16(Buffer.from('123456789')), 0x31c3);
});

test('a packet carries the HDL header, the length and a valid CRC', () => {
  const packet = buildPacket({
    opcode: OPCODES.SINGLE_CHANNEL_CONTROL,
    subnet: 1,
    device: 4,
    data: [1, 100, 0, 0],
    source,
  });
  assert.deepEqual([...packet.subarray(0, 4)], [192, 168, 1, 10]);
  assert.equal(packet.subarray(4, 14).toString('ascii'), 'HDLMIRACLE');
  assert.deepEqual([...packet.subarray(14, 17)], [0xaa, 0xaa, 15]);
  assert.equal(packet.length, 16 + 15);
  const parsed = parsePacket(packet);
  assert.deepEqual(parsed, {
    subnet: 1,
    device: 254,
    deviceType: 0xfffe,
    opcode: 0x0031,
    targetSubnet: 1,
    targetDevice: 4,
    data: [1, 100, 0, 0],
  });
});

test('foreign, truncated or corrupted datagrams are ignored', () => {
  const packet = buildPacket({ opcode: 0x0033, subnet: 1, device: 4, source });
  assert.equal(parsePacket(Buffer.from('hello')), null);
  assert.equal(parsePacket(packet.subarray(0, packet.length - 1)), null);
  const corrupted = Buffer.from(packet);
  corrupted[corrupted.length - 1] ^= 0xff;
  assert.equal(parsePacket(corrupted), null);
});
