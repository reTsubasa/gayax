import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputRelativePath = 'gayax-web/output/reverse-e84-combat-mob/evidence.json';
const outputPath = path.join(projectRoot, outputRelativePath);
const defaultZonedDir = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
);
const zonedDir = process.env.GAYAX_SERVER_ZONED_DIR || defaultZonedDir;
const zonedPath = path.join(zonedDir, 'zoned');

const expectedZoned = {
  relativePath: 'zoned',
  byteLength: 3_380_823,
  sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
};

const tableSpecs = [
  {
    id: 'random_1_100',
    file: 'random_1_100.txt',
    sha256: 'b784e75e1286c60ed1059d64bc35166aff75a31e01fbb74a9b26b43dbbbd1ce6',
    rows: 1000,
    columns: 1,
    bootRows: 1000,
    firstLabel: '1',
    lastLabel: '1000',
  },
  {
    id: 'attack_vs_miss',
    file: 'attack_vs_miss.txt',
    sha256: '3a90f5e052c31e409164496b4c320a2ee4c2a2b98abcaede938abe08706767a5',
    rows: 200,
    columns: 33,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'attack_vs_evade',
    file: 'attack_vs_evade.txt',
    sha256: '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af',
    rows: 200,
    columns: 33,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'attack_vs_parry',
    file: 'attack_vs_parry.txt',
    sha256: '037b35f36341a0f085cfbe97dc2d4811bc805d0e9c5dedfd5ebbc073ad932acb',
    rows: 200,
    columns: 33,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'attack_vs_block',
    file: 'attack_vs_block.txt',
    sha256: '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af',
    rows: 200,
    columns: 33,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'miss_prob',
    file: 'miss_prob.txt',
    sha256: '630e406c0a83f61b3e2cfb4f03a6cfad0422193b8739670032931c73bc95dbf2',
    rows: 200,
    columns: 8,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'evade_prob',
    file: 'evade_prob.txt',
    sha256: 'b1cf3f92eb8cf209d625f41dcc59dea3e9f5d29cd8082c682ef257e10f4fa0ac',
    rows: 200,
    columns: 8,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'parry_prob',
    file: 'parry_prob.txt',
    sha256: '7ee273f10777378eb9ce206ca18609d4cb8bd2ca689002013ef63b5c6a66134d',
    rows: 200,
    columns: 8,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'block_prob',
    file: 'block_prob.txt',
    sha256: '3ae888534cbceb5ee2d2d265b88d509a043b6e69b6161b289b2b43a93c29b9df',
    rows: 200,
    columns: 8,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'dual_prob',
    file: 'dual_prob.txt',
    sha256: 'ad8a8bf1cb58943cdfe5ead29b6cb1de83e3c9b606fb6ad817c3513053d39925',
    rows: 200,
    columns: 33,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'dual_delay_mod',
    file: 'dual_delay_mod.txt',
    sha256: 'b0c0c55c02ec9d89289d2845c95f909bdd536f864ba33a4e129e8a8a0e66338a',
    rows: 100,
    columns: 100,
    bootRows: 100,
    firstLabel: '1',
    lastLabel: '100',
  },
  {
    id: 'stat_bonus',
    file: 'stat_bonus.txt',
    sha256: '3d00b8585e1957294c7e43aa823ee2eeb86bc3a78d6cb935cb9774aadb3aac5b',
    rows: 255,
    columns: 32,
    bootRows: 255,
    firstLabel: '1',
    lastLabel: '255',
  },
  {
    id: 'skill_bonus',
    file: 'skill_bonus.txt',
    sha256: '45cedf0f5c0631353cfa1b191bed1fa1a0ea2f6761cc866af8cc7deb71f58e42',
    rows: 33,
    columns: 11,
    bootRows: 33,
    firstLabel: '-2',
    lastLabel: '30',
  },
  {
    id: 'melee_base_dps',
    file: 'melee_base_dps.txt',
    sha256: 'b784b0adfc27b37d6e14e328d762ff63ce3ca7cc41be5ec17612257c768c67b0',
    rows: 200,
    columns: 16,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'dps_compatiblelevel',
    file: 'dps_compatiblelevel.txt',
    sha256: '8a965c5291e9cdf721a22f41d6bcdeccc6f6679bf38d4c7c58616cffea653d16',
    rows: 400,
    columns: 2,
    bootRows: 255,
    firstLabel: '1',
    lastLabel: '400',
  },
  {
    id: 'comp_lvl_weapon_dam_bonus',
    file: 'comp_lvl_weapon_dam_bonus.txt',
    sha256: 'a54f444ef88bcc7c69929bac5999c2b1b1e68ce332f704afa485f5375edb8020',
    rows: 200,
    columns: 1,
    bootRows: 255,
    firstLabel: '1',
    lastLabel: '200',
  },
  {
    id: 'strength',
    file: 'strength.txt',
    sha256: 'f2cb79669c4492633270b4967075ba2da6124323de2b986b29096a4a5627c3e8',
    rows: 100,
    columns: 8,
    bootRows: 100,
    firstLabel: '1',
    lastLabel: '100',
  },
  {
    id: 'strength_mod',
    file: 'strength_mod.txt',
    sha256: 'd1422f89d98ab7ff4ab45746ec657186f16395fbd404f2e9d920cb08925b5292',
    rows: 4,
    columns: 6,
    bootRows: 4,
    firstLabel: 'none',
    lastLabel: 'hard',
  },
  {
    id: 'war_balance_mod',
    file: 'war_balance_mod.txt',
    sha256: 'feab7ca9800ff3b5b275ab94da053725c3c0e96f820dd53457675ab1f4a6e252',
    rows: 4,
    columns: 6,
    bootRows: 4,
    firstLabel: 'fac1',
    lastLabel: 'fac4',
  },
];

const constantSpecs = [
  { name: 'damage_percent', address: 0x0814ce64, type: 'float32', expected: 100 },
  { name: 'damage_min_cap_ratio', address: 0x0814ce68, type: 'float32', expected: 0.9 },
  { name: 'unarmed_skill_delay_scale', address: 0x0814ce6c, type: 'float32', expected: 0.001 },
  { name: 'unarmed_base_delay_multiplier', address: 0x0814ce70, type: 'float32', expected: 3 },
  { name: 'unarmed_delay_scale', address: 0x0814ce74, type: 'float32', expected: 10 },
  { name: 'weapon_min_baseline', address: 0x0814de18, type: 'float32', expected: 100 },
  { name: 'weapon_max_baseline', address: 0x0814de1c, type: 'float32', expected: 100 },
  { name: 'armor_curve_scale', address: 0x08150c80, type: 'float64', expected: 0.013 },
  { name: 'armor_curve_denominator', address: 0x08150c88, type: 'float32', expected: 1000 },
  { name: 'armor_curve_percent', address: 0x08150c8c, type: 'float32', expected: 100 },
  { name: 'damage_percent_scale', address: 0x08150c90, type: 'float32', expected: 0.01 },
  { name: 'unarmed_skill_rate', address: 0x081513d8, type: 'float32', expected: 0.1 },
  { name: 'unarmed_damage_constant', address: 0x081513dc, type: 'float32', expected: 4 },
  { name: 'unarmed_delay_rate', address: 0x081513e0, type: 'float32', expected: 0.015 },
  { name: 'unarmed_delay_constant', address: 0x081513e4, type: 'float32', expected: 1.5 },
  { name: 'unarmed_delay_multiplier', address: 0x081513e8, type: 'float32', expected: 10 },
  { name: 'unarmed_max_ratio', address: 0x081513ec, type: 'float32', expected: 0.15 },
  { name: 'unarmed_min_ratio', address: 0x081513f0, type: 'float32', expected: 0.05 },
  { name: 'dps_index_level_scale', address: 0x081513f4, type: 'float32', expected: 0.5 },
  { name: 'dps_level_index_scale', address: 0x081513f8, type: 'float32', expected: 5 },
  { name: 'weapon_damage_bonus_percent', address: 0x081513fc, type: 'float32', expected: 0.01 },
  { name: 'npc_base_attack_percent', address: 0x08151400, type: 'float32', expected: 0.01 },
  { name: 'npc_weapon_attack_percent', address: 0x08151404, type: 'float32', expected: 0.02 },
  { name: 'hit_percent', address: 0x08150b4c, type: 'float32', expected: 0.01 },
  { name: 'hit_baseline', address: 0x08150b50, type: 'float32', expected: 100 },
  { name: 'melee_2h_parry_bonus', address: 0x08150b54, type: 'float32', expected: 5 },
  { name: 'parry_percent', address: 0x08150b58, type: 'float32', expected: 0.01 },
  { name: 'parry_baseline', address: 0x08150b5c, type: 'float32', expected: 100 },
  { name: 'skill_bonus_offset', address: 0x08150b60, type: 'float32', expected: 2 },
  { name: 'probability_max', address: 0x08150b64, type: 'float32', expected: 99 },
  { name: 'evade_percent', address: 0x08150b68, type: 'float32', expected: 0.01 },
  { name: 'evade_baseline', address: 0x08150b6c, type: 'float32', expected: 100 },
  { name: 'block_2h_bonus', address: 0x08150b70, type: 'float32', expected: 5 },
  { name: 'block_percent', address: 0x08150b74, type: 'float32', expected: 0.01 },
  { name: 'block_baseline', address: 0x08150b78, type: 'float32', expected: 100 },
  { name: 'blur_percent', address: 0x08150b7c, type: 'float32', expected: 0.01 },
  { name: 'dual_probability_percent', address: 0x08150d24, type: 'float32', expected: 0.01 },
  { name: 'direction_half_turn', address: 0x0814eda8, type: 'float64', expected: 128 },
  { name: 'direction_pi', address: 0x0814edb0, type: 'float64', expected: 3.14159265 },
  { name: 'direction_round_bias', address: 0x0814edb8, type: 'float64', expected: 0.5 },
  { name: 'glibc_random_modulus', address: 0x081462c8, type: 'float64', expected: 2147483648 },
];

const functionSpecs = [
  ['number', 0x08064f94, '5589e583ec18e8014bfeff8b45083b45'],
  ['number1_100', 0x08123630, '5589e583ec08e86564f2ffc745fc0000'],
  ['get_random_one_hundred_table_value', 0x08121d14, '5589e5e8847df2ff837d0800790ac745'],
  ['boot_table', 0x08123044, '5589e583ec08e8516af2ffc745fc0000'],
  ['get_spawn_direction', 0x080a62cc, '5589e583ec28e8c937faff8b450c8b55'],
  ['get_spawn_origin_delay', 0x0808f200, '5589e583ec28e895a8fbff837d080075'],
  ['spawn_adjust_damage', 0x0808ed44, '5589e583ec48e851adfbff837d080075'],
  ['spawn_adjust_hittype', 0x0808f0a4, '5589e583ec08e8f1a9fbff837d080075'],
  ['get_spawn_damage', 0x0808f17c, '5589e583ec08e819a9fbff8b4508668b'],
  ['spawn_duelwield_probability', 0x080babe8, '5589e583ec28e8adeef8ff83ec086a12'],
  ['final_melee_damage', 0x080b9cf0, '5589e5565383ec30e8a3fdf8ffc745e8'],
  ['primary_melee_attack', 0x080b9e84, '5589e583ec38e811fcf8ffc745e80000'],
  ['secondly_melee_attack', 0x080ba0d8, '5589e583ec28e8bdf9f8ffc745e80000'],
  ['melee_attack', 0x080ba320, '5589e583ec68e875f7f8ffc745f40000'],
  ['spawn_attack_times', 0x080babd8, '5589e5e8c0eef8ffb8010000005dc390'],
  ['attacker_base_missed', 0x080b8958, '5589e583ec38e83d11f9ff8b450883b8'],
  ['defender_blur_vs_attacker', 0x080b92a0, '5589e583ec18e8f507f9ff8b450c83b8'],
  ['defender_protect_parry', 0x080b8afc, '5589e583ec38e8990ff9ff8b450883b8'],
  ['defender_protect_evade', 0x080b8e24, '5589e583ec38e8710cf9ff8b450883b8'],
  ['defender_protect_block', 0x080b904c, '5589e583ec38e8490af9ff8b450883b8'],
  ['defender_protect_vs_attacker', 0x080b9348, '5589e583ec08e84d07f9ff83ec08ff75'],
  ['adjust_pvx_balance', 0x080c1de0, '5589e583ec08e8b57cf8ff837d080074'],
  ['get_player_damage', 0x080c2f7c, '5589e581ec98000000e8166bf8ff8b45'],
  ['get_npc_damage', 0x080c3520, '5589e583ec38e87565f8ff8b45088b40'],
  ['calc_weapon_damage_min', 0x08098a28, '5589e583ec18e86d10fbffc745f80000'],
  ['calc_weapon_damage_max', 0x08098af8, '5589e583ec18e89d0ffbffc745f80000'],
  ['get_adjust_dmg_by_siege_attack', 0x080c292c, '5589e583ec18e86971f8ff8b45108845'],
  ['get_attack_vs_miss_table_value', 0x08120d7c, '5589e5e81c8df2ff837d0c007f0ac745'],
  ['get_attack_vs_evade_table_value', 0x08120dc8, '5589e5e8d08cf2ff837d0c007f0ac745'],
  ['get_attack_vs_parry_table_value', 0x08120e14, '5589e5e8848cf2ff837d0c007f0ac745'],
  ['get_attack_vs_block_table_value', 0x08120e60, '5589e5e8388cf2ff837d0c007f0ac745'],
  ['get_miss_probability_table_value', 0x08120eac, '5589e5e8ec8bf2ff837d0c007f0ac745'],
  ['get_evade_probability_table_value', 0x08120ef4, '5589e5e8a48bf2ff837d0c007f0ac745'],
  ['get_parry_probability_table_value', 0x08120f3c, '5589e5e85c8bf2ff837d0c007f0ac745'],
  ['get_block_probability_table_value', 0x08120f84, '5589e5e8148bf2ff837d0c007f0ac745'],
  ['get_dual_probability_table_value', 0x08120fcc, '5589e5e8cc8af2ff837d0c007f0ac745'],
  ['get_dual_delay_mod_table_value', 0x08121018, '5589e5e8808af2ff837d0c007f0ac745'],
  ['get_stats_bonus_table_value', 0x08120d34, '5589e5e8648df2ff837d0c007f0ac745'],
  ['get_skill_bonus_table_value', 0x08121260, '5589e5e83888f2ff837d0c00790ac745'],
  ['get_melee_base_dps_table_value', 0x08121368, '5589e5e83087f2ff837d0c00790ac745'],
  ['get_strength_table_value', 0x08121480, '5589e5e81886f2ff837d0c007f0ac745'],
  ['get_strength_mod_table_value', 0x081214c4, '5589e5e8d485f2ff837d0c00790ac745'],
  ['get_strength_mod_table_row_index', 0x08121508, '5589e583ec08e88d85f2ff837d08007f'],
  ['get_dps_compatible_level_table_value', 0x081217ac, '5589e5e8ec82f2ff837d0c007f0ac745'],
  ['get_compatible_level_weapon_damage_bonus_value', 0x08121cc4, '5589e5e8d47df2ff837d0c007f0ac745'],
  ['get_warbalance_mod_table_value', 0x08121e68, '5589e5e8307cf2ff837d0c00790ac745'],
];

