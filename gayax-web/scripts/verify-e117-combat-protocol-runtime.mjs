#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 65,
  evidenceId: 'E117',
  issue: null,
  routeKey: 'R65E117',
  primaryRoutes: Object.freeze(['RR-11-U05', 'RR-11-U07', 'RR-16-U02', 'RR-16-U05']),
  relatedRoutes: Object.freeze(['RR-16-U04', 'RR-16-U06']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e117-combat-protocol-runtime.mjs';
const outputDirectoryRelative = 'gayax-web/output/reverse-e117-combat-protocol-runtime';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e117-combat-protocol-runtime');
const writeMode = process.argv.includes('--write');
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const serverRoot = process.env.GAYAX_E117_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E117_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

const canonicalInputSpecs = Object.freeze([
  {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'gamed',
    role: 'server-attribute-owner-elf32',
    logicalPath: 'server/home/game/newworld/zoned/gamed',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'gamed'),
    bytes: 1_425_108,
    sha256: 'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  {
    id: 'content_json',
    role: 'canonical-mob-item-and-spawn-archive',
    logicalPath: 'gayax-web/imports/gayax-content.json',
    filePath: path.join(projectRoot, 'imports', 'gayax-content.json'),
    bytes: 31_018_491,
    sha256: 'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
  },
  {
    id: 'hp_run_speed_txt',
    role: 'canonical-hp-run-speed-table',
    logicalPath: 'server/home/game/newworld/zoned/hp_run_speed.txt',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'hp_run_speed.txt'),
    bytes: 1_052,
    sha256: '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03',
  },
]);

const dependencySpecs = Object.freeze([
  {
    id: 'e92_evidence',
    logicalPath: 'gayax-web/output/reverse-e92-protocol-capture/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e92-protocol-capture', 'evidence.json'),
    bytes: null,
    sha256: 'cf58b127a97e6ba55337d572b3df472fc9de71395832473b7424296d5544dea3',
  },
  {
    id: 'e95_downlink_registry',
    logicalPath: 'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e95-protocol-downlink', 'downlink-registry.json'),
    bytes: 1_433_288,
    sha256: '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  },
  {
    id: 'e104_evidence',
    logicalPath: 'gayax-web/output/reverse-e104-mob-ranges-navigation/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e104-mob-ranges-navigation', 'evidence.json'),
    bytes: null,
    sha256: '4029bb3fdff0fbcfaf2d511fc2ad12352fb982fddffe3dbeb44b2bb6d4a114ee',
  },
  {
    id: 'e106_evidence',
    logicalPath: 'gayax-web/output/reverse-e106-zoned-handlers/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e106-zoned-handlers', 'evidence.json'),
    bytes: null,
    sha256: 'aeb68288729524b9514867990304909b3a668570cfdb08dad748da23655803ba',
  },
  {
    id: 'e109_evidence',
    logicalPath: 'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e109-state-refresh-handlers', 'evidence.json'),
    bytes: null,
    sha256: 'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f',
  },
]);

const functionSpecs = Object.freeze([
  ['spawn_get_level_skill_experience_single', 0x080c7958, 412, '238c388393d6141b1c76916c40eb64a1519d3c40f130b43bba8b26ecd240eb71'],
  ['get_consider', 0x080c5d74, 201, '53ad0544df61577d596d0ad05dd6ce90c981b13e5a1cc98c869118578fc70e75'],
  ['read_npcbase_table', 0x08053b6c, 3969, 'c591110245046ffd64c1b408255581d3e1a697bd523cff33e4461e60bb6fa423'],
  ['equip_spawn_npc', 0x0808b570, 457, 'f6cbac1241702be58b7bd04fc0407ddea8f7b2bdac42ea8bf9cdf89622459bd6'],
  ['autoequip_iteminstance', 0x080cbf24, 376, 'a33bc9c7a822b782028d7128c83a71084d8662ea946db3061844877777e488d5'],
  ['autoinventory_iteminstance', 0x080cb978, 357, 'd3d418adcd46f7d028886bf7da330605eb12915a1f56584a5934d54c45df7159'],
  ['make_npc', 0x0809a76c, 5040, 'e3d36ebfd930fce0a6295d73cd3ae7f0e7bbc7f025c3c70b37b232a1b8effc3e'],
  ['make_npc_corpse', 0x0809bdb4, 730, '8f95ca46d9ad9489b49a5196976def5a5836f5f64cdfafca9d5fb1be22cef055'],
  ['make_npc_corpse_announce', 0x0808c234, 1100, 'bcf59535b4a7c5b7dc9558866559ab36025dd9b793217ad0cda55f05e567d4f8'],
  ['spawn_item_in_group', 0x0808bb4c, 325, '56c421171f23caacb575827c40e6d3bf601f633d349d1ad86e6b2856ef02f43f'],
  ['spawn_money_in_group', 0x0808c0ac, 289, '15b33346b3272834576d2566fbd706bae03ba58e14e8bb2f8429e54dd8acc99a'],
  ['spawn_npc_in_group', 0x0808b740, 625, 'd3b1c32410da57cb89b1db9c4c141d7f21aa2df6e77b2eb36fd0f3df8ba5682a'],
  ['make_spawn_npc_announce', 0x0808b9bc, 392, '4a243b3c23f48e24297bca3f9e0cd5a09aa64eb7aed52016beb3e05eb60d6c54'],
  ['make_spawn_npc', 0x08089e24, 1314, '6b3d239e954c15d3a9f4a3e6de04cfdb428d56807c2912de37dd14072868dba3'],
  ['spawn_npc_goal', 0x08089a60, 964, '8bec10bffa1f9402a402d02a20565ce3426e113710de769e1ec2ad2af7bff9c3'],
  ['spawn_change_modspeed', 0x080c20b8, 713, 'f6ced51b02b7c2daa3e2a83663ab362eb034cc88a4a9c3479d1faf5610be9f48'],
  ['DoUpLootCorpse', 0x080c91e0, 292, 'dc95aff49eec94292cd8387b9247c40d9a80924ed5ce9d9a9deb1b16bb3270d0'],
  ['start_loot_npc_corp', 0x080c9310, 1335, '98dc65b9185fcf35e1a3b272c7cfd101fc8bfc9e6e8a9b0a132dc1f17d4cc6e3'],
  ['start_loot_pl_corp', 0x080c9860, 1083, '9350793bda9e9f3eaf6335cf05bc7f4e3aa64bb6d74f3f6daf23e9986c4a004b'],
  ['PickItem_loot', 0x080c8b4c, 1658, 'c643b74c0441e00be17ca8e50c394808811e3cd3a28b0b9bdde256e1c91dfb2c'],
  ['is_group_loot_random', 0x080c853c, 138, 'bd4bba1818e76e6d3d8f125a9b530d25a5513e1f78138770681b1aa0ee999a8c'],
  ['allocate_loot_member', 0x080c85cc, 649, 'f120474aaa46eceb33c6404dcdf455b37f37f12b2c9d00dd0934248cb07f3c21'],
  ['count_group_member_money_share', 0x080ca2e4, 344, 'fc2704713a61367424ba77ddc529e3646401b6be314d0fbd286fee043cf685ca'],
  ['get_loot_money_bonus_added', 0x080ca548, 906, '9864bcb31405dfe3164991985a9bddf07003f9db311f9c5b94ea1efdfa4cf31c'],
  ['process_loot_money', 0x080ca448, 167, '9e21e1eca2eb5b4f6e1c187624642ef8bd6876516081664addcd5b372ce21167'],
  ['share_loot_money', 0x080ca8e0, 212, '4e29788cce787fe943770cfdab04f966c9a4d711ff71ccf6aaf875de6813ecf5'],
  ['is_corpse_mine', 0x080ca4f4, 81, 'd82fd8ceb7a0cbc3f7fada448ac1629adaa9af908274c79b7348097a78b29f68'],
  ['has_loot_authority', 0x080c9cac, 334, 'bcfbae913431f24629dac146f7b21da58b1b06cfa00ffb6c4085934dc784236f'],
  ['DoUpLootDone', 0x080c9e0c, 105, '90a27365b1f7e0c9bf3ed5ec6801e0ca6c80fd81db504085c71d142dafcfe682'],
  ['terminate_loot', 0x080c9e7c, 652, '5aa1e0db6830dd8e3d83fcd1a37087cf1c02218e8c1dd6fa17dac79166a7fb10'],
  ['DoLootCorpseContainer', 0x080ca118, 144, 'f26109e61868b0da2162e8e0fc9d773931961ebcabb1a87c6e8987d490a67a49'],
]);

const constantSpecs = Object.freeze([
  ['drop_probability_scale', 0x08142568, 'f64', 1_000_000, '0000000080842e41'],
  ['drop_probability_divisor', 0x08142570, 'f64', 100, '0000000000005940'],
  ['drop_roll_factor', 0x0814ca64, 'f32', 0.009999999776482582, '0ad7233c'],
  ['loot_group_share_radius', 0x08151e0c, 'f32', 500, '0000fa43'],
  ['loot_bonus_2', 0x08151e10, 'f64', 1.4, '666666666666f63f'],
  ['loot_bonus_3', 0x08151e18, 'f64', 1.6, '9a9999999999f93f'],
  ['loot_bonus_4', 0x08151e20, 'f64', 1.8, 'cdccccccccccfc3f'],
  ['loot_bonus_6', 0x08151e28, 'f64', 2.2, '9a99999999990140'],
  ['loot_bonus_7', 0x08151e30, 'f64', 2.6, 'cdcccccccccc0440'],
  ['loot_bonus_8plus', 0x08151e38, 'f64', 3, '0000000000000840'],
  ['loot_share_bias', 0x08151e60, 'f64', 0.5, '000000000000e03f'],
  ['skill_split_percent', 0x08151a9c, 'f32', 0.009999999776482582, '0ad7233c'],
  ['skill_split_bias', 0x08151aa0, 'f32', 0.5, '0000003f'],
  ['money_base_divisor', 0x0814e198, 'f32', 100, '0000c842'],
  ['money_total_factor', 0x0814e19c, 'f32', 0.009999999776482582, '0ad7233c'],
  ['money_range_high', 0x0814e1a4, 'f32', 1.2000000476837158, '9a99993f'],
  ['money_range_low', 0x0814e1a8, 'f32', 0.800000011920929, 'cdcc4c3f'],
  ['speed_hp_percent', 0x08151290, 'f32', 100, '0000c842'],
  ['e83_battle_cast', 0x08151800, 'f64', 0.06, 'b81e85eb51b8ae3f'],
  ['e83_battle_power', 0x08151808, 'f64', 5, '0000000000001440'],
  ['e83_battle_scale', 0x08151810, 'f64', 0.01, '7b14ae47e17a843f'],
]);

const fieldWriteSites = Object.freeze([
  [0x080c22d5, 'spawn_change_modspeed.read_modifier', '8b80980b0000'],
  [0x08106385, 'do_buff_effect_changespeed.read_modifier', '0382980b0000'],
  [0x0810638b, 'do_buff_effect_changespeed.write_modifier', '8981980b0000'],
  [0x08107a6d, 'do_buff_effect_root.read_modifier', '0382980b0000'],
  [0x08107a73, 'do_buff_effect_root.write_modifier', '8981980b0000'],
  [0x0810c3a9, 'do_debuff_effect_changespeed.read_modifier', '8b80980b0000'],
  [0x0810c3b1, 'do_debuff_effect_changespeed.write_modifier', '8981980b0000'],
  [0x0810c74d, 'do_debuff_effect_root.read_modifier', '8b80980b0000'],
  [0x0810c755, 'do_debuff_effect_root.write_modifier', '8981980b0000'],
  [0x0810e251, 'do_player_effect_changespeed.read_modifier', '0382980b0000'],
  [0x0810e257, 'do_player_effect_changespeed.write_modifier', '8981980b0000'],
  [0x0810e601, 'do_player_effect_root.read_modifier', '0382980b0000'],
  [0x0810e607, 'do_player_effect_root.write_modifier', '8981980b0000'],
]);

