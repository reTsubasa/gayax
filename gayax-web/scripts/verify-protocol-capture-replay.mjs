import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const outputDirectoryRelative = 'gayax-web/output/reverse-e92-protocol-capture';
const outputDirectory = path.join(projectRoot, outputDirectoryRelative);
const e86Directory = path.join(projectRoot, 'gayax-web', 'output', 'reverse-e86-framing');
const e85Directory = path.join(projectRoot, 'gayax-web', 'output', 'reverse-e85-protocol');
const writeMode = process.argv.includes('--write');
const serverRoot = process.env.GAYAX_E92_SERVER_ROOT
  ?? path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

const round = {
  date: '2026-12-18',
  index: 40,
  evidenceId: 'E92',
  routeId: 'RR-16-U07',
  linkId: 'C75',
};

const expectedDependencies = {
  e85: {
    evidence: {
      path: 'gayax-web/output/reverse-e85-protocol/evidence.json',
      bytes: 143_943,
      sha256: '7706f9113d39165768eff2139422bcb86bd0eb857beb42fbe94c5e86a4b52568',
    },
    registry: {
      path: 'gayax-web/output/reverse-e85-protocol/opcode-registry.json',
      bytes: 150_222,
      sha256: '896db6bbd413b9ca041fe3e26e5e156b939438f0acc7e7f0e00b140b23b72d54',
    },
  },
  e86: {
    evidence: {
      path: 'gayax-web/output/reverse-e86-framing/evidence.json',
      bytes: 85_393,
      sha256: '818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38',
    },
    framing: {
      path: 'gayax-web/output/reverse-e86-framing/framing.json',
      bytes: 7_543,
      sha256: '0ba717aa537efc259d6484142b4133e5289c1af02a8446c8af16a7a8788fc5b8',
    },
    schema: {
      path: 'gayax-web/output/reverse-e86-framing/schema.json',
      bytes: 33_068,
      sha256: '17de421c6a96f29c214aaf501a69b872c236fb63d537ce106a0c5670e85f7a6d',
    },
  },
};

const remoteBinarySha1 = [
  ['accountd/account/mux/mux', '87e5efb51c48bfde9a30f8f68b94058005560b70'],
  ['accountd/account/mux/mux2', '9ab9aa6c51c3eaada66e43f993446cda7eca9695'],
  ['accountd/account/mux/netd2', 'db2c77bc426ee25bcede10ca276f2d29cecc3de9'],
  ['accountd/account/zoned/accountd', 'eae56113ff642fef200b0f5b909fb78f1eae5875'],
  ['game/newworld/mux/mux', '3fb9fb92be79bb703c498d140cb6e583dbada037'],
  ['game/newworld/mux/netd2', '4a535280db1199e12709c681dcc5d163265083d4'],
  ['game/newworld/zoned/gamed', 'c6ec5ba86d0ab5a8a2c52e8224894769648fb719'],
  ['game/newworld/zoned/zoned', 'a460eada6b55f606eedebff3fe4522239d943152'],
];

const assertions = [];

function recordAssertion(id, passed, detail) {
  assertions.push({ id, passed: Boolean(passed), detail: String(detail) });
}