const instructionAnchorSpecs = [
  {
    name: 'number_truncates_toward_zero',
    address: 0x08064fe2,
    bytesHex: 'd97df88b55f8c645f90cd96df88955f8',
  },
  {
    name: 'number_calls_external_random_wrapper',
    address: 0x08064fb9,
    bytesHex: 'e8f24cfeff',
  },
  {
    name: 'number1_100_reads_cycle_cursor',
    address: 0x08123645,
    bytesHex: 'ff35a8801608',
  },
  {
    name: 'number1_100_updates_cycle_cursor',
    address: 0x0812366c,
    bytesHex: '8915a8801608',
  },
  {
    name: 'random_table_base_is_083cbc40',
    address: 0x08121d48,
    bytesHex: 'b840bc3c08',
  },
  {
    name: 'spawn_direction_truncates_toward_zero',
    address: 0x080a633b,
    bytesHex: 'd97de48b45e4c645e50cd96de4',
  },
  {
    name: 'final_melee_damage_truncates_toward_zero',
    address: 0x080b9e01,
    bytesHex: 'd97ddc8b45dcc645dd0cd96ddc8945dc',
  },
  {
    name: 'defender_evade_truncates_toward_zero',
    address: 0x080b8ff9,
    bytesHex: 'd97dd08b45d0c645d10cd96dd08945d0',
  },
  {
    name: 'defender_evade_calls_attack_vs_parry',
    address: 0x080b8e92,
    bytesHex: '8b451083c00250e8767f0600',
    resolvedCallTarget: '0x08120e14',
  },
  {
    name: 'attack_vs_miss_base',
    address: 0x08120dba,
    bytesHex: 'b800cf3708',
  },
  {
    name: 'attack_vs_evade_base',
    address: 0x08120e06,
    bytesHex: 'b820363808',
  },
  {
    name: 'attack_vs_parry_base',
    address: 0x08120e52,
    bytesHex: 'b8409d3808',
  },
  {
    name: 'attack_vs_block_base',
    address: 0x08120e9e,
    bytesHex: 'b860043908',
  },
  {
    name: 'miss_prob_base',
    address: 0x08120ee5,
    bytesHex: 'b8806b3908',
  },
  {
    name: 'evade_prob_base',
    address: 0x08120f2d,
    bytesHex: 'b880843908',
  },
  {
    name: 'parry_prob_base',
    address: 0x08120f75,
    bytesHex: 'b8809d3908',
  },
  {
    name: 'block_prob_base',
    address: 0x08120fbd,
    bytesHex: 'b880b63908',
  },
  {
    name: 'dual_prob_base',
    address: 0x0812100a,
    bytesHex: 'b880cf3908',
  },
  {
    name: 'dual_delay_mod_base',
    address: 0x0812105f,
    bytesHex: 'b8a0363a08',
  },
  {
    name: 'stat_bonus_base',
    address: 0x08120d6d,
    bytesHex: 'b8804f3708',
  },
  {
    name: 'skill_bonus_base',
    address: 0x08121299,
    bytesHex: 'b8206f3b08',
  },
  {
    name: 'melee_base_dps_base',
    address: 0x0812139e,
    bytesHex: 'b820883b08',
  },
  {
    name: 'strength_table_base',
    address: 0x081214b6,
    bytesHex: 'b8200d3c08',
  },
  {
    name: 'strength_mod_base',
    address: 0x081214fa,
    bytesHex: 'b8a0193c08',
  },
  {
    name: 'dps_compatiblelevel_base',
    address: 0x08121801,
    bytesHex: 'b8e06c3c08',
  },
  {
    name: 'comp_lvl_weapon_dam_bonus_base',
    address: 0x08121d05,
    bytesHex: 'b860793c08',
  },
  {
    name: 'war_balance_mod_base',
    address: 0x08121e9e,
    bytesHex: 'b8c0523d08',
  },
];

const getterTargetAddresses = [
  ['attack_vs_miss', 0x08120d7c],
  ['attack_vs_evade', 0x08120dc8],
  ['attack_vs_parry', 0x08120e14],
  ['attack_vs_block', 0x08120e60],
  ['miss_prob', 0x08120eac],
  ['evade_prob', 0x08120ef4],
  ['parry_prob', 0x08120f3c],
  ['block_prob', 0x08120f84],
  ['dual_prob', 0x08120fcc],
  ['dual_delay_mod', 0x08121018],
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value, width = 8) {
  return `0x${value.toString(16).padStart(width, '0')}`;
}

function clampInt(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function trunc(value) {
  return Math.trunc(value);
}

function parseTsv(buffer) {
  const rawLines = buffer.toString('latin1').replaceAll('\r', '').split('\n');
  while (rawLines.length > 0 && rawLines.at(-1) === '') rawLines.pop();
  const header = rawLines[0].split('\t').map((cell) => cell.trim());
  const labels = [];
  const rows = [];
  let raggedRows = 0;
  let invalidCells = 0;
  for (const line of rawLines.slice(1)) {
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length !== header.length) raggedRows += 1;
    labels.push(cells[0]);
    const values = cells.slice(1).map((cell) => {
      const numeric = cell === '' ? Number.NaN : Number(cell);
      if (!Number.isFinite(numeric)) invalidCells += 1;
      return numeric;
    });
    rows.push(values);
  }
  return {
    header,
    headerColumnCount: header.length,
    dataColumnCount: rows[0]?.length ?? 0,
    labels,
    rows,
    raggedRows,
    invalidCells,
  };
}

function parseElf(buffer) {
  const magic = buffer.subarray(0, 4).toString('hex');
  const elfClass = buffer.readUInt8(4);
  const endianness = buffer.readUInt8(5);
  const type = buffer.readUInt16LE(16);
  const machine = buffer.readUInt16LE(18);
  const entry = buffer.readUInt32LE(24);
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const programHeaders = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    programHeaders.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
  return {
    magic,
    elfClass,
    endianness,
    type,
    machine,
    entry,
    programHeaderOffset,
    programHeaderEntrySize,
    programHeaderCount,
    programHeaders,
  };
}

function readElfBytes(buffer, elf, address, length) {
  const segment = elf.programHeaders.find(
    (header) =>
      header.type === 1
      && address >= header.virtualAddress
      && address + length <= header.virtualAddress + header.fileSize,
  );
  if (!segment) {
    throw new Error(`unmapped ELF address ${hex(address)} length ${length}`);
  }
  const offset = segment.fileOffset + (address - segment.virtualAddress);
  return buffer.subarray(offset, offset + length);
}

function scanDirectCalls(buffer, elf, targets) {
  const text = elf.programHeaders.find((header) => header.type === 1 && (header.flags & 1) !== 0);
  const result = {};
  for (const [name] of targets) result[name] = [];
  for (let offset = 0; offset + 5 <= text.fileSize; offset += 1) {
    if (buffer[text.fileOffset + offset] !== 0xe8) continue;
    const relative = buffer.readInt32LE(text.fileOffset + offset + 1);
    const source = (text.virtualAddress + offset) >>> 0;
    const target = (source + 5 + relative) >>> 0;
    const found = targets.find(([, address]) => address === target);
    if (found) result[found[0]].push(hex(source));
  }
  return result;
}