const assertions = [];
const assertionIds = new Set();
function addAssertion(area, id, statement, pass, observed) {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({ id, area, statement, pass: Boolean(pass), observed });
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return { bytes: buffer.length, sha256: sha256(buffer), buffer };
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function truncTowardZero(value) {
  return Math.trunc(value);
}

function float32(value) {
  return Math.fround(value);
}

const verifiedInputs = [];
const buffers = new Map();
for (const spec of canonicalInputSpecs) {
  const exists = fs.existsSync(spec.filePath);
  addAssertion('inputs', `input.${spec.id}.exists`, `${spec.id} exists`, exists, exists);
  if (!exists) continue;
  const identity = fileIdentity(spec.filePath);
  buffers.set(spec.id, identity.buffer);
  const matched = identity.bytes === spec.bytes && identity.sha256 === spec.sha256;
  addAssertion('inputs', `input.${spec.id}.identity`, `${spec.id} bytes and SHA-256 match`, matched, {
    bytes: identity.bytes,
    sha256: identity.sha256,
  });
  verifiedInputs.push({
    id: spec.id,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: identity.bytes,
    sha256: identity.sha256,
    matched,
  });
}

const verifiedDependencies = [];
for (const spec of dependencySpecs) {
  const exists = fs.existsSync(spec.filePath);
  addAssertion('dependencies', `dependency.${spec.id}.exists`, `${spec.id} exists`, exists, exists);
  if (!exists) continue;
  const identity = fileIdentity(spec.filePath);
  const bytesOk = spec.bytes === null || identity.bytes === spec.bytes;
  const matched = bytesOk && identity.sha256 === spec.sha256;
  addAssertion('dependencies', `dependency.${spec.id}.identity`, `${spec.id} identity matches`, matched, {
    bytes: identity.bytes,
    sha256: identity.sha256,
  });
  if (spec.id === 'e95_downlink_registry') buffers.set('e95_downlink_registry', identity.buffer);
  verifiedDependencies.push({
    id: spec.id,
    logicalPath: spec.logicalPath,
    bytes: identity.bytes,
    sha256: identity.sha256,
    matched,
  });
}

const zonedBuffer = buffers.get('zoned');
if (!zonedBuffer) throw new Error('canonical zoned input is unavailable');

const phoff = zonedBuffer.readUInt32LE(28);
const phentsize = zonedBuffer.readUInt16LE(42);
const phnum = zonedBuffer.readUInt16LE(44);
const segments = [];
for (let index = 0; index < phnum; index += 1) {
  const offset = phoff + index * phentsize;
  segments.push({
    fileOffset: zonedBuffer.readUInt32LE(offset + 4),
    virtualAddress: zonedBuffer.readUInt32LE(offset + 8),
    fileSize: zonedBuffer.readUInt32LE(offset + 16),
    memorySize: zonedBuffer.readUInt32LE(offset + 20),
    flags: zonedBuffer.readUInt32LE(offset + 24),
  });
}

function virtualToFileOffset(virtualAddress, length = 1) {
  for (const segment of segments) {
    if (
      virtualAddress >= segment.virtualAddress
      && virtualAddress + length <= segment.virtualAddress + segment.fileSize
    ) {
      return segment.fileOffset + (virtualAddress - segment.virtualAddress);
    }
  }
  throw new Error(`virtual address 0x${virtualAddress.toString(16)} is outside file-backed segments`);
}

function bytesAt(virtualAddress, length) {
  const offset = virtualToFileOffset(virtualAddress, length);
  return zonedBuffer.subarray(offset, offset + length);
}

function hex(buffer) {
  return Buffer.from(buffer).toString('hex');
}

const functionEvidence = [];
for (const [name, address, bytes, expectedSha256] of functionSpecs) {
  const actual = bytesAt(address, bytes);
  const actualSha256 = sha256(actual);
  const matched = actualSha256 === expectedSha256;
  addAssertion('binary.function', `function.${name}.span`, `${name} body hash matches`, matched, {
    address: `0x${address.toString(16).padStart(8, '0')}`,
    bytes,
    sha256: actualSha256,
  });
  functionEvidence.push({
    name,
    address: `0x${address.toString(16).padStart(8, '0')}`,
    bytes,
    sha256: actualSha256,
    matched,
  });
}

const constantEvidence = [];
for (const [name, address, type, expected, expectedHex] of constantSpecs) {
  const length = type === 'f32' ? 4 : 8;
  const raw = bytesAt(address, length);
  const actualHex = hex(raw);
  const value = type === 'f32' ? raw.readFloatLE(0) : raw.readDoubleLE(0);
  const matched = actualHex === expectedHex && Object.is(value, expected);
  addAssertion('binary.constant', `constant.${name}`, `${name} raw bytes and value match`, matched, {
    address: `0x${address.toString(16).padStart(8, '0')}`,
    type,
    hex: actualHex,
    value,
  });
  constantEvidence.push({
    name,
    address: `0x${address.toString(16).padStart(8, '0')}`,
    type,
    bytes: length,
    hex: actualHex,
    value,
    matched,
  });
}

const lootDownlinkEntry = buffers.get('e95_downlink_registry')
  ? JSON.parse(buffers.get('e95_downlink_registry').toString('utf8')).constructors.find(
      (entry) => entry.symbol === 'DoLootCorpseContainer',
    )
  : null;
addAssertion(
  'protocol',
  'protocol.loot_container.downlink_entry',
  'E95 downlink registry contains DoLootCorpseContainer',
  Boolean(lootDownlinkEntry),
  lootDownlinkEntry ? lootDownlinkEntry.opcode : null,
);
addAssertion(
  'protocol',
  'protocol.loot_container.framing',
  'LootCorpseContainer is opcode 0x001b, header 440, wire 444, payload 436',
  lootDownlinkEntry?.opcode === '0x001b'
    && lootDownlinkEntry?.headerLength === 440
    && lootDownlinkEntry?.wireTotalBytes === 444
    && lootDownlinkEntry?.payloadBytes === 436,
  lootDownlinkEntry
    ? {
        opcode: lootDownlinkEntry.opcode,
        headerLength: lootDownlinkEntry.headerLength,
        wireTotalBytes: lootDownlinkEntry.wireTotalBytes,
        payloadBytes: lootDownlinkEntry.payloadBytes,
      }
    : null,
);

const protocolByteAnchors = [
  ['loot_copy_capacity_push', 0x080ca157, 5, '68bc010000'],
  ['loot_magic_store', 0x080ca171, 6, '66c740048cb3'],
  ['loot_length_store', 0x080ca17a, 6, '66c74006b801'],
  ['loot_opcode_store', 0x080ca183, 6, '66c740081b00'],
  ['loot_queue_commit_call', 0x080ca19e, 5, 'e8c5d8f9ff'],
].map(([name, address, length, expectedHex]) => {
  const actualHex = hex(bytesAt(address, length));
  const matched = actualHex === expectedHex;
  addAssertion('binary.anchor', `anchor.${name}`, `${name} bytes match`, matched, {
    address: `0x${address.toString(16).padStart(8, '0')}`,
    hex: actualHex,
  });
  return { name, address: `0x${address.toString(16).padStart(8, '0')}`, bytes: length, hex: actualHex, matched };
});

const positionAnchorPatterns = [
  ['position_type_eq_0', '6683b89c2e000000'],
  ['position_type_eq_3', '6683b89c2e000003'],
  ['fixed_statue_subtract_10000', '81ea10270000'],
];
const makeSpawnBytes = bytesAt(0x08089e24, 1314);
const positionTypeAnchors = positionAnchorPatterns.map(([name, pattern]) => {
  const needle = Buffer.from(pattern, 'hex');
  const index = makeSpawnBytes.indexOf(needle);
  const matched = index >= 0;
  const address = matched ? 0x08089e24 + index : null;
  addAssertion('binary.anchor', `anchor.${name}`, `${name} pattern exists in make_spawn_npc`, matched, {
    address: address === null ? null : `0x${address.toString(16).padStart(8, '0')}`,
    pattern,
  });
  return {
    name,
    address: address === null ? null : `0x${address.toString(16).padStart(8, '0')}`,
    pattern,
    matched,
  };
});

const modifierWriteEvidence = fieldWriteSites.map(([address, name, expectedHex]) => {
  const actualHex = hex(bytesAt(address, 6));
  const matched = actualHex === expectedHex;
  addAssertion('binary.field-write', `field_write.${name}`, `${name} bytes match`, matched, {
    address: `0x${address.toString(16).padStart(8, '0')}`,
    hex: actualHex,
  });
  return {
    name,
    address: `0x${address.toString(16).padStart(8, '0')}`,
    bytes: 6,
    hex: actualHex,
    matched,
  };
});

const x87TruncationAnchors = [
  ['equip_spawn_npc_drop_scale', 0x0808b60c, 22, 'd97de48b4de4c645e50cd96de4894de4df7dd8d96de4', 'roll / (float32(0.01) * drop_multiply)'],
  ['read_npcbase_primary_probability', 0x08054359, 43, 'd9bdd4efffff8bb5d4efffffc685d5efffff0cd9add4efffff89b5d4efffffdfbdc8efffffd9add4efffff', '(1,000,000 * percent) / 100'],
  ['read_npcbase_secondary_probability', 0x080549a8, 43, 'd9bdd4efffff8bb5d4efffffc685d5efffff0cd9add4efffff89b5d4efffffdfbdc8efffffd9add4efffff', '(1,000,000 * percent) / 100'],
  ['make_npc_money_base', 0x0809b32e, 25, 'd97db48b4db4c645b50cd96db4894db4dfbd78ffffffd96db4', '(mobMoney * samplePercent) / float32(100)'],
  ['make_npc_money_high', 0x0809b37a, 25, 'd97db48b4db4c645b50cd96db4894db4dfbd78ffffffd96db4', 'base * float32(1.2)'],
  ['make_npc_money_low', 0x0809b3b7, 25, 'd97db48b4db4c645b50cd96db4894db4dfbd78ffffffd96db4', 'base * float32(0.8)'],
  ['make_npc_money_total', 0x0809b407, 25, 'd97db48b4db4c645b50cd96db4894db4dfbd78ffffffd96db4', 'roll * (float32(0.01) * moneyMultiply)'],
  ['get_loot_money_bonus_added', 0x080ca773, 22, 'd97dec8b4decc645ed0cd96dec894decdf7de0d96dec', 'multiplier * amount'],
  ['share_loot_money', 0x080ca971, 22, 'd97de88b45e8c645e90cd96de88945e8db5df0d96de8', 'amount * (level / levelSum) + 0.5'],
  ['spawn_get_level_skill_experience_single', 0x080c7a17, 22, 'd97de08b45e0c645e10cd96de08945e0db5de4d96de0', 'float32(0.01) * product + float32(0.5)'],
].map(([name, address, bytes, expectedHex, semantics]) => {
  const actualHex = hex(bytesAt(address, bytes));
  let controlWordByteOffset = -1;
  for (let offset = 0; offset < actualHex.length; offset += 2) {
    if (actualHex.slice(offset, offset + 2) === '0c') {
      controlWordByteOffset = offset / 2;
      break;
    }
  }
  const matched = actualHex === expectedHex && controlWordByteOffset >= 0;
  addAssertion('binary.anchor', `anchor.${name}`, `${name} x87 RC=3 truncation bytes match`, matched, {
    address: `0x${address.toString(16).padStart(8, '0')}`,
    hex: actualHex,
  });
  return {
    name,
    address: `0x${address.toString(16).padStart(8, '0')}`,
    bytes,
    hex: actualHex,
    controlWordByte: '0x0c',
    controlWordByteOffset,
    semantics,
    matched,
  };
});

const contentBuffer = buffers.get('content_json');
const content = contentBuffer ? JSON.parse(contentBuffer.toString('utf8')) : null;
if (!content) throw new Error('canonical content_json input is unavailable');

const mobs = content.mobDefinitions;
const itemDefinitionIds = new Set(content.itemDefinitions.map((item) => item.id));
const itemTableIds = new Set(content.items.map((item) => item.id));
const probabilityHistogram = {};
let totalDropSlots = 0;
let mobsWithDrops = 0;
let probabilityMin = Infinity;
let probabilityMax = -Infinity;
let probabilityAtOrAbove100 = 0;
let probabilityOutOfRange = 0;
const invalidItemDefinitionDrops = [];
const itemTableMissingDrops = [];
let duplicateDropSlots = 0;

for (const mob of mobs) {
  const drops = mob.drops ?? [];
  if (drops.length > 0) mobsWithDrops += 1;
  const seenSlots = new Set();
  for (const drop of drops) {
    totalDropSlots += 1;
    probabilityMin = Math.min(probabilityMin, drop.probability);
    probabilityMax = Math.max(probabilityMax, drop.probability);
    probabilityHistogram[String(drop.probability)] = (probabilityHistogram[String(drop.probability)] ?? 0) + 1;
    if (drop.probability >= 100) probabilityAtOrAbove100 += 1;
    if (drop.probability < 0 || drop.probability > 100) probabilityOutOfRange += 1;
    if (seenSlots.has(drop.slot)) duplicateDropSlots += 1;
    seenSlots.add(drop.slot);
    if (!itemDefinitionIds.has(drop.itemId)) {
      invalidItemDefinitionDrops.push({
        mobId: mob.id,
        mobName: mob.name,
        slot: drop.slot,
        itemId: drop.itemId,
        probability: drop.probability,
      });
    }
    if (!itemTableIds.has(drop.itemId)) {
      itemTableMissingDrops.push({ mobId: mob.id, itemId: drop.itemId });
    }
  }
}

const levels = { lt11: 0, minLt20: 0, maxLt20: 0, gte20: 0, cross20: 0 };
const lowLevelAggro = {
  totalMinLt20: 0,
  aggroPositive: 0,
  aggroZero: 0,
  aggroZeroByMinLevel: {},
  aggroZeroExamples: [],
  lt11Total: 0,
  lt11AggroPositive: 0,
  lt11AggroZero: 0,
};
for (const mob of mobs) {
  const minLevel = mob.level.min;
  const maxLevel = mob.level.max;
  if (minLevel < 11) levels.lt11 += 1;
  if (minLevel < 20) levels.minLt20 += 1;
  else levels.gte20 += 1;
  if (maxLevel < 20) levels.maxLt20 += 1;
  if (minLevel < 20 && maxLevel >= 20) levels.cross20 += 1;
  if (minLevel < 20) {
    lowLevelAggro.totalMinLt20 += 1;
    if (mob.aggroRange > 0) lowLevelAggro.aggroPositive += 1;
    else {
      lowLevelAggro.aggroZero += 1;
      lowLevelAggro.aggroZeroByMinLevel[minLevel] =
        (lowLevelAggro.aggroZeroByMinLevel[minLevel] ?? 0) + 1;
      if (lowLevelAggro.aggroZeroExamples.length < 20) {
        lowLevelAggro.aggroZeroExamples.push({
          id: mob.id,
          name: mob.name,
          level: mob.level,
          aggroRange: mob.aggroRange,
        });
      }
    }
  }
  if (minLevel < 11) {
    lowLevelAggro.lt11Total += 1;
    if (mob.aggroRange > 0) lowLevelAggro.lt11AggroPositive += 1;
    else lowLevelAggro.lt11AggroZero += 1;
  }
}

const aggroZero = { total: 0, minLt20: 0, gte20: 0, byMinLevel: {} };
for (const mob of mobs) {
  if (mob.aggroRange !== 0) continue;
  aggroZero.total += 1;
  if (mob.level.min < 20) aggroZero.minLt20 += 1;
  else aggroZero.gte20 += 1;
  aggroZero.byMinLevel[mob.level.min] = (aggroZero.byMinLevel[mob.level.min] ?? 0) + 1;
}

const positionSpeed = {};
const negativeSpeedMobs = [];
const fixedOrStatueMobs = [];
for (const mob of mobs) {
  const key = mob.positionType;
  positionSpeed[key] ??= { total: 0, negative: 0, zero: 0, positive: 0 };
  const bucket = positionSpeed[key];
  bucket.total += 1;
  if (mob.runSpeed < 0) {
    bucket.negative += 1;
    negativeSpeedMobs.push({
      id: mob.id,
      name: mob.name,
      runSpeed: mob.runSpeed,
      positionType: mob.positionType,
      level: mob.level,
      aggroRange: mob.aggroRange,
    });
  } else if (mob.runSpeed === 0) bucket.zero += 1;
  else bucket.positive += 1;
  if (mob.positionType === 'fixed' || mob.positionType === 'statue') {
    fixedOrStatueMobs.push({
      id: mob.id,
      name: mob.name,
      runSpeed: mob.runSpeed,
      positionType: mob.positionType,
      level: mob.level,
      aggroRange: mob.aggroRange,
    });
  }
}

const negativeBySpeed = {};
const negativeByPosition = {};
for (const mob of negativeSpeedMobs) {
  negativeBySpeed[mob.runSpeed] = (negativeBySpeed[mob.runSpeed] ?? 0) + 1;
  negativeByPosition[mob.positionType] = (negativeByPosition[mob.positionType] ?? 0) + 1;
}

const moneyValues = mobs.map((mob) => Number(mob.money) || 0);
const moneyCensus = {
  count: moneyValues.length,
  min: Math.min(...moneyValues),
  max: Math.max(...moneyValues),
  zero: moneyValues.filter((value) => value === 0).length,
  positive: moneyValues.filter((value) => value > 0).length,
  histogram: {},
};
for (const value of moneyValues) {
  moneyCensus.histogram[value] = (moneyCensus.histogram[value] ?? 0) + 1;
}

const census = {
  mobDefinitions: mobs.length,
  itemDefinitions: content.itemDefinitions.length,
  itemTableRows: content.items.length,
  drops: {
    totalSlots: totalDropSlots,
    mobsWithDrops,
    mobsWithoutDrops: mobs.length - mobsWithDrops,
    probabilityMin,
    probabilityMax,
    probabilityAtOrAbove100,
    probabilityOutOfRange,
    duplicateDropSlots,
    probabilityHistogram,
    invalidItemDefinitionDrops,
    invalidItemDefinitionDropCount: invalidItemDefinitionDrops.length,
    itemTableMissingDropCount: itemTableMissingDrops.length,
    itemTableNote: 'items 归档缺 115 条；其中 114 条仍存在于 itemDefinitions，唯一在 itemDefinitions 也不存在的是 mob 50320/slot 6/item 5288。',
  },
  levels,
  lowLevelAggro,
  aggroZero,
  speed: {
    positionSpeed,
    negativeCount: negativeSpeedMobs.length,
    negativeBySpeed,
    negativeByPosition,
    negativeExamples: negativeSpeedMobs,
    fixedOrStatue: {
      count: fixedOrStatueMobs.length,
      nonNegative: fixedOrStatueMobs.filter((mob) => mob.runSpeed >= 0).length,
      negative: fixedOrStatueMobs.filter((mob) => mob.runSpeed < 0).length,
      nonNegativeExamples: fixedOrStatueMobs.filter((mob) => mob.runSpeed >= 0).slice(0, 20),
    },
  },
  money: moneyCensus,
};

const censusExpectations = [
  ['mobDefinitions', census.mobDefinitions, 4350],
  ['itemDefinitions', census.itemDefinitions, 11761],
  ['itemTableRows', census.itemTableRows, 10059],
  ['drop.totalSlots', census.drops.totalSlots, 28928],
  ['drop.mobsWithDrops', census.drops.mobsWithDrops, 4183],
  ['drop.probabilityMin', census.drops.probabilityMin, 0.03],
  ['drop.probabilityMax', census.drops.probabilityMax, 100],
  ['drop.probabilityAtOrAbove100', census.drops.probabilityAtOrAbove100, 9806],
  ['drop.invalidDefinitionCount', census.drops.invalidItemDefinitionDropCount, 1],
  ['drop.itemTableMissingCount', census.drops.itemTableMissingDropCount, 115],
  ['level.minLt20', census.levels.minLt20, 476],
  ['level.gte20', census.levels.gte20, 3874],
  ['level.lt11', census.levels.lt11, 314],
  ['lowLevelAggro.positive', census.lowLevelAggro.aggroPositive, 460],
  ['lowLevelAggro.zero', census.lowLevelAggro.aggroZero, 16],
  ['aggroZero.total', census.aggroZero.total, 91],
  ['aggroZero.gte20', census.aggroZero.gte20, 75],
  ['speed.negative', census.speed.negativeCount, 29],
  ['speed.fixedOrStatue', census.speed.fixedOrStatue.count, 38],
  ['speed.fixedOrStatueNonNegative', census.speed.fixedOrStatue.nonNegative, 37],
  ['money.zero', census.money.zero, 37],
  ['money.positive', census.money.positive, 4313],
];
for (const [name, actual, expected] of censusExpectations) {
  addAssertion('census', `census.${name}`, `${name}=${expected}`, actual === expected, actual);
}
addAssertion(
  'census',
  'census.invalidDrop.exact',
  'sole missing itemDefinitions drop is mob 50320 slot 6 item 5288',
  census.drops.invalidItemDefinitionDrops.length === 1
    && census.drops.invalidItemDefinitionDrops[0].mobId === 50320
    && census.drops.invalidItemDefinitionDrops[0].slot === 6
    && census.drops.invalidItemDefinitionDrops[0].itemId === 5288,
  census.drops.invalidItemDefinitionDrops,
);
addAssertion(
  'census',
  'census.lowLevel.zeroDistribution',
  'all 16 low-level aggro-zero mobs are the 8 Lv1 and 8 Lv10 ant workers',
  census.lowLevelAggro.aggroZeroByMinLevel['1'] === 8
    && census.lowLevelAggro.aggroZeroByMinLevel['10'] === 8,
  census.lowLevelAggro.aggroZeroByMinLevel,
);
addAssertion(
  'census',
  'census.speed.negativeBreakdown',
  '29 negative speeds are 22 x -10000 and 7 x -1000; positions randomwalk 28, statue 1',
  census.speed.negativeBySpeed['-10000'] === 22
    && census.speed.negativeBySpeed['-1000'] === 7
    && census.speed.negativeByPosition.randomwalk === 28
    && census.speed.negativeByPosition.statue === 1
    && census.speed.positionSpeed.fixed.negative === 0
    && census.speed.positionSpeed.statue.negative === 1,
  {
    bySpeed: census.speed.negativeBySpeed,
    byPosition: census.speed.negativeByPosition,
  },
);
addAssertion(
  'census',
  'census.fixedPositiveExample',
  'fixed mob 50386 carries positive runSpeed while its raw type still selects the fixed/statue initial sentinel',
  fixedOrStatueMobs.some((mob) => mob.id === 50386 && mob.runSpeed === 127 && mob.positionType === 'fixed'),
  fixedOrStatueMobs.find((mob) => mob.id === 50386) ?? null,
);
const seal1Mob = fixedOrStatueMobs.find((mob) => mob.id === 90200) ?? null;
addAssertion(
  'census',
  'census.statueNegativeExample',
  'statue mob 90200 is the sole negative fixed/statue row with runSpeed=-10000',
  seal1Mob?.runSpeed === -10000 && census.speed.fixedOrStatue.negative === 1,
  seal1Mob,
);
addAssertion(
  'census',
  'census.lowLevel.activeExample',
  'mantis 90174 and wolf 90173 are Lv1 but aggroRange=50',
  mobs.some((mob) => mob.id === 90174 && mob.aggroRange === 50)
    && mobs.some((mob) => mob.id === 90173 && mob.aggroRange === 50),
  {
    mantis: mobs.find((mob) => mob.id === 90174)?.aggroRange,
    wolf: mobs.find((mob) => mob.id === 90173)?.aggroRange,
  },
);

function toPpm(percent) {
  return truncTowardZero((1_000_000 * percent) / 100);
}

function scaledRoll(roll, dropMultiply) {
  return Math.min(1_000_000, truncTowardZero(roll / (float32(0.01) * dropMultiply)));
}

function dropHits(percent, roll, dropMultiply) {
  return scaledRoll(roll, dropMultiply) <= toPpm(percent);
}

function makeNpcMoney({ mobMoney, samplePercent, moneyMultiply, roll }) {
  const base = truncTowardZero((mobMoney * samplePercent) / float32(100));
  const total = truncTowardZero(roll * (float32(0.01) * moneyMultiply));
  return {
    base,
    low: base === 0 ? 0 : truncTowardZero(float32(0.8) * base),
    high: base === 0 ? 0 : truncTowardZero(float32(1.2) * base),
    total: Math.min(999_999_999, total),
  };
}

function encodeMoneyFields(amount) {
  const millions = Math.floor(amount / 1_000_000);
  let rest = amount % 1_000_000;
  const tenThousands = Math.floor(rest / 10_000);
  rest %= 10_000;
  const hundreds = Math.floor(rest / 100);
  const low = rest % 100;
  return { millions, tenThousands, hundreds, low };
}

function decodeMoneyFields(fields) {
  return fields.low + fields.hundreds * 100 + fields.tenThousands * 10_000 + fields.millions * 1_000_000;
}

const LOOT_BONUS_TABLE = Object.freeze({
  1: 1,
  2: 1.4,
  3: 1.6,
  4: 1.8,
  5: 2,
  6: 2.2,
  7: 2.6,
  8: 3,
});

function lootMoneyBonus(amount, memberCount, corpseMine) {
  if (corpseMine) return amount;
  const multiplier = LOOT_BONUS_TABLE[memberCount] ?? 3;
  return truncTowardZero(multiplier * amount);
}

function shareLootMoney(amount, memberLevels) {
  const levelSum = memberLevels.reduce((sum, level) => sum + level, 0);
  return memberLevels.map((level) => truncTowardZero(0.5 + (level / levelSum) * amount));
}

function lootAuthority({
  corpseType,
  ownerCharId,
  viewerCharId,
  groupTopCharId,
  viewerGroupTopCharId,
  corpseMinusViewerPartyEligible,
  ageSeconds,
}) {
  if (corpseType === 8) {
    if (ownerCharId === 0) return false;
    if (ageSeconds >= 120) return true;
    return viewerCharId === ownerCharId || viewerGroupTopCharId === groupTopCharId;
  }
  if (corpseType === 6) return viewerCharId === ownerCharId || corpseMinusViewerPartyEligible;
  return false;
}

function closeLootDecayAdjustment(corpseType, remainingItemCount) {
  if (remainingItemCount !== 0) return 0;
  return corpseType === 8 ? -180 : corpseType === 6 ? -3600 : 0;
}

function splitSkillExperience(allocatedPercent, totalExperience) {
  const product = allocatedPercent * totalExperience;
  const skillDeduction = truncTowardZero(float32(0.01) * product + float32(0.5));
  return { characterExperience: totalExperience - skillDeduction, skillDeduction };
}

function spawnChangeModSpeed({
  spawnType,
  baseRunSpeed,
  hpPercent,
  modifier,
  itemWeightPenalty = 0,
  hpRunSpeedTableValue,
}) {
  const pc = spawnType === 2 || spawnType === 22;
  const npc = spawnType === 4 || spawnType === 24;
  if (!pc && !npc) return null;
  const finalRaw = modifier + baseRunSpeed + (pc ? itemWeightPenalty : 0) + (hpRunSpeedTableValue - 100);
  const notifyValue = pc ? Math.min(255, Math.max(0, finalRaw)) : null;
  return { finalRaw, notifyValue };
}

const models = {
  dropConversionAndRoll: {
    source: 'read_npcbase_table + equip_spawn_npc static instruction model',
    fixtures: [
      { percent: 0.03, ppm: toPpm(0.03) },
      { percent: 0.3, ppm: toPpm(0.3) },
      { percent: 100, ppm: toPpm(100) },
    ],
    rollFixtures: [
      { name: 'below_boundary_default_multiplier', percent: 0.3, roll: 3000, multiply: 100, threshold: scaledRoll(3000, 100), hit: dropHits(0.3, 3000, 100) },
      { name: 'one_above_boundary_default_multiplier', percent: 0.3, roll: 3001, multiply: 100, threshold: scaledRoll(3001, 100), hit: dropHits(0.3, 3001, 100) },
      { name: 'scaled_x2_boundary', percent: 0.3, roll: 6000, multiply: 200, threshold: scaledRoll(6000, 200), hit: dropHits(0.3, 6000, 200) },
      { name: 'unit_roll64_default_multiplier', percent: 1, roll: 64, multiply: 100, threshold: scaledRoll(64, 100), hit: dropHits(1, 64, 100) },
      { name: 'full_roll_default_multiplier', percent: 100, roll: 1_000_000, multiply: 100, threshold: scaledRoll(1_000_000, 100), hit: dropHits(100, 1_000_000, 100) },
      { name: 'scaled_down_multiplier_1000', percent: 100, roll: 1_000_000, multiply: 1000, threshold: scaledRoll(1_000_000, 1000), hit: dropHits(100, 1_000_000, 1000) },
      { name: 'roll_cap_multiplier_50', percent: 100, roll: 1_000_000, multiply: 50, threshold: scaledRoll(1_000_000, 50), hit: dropHits(100, 1_000_000, 50) },
    ],
    invalidItem5288Outcome: 'item_id2idx(5288) == -1; equip_spawn_npc skips item creation without RNG crash',
  },
  moneyGenerationAndEncoding: {
    source: 'make_npc + get_loot_money_bonus_added static instruction model',
    generationFixtures: [
      makeNpcMoney({ mobMoney: 80, samplePercent: 100, moneyMultiply: 100, roll: 64 }),
      makeNpcMoney({ mobMoney: 100, samplePercent: 100, moneyMultiply: 100, roll: 120 }),
      makeNpcMoney({ mobMoney: 1_000_000, samplePercent: 100, moneyMultiply: 100, roll: 1_200_000 }),
      makeNpcMoney({ mobMoney: 7, samplePercent: 100, moneyMultiply: 100, roll: 7 }),
    ],
    encodingFixtures: [
      { amount: 0, fields: encodeMoneyFields(0), decoded: decodeMoneyFields(encodeMoneyFields(0)) },
      { amount: 80, fields: encodeMoneyFields(80), decoded: decodeMoneyFields(encodeMoneyFields(80)) },
      { amount: 1_234_567, fields: encodeMoneyFields(1_234_567), decoded: decodeMoneyFields(encodeMoneyFields(1_234_567)) },
      { amount: 999_999_999, fields: encodeMoneyFields(999_999_999), decoded: decodeMoneyFields(encodeMoneyFields(999_999_999)) },
    ],
    bonusFixtures: [1, 2, 3, 4, 5, 6, 7, 8, 12].map((members) => ({
      members,
      owner: false,
      amount: 1000,
      result: lootMoneyBonus(1000, members, false),
    })),
    oddUnitBonusFixtures: [1, 2, 3, 4, 5, 6, 7, 8].map((members) => ({
      members,
      owner: false,
      amount: 1,
      result: lootMoneyBonus(1, members, false),
    })),
    ownerFixture: { members: 4, owner: true, amount: 1000, result: lootMoneyBonus(1000, 4, true) },
    shareFixture: { amount: 1000, levels: [10, 20], shares: shareLootMoney(1000, [10, 20]) },
  },
  lootAuthorityAndClose: {
    source: 'has_loot_authority + start_loot_npc_corp + terminate_loot static instruction model',
    authorityFixtures: [
      { name: 'npc_owner_under_120', corpseType: 8, ownerCharId: 10, viewerCharId: 10, groupTopCharId: 1, viewerGroupTopCharId: 1, corpseMinusViewerPartyEligible: false, ageSeconds: 30, allowed: true },
      { name: 'npc_party_top_under_120', corpseType: 8, ownerCharId: 10, viewerCharId: 20, groupTopCharId: 1, viewerGroupTopCharId: 1, corpseMinusViewerPartyEligible: false, ageSeconds: 30, allowed: true },
      { name: 'npc_stranger_under_120', corpseType: 8, ownerCharId: 10, viewerCharId: 20, groupTopCharId: 1, viewerGroupTopCharId: 2, corpseMinusViewerPartyEligible: false, ageSeconds: 30, allowed: false },
      { name: 'npc_any_after_120', corpseType: 8, ownerCharId: 10, viewerCharId: 20, groupTopCharId: 1, viewerGroupTopCharId: 2, corpseMinusViewerPartyEligible: false, ageSeconds: 120, allowed: true },
      { name: 'npc_owner_zero', corpseType: 8, ownerCharId: 0, viewerCharId: 20, groupTopCharId: 0, viewerGroupTopCharId: 0, corpseMinusViewerPartyEligible: false, ageSeconds: 200, allowed: false },
      { name: 'player_owner', corpseType: 6, ownerCharId: 10, viewerCharId: 10, groupTopCharId: 1, viewerGroupTopCharId: 1, corpseMinusViewerPartyEligible: false, ageSeconds: 1000, allowed: true },
      { name: 'player_party', corpseType: 6, ownerCharId: 10, viewerCharId: 20, groupTopCharId: 1, viewerGroupTopCharId: 1, corpseMinusViewerPartyEligible: true, ageSeconds: 1000, allowed: true },
      { name: 'player_stranger', corpseType: 6, ownerCharId: 10, viewerCharId: 20, groupTopCharId: 1, viewerGroupTopCharId: 2, corpseMinusViewerPartyEligible: false, ageSeconds: 5000, allowed: false },
    ].map((fixture) => ({ ...fixture, actual: lootAuthority(fixture) })),
    closeDecayFixtures: [
      { corpseType: 8, remainingItems: 0, adjustmentSeconds: closeLootDecayAdjustment(8, 0) },
      { corpseType: 8, remainingItems: 1, adjustmentSeconds: closeLootDecayAdjustment(8, 1) },
      { corpseType: 6, remainingItems: 0, adjustmentSeconds: closeLootDecayAdjustment(6, 0) },
    ],
  },
  experienceAndAggro: {
    source: 'spawn_get_level_skill_experience_single + E83 formula dependency',
    skillSplitFixtures: [
      splitSkillExperience(0, 1000),
      splitSkillExperience(50, 1000),
      splitSkillExperience(100, 1000),
      splitSkillExperience(40, 8),
    ],
    considerCutoff: { consider: -3, awarded: false, considerMinus2: -2, allowedAtMinus2: true },
    lowLevelExperienceDouble: [
      { killerLevel: 10, doubles: true },
      { killerLevel: 11, doubles: false },
    ],
    canonicalAggroGate: { levelBelow20PassiveGatePresent: false, webTemporaryThreshold: 20 },
  },
  speedRecomputation: {
    source: 'make_spawn_npc + spawn_npc_goal + make_spawn_npc_announce + spawn_change_modspeed static instruction model',
    announcementFixtures: [
      { name: 'fixed_50386_before_announce', type: 'npc', spawnType: 4, baseRunSpeed: 127, postAnnounceModifierHint: 0, hpPercent: 100, hpRunSpeedTableValue: 100, expectedAnnouncementValue: 127, model: spawnChangeModSpeed({ spawnType: 4, baseRunSpeed: 127, hpPercent: 100, modifier: 0, hpRunSpeedTableValue: 100 }) },
      { name: 'statue_40088_before_announce', type: 'npc', spawnType: 4, baseRunSpeed: 120, postAnnounceModifierHint: 0, hpPercent: 100, hpRunSpeedTableValue: 100, expectedAnnouncementValue: 120, model: spawnChangeModSpeed({ spawnType: 4, baseRunSpeed: 120, hpPercent: 100, modifier: 0, hpRunSpeedTableValue: 100 }) },
      { name: 'negative_90200_after_announce', type: 'npc', spawnType: 4, baseRunSpeed: -10000, postAnnounceModifierHint: 0, hpPercent: 100, hpRunSpeedTableValue: 100, expectedAnnouncementValue: -10000, model: spawnChangeModSpeed({ spawnType: 4, baseRunSpeed: -10000, hpPercent: 100, modifier: 0, hpRunSpeedTableValue: 100 }) },
      { name: 'pc_low_hp_clamped_notification', type: 'pc', spawnType: 2, baseRunSpeed: 100, postAnnounceModifierHint: 0, hpPercent: 10, hpRunSpeedTableValue: 50, itemWeightPenalty: -80, expectedFinalRaw: -30, expectedNotifyValue: 0, model: spawnChangeModSpeed({ spawnType: 2, baseRunSpeed: 100, hpPercent: 10, modifier: 0, itemWeightPenalty: -80, hpRunSpeedTableValue: 50 }) },
      { name: 'pc_high_raw_notification_clamp', type: 'pc', spawnType: 2, baseRunSpeed: 130, postAnnounceModifierHint: 200, hpPercent: 100, hpRunSpeedTableValue: 100, expectedFinalRaw: 330, expectedNotifyValue: 255, model: spawnChangeModSpeed({ spawnType: 2, baseRunSpeed: 130, hpPercent: 100, modifier: 200, hpRunSpeedTableValue: 100 }) },
    ],
  },
};

addAssertion('model', 'model.drop.conversion', 'drop percent to ppm fixtures use x87 truncation', models.dropConversionAndRoll.fixtures[0].ppm === 300
  && models.dropConversionAndRoll.fixtures[1].ppm === 3000
  && models.dropConversionAndRoll.fixtures[2].ppm === 1_000_000
  && models.dropConversionAndRoll.fixtures.every((item) => item.ppm === truncTowardZero((1_000_000 * item.percent) / 100)), models.dropConversionAndRoll.fixtures);
addAssertion('model', 'model.drop.rollBoundary', 'drop roll boundary, x87 division truncation, multiplier scaling, and cap fixtures match', models.dropConversionAndRoll.rollFixtures[0].threshold === 3000
  && models.dropConversionAndRoll.rollFixtures[0].hit === true
  && models.dropConversionAndRoll.rollFixtures[1].threshold === 3001
  && models.dropConversionAndRoll.rollFixtures[1].hit === false
  && models.dropConversionAndRoll.rollFixtures[2].threshold === 3000
  && models.dropConversionAndRoll.rollFixtures[2].hit === true
  && models.dropConversionAndRoll.rollFixtures[3].threshold === 64
  && models.dropConversionAndRoll.rollFixtures[3].hit === true
  && models.dropConversionAndRoll.rollFixtures[4].threshold === 1_000_000
  && models.dropConversionAndRoll.rollFixtures[5].threshold === 100_000
  && models.dropConversionAndRoll.rollFixtures[6].threshold === 1_000_000, models.dropConversionAndRoll.rollFixtures);
addAssertion('model', 'model.money.generation', 'money generation fixtures match float32 factors, x87 0.01f total order, and truncation', models.moneyGenerationAndEncoding.generationFixtures[0].base === 80
  && models.moneyGenerationAndEncoding.generationFixtures[0].low === 64
  && models.moneyGenerationAndEncoding.generationFixtures[0].high === 96
  && models.moneyGenerationAndEncoding.generationFixtures[0].total === 63
  && models.moneyGenerationAndEncoding.generationFixtures[1].base === 100
  && models.moneyGenerationAndEncoding.generationFixtures[1].low === 80
  && models.moneyGenerationAndEncoding.generationFixtures[1].high === 120
  && models.moneyGenerationAndEncoding.generationFixtures[1].total === 119
  && models.moneyGenerationAndEncoding.generationFixtures[2].base === 1_000_000
  && models.moneyGenerationAndEncoding.generationFixtures[2].low === 800_000
  && models.moneyGenerationAndEncoding.generationFixtures[2].high === 1_200_000
  && models.moneyGenerationAndEncoding.generationFixtures[2].total === 1_199_999
  && models.moneyGenerationAndEncoding.generationFixtures[3].base === 7
  && models.moneyGenerationAndEncoding.generationFixtures[3].low === 5
  && models.moneyGenerationAndEncoding.generationFixtures[3].high === 8
  && models.moneyGenerationAndEncoding.generationFixtures[3].total === 6, models.moneyGenerationAndEncoding.generationFixtures);
addAssertion('model', 'model.money.encoding', 'all money chunk fixtures round-trip', models.moneyGenerationAndEncoding.encodingFixtures.every((item) => item.amount === item.decoded), models.moneyGenerationAndEncoding.encodingFixtures);
addAssertion('model', 'model.money.bonus', 'loot bonus table is 1/1.4/1.6/1.8/2/2.2/2.6/3 and owner path is unscaled', models.moneyGenerationAndEncoding.bonusFixtures[0].result === 1000
  && models.moneyGenerationAndEncoding.bonusFixtures[1].result === 1400
  && models.moneyGenerationAndEncoding.bonusFixtures[2].result === 1600
  && models.moneyGenerationAndEncoding.bonusFixtures[3].result === 1800
  && models.moneyGenerationAndEncoding.bonusFixtures[4].result === 2000
  && models.moneyGenerationAndEncoding.bonusFixtures[5].result === 2200
  && models.moneyGenerationAndEncoding.bonusFixtures[6].result === 2600
  && models.moneyGenerationAndEncoding.bonusFixtures[7].result === 3000
  && models.moneyGenerationAndEncoding.bonusFixtures[8].result === 3000
  && models.moneyGenerationAndEncoding.ownerFixture.result === 1000, models.moneyGenerationAndEncoding);
addAssertion('model', 'model.money.bonusOdd', 'truncated odd-unit loot bonus yields 1,1,1,2,2,2,3 for members 2..8', JSON.stringify(models.moneyGenerationAndEncoding.oddUnitBonusFixtures.slice(1).map((item) => item.result)) === JSON.stringify([1, 1, 1, 2, 2, 2, 3]), models.moneyGenerationAndEncoding.oddUnitBonusFixtures);
addAssertion('model', 'model.money.share', 'share formula yields 333 and 667 for levels 10/20', models.moneyGenerationAndEncoding.shareFixture.shares[0] === 333
  && models.moneyGenerationAndEncoding.shareFixture.shares[1] === 667, models.moneyGenerationAndEncoding.shareFixture);
addAssertion('model', 'model.loot.authority', 'all authority fixtures match the type8/type6 gates', models.lootAuthorityAndClose.authorityFixtures.every((item) => item.allowed === item.actual), models.lootAuthorityAndClose.authorityFixtures);
addAssertion('model', 'model.loot.closeDecay', 'empty type8/type6 close subtracts 180/3600 seconds', models.lootAuthorityAndClose.closeDecayFixtures[0].adjustmentSeconds === -180
  && models.lootAuthorityAndClose.closeDecayFixtures[1].adjustmentSeconds === 0
  && models.lootAuthorityAndClose.closeDecayFixtures[2].adjustmentSeconds === -3600, models.lootAuthorityAndClose.closeDecayFixtures);
addAssertion('model', 'model.experience.split', 'skill split matches 0/50/100 percent plus 40 percent of 8 x87 truncation fixtures', models.experienceAndAggro.skillSplitFixtures[0].skillDeduction === 0
  && models.experienceAndAggro.skillSplitFixtures[0].characterExperience === 1000
  && models.experienceAndAggro.skillSplitFixtures[1].skillDeduction === 500
  && models.experienceAndAggro.skillSplitFixtures[1].characterExperience === 500
  && models.experienceAndAggro.skillSplitFixtures[2].skillDeduction === 1000
  && models.experienceAndAggro.skillSplitFixtures[2].characterExperience === 0
  && models.experienceAndAggro.skillSplitFixtures[3].skillDeduction === 3
  && models.experienceAndAggro.skillSplitFixtures[3].characterExperience === 5, models.experienceAndAggro.skillSplitFixtures);
addAssertion('model', 'model.speed.recompute', 'announce recomputation fixtures match and fixed/statue initial sentinel is not a post-announce invariant', models.speedRecomputation.announcementFixtures[0].model.finalRaw === 127
  && models.speedRecomputation.announcementFixtures[1].model.finalRaw === 120
  && models.speedRecomputation.announcementFixtures[2].model.finalRaw === -10000
  && models.speedRecomputation.announcementFixtures[3].model.finalRaw === -30
  && models.speedRecomputation.announcementFixtures[3].model.notifyValue === 0
  && models.speedRecomputation.announcementFixtures[4].model.notifyValue === 255, models.speedRecomputation.announcementFixtures);

const findings = [
  {
    id: 'E117-F01',
    grade: 'A',
    statement: 'Mob 掉落不是死亡时重掷；spawn_npc_in_group 先 make_npc → add_npc → process_event_cause_trigger_effect(5) → make_spawn_npc_announce（内部 make_spawn_npc/add_spawn/equip_spawn_npc），在装备/构建阶段触发 16 槽掉落、随机属性与自动入包。',
    boundary: '尸体复制阶段无 RNG；运行态 RNG 状态与并发未采样。',
  },
  {
    id: 'E117-F02',
    grade: 'A',
    statement: 'read_npcbase_table 对两个 8 槽段以 x87 RC=3（控制字 0x0c）向零截断 trunc((1,000,000×percent)/100) 存为 ppm；equip_spawn_npc 对 lnumber(1,1,000,000) 以 FDIVP 计算 trunc(roll/(float32(0.01)×drop_multiply)) 并 clamp 到 1,000,000 再与槽 ppm 比较。因此 3000/3001 边界保持 3000/3001，roll=64、倍率 100 向零截断为 64。',
    boundary: 'drop_multiply 默认 100 的 gamed/属性链路为既有静态证据；运行期热改倍率未采样。',
  },
  {
    id: 'E117-F03',
    grade: 'A',
    statement: '28,928 个掉落槽中仅 mob 50320/slot 6/item 5288 在 itemDefinitions 中不存在；equip_spawn_npc 先做 item_id2idx != -1 检查，因此静态路径会跳过该件而非构造空 itembase。',
    boundary: '未见运行态日志；数据库修复策略留给数据/正向任务。',
  },
  {
    id: 'E117-F04',
    grade: 'A',
    statement: 'make_npc 以 x87 RC=3 生成金额：base=trunc((Mob.money×sample)/float32(100))，low/high=trunc(float32(0.8/1.2)×base)，total=trunc(roll×(float32(0.01)×moneyMultiply)) 后 clamp 999,999,999；默认倍率 100 时 roll=64/120/1,200,000 得 63/119/1,199,999。金额按百万/万/百/个位分段；开尸体/领取时重组并清零分段，避免重复领取同一“金钱字段”。',
    boundary: '金钱倍率热改、DB 保存失败与跨进程重连一致性未闭合。',
  },
  {
    id: 'E117-F05',
    grade: 'A',
    statement: 'NPC 尸体(type8) 打开前 120 秒仅 owner 或同队伍 top 可开；超过 120 秒任何人可开，但 owner==0 始终拒绝；首次打开要求未开启且尸体年龄<180 秒；被占用时返回 MsgNoArg 0x45/0x10，无权限返回 0x46/0x10。',
    boundary: '同 tick 多客户端竞态、断线清理和异常 corpse 字段未动态验证。',
  },
  {
    id: 'E117-F06',
    grade: 'A',
    statement: '组队金钱分配先取距离≤500、存活且非 0x200 状态的 8 槽成员；非 corpse-owner 按人数倍率 1/1.4/1.6/1.8/2/2.2/2.6/3 放大并沿 x87 RC=3 向零截断，再按 trunc(0.5 + amount×(level/levelSum)) 逐人分配并保存；amount=1 时 2..8 人结果为 1/1/1/2/2/2/3。',
    boundary: '队伍快照刷新、掉线重排与保存失败重试未采样。',
  },
  {
    id: 'E117-F07',
    grade: 'A',
    statement: 'DoUpLootCorpse(0x8017) 静态只调用 start_loot_npc_corp(type8)，没有调用 start_loot_pl_corp(type6)；DoUpLootDone(0x8020) 调 terminate_loot，空尸体关闭时 type8 倒扣 180 秒、type6 倒扣 3600 秒。',
    boundary: 'type6 可能由其他入口或保留代码路径调用，本轮未证明在线可达性。',
  },
  {
    id: 'E117-F08',
    grade: 'A',
    statement: 'DoLootCorpseContainer 下行固定 opcode 0x001b、declaredLength=440、wire=444、payload=436；容器最多打包 8 个首槽/副槽物品后调用 process_loot_money，响应时序由同一函数内静态顺序固定。',
    boundary: '客户端 UI 与运行态乱序/乱码容错未采样。',
  },
  {
    id: 'E117-F09',
    grade: 'A/B',
    statement: '经验包装先按 get_consider<-2 归零，再以 product=分配字节×总经验、skill=trunc(float32(0.01)×product+float32(0.5)) 在 x87 RC=3 下分账（40%×8 得 3），余量归角色；E83 的等级≤10 双倍只作用于击杀经验，不构成 Lv<20 被动 AI 门控。',
    boundary: '击杀事件到经验通知的在线完整调用栈未采样；E83 公式与失败域见既有证据。',
  },
  {
    id: 'E117-F10',
    grade: 'A',
    statement: 'canonical aggro 数据与静态链均无 Lv<20 被动阈值：476 条 minLevel<20 Mob 中 460 条 aggroRange>0；mantis 90174 与 wolf 90173 均 Lv1/aggroRange=50。Web 的 lowLevelPassiveThreshold=20 必须继续标为 web-replica-temporary。',
    boundary: '未取得实时索敌边界轨迹；E104-R01/R02 保留。',
  },
  {
    id: 'E117-F11',
    grade: 'A',
    statement: 'make_spawn_npc 对 fixed/statue 初始 -10000，但 make_spawn_npc_announce 随后无条件 spawn_change_modspeed，以 spawn+0xb98 + 基础速度 + 权重修正 + HP 跑速表差值覆盖 spawn+0xb50；.text 仅在六个 buff/debuff/player effect helper 写 +0xb98，未见 spawn 初始化写入。',
    boundary: '因此 37 条非负 fixed/statue 行在 announce 后不是持久负速；fixed/statue 是否在 chase/AI 另有状态门需要动态与调用图确认。',
  },
  {
    id: 'E117-F12',
    grade: 'A/B',
    statement: '跨模块状态机可以静态串成 attack/battle → kill/corpse → loot open/container/money → pick/close → experience 通知，但 E106/E109 的 opaque 字节、session 绑定、0x0083 无直接生产者、type6 loot 路径和在线运行态仍为显式 blocker。',
    boundary: '本轮静态与端口探针不能替代原服抓包；不宣称 1:1 运行态闭合。',
  },
];

const residuals = [
  ['E117-R01', 'B', '击杀事件到经验/尸体状态跃迁的在线顺序、延迟与并发', '原游戏服务未运行且测试主机 11 个端口均超时；需隔离克隆服抓取 attack→death→corpse→loot→reward 全链。'],
  ['E117-R02', 'B', 'drop_multiply / money_multiply 默认值、GM 热改与多线程读取的运行时一致性', '现有静态链锚定缩放入口，但无热改抓包或 DB/内存快照；需隔离 GM 命令测试与并发采样。'],
  ['E117-R03', 'B', 'lnumber 随机流与 add_itemins_randomstat 随机属性流的精确状态、种子与外部位宽', '本轮仅确认调用点与缩放边界；需恢复 lnumber 底层随机流并做固定种子/动态对拍。'],
  ['E117-R04', 'B', '0x8017 对 player corpse(type6) 的路由缺口', 'DoUpLootCorpse 静态只调 start_loot_npc_corp；需全扫间接生产者/其它 opcode 并做 PvP 尸体抓包。'],
  ['E117-R05', 'B', 'fixed/statue 在 announce 重算后的追击/移动状态门', '需对 21 fixed 与 17 statue 做 AI 调用图审计与 10 秒位移/受击/HP 变化运行态矩阵。'],
  ['E117-R06', 'B', 'group random loot 的分配失败、任务输入与回滚语义', 'allocate_loot_member 最多 20 次且存在多分支；需故障注入与 8 人并发拾取测试。'],
  ['E117-R07', 'B', '组队成员快照、距离 500 边界、掉线/disband 与 share_loot_money 保存失败', '需在隔离环境记录 1..8 人、跨区、死亡、断线和 DB 超时场景。'],
  ['E117-R08', 'B', '0x8013/0x0083 未初始化字节与 0x001b 物品种类/数量上限的异常容错', '静态只知道写入口缺失；需对 wire+11、payload+3、DoGetNewScribeArt payload+2..3 与 LootCorpseContainer 满载做字节采样和客户端容错测试。'],
  ['E117-R09', 'B', '0x8006/0x8029/0x805e 跨 session 授权缺口与故障补偿', '静态存在 spawnId 不绑定、重量/全局链表无回滚、itembase 未判空；需隔离双会话负测和分配器故障注入。'],
  ['E117-R10', 'B', '0x0083 DoPlayerChangeWeapon 与 0x8014 PickMoney 深层消费者/生产者', '0x0083 .text 无直接 caller；0x8014 金额与来源分支未闭合；需间接引用扫描与在线时序。'],
  ['E117-R11', 'B', '多客户端同 tick 开同一尸体、拾取与关闭的状态竞争', '静态读改写无锁语义不可由单线程反编译证明；需受控并发抓包与状态断言。'],
  ['E117-R12', 'C', '运行态环境当前不可达', '2026-12-18T08:49:43Z 无凭据 TCP 探针到 192.168.150.128:22/3306/9 个目标端口全部 timeout；E92 冻结快照亦显示游戏进程未运行；只读边界禁止启动服务/写库/注入抓包。'],
].map(([id, grade, question, blocker]) => ({
  id,
  grade,
  status: 'blocked',
  question,
  blocker,
  staticOnly: true,
  runtimeClaim: false,
}));

const acceptanceTargets = [
  ['E117-TA01', 'A', 'Mob 在 spawn/equip 阶段按 16 槽、百分比→ppm 与 roll/drop_multiply 公式生成掉落；尸体只复制，不重掷。', 'E117-R02/R03'],
  ['E117-TA02', 'A', '金额生成、十进制分段、尸体重组与人数倍率/等级分享全部按 x87 RC=3 顺序和奇数边界夹具覆盖（63/119/1,199,999、倍率 1/1/1/2/2/2/3）；owner 路径不应用组倍率。', 'E117-R02/R07'],
  ['E117-TA03', 'A/B', 'loot authority、180 秒开尸年龄、120 秒 owner 独占、empty close 倒扣与 type6/type8 分离均显式测试。', 'E117-R01/R04/R11'],
  ['E117-TA04', 'A', '0x8017→0x001b 与 0x8020→close 的 framing/容器顺序固定；客户端实现不得臆测未初始化字节。', 'E117-R08'],
  ['E117-TA05', 'A', '经验结算保持 E83/E117 的 consider 门、低等级双倍与 skill=trunc(float32(0.01)×product+float32(0.5)) 的 x87 分账顺序；不得把 Lv<20 被动阈值回填为 canonical AI。', 'E117-R01/R12'],
  ['E117-TA06', 'A/B', '产品对 fixed/statue 不得仅靠 announce 后 -10000 假设静止；需按 positionType 与权威速度/状态门共同约束，并保留负 runSpeed 的 0 移动语义。', 'E117-R05'],
  ['E117-TA07', 'A/B', '0x8006/0x8029/0x805e/0x8013 的安全边界、错误码、opaque 默认值与失败补偿按 E106/E109 显式命名，不直接复制静态缺口。', 'E117-R08/R09/R10'],
  ['E117-TA08', 'B/C', '接入前用隔离原服或等价权威回放补齐运行态 golden；当前只接受 staticOnly=true、runtimeClaim=false。', 'E117-R01/R11/R12'],
].map(([id, grade, requirement, residualRefs]) => ({ id, grade, requirement, residualRefs }));

const implementationRequirements = [
  ['E117-IR01', '掉落在实体构建阶段生成并持久拥有于尸体，不得死亡时重复掷骰；16 槽索引保持 1..8/9..16 双段布局。'],
  ['E117-IR02', '概率比较须使用 x87 RC=3 向零截断的 ppm 与 FDIVP 缩放：trunc(roll/(float32(0.01)×drop_multiply)) 后 clamp；RNG 必须可注入以做固定种子黄金测试。'],
  ['E117-IR03', '金额使用整数累计与 x87 RC=3 边界顺序：base/low/high 按 float32 常量计算，total 按 roll×(float32(0.01)×moneyMultiply) 计算；分段编码/重组与 999,999,999 上限均写入合同。'],
  ['E117-IR04', '组队金钱快照按 8 槽、存活、距离≤500、非 0x200 过滤；倍率表与逐人 trunc(0.5 + amount×(level/levelSum)) 顺序不可交换。'],
  ['E117-IR05', 'loot 状态需记录 opened/looter/owner/age；错误码 0x45/0x10 与 0x46/0x10 分开，关闭仅由当前 looter 执行。'],
  ['E117-IR06', 'type8 与 type6 尸体分开建模；在确认 type6 入口前不要把 start_loot_pl_corp 硬接到 0x8017。'],
  ['E117-IR07', 'LootCorpseContainer 精确输出 444B wire、opcode 0x001b，最多 8 件首/副槽物品，并在同一打开事务触发金钱重组。'],
  ['E117-IR08', '经验按 E83 的 x87 RC=3 顺序执行，skill=trunc(float32(0.01)×product+float32(0.5))；consider<-2 先短路，技能满级溢出退回必须保留。'],
  ['E117-IR09', 'aggro/consider 使用 E104 的 3D 平方距离与 <= 边界；Web 低级被动继续独立标临时规则。'],
  ['E117-IR10', '固定/雕像生物的静止策略必须同时记录 announce 重算结果与独立 positionType 门，禁止把负数缺省化成 100。'],
  ['E117-IR11', '0x8006/0x8029/0x805e/0x8013 必须应用 E106/E109 的状态门、响应 framing 与未初始化字节显式策略；安全缺口不得原样暴露。'],
  ['E117-IR12', '所有 blocked 项须在隔离环境以抓包、故障注入和固定 RNG 对拍关闭；未关闭前只允许静态合同与合成夹具。'],
].map(([id, requirement]) => ({ id, requirement, status: 'implementation-contract', runtimeClaim: false }));

const protocolStateMachine = {
  commonHeader: [
    { offset: 0, bytes: 2, type: 'u16', name: 'magic', value: 45964 },
    { offset: 2, bytes: 2, type: 'u16', name: 'declaredLength' },
    { offset: 4, bytes: 2, type: 'u16', name: 'opcode' },
    { offset: 6, bytes: 2, type: 'u16', name: 'timecode' },
  ],
  wireFormula: 'wireBytes=declaredLength+4; payloadBytes=declaredLength-4',
  routes: [
    { opcode: '0x8006', name: 'DoUpStartAttack', producer: 'client builder 0x00450340', consumer: 'zoned 0x08094588', payload: '2B opaque selectedOrSelfId; server reads no packet', stateRules: ['session spawn required', 'spawn+0xb54 bit0 required', 'spawn+0x170 bit0x200 reject', 'spawn+0x184 in 4/5/6 reject', 'existing battle deletes then syncs without rebuild'], nextSources: ['E106'] },
    { opcode: '0x8013', name: 'DoUpPickItem', producer: 'client builder 0x00450bd0', consumer: 'zoned 0x080cc6a4', payload: '6B: SpawnId u16, SlotType u8, unwritten pad u8, ItemNo u16', stateRules: ['session spawn type2', '(spawn+0x170 & 0x3a80)==0', 'player+0x844==0', 'slot1 loot query; slot12 loot normal; others by table'], nextSources: ['E109'] },
    { opcode: '0x8014', name: 'DoUpPickMoney', producer: 'legacy client route', consumer: 'zoned 0x081012fc', payload: 'opaque deep amount/source fields', stateRules: ['SlotType 0..5 player-money; 6 ground-money', 'result 1→0x14; result 3→0x15'], nextSources: ['E109'] },
    { opcode: '0x8017', name: 'DoUpLootCorpse', producer: 'client route', consumer: 'zoned 0x080c91e0', payload: '9B upstream record: player_sp id u16 and corpse_sp id u16 in second word area', stateRules: ['player alive and state not 4/5/6', 'corpse type8 only in audited static path', 'start_loot_npc_corp'], nextSources: ['E117'] },
    { opcode: '0x8020', name: 'DoUpLootDone', producer: 'client route', consumer: 'zoned 0x080c9e0c', payload: '9B upstream record; player_sp id u16', stateRules: ['player spawn type2 required', 'terminate_loot(player,1)'], nextSources: ['E117'] },
    { opcode: '0x8029', name: 'DoUpDropHeld', producer: 'client builder 0x00450cd0', consumer: 'zoned 0x080cd2c4', payload: '2B selectedOrSelfId interpreted directly as spawnId; session unused', stateRules: ['find_spawn(payload.spawnId)', 'dead/state gates', 'drop_helditem_announce', 'save only on success'], nextSources: ['E106'] },
    { opcode: '0x805e', name: 'DoUpUseItem', producer: 'client builder 0x00452eb0', consumer: 'zoned 0x08098370', payload: '6B: id u16, slotType u8, unwritten u8, slotNo u16 low byte consumed', stateRules: ['session spawn type2', 'dead/state gates', 'is_valid_slotno→get_items_idx→84B slot stride', 'dispatch type6 artbook or type8 dye'], nextSources: ['E106'] },
    { opcode: '0x001b', name: 'DoLootCorpseContainer', producer: 'zoned 0x080ca118', consumer: 'client UI consumer blocked', payload: 'container 436B payload; headerLength=440; wire=444', stateRules: ['max 8 carried items from primary/secondary corpse slots', 'followed immediately by process_loot_money in start_loot_npc_corp'], nextSources: ['E95', 'E117'] },
    { opcode: '0x0083', name: 'DoPlayerChangeWeapon', producer: 'zoned 0x080d0ca4; no .text direct producer', consumer: 'client consumer blocked', payload: '16B opaque copied from source +4..+23', stateRules: ['532B queue stride', 'rewrites 24B wire header'], nextSources: ['E109'] },
  ],
  transitionTable: [
    ['idle/attack input', '0x8006', 'session spawn gates; battle flag +0x10; state +0x184', 'battle exists → delete and sync; absent → make/add battle → sync'],
    ['combat resolution', 'E84 melee chain', 'damage/crit/miss/blur/evade/parry/block', 'damage applied to HP/battle targets; exact kill trigger remains runtime-gated'],
    ['death/corpse', 'spawn_killed_spawn / status_killed_spawn → make_npc_corpse_announce', 'consider / authority / corpse type', 'type8 NPC corpse copies inventory/money; no new RNG'],
    ['open corpse', '0x8017', 'alive, corpse type8, age<180, loot authority', 'set being-looted/state 2/0/4/0; build 0x001b; process money'],
    ['pick item', '0x8013 slot12 normal / slot1 query', 'player state +0x184==2, +0x188==4', 'group random or direct slot transfer, weight/task/look/save'],
    ['close corpse', '0x8020', 'corpse being-looted and same looter', 'clear loot fields; send CloseLoot; empty corpse age back-offset -180s/-3600s'],
    ['reward experience', 'E83/E117 wrapper', 'get_consider>=-2', 'skill allocation split, level/skill updates, notifications 0x130/0x131'],
  ],
};

const contractDocument = {
  schema: 'gayax-e117-combat-protocol-runtime-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  routeContract: {
    primaryRoutes: ROUND.primaryRoutes,
    relatedRoutes: ROUND.relatedRoutes,
    proposalOnly: true,
    statusProposal: {
      from: 'B-partial',
      to: 'B-partial',
      reason: '新增静态掉落/金钱/尸体/经验包装与速度重算证据，但运行态抓包、固定 RNG、type6 路由、AI 追击门与并发仍 blocked。',
    },
  },
  evidenceBoundary: {
    staticOnly: true,
    runtimeClaim: false,
    liveCapture: false,
    syntheticExecution: false,
    productRuntimeModified: false,
    originalAssetsModified: false,
    sharedIndexesModified: false,
    gitMutated: false,
    summary: '仅只读静态分析 canonical zoned/gamed/content 与既有冻结证据，并运行脚本内确定性公式模型；无在线执行声明。',
  },
  protocolStateMachine,
  spawnDropContract: {
    producerOrder: ['make_npc', 'add_npc', 'process_event_cause_trigger_effect(5)', 'make_spawn_npc_announce', 'make_spawn_npc', 'add_spawn', 'equip_spawn_npc', 'autoequip_iteminstance', 'autoinventory_iteminstance'],
    slots: { primary: '1..8 => item+0x3c.. probability+0x7c..', secondary: '9..16 => item+0x5c.. probability+0x9c..' },
    databaseProbability: 'x87 RC=3 trunc((1,000,000 × percent) / 100)',
    roll: 'lnumber(1,1,000,000) → clamp(x87 RC=3 trunc(roll / (float32(0.01f) × drop_multiply)), 1,000,000) via FDIVP; roll=64,multiply=100 → 64',
    match: 'scaledRoll <= storedPpm && itemId != 0 && item_id2idx(itemId) != -1',
    generatedItem: 'make_iteminstance; if item type==5 && attributeMask bit0x2000==0 then add_itemins_randomstat; autoequip_iteminstance; free wrapper',
    equipOrInventory: 'autoequip writes equip slots when equipped else autoinventory merges stack <100 or uses carry slot/item',
    corpseCopy: 'make_npc_corpse/make_npc_corpse_announce copy inventory; no RNG in corpse copy',
    spawnGroupSeparation: 'spawn_item_in_group / spawn_money_in_group create SPAWN_ITEM/SPAWN_MONEY group respawns, not mob death loot',
  },
  moneyContract: {
    makeNpc: {
      base: 'x87 RC=3 trunc((Mob.money × NPCSample+0x54) / float32(100))',
      range: 'base==0 ? 0 : number(x87 RC=3 trunc(float32(0.8f)×base), x87 RC=3 trunc(float32(1.2f)×base))',
      total: 'min(999,999,999, x87 RC=3 trunc(roll × (float32(0.01f) × money_multiply)))',
      encode: 'millions*1,000,000 + tenThousands*10,000 + hundreds*100 + low',
      reconstructAndZeroFields: 'get_loot_money_bonus_added reads both type8 and type6 corpse chunk layouts and clears them',
    },
    group: {
      memberFilter: '8 group slots; alive; non-zero; not 0x200; get_spawn_distance <= 500.0f; accumulate levelSum',
      ownerBypass: 'type6 corpse owner returns amount unscaled; type8 is never corpse-mine',
      bonusByMemberCount: LOOT_BONUS_TABLE,
      bonus: 'x87 RC=3 trunc(multiplier × amount); amount=1, members 2..8 → 1/1/1/2/2/2/3',
      shareFormula: 'x87 RC=3 trunc(0.5 + amount × (level / levelSum)); levels 10/20, amount 1000 → 333/667',
    },
  },
  lootContract: {
    openAuthority: {
      type8: 'owner!=0; age<120s only owner or same group top; age>=120s any viewer',
      type6: 'only owner or eligible party member in audited branch',
      failureCodes: { noAuthority: { parent: '0x46', arg: '0x10' }, busyOtherLooter: { parent: '0x45', arg: '0x10' } },
    },
    firstOpen: 'beingLooted==0 && now-deathTime<180',
    playerStateOnOpen: { spawn: 'spawn+0x184=2, +0x188=0, +0x18c=4, +0x190=0', flags: 'spawn+0x170 |= 4', corpse: 'corpse beingLooted=1/looterId=playerSpawnId' },
    container: 'DoLootCorpseContainer 0x001b declaredLength=440 wire=444; max 8 items; primary slot type5, secondary type6; then process_loot_money',
    groupRandomFlag: 'player+0xb94 != 0 && group+0x280==1 && group+0x281>=2',
    close: 'terminate_loot asserts beingLooted and matching looter; clears state/flags/sync and sends CloseLoot; empty age -=180s(type8)/-=3600s(type6)',
    routeGap: 'DoUpLootCorpse invokes start_loot_npc_corp only; type6 start_loot_pl_corp has no audited route from 0x8017',
  },
  experienceAndCombatContract: {
    wrapper: 'consider<-2 returns 0; otherwise E83 condition calc → product=allocatedByte×xp → skillDeduct=x87 RC=3 trunc(float32(0.01)×product+float32(0.5)) → char XP then skill XP; 40%×8 → 3; write guidelines',
    dependency: 'E83 closed base XP, party multipliers, level<11 double, skill split/overflow, death loss; E117 reuses without redefining',
    lowLevelRule: 'killerLevel<=10 doubles experience only; it is not an aggro threshold',
  },
  aiAggroAndSpeedContract: {
    canonicalAggro: 'E104: scaled=(100+1.5×MET)×raw/100; 3D squared distance <=; no Lv<20 passive gate in audited chain',
    webTemporary: { name: 'lowLevelPassiveThreshold', value: 20, source: 'web-replica-temporary', forbiddenBackfill: true },
    census: {
      minLevelBelow20: census.levels.minLt20,
      activeBelow20: census.lowLevelAggro.aggroPositive,
      zeroBelow20: census.lowLevelAggro.aggroZero,
      examples: ['90174 mantis Lv1/aggro50', '90173 wolf Lv1/aggro50'],
    },
    initialSpawnSpeed: {
      value: 'signed16(Mob.runSpeed); if raw positionType in {0,3} subtract 10000',
      goalStore: 'spawn+0x1c4 stores raw positionType; spawn_npc_goal only randomizes offset when raw type==2',
      announceOverwrite: 'make_spawn_npc_announce unconditionally calls spawn_change_modspeed(spawn,0) after stat adjustments',
    },
    modSpeedRecompute: 'spawn+0xb50 = spawn+0xb98 + baseSpeed + itemWeightPenalty(PC only) + (hp_run_speed_table[class,hpPct]-100)',
    modifierScan: 'text references show reads in spawn_change_modspeed and writes only in 6 buff/debuff/player effect helpers; no spawn initializer write found',
    correctedConclusion: '37 non-negative fixed/statue rows do not remain at -10000 after announce under the static default modifier=0 path; 29 negative runSpeed rows stay negative unless a later modifier changes them',
    remainingQuestion: 'separate positionType/AI movement gate after announce and runtime effect order',
  },
  runtimeProbe: {
    status: 'blocked',
    snapshot: { localTime: '2026-12-18T16:49:43+08:00', utc: '2026-12-18T08:49:43Z' },
    method: 'no-credential read-only TCP connect probe',
    host: '192.168.150.128',
    ports: [22, 3306, 36000, 37000, 38000, 44000, 45000, 46000, 46001, 48000, 48399],
    result: 'all 11 connections timed out after sandbox escalation; no credential was used or written',
    priorSnapshot: {
      source: 'E92 evidence.json',
      snapshotAtUtc: '2026-12-17T20:05:09Z',
      gameProcesses: [],
      observedGameTargetPorts: [],
      note: 'E92 read-only SSH snapshot found only sshd/portmap/mysqld/sendmail/rpc.statd; starting services would violate read-only boundary.',
    },
  },
  findings,
  residuals,
  acceptanceTargets,
  implementationRequirements,
  statusProposals: [
    { route: 'RR-11-U05', current: 'B-partial', proposal: 'B-partial', reason: '掉落/金钱/AI残余与速度重算增补，但 flee/cast/运行态并发未闭合。' },
    { route: 'RR-11-U07', current: 'B-partial', proposal: 'B-partial', reason: 'aggro 无低级门与数据 census 加固，但实时边界和 fixed/statue 移动门仍开放。' },
    { route: 'RR-16-U02', current: 'B-partial', proposal: 'B-partial', reason: 'loot/attack/useItem 状态机集成，但 opaque 字节、异常失败域和运行态未闭合。' },
    { route: 'RR-16-U05', current: 'B-partial', proposal: 'B-partial', reason: '协议 framing/route 证据增补，但 0x0083 生产者、0x8014 深链与消费者未闭合。' },
  ],
  readonlyBoundary: {
    allowedOutputs: [
      scriptRelativePath,
      outputDirectoryRelative,
      'Gayax逆向知识库/06-分析轮次/2026-12-18-65-RR-11-RR-16-E117-协议状态机战斗AI仇恨范围与掉落运行态.md',
    ],
    originalServerAccess: 'read-only TCP connect probe only; no login, no write, no service start',
    credentialsWritten: false,
  },
};