function assert(id, condition, detail) {
  recordAssertion(id, condition, detail);
  if (!condition) {
    throw new Error(`${id}: ${detail}`);
  }
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function sha1(value) {
  return createHash('sha1').update(value).digest('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function jsonLine(value) {
  return JSON.stringify(value);
}

function lineCount(text) {
  if (!text) return 0;
  return text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
}

function bytesStat(value) {
  return {
    bytes: value.length,
    sha256: sha256(value),
  };
}

function textStat(text) {
  return {
    bytes: Buffer.byteLength(text),
    lines: lineCount(text),
    sha256: sha256(text),
  };
}

function readDependency(spec, id) {
  const filePath = path.join(projectRoot, spec.path);
  assert(`${id}_exists`, fs.existsSync(filePath), spec.path);
  const bytes = fs.readFileSync(filePath);
  assert(`${id}_bytes`, bytes.length === spec.bytes, `${bytes.length} vs ${spec.bytes}`);
  assert(`${id}_sha256`, sha256(bytes) === spec.sha256, sha256(bytes));
  return bytes;
}

function u16le(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value & 0xffff, 0);
  return buffer;
}

function u32le(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

function f32le(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeFloatLE(value, 0);
  return buffer;
}

function writeFixedString(target, offset, value, size) {
  target.fill(0, offset, offset + size);
  const bytes = Buffer.from(value, 'utf8');
  bytes.copy(target, offset, 0, Math.min(bytes.length, size - 1));
}

function buildWire({ length, opcode, timecode = 0, payload, magic = 0xb38c }) {
  if (payload.length !== length - 4) {
    throw new Error(`payload ${payload.length} must equal length-4 (${length - 4})`);
  }
  return Buffer.concat([
    u16le(magic),
    u16le(length),
    u16le(opcode),
    u16le(timecode),
    payload,
  ]);
}

function buildWireFromPayload({ opcode, timecode = 0, payload, magic = 0xb38c }) {
  return buildWire({
    length: payload.length + 4,
    opcode,
    timecode,
    payload,
    magic,
  });
}

function safeParseWire(wire, { minLengthField = 4, maxLengthField = 508 } = {}) {
  if (!Buffer.isBuffer(wire)) {
    return { ok: false, reason: 'not_buffer', available: 0 };
  }
  if (wire.length < 8) {
    return { ok: false, reason: 'short_header', available: wire.length };
  }
  const magic = wire.readUInt16LE(0);
  if (magic !== 0xb38c) {
    return { ok: false, reason: 'bad_magic', magic, available: wire.length };
  }
  const length = wire.readUInt16LE(2);
  if (length < minLengthField || length > maxLengthField) {
    return {
      ok: false,
      reason: 'invalid_length',
      magic,
      length,
      minLengthField,
      maxLengthField,
      available: wire.length,
    };
  }
  const wireBytes = length + 4;
  if (wire.length < wireBytes) {
    return {
      ok: false,
      reason: 'truncated_frame',
      magic,
      length,
      wireBytes,
      available: wire.length,
    };
  }
  if (wire.length > wireBytes) {
    return {
      ok: false,
      reason: 'trailing_bytes',
      magic,
      length,
      wireBytes,
      available: wire.length,
      trailingBytes: wire.length - wireBytes,
    };
  }
  return {
    ok: true,
    magic,
    length,
    wireBytes,
    opcode: wire.readUInt16LE(4),
    timecode: wire.readUInt16LE(6),
    payload: wire.subarray(8, wireBytes),
    wire,
  };
}

function safeParseRouteRecord(record, { maxLengthField = 504 } = {}) {
  if (!Buffer.isBuffer(record)) {
    return { ok: false, reason: 'not_buffer', available: 0 };
  }
  if (record.length < 12) {
    return { ok: false, reason: 'short_record', available: record.length };
  }
  const route = record.readUInt32LE(0);
  const wire = record.subarray(4);
  const parsed = safeParseWire(wire, { minLengthField: 4, maxLengthField });
  if (!parsed.ok) {
    return { ...parsed, route, recordBytes: record.length };
  }
  return {
    ...parsed,
    route,
    recordBytes: record.length,
  };
}

function parkMillerNext(state) {
  let next = 16807 * (state % 127773) - 2836 * Math.trunc(state / 127773);
  if (next < 1) next += 0x7fff_ffff;
  return next >>> 0;
}

function generateKey(seed) {
  const words = [];
  let state = seed >>> 0;
  for (let index = 0; index < 128; index += 1) {
    state = parkMillerNext(state);
    words.push(state);
  }
  const bytes = Buffer.alloc(512);
  for (let index = 0; index < words.length; index += 1) {
    bytes.writeUInt32LE(words[index], index * 4);
  }
  return { words, bytes };
}

function xorFromKeyReset(packet, keyBytes) {
  if (packet.length > keyBytes.length) {
    throw new Error('packet exceeds 512-byte key stream');
  }
  const output = Buffer.from(packet);
  for (let index = 0; index < output.length; index += 1) {
    output[index] ^= keyBytes[index];
  }
  return output;
}

function buildHandshakeBlock(streamId, seed) {
  const prefix = Buffer.from(sha256(`prefix:${streamId}`).slice(0, 16), 'hex');
  const tailSeed = Buffer.from(sha256(`tail:${streamId}:${seed >>> 0}`), 'hex');
  const tail = Buffer.alloc(112);
  for (let index = 0; index < tail.length; index += 1) {
    tail[index] = (tailSeed[index % tailSeed.length] + index * 29 + (seed >>> 0)) & 0xff;
  }
  const block = Buffer.alloc(128);
  prefix.copy(block, 0);
  block.writeUInt32LE(seed >>> 0, 8);
  tail.copy(block, 12);
  block.writeUInt32LE(((seed >>> 0) ^ 0x0036_5794) >>> 0, 124);
  return block;
}

function verifyHandshakeBlock(block) {
  if (!Buffer.isBuffer(block) || block.length !== 128) {
    return { ok: false, reason: block?.length < 128 ? 'short' : 'length' };
  }
  const seed = block.readUInt32LE(8);
  const sentinel = block.readUInt32LE(124);
  if (((seed ^ sentinel) >>> 0) !== 0x0036_5794) {
    return { ok: false, reason: 'sentinel' };
  }
  return { ok: true, seed };
}

function decodePublicStreamSafe(stream, keyBytes, { maxLengthField = 508 } = {}) {
  if (!Buffer.isBuffer(stream)) {
    return { ok: false, reason: 'not_buffer', available: 0 };
  }
  if (stream.length < 4) {
    return { ok: false, reason: 'short_header', shift: 0, available: stream.length };
  }
  for (let shift = 0; shift <= stream.length - 4; shift += 1) {
    const magic = (stream[shift] ^ keyBytes[0]) | ((stream[shift + 1] ^ keyBytes[1]) << 8);
    if (magic !== 0xb38c) continue;
    const length = (stream[shift + 2] ^ keyBytes[2]) | ((stream[shift + 3] ^ keyBytes[3]) << 8);
    if (length < 4 || length > maxLengthField) {
      return {
        ok: false,
        reason: 'invalid_length',
        shift,
        length,
        available: stream.length - shift,
      };
    }
    const wireBytes = length + 4;
    if (stream.length - shift < wireBytes) {
      return {
        ok: false,
        reason: 'truncated_frame',
        shift,
        length,
        wireBytes,
        available: stream.length - shift,
      };
    }
    const encrypted = stream.subarray(shift, shift + wireBytes);
    const wire = xorFromKeyReset(encrypted, keyBytes);
    const parsed = safeParseWire(wire, { minLengthField: 4, maxLengthField });
    if (!parsed.ok) {
      return { ...parsed, shift };
    }
    return {
      ok: true,
      shift,
      consumed: wireBytes,
      wire,
      parsed,
    };
  }
  return {
    ok: false,
    reason: 'bad_magic',
    shift: Math.max(0, stream.length - 3),
    available: stream.length,
  };
}

function routeDecision(route) {
  const unsigned = route >>> 0;
  if ((unsigned & 0x8000_0000) !== 0) {
    return { kind: 'broadcast_except', excludedRoute: unsigned & 0x7fff_ffff };
  }
  if (unsigned === 0) return { kind: 'broadcast_all' };
  return { kind: 'exact', route: unsigned };
}

function mux2ChildRoute(route, fileDescriptor) {
  return ((route >>> 0) | ((fileDescriptor & 0xff) << 8)) >>> 0;
}

function mux2SelectChild(route) {
  return ((route >>> 0) & 0xff00) >>> 8;
}

function elapsedTime(last, current) {
  if (current.seconds < last.seconds) return { seconds: 0, microseconds: 0 };
  if (current.seconds === last.seconds) {
    if (current.microseconds < last.microseconds) return { seconds: 0, microseconds: 0 };
    return { seconds: 0, microseconds: current.microseconds - last.microseconds };
  }
  let seconds = current.seconds - last.seconds;
  let microseconds = current.microseconds - last.microseconds;
  if (microseconds < 0) {
    microseconds += 1_000_000;
    seconds -= 1;
  }
  return { seconds, microseconds };
}

const burst500msOpcodes = new Set([0x8007, 0x801d, 0x8022]);
const burst4sOpcodes = new Set([0x8002, 0x8004, 0x8023, 0x8024, 0x8032, 0x8060, 0x8065, 0x8301, 0xa014]);

function isBurstPacket({ last, opcode, length, payload, current }) {
  if (!last || last.opcode !== opcode || last.length !== length) return false;
  const elapsed = elapsedTime(last.time, current);
  let active = false;
  if (burst500msOpcodes.has(opcode)) {
    active = elapsed.seconds === 0 && elapsed.microseconds <= 500_000;
  } else if (burst4sOpcodes.has(opcode)) {
    active = elapsed.seconds <= 4;
  }
  if (!active) return false;
  return Buffer.from(last.payload).equals(Buffer.from(payload));
}

const e86EvidenceBytes = readDependency(expectedDependencies.e86.evidence, 'dependency_e86_evidence');
const e86FramingBytes = readDependency(expectedDependencies.e86.framing, 'dependency_e86_framing');
const e86SchemaBytes = readDependency(expectedDependencies.e86.schema, 'dependency_e86_schema');
const e85EvidenceBytes = readDependency(expectedDependencies.e85.evidence, 'dependency_e85_evidence');
const e85RegistryBytes = readDependency(expectedDependencies.e85.registry, 'dependency_e85_registry');
const framing = JSON.parse(e86FramingBytes.toString('utf8'));
const schema = JSON.parse(e86SchemaBytes.toString('utf8'));
const registry = JSON.parse(e85RegistryBytes.toString('utf8'));

assert('e86_constructor_count_40', schema.constructors.length === 40, `${schema.constructors.length}`);
assert('e86_payload_schema_count_8', Object.keys(schema.payloadSchemas).length === 8, Object.keys(schema.payloadSchemas).length);
assert('e85_process_count_three', Object.keys(registry.processes).length === 3, Object.keys(registry.processes).join(','));
assert('e86_wire_header_bytes_8', schema.wire.headerBytes === 8, schema.wire.headerBytes);
assert('e86_service_domain_4_504', framing.model.domainModel.serviceQueue.minLengthField === 4
  && framing.model.domainModel.serviceQueue.maxLengthField === 504, JSON.stringify(framing.model.domainModel.serviceQueue));
assert('e86_netd2_domain_4_508', framing.model.domainModel.netd2Streaming.minLengthField === 4
  && framing.model.domainModel.netd2Streaming.maxLengthField === 508, JSON.stringify(framing.model.domainModel.netd2Streaming));

const binaryIdentity = remoteBinarySha1.map(([relativePath, expectedSha1]) => {
  const filePath = path.join(serverRoot, relativePath);
  assert(`local_binary_exists_${relativePath.replaceAll('/', '_')}`, fs.existsSync(filePath), filePath);
  const actualSha1 = sha1(fs.readFileSync(filePath));
  assert(
    `remote_local_sha1_match_${relativePath.replaceAll('/', '_')}`,
    actualSha1 === expectedSha1,
    actualSha1,
  );
  return {
    relativePath,
    remoteSha1: expectedSha1,
    localSha1: actualSha1,
    match: actualSha1 === expectedSha1,
  };
});

const remoteInventory = {
  schemaVersion: 1,
  round,
  provenance: 'SSH CLI read-only snapshot; no VMware GUI',
  snapshotAtUtc: '2026-12-17T20:05:09Z',
  host: {
    hostname: 'test.gayax.com',
    address: '192.168.150.128',
    operatingSystem: 'Red Hat Linux release 7.3 (Valhalla)',
    kernel: 'Linux 2.4.18-3bigmem #1 SMP Thu Apr 18 07:17:10 EDT 2002 i686',
  },
  gameProcesses: [],
  listeners: [
    { protocol: 'tcp', endpoint: '0.0.0.0:32768', process: 'rpc.statd' },
    { protocol: 'tcp', endpoint: '0.0.0.0:3306', process: 'mysqld' },
    { protocol: 'tcp', endpoint: '0.0.0.0:111', process: 'portmap' },
    { protocol: 'tcp', endpoint: '0.0.0.0:22', process: 'sshd' },
    { protocol: 'tcp', endpoint: '127.0.0.1:25', process: 'sendmail' },
  ],
  targetPorts: {
    expected: [36000, 37000, 38000, 44000, 45000, 46000, 46001, 48000, 48399],
    observedListening: [],
  },
  captureTools: {
    tcpdump: '/usr/sbin/tcpdump',
    strace: '/usr/bin/strace',
    gdb: '/usr/bin/gdb',
    nmap: '/usr/bin/nmap',
    dumpcap: null,
    tshark: null,
    socat: null,
    nc: null,
    sha1sum: '/usr/bin/sha1sum',
    md5sum: '/usr/bin/md5sum',
    sha256sum: null,
  },
  captureFilesUnderHome: [],
  binaryIdentity,
  liveCaptureGate: {
    attempted: false,
    captured: false,
    reason: 'No accountd/gamed/zoned/mux/netd2 process or target public port is running; starting services would mutate the read-only original server.',
    requiredEnvironment: 'isolated cloned server plus authorized test client and test account',
  },
};

const streamSeeds = {
  'account-netd2': 0x1234_5678,
  'zone-netd2': 0x0bad_f00d,
};

const streams = Object.entries(streamSeeds).map(([id, seed]) => {
  const block = buildHandshakeBlock(id, seed);
  const verification = verifyHandshakeBlock(block);
  const key = generateKey(seed);
  assert(`handshake_${id}_length_128`, block.length === 128, block.length);
  assert(`handshake_${id}_verifies`, verification.ok && verification.seed === seed, JSON.stringify(verification));
  assert(`handshake_${id}_sentinel`, ((block.readUInt32LE(8) ^ block.readUInt32LE(124)) >>> 0) === 0x0036_5794, '0x00365794');
  return {
    id,
    seed: `0x${seed.toString(16).padStart(8, '0')}`,
    seedValue: seed >>> 0,
    block,
    blockSha256: sha256(block),
    sentinel: `0x${block.readUInt32LE(124).toString(16).padStart(8, '0')}`,
    key,
  };
});
const streamMap = new Map(streams.map((stream) => [stream.id, stream]));

const seedZeroKey = generateKey(0);
assert(
  'seed_zero_words_all_7fffffff',
  seedZeroKey.words.every((word) => word === 0x7fff_ffff),
  seedZeroKey.words.slice(0, 4).map((word) => `0x${word.toString(16)}`).join(','),
);
assert(
  'seed_zero_bytes_le',
  seedZeroKey.bytes.subarray(0, 8).equals(Buffer.from('ffffff7fffffff7f', 'hex')),
  seedZeroKey.bytes.subarray(0, 8).toString('hex'),
);
const knownKey = streamMap.get('account-netd2').key;
assert(
  'park_miller_known_words',
  knownKey.words.slice(0, 4).join(',') === [
    0x2a18_e99e,
    0x4991_99a9,
    0x75ff_4bfa,
    0x4bd5_469b,
  ].join(','),
  knownKey.words.slice(0, 4).map((word) => `0x${word.toString(16)}`).join(','),
);
assert(
  'park_miller_known_first16_bytes',
  knownKey.bytes.subarray(0, 16).toString('hex') === '9ee9182aa9999149fa4bff759b46d54b',
  knownKey.bytes.subarray(0, 16).toString('hex'),
);

const handshakeArtifact = {
  schemaVersion: 1,
  round,
  provenance: 'synthetic-from-e86-handshake-contract',
  layout: {
    prefixBytes: 8,
    seedOffset: 8,
    seedBytes: 4,
    tailOffset: 12,
    tailBytes: 112,
    sentinelOffset: 124,
    sentinelBytes: 4,
    sentinelXor: '0x00365794',
    note: '8+4+112+4=128 bytes; E86 report wording of a 124-byte tail cannot fit the 128-byte block and is normalized here without changing seed, sentinel, or key derivation.',
  },
  streams: streams.map((stream) => ({
    id: stream.id,
    seed: stream.seed,
    seedProvenance: stream.id === 'account-netd2'
      ? 'e86-documented-sample-seed'
      : 'synthetic-second-stream-seed',
    sentinel: stream.sentinel,
    blockBytes: stream.block.length,
    blockSha256: stream.blockSha256,
    blockHex: stream.block.toString('hex'),
    keyBytes: stream.key.bytes.length,
    keySha256: sha256(stream.key.bytes),
    firstFourWords: stream.key.words.slice(0, 4).map((word) => `0x${word.toString(16).padStart(8, '0')}`),
    first16BytesHex: stream.key.bytes.subarray(0, 16).toString('hex'),
  })),
  seedZeroContractVector: {
    seed: '0x00000000',
    firstFourWords: seedZeroKey.words.slice(0, 4).map((word) => `0x${word.toString(16).padStart(8, '0')}`),
    first8BytesHex: seedZeroKey.bytes.subarray(0, 8).toString('hex'),
    keySha256: sha256(seedZeroKey.bytes),
  },
};

function schemaPayload(schemaName, values = {}) {
  const payloadSchema = schema.payloadSchemas[schemaName];
  if (!payloadSchema) throw new Error(`unknown payload schema ${schemaName}`);
  const knownFieldNames = new Set(payloadSchema.fields.map((field) => field.name));
  for (const fieldName of Object.keys(values)) {
    if (!knownFieldNames.has(fieldName)) {
      throw new Error(`unknown field ${schemaName}.${fieldName}`);
    }
  }
  const payload = Buffer.alloc(payloadSchema.size);
  for (const field of payloadSchema.fields) {
    if (!Object.hasOwn(values, field.name)) continue;
    const value = values[field.name];
    if (field.type === 'u8') {
      payload.writeUInt8(value & 0xff, field.offset);
    } else if (field.type === 'u16le') {
      payload.writeUInt16LE(value & 0xffff, field.offset);
    } else if (field.type === 'u32le') {
      payload.writeUInt32LE(value >>> 0, field.offset);
    } else if (field.type === 'f32le') {
      payload.writeFloatLE(Number(value), field.offset);
    } else if (field.type === 'bytes') {
      if (typeof value === 'string') {
        writeFixedString(payload, field.offset, value, field.size);
      } else if (Buffer.isBuffer(value)) {
        value.copy(payload, field.offset, 0, Math.min(value.length, field.size));
      }
    } else if (field.type === 'u32le[32]' || field.type === 'u32le[3]') {
      for (let index = 0; index < value.length && index * 4 < field.size; index += 1) {
        payload.writeUInt32LE(value[index] >>> 0, field.offset + index * 4);
      }
    } else if (field.type === 'u16le[5]') {
      for (let index = 0; index < value.length && index * 2 < field.size; index += 1) {
        payload.writeUInt16LE(value[index] & 0xffff, field.offset + index * 2);
      }
    } else if (field.type === 'i16le[80]') {
      for (let index = 0; index < value.length && index * 2 < field.size; index += 1) {
        payload.writeInt16LE(value[index], field.offset + index * 2);
      }
    }
  }
  return payload;
}

function buildDynamicMessagePayload(text, param3 = 0x1122_3344, param4 = 0x55aa) {
  const textBytes = Buffer.from(text, 'ascii');
  const payload = Buffer.alloc(textBytes.length + 10);
  payload.writeUInt16LE(textBytes.length, 0);
  payload.writeUInt32LE(param3 >>> 0, 4);
  payload.writeUInt16LE(param4 & 0xffff, 8);
  textBytes.copy(payload, 10);
  return payload;
}

const rawCredentialSentinels = {
  username: ['capture', 'user'].join('_'),
  password: ['capture', 'password'].join('_'),
};

function buildRawLoginPayload() {
  const payload = Buffer.alloc(116);
  writeFixedString(payload, 0, rawCredentialSentinels.username, 24);
  writeFixedString(payload, 24, rawCredentialSentinels.password, 24);
  payload.writeUInt32LE(0xc633_6407, 112);
  return payload;
}

function sanitizeLoginPayload(payload, identity) {
  const sanitized = Buffer.from(payload);
  writeFixedString(sanitized, 0, identity.username, 24);
  writeFixedString(sanitized, 24, identity.password, 24);
  sanitized.writeUInt32LE(0x0100_007f, 112);
  return {
    payload: sanitized,
    redactions: [
      { name: 'username', packetOffset: 8, payloadOffset: 0, size: 24, policy: 'deterministic-fixture-value' },
      { name: 'password', packetOffset: 32, payloadOffset: 24, size: 24, policy: 'deterministic-fixture-value' },
      { name: 'clientIPv4', packetOffset: 120, payloadOffset: 112, size: 4, policy: 'loopback-fixture-value' },
    ],
  };
}

const fixtureIdentity = {
  username: 'fixture_account',
  password: 'fixture_password',
  characterName: 'fixture_hero',
  alternateName: 'fixture_alt',
  serverName: 'fixture-server',
};

const rawLoginPayload = buildRawLoginPayload();
const sanitizedLogin = sanitizeLoginPayload(rawLoginPayload, fixtureIdentity);
assert(
  'sanitizer_removes_raw_username',
  !sanitizedLogin.payload.includes(Buffer.from(rawCredentialSentinels.username, 'ascii')),
  'raw username absent',
);
assert(
  'sanitizer_removes_raw_password',
  !sanitizedLogin.payload.includes(Buffer.from(rawCredentialSentinels.password, 'ascii')),
  'raw password absent',
);
assert(
  'sanitizer_inserts_fixture_identity',
  sanitizedLogin.payload.includes(Buffer.from('fixture_account', 'ascii'))
    && sanitizedLogin.payload.includes(Buffer.from('fixture_password', 'ascii')),
  'fixture identity present',
);
assert(
  'sanitizer_records_three_redactions',
  sanitizedLogin.redactions.length === 3,
  sanitizedLogin.redactions.map((entry) => entry.name).join(','),
);
assert(
  'sanitizer_loopback_ipv4_bytes',
  sanitizedLogin.payload.subarray(112, 116).equals(Buffer.from([127, 0, 0, 1])),
  sanitizedLogin.payload.subarray(112, 116).toString('hex'),
);
assert(
  'sanitizer_replaces_raw_ipv4',
  rawLoginPayload.readUInt32LE(112) !== sanitizedLogin.payload.readUInt32LE(112),
  `0x${rawLoginPayload.readUInt32LE(112).toString(16)} -> 0x${sanitizedLogin.payload.readUInt32LE(112).toString(16)}`,
);

function buildCreateCharRequestPayload() {
  const payload = Buffer.alloc(80);
  payload.writeUInt32LE(1, 0);
  writeFixedString(payload, 0x19, fixtureIdentity.characterName, 24);
  writeFixedString(payload, 0x31, fixtureIdentity.alternateName, 24);
  payload.writeUInt32LE(1, 0x4c);
  return payload;
}

function buildDeleteCharRequestPayload() {
  const payload = Buffer.alloc(12);
  payload.writeUInt32LE(1, 0);
  payload.writeUInt32LE(3, 4);
  payload.writeUInt16LE(0, 8);
  return payload;
}

function buildEnterZoneRequestPayload() {
  const payload = Buffer.alloc(76);
  payload.writeUInt32LE(2, 0);
  payload.writeUInt16LE(1, 4);
  payload.writeUInt32LE(0x0100_007f, 8);
  const certification = Buffer.alloc(64);
  for (let index = 0; index < certification.length; index += 1) {
    certification[index] = (0x5a + index * 17) & 0xff;
  }
  certification.copy(payload, 12);
  return payload;
}

function buildEnterZoneDispatchPayload() {
  const payload = Buffer.alloc(84);
  payload.writeUInt32LE(1, 0);
  payload.writeUInt32LE(2, 4);
  writeFixedString(payload, 8, fixtureIdentity.characterName, 24);
  return payload;
}

function buildMoveServerPayload() {
  const payload = Buffer.alloc(32);
  payload.writeUInt32LE(2, 0);
  payload.writeUInt8(0, 4);
  payload.writeUInt8(1, 5);
  writeFixedString(payload, 6, fixtureIdentity.serverName, 24);
  return payload;
}

function buildCharListPayload() {
  return schemaPayload('DoCharList2', {
    uid: 1,
    charId: 2,
    name: fixtureIdentity.characterName,
    zoneId: 399,
    lookcode: Array.from({ length: 32 }, (_, index) => 5000 + index),
    position3: [123, 0, 456],
  });
}

function buildSpawnPayload() {
  return schemaPayload('DoZoneSpawn98', {
    spawnId: 2,
    name: fixtureIdentity.characterName,
    lookcode: Array.from({ length: 32 }, (_, index) => 6000 + index),
  });
}

function buildMovePayload({ x, z }) {
  return schemaPayload('DoChangeVector', {
    spawnId: 2,
    x,
    y: 0,
    z,
    headingOrSpeed: 12.5,
    raw14: 0,
    raw18: 0,
  });
}

function buildEnterZoneResponsePayload() {
  return schemaPayload('DoEnterZone', {
    zoneId: 399,
    spawnId: 2,
    nameLength: fixtureIdentity.characterName.length,
    name: fixtureIdentity.characterName,
    resultOrError: 0,
    time: 0x6500_0000,
    zoneIdTail: 399,
  });
}

function buildAndReplayFrame({
  sequence,
  stage,
  direction,
  channel,
  streamId = null,
  process,
  symbol = null,
  route = null,
  opcode,
  timecode,
  payload,
  fields = {},
  redactions = [],
}) {
  const wire = buildWireFromPayload({ opcode, timecode, payload });
  const maxLengthField = channel === 'netd2-public' ? 508 : 504;
  const parsed = safeParseWire(wire, { minLengthField: 4, maxLengthField });
  assert(`frame_${sequence}_wire_valid`, parsed.ok, JSON.stringify(parsed));
  let transport;
  if (channel === 'netd2-public') {
    assert(`frame_${sequence}_stream`, streamMap.has(streamId), String(streamId));
    const key = streamMap.get(streamId).key.bytes;
    transport = xorFromKeyReset(wire, key);
  } else {
    assert(`frame_${sequence}_route`, Number.isInteger(route), String(route));
    transport = Buffer.concat([u32le(route), wire]);
  }
  const frame = {
    recordType: 'frame',
    sequence,
    stage,
    direction,
    channel,
    streamId,
    process,
    symbol,
    route,
    opcode: `0x${opcode.toString(16).padStart(4, '0')}`,
    timecode: `0x${timecode.toString(16).padStart(4, '0')}`,
    lengthField: parsed.length,
    payloadBytes: parsed.payload.length,
    wireBytes: parsed.wireBytes,
    transportBytes: transport.length,
    wireSha256: sha256(wire),
    transportSha256: sha256(transport),
    wireHex: wire.toString('hex'),
    transportHex: transport.toString('hex'),
    redactions,
    fields,
  };
  return frame;
}

const sessionFrames = [];
let nextSequence = 1;

function addSessionFrame(spec) {
  const frame = buildAndReplayFrame({ sequence: nextSequence, ...spec });
  nextSequence += 1;
  sessionFrames.push(frame);
  return frame;
}

addSessionFrame({
  stage: 'login',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoUpLogin',
  opcode: 0x8022,
  timecode: 0x4001,
  payload: sanitizedLogin.payload,
  fields: {
    account: fixtureIdentity.username,
    password: '<deterministic-fixture-value>',
    clientIPv4: '127.0.0.1',
    lengthBasis: 'observed-field-extent',
  },
  redactions: sanitizedLogin.redactions,
});
addSessionFrame({
  stage: 'login',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoValidateLogin',
  opcode: 0x0033,
  timecode: 0x4002,
  payload: Buffer.alloc(80),
  fields: { payloadPolicy: 'schema-size-known-fields-unnamed-zero' },
});
addSessionFrame({
  stage: 'login',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoLoginBoard',
  opcode: 0xa010,
  timecode: 0x4003,
  payload: Buffer.alloc(500),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'login',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoEndOfLoginBoard',
  opcode: 0xa011,
  timecode: 0x4004,
  payload: Buffer.alloc(2),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'login',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoUpGetServerList99',
  opcode: 0x8023,
  timecode: 0x4005,
  payload: u32le(1),
  fields: { uid: 1 },
});
addSessionFrame({
  stage: 'login',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoServerList99',
  opcode: 0x01b4,
  timecode: 0x4006,
  payload: Buffer.alloc(306),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'login',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'account-netd2',
  process: 'accountd',
  symbol: 'DoEndOfServerList',
  opcode: 0x0035,
  timecode: 0x4007,
  payload: Buffer.alloc(500),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});

addSessionFrame({
  stage: 'character',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpGetCharList2',
  opcode: 0x8024,
  timecode: 0x4008,
  payload: (() => {
    const payload = Buffer.alloc(12);
    payload.writeUInt32LE(1, 0);
    payload.writeUInt32LE(0, 8);
    return payload;
  })(),
  fields: { uid: 1, rawArgument: 0 },
});
addSessionFrame({
  stage: 'character',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoCharList2',
  opcode: 0x00fa,
  timecode: 0x4009,
  payload: buildCharListPayload(),
  fields: { uid: 1, charId: 2, name: fixtureIdentity.characterName, zoneId: 399 },
});
addSessionFrame({
  stage: 'character',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoEndOfCharList',
  opcode: 0x0037,
  timecode: 0x400a,
  payload: Buffer.alloc(8),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'character',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpCreateChar',
  opcode: 0x8025,
  timecode: 0x400b,
  payload: buildCreateCharRequestPayload(),
  fields: {
    uid: 1,
    name: fixtureIdentity.characterName,
    alternateName: fixtureIdentity.alternateName,
    nameLanguageField: 1,
  },
});
addSessionFrame({
  stage: 'character',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoCreateChar',
  opcode: 0x0038,
  timecode: 0x400c,
  payload: schemaPayload('DoCreateChar', { uid: 1, charId: 2, resultOrError: 0 }),
  fields: { uid: 1, charId: 2, resultOrError: 0 },
});
addSessionFrame({
  stage: 'character',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpDeleteChar',
  opcode: 0x8026,
  timecode: 0x400d,
  payload: buildDeleteCharRequestPayload(),
  fields: { uid: 1, charId: 3, guildFlag: 0 },
});
addSessionFrame({
  stage: 'character',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoDeleteChar',
  opcode: 0x0039,
  timecode: 0x400e,
  payload: schemaPayload('DoDeleteChar', { uid: 1, charId: 3, resultOrError: 0 }),
  fields: { uid: 1, charId: 3, resultOrError: 0 },
});

addSessionFrame({
  stage: 'enter-zone',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpEnterZone2',
  opcode: 0x8066,
  timecode: 0x400f,
  payload: buildEnterZoneRequestPayload(),
  fields: {
    charId: 2,
    languageId: 1,
    clientIPv4: '127.0.0.1',
    certificationBytes: 64,
    certificationPolicy: 'deterministic-nonsecret-fixture',
  },
  redactions: [
    { name: 'certification', packetOffset: 20, payloadOffset: 12, size: 64, policy: 'deterministic-nonsecret-fixture' },
  ],
});
addSessionFrame({
  stage: 'enter-zone',
  direction: 'service-to-service',
  channel: 'mux-internal',
  process: 'gamed',
  symbol: 'GDoUpEnterZone',
  route: 0x0000_0001,
  opcode: 0xa003,
  timecode: 0x4010,
  payload: buildEnterZoneDispatchPayload(),
  fields: {
    uid: 1,
    charId: 2,
    name: fixtureIdentity.characterName,
    payloadPolicy: 'known-prefix-fields-rest-zero',
  },
});
addSessionFrame({
  stage: 'enter-zone',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoEnterZone',
  opcode: 0x0004,
  timecode: 0x4011,
  payload: buildEnterZoneResponsePayload(),
  fields: {
    zoneId: 399,
    spawnId: 2,
    name: fixtureIdentity.characterName,
    resultOrError: 0,
    zoneIdTail: 399,
  },
});
addSessionFrame({
  stage: 'enter-zone',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoZoneSpawn98',
  opcode: 0x01b1,
  timecode: 0x4012,
  payload: buildSpawnPayload(),
  fields: {
    spawnId: 2,
    name: fixtureIdentity.characterName,
    lookcodeCount: 32,
    payloadPolicy: 'schema-fields-set-unnamed-raw-zero',
  },
});

addSessionFrame({
  stage: 'movement',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpChangeVector',
  opcode: 0x8005,
  timecode: 0x4013,
  payload: buildMovePayload({ x: 123.5, z: 456.25 }),
  fields: { spawnId: 2, x: 123.5, y: 0, z: 456.25, headingOrSpeed: 12.5 },
});
addSessionFrame({
  stage: 'movement',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoChangeVector',
  opcode: 0x0007,
  timecode: 0x4014,
  payload: buildMovePayload({ x: 124.25, z: 456.25 }),
  fields: { spawnId: 2, x: 124.25, y: 0, z: 456.25, headingOrSpeed: 12.5 },
});

addSessionFrame({
  stage: 'combat',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpStartAttack',
  opcode: 0x8006,
  timecode: 0x4015,
  payload: Buffer.alloc(0),
  fields: { payloadPolicy: 'handler-has-no-additional-field-reads' },
});
addSessionFrame({
  stage: 'combat',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoBattleActionHead',
  opcode: 0x00f1,
  timecode: 0x4016,
  payload: Buffer.alloc(8),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'combat',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoBattleActionBody',
  opcode: 0x00f2,
  timecode: 0x4017,
  payload: Buffer.alloc(20),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'combat',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoBattleAction',
  opcode: 0x000e,
  timecode: 0x4018,
  payload: Buffer.alloc(16),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'combat',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpStartCast',
  opcode: 0x8007,
  timecode: 0x4019,
  payload: Buffer.from([0, 0, 0x69, 0x10]),
  fields: { artId: 0x1069, leadingWordPolicy: 'zero-fixture-placeholder' },
});
addSessionFrame({
  stage: 'combat',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoActivateCast',
  opcode: 0x00b2,
  timecode: 0x401a,
  payload: Buffer.alloc(2),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'combat',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoDeactivateCast',
  opcode: 0x00b1,
  timecode: 0x401b,
  payload: Buffer.alloc(4),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});

addSessionFrame({
  stage: 'zone-change',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpReplyPopUp',
  opcode: 0x8345,
  timecode: 0x401c,
  payload: Buffer.from([2, 0, 1, 0]),
  fields: { kind: 2, argument: 1 },
});
addSessionFrame({
  stage: 'zone-change',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'gamed',
  symbol: 'DoUpMoveServer',
  opcode: 0xa099,
  timecode: 0x401d,
  payload: buildMoveServerPayload(),
  fields: {
    charId: 2,
    flags: 0,
    serverIndex: 1,
    serverName: fixtureIdentity.serverName,
  },
});
addSessionFrame({
  stage: 'zone-change',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'gamed',
  symbol: 'DoMoveServer',
  opcode: 0xa09a,
  timecode: 0x401e,
  payload: Buffer.alloc(32),
  fields: { payloadPolicy: 'constructor-size-known-no-field-names' },
});
addSessionFrame({
  stage: 'zone-change',
  direction: 'server-to-client',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoMsgString',
  opcode: 0x00ca,
  timecode: 0x401f,
  payload: buildDynamicMessagePayload('fixture-message'),
  fields: {
    characters: 'fixture-message',
    param3: 0x1122_3344,
    param4: 0x55aa,
  },
});
addSessionFrame({
  stage: 'teardown',
  direction: 'client-to-server',
  channel: 'netd2-public',
  streamId: 'zone-netd2',
  process: 'zoned',
  symbol: 'DoUpDisconnect',
  opcode: 0x8028,
  timecode: 0x4020,
  payload: Buffer.alloc(8),
  fields: { zoneIdOrRaw0: 0, forcedFlag: 0 },
});
addSessionFrame({
  stage: 'teardown',
  direction: 'server-to-client',
  channel: 'mux-internal',
  process: 'mux',
  symbol: 'muxRouteError',
  route: 0x0000_1234,
  opcode: 0x8028,
  timecode: 0,
  payload: Buffer.alloc(8),
  fields: {
    echoRoute: 0x0000_1234,
    payloadDword0: 0,
    payloadDword1: 'zero-placeholder-for-not-explicitly-written',
  },
});
addSessionFrame({
  stage: 'teardown',
  direction: 'server-to-client',
  channel: 'mux2-internal',
  process: 'mux2',
  symbol: 'netd2RouteError',
  route: 0x0000_0005,
  opcode: 0x8028,
  timecode: 0,
  payload: (() => {
    const payload = Buffer.alloc(8);
    payload.writeUInt32LE(0x0102_0304, 0);
    payload.writeUInt8(1, 4);
    return payload;
  })(),
  fields: {
    token: 0x0102_0304,
    status: 1,
    trailingBytes: 'zero-placeholder-for-not-explicitly-written',
  },
});

const captureHeader = {
  recordType: 'header',
  schemaVersion: 1,
  round,
  captureId: 'e92-offline-sanitized-session-v1',
  provenance: 'synthetic-derived-from-e85-e86-static-contracts',
  syntheticOnly: true,
  liveCapture: false,
  streamIds: Object.keys(streamSeeds),
  warning: 'This is a replay and sanitization fixture, not captured original traffic.',
};

const sessionCaptureText = `${[
  jsonLine(captureHeader),
  ...sessionFrames.map((frame) => jsonLine(frame)),
].join('\n')}\n`;

const constructorExamples = {
  DoEnterZone: buildEnterZoneResponsePayload(),
  DoZoneSpawn98: buildSpawnPayload(),
  DoChangeVector: buildMovePayload({ x: 123.5, z: 456.25 }),
  DoCreateChar: schemaPayload('DoCreateChar', { uid: 1, charId: 2, resultOrError: 0 }),
  DoDeleteChar: schemaPayload('DoDeleteChar', { uid: 1, charId: 3, resultOrError: 0 }),
  DoNotifySelfLevelUp: schemaPayload('DoNotifySelfLevelUp', {
    leadingWord: 1,
    levelTableOrStats: Array.from({ length: 80 }, () => 0),
    trailingB4: [1, 2, 3, 4, 5],
  }),
  DoUpdateSkillPointExp: schemaPayload('DoUpdateSkillPointExp', {
    raw00: 1,
    raw02: 2,
    raw04: 3,
    raw08: 4,
    raw0c: 5,
    raw10: 6,
  }),
  DoCharList2: buildCharListPayload(),
};

const constructorFrames = schema.constructors.map((constructor, index) => {
  const opcode = Number.parseInt(constructor.opcode, 16);
  let payload;
  let fields = { payloadPolicy: 'zero-fixture-no-schema-names' };
  if (constructor.symbol === 'DoMsgString') {
    payload = buildDynamicMessagePayload('fixture');
    fields = { characters: 'fixture', dynamicHeaderRule: 'strlen+0x0e' };
  } else if (constructor.symbol === 'DoMsgString2') {
    payload = Buffer.alloc(18);
    payload.writeUInt16LE(8, 6);
    fields = {
      fixtureStringLengthField: 8,
      dynamicHeaderRule: 'u16(buffer+0x0e)+0x0e',
      payloadPolicy: 'zero-fixture-layout-unnamed',
    };
  } else if (constructor.headerMode === 'fixed') {
    payload = constructorExamples[constructor.symbol]
      ? Buffer.from(constructorExamples[constructor.symbol])
      : Buffer.alloc(constructor.payloadBytes);
    if (constructorExamples[constructor.symbol]) {
      fields = { payloadPolicy: 'e86-schema-known-fields-set-raw-remainder-zero' };
    }
  } else {
    payload = Buffer.alloc(18);
  }
  const channel = constructor.process === 'accountd' ? 'mux2-internal' : 'mux-internal';
  return buildAndReplayFrame({
    sequence: index + 1,
    stage: 'constructor-corpus',
    direction: 'server-to-client',
    channel,
    process: constructor.process,
    symbol: constructor.symbol,
    route: 0x0000_0100 + index,
    opcode,
    timecode: 0x5000 + index,
    payload,
    fields: {
      ...fields,
      constructorAddress: constructor.address,
      constructorHeaderMode: constructor.headerMode,
    },
  });
});
const constructorCaptureHeader = {
  recordType: 'header',
  schemaVersion: 1,
  round,
  captureId: 'e92-offline-constructor-corpus-v1',
  provenance: 'synthetic-from-e86-constructor-schema',
  syntheticOnly: true,
  liveCapture: false,
  constructorCount: schema.constructors.length,
  warning: 'Structural replay corpus derived from E86 schema, not captured original traffic.',
};
const constructorCaptureText = `${[
  jsonLine(constructorCaptureHeader),
  ...constructorFrames.map((frame) => jsonLine(frame)),
].join('\n')}\n`;

function replayFrames(frames, keyByStream, capturedHeaders) {
  const results = [];
  const stageCounts = {};
  const directionCounts = {};
  const channelCounts = {};
  const opcodeSet = new Set();
  let failures = 0;
  for (const frame of frames) {
    assert(`replay_${capturedHeaders}_${frame.sequence}_synthetic`, frame.recordType === 'frame', frame.recordType);
    const wireBytes = Buffer.from(frame.wireHex, 'hex');
    const transportBytes = Buffer.from(frame.transportHex, 'hex');
    let parsed;
    let rebuilt;
    if (frame.channel === 'netd2-public') {
      const key = keyByStream.get(frame.streamId);
      assert(`replay_${capturedHeaders}_${frame.sequence}_key`, Boolean(key), String(frame.streamId));
      const decoded = decodePublicStreamSafe(transportBytes, key.key.bytes);
      parsed = decoded.ok ? decoded.parsed : { ok: false, reason: decoded.reason };
      if (decoded.ok) {
        rebuilt = Buffer.concat([u32le(0), decoded.wire]).subarray(4);
        assert(`replay_${capturedHeaders}_${frame.sequence}_wire_hex`, decoded.wire.equals(wireBytes), 'wire match');
      }
    } else {
      const result = safeParseRouteRecord(transportBytes);
      parsed = result.ok ? result : { ok: false, reason: result.reason };
      if (result.ok) {
        assert(`replay_${capturedHeaders}_${frame.sequence}_route`, result.route === (frame.route >>> 0), `${result.route}`);
        rebuilt = Buffer.from(wireBytes);
        assert(
          `replay_${capturedHeaders}_${frame.sequence}_reencode`,
          Buffer.concat([u32le(result.route), rebuilt]).equals(transportBytes),
          'transport re-encode match',
        );
      }
    }
    const ok = parsed.ok
      && parsed.opcode === Number.parseInt(frame.opcode, 16)
      && parsed.timecode === Number.parseInt(frame.timecode, 16)
      && parsed.length === frame.lengthField
      && parsed.payload.length === frame.payloadBytes
      && parsed.wireBytes === frame.wireBytes
      && transportBytes.length === frame.transportBytes;
    if (!ok) failures += 1;
    stageCounts[frame.stage] = (stageCounts[frame.stage] ?? 0) + 1;
    directionCounts[frame.direction] = (directionCounts[frame.direction] ?? 0) + 1;
    channelCounts[frame.channel] = (channelCounts[frame.channel] ?? 0) + 1;
    opcodeSet.add(frame.opcode);
    results.push({
      sequence: frame.sequence,
      stage: frame.stage,
      opcode: frame.opcode,
      channel: frame.channel,
      transportBytes: frame.transportBytes,
      payloadBytes: frame.payloadBytes,
      redactions: frame.redactions.length,
      ok,
    });
  }
  return {
    frameCount: frames.length,
    failures,
    acceptedOpcodes: [...opcodeSet].sort(),
    stageCounts,
    directionCounts,
    channelCounts,
    frames: results,
  };
}

const capturedHeaders = new Map();
const sessionHeader = JSON.parse(sessionCaptureText.split('\n')[0]);
const constructorHeader = JSON.parse(constructorCaptureText.split('\n')[0]);
assert('session_header_synthetic_only', sessionHeader.syntheticOnly === true && sessionHeader.liveCapture === false, 'synthetic');
assert('constructor_header_synthetic_only', constructorHeader.syntheticOnly === true && constructorHeader.liveCapture === false, 'synthetic');
assert(
  'session_header_no_raw_credentials',
  !sessionCaptureText.includes(rawCredentialSentinels.username)
    && !sessionCaptureText.includes(rawCredentialSentinels.password),
  'raw fixture inputs absent',
);
assert('session_header_expected_streams', sessionHeader.streamIds.join(',') === 'account-netd2,zone-netd2', sessionHeader.streamIds.join(','));

const sessionReplay = replayFrames(sessionFrames, streamMap, 'session');
const constructorReplay = replayFrames(constructorFrames, streamMap, 'constructors');
assert('session_replay_all_frames', sessionReplay.failures === 0, `${sessionReplay.frameCount} frames`);
assert('constructor_replay_all_frames', constructorReplay.failures === 0, `${constructorReplay.frameCount} frames`);
assert('constructor_replay_count_40', constructorFrames.length === 40, constructorFrames.length);
assert('constructor_replay_unique_opcodes', new Set(constructorFrames.map((frame) => frame.opcode)).size === 40, '40 unique');

const requiredStages = ['login', 'character', 'enter-zone', 'movement', 'combat', 'zone-change', 'teardown'];
for (const stage of requiredStages) {
  assert(`session_stage_${stage}`, (sessionReplay.stageCounts[stage] ?? 0) >= 2, sessionReplay.stageCounts[stage] ?? 0);
}
const sessionOpcodes = new Set(sessionFrames.map((frame) => frame.opcode));
for (const opcode of ['0x8022', '0x0033', '0x8024', '0x00fa', '0x8025', '0x0038', '0x8026', '0x0039', '0x8066', '0x0004', '0x01b1', '0x8005', '0x0007', '0x8006', '0x8007', '0xa099', '0x8028', '0x00ca']) {
  assert(`session_contains_opcode_${opcode}`, sessionOpcodes.has(opcode), opcode);
}

const accountKey = streamMap.get('account-netd2').key;
const zoneKey = streamMap.get('zone-netd2').key;
const loginTransport = Buffer.from(sessionFrames[0].transportHex, 'hex');
const resyncStream = Buffer.concat([Buffer.from([0xde, 0xad, 0xbe]), loginTransport]);
const resyncResult = decodePublicStreamSafe(resyncStream, accountKey.bytes);
assert('capture_resync_recovers_shift_3', resyncResult.ok && resyncResult.shift === 3, JSON.stringify({
  ok: resyncResult.ok,
  shift: resyncResult.shift,
  reason: resyncResult.reason,
}));
assert(
  'capture_resync_wire_matches',
  resyncResult.ok && resyncResult.wire.equals(Buffer.from(sessionFrames[0].wireHex, 'hex')),
  'wire match',
);
assert(
  'public_stream_key_isolation',
  Buffer.from(sessionFrames[7].transportHex, 'hex').readUInt16LE(0) !== 0xb38c,
  'encrypted transport',
);
assert(
  'public_stream_wrong_key_rejected',
  !decodePublicStreamSafe(Buffer.from(sessionFrames[7].transportHex, 'hex'), accountKey.bytes).ok,
  'wrong key rejected',
);
assert(
  'public_stream_right_key_replay',
  decodePublicStreamSafe(Buffer.from(sessionFrames[7].transportHex, 'hex'), zoneKey.bytes).ok,
  'right key accepted',
);

function buildMuxErrorRecord(route) {
  const payload = Buffer.alloc(8);
  payload.writeUInt32LE(0, 0);
  return Buffer.concat([u32le(route), buildWireFromPayload({ opcode: 0x8028, payload })]);
}

function buildNetd2ErrorRecord(route, token) {
  const payload = Buffer.alloc(8);
  payload.writeUInt32LE(token >>> 0, 0);
  payload.writeUInt8(1, 4);
  return Buffer.concat([u32le(route), buildWireFromPayload({ opcode: 0x8028, payload })]);
}

const routeTests = {
  broadcastAll: routeDecision(0),
  exact: routeDecision(0x0000_1234),
  broadcastExcept: routeDecision(0x8000_0007),
  mux2Child: `0x${mux2ChildRoute(0x0000_002a, 5).toString(16).padStart(8, '0')}`,
  mux2SelectedFd: mux2SelectChild(0x0000_052a),
  muxErrorBytes: buildMuxErrorRecord(0x0000_1234).length,
  netd2ErrorBytes: buildNetd2ErrorRecord(5, 0x0102_0304).length,
};
assert('route_zero_broadcast_all', routeTests.broadcastAll.kind === 'broadcast_all', JSON.stringify(routeTests.broadcastAll));
assert('route_positive_exact', routeTests.exact.kind === 'exact' && routeTests.exact.route === 0x1234, JSON.stringify(routeTests.exact));
assert('route_high_bit_exclude', routeTests.broadcastExcept.kind === 'broadcast_except' && routeTests.broadcastExcept.excludedRoute === 7, JSON.stringify(routeTests.broadcastExcept));
assert('mux2_child_route_encoding', routeTests.mux2Child === '0x0000052a', routeTests.mux2Child);
assert('mux2_child_fd_decode', routeTests.mux2SelectedFd === 5, routeTests.mux2SelectedFd);
assert('mux_error_record_20_bytes', routeTests.muxErrorBytes === 20, routeTests.muxErrorBytes);
assert('netd2_error_record_20_bytes', routeTests.netd2ErrorBytes === 20, routeTests.netd2ErrorBytes);

const burstPayload = Buffer.from('0102030405060708', 'hex');
const burstLast = {
  opcode: 0x8007,
  length: 0x10,
  payload: burstPayload,
  time: { seconds: 100, microseconds: 100_000 },
};
const burstResults = {
  at500ms: isBurstPacket({ last: burstLast, opcode: 0x8007, length: 0x10, payload: burstPayload, current: { seconds: 100, microseconds: 600_000 } }),
  over500ms: isBurstPacket({ last: burstLast, opcode: 0x8007, length: 0x10, payload: burstPayload, current: { seconds: 100, microseconds: 600_001 } }),
  crossSecondBorrow: isBurstPacket({
    last: { ...burstLast, time: { seconds: 100, microseconds: 800_000 } },
    opcode: 0x8007,
    length: 0x10,
    payload: burstPayload,
    current: { seconds: 101, microseconds: 100_000 },
  }),
  at4s: isBurstPacket({
    last: { ...burstLast, opcode: 0x8024, time: { seconds: 200, microseconds: 0 } },
    opcode: 0x8024,
    length: 0x10,
    payload: burstPayload,
    current: { seconds: 204, microseconds: 0 },
  }),
  over4s: isBurstPacket({
    last: { ...burstLast, opcode: 0x8024, time: { seconds: 200, microseconds: 0 } },
    opcode: 0x8024,
    length: 0x10,
    payload: burstPayload,
    current: { seconds: 205, microseconds: 0 },
  }),
  excluded8066: !burst500msOpcodes.has(0x8066) && !burst4sOpcodes.has(0x8066),
};
assert('burst_500ms_boundary_hit', burstResults.at500ms, '500000us');
assert('burst_500ms_boundary_miss', !burstResults.over500ms, '500001us');
assert('burst_cross_second_borrow', burstResults.crossSecondBorrow, '300000us');
assert('burst_4s_boundary_hit', burstResults.at4s, '4s');
assert('burst_4s_boundary_miss', !burstResults.over4s, '5s');
assert('burst_8066_not_grouped', burstResults.excluded8066, '0x8066 excluded');

function encodeEncryptedHeader(length, magic = 0xb38c) {
  const header = Buffer.concat([u16le(magic), u16le(length)]);
  return xorFromKeyReset(header, accountKey.bytes.subarray(0, 4));
}

function makeTargetedCase(name, target, input, expectedOk, expectedReason) {
  try {
    const outcome = target === 'public'
      ? decodePublicStreamSafe(input, accountKey.bytes)
      : safeParseRouteRecord(input);
    return {
      name,
      target,
      inputBytes: input.length,
      inputSha256: sha256(input),
      expectedOk,
      expectedReason,
      actualOk: outcome.ok,
      actualReason: outcome.ok ? 'accepted' : outcome.reason,
      shift: outcome.shift ?? null,
      passed: outcome.ok === expectedOk && (expectedOk || outcome.reason === expectedReason),
    };
  } catch (error) {
    return {
      name,
      target,
      inputBytes: input.length,
      inputSha256: sha256(input),
      expectedOk,
      expectedReason,
      actualOk: false,
      actualReason: 'threw',
      error: String(error?.message ?? error),
      passed: false,
    };
  }
}

const validPublicWire = buildWireFromPayload({ opcode: 0x8022, payload: sanitizedLogin.payload });
const validPublicEncrypted = xorFromKeyReset(validPublicWire, accountKey.bytes);
const minPublicWire = buildWireFromPayload({ opcode: 0x8000, payload: Buffer.alloc(0) });
const maxPublicWire = buildWireFromPayload({ opcode: 0x8000, payload: Buffer.alloc(504) });
const validRouteFrame = sessionFrames.find((frame) => frame.channel === 'mux-internal');
assert('fuzz_route_base_exists', Boolean(validRouteFrame), 'mux-internal frame');
const validRouteRecord = Buffer.from(validRouteFrame.transportHex, 'hex');

const targetedFuzz = [
  makeTargetedCase(
    'public_min_length_4',
    'public',
    xorFromKeyReset(minPublicWire, accountKey.bytes),
    true,
    'accepted',
  ),
  makeTargetedCase(
    'public_max_length_508',
    'public',
    xorFromKeyReset(maxPublicWire, accountKey.bytes),
    true,
    'accepted',
  ),
  makeTargetedCase('public_length_3', 'public', encodeEncryptedHeader(3), false, 'invalid_length'),
  makeTargetedCase('public_length_509', 'public', encodeEncryptedHeader(509), false, 'invalid_length'),
  makeTargetedCase('public_length_65535', 'public', encodeEncryptedHeader(0xffff), false, 'invalid_length'),
  makeTargetedCase('public_truncated_header', 'public', validPublicEncrypted.subarray(0, 3), false, 'short_header'),
  makeTargetedCase(
    'public_truncated_frame',
    'public',
    validPublicEncrypted.subarray(0, 8),
    false,
    'truncated_frame',
  ),
  makeTargetedCase(
    'public_bad_magic',
    'public',
    xorFromKeyReset(Buffer.concat([u16le(0), u16le(4)]), accountKey.bytes.subarray(0, 4)),
    false,
    'bad_magic',
  ),
  makeTargetedCase(
    'public_garbage_prefix_resync',
    'public',
    Buffer.concat([Buffer.from([0xde, 0xad, 0xbe]), validPublicEncrypted]),
    true,
    'accepted',
  ),
  makeTargetedCase(
    'route_min_record_12',
    'route',
    Buffer.concat([u32le(1), buildWireFromPayload({ opcode: 0x8000, payload: Buffer.alloc(0) })]),
    true,
    'accepted',
  ),
  makeTargetedCase(
    'route_max_record_512',
    'route',
    Buffer.concat([u32le(1), buildWireFromPayload({ opcode: 0x8000, payload: Buffer.alloc(500) })]),
    true,
    'accepted',
  ),
  makeTargetedCase(
    'route_length_505',
    'route',
    Buffer.concat([u32le(1), Buffer.from([0x8c, 0xb3, 0xf9, 0x01, 0, 0, 0, 0])]),
    false,
    'invalid_length',
  ),
  makeTargetedCase(
    'route_length_3',
    'route',
    Buffer.concat([u32le(1), Buffer.from([0x8c, 0xb3, 0x03, 0x00, 0, 0, 0, 0])]),
    false,
    'invalid_length',
  ),
  makeTargetedCase('route_short_record', 'route', Buffer.alloc(8), false, 'short_record'),
  makeTargetedCase(
    'route_truncated_frame',
    'route',
    Buffer.concat([u32le(1), Buffer.from([0x8c, 0xb3, 0x0c, 0x00, 0, 0, 0, 0])]),
    false,
    'truncated_frame',
  ),
  makeTargetedCase(
    'route_bad_magic',
    'route',
    Buffer.concat([u32le(1), buildWireFromPayload({ opcode: 0x8000, payload: Buffer.alloc(0), magic: 0 })]),
    false,
    'bad_magic',
  ),
  makeTargetedCase(
    'route_trailing_bytes',
    'route',
    Buffer.concat([u32le(1), buildWireFromPayload({ opcode: 0x8000, payload: Buffer.alloc(0) }), Buffer.from([0])]),
    false,
    'trailing_bytes',
  ),
];

for (const result of targetedFuzz) {
  assert(`fuzz_target_${result.name}`, result.passed, `${result.actualOk}/${result.actualReason}`);
}

function createXorshift32(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
}

function mutateBuffer(base, nextUint, ordinal, target) {
  const output = Buffer.from(base);
  const mode = ordinal % 6;
  if (mode === 0 && output.length > 0) {
    const byteIndex = nextUint() % output.length;
    const bitIndex = nextUint() % 8;
    output[byteIndex] ^= 1 << bitIndex;
    return { mutation: 'single-bit-flip', buffer: output };
  }
  if (mode === 1 && output.length > 0) {
    const length = Math.max(1, output.length - (1 + (nextUint() % Math.max(1, output.length))));
    return { mutation: `truncate-to-${length}`, buffer: output.subarray(0, length) };
  }
  if (mode === 2) {
    const prefixLength = 1 + (nextUint() % 8);
    const prefix = Buffer.alloc(prefixLength);
    for (let cursor = 0; cursor < prefix.length; cursor += 1) prefix[cursor] = nextUint() & 0xff;
    return {
      mutation: `prepend-${prefixLength}-random-bytes`,
      buffer: Buffer.concat([prefix, output]),
    };
  }
  if (mode === 3 && output.length >= 4) {
    for (let cursor = 0; cursor < 4; cursor += 1) output[cursor] = nextUint() & 0xff;
    return { mutation: 'replace-first-4-bytes', buffer: output };
  }
  if (mode === 4 && output.length >= 8) {
    const boundary = [0, 3, 4, 504, 505, 508, 509, 65535][nextUint() % 8];
    if (target === 'public') {
      encodeEncryptedHeader(boundary).copy(output, 0, 0, 4);
    } else {
      output.writeUInt16LE(boundary, 6);
    }
    return { mutation: `set-length-field-${boundary}`, buffer: output };
  }
  const flips = 2 + (nextUint() % 5);
  for (let cursor = 0; cursor < flips && output.length > 0; cursor += 1) {
    output[nextUint() % output.length] ^= 1 << (nextUint() % 8);
  }
  return { mutation: `${flips}-random-bit-flips`, buffer: output };
}

const fuzzRandom = createXorshift32(0xe92c_a75e);
const fuzzCases = [];
let fuzzInvariantViolations = 0;
for (let index = 0; index < 512; index += 1) {
  const target = index % 2 === 0 ? 'public' : 'route';
  const base = target === 'public' ? validPublicEncrypted : validRouteRecord;
  const mutated = mutateBuffer(base, fuzzRandom, Math.floor(index / 2), target);
  let outcome;
  try {
    outcome = target === 'public'
      ? decodePublicStreamSafe(mutated.buffer, accountKey.bytes)
      : safeParseRouteRecord(mutated.buffer);
  } catch (error) {
    fuzzInvariantViolations += 1;
    outcome = { ok: false, reason: 'threw', error: String(error?.message ?? error) };
  }
  if (!outcome || typeof outcome.ok !== 'boolean' || (outcome.ok && !Buffer.isBuffer(outcome.wire))) {
    fuzzInvariantViolations += 1;
  }
  fuzzCases.push({
    index,
    target,
    mutation: mutated.mutation,
    inputBytes: mutated.buffer.length,
    inputSha256: sha256(mutated.buffer),
    accepted: outcome?.ok === true,
    reason: outcome?.ok ? 'accepted' : (outcome?.reason ?? 'invalid-outcome'),
  });
}
assert('fuzz_no_invariant_violations', fuzzInvariantViolations === 0, fuzzInvariantViolations);
assert('fuzz_512_cases', fuzzCases.length === 512, fuzzCases.length);
assert(
  'fuzz_has_accepted_and_rejected',
  fuzzCases.some((entry) => entry.accepted) && fuzzCases.some((entry) => !entry.accepted),
  `${fuzzCases.filter((entry) => entry.accepted).length} accepted`,
);

const reasonCounts = {};
for (const entry of fuzzCases) {
  reasonCounts[entry.reason] = (reasonCounts[entry.reason] ?? 0) + 1;
}
const fuzzByTarget = Object.fromEntries(
  ['public', 'route'].map((target) => {
    const subset = fuzzCases.filter((entry) => entry.target === target);
    const targetReasons = {};
    for (const entry of subset) {
      targetReasons[entry.reason] = (targetReasons[entry.reason] ?? 0) + 1;
    }
    return [
      target,
      {
        caseCount: subset.length,
        accepted: subset.filter((entry) => entry.accepted).length,
        rejected: subset.filter((entry) => !entry.accepted).length,
        reasonCounts: Object.fromEntries(
          Object.entries(targetReasons).sort(([left], [right]) => left.localeCompare(right)),
        ),
      },
    ];
  }),
);
const fuzzArtifact = {
  schemaVersion: 1,
  round,
  generator: {
    kind: 'deterministic-mutation',
    prng: 'xorshift32',
    seed: '0xe92ca75e',
    caseCount: 512,
    targets: ['encrypted-public-stream', 'route-plus-wire-record'],
    caveat: 'Mutation harness for parser safety and boundary behavior; not a live peer conformance or coverage-guided fuzzer.',
  },
  targetedCases: targetedFuzz,
  randomCases: fuzzCases,
  summary: {
    targetedCount: targetedFuzz.length,
    targetedPassed: targetedFuzz.filter((entry) => entry.passed).length,
    randomCount: fuzzCases.length,
    randomAccepted: fuzzCases.filter((entry) => entry.accepted).length,
    randomRejected: fuzzCases.filter((entry) => !entry.accepted).length,
    invariantViolations: fuzzInvariantViolations,
    reasonCounts: Object.fromEntries(Object.entries(reasonCounts).sort(([left], [right]) => left.localeCompare(right))),
    byTarget: fuzzByTarget,
  },
};
const fuzzArtifactText = stableJson(fuzzArtifact);

const replayArtifact = {
  schemaVersion: 1,
  round,
  mode: 'offline-replay',
  liveTrafficReplayed: false,
  handshake: {
    layouts: ['account-netd2', 'zone-netd2'],
    verifiedStreams: streams.map((stream) => ({
      id: stream.id,
      seed: stream.seed,
      sentinel: stream.sentinel,
      blockSha256: stream.blockSha256,
      firstFourWords: stream.key.words.slice(0, 4).map((word) => `0x${word.toString(16).padStart(8, '0')}`),
    })),
    seedZeroWordsAll7fffffff: seedZeroKey.words.every((word) => word === 0x7fff_ffff),
    perPacketXorReset: true,
    resyncGarbagePrefixBytes: resyncResult.ok ? resyncResult.shift : null,
  },
  session: {
    header: sessionHeader,
    totalFrames: sessionReplay.frameCount,
    failures: sessionReplay.failures,
    stageCounts: sessionReplay.stageCounts,
    directionCounts: sessionReplay.directionCounts,
    channelCounts: sessionReplay.channelCounts,
    acceptedOpcodes: sessionReplay.acceptedOpcodes,
    frames: sessionReplay.frames,
  },
  constructorCorpus: {
    header: constructorHeader,
    totalFrames: constructorReplay.frameCount,
    failures: constructorReplay.failures,
    stageCounts: constructorReplay.stageCounts,
    channelCounts: constructorReplay.channelCounts,
    acceptedOpcodes: constructorReplay.acceptedOpcodes,
    frames: constructorReplay.frames,
  },
  routeAndBurst: {
    routeTests,
    burstResults,
  },
  limits: {
    syntheticFixtureOnly: true,
    doesNotClaimOriginalSessionOrdering: true,
    doesNotCloseRr16U07: true,
  },
};
const replayArtifactText = stableJson(replayArtifact);

const captureSchemaArtifact = {
  schemaVersion: 1,
  round,
  kinds: {
    header: {
      required: ['recordType', 'schemaVersion', 'round', 'captureId', 'provenance', 'syntheticOnly', 'liveCapture'],
      invariant: 'syntheticOnly=true and liveCapture=false are required for this offline E92 corpus; a live capture must use a distinct captureId and must not be mislabeled synthetic.',
    },
    frame: {
      required: [
        'recordType',
        'sequence',
        'stage',
        'direction',
        'channel',
        'streamId',
        'process',
        'route',
        'opcode',
        'timecode',
        'lengthField',
        'payloadBytes',
        'wireBytes',
        'transportBytes',
        'wireSha256',
        'transportSha256',
        'wireHex',
        'transportHex',
        'redactions',
        'fields',
      ],
    },
  },
  channels: {
    'netd2-public': {
      transport: 'encrypted wire',
      routeBytes: 0,
      lengthFieldDomain: [4, 508],
      note: 'Every packet restarts XOR at key[0]; synthetic capture fixtures map account-netd2 to the E86 sample seed and zone-netd2 to a synthetic test seed.',
    },
    'mux-internal': {
      transport: 'route4 + plaintext wire',
      routeBytes: 4,
      lengthFieldDomain: [4, 504],
    },
    'mux2-internal': {
      transport: 'route4 + plaintext wire',
      routeBytes: 4,
      lengthFieldDomain: [4, 504],
    },
  },
  invariants: [
    'wireBytes = lengthField + 4',
    'payloadBytes = lengthField - 4',
    'mux/mux2 transportBytes = wireBytes + 4',
    'netd2 public transportBytes = wireBytes',
    'transportSha256 and wireSha256 are lowercase SHA-256 hex',
    'no real account, password, certification, session token, or client capture may be committed without redaction',
  ],
  redactionPolicy: {
    loginOffsets: sanitizedLogin.redactions,
    certification: {
      frameSymbol: 'DoUpEnterZone2',
      packetOffset: 20,
      payloadOffset: 12,
      size: 64,
      policy: 'deterministic-nonsecret-fixture',
    },
    replacementMode: 'deterministic fixture values; no reversible mapping stored',
    bannedArtifactInputs: ['raw-login-username', 'raw-login-password'],
  },
};
const captureSchemaText = stableJson(captureSchemaArtifact);

const artifacts = {
  'sanitized-handshake.json': stableJson(handshakeArtifact),
  'sanitized-session.jsonl': sessionCaptureText,
  'constructor-corpus.jsonl': constructorCaptureText,
  'capture-schema.json': captureSchemaText,
  'replay-report.json': replayArtifactText,
  'fuzz-cases.json': fuzzArtifactText,
  'remote-inventory.json': stableJson(remoteInventory),
};
for (const [name, text] of Object.entries(artifacts)) {
  assert(
    `artifact_${name.replaceAll('.', '_')}_no_raw_credentials`,
    !text.includes(rawCredentialSentinels.username) && !text.includes(rawCredentialSentinels.password),
    'raw synthetic login markers absent',
  );
}

const outputStats = Object.fromEntries(
  Object.entries(artifacts).map(([name, text]) => [
    name,
    {
      path: `${outputDirectoryRelative}/${name}`,
      ...textStat(text),
    },
  ]),
);

const findings = [
  'SSH CLI 只读快照确认远端主机为 test.gayax.com / 192.168.150.128，系统为 Red Hat Linux 7.3，内核为 2.4.18-3bigmem；当时仅见基础服务监听，accountd/gamed/zoned/mux/netd2 均未运行，目标公网端口未监听。',
  '远端 8 个关键网络/服务二进制的 SHA-1 与本地解包副本逐一一致；E85/E86 离线证据与 E92 离线夹具锚定同一服务器快照。',
  '远端安装 tcpdump/strace/gdb/nmap，但 /home 下未发现已有 pcap、pcapng、cap、capture 或 replay 文件；保持只读边界时无法凭空获得真实登录会话。',
  'E92 建立显式标为 synthetic 的登录→角色列表/创建/删除→入世→场景生成→移动→近战/施法→换服/弹窗→断开/错误 34 帧会话夹具，以及 40 个 E86 构造器结构回放语料。',
  'replay 对两条逻辑 netd2 流的 128B 握手、Park-Miller 密钥、每包 key[0] 重置 XOR、3B 垃圾前缀重同步、route4+wire、mux 错误帧与 netd2 错误帧全部完成逐字节往返。',
  '确定性定向边界与 512 例 xorshift32 mutation fuzz 均安全返回，0 异常、0 不变式违例；该结果是解析器安全与边界证据，不等同于真实对端一致性验证。',
  '登录敏感字段清洗器将用户名/密码/客户端 IPv4 的原始合成标记替换为确定性非真实夹具值并记录 3 项 redaction；加入入世 certification 后共 4 项，原始测试标记未进入任何输出产物。',
  'E92 128B 握手按 8B prefix + 4B seed + 112B tail + 4B sentinel 构造；E86 报告中“124B 尾块”的措辞与 128B 总长不能同时成立，但不改变 seed/sentinel/key 核心契约。',
];

const residuals = [
  ['E92-R01', 'D', '真实在线抓包', '需在隔离克隆服务器上启动原服务，并以授权测试客户端/账号采集握手、登录响应、角色、入世、移动、战斗、换图的真实明文-密文对；不得用合成语料替代。'],
  ['E92-R02', 'B', '逻辑流分组', '夹具的 account-netd2/zone-netd2 是 E85/E86 与 E52 拓扑支撑的逻辑分组，未证明每条帧在真实连接上的精确归属与时间顺序。'],
  ['E92-R03', 'C', '0x8022 精确长度', '登录请求 0x78 length 字段按已观察字段最大偏移构造为夹具长度；真实线上是否固定为该长度、尾部字节是否恒零仍需抓包。'],
  ['E92-R04', 'B', '未知业务 payload', '未纳入 E86 8 个 payload schema 的构造器仅用零字节占位；replay 只证明 framing/header/route 往返，不证明业务语义。'],
  ['E92-R05', 'B', '错误帧未写字节', 'mux/mux2 与 netd2 错误帧的未显式写入区用 0 占位；真实栈残留需动态样本比较。'],
  ['E92-R06', 'C', 'fuzz 范围', '当前为确定性边界与 mutation harness，不是 coverage-guided fuzzer，也未对真实服务发送模糊包。'],
  ['E92-R07', 'C', 'DoMsgString2 payload', '仅验证动态头长度公式与 framing；payload 内部字段语义仍按 E86 边界保持未命名。'],
  ['E92-R08', 'D', '端到端回放对拍', '尚未将 replay 工具接到隔离服务器或原客户端，未做服务端响应/状态转移的逐帧对拍。'],
];

const requirements = [
  ['E92-REQ-01', '任何 capture 产物必须先声明 provenance 与 syntheticOnly/liveCapture；标题、文件名或报告不得把合成夹具写成真实抓包。'],
  ['E92-REQ-02', '登录、认证、角色名、IPv4、会话 token 与 certification 在进入仓库前必须按显式 redaction 表替换为不可逆夹具值；禁止记录真实密码或 SSH 凭据。'],
  ['E92-REQ-03', 'public 记录必须保存 plaintext wire 与加密 transport；内部记录必须保存 route4+wire。length=wire-4，record=length+8，不得把 route4 计进 length。'],
  ['E92-REQ-04', 'replay 必须验证 128B 握手 sentinel、Park-Miller 128×u32、每包 key[0] 重置 XOR、坏 magic 重同步、route 0/正数/排除广播与 mux2 fd<<8。'],
  ['E92-REQ-05', 'fuzz 必须覆盖 public 4..508 与 service 4..504 边界、截断、超长、坏 magic、尾随字节和 500ms/4s burst 窗口；任何畸形输入不得抛出未捕获异常。'],
  ['E92-REQ-06', '未由 payload schema 命名的字段保持零占位或原始字节，不得在夹具 fields 中臆造业务语义。'],
  ['E92-REQ-07', '合成 capture/replay/fuzz 可把 RR-16-U07 从 D-open 推进到 C-lead，但在真实隔离抓包与端到端对拍完成前不得升为 B-partial 或 A-closed。'],
];

const readonlyBoundary = {
  originalServerModified: false,
  originalServicesStarted: false,
  originalResourcesModified: false,
  productRuntimeCodeModified: false,
  sharedIndexesOrCsvModified: false,
  gitOrGithubMutatedByVerifier: false,
  remoteAccess: 'SSH CLI only; no VMware GUI',
  credentials: 'No password or key material written to artifacts; SSH token read into process environment from local operation manual and omitted from output.',
};

const evidence = {
  schemaVersion: 1,
  round,
  scope: {
    target: 'RR-16-U07 sanitized capture/replay/fuzz evidence chain',
    included: [
      'read-only SSH CLI remote inventory',
      'sanitized synthetic login-to-combat session fixture',
      'E86 40-constructor structural replay corpus',
      'deterministic replay and resync checks',
      'targeted boundary tests and 512-case mutation fuzz',
    ],
    excluded: [
      'starting original server services',
      'real login/session traffic capture',
      'sending fuzz traffic to the original server',
      'modifying product runtime, shared indexes, or Git/GitHub',
    ],
  },
  dependencies: {
    e85: {
      evidence: bytesStat(e85EvidenceBytes),
      registry: bytesStat(e85RegistryBytes),
    },
    e86: {
      evidence: bytesStat(e86EvidenceBytes),
      framing: bytesStat(e86FramingBytes),
      schema: bytesStat(e86SchemaBytes),
    },
  },
  outputs: outputStats,
  assertionSummary: {
    total: assertions.length,
    passed: assertions.filter((entry) => entry.passed).length,
    failed: assertions.filter((entry) => !entry.passed).length,
  },
  captureSummary: {
    sessionFrames: sessionFrames.length,
    constructorFrames: constructorFrames.length,
    handshakeStreams: streams.length,
    publicFrames: sessionFrames.filter((frame) => frame.channel === 'netd2-public').length,
    internalFrames: sessionFrames.filter((frame) => frame.channel !== 'netd2-public').length,
    redactedFields: sessionFrames.reduce((total, frame) => total + frame.redactions.length, 0),
  },
  replaySummary: {
    sessionFailures: sessionReplay.failures,
    constructorFailures: constructorReplay.failures,
    resyncShift: resyncResult.ok ? resyncResult.shift : null,
  },
  fuzzSummary: fuzzArtifact.summary,
  remoteInventory,
  findings,
  residuals,
  requirements,
  assertions,
  readonlyBoundary,
};
const evidenceText = stableJson(evidence);
if (
  evidenceText.includes(rawCredentialSentinels.username)
  || evidenceText.includes(rawCredentialSentinels.password)
) {
  throw new Error('evidence_no_raw_credentials: raw synthetic login markers absent');
}
const contractAssertionCount = assertions.length;

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const [name, text] of Object.entries(artifacts)) {
    fs.writeFileSync(path.join(outputDirectory, name), text);
  }
  fs.writeFileSync(path.join(outputDirectory, 'evidence.json'), evidenceText);
} else {
  for (const [name, text] of Object.entries(artifacts)) {
    const filePath = path.join(outputDirectory, name);
    assert(`artifact_exists_${name}`, fs.existsSync(filePath), filePath);
    const stored = fs.readFileSync(filePath, 'utf8');
    assert(`artifact_matches_${name}`, stored === text, `${sha256(stored)} vs ${sha256(text)}`);
  }
  const evidencePath = path.join(outputDirectory, 'evidence.json');
  assert('artifact_exists_evidence.json', fs.existsSync(evidencePath), evidencePath);
  const storedEvidence = fs.readFileSync(evidencePath, 'utf8');
  assert('artifact_matches_evidence.json', storedEvidence === evidenceText, `${sha256(storedEvidence)} vs ${sha256(evidenceText)}`);
}

console.log(
  JSON.stringify(
    {
      round,
      assertions: evidence.assertionSummary,
      artifactReadbackAssertions: assertions.length - contractAssertionCount,
      capture: evidence.captureSummary,
      replay: evidence.replaySummary,
      fuzz: fuzzArtifact.summary,
      liveCapture: {
        status: 'not-captured-read-only-server-stopped',
        captured: false,
      },
      outputs: {
        ...outputStats,
        'evidence.json': {
          path: `${outputDirectoryRelative}/evidence.json`,
          ...textStat(evidenceText),
        },
      },
      findings: findings.length,
      residuals: residuals.length,
    },
    null,
    2,
  ),
);