function createModel(tables) {
  const f32 = Math.fround;

  function getAttackVs(tableName, column, level) {
    return tables[tableName][clampInt(level, 1, 200) - 1][column];
  }

  function getProbability(tableName, classIndex, level) {
    return tables[tableName][clampInt(level, 1, 200) - 1][classIndex];
  }

  function getStatsBonus(stat, value) {
    return tables.stat_bonus[clampInt(value, 1, 255) - 1][stat];
  }

  function getSkillBonus(stat, rowIndex) {
    return tables.skill_bonus[clampInt(rowIndex, 0, 33)]?.[stat];
  }

  function getMeleeBaseDps(column, rowIndex) {
    return tables.melee_base_dps[clampInt(rowIndex, 0, 200)]?.[column];
  }

  function getStrengthMod(column, rowIndex) {
    return tables.strength_mod[clampInt(rowIndex, 0, 3)][column];
  }

  function getWarBalanceMod(column, groupIndex) {
    return tables.war_balance_mod[groupIndex - 1]?.[column];
  }

  function getStrengthRowIndex(attackerLevel, targetLevel) {
    const attacker = clampInt(attackerLevel, 1, 100);
    const target = clampInt(targetLevel, 1, 200);
    const row = tables.strength[attacker - 1];
    for (let index = 0; index < 4; index += 1) {
      if (target >= row[index * 2] && target <= row[index * 2 + 1]) return index;
    }
    return -1;
  }

  function getDualProbability(column, level) {
    return tables.dual_prob[clampInt(level, 1, 200) - 1][column];
  }

  function getDualDelayMod(firstDelay, secondDelay) {
    const clampedSecond = clampInt(secondDelay, 1, 100);
    return tables.dual_delay_mod[clampedSecond - 1][firstDelay - 1];
  }

  function getDpsCompatibleLevel(mode, index) {
    return tables.dps_compatiblelevel[clampInt(index, 1, 400) - 1][clampInt(mode, 0, 1)];
  }

  function getCompWeaponBonus(mode, level) {
    const effectiveMode = mode === 0 ? 0 : 0;
    return tables.comp_lvl_weapon_dam_bonus[clampInt(level, 1, 255) - 1]?.[effectiveMode];
  }

  function adjustPvxBalance(attacker, defender, column) {
    if (!attacker || !defender) return 0;
    const attackerType = attacker.kind & 0xfffe;
    const defenderType = defender.kind & 0xfffe;
    if (
      attackerType === 2
      && (defenderType === 4 || defenderType === 0x18 || defenderType === 0x16)
    ) {
      const rowIndex = getStrengthRowIndex(attacker.level, defender.level);
      return rowIndex === -1 ? 0 : getStrengthMod(column, rowIndex);
    }
    if (attackerType === 2 && defenderType === 2) {
      if (!attacker.factionGroup) return 0;
      return getWarBalanceMod(column, attacker.factionGroup);
    }
    return 100;
  }

  function numberRoll(minimum, maximum, randomValue) {
    let min = minimum;
    let max = maximum;
    if (min > max) {
      const previousMin = min;
      min = max;
      max = previousMin;
    }
    return trunc((randomValue * (max - min + 1)) / 2147483648 + min);
  }

  function spawnDirection(defender, attacker) {
    const deltaX = f32(attacker.x - defender.x);
    const deltaZ = f32(attacker.z - defender.z);
    const angle = Math.atan2(deltaX, deltaZ);
    const raw = trunc(0.5 + (128 * angle) / 3.14159265);
    const shifted = raw + 256;
    const divisor = shifted < 0 ? raw + 511 : shifted;
    return shifted + (divisor >> 8) * -256;
  }

  function getOriginDelay(spawn, slot, playerSkill, itemForSlot, getItemBase) {
    if (!spawn) return 10000;
    const kind = spawn.kind & 0xfffe;
    if (kind === 2) {
      const item = itemForSlot?.(spawn, slot) ?? spawn.equipment?.[slot] ?? null;
      if (!item) {
        return trunc(10 * (3 - f32(0.001) * playerSkill(spawn, 0x0c)));
      }
      const itemBase = getItemBase ? getItemBase(item) : item;
      if (!itemBase || itemBase.category === 0 || itemBase.category === 15) return 10000;
      return itemBase.delayByte;
    }
    if (kind === 4 || kind === 0x18) {
      if (!spawn.runtime) return 10000;
      return spawn.runtime.npcOriginDelay;
    }
    return 10000;
  }

  function calcWeaponDamage(baseStat, item, feature, craftBonus = 0) {
    const craft = f32(craftBonus);
    for (let index = 0; index < 8; index += 1) {
      if (item.features?.[index] === feature) {
        const value = item.values?.[index] ?? 0;
        return trunc(((value + 100 + craft) / 100) * baseStat);
      }
    }
    return trunc(((100 + craft) / 100) * baseStat);
  }

  function calcWeaponMin(baseStat, item, craftBonus = 0) {
    return calcWeaponDamage(baseStat, item, -0x1591, craftBonus);
  }

  function calcWeaponMax(baseStat, item, craftBonus = 0) {
    return calcWeaponDamage(baseStat, item, -0x1590, craftBonus);
  }

  function finalMeleeDamage(attacker, defender, rawDamage, isCritical) {
    const armor = defender.armor;
    const armorTerm = f32(
      Math.pow(0.013 * armor + 1.0, 0.225) * ((armor + 1000) / f32(1000)),
    );
    let mitigation = f32(1);
    if (defender.extraMitigation !== 0) {
      const clamped = Math.max(defender.extraMitigation, -99);
      mitigation = f32(100 / (clamped + 100));
    }
    const balance = adjustPvxBalance(attacker, defender, 2);
    let value = ((rawDamage / armorTerm) * mitigation * balance) * f32(0.01);
    if (isCritical) {
      value *= (attacker.critAdjust + 200) / f32(100);
    }
    return trunc(value);
  }

  function getPlayerDamage(attacker, slot, wantMax, resolvedWeaponSkill = 0) {
    if (!attacker.runtime) return 0;
    const modeRaw = attacker.modeRaw;
    const item = attacker.runtime.equipment?.[slot] ?? null;
    const selectedStat = wantMax ? attacker.stat4c : attacker.stat58;
    const statIndex = modeRaw === 2 ? (wantMax ? 24 : 25) : (wantMax ? 14 : 15);
    const selectedStatBonus = getStatsBonus(statIndex, selectedStat);
    const local48 = modeRaw === 1 ? getStatsBonus(31, selectedStat) : 100;

    let minDamage;
    let maxDamage;
    let delay;
    let skillLevel;
    let rawSkillForBonus;

    if (!item) {
      if (modeRaw !== 0) return 0;
      rawSkillForBonus = resolvedWeaponSkill;
      skillLevel = Math.max(0, rawSkillForBonus);
      const skillAttackCount = trunc(4 + f32(0.1) * skillLevel);
      delay = trunc(10 * (f32(1.5) - f32(0.015) * skillLevel));
      maxDamage = trunc(f32(0.15) * trunc(skillAttackCount * delay));
      minDamage = trunc(f32(0.05) * trunc(skillAttackCount * delay));
    } else {
      if (item.category === 0 || item.category === 15) return 0;
      rawSkillForBonus = resolvedWeaponSkill;
      skillLevel = Math.max(0, rawSkillForBonus);
      minDamage = calcWeaponMin(item.baseMin, item);
      maxDamage = calcWeaponMax(item.baseMax, item);
      delay = item.delayByte;
    }

    const chosenDamage = wantMax ? maxDamage : minDamage;
    const baseDpsColumn = (modeRaw === 1 ? 8 : 0) + (attacker.class - 1);
    const dpsIndex = trunc(f32(0.5) * (skillLevel * 10 + attacker.level + 1));
    const baseDps = getMeleeBaseDps(baseDpsColumn, dpsIndex);
    const meleeSkillBonus = getSkillBonus(6, rawSkillForBonus + 2);
    const compLevelRaw = getDpsCompatibleLevel(
      modeRaw,
      trunc(f32(5) * ((maxDamage + minDamage) / ((delay * 2) / f32(10)))),
    );
    const compatibleLevel = Math.min(compLevelRaw, attacker.level);
    const weaponBonus = getCompWeaponBonus(0, compatibleLevel);
    const weaponTerm =
      f32(0.01) * weaponBonus * f32(0.01) * (chosenDamage * meleeSkillBonus);
    const delayTerm = f32(0.1) * delay * f32(0.01) * baseDps;
    const value =
      (f32(0.01) * local48 * (weaponTerm + delayTerm) * f32(0.01)) * selectedStatBonus;
    return trunc(value);
  }

  function getNpcDamage(npc, slot, wantMax, resolvedWeaponSkill = 0) {
    if (!npc.runtime) return 0;
    const baseAttack = wantMax
      ? npc.runtime.baseAttackMax
      : npc.runtime.baseAttackMin;
    const item = npc.runtime.equipment?.[slot] ?? null;
    let weaponDamage = 0;
    if (item) {
      if (item.category === 0 || item.category === 15) return 0;
      weaponDamage = wantMax
        ? calcWeaponMax(item.baseMax, item)
        : calcWeaponMin(item.baseMin, item);
    }
    const statValue = wantMax ? npc.stat4c : npc.stat58;
    const statBonus = getStatsBonus(wantMax ? 24 : 25, statValue);
    const weaponTerm = trunc(f32(0.02) * (weaponDamage * npc.level));
    const baseTerm = trunc(f32(0.01) * (baseAttack * statBonus));
    return weaponTerm + baseTerm;
  }

  function spawnAdjustDamage(spawn, getSpawnDamage) {
    if (!spawn) return null;
    const calls = [];
    const result = {
      min194: 0,
      max198: 0,
      min1a4: 0,
      max1a8: 0,
    };
    const readDamage = (slot, wantMax) => {
      calls.push([slot, wantMax]);
      return getSpawnDamage(spawn, slot, wantMax);
    };
    const applyMinFloor = (maximum, currentMin) => {
      const floor = trunc(f32(0.9) * maximum);
      return floor < currentMin ? floor : currentMin;
    };
    if (spawn.modeRaw === 0) {
      result.max198 = readDamage(1, 1);
      result.min194 = readDamage(1, 0);
      result.min194 = applyMinFloor(result.max198, result.min194);
      if (spawn.class === 3) {
        result.min1a4 = readDamage(0, 0);
        result.max1a8 = readDamage(0, 1);
        result.min1a4 = applyMinFloor(result.max1a8, result.min1a4);
      }
    } else if (spawn.modeRaw === 1) {
      result.min194 = readDamage(2, 0);
      result.max198 = readDamage(2, 1);
      result.min194 = applyMinFloor(result.max198, result.min194);
    } else if (spawn.modeRaw === 2) {
      result.min194 = readDamage(3, 0);
      result.max198 = readDamage(3, 0);
      result.min194 = applyMinFloor(result.max198, result.min194);
    }
    return { calls, ...result };
  }

  function spawnAdjustHittype(spawn, getHittype) {
    if (!spawn) return null;
    const calls = [];
    const read = (slot) => {
      calls.push(slot);
      return getHittype(spawn, slot);
    };
    if (spawn.modeRaw === 0) {
      return { calls, hit1a0: read(1), hit1b0: read(0) };
    }
    if (spawn.modeRaw === 1) {
      return { calls, hit1a0: read(2), hit1b0: 0 };
    }
    if (spawn.modeRaw === 2) {
      return { calls, hit1a0: read(3), hit1b0: read(4) };
    }
    return { calls, hit1a0: 0, hit1b0: 0 };
  }

  function isDualWielding(defender) {
    return defender.blockHitType >= 2 && defender.blockHitType <= 7;
  }

  function spawnDuelwieldProbability(spawn, roll) {
    const skill = spawn.dualSkillLevel;
    const dualProb = getDualProbability(skill + 2, spawn.level);
    const delayMod = getDualDelayMod(
      getOriginDelay(spawn, 1, spawn.playerSkill, null, null),
      getOriginDelay(spawn, 0, spawn.playerSkill, null, null),
    );
    const threshold = trunc(f32(0.01) * (dualProb * delayMod));
    return {
      rolled: true,
      roll,
      dualProb,
      delayMod,
      threshold,
      success: roll <= threshold,
    };
  }

  function spawnAttackTimes() {
    return 1;
  }

  function attackMagnitude(attacker, base) {
    let value = f32(base);
    return value;
  }

  function attackerBaseMissed(attacker, defender, skillLevel, param4, roll) {
    let base = f32(clampInt(attacker.missAdjust, -99, 200));
    if ((attacker.kind & 0xfffe) === 2) {
      base = f32(base + f32(attacker.missExtra));
    }
    const attackTable = getAttackVs('attack_vs_miss', skillLevel + 2, attacker.level);
    const attackStat = getStatsBonus(12, attacker.stat58);
    const attackTerm = f32(
      f32(0.01) * (attackTable * attackStat) * (base + 100 + param4) * f32(0.01),
    );
    const defenseRaw =
      getProbability('miss_prob', (defender.class ?? 1) - 1, defender.level)
      * getStatsBonus(13, defender.stat58);
    const defenseTerm = f32(defenseRaw / f32(100) + f32(defender.addMissTerm));
    const balance = adjustPvxBalance(attacker, defender, 0);
    const pressure = (attackTerm / defenseTerm) * f32(100) * (balance * f32(0.01));
    const threshold = clampInt(
      trunc(f32(100) - pressure),
      1,
      99,
    );
    return {
      base,
      attackTable,
      attackTerm,
      defenseRaw,
      defenseTerm,
      balance,
      threshold,
      roll,
      missed: roll <= threshold,
    };
  }

  function defenderBlur(attacker, defender, roll) {
    if ((defender.blurPoints ?? 0) < 1) {
      return { threshold: null, roll: null, code: 0, consumed: 0 };
    }
    const balance = adjustPvxBalance(attacker, defender, 1);
    const threshold = clampInt(
      trunc(f32(0.01) * (defender.blurPoints * balance)),
      1,
      99,
    );
    return {
      balance,
      threshold,
      roll,
      code: threshold < roll ? 0 : 5,
      consumed: 1,
    };
  }

  function defenderProtectParry(attacker, defender, skillLevel, param4, nextRoll) {
    let base = f32(clampInt(attacker.missAdjust, -99, 200));
    if ((attacker.kind & 0xfffe) === 2 && attacker.modeRaw === 1) {
      base = f32(base + f32(5));
    }
    if ((attacker.kind & 0xfffe) === 2) base = f32(base + f32(attacker.missExtra));
    const attackTable = getAttackVs('attack_vs_parry', skillLevel + 2, attacker.level);
    const attackStat = getStatsBonus(8, attacker.stat58);
    const attackTerm = f32(
      f32(0.01) * (attackTable * attackStat) * (base + 100 + param4) * f32(0.01),
    );
    const defenseRaw =
      getProbability('parry_prob', (defender.class ?? 1) - 1, defender.level)
      * getStatsBonus(9, defender.stat58);
    const defenderSkill = defender.parrySkillLevel;
    let skillBonus;
    if ((defender.kind & 0xfffe) === 2 || (defender.kind & 0xfffe) === 0x16) {
      skillBonus = getSkillBonus(4, trunc(2 + defenderSkill));
    } else if ((defender.kind & 0xfffe) === 4 || (defender.kind & 0xfffe) === 0x18) {
      skillBonus = getSkillBonus(9, trunc(2 + defenderSkill));
    } else {
      skillBonus = 1;
    }
    const denominator = f32(f32(0.01) * (defenseRaw * skillBonus) * f32(0.01));
    const threshold = clampInt(
      trunc(f32(100) - (attackTerm / denominator) * f32(100)),
      1,
      99,
    );
    const rolls = [nextRoll()];
    let success = rolls[0] <= threshold;
    if (isDualWielding(defender)) {
      rolls.push(nextRoll());
      success = success || rolls[1] <= threshold;
    }
    return {
      base,
      attackTable,
      attackTerm,
      defenseRaw,
      defenderSkill,
      skillBonus,
      denominator,
      threshold,
      rolls,
      code: success ? 2 : 0,
    };
  }

  function defenderProtectEvade(attacker, defender, skillLevel, param4, rollOrNext) {
    let base = f32(clampInt(attacker.missAdjust, -99, 200));
    if ((attacker.kind & 0xfffe) === 2) base = f32(base + f32(attacker.missExtra));
    const attackTable = getAttackVs('attack_vs_parry', skillLevel + 2, attacker.level);
    const attackStat = getStatsBonus(10, attacker.stat58);
    const attackTerm = f32(
      f32(0.01) * (attackTable * attackStat) * (base + 100 + param4) * f32(0.01),
    );
    const defenseRaw =
      getProbability('evade_prob', (defender.class ?? 1) - 1, defender.level)
      * getStatsBonus(11, defender.stat58);
    const defenderSkill = defender.evadeSkillLevel;
    let skillBonus;
    if ((defender.kind & 0xfffe) === 2 || (defender.kind & 0xfffe) === 0x16) {
      skillBonus = getSkillBonus(5, defenderSkill + 2);
    } else if ((defender.kind & 0xfffe) === 4 || (defender.kind & 0xfffe) === 0x18) {
      skillBonus = getSkillBonus(10, defenderSkill + 2);
    } else {
      skillBonus = 1;
    }
    const denominator = f32(f32(0.01) * (defenseRaw * skillBonus) * f32(0.01));
    const threshold = clampInt(
      trunc(f32(100) - (attackTerm / denominator) * f32(100)),
      1,
      99,
    );
    const roll = typeof rollOrNext === 'function' ? rollOrNext() : rollOrNext;
    return {
      base,
      attackTable,
      attackTerm,
      defenseRaw,
      defenderSkill,
      skillBonus,
      denominator,
      threshold,
      roll,
      code: roll <= threshold ? 3 : 0,
      consumed: 1,
    };
  }

  function defenderProtectBlock(attacker, defender, skillLevel, param4, rollOrNext) {
    let base = f32(clampInt(attacker.missAdjust, -99, 200));
    if ((attacker.kind & 0xfffe) === 2 && attacker.modeRaw === 1) {
      base = f32(base + f32(5));
    }
    if ((attacker.kind & 0xfffe) === 2) base = f32(base + f32(attacker.missExtra));
    const attackTable = getAttackVs('attack_vs_block', skillLevel + 2, attacker.level);
    const attackStat = getStatsBonus(6, attacker.stat58);
    const attackTerm = f32(
      f32(0.01) * (attackTable * attackStat) * (base + 100 + param4) * f32(0.01),
    );
    const defenseRaw =
      getProbability('block_prob', (defender.class ?? 1) - 1, defender.level)
      * getStatsBonus(7, defender.stat58);
    const defenderSkill = defender.blockSkillLevel;
    let skillBonus;
    if ((defender.kind & 0xfffe) === 2 || (defender.kind & 0xfffe) === 0x16) {
      skillBonus = getSkillBonus(3, defenderSkill + 2);
    } else if ((defender.kind & 0xfffe) === 4 || (defender.kind & 0xfffe) === 0x18) {
      skillBonus = getSkillBonus(8, defenderSkill + 2);
    } else {
      skillBonus = 1;
    }
    const denominator = f32(f32(0.01) * (defenseRaw * skillBonus) * f32(0.01));
    const threshold = clampInt(
      trunc(f32(100) - (attackTerm / denominator) * f32(100)),
      1,
      99,
    );
    const roll = typeof rollOrNext === 'function' ? rollOrNext() : rollOrNext;
    return {
      base,
      attackTable,
      attackTerm,
      defenseRaw,
      defenderSkill,
      skillBonus,
      denominator,
      threshold,
      roll,
      code: roll <= threshold ? 4 : 0,
      consumed: 1,
    };
  }

  function defenderProtectVsAttacker(attacker, defender, skillLevel, param4, nextRoll) {
    let direction = spawnDirection(defender, attacker);
    if (defender.heading > 192 && direction < 64) direction += 256;
    const difference = defender.heading - direction;
    const rolls = [];
    const trackedRoll = () => {
      const value = nextRoll();
      rolls.push(value);
      return value;
    };
    if (defender.parryHitType > 1 && defender.parryHitType < 7 && difference > -32 && difference < 32) {
      const parry = defenderProtectParry(attacker, defender, skillLevel, param4, trackedRoll);
      if (parry.code !== 0) {
        return { direction, difference, code: 2, rolls, detail: parry };
      }
    }
    const evade = defenderProtectEvade(attacker, defender, skillLevel, param4, trackedRoll);
    if (evade.code !== 0) {
      return { direction, difference, code: 3, rolls, detail: evade };
    }
    if (
      defender.blockHitType === 10
      && difference > -64
      && difference < 64
    ) {
      const block = defenderProtectBlock(attacker, defender, skillLevel, param4, trackedRoll);
      if (block.code !== 0) {
        return { direction, difference, code: 4, rolls, detail: block };
      }
    }
    return { direction, difference, code: 0, rolls };
  }

  function siegeAdjust(attacker, attackableObjectResult, mode) {
    if (!attacker) return 1;
    if (attacker.siegeFlagE8d === 0) {
      if (attackableObjectResult === 1) {
        if (mode === 1) return 0.05;
        if (mode === 2) return 0.1;
      }
      return 1;
    }
    return attackableObjectResult === 2 ? 0.25 : 1;
  }

  function primaryMeleeAttack(input) {
    const {
      attacker,
      defender,
      weaponSkillId,
      critRoll,
      rawDamageRoll,
      ones,
      attackableObjectResult = 0,
    } = input;
    let onesConsumed = 0;
    const nextOne = () => {
      const value = ones[onesConsumed];
      onesConsumed += 1;
      return value;
    };
    const isCritical = critRoll <= attacker.critRateE80 + 5;
    const rawDamage = numberRoll(attacker.rawMin, attacker.rawMax, rawDamageRoll);
    let damage = finalMeleeDamage(attacker, defender, rawDamage, isCritical);
    const siegeMultiplier = siegeAdjust(attacker, attackableObjectResult, 2);
    damage = trunc(f32(damage) * f32(siegeMultiplier));
    if (damage < 1) {
      return {
        stage: 'damage',
        damage: 0,
        reason: 1,
        critical: isCritical,
        numberConsumed: 2,
        onesConsumed,
      };
    }
    if (weaponSkillId === 0) {
      return {
        stage: 'weapon_skill',
        damage: 0,
        reason: 1,
        critical: isCritical,
        numberConsumed: 2,
        onesConsumed,
      };
    }
    if ((defender.flags & 0x3000) === 0 && defender.blurPoints > 0) {
      const blur = defenderBlur(attacker, defender, nextOne());
      if (blur.code !== 0) {
        return {
          stage: 'blur',
          damage: 0,
          reason: blur.code,
          critical: isCritical,
          numberConsumed: 2,
          onesConsumed,
        };
      }
    }
    const baseMiss = attackerBaseMissed(attacker, defender, attacker.currentWeaponSkillLevel, 0, nextOne());
    if (baseMiss.missed) {
      return {
        stage: 'miss',
        damage: 0,
        reason: 1,
        critical: isCritical,
        numberConsumed: 2,
        onesConsumed,
      };
    }
    if ((defender.flags & 0x3001) === 0) {
      const protect = defenderProtectVsAttacker(
        attacker,
        defender,
        attacker.currentWeaponSkillLevel,
        0,
        nextOne,
      );
      if (protect.code !== 0) {
        return {
          stage: 'protect',
          damage: 0,
          reason: protect.code,
          critical: isCritical,
          numberConsumed: 2,
          onesConsumed,
        };
      }
    }
    return {
      stage: 'hit',
      damage,
      reason: isCritical ? 0x0f : 0,
      critical: isCritical,
      numberConsumed: 2,
      onesConsumed,
    };
  }

  function simulateMeleeOrchestration(input) {
    const { attacker, defender, duelRoll } = input;
    const attackTimes = spawnAttackTimes();
    const shouldRoll = attacker.attackModeDa === 0 && attacker.type18 === 3;
    const probability = shouldRoll
      ? spawnDuelwieldProbability(attacker, duelRoll)
      : { rolled: false, success: false };
    const calls = { primary: 0, secondary: 0 };
    let primaryDamage = 0;
    let secondaryDamage = 0;
    for (let index = 0; index < attackTimes; index += 1) {
      calls.primary += 1;
      primaryDamage = input.primaryDamage;
      if (
        probability.success
        && attacker.attackModeDa === 0
        && attacker.secondaryWeaponTypeD8 !== 10
      ) {
        calls.secondary += 1;
        secondaryDamage = input.secondaryDamage;
      }
    }
    const totalDamage = primaryDamage + secondaryDamage;
    const memoryCap = Math.min(totalDamage, defender.currentHp);
    return {
      attackTimes,
      probabilityRolled: probability.rolled,
      probabilitySuccess: probability.success,
      calls,
      totalDamage,
      memory: {
        hostileDamage: totalDamage,
        appliedDamage: totalDamage === 0 ? 0 : memoryCap,
      },
    };
  }

  return {
    getAttackVs,
    getProbability,
    getStatsBonus,
    getSkillBonus,
    getMeleeBaseDps,
    getStrengthMod,
    getStrengthRowIndex,
    getDualProbability,
    getDualDelayMod,
    getDpsCompatibleLevel,
    getCompWeaponBonus,
    adjustPvxBalance,
    numberRoll,
    spawnDirection,
    getOriginDelay,
    calcWeaponMin,
    calcWeaponMax,
    finalMeleeDamage,
    getPlayerDamage,
    getNpcDamage,
    spawnAdjustDamage,
    spawnAdjustHittype,
    isDualWielding,
    spawnDuelwieldProbability,
    spawnAttackTimes,
    attackerBaseMissed,
    defenderBlur,
    defenderProtectParry,
    defenderProtectEvade,
    defenderProtectBlock,
    defenderProtectVsAttacker,
    siegeAdjust,
    primaryMeleeAttack,
    simulateMeleeOrchestration,
  };
}