const residualsDocument = {
  schema: 'gayax-e117-combat-protocol-runtime-residuals-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  date: ROUND.date,
  round: ROUND.index,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  residuals,
  blockedSummary: {
    total: residuals.length,
    allStatusBlocked: residuals.every((item) => item.status === 'blocked'),
    liveRuntimeAvailable: false,
    reasonCodes: ['no-live-server', 'no-live-capture', 'no-fixed-rng', 'type6-route-unproven', 'concurrency-unobserved'],
  },
};

const schemaDocument = {
  schema: 'gayax-e117-combat-protocol-runtime-schema-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  description: 'Static contract, deterministic models, census, residuals, and readback manifest for E117.',
  requiredTopLevelFiles: OUTPUT_NAMES,
  profiles: {
    'contract.json': ['schema', 'schemaVersion', 'round', 'routeContract', 'evidenceBoundary', 'protocolStateMachine', 'spawnDropContract', 'moneyContract', 'lootContract', 'experienceAndCombatContract', 'aiAggroAndSpeedContract', 'runtimeProbe', 'findings', 'residuals', 'acceptanceTargets', 'implementationRequirements', 'statusProposals', 'readonlyBoundary'],
    'evidence.json': ['schema', 'schemaVersion', 'round', 'scope', 'staticOnly', 'runtimeClaim', 'inputArtifacts', 'dependencyArtifacts', 'binaryEvidence', 'dataCensus', 'deterministicModels', 'protocolEvidence', 'runtimeProbe', 'findings', 'residuals', 'implementationRequirements', 'assertions', 'summary', 'readonlyBoundary'],
    'residuals.json': ['schema', 'schemaVersion', 'evidenceId', 'date', 'round', 'status', 'staticOnly', 'runtimeClaim', 'residuals', 'blockedSummary'],
    'manifest.json': ['schemaVersion', 'artifact', 'evidenceId', 'round', 'generatedBy', 'script', 'schema', 'contract', 'evidence', 'residuals', 'expectedFiles', 'selfExcluded', 'readbackContract', 'readonlyBoundary'],
  },
  constraints: {
    uniqueAssertionIds: true,
    deterministicJson: true,
    manifestExcludesSelf: true,
    unexpectedTopLevelEntriesForbidden: true,
    runtimeClaimMustRemainFalse: true,
  },
};

const protocolEvidence = {
  downlinkEntry: lootDownlinkEntry,
  protocolByteAnchors,
  priorHandlerEvidence: [
    { evidenceId: 'E106', logicalPath: 'gayax-web/output/reverse-e106-zoned-handlers/evidence.json', routes: ['0x8006', '0x8029', '0x805e'], sha256: 'aeb68288729524b9514867990304909b3a668570cfdb08dad748da23655803ba' },
    { evidenceId: 'E109', logicalPath: 'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json', routes: ['0x8013', '0x8014', '0x0083'], sha256: 'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f' },
  ],
};

const runtimeProbeEvidence = {
  status: 'blocked',
  localTime: '2026-12-18T16:49:43+08:00',
  utc: '2026-12-18T08:49:43Z',
  credentialsUsed: false,
  command: 'Node net.createConnection probe in a read-only sandbox-escalated process',
  results: [22, 3306, 36000, 37000, 38000, 44000, 45000, 46000, 46001, 48000, 48399].map((port) => ({
    host: '192.168.150.128',
    port,
    connected: false,
    error: 'timeout',
  })),
  priorEvidence: {
    id: 'E92',
    snapshotAtUtc: '2026-12-17T20:05:09Z',
    evidenceSha256: 'cf58b127a97e6ba55337d572b3df472fc9de71395832473b7424296d5544dea3',
    gameProcesses: [],
    targetPortsObservedListening: [],
    blocker: 'Only sshd/portmap/mysqld/sendmail/rpc.statd were running; starting game services or writing DB would violate the read-only boundary.',
  },
};

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  syntheticExecution: false,
  productRuntimeModified: false,
  sharedIndexesModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note: '只读分析 canonical ELF/JSON、既有冻结证据并运行确定性纯函数夹具；未抓包、未登录、未写库、未启停原服务、未修改产品/共享台账/Git。',
};