function valuesEqual(actual, expected) {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function buildEvidence() {
  const checks = [];
  const check = (id, passed, details) => {
    checks.push(
      details === undefined
        ? { id, passed: Boolean(passed) }
        : { id, passed: Boolean(passed), details },
    );
  };
  const checkEqual = (id, actual, expected) => {
    const passed = valuesEqual(actual, expected);
    check(id, passed, passed ? undefined : { expected, actual });
  };

  const zonedBuffer = fs.readFileSync(zonedPath);
  const zonedSha256 = sha256(zonedBuffer);
  const elf = parseElf(zonedBuffer);
  const zonedIdentity = {
    ...expectedZoned,
    actualByteLength: zonedBuffer.length,
    actualSha256: zonedSha256,
    passed: zonedBuffer.length === expectedZoned.byteLength && zonedSha256 === expectedZoned.sha256,
  };
  check('input_zoned_identity', zonedIdentity.passed);
  checkEqual('input_zoned_is_elf32_little_endian_x86', [
    elf.magic,
    elf.elfClass,
    elf.endianness,
    elf.machine,
  ], ['7f454c46', 1, 1, 3]);

  const tables = {};
  const tableEvidence = [];
  for (const spec of tableSpecs) {
    const tablePath = path.join(zonedDir, spec.file);
    const buffer = fs.readFileSync(tablePath);
    const parsed = parseTsv(buffer);
    const hash = sha256(buffer);
    const passed =
      hash === spec.sha256
      && parsed.rows.length === spec.rows
      && parsed.dataColumnCount === spec.columns
      && parsed.headerColumnCount === spec.columns + 1
      && parsed.raggedRows === 0
      && parsed.invalidCells === 0
      && parsed.labels[0] === spec.firstLabel
      && parsed.labels.at(-1) === spec.lastLabel;
    tables[spec.id] = parsed.rows;
    tableEvidence.push({
      id: spec.id,
      relativePath: spec.file,
      byteLength: buffer.length,
      sha256: hash,
      expectedSha256: spec.sha256,
      headerColumnCount: parsed.headerColumnCount,
      dataRows: parsed.rows.length,
      dataColumns: parsed.dataColumnCount,
      expectedRows: spec.rows,
      expectedColumns: spec.columns,
      bootTableRows: spec.bootRows,
      shapeMatchesBootTable: parsed.rows.length === spec.bootRows,
      firstLabel: parsed.labels[0],
      lastLabel: parsed.labels.at(-1),
      raggedRows: parsed.raggedRows,
      invalidCells: parsed.invalidCells,
      passed,
    });
    check(`table_${spec.id}_identity_and_shape`, passed);
  }
  checkEqual(
    'table_loader_row_mismatches',
    tableEvidence.filter((entry) => !entry.shapeMatchesBootTable).map((entry) => entry.id),
    ['dps_compatiblelevel', 'comp_lvl_weapon_dam_bonus'],
  );

  const model = createModel(tables);

  const constants = constantSpecs.map((spec) => {
    const byteLength = spec.type === 'float64' ? 8 : 4;
    const bytes = readElfBytes(zonedBuffer, elf, spec.address, byteLength);
    const actual = spec.type === 'float64' ? bytes.readDoubleLE(0) : bytes.readFloatLE(0);
    const expected = spec.type === 'float64' ? spec.expected : Math.fround(spec.expected);
    const passed = Object.is(actual, expected);
    return {
      name: spec.name,
      address: hex(spec.address),
      type: spec.type,
      expected,
      actual,
      bytesHex: bytes.toString('hex'),
      passed,
    };
  });
  const failedConstants = constants.filter((entry) => !entry.passed);
  check(
    'binary_constants_match',
    failedConstants.length === 0,
    failedConstants.length === 0 ? undefined : { failed: failedConstants },
  );

  const functionFingerprints = functionSpecs.map(([name, address, expectedFirst16BytesHex]) => {
    const bytes = readElfBytes(zonedBuffer, elf, address, 16);
    const first16BytesHex = bytes.toString('hex');
    return {
      name,
      address: hex(address),
      first16BytesHex,
      expectedFirst16BytesHex,
      first32BytesSha256: sha256(readElfBytes(zonedBuffer, elf, address, 32)),
      passed: first16BytesHex === expectedFirst16BytesHex,
    };
  });
  const failedFunctions = functionFingerprints.filter((entry) => !entry.passed);
  check(
    'binary_function_fingerprints_match',
    failedFunctions.length === 0,
    failedFunctions.length === 0 ? undefined : { failed: failedFunctions },
  );

  const instructionAnchors = instructionAnchorSpecs.map((spec) => {
    const expectedBytes = Buffer.from(spec.bytesHex, 'hex');
    const actualBytes = readElfBytes(zonedBuffer, elf, spec.address, expectedBytes.length);
    const actualBytesHex = actualBytes.toString('hex');
    let resolvedCallTarget = null;
    if (spec.resolvedCallTarget) {
      const callOffset = actualBytes.indexOf(0xe8);
      const relative = actualBytes.readInt32LE(callOffset + 1);
      resolvedCallTarget = hex((spec.address + callOffset + 5 + relative) >>> 0);
    }
    const passed =
      actualBytesHex === spec.bytesHex
      && (!spec.resolvedCallTarget || resolvedCallTarget === spec.resolvedCallTarget);
    return {
      name: spec.name,
      address: hex(spec.address),
      bytesHex: actualBytesHex,
      expectedBytesHex: spec.bytesHex,
      ...(spec.resolvedCallTarget ? { resolvedCallTarget, expectedCallTarget: spec.resolvedCallTarget } : {}),
      passed,
    };
  });
  const failedAnchors = instructionAnchors.filter((entry) => !entry.passed);
  check(
    'binary_instruction_anchors_match',
    failedAnchors.length === 0,
    failedAnchors.length === 0 ? undefined : { failed: failedAnchors },
  );

  const directCallScan = scanDirectCalls(zonedBuffer, elf, getterTargetAddresses);
  checkEqual('direct_call_attack_vs_miss', directCallScan.attack_vs_miss, ['0x080b89cd']);
  checkEqual('direct_call_attack_vs_evade_is_empty', directCallScan.attack_vs_evade, []);
  checkEqual(
    'direct_call_attack_vs_parry',
    directCallScan.attack_vs_parry,
    ['0x080b8b9d', '0x080b8e99'],
  );
  checkEqual('direct_call_attack_vs_block', directCallScan.attack_vs_block, ['0x080b90ed']);
  checkEqual('direct_call_miss_prob', directCallScan.miss_prob, ['0x080b8a30']);
  checkEqual('direct_call_evade_prob', directCallScan.evade_prob, ['0x080b8f0f']);
  checkEqual('direct_call_parry_prob', directCallScan.parry_prob, ['0x080b8c1c']);
  checkEqual('direct_call_block_prob', directCallScan.block_prob, ['0x080b9163']);
  checkEqual('direct_call_dual_prob', directCallScan.dual_prob, ['0x080bac3c']);
  checkEqual('direct_call_dual_delay_mod', directCallScan.dual_delay_mod, ['0x080bac50']);

  const randomValues = tables.random_1_100.map((row) => row[0]);
  const frequency = new Map();
  for (const value of randomValues) frequency.set(value, (frequency.get(value) ?? 0) + 1);
  const cycleModel = () => {
    let cursor = 0;
    return () => {
      const value = randomValues[Math.min(999, Math.max(0, cursor))];
      cursor = (cursor + 1) % 1000;
      return value;
    };
  };
  const nextOne = cycleModel();
  const first30 = Array.from({ length: 30 }, () => nextOne());
  const observed1000 = [39, ...first30.slice(1)];
  for (let index = 30; index < 1000; index += 1) observed1000.push(nextOne());
  const observed1001 = nextOne();
  checkEqual(
    'random_table_first30',
    first30,
    [39, 62, 74, 5, 99, 22, 83, 69, 45, 2, 14, 35, 42, 27, 65, 95, 80, 54, 18, 93, 33, 71, 83, 49, 21, 65, 7, 82, 31, 30],
  );
  checkEqual('random_table_last10', randomValues.slice(-10), [13, 2, 44, 33, 1, 97, 43, 86, 12, 33]);
  checkEqual(
    'random_table_cycle_1000_then_wraps',
    { length: observed1000.length, sum: observed1000.reduce((sum, value) => sum + value, 0), next: observed1001 },
    { length: 1000, sum: 50500, next: 39 },
  );
  checkEqual('random_table_each_value_ten_times', [frequency.size, Math.min(...frequency.values()), Math.max(...frequency.values())], [100, 10, 10]);
  checkEqual('random_table_raw_index_clamps', [
    randomValues[Math.min(999, Math.max(0, -1))],
    randomValues[Math.min(999, Math.max(0, 1000))],
  ], [39, 33]);

  const numberFixtures = [
    { id: 'number_min_endpoint', min: 1, max: 100, random: 0, expected: 1 },
    { id: 'number_max_endpoint', min: 1, max: 100, random: 2147483647, expected: 100 },
    { id: 'number_trunc_not_round', min: 1, max: 100, random: 1221918196, expected: 57 },
    { id: 'number_swaps_reversed_bounds', min: 100, max: 1, random: 1221918196, expected: 57 },
    { id: 'number_singleton_range', min: 7, max: 7, random: 2147483647, expected: 7 },
    { id: 'number_midpoint_range', min: 1, max: 10, random: 1073741824, expected: 6 },
  ];
  for (const fixture of numberFixtures) {
    check(fixture.id, model.numberRoll(fixture.min, fixture.max, fixture.random) === fixture.expected, {
      actual: model.numberRoll(fixture.min, fixture.max, fixture.random),
      expected: fixture.expected,
    });
  }

  const lookupFixtures = [
    ['attack_vs_miss_level1_skill0', model.getAttackVs('attack_vs_miss', 2, 1), 95],
    ['attack_vs_miss_level200_cap', model.getAttackVs('attack_vs_miss', 32, 999), 102],
    ['attack_vs_parry_level200_skill0', model.getAttackVs('attack_vs_parry', 2, 200), 116],
    ['attack_vs_evade_level200_skill0', model.getAttackVs('attack_vs_evade', 2, 200), 121],
    ['attack_vs_block_level200_skill0', model.getAttackVs('attack_vs_block', 2, 200), 121],
    ['miss_prob_class0_level100', model.getProbability('miss_prob', 0, 100), 104],
    ['evade_prob_class2_level1', model.getProbability('evade_prob', 2, 1), 100],
    ['parry_prob_class0_level100', model.getProbability('parry_prob', 0, 100), 108],
    ['block_prob_class0_level100', model.getProbability('block_prob', 0, 100), 121],
    ['dual_prob_skill0_level1', model.getDualProbability(2, 1), 8],
    ['dual_prob_level200_cap', model.getDualProbability(2, 999), 81],
    ['dual_delay_50_50', model.getDualDelayMod(50, 50), 119],
    ['dual_delay_max_slot1', model.getDualDelayMod(100, 1), 795],
    ['dual_delay_max_slot0', model.getDualDelayMod(1, 100), 1],
    ['dual_delay_second_delay_clamps_low', model.getDualDelayMod(50, 0), 397],
    ['stat_bonus_attack_vs_miss', model.getStatsBonus(12, 1), 94],
    ['stat_bonus_defend_miss', model.getStatsBonus(13, 1), 91],
    ['stat_bonus_attack_vs_parry', model.getStatsBonus(8, 1), 97],
    ['stat_bonus_defend_parry', model.getStatsBonus(9, 1), 94],
    ['stat_bonus_attack_vs_evade', model.getStatsBonus(10, 1), 88],
    ['stat_bonus_defend_evade', model.getStatsBonus(11, 1), 91],
    ['stat_bonus_attack_vs_block', model.getStatsBonus(6, 1), 88],
    ['stat_bonus_defend_block', model.getStatsBonus(7, 1), 91],
    ['stat_bonus_str_melee_max', model.getStatsBonus(14, 1), 77],
    ['stat_bonus_dex_melee_min', model.getStatsBonus(15, 1), 88],
    ['stat_bonus_str_range_max', model.getStatsBonus(24, 1), 83],
    ['stat_bonus_dex_range_min', model.getStatsBonus(25, 1), 81],
    ['stat_bonus_2h_bonus', model.getStatsBonus(31, 1), 92],
    ['skill_bonus_melee_level0', model.getSkillBonus(6, 2), 100],
    ['skill_bonus_pc_parry_level0', model.getSkillBonus(4, 2), 104],
    ['skill_bonus_pc_evade_level0', model.getSkillBonus(5, 2), 104],
    ['skill_bonus_pc_block_level0', model.getSkillBonus(3, 2), 107],
    ['skill_bonus_npc_parry_level0', model.getSkillBonus(9, 2), 102],
    ['skill_bonus_npc_evade_level0', model.getSkillBonus(10, 2), 102],
    ['skill_bonus_npc_block_level0', model.getSkillBonus(8, 2), 102],
    ['melee_base_dps_row1_knight_1h', model.getMeleeBaseDps(0, 1), 473],
    ['melee_base_dps_row1_knight_2h', model.getMeleeBaseDps(8, 1), 507],
    ['melee_base_dps_row0_knight_1h', model.getMeleeBaseDps(0, 0), 450],
    ['dps_compatiblelevel_mode0_60', model.getDpsCompatibleLevel(0, 60), 36],
    ['dps_compatiblelevel_mode1_60', model.getDpsCompatibleLevel(1, 60), 22],
    ['comp_lvl_weapon_bonus_1', model.getCompWeaponBonus(0, 1), 71],
    ['comp_lvl_weapon_bonus_60', model.getCompWeaponBonus(0, 60), 240],
    ['comp_lvl_weapon_bonus_200', model.getCompWeaponBonus(0, 200), 640],
    ['strength_mod_easy_melee_hit', model.getStrengthMod(0, 1), 115],
    ['strength_mod_middle_melee_damage', model.getStrengthMod(2, 2), 75],
    ['war_balance_group1_melee_damage', model.adjustPvxBalance(
      { kind: 2, level: 10, factionGroup: 1 },
      { kind: 2, level: 10 },
      2,
    ), 75],
  ];
  for (const [id, actual, expected] of lookupFixtures) {
    checkEqual(id, actual, expected);
  }
  checkEqual('skill_bonus_getter_row33_outside_loaded_rows', model.getSkillBonus(6, 33), undefined);
  checkEqual('melee_base_dps_getter_row200_outside_loaded_rows', model.getMeleeBaseDps(0, 200), undefined);
  checkEqual('dual_delay_mod_first_delay_zero_outside_loaded_rows', model.getDualDelayMod(0, 50), undefined);
  checkEqual('strength_row_level1_target1', model.getStrengthRowIndex(1, 1), 1);
  checkEqual('strength_row_level10_target1', model.getStrengthRowIndex(10, 1), 0);
  checkEqual('strength_row_level10_target25', model.getStrengthRowIndex(10, 25), 2);
  checkEqual('strength_row_level10_target26', model.getStrengthRowIndex(10, 26), 3);
  checkEqual('strength_row_target_clamp', model.getStrengthRowIndex(1, 0), 1);

  checkEqual('adjust_balance_pc1_vs_npc1_hit', model.adjustPvxBalance(
    { kind: 2, level: 1 },
    { kind: 4, level: 1 },
    0,
  ), 115);
  checkEqual('adjust_balance_pc1_vs_npc1_magic_resist', model.adjustPvxBalance(
    { kind: 2, level: 1 },
    { kind: 4, level: 1 },
    1,
  ), 110);
  checkEqual('adjust_balance_pc10_vs_npc1_none', model.adjustPvxBalance(
    { kind: 2, level: 10 },
    { kind: 4, level: 1 },
    0,
  ), 125);
  checkEqual('adjust_balance_pc10_vs_npc25_middle', model.adjustPvxBalance(
    { kind: 2, level: 10 },
    { kind: 4, level: 25 },
    2,
  ), 75);
  checkEqual('adjust_balance_pc10_vs_npc26_hard', model.adjustPvxBalance(
    { kind: 2, level: 10 },
    { kind: 4, level: 26 },
    2,
  ), 50);
  checkEqual('adjust_balance_pc_vs_pc_missing_runtime_is_zero', model.adjustPvxBalance(
    { kind: 2, level: 10 },
    { kind: 2, level: 10 },
    2,
  ), 0);
  checkEqual('adjust_balance_npc_vs_npc_defaults_100', model.adjustPvxBalance(
    { kind: 4, level: 10 },
    { kind: 4, level: 10 },
    2,
  ), 100);
  checkEqual('adjust_balance_null_is_zero', model.adjustPvxBalance(null, { kind: 4 }, 2), 0);

  const directionOrigin = { x: 0, z: 0 };
  const compassFixtures = [
    ['north', 0, 1, 0],
    ['north_east', 1, 1, 32],
    ['east', 1, 0, 64],
    ['south_east', 1, -1, 96],
    ['south', 0, -1, 128],
    ['south_west', -1, -1, 161],
    ['west_truncates_to_193', -1, 0, 193],
    ['north_west', -1, 1, 225],
  ];
  for (const [name, x, z, expected] of compassFixtures) {
    checkEqual(
      `direction_${name}`,
      model.spawnDirection(directionOrigin, { x, z }),
      expected,
    );
  }

  const originDelayFixtures = [
    ['unarmed_skill0', { kind: 2, equipment: {} }, 0, 30],
    ['unarmed_skill80', { kind: 2, equipment: {} }, 80, 29],
    ['unarmed_skill2500', { kind: 2, equipment: {} }, 2500, 4],
    [
      'weapon_delay55',
      { kind: 2, equipment: { 0: { category: 1, delayByte: 55 } } },
      0,
      55,
    ],
    [
      'weapon_category0_falls_to_10000',
      { kind: 2, equipment: { 0: { category: 0, delayByte: 55 } } },
      0,
      10000,
    ],
    [
      'weapon_category15_falls_to_10000',
      { kind: 2, equipment: { 0: { category: 15, delayByte: 55 } } },
      0,
      10000,
    ],
    [
      'npc_runtime_delay70',
      { kind: 4, runtime: { npcOriginDelay: 70 } },
      0,
      70,
    ],
    ['npc_missing_runtime_10000', { kind: 4, runtime: null }, 0, 10000],
    ['unknown_kind_10000', { kind: 0x16 }, 0, 10000],
    ['null_spawn_10000', null, 0, 10000],
  ];
  for (const [name, spawn, skill, expected] of originDelayFixtures) {
    checkEqual(
      `origin_delay_${name}`,
      model.getOriginDelay(spawn, 0, () => skill, null, null),
      expected,
    );
  }

  checkEqual('spawn_attack_times_always_one', model.spawnAttackTimes(), 1);
  checkEqual('is_dual_wielding_below_2', model.isDualWielding({ blockHitType: 1 }), false);
  checkEqual('is_dual_wielding_2', model.isDualWielding({ blockHitType: 2 }), true);
  checkEqual('is_dual_wielding_7', model.isDualWielding({ blockHitType: 7 }), true);
  checkEqual('is_dual_wielding_above_7', model.isDualWielding({ blockHitType: 8 }), false);

  const duelBase = {
    kind: 2,
    level: 1,
    dualSkillLevel: 0,
    equipment: {
      0: { category: 1, delayByte: 50 },
      1: { category: 1, delayByte: 50 },
    },
    playerSkill: () => 0,
    attackModeDa: 0,
    type18: 3,
  };
  const duelAt9 = model.spawnDuelwieldProbability(duelBase, 9);
  const duelAt10 = model.spawnDuelwieldProbability(duelBase, 10);
  checkEqual('duelwield_probability_threshold', [duelAt9.threshold, duelAt9.dualProb, duelAt9.delayMod], [9, 8, 119]);
  checkEqual('duelwield_roll9_succeeds', duelAt9.success, true);
  checkEqual('duelwield_roll10_fails', duelAt10.success, false);
  checkEqual('duelwield_function_ignores_caller_mode_da_gate', model.spawnDuelwieldProbability(
    { ...duelBase, attackModeDa: 1 },
    9,
  ).success, true);
  checkEqual('duelwield_function_ignores_caller_type18_gate', model.spawnDuelwieldProbability(
    { ...duelBase, type18: 2 },
    9,
  ).success, true);

  const weaponItem = {
    category: 1,
    baseMin: 40,
    baseMax: 80,
    delayByte: 50,
    features: [-1, -1, -1, -1, -1, -1, -1, -1],
    values: [0, 0, 0, 0, 0, 0, 0, 0],
  };
  const featureItem = {
    category: 1,
    baseMin: 40,
    baseMax: 80,
    delayByte: 50,
    features: [-0x1591, -0x1590, -1, -1, -1, -1, -1, -1],
    values: [20, -10, 0, 0, 0, 0, 0, 0],
  };
  checkEqual('calc_weapon_min_no_modifier', model.calcWeaponMin(40, weaponItem), 40);
  checkEqual('calc_weapon_max_no_modifier', model.calcWeaponMax(80, weaponItem), 80);
  checkEqual('calc_weapon_min_feature_1591', model.calcWeaponMin(40, featureItem), 48);
  checkEqual('calc_weapon_max_feature_1590', model.calcWeaponMax(80, featureItem), 72);

  const playerBase = {
    kind: 2,
    class: 1,
    level: 1,
    stat58: 1,
    stat4c: 1,
    modeRaw: 0,
    runtime: {
      equipment: {
        0: weaponItem,
        1: weaponItem,
        2: weaponItem,
        3: weaponItem,
      },
    },
  };
  checkEqual('player_damage_mode0_weapon_min', model.getPlayerDamage(playerBase, 1, 0, 0), 45);
  checkEqual('player_damage_mode0_weapon_max', model.getPlayerDamage(playerBase, 1, 1, 0), 61);
  checkEqual('player_damage_mode0_weapon_min_slot0', model.getPlayerDamage(playerBase, 0, 0, 0), 45);
  checkEqual('player_damage_mode1_weapon_min', model.getPlayerDamage(
    { ...playerBase, modeRaw: 1 },
    2,
    0,
    0,
  ), 43);
  checkEqual('player_damage_mode1_weapon_max', model.getPlayerDamage(
    { ...playerBase, modeRaw: 1 },
    2,
    1,
    0,
  ), 58);
  checkEqual('player_damage_mode2_weapon_min', model.getPlayerDamage(
    { ...playerBase, modeRaw: 2 },
    3,
    0,
    0,
  ), 42);
  checkEqual('player_damage_mode2_weapon_max', model.getPlayerDamage(
    { ...playerBase, modeRaw: 2 },
    3,
    1,
    0,
  ), 66);
  checkEqual('player_damage_unarmed_min', model.getPlayerDamage(
    { ...playerBase, runtime: { equipment: {} } },
    0,
    0,
    0,
  ), 8);
  checkEqual('player_damage_unarmed_max', model.getPlayerDamage(
    { ...playerBase, runtime: { equipment: {} } },
    0,
    1,
    0,
  ), 10);
  checkEqual('player_damage_mode1_empty_slot_is_zero', model.getPlayerDamage(
    { ...playerBase, modeRaw: 1, runtime: { equipment: {} } },
    1,
    0,
    0,
  ), 0);
  checkEqual('player_damage_runtime_null_is_zero', model.getPlayerDamage(
    { ...playerBase, runtime: null },
    0,
    0,
    0,
  ), 0);
  checkEqual('player_damage_category0_is_zero', model.getPlayerDamage(
    { ...playerBase, runtime: { equipment: { 1: { ...weaponItem, category: 0 } } } },
    1,
    0,
    0,
  ), 0);
  checkEqual('player_damage_category15_is_zero', model.getPlayerDamage(
    { ...playerBase, runtime: { equipment: { 1: { ...weaponItem, category: 15 } } } },
    1,
    0,
    0,
  ), 0);

  const npcBase = {
    kind: 4,
    level: 10,
    stat58: 1,
    stat4c: 1,
    runtime: {
      baseAttackMin: 200,
      baseAttackMax: 300,
      equipment: {},
    },
  };
  checkEqual('npc_damage_no_weapon_min', model.getNpcDamage(npcBase, 0, 0, 0), 161);
  checkEqual('npc_damage_no_weapon_max', model.getNpcDamage(npcBase, 0, 1, 0), 248);
  checkEqual('npc_damage_with_weapon_min', model.getNpcDamage(
    { ...npcBase, runtime: { ...npcBase.runtime, equipment: { 0: weaponItem } } },
    0,
    0,
    0,
  ), 168);
  checkEqual('npc_damage_with_weapon_max', model.getNpcDamage(
    { ...npcBase, runtime: { ...npcBase.runtime, equipment: { 0: weaponItem } } },
    0,
    1,
    0,
  ), 263);
  checkEqual('npc_damage_runtime_null_is_zero', model.getNpcDamage(
    { ...npcBase, runtime: null },
    0,
    0,
    0,
  ), 0);
  checkEqual('npc_damage_category0_is_zero', model.getNpcDamage(
    { ...npcBase, runtime: { ...npcBase.runtime, equipment: { 0: { ...weaponItem, category: 0 } } } },
    0,
    0,
    0,
  ), 0);

  const adjustedMode0 = model.spawnAdjustDamage(
    { modeRaw: 0, class: 1 },
    (_spawn, slot, wantMax) => ({ '0:0': 30, '0:1': 80, '1:0': 60, '1:1': 50 })[`${slot}:${wantMax}`],
  );
  checkEqual('spawn_adjust_damage_mode0_class1_calls', adjustedMode0.calls, [[1, 1], [1, 0]]);
  checkEqual('spawn_adjust_damage_mode0_class1_values', [adjustedMode0.min194, adjustedMode0.max198], [44, 50]);
  const adjustedMode0KeepMin = model.spawnAdjustDamage(
    { modeRaw: 0, class: 1 },
    (_spawn, slot, wantMax) => ({ '1:0': 30, '1:1': 50 })[`${slot}:${wantMax}`],
  );
  checkEqual('spawn_adjust_damage_keeps_lower_min', [adjustedMode0KeepMin.min194, adjustedMode0KeepMin.max198], [30, 50]);
  const adjustedMode0Offhand = model.spawnAdjustDamage(
    { modeRaw: 0, class: 3 },
    (_spawn, slot, wantMax) => ({ '0:0': 60, '0:1': 50, '1:0': 30, '1:1': 50 })[`${slot}:${wantMax}`],
  );
  checkEqual('spawn_adjust_damage_mode0_class3_calls', adjustedMode0Offhand.calls, [[1, 1], [1, 0], [0, 0], [0, 1]]);
  checkEqual('spawn_adjust_damage_mode0_class3_values', [
    adjustedMode0Offhand.min194,
    adjustedMode0Offhand.max198,
    adjustedMode0Offhand.min1a4,
    adjustedMode0Offhand.max1a8,
  ], [30, 50, 44, 50]);
  const adjustedMode1 = model.spawnAdjustDamage(
    { modeRaw: 1, class: 1 },
    (_spawn, slot, wantMax) => ({ '2:0': 60, '2:1': 50 })[`${slot}:${wantMax}`],
  );
  checkEqual('spawn_adjust_damage_mode1_calls', adjustedMode1.calls, [[2, 0], [2, 1]]);
  checkEqual('spawn_adjust_damage_mode1_values', [adjustedMode1.min194, adjustedMode1.max198], [44, 50]);
  const adjustedMode2 = model.spawnAdjustDamage(
    { modeRaw: 2, class: 1 },
    (_spawn, slot, wantMax) => ({ '3:0': 100, '3:1': 200 })[`${slot}:${wantMax}`],
  );
  checkEqual('spawn_adjust_damage_mode2_original_defect_calls', adjustedMode2.calls, [[3, 0], [3, 0]]);
  checkEqual('spawn_adjust_damage_mode2_original_defect_values', [adjustedMode2.min194, adjustedMode2.max198], [89, 100]);

  const hitMode0 = model.spawnAdjustHittype({ modeRaw: 0 }, (_spawn, slot) => slot + 10);
  const hitMode1 = model.spawnAdjustHittype({ modeRaw: 1 }, (_spawn, slot) => slot + 10);
  const hitMode2 = model.spawnAdjustHittype({ modeRaw: 2 }, (_spawn, slot) => slot + 10);
  checkEqual('spawn_adjust_hittype_mode0', hitMode0, { calls: [1, 0], hit1a0: 11, hit1b0: 10 });
  checkEqual('spawn_adjust_hittype_mode1', hitMode1, { calls: [2], hit1a0: 12, hit1b0: 0 });
  checkEqual('spawn_adjust_hittype_mode2', hitMode2, { calls: [3, 4], hit1a0: 13, hit1b0: 14 });

  const damageBaseAttacker = {
    kind: 2,
    class: 1,
    level: 1,
    stat58: 1,
    stat4c: 1,
    missAdjust: 0,
    missExtra: 0,
    modeRaw: 0,
    critAdjust: 0,
  };
  const damageBaseDefender = {
    kind: 4,
    class: 1,
    level: 1,
    stat58: 1,
    addMissTerm: 0,
    parrySkillLevel: 0,
    evadeSkillLevel: 0,
    blockSkillLevel: 0,
  };
  const damageFixtures = [
    [
      'final_damage_noncrit_exact',
      damageBaseAttacker,
      { ...damageBaseDefender, armor: 0, extraMitigation: 0 },
      500,
      false,
      499,
    ],
    [
      'final_damage_crit_default_adjust',
      damageBaseAttacker,
      { ...damageBaseDefender, armor: 0, extraMitigation: 0 },
      500,
      true,
      999,
    ],
    [
      'final_damage_crit_adjust_50',
      { ...damageBaseAttacker, critAdjust: 50 },
      { ...damageBaseDefender, armor: 0, extraMitigation: 0 },
      500,
      true,
      1249,
    ],
    [
      'final_damage_mitigation_100',
      damageBaseAttacker,
      { ...damageBaseDefender, armor: 0, extraMitigation: 100 },
      500,
      false,
      249,
    ],
    [
      'final_damage_mitigation_clamp_neg99',
      damageBaseAttacker,
      { ...damageBaseDefender, armor: 0, extraMitigation: -150 },
      500,
      false,
      49999,
    ],
    [
      'final_damage_middle_balance',
      { ...damageBaseAttacker, level: 10 },
      { ...damageBaseDefender, level: 25, armor: 0, extraMitigation: 0 },
      400,
      false,
      299,
    ],
    [
      'final_damage_middle_balance_crit',
      { ...damageBaseAttacker, level: 10, critAdjust: 50 },
      { ...damageBaseDefender, level: 25, armor: 0, extraMitigation: 0 },
      400,
      true,
      749,
    ],
    [
      'final_damage_armor_curve',
      damageBaseAttacker,
      { ...damageBaseDefender, armor: 1000, extraMitigation: 0 },
      1000,
      false,
      276,
    ],
  ];
  for (const [id, attacker, defender, rawDamage, critical, expected] of damageFixtures) {
    checkEqual(id, model.finalMeleeDamage(attacker, defender, rawDamage, critical), expected);
  }

  const missBase = model.attackerBaseMissed(
    damageBaseAttacker,
    damageBaseDefender,
    0,
    0,
    1,
  );
  checkEqual('miss_base_threshold_and_trigger', [missBase.threshold, missBase.missed], [1, true]);
  checkEqual('miss_base_roll2_succeeds', model.attackerBaseMissed(
    damageBaseAttacker,
    damageBaseDefender,
    0,
    0,
    2,
  ).missed, false);
  const missAdditive = model.attackerBaseMissed(
    damageBaseAttacker,
    { ...damageBaseDefender, addMissTerm: 100 },
    0,
    0,
    46,
  );
  checkEqual('miss_additive_term_threshold46', [missAdditive.threshold, missAdditive.missed], [46, true]);
  checkEqual('miss_additive_term_roll47_succeeds', model.attackerBaseMissed(
    damageBaseAttacker,
    { ...damageBaseDefender, addMissTerm: 100 },
    0,
    0,
    47,
  ).missed, false);
  const missLowClamp = model.attackerBaseMissed(
    { ...damageBaseAttacker, missAdjust: -200 },
    damageBaseDefender,
    0,
    0,
    98,
  );
  checkEqual('miss_adjust_low_clamp_neg99', [missLowClamp.base, missLowClamp.threshold], [-99, 98]);
  checkEqual('miss_adjust_high_clamp_200', model.attackerBaseMissed(
    { ...damageBaseAttacker, missAdjust: 300 },
    damageBaseDefender,
    0,
    0,
    1,
  ).threshold, 1);
  const missPcExtra = model.attackerBaseMissed(
    { ...damageBaseAttacker, missExtra: -50 },
    damageBaseDefender,
    0,
    0,
    43,
  );
  checkEqual('miss_pc_extra_float_added', [missPcExtra.base, missPcExtra.threshold], [-50, 43]);

  const blur0 = model.defenderBlur(damageBaseAttacker, damageBaseDefender, 1);
  checkEqual('blur_zero_does_not_roll', [blur0.code, blur0.consumed], [0, 0]);
  const blurHit = model.defenderBlur(
    damageBaseAttacker,
    { ...damageBaseDefender, blurPoints: 50 },
    54,
  );
  const blurMiss = model.defenderBlur(
    damageBaseAttacker,
    { ...damageBaseDefender, blurPoints: 50 },
    55,
  );
  checkEqual('blur_threshold54_success', [blurHit.balance, blurHit.threshold, blurHit.code], [110, 54, 5]);
  checkEqual('blur_roll55_fails', blurMiss.code, 0);
  checkEqual('blur_clamps_to_99', model.defenderBlur(
    damageBaseAttacker,
    { ...damageBaseDefender, blurPoints: 1000 },
    99,
  ).threshold, 99);

  const parryNpc = model.defenderProtectParry(
    damageBaseAttacker,
    { ...damageBaseDefender, parrySkillLevel: 0 },
    0,
    0,
    () => 1,
  );
  checkEqual('parry_npc_base_threshold1', parryNpc.threshold, 1);
  checkEqual('parry_npc_base_success_roll1', parryNpc.code, 2);
  const parryPcDefender = {
    ...damageBaseDefender,
    kind: 2,
    level: 100,
    stat58: 100,
    parrySkillLevel: 0,
    blockHitType: 0,
  };
  const parryPc = model.defenderProtectParry(
    damageBaseAttacker,
    parryPcDefender,
    0,
    0,
    () => 14,
  );
  checkEqual('parry_pc_threshold14', [parryPc.skillBonus, parryPc.threshold, parryPc.code], [104, 14, 2]);
  const parryDualFailThenSuccess = model.defenderProtectParry(
    damageBaseAttacker,
    { ...parryPcDefender, blockHitType: 3 },
    0,
    0,
    (() => {
      const values = [15, 14];
      return () => values.shift();
    })(),
  );
  checkEqual(
    'parry_dual_wielding_second_roll_can_succeed',
    [parryDualFailThenSuccess.threshold, parryDualFailThenSuccess.rolls, parryDualFailThenSuccess.code],
    [14, [15, 14], 2],
  );
  const parryDualBothFail = model.defenderProtectParry(
    damageBaseAttacker,
    { ...parryPcDefender, blockHitType: 3 },
    0,
    0,
    (() => {
      const values = [15, 15];
      return () => values.shift();
    })(),
  );
  checkEqual('parry_dual_wielding_both_rolls_fail', [parryDualBothFail.rolls, parryDualBothFail.code], [[15, 15], 0]);
  const parryMode1 = model.defenderProtectParry(
    { ...damageBaseAttacker, modeRaw: 1 },
    parryPcDefender,
    0,
    0,
    () => 10,
  );
  checkEqual('parry_mode1_adds_five_to_attack_base', [parryMode1.base, parryMode1.threshold], [5, 10]);

  const evadeBase = model.defenderProtectEvade(
    damageBaseAttacker,
    { ...damageBaseDefender, class: 3, evadeSkillLevel: 0 },
    0,
    0,
    5,
  );
  checkEqual('evade_npc_class3_threshold5', [evadeBase.attackTable, evadeBase.threshold, evadeBase.code], [100, 5, 3]);
  const evadeDefectAttacker = {
    ...damageBaseAttacker,
    level: 200,
    stat58: 100,
  };
  const evadeDefectDefender = {
    ...damageBaseDefender,
    class: 3,
    level: 200,
    stat58: 255,
    evadeSkillLevel: 0,
  };
  const evadeDefect = model.defenderProtectEvade(
    evadeDefectAttacker,
    evadeDefectDefender,
    0,
    0,
    22,
  );
  checkEqual(
    'evade_defect_uses_parry_table_value116_not_evade_table121',
    [evadeDefect.attackTable, evadeDefect.threshold, evadeDefect.code],
    [116, 22, 3],
  );
  checkEqual('evade_table_vs_parry_table_diff_cell_count', (() => {
    let count = 0;
    for (let row = 0; row < 200; row += 1) {
      for (let column = 0; column < 33; column += 1) {
        if (tables.attack_vs_evade[row][column] !== tables.attack_vs_parry[row][column]) count += 1;
      }
    }
    return count;
  })(), 6189);

  const blockBase = model.defenderProtectBlock(
    damageBaseAttacker,
    damageBaseDefender,
    0,
    0,
    5,
  );
  checkEqual('block_npc_threshold5', [blockBase.threshold, blockBase.code], [5, 4]);
  const blockHigh = model.defenderProtectBlock(
    damageBaseAttacker,
    { ...damageBaseDefender, level: 100, stat58: 100 },
    0,
    0,
    30,
  );
  checkEqual('block_level100_stat100_threshold30', [blockHigh.threshold, blockHigh.code], [30, 4]);
  checkEqual('block_roll31_fails', model.defenderProtectBlock(
    damageBaseAttacker,
    { ...damageBaseDefender, level: 100, stat58: 100 },
    0,
    0,
    31,
  ).code, 0);

  const protectAttackerNorth = { ...damageBaseAttacker, x: 0, z: 1 };
  const protectDefenderDefault = {
    ...damageBaseDefender,
    class: 3,
    x: 0,
    z: 0,
    heading: 0,
    parryHitType: 0,
    blockHitType: 0,
    parrySkillLevel: 0,
    evadeSkillLevel: 0,
    blockSkillLevel: 0,
  };
  const protectParryFirst = model.defenderProtectVsAttacker(
    protectAttackerNorth,
    { ...protectDefenderDefault, parryHitType: 2, blockHitType: 10 },
    0,
    0,
    (() => {
      const values = [1, 99, 99];
      return () => values.shift();
    })(),
  );
  checkEqual('protect_priority_parry_before_evade_block', [protectParryFirst.code, protectParryFirst.rolls], [2, [1]]);
  const protectEvadeSecond = model.defenderProtectVsAttacker(
    protectAttackerNorth,
    { ...protectDefenderDefault, heading: 40, parryHitType: 2, blockHitType: 10 },
    0,
    0,
    (() => {
      const values = [1, 99];
      return () => values.shift();
    })(),
  );
  checkEqual('protect_parry_out_of_arc_falls_to_evade', [protectEvadeSecond.code, protectEvadeSecond.rolls], [3, [1]]);
  const protectBlockAfterEvadeFails = model.defenderProtectVsAttacker(
    protectAttackerNorth,
    { ...protectDefenderDefault, heading: 40, blockHitType: 10 },
    0,
    0,
    (() => {
      const values = [6, 1];
      return () => values.shift();
    })(),
  );
  checkEqual('protect_evade_failure_then_faced_block', [protectBlockAfterEvadeFails.code, protectBlockAfterEvadeFails.rolls], [4, [6, 1]]);
  const protectHeadingWrap = model.defenderProtectVsAttacker(
    protectAttackerNorth,
    { ...protectDefenderDefault, heading: 200, blockHitType: 10 },
    0,
    0,
    (() => {
      const values = [99, 1];
      return () => values.shift();
    })(),
  );
  checkEqual(
    'protect_heading_wrap_200_north_difference_neg56',
    [protectHeadingWrap.direction, protectHeadingWrap.difference, protectHeadingWrap.code, protectHeadingWrap.rolls],
    [256, -56, 4, [99, 1]],
  );
  const protectNone = model.defenderProtectVsAttacker(
    protectAttackerNorth,
    protectDefenderDefault,
    0,
    0,
    () => 99,
  );
  checkEqual('protect_no_eligible_then_zero', [protectNone.code, protectNone.rolls], [0, [99]]);

  checkEqual('siege_adjust_null', model.siegeAdjust(null, 1, 2), 1);
  checkEqual('siege_adjust_mode2_attackable', model.siegeAdjust({ siegeFlagE8d: 0 }, 1, 2), 0.1);
  checkEqual('siege_adjust_mode1_attackable', model.siegeAdjust({ siegeFlagE8d: 0 }, 1, 1), 0.05);
  checkEqual('siege_adjust_attackable_other_mode', model.siegeAdjust({ siegeFlagE8d: 0 }, 1, 0), 1);
  checkEqual('siege_adjust_flag_nonzero_attackable2', model.siegeAdjust({ siegeFlagE8d: 1 }, 2, 2), 0.25);

  const primaryAttacker = {
    ...damageBaseAttacker,
    x: 0,
    z: 1,
    critRateE80: -5,
    rawMin: 500,
    rawMax: 500,
    currentWeaponSkillLevel: 0,
    siegeFlagE8d: 0,
  };
  const primaryDefender = {
    ...protectDefenderDefault,
    armor: 0,
    extraMitigation: 0,
    flags: 0,
    blurPoints: 0,
  };
  const primaryHit = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: primaryDefender,
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [2, 6],
  });
  checkEqual(
    'primary_melee_normal_hit_flow',
    [primaryHit.stage, primaryHit.damage, primaryHit.reason, primaryHit.numberConsumed, primaryHit.onesConsumed],
    ['hit', 499, 0, 2, 2],
  );
  const primaryCritThresholdHit = model.primaryMeleeAttack({
    attacker: { ...primaryAttacker, critRateE80: 0 },
    defender: primaryDefender,
    weaponSkillId: 1,
    critRoll: 5,
    rawDamageRoll: 500,
    ones: [2, 6],
  });
  checkEqual(
    'primary_melee_crit_roll5_reason15',
    [primaryCritThresholdHit.damage, primaryCritThresholdHit.reason],
    [999, 0x0f],
  );
  const primaryCritThresholdMiss = model.primaryMeleeAttack({
    attacker: { ...primaryAttacker, critRateE80: 0 },
    defender: primaryDefender,
    weaponSkillId: 1,
    critRoll: 6,
    rawDamageRoll: 500,
    ones: [2, 6],
  });
  checkEqual(
    'primary_melee_crit_roll6_not_crit',
    [primaryCritThresholdMiss.damage, primaryCritThresholdMiss.reason],
    [499, 0],
  );
  const primaryZeroDamage = model.primaryMeleeAttack({
    attacker: { ...primaryAttacker, rawMin: 0, rawMax: 0 },
    defender: primaryDefender,
    weaponSkillId: 1,
    critRoll: 1,
    rawDamageRoll: 0,
    ones: [1],
  });
  checkEqual(
    'primary_melee_zero_damage_stops_before_ones',
    [primaryZeroDamage.stage, primaryZeroDamage.reason, primaryZeroDamage.onesConsumed],
    ['damage', 1, 0],
  );
  const primaryZeroWeaponSkill = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: primaryDefender,
    weaponSkillId: 0,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [1],
  });
  checkEqual(
    'primary_melee_zero_weapon_skill_stops_before_ones',
    [primaryZeroWeaponSkill.stage, primaryZeroWeaponSkill.reason, primaryZeroWeaponSkill.onesConsumed],
    ['weapon_skill', 1, 0],
  );
  const primaryBlur = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: { ...primaryDefender, blurPoints: 50 },
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [1, 1],
  });
  checkEqual(
    'primary_melee_blur_before_miss',
    [primaryBlur.stage, primaryBlur.reason, primaryBlur.onesConsumed],
    ['blur', 5, 1],
  );
  const primaryBlurThenMiss = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: { ...primaryDefender, blurPoints: 50 },
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [56, 1, 99],
  });
  checkEqual(
    'primary_melee_blur_fail_then_miss',
    [primaryBlurThenMiss.stage, primaryBlurThenMiss.reason, primaryBlurThenMiss.onesConsumed],
    ['miss', 1, 2],
  );
  const primaryFlag1000 = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: { ...primaryDefender, blurPoints: 50, flags: 0x1000 },
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [2],
  });
  checkEqual(
    'primary_melee_flags_1000_skip_blur_and_protect',
    [primaryFlag1000.stage, primaryFlag1000.damage, primaryFlag1000.onesConsumed],
    ['hit', 499, 1],
  );
  const primaryFlagBit0 = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: { ...primaryDefender, blurPoints: 50, flags: 1 },
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [1, 99],
  });
  checkEqual(
    'primary_melee_bit0_skips_protect_but_keeps_blur',
    [primaryFlagBit0.stage, primaryFlagBit0.reason, primaryFlagBit0.onesConsumed],
    ['blur', 5, 1],
  );
  const primaryProtectParry = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: { ...primaryDefender, parryHitType: 2, blockHitType: 10 },
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [2, 1, 99],
  });
  checkEqual(
    'primary_melee_protect_reason2',
    [primaryProtectParry.stage, primaryProtectParry.reason, primaryProtectParry.onesConsumed],
    ['protect', 2, 2],
  );
  const primaryProtectEvade = model.primaryMeleeAttack({
    attacker: primaryAttacker,
    defender: primaryDefender,
    weaponSkillId: 1,
    critRoll: 50,
    rawDamageRoll: 500,
    ones: [2, 2],
  });
  checkEqual(
    'primary_melee_protect_reason3',
    [primaryProtectEvade.stage, primaryProtectEvade.reason, primaryProtectEvade.onesConsumed],
    ['protect', 3, 2],
  );

  const orchestraAttacker = {
    ...primaryAttacker,
    dualSkillLevel: 0,
    equipment: {
      0: { category: 1, delayByte: 50 },
      1: { category: 1, delayByte: 50 },
    },
    playerSkill: () => 0,
    attackModeDa: 0,
    type18: 3,
    secondaryWeaponTypeD8: 1,
  };
  const orchestraDefender = { ...primaryDefender, currentHp: 120 };
  const orchestraSuccess = model.simulateMeleeOrchestration({
    attacker: orchestraAttacker,
    defender: orchestraDefender,
    duelRoll: 9,
    primaryDamage: 100,
    secondaryDamage: 50,
  });
  checkEqual('melee_orchestration_dualwield_total150', [
    orchestraSuccess.attackTimes,
    orchestraSuccess.probabilityRolled,
    orchestraSuccess.probabilitySuccess,
    orchestraSuccess.calls,
    orchestraSuccess.totalDamage,
    orchestraSuccess.memory,
  ], [
    1,
    true,
    true,
    { primary: 1, secondary: 1 },
    150,
    { hostileDamage: 150, appliedDamage: 120 },
  ]);
  const orchestraSecondaryType10 = model.simulateMeleeOrchestration({
    attacker: { ...orchestraAttacker, secondaryWeaponTypeD8: 10 },
    defender: orchestraDefender,
    duelRoll: 9,
    primaryDamage: 100,
    secondaryDamage: 50,
  });
  checkEqual('melee_orchestration_secondary_type10_skips', [
    orchestraSecondaryType10.calls,
    orchestraSecondaryType10.totalDamage,
  ], [{ primary: 1, secondary: 0 }, 100]);
  const orchestraAttackModeNonZero = model.simulateMeleeOrchestration({
    attacker: { ...orchestraAttacker, attackModeDa: 1 },
    defender: orchestraDefender,
    duelRoll: 9,
    primaryDamage: 100,
    secondaryDamage: 50,
  });
  checkEqual('melee_orchestration_attack_mode_nonzero_skips_dual', [
    orchestraAttackModeNonZero.probabilityRolled,
    orchestraAttackModeNonZero.calls,
  ], [false, { primary: 1, secondary: 0 }]);
  const orchestraType18 = model.simulateMeleeOrchestration({
    attacker: { ...orchestraAttacker, type18: 2 },
    defender: orchestraDefender,
    duelRoll: 9,
    primaryDamage: 100,
    secondaryDamage: 50,
  });
  checkEqual('melee_orchestration_type18_not3_skips_dual', [
    orchestraType18.probabilityRolled,
    orchestraType18.calls,
  ], [false, { primary: 1, secondary: 0 }]);

  const failedChecks = checks.filter((entry) => !entry.passed);
  const tableLoaderMismatches = [
    {
      table: 'dps_compatiblelevel',
      fileRows: 400,
      bootTableRows: 255,
      getterClamp: { levelMin: 1, levelMax: 400 },
      grade: 'A-source/C-runtime',
      note: '文件 400 行、启动装载 255 行、getter 允许到 400；256..400 行在原版 BSS 中的实际值未闭合。',
    },
    {
      table: 'comp_lvl_weapon_dam_bonus',
      fileRows: 200,
      bootTableRows: 255,
      getterClamp: { levelMin: 1, levelMax: 255, modeMax: 0 },
      grade: 'A-source/C-runtime',
      note: '文件仅 200 行但启动请求 255 行、getter 允许 255；缺失 55 行和 201..255 的运行态值未闭合。',
    },
    {
      table: 'skill_bonus',
      fileRows: 33,
      bootTableRows: 33,
      getterClamp: { rowMin: 0, rowMax: 33 },
      grade: 'A-source/C-runtime',
      note: '33 行索引 0..32；getter 对 row=33 不拒绝，原版越界读取内容未闭合。',
    },
    {
      table: 'melee_base_dps',
      fileRows: 200,
      bootTableRows: 200,
      getterClamp: { rowMin: 0, rowMax: 200 },
      grade: 'A-source/C-runtime',
      note: '200 行索引 0..199；getter 允许 row=200，原版越界读取内容未闭合。',
    },
    {
      table: 'dual_delay_mod',
      fileRows: 100,
      bootTableRows: 100,
      getterClamp: { secondDelayMin: 1, secondDelayMax: 100, firstDelay: 'unclamped' },
      grade: 'A-source/C-runtime',
      note: '第二参数被 clamp 到 1..100，第一参数不 clamp；slot1 delay=0 时可能访问数组前一行。',
    },
  ];

  const findings = [
    {
      id: 'RRW009W011-E84-01',
      grade: 'A',
      statement: '随机源分成两条独立流：number1_100 以 0x081680a8 为游标循环读取 0x083cbc40 的 1000 项表；number 调用外部 random 包装并用 2147483648 缩放，且多处 ROUND 是 RC=3 向零截断。',
    },
    {
      id: 'RRW009W011-E84-02',
      grade: 'A',
      statement: '攻击/防御/双持/属性/强度表 getter 的实际基址、索引与 clamp 已由指令锚点闭合；skill_bonus、dps_compatiblelevel、comp_lvl_weapon_dam_bonus、melee_base_dps 存在文件行数与启动装载/边界允许范围失配。',
    },
    {
      id: 'RRW009W011-E84-03',
      grade: 'A',
      statement: 'primary_melee_attack 的伤害、暴击、双持、blur、miss、protect 判定顺序与 reason code 已闭合；普通命中 reason=0、暴击=0x0f，miss/无效伤害=1，blur=5，protect=2/3/4。',
    },
    {
      id: 'RRW009W011-E84-04',
      grade: 'A',
      statement: 'final_melee_damage 使用护甲曲线、可选 mitigation 与 adjust_pvx_balance(mode=2) 计算；按 RC=3 截断，夹具 raw=500 非暴击为 499、默认暴击为 999、critAdjust=50 为 1249、mitigation=100 为 249、armor=1000/raw=1000 为 276。PC 对 NPC 的 row 由 strength 区间决定，PC 对 PC 取 war_balance_mod 的阵营行。',
    },
    {
      id: 'RRW009W011-E84-05',
      grade: 'A-defect',
      statement: 'defender_protect_evade 在 0x080b8e99 调用 0x08120e14（attack_vs_parry），不是 0x08120dc8（attack_vs_evade）；整个可执行段无对 0x08120dc8 的直接调用，evade 与 parry 表 6600 格中有 6189 格不同。',
    },
    {
      id: 'RRW009W011-E84-06',
      grade: 'A-defect',
      statement: 'spawn_adjust_damage 的 mode=2 分支两次都调用 get_spawn_damage(...,3,0)，随后仍执行 0.9f*max 的 min 修正；max=100 截断为 89，该原版行为与双调同槽缺陷均被保留在夹具中，未静默修正。',
    },
    {
      id: 'RRW009W011-E84-07',
      grade: 'A',
      statement: 'defender_protect_vs_attacker 先做 heading>192 且 dir<64 的 +256 方向回绕（heading=200 北向夹具得到 direction=256、difference=-56），再按 parry(2) → evade(3) → block(4) 固定优先级判定；parry 对双持防御者固定消费两次 number1_100。',
    },
    {
      id: 'RRW009W011-E84-08',
      grade: 'A',
      statement: 'get_spawn_direction 用 atan2(attacker.x-defender.x, attacker.z-defender.z) 与 128/pi 映射并 RC=3 截断后归一化；西向为 193 而非 192，西南/西北分别为 161/225。',
    },
    {
      id: 'RRW009W011-E84-09',
      grade: 'A/B',
      statement: 'spawn_attack_times 恒为 1；melee_attack 仅在 +0xda==0 且 +0x18==3 时调用 spawn_duelwield_probability，该函数本身不做调用门控；副手仅在概率成功、+0xda==0 且 +0xd8!=10 时执行。',
    },
    {
      id: 'RRW009W011-E84-10',
      grade: 'A/B',
      statement: 'get_player_damage 与 get_npc_damage 的 DPS、技能、熟练度、属性与武器派生公式已闭合；NPC 夹具因 float32 常量与 RC=3 截断得到无武器 161/248、带武器 168/263，而非十进制理想四舍五入值。craft 加成与 weapon-skill index 映射尚未闭合，因此非零 craft 路径不能宣称 A 级完整。',
    },
    {
      id: 'RRW009W011-E84-11',
      grade: 'B',
      statement: 'spawn_adjust_hittype 与 spawn_adjust_damage 的 +1a0/+1b0、slot0..4 顺序已闭合，但槽位业务命名与 +1b4 mode 语义只保留原始编号，不人为改名。',
    },
    {
      id: 'RRW009W011-E84-12',
      grade: 'C/D',
      statement: '本轮闭合战斗结算与怪物近战契约，不重复扩写 E39/E49 的基础 Mob AI；Web 产品实现与怪物技能/掉落/经验接入不在本轮代码修改范围，需按 RF-09/RF-11 后续对齐。',
    },
  ];

  const residuals = [
    'x87 80-bit 中间精度与 JS double 在极近整数的边界可能差 1 ULP；本轮已用 float32 常量与 RC=3 截断夹具验证例如 499/54/89，但未做 x87 逐位动态采样，A 级只到已存 float32 边界、公式顺序与截断语义级。',
    'get_bonus_value_adj_by_craft 未完整逆向；武器 min/max 使用 craftBonus=0 的夹具，非零制作加成路径未闭合。',
    'get_index_weapon_skill 的分类映射未恢复；PC 武器公式夹具显式传入已解析的 weapon skill level，不宣称从 item.category 自动推导。',
    'get_spawn_skill 的角色/怪物技能槽与防御技能运行时映射未动态互证；模型以显式 skillLevel/playerSkill 输入表示，不能据此宣称完整角色运行态已接通。',
    'is_attackable_object、siegeFlagE8d 赋值、factionGroup 来源以及 heal/party 反馈仍为显式输入或外部范围；siegeAdjust 与 adjust_pvx_balance 只闭合函数内分支。',
    'spawn_adjust_hittype 的 +1a0/+1b0 与装备槽业务语义、+1b4 的正式模式名仍待后续运行时互证；本轮只保留这些原始偏移与参数顺序。',
    'skill_bonus(row=33)、melee_base_dps(row=200)、dps_compatiblelevel(256..400)、comp_lvl_weapon_dam_bonus(201..255)、dual_delay_mod(firstDelay=0) 的原版越界/未装载内存值未闭合，不臆造填充。',
    'defender_protect_evade 调用 parry 表与 spawn_adjust_damage mode=2 双调同槽是已确认的原版兼容缺陷；若产品选择修复，必须做显式版本开关并保留 1:1 兼容路径。',
    'get_spawn_direction 的 atan2 极点、NaN/超范围坐标与 x87 精确舍入未做动态运行态采样；当前夹具覆盖八方向与截断差异。',
    '完整怪物技能、掉落、击杀经验、heartbeat 状态机不在本轮新增证据范围；基础 Mob AI 引用 E39/E49，本轮只闭合其近战结算与防御契约。',
  ];

  const integrationContract = {
    requirements: [
      'RF-09：战斗计算必须读取原版表文件及已记录的索引方向，区分 number1_100 循环表与 number 外部随机流，不得用同一随机函数替代。',
      'RF-09：primary/secondary 近战结算必须保持 finalDamage、weapon-skill、blur、miss、protect 的判定顺序与 reason code。',
      'RF-09：evade 使用 attack_vs_parry 表的原版缺陷必须显式记录；默认 1:1 模式保留，若提供修正模式需单独版本开关。',
      'RF-11：PC/NPC 武器伤害接入前需闭合 get_bonus_value_adj_by_craft 与 get_index_weapon_skill；未闭合路径不得用猜测公式替代。',
      'RF-11：表装载边界失配与越界读取需要运行态验证或安全拒绝策略；不得静默填 0 后声称 1:1。',
      'QA：将本脚本作为离线契约回归，连续两次输出 SHA-256 必须一致；后续产品接入补齐端到端动态黄金夹具。',
    ],
    notChangedInThisRound: [
      'gayax-web 产品运行时代码',
      '共享知识库索引与 CSV',
      '原资源文件',
      'Git 提交与 Issue',
    ],
  };

  return {
    schema: 'gayax-e84-combat-mob-contract-v1',
    round: 32,
    evidence: 'E84',
    chain: 'RR-W009W011 / C68',
    evidenceDate: '2026-12-18',
    scope: {
      included: [
        'number / number1_100 随机流',
        '战斗相关表 getter、基址、clamp 与文件身份',
        '普通/暴击/双持近战流程',
        '最终伤害、PC/NPC 武器伤害与 siege 调整',
        'miss / blur / evade / parry / block 判定',
        '方向、攻击延迟与槽位派生辅助函数',
      ],
      excluded: [
        '完整 Mob heartbeat 状态机（引用 E39/E49）',
        '怪物技能、掉落、击杀经验',
        '产品运行时代码接入',
      ],
    },
    script: 'gayax-web/scripts/verify-combat-mob-contract.mjs',
    output: outputRelativePath,
    sourceLabel: 'server-zoned-data-mirror',
    inputs: {
      zoned: zonedIdentity,
      tables: tableEvidence,
      tableLoaderMismatches,
    },
    binaryAnchors: {
      programHeaders: elf.programHeaders.map((header) => ({
        type: header.type,
        fileOffset: hex(header.fileOffset),
        virtualAddress: hex(header.virtualAddress),
        fileSize: header.fileSize,
        memorySize: header.memorySize,
        flags: header.flags,
      })),
      constants,
      functionFingerprints,
      instructionAnchors,
      directCallScan,
    },
    fixtures: {
      number1_100: {
        first30,
        last10: randomValues.slice(-10),
        cycleLength: 1000,
        cycleSum: observed1000.reduce((sum, value) => sum + value, 0),
        wrapAfter1000: observed1001,
        frequencyPerValue: { values: frequency.size, min: 10, max: 10 },
      },
      number: numberFixtures.map((fixture) => ({
        ...fixture,
        actual: model.numberRoll(fixture.min, fixture.max, fixture.random),
      })),
      lookups: lookupFixtures.map(([id, actual, expected]) => ({ id, actual, expected })),
      direction: compassFixtures.map(([name, x, z, expected]) => ({
        name,
        deltaX: x,
        deltaZ: z,
        actual: model.spawnDirection(directionOrigin, { x, z }),
        expected,
      })),
      originDelay: originDelayFixtures.map(([name, spawn, skill, expected]) => ({
        name,
        skill,
        expected,
        actual: model.getOriginDelay(spawn, 0, () => skill, null, null),
      })),
      duelwield: {
        isDualWieldingThresholds: { 1: false, 2: true, 7: true, 8: false },
        probabilityFixture: {
          dualProb: duelAt9.dualProb,
          delayMod: duelAt9.delayMod,
          threshold: duelAt9.threshold,
          roll9: duelAt9.success,
          roll10: duelAt10.success,
        },
      },
      damage: {
        finalMelee: damageFixtures.map(([id, attacker, defender, rawDamage, critical, expected]) => ({
          id,
          attackerLevel: attacker.level,
          defenderLevel: defender.level,
          armor: defender.armor,
          extraMitigation: defender.extraMitigation,
          critAdjust: attacker.critAdjust,
          rawDamage,
          critical,
          expected,
          actual: model.finalMeleeDamage(attacker, defender, rawDamage, critical),
        })),
        playerDamage: {
          mode0Weapon: { min: 45, max: 61 },
          mode1Weapon: { min: 43, max: 58 },
          mode2Weapon: { min: 42, max: 66 },
          unarmed: { min: 8, max: 10 },
          craftBonusAssumption: 0,
          unresolved: ['get_bonus_value_adj_by_craft', 'get_index_weapon_skill'],
        },
        npcDamage: {
          noWeapon: { min: 161, max: 248 },
          withWeapon: { min: 168, max: 263 },
        },
        adjustDamage: {
          mode0Class1: adjustedMode0,
          mode0Class3: adjustedMode0Offhand,
          mode1: adjustedMode1,
          mode2OriginalDefect: adjustedMode2,
        },
        adjustHittype: {
          mode0: hitMode0,
          mode1: hitMode1,
          mode2: hitMode2,
        },
      },
      defense: {
        miss: {
          base: { threshold: 1, roll1: true, roll2: false },
          additive100: { threshold: 46, roll46: true, roll47: false },
          lowClamp: { base: -99, threshold: 98 },
          highClamp: { threshold: 1 },
          pcExtraMinus50: { base: -50, threshold: 43 },
        },
        blur: { threshold: 54, roll54: 5, roll55: 0 },
        parry: {
          npcBase: { threshold: 1 },
          pcDefender: { threshold: 14, skillBonus: 104 },
          dualWield: { threshold: 14, rolls: [15, 14], code: 2 },
          mode1Bonus: { base: 5, threshold: 10 },
        },
        evade: {
          npcClass3Base: { threshold: 5, attackTable: 100 },
          originalDefectFixture: {
            attackTableUsed: 116,
            attackTableAvailableForEvade: 121,
            thresholdActual: 22,
            thresholdIfEvadeTableUsed: 19,
          },
          diffCellCountVsParry: 6189,
        },
        block: {
          npcBase: { threshold: 5 },
          level100Stat100: { threshold: 30, roll30: 4, roll31: 0 },
        },
        protectPriority: [
          { case: 'parry-first', code: 2, rolls: [1] },
          { case: 'evade-after-parry-arc-miss', code: 3, rolls: [1] },
          { case: 'block-after-evade-fail', code: 4, rolls: [6, 1] },
          { case: 'heading-wrap-200-north', direction: 256, difference: -56, code: 4, rolls: [99, 1] },
        ],
      },
      attackFlow: {
        primaryNormalHit: primaryHit,
        primaryCritAtThreshold: primaryCritThresholdHit,
        primaryCritBelowThreshold: primaryCritThresholdMiss,
        primaryZeroDamage: primaryZeroDamage,
        primaryZeroWeaponSkill: primaryZeroWeaponSkill,
        primaryBlur: primaryBlur,
        primaryBlurThenMiss: primaryBlurThenMiss,
        primaryFlags1000: primaryFlag1000,
        primaryBit0: primaryFlagBit0,
        primaryProtectParry: primaryProtectParry,
        primaryProtectEvade: primaryProtectEvade,
        orchestrationDualWield: orchestraSuccess,
        orchestrationSecondaryType10: orchestraSecondaryType10,
      },
    },
    findings,
    residuals,
    integrationContract,
    checks,
    summary: {
      total: checks.length,
      passed: checks.length - failedChecks.length,
      failed: failedChecks.length,
      failedChecks: failedChecks.map((entry) => entry.id),
      status: failedChecks.length === 0 ? 'passed' : 'failed',
    },
  };
}

const evidence = buildEvidence();
const serialized = `${JSON.stringify(evidence, null, 2)}\n`;
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, serialized, 'utf8');
process.stdout.write(
  `${JSON.stringify({
    output: outputRelativePath,
    checks: evidence.summary,
    sha256: sha256(Buffer.from(serialized, 'utf8')),
  }, null, 2)}\n`,
);
if (evidence.summary.failed > 0) process.exitCode = 1;