const evidenceDocument = {
  schema: 'gayax-e117-combat-protocol-runtime-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  scope: {
    included: [
      'zoned spawn/equip drop generation, money generation, corpse copy and loot open/pick/close',
      'group loot authority, money bonus/share and empty-corpse decay adjustment',
      'experience wrapper, skill split, low-level exp rule and consider cutoff reuse',
      'E104/E106/E109/E84 cross-module state machine integration and explicit opaque-byte residuals',
      'canonical mob/item/aggro/speed census and no-credential runtime availability probe',
    ],
    excluded: [
      'live original-client/server capture, database writes, service start/restart',
      'full client UI/audio/animation consumption of loot and reward packets',
      'fixed-seed equivalence for lnumber/random streams',
      'complete fixed/statue chase AI gate and multi-client race semantics',
    ],
    modelCaveat: 'models.* 是把静态公式固化为确定性解释模型，并用 IEEE-754 binary64 复现已锚定的 x87 RC=3 截断边界；它们不是原版服务端执行结果，也不构成 runtimeClaim，极端尾数仍需在线对拍。',
  },
  staticOnly: true,
  runtimeClaim: false,
  inputArtifacts: verifiedInputs,
  dependencyArtifacts: verifiedDependencies,
  binaryEvidence: {
    elfMapping: { programHeaderOffset: phoff, programHeaderEntrySize: phentsize, programHeaderCount: phnum, segments },
    functionSpans: functionEvidence,
    constants: constantEvidence,
    protocolByteAnchors,
    positionTypeAnchors,
    x87TruncationAnchors,
    fieldWriteScan: {
      scope: 'analyzed Ghidra .text instruction scan for offsets 0xb98 and 0x5cc; raw bytes re-verified below',
      readingMode: 'signed field offset +0xb98 on spawn; Ghidra decompiler displays ushort* +0x5cc',
      sites: modifierWriteEvidence,
      modifierWriterFunctions: [
        'do_buff_effect_changespeed',
        'do_buff_effect_root',
        'do_debuff_effect_changespeed',
        'do_debuff_effect_root',
        'do_player_effect_changespeed',
        'do_player_effect_root',
      ],
      initializerWriteFound: false,
      interpretation: 'spawn is lmemset(0,0x14d0); no static initializer writes +0xb98; announce then calls spawn_change_modspeed unconditionally.',
    },
  },
  dataCensus: census,
  deterministicModels: models,
  protocolEvidence,
  runtimeProbe: runtimeProbeEvidence,
  findings,
  residuals,
  implementationRequirements,
  assertions,
  summary: {
    assertionCount: assertions.length,
    passedAssertions: assertions.filter((assertion) => assertion.pass).length,
    failedAssertions: assertions.filter((assertion) => !assertion.pass),
    uniqueAssertionIds: assertionIds.size,
    functionSpanCount: functionEvidence.length,
    constantCount: constantEvidence.length,
    byteAnchorCount: protocolByteAnchors.length + positionTypeAnchors.length + modifierWriteEvidence.length + x87TruncationAnchors.length,
    findingCount: findings.length,
    residualCount: residuals.length,
    acceptanceTargetCount: acceptanceTargets.length,
    implementationRequirementCount: implementationRequirements.length,
    runtimeProbeStatus: runtimeProbeEvidence.status,
  },
  readonlyBoundary,
};

const failedAssertions = assertions.filter((assertion) => !assertion.pass);
if (failedAssertions.length > 0) {
  throw new Error(`assertions failed: ${JSON.stringify(failedAssertions, null, 2)}`);
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    path: null,
    bytes: buffer.length,
    lines: text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length,
    sha256: sha256(buffer),
  };
}

const schemaText = stableJson(schemaDocument);
const contractText = stableJson(contractDocument);
const evidenceText = stableJson(evidenceDocument);
const residualsText = stableJson(residualsDocument);

const computedTexts = new Map([
  ['schema.json', schemaText],
  ['contract.json', contractText],
  ['evidence.json', evidenceText],
  ['residuals.json', residualsText],
]);

function manifestEntry(name, text, relativePath) {
  const identity = identityForText(text);
  return { path: relativePath, bytes: identity.bytes, lines: identity.lines, sha256: identity.sha256 };
}

const scriptText = fs.readFileSync(scriptPath, 'utf8');
const scriptIdentity = identityForText(scriptText);
const manifestDocument = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e117-combat-protocol-runtime-manifest-v1',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedBy: scriptRelativePath,
  script: {
    path: scriptRelativePath,
    bytes: scriptIdentity.bytes,
    lines: scriptIdentity.lines,
    sha256: scriptIdentity.sha256,
  },
  schema: manifestEntry('schema.json', schemaText, `${outputDirectoryRelative}/schema.json`),
  contract: manifestEntry('contract.json', contractText, `${outputDirectoryRelative}/contract.json`),
  evidence: manifestEntry('evidence.json', evidenceText, `${outputDirectoryRelative}/evidence.json`),
  residuals: manifestEntry('residuals.json', residualsText, `${outputDirectoryRelative}/residuals.json`),
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    unexpectedTopLevelEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary,
};
const manifestText = stableJson(manifestDocument);
computedTexts.set('manifest.json', manifestText);

function inspectDirectory() {
  if (!fs.existsSync(outputDirectory)) return { exists: false, entries: [], unexpectedEntries: [], nonFiles: [] };
  const entries = fs.readdirSync(outputDirectory).sort();
  const unexpectedEntries = entries.filter((entry) => !OUTPUT_NAMES.includes(entry));
  const nonFiles = entries.filter((entry) => {
    const full = path.join(outputDirectory, entry);
    return fs.lstatSync(full).isSymbolicLink() || !fs.statSync(full).isFile();
  });
  return { exists: true, entries, unexpectedEntries, nonFiles };
}

if (writeMode) {
  const before = inspectDirectory();
  if (before.unexpectedEntries.length > 0 || before.nonFiles.length > 0) {
    throw new Error(`unexpected output entries: ${JSON.stringify(before)}`);
  }
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of OUTPUT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), computedTexts.get(name), 'utf8');
  }
}

const after = inspectDirectory();
const mismatches = [];
for (const name of OUTPUT_NAMES) {
  const target = path.join(outputDirectory, name);
  if (!fs.existsSync(target)) {
    mismatches.push({ entry: name, reason: 'missing' });
    continue;
  }
  const actual = fs.readFileSync(target, 'utf8');
  const expected = computedTexts.get(name);
  if (actual !== expected) {
    mismatches.push({
      entry: name,
      reason: 'content-mismatch',
      actualBytes: Buffer.byteLength(actual),
      expectedBytes: Buffer.byteLength(expected),
      actualSha256: sha256(actual),
      expectedSha256: sha256(expected),
    });
  }
}

if (mismatches.length > 0 || after.unexpectedEntries.length > 0 || after.nonFiles.length > 0) {
  throw new Error(JSON.stringify({ mode: writeMode ? 'write' : 'readback', mismatches, after }, null, 2));
}

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  assertionCount: assertions.length,
  assertionsPassed: assertions.filter((assertion) => assertion.pass).length,
  failedAssertions: failedAssertions.length,
  uniqueAssertionIds: assertionIds.size,
  checked: OUTPUT_NAMES.length,
  matched: OUTPUT_NAMES.length - mismatches.length,
  mismatches,
  unexpectedEntries: after.unexpectedEntries,
  nonFileExpectedEntries: after.nonFiles,
  runtimeProbe: runtimeProbeEvidence.status,
  files: Object.fromEntries(
    OUTPUT_NAMES.map((name) => {
      const text = computedTexts.get(name);
      const identity = identityForText(text);
      return [name, { bytes: identity.bytes, lines: identity.lines, sha256: identity.sha256 }];
    }),
  ),
};
console.log(JSON.stringify(result, null, 2));
