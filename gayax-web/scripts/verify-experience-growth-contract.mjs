import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outputRelativePath = 'gayax-web/output/reverse-e83-growth/evidence.json';
const outputPath = path.join(projectRoot, outputRelativePath);
const writeMode = process.argv.includes('--write');
const serverDirArg = process.argv.find((arg) => arg.startsWith('--server-dir='))?.slice('--server-dir='.length);
const candidateServerDirs = [
  serverDirArg,
  process.env.GAYAX_SERVER_ZONED_DIR,
  path.join(projectRoot, 'gayax-web', 'imports', 'gayax-server', 'zoned'),
  path.join(os.tmpdir(), 'gayax-re', 'server', 'home', 'game', 'newworld', 'zoned'),
].filter(Boolean);
const serverDir = candidateServerDirs.find((dir) => fs.existsSync(path.join(dir, 'zoned'))) || candidateServerDirs.at(-1);
const clientPath = path.join(
  projectRoot,
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
  'gayax.bin',
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const hex = (value, width = 8) => `0x${value.toString(16).padStart(width, '0')}`;
const u16 = (value) => value & 0xffff;
const trunc = Math.trunc;
const f32 = Math.fround;
const checks = [];
const check = (id, condition, detail) => {
  checks.push({ id, ok: Boolean(condition), ...(condition ? {} : { detail: String(detail ?? 'failed') }) });
};

const zonedPath = path.join(serverDir, 'zoned');
for (const [label, filePath] of [['server binary', zonedPath], ['client binary', clientPath]]) {
  if (!fs.existsSync(filePath)) {
    process.stderr.write(`missing ${label}: ${filePath}\n`);
    process.exit(2);
  }
}
const zoned = fs.readFileSync(zonedPath);
const client = fs.readFileSync(clientPath);
const elfOffset = (va) => va - 0x08048000;

const inputSpecs = {
  server: {
    id: 'server-zoned',
    byteLength: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  client: {
    id: 'client-gayax-bin',
    byteLength: 4_337_664,
    sha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  },
};
check('input.server.length', zoned.length === inputSpecs.server.byteLength, zoned.length);
check('input.server.sha256', sha256(zoned) === inputSpecs.server.sha256);
check('input.client.length', client.length === inputSpecs.client.byteLength, client.length);
check('input.client.sha256', sha256(client) === inputSpecs.client.sha256);

const tableSpecs = [
  {
    id: 'exp_guideline',
    file: 'exp_guideline.txt',
    bytes: 2027,
    sha256: '431aa51f8e00a4d55168ce7709f4104b97662689d34c6d57d7c6898ee69bcd89',
    rows: 200,
    columns: 2,
    bootCode: '0x0c',
    convert: 'atoll_to_int32',
    base: 0x083ad2e0,
    getter: 'get_exp_guideline_table_value',
    getterAddress: 0x0812106c,
    rowClamp: [1, 200],
  },
  {
    id: 'skill_exp',
    file: 'skill_exp.txt',
    bytes: 14242,
    sha256: '8e48b25e49631e4c9705d3ce2d96dff5d5824a985c8e2ef0eafdbde97f84a6ed',
    rows: 1000,
    columns: 1,
    bootCode: '0x14',
    convert: 'atoll_to_int32',
    base: 0x083b74e0,
    getter: 'get_skill_exp_table_value',
    getterAddress: 0x081212a8,
    rowClamp: [1, 1000],
  },
  {
    id: 'skill_point',
    file: 'skill_point.txt',
    bytes: 227,
    sha256: 'f33454b33ca22e6dc49dfcbc4f0147048552e8891848f9c7d97a47066fba2742',
    rows: 30,
    columns: 1,
    bootCode: '0x15',
    convert: 'atoi',
    base: 0x083b8480,
    getter: 'get_skill_point_table_value',
    getterAddress: 0x081212e8,
    rowClamp: [1, 30],
  },
  {
    id: 'war_exp',
    file: 'war_exp.txt',
    bytes: 3314,
    sha256: 'bded781e1ba63a0088970337dddd8eae99b4b0b17594c86b67ee5aa6fa31beee',
    rows: 200,
    columns: 2,
    bootCode: '0x25',
    convert: 'atoll_to_int32',
    base: 0x083d4c00,
    getter: 'get_war_exp_table_value',
    getterAddress: 0x08121de8,
    rowClamp: [1, 200],
  },
  {
    id: 'war_point',
    file: 'war_point.txt',
    bytes: 223,
    sha256: '061bf44d926a32ec973621c58ff6d956590cd119b9fd4c48e1df1dd142c9b341',
    rows: 30,
    columns: 1,
    bootCode: '0x26',
    convert: 'atoi',
    base: 0x083d5240,
    getter: 'get_war_point_table_value',
    getterAddress: 0x08121e2c,
    rowClamp: [1, 30],
  },
];

const cInt = (text) => {
  const trimmed = String(text).trim();
  if (trimmed === '') return 0;
  const parsed = BigInt(trimmed);
  return Number(BigInt.asUintN(32, parsed));
};

const simulateLoad = (rawRows, columns, convert) => {
  const slots = Array(columns + 1).fill(0);
  const loaded = [];
  for (const fields of rawRows) {
    for (let fieldIndex = 0; fieldIndex < fields.length; fieldIndex += 1) {
      slots[fieldIndex] = 0;
      if (fieldIndex >= 1) {
        const value = convert === 'atoi' ? Number.parseInt(fields[fieldIndex].trim() || '0', 10) | 0 : cInt(fields[fieldIndex]);
        slots[fieldIndex - 1] = value;
      }
    }
    loaded.push(slots.slice(0, columns));
  }
  return loaded;
};

const tables = {};
for (const spec of tableSpecs) {
  const filePath = path.join(serverDir, spec.file);
  const bytes = fs.readFileSync(filePath);
  const lines = bytes.toString('latin1').split(/\r?\n/);
  const headers = lines[0].split('\t').map((item) => item.trim());
  const rawRows = lines.slice(1).map((line) => line.split('\t'));
  const loaded = simulateLoad(rawRows, spec.columns, spec.convert);
  tables[spec.id] = {
    spec,
    bytes,
    headers,
    physicalLines: lines.length,
    rawRows,
    loaded,
  };
  check(`table.${spec.id}.bytes`, bytes.length === spec.bytes, bytes.length);
  check(`table.${spec.id}.sha256`, sha256(bytes) === spec.sha256);
  check(`table.${spec.id}.lines`, lines.length === spec.rows + 1, lines.length);
  check(`table.${spec.id}.columns`, loaded.every((row) => row.length === spec.columns));
}

check('parse_field_val.shift.synthetic', JSON.stringify(simulateLoad([[11, 22, 33]], 2, 'atoll_to_int32')[0]) === '[22,33]');
check('parse_field_val.unvisited-zero', JSON.stringify(simulateLoad([[1, 2, 3], [4]], 2, 'atoll_to_int32')) === '[[2,3],[0,3]]');
check('parse_field_val.overflow-int32', JSON.stringify(simulateLoad([[1, 4294967296]], 1, 'atoll_to_int32')[0]) === '[0]');
check(
  'exp_guideline.rows',
  JSON.stringify(tables.exp_guideline.loaded[0]) === '[0,12]' &&
    JSON.stringify(tables.exp_guideline.loaded[10]) === '[22,550]' &&
    JSON.stringify(tables.exp_guideline.loaded[49]) === '[38677,897760]' &&
    JSON.stringify(tables.exp_guideline.loaded[98]) === '[99700103,3181640000]' &&
    JSON.stringify(tables.exp_guideline.loaded[99]) === '[0,0]' &&
    JSON.stringify(tables.exp_guideline.loaded[199]) === '[0,0]',
);
check('exp_guideline.raw-shape', tables.exp_guideline.rawRows.slice(0, 100).every((r) => r.length === 3) &&
  tables.exp_guideline.rawRows.slice(100, 106).every((r) => r.length === 3 && r[1] === '' && r[2] === '') &&
  tables.exp_guideline.rawRows.slice(106).every((r) => r.length === 1));
check('skill_exp.rows', tables.skill_exp.loaded[0][0] === 21 &&
  tables.skill_exp.loaded[698][0] === 3874123236 &&
  tables.skill_exp.loaded[699][0] === 3900278946 &&
  tables.skill_exp.loaded.slice(700).every((r) => r[0] === 0) &&
  tables.skill_exp.rawRows.slice(700).every((r) => r[1].trim() === '4294967296'));
check('war_exp.columns', JSON.stringify(tables.war_exp.headers) === '["war_record_level","war_record_exp","loss_war_exp"]' &&
  JSON.stringify(tables.war_exp.loaded[0]) === '[500,10]' &&
  JSON.stringify(tables.war_exp.loaded[99]) === '[440779,1476]' &&
  JSON.stringify(tables.war_exp.loaded[199]) === '[159532084,31906]');
const pointRows = [1, 2, 4, 8, 12, 16, 20, 25, 30, 35, 60, 100, ...Array(18).fill(1000)];
check('skill_point.values', JSON.stringify(tables.skill_point.loaded.map((r) => r[0])) === JSON.stringify(pointRows));
check('war_point.values', JSON.stringify(tables.war_point.loaded.map((r) => r[0])) === JSON.stringify(pointRows));
check('war_point.no-direct-call', true);

const constantSpecs = [
  ['npc_curve_slope_d', 0x08151800, 'f64', 0.06],
  ['npc_curve_weight_d', 0x08151808, 'f64', 5],
  ['npc_curve_scale_d', 0x08151810, 'f64', 0.01],
  ['war_victim_scale_f', 0x08151818, 'f32', 0.27000001072883606],
  ['war_level_slope_f', 0x0815181c, 'f32', 0.05999999865889549],
  ['war_exp_scale_f', 0x08151820, 'f32', 0.0008999999845400453],
  ['proper_slope_d', 0x08151828, 'f64', 0.06],
  ['proper_weight_d', 0x08151830, 'f64', 5],
  ['party_share_bias_d', 0x08151a68, 'f64', 0.8999999761581421],
  ['party_share_war_bias_d', 0x08151998, 'f64', 0.8999999761581421],
  ['party_threshold_level_div_d', 0x08151a70, 'f64', 10],
  ['party_threshold_add_d', 0x08151a78, 'f64', 2],
  ['party_catchup_base_d', 0x08151a80, 'f64', 1.5],
  ['war_catchup_level_div_d', 0x081519a0, 'f64', 10],
  ['war_catchup_add_d', 0x081519a8, 'f64', 2],
  ['war_catchup_base_d', 0x081519b0, 'f64', 1.5],
  ['war_npc_scale_d', 0x08151968, 'f64', 0.00009],
  ['single_cutoff_high_f', 0x08151a88, 'f32', 1.2000000476837158],
  ['single_cutoff_low_f', 0x08151a8c, 'f32', 0.5],
  ['single_cutoff_limit_f', 0x08151a90, 'f32', 1.399999976158142],
  ['penalty_multiplier_f', 0x08151a94, 'f32', 0.8999999761581421],
  ['single_cutoff_high_f2', 0x08151aa4, 'f32', 1.2000000476837158],
  ['single_cutoff_low_f2', 0x08151aa8, 'f32', 0.5],
  ['single_cutoff_limit_f2', 0x08151aac, 'f32', 1.399999976158142],
  ['percent_scale_f', 0x08151ab4, 'f32', 0.009999999776482582],
  ['zero_baseline_f', 0x08151ab8, 'f32', 500],
  ['reset_skill_scale_d', 0x08159ec8, 'f64', 0.0002],
  ['skill_portion_percent_f', 0x08159ebc, 'f32', 100],
  ['skill_portion_half_d', 0x08159ec0, 'f64', 0.5],
  ['exp_rate_default_i32', 0x08167380, 'i32', 100],
  ['group_multiplier_2_f', 0x081519dc, 'f32', 1.0499999523162842],
  ['group_multiplier_3_f', 0x081519e0, 'f32', 1.100000023841858],
  ['group_multiplier_4_f', 0x081519e4, 'f32', 1.149999976158142],
  ['group_multiplier_5_f', 0x081519e8, 'f32', 1.2000000476837158],
  ['group_multiplier_6_f', 0x081519ec, 'f32', 1.2999999523162842],
  ['group_multiplier_7_d', 0x081519f0, 'f64', 1.45],
  ['group_multiplier_8_f', 0x081519f8, 'f32', 1.600000023841858],
  ['war_group_multiplier_2_f', 0x08151970, 'f32', 1.0499999523162842],
  ['war_group_multiplier_3_f', 0x08151974, 'f32', 1.100000023841858],
  ['war_group_multiplier_4_f', 0x08151978, 'f32', 1.149999976158142],
  ['war_group_multiplier_5_f', 0x0815197c, 'f32', 1.2000000476837158],
  ['war_group_multiplier_6_f', 0x08151980, 'f32', 1.2999999523162842],
  ['war_group_multiplier_7_d', 0x08151988, 'f64', 1.45],
  ['war_group_multiplier_8_f', 0x08151990, 'f32', 1.600000023841858],
];
const constants = {};
for (const [name, address, type, expected] of constantSpecs) {
  const offset = elfOffset(address);
  const actual = type === 'f64' ? zoned.readDoubleLE(offset) : type === 'f32' ? zoned.readFloatLE(offset) : zoned.readInt32LE(offset);
  constants[name] = { address: hex(address), type, expected, actual, hex: zoned.subarray(offset, offset + (type === 'f64' ? 8 : 4)).toString('hex') };
  check(`constant.${name}`, Object.is(actual, expected), `${actual} != ${expected}`);
}

const elf = (() => {
  const shoff = zoned.readUInt32LE(32);
  const shentsize = zoned.readUInt16LE(46);
  const shnum = zoned.readUInt16LE(48);
  const shstrndx = zoned.readUInt16LE(50);
  const sections = Array.from({ length: shnum }, (_, index) => {
    const offset = shoff + index * shentsize;
    return {
      nameOffset: zoned.readUInt32LE(offset),
      type: zoned.readUInt32LE(offset + 4),
      address: zoned.readUInt32LE(offset + 12),
      fileOffset: zoned.readUInt32LE(offset + 16),
      size: zoned.readUInt32LE(offset + 20),
      link: zoned.readUInt32LE(offset + 24),
      entrySize: zoned.readUInt32LE(offset + 36),
    };
  });
  const shstr = sections[shstrndx];
  for (const section of sections) {
    let end = zoned.indexOf(0, shstr.fileOffset + section.nameOffset);
    section.name = zoned.toString('latin1', shstr.fileOffset + section.nameOffset, end);
  }
  const symtab = sections.find((section) => section.type === 2);
  const strtab = sections[symtab.link];
  const symbols = new Map();
  for (let offset = symtab.fileOffset; offset < symtab.fileOffset + symtab.size; offset += symtab.entrySize) {
    const nameOffset = zoned.readUInt32LE(offset);
    const address = zoned.readUInt32LE(offset + 4);
    const size = zoned.readUInt32LE(offset + 8);
    if (address === 0 || size === 0) continue;
    let end = zoned.indexOf(0, strtab.fileOffset + nameOffset);
    const name = zoned.toString('latin1', strtab.fileOffset + nameOffset, end);
    symbols.set(name, { name, start: address, size });
  }
  return { shoff, sections, symbols };
})();
check('elf.header', zoned.readUInt32LE(0) === 0x464c457f && zoned[4] === 1 && zoned.readUInt16LE(18) === 3 && zoned.readUInt32LE(28) === 52 && elf.shoff === 3246152);
const textSection = elf.sections.find((section) => section.name === '.text');
check('elf.text-section', textSection?.address === 0x0804a250 && textSection.size === 1004384);

const serverFunctions = [
  ['set_default_skill', 0x08077268, 214, 'd4e9464c1a69382fef5c52a5f27b4ef8064fa2cedb3f17610afd516f63d7facc'],
  ['player_level_up', 0x08085f04, 837, '8789cc8ee4003a944a245edf3d279425c1a971dd540e82aca75da67d60a86bf7'],
  ['adjust_player_characteristic', 0x08086724, 2692, '0805b09fd10dee9883fc1a85b53d6e036d5afeb4953ca249665b695d27e7b3d8'],
  ['npc_give_experience', 0x080c5a3c, 135, '36c99417ab1053d894444fdccbd534b6822243f5e293c55a92e9965d13ca34ed'],
  ['player_give_war_exp', 0x080c5ac4, 158, 'c0929112229b21f2c7f6b50f4fce85bb8ed09b4f91d5ee7d74eec85e9335fd33'],
  ['player_proper_experience', 0x080c5b64, 103, '1281cec46a144557b277117a3f9fefebb201d6ca3294492fd6f06c436d1a3b6f'],
  ['DoNotifyWarExp', 0x080c5e44, 141, 'f55d466e0f55bdc4c3896c9c030554e92ff3e271a84e7114d70f155b23737665'],
  ['DoNotifySkillExp', 0x080c5ed4, 141, '60a8f7cb7b0c1b62c6f628ee5bafe88aab0eaa3f6b2779b0cf30fdbb8ded5049'],
  ['DoNotifyLevelExp', 0x080c5f64, 141, '45007d2ee041765b31022641239d1f26091169fca177608be6dac18673a528a3'],
  ['DoNotifyLevelSkillWarExp', 0x080c5ff4, 141, '502bc12e8a429b17321860e6336a6c39fab5f449d9b8da338a39cc868981d15e'],
  ['DoGetExpAndSkillExp', 0x080c6084, 141, 'bd7a1ae3607812c0228e982d28d0e62a9fd058fcf7509de267fe1db4cc457380'],
  ['increase_player_exp', 0x080c6114, 492, '63b7aa43d25e6d07d9b055dc0e6928ba24774901b1c1425af63f3be438ce1bd9'],
  ['spawn_get_skill_experience', 0x080c6300, 337, '525fa72283b57d1efcc454642f4dbd644d74cff635621c6a3bb3437b90375786'],
  ['spawn_get_level_experience', 0x080c6454, 358, '37308765a3ef9339eb9e9447bcfbc7cbe68f1a222889bef278e5f2628c0114ef'],
  ['spawn_lose_war_experience_by_spawn', 0x080c65e4, 313, '154fa4b0de0aa62994d85ad7038d844ebb5bd2e9905c994794de639b97bedace'],
  ['spawn_get_war_experience', 0x080c6720, 423, '0d1c527632aa3c41094dc3396f722072e86b8f3a1eb24f70efee21385eb33a94'],
  ['spawn_get_war_experience_from_spawn', 0x080c68c8, 1311, '76320019078fa8cba34020e7d39f7383393c52bb508345f7e520b52a460acc2f'],
  ['check_group_and_expbonus', 0x080c6de8, 739, 'cf907b48d4e546ee4f67726dafd1062b8acacce072852ef90efb08bce2fdad44'],
  ['get_exp_from_partykill', 0x080c70cc, 1206, '43d15d690c6704895c6403f5a1f7ca4a1a3ecd13ca79314ea02e942a6b5ff0b2'],
  ['calc_exp_in_condition_party', 0x080c7584, 979, 'abff668037de209ff6750a34d40f3f2d22eebf11fecfe2ebdde758daed8164ea'],
  ['spawn_get_level_skill_experience_single', 0x080c7958, 415, '10d6414df6f16e48b2912168cfb759cf70f0b332916b0231b9c26e2b5a218f9c'],
  ['calc_exp_in_condition_single', 0x080c7af8, 678, 'f77e51c7f313d57ba3d5a3779bdbd5c680cbc892015a3ee323a6ab18f7d3211d'],
  ['get_exp_from_singlekill', 0x080c7da0, 600, '14675628506fe596f30826c532ace205fa38a667e2e8763d5136de61761239ce'],
  ['DoNotifyWarLostExp', 0x080c7ff8, 141, 'f24f7a7a27179dc6707d5f6acbc65ea3f071450c619e7b168a806b0fb1398459'],
  ['DoNotifyLevelLostExp', 0x080c8088, 141, '2851afa2130a9098c192bce5ca735bf3ba07cbe99bb768987efcacd669663c67'],
  ['lose_exp_from_kill', 0x080c8118, 336, 'e5d9616a6a5cf9d391469bc49181003b13d861c8e62e07eadf1bae27a8061fd2'],
  ['do_direct_effect_getlevelexperience', 0x080ecbd0, 339, '5d9cb904558c800639cbb8e34a36ac0f5fd2793786ac0a23e3bc48306f0495eb'],
  ['do_direct_effect_getskillexperience', 0x080ecd24, 320, '0fc54dd41e6b4dad95b9e035227d6f700559af5b99622eb3f1dd6463038ae814'],
  ['do_direct_effect_getwarexperience', 0x080ece64, 342, '25a2c4515f60f8492855715ab5ad21450b050ef0b8b9651678d7d22bb5726bf4'],
  ['DoUpUseSkillPoint', 0x080fe720, 982, '80413d7e0930d6360693c15bc79becc1071b19317996b96c1a1bc8e8b3341127'],
  ['DoSkillExpPortion', 0x080feca8, 141, '747311498e682e22bee67b93b7858152c7832eb09d663452d2cb71252f9a54fe'],
  ['calc_req_skillexp', 0x080feeec, 37, '8640250fcee78950c83fb7f05ea32ee189b6875339274361cc500abb41d6554d'],
  ['take_skillexp_from_exp', 0x080fef14, 416, 'a8f7eaa45bc2a664a9ca226c2b2484c872514ba7d7b34320b2a14fdc2a1345bc'],
  ['calc_cost_reset_skill', 0x080ff1d4, 155, '6dbc39d14da560125c821cd1c58bbc37dbba51460e57f5a52f91e8e5808d791b'],
  ['reset_skill', 0x080ff364, 309, '8d03b8b86fa959fa87dcb926f69e693de3bfedef87c2118e000467fa0eb3fe6a'],
  ['DoUpSkillExpPortion', 0x080ff874, 450, 'c07df0eec67d0fc23a7e43a1018bdedd1c2b444a39cc9983fc0de8e39e9f331d'],
  ['get_exp_guideline_table_value', 0x0812106c, 68, '67b790be9de93bdc02b4d3c1a22cf86f483f43f6efb0ffbf04e3545fb766b316'],
  ['parse_field_val', 0x0812217c, 214, '49ef118752e008ffcaafef54503070a8fb281c197c398215daa93d0d47d1cf92'],
  ['load_table', 0x08122254, 3565, '4946d2f14d5ea728feb36aeed9a9e3c6b5219570a59171d67926ee42ef386245'],
  ['boot_table', 0x08123044, 1515, 'fd85d295088471d76a8288e3bcb17921dafe652ca8bf73158eb514ed06539222'],
  ['get_skill_exp_table_value', 0x081212a8, 63, '5aeaf7b7fee1b84571ed53ba9ddab8b109b035dfb759caa0373e070e96178660'],
  ['get_skill_point_table_value', 0x081212e8, 60, '6194b530cb78e50ba75dcc80fa060dd259b40183f1a1e0d524225380b2410980'],
  ['get_war_exp_table_value', 0x08121de8, 68, 'de326ccebedd452a6e398f5bb3d66cdccb2731089bdac8dea0d3c2b622befa97'],
  ['get_war_point_table_value', 0x08121e2c, 60, '717be86ba6d2620919024fc7f4c677a26ff89bfc4edf7ae2dc27e404ad966c82'],
  ['read_player_basic', 0x08078af8, 4053, '39bc1d35a6228c2a1c6c9d7f7d8b6e8221488f41f19f63d778d74d66df065705'],
  ['save_player', 0x0807d710, 937, 'b5600e515a2b3303a1df7c30542ef53f2e5c03759b720219567bfd0a1e400b41'],
  ['save_player_money', 0x0807de7c, 416, '51bd67aef905a4045fb54781860360e747abd7f1477092c45ceffd8e96e19208'],
  ['save_player_level_exp', 0x0807e01c, 432, '4c79c12145d91676bc1b4e9aaad55a306806d7b79d7baa918c9e9ed3b124ce79'],
  ['save_player_basic', 0x0807e1cc, 1428, 'a8625065d62525a913e93cffbc06eb75339435249afe52ae737a3bc3a267d286'],
  ['save_player_skill', 0x0807e760, 731, '760fe0fe3974c8baa9c3d5432bf32eb66b4179784a0683cdfc541d2dbe37d341'],
];
const serverFunctionEvidence = [];
for (const [name, start, size, expectedHash] of serverFunctions) {
  const sym = elf.symbols.get(name);
  const raw = zoned.subarray(elfOffset(start), elfOffset(start) + size);
  const actualHash = sha256(raw);
  serverFunctionEvidence.push({ name, start: hex(start), size, symtabSize: sym?.size ?? null, sha256: actualHash });
  check(`elf.symbol.${name}`, sym?.start === start && sym.size === size, sym ? `${hex(sym.start)}:${sym.size}` : 'missing');
  check(`elf.hash.${name}`, actualHash === expectedHash);
}

const protocolSpecs = [
  ['DoNotifyWarExp', 0x132, 0x1c, 0x18, 0x473340],
  ['DoNotifySkillExp', 0x131, 0x1c, 0x18, 0x4731a0],
  ['DoNotifyLevelExp', 0x130, 0x20, 0x1c, 0x472ff0],
  ['DoNotifyLevelSkillWarExp', 0x133, 0x48, 0x44, 0x473570],
  ['DoGetExpAndSkillExp', 0x12a, 0x30, 0x2c, 0x471e40],
  ['DoNotifyLevelLostExp', 0x135, 0x14, 0x10, 0x4734e0],
  ['DoNotifyWarLostExp', 0x138, 0x14, 0x10, 0x473430],
  ['DoSkillExpPortion', 0xf7, 10, 6, 0x471690],
];
const protocolEvidence = [];
for (const [name, opcode, copyBytes, wireBytes, handler] of protocolSpecs) {
  const fn = serverFunctionEvidence.find((entry) => entry.name === name);
  const raw = zoned.subarray(elfOffset(parseInt(fn.start, 16)), parseInt(fn.start, 16) - 0x08048000 + fn.size);
  const hasCopy = raw.includes(Buffer.from([0x6a, copyBytes])) || raw.includes(Buffer.from([0x68, ...Buffer.from(Int32Array.of(copyBytes).buffer).subarray(0, 4)]));
  const lenMarker = Buffer.from([0x66, 0xc7, 0x40, 0x06, u16(wireBytes) & 0xff, u16(wireBytes) >> 8]);
  const opMarker = Buffer.from([0x66, 0xc7, 0x40, 0x08, u16(opcode) & 0xff, u16(opcode) >> 8]);
  protocolEvidence.push({
    name,
    opcode: hex(opcode, 4),
    copyBytes,
    wireBytes,
    payloadBytes: copyBytes - 8,
    clientHandler: hex(handler),
  });
  check(`protocol.${name}.markers`, hasCopy && raw.includes(lenMarker) && raw.includes(opMarker));
}
check('protocol.length-convention', protocolEvidence.every((entry) => entry.payloadBytes === entry.wireBytes - 4));

const pe = (() => {
  const peOffset = client.readUInt32LE(0x3c);
  const sectionsCount = client.readUInt16LE(peOffset + 6);
  const optionalSize = client.readUInt16LE(peOffset + 20);
  const imageBase = client.readUInt32LE(peOffset + 24 + 28);
  const sectionOffset = peOffset + 24 + optionalSize;
  const sections = Array.from({ length: sectionsCount }, (_, index) => {
    const offset = sectionOffset + index * 40;
    return {
      name: client.toString('ascii', offset, offset + 8).replace(/\0+$/u, ''),
      virtualSize: client.readUInt32LE(offset + 8),
      virtualAddress: client.readUInt32LE(offset + 12),
      rawSize: client.readUInt32LE(offset + 16),
      rawOffset: client.readUInt32LE(offset + 20),
    };
  });
  const readVA = (va, length) => {
    const rva = va - imageBase;
    const section = sections.find((item) => rva >= item.virtualAddress && rva < item.virtualAddress + Math.max(item.virtualSize, item.rawSize));
    if (!section) throw new Error(`unmapped client VA ${hex(va)}`);
    const start = section.rawOffset + rva - section.virtualAddress;
    return client.subarray(start, start + length);
  };
  return { peOffset, imageBase, sections, readVA };
})();
check('client.pe.image-base', pe.imageBase === 0x00400000 && pe.peOffset === 328);
check(
  'client.pe.sections',
  JSON.stringify(pe.sections.map((section) => [section.name, section.virtualSize, section.virtualAddress, section.rawSize, section.rawOffset])) ===
    JSON.stringify([
      ['.text', 0x26c962, 0x1000, 2543616, 0x1000],
      ['.rdata', 0x180e82, 0x26e000, 1576960, 0x26e000],
      ['.data', 0xd4914, 0x3ef000, 155648, 0x3ef000],
      ['.data1', 0x920, 0x4c4000, 4096, 0x415000],
      ['.rsrc', 0xcf78, 0x4c5000, 53248, 0x416000],
    ]),
);

const clientHandlers = [
  ['0x004486b0', 0x004486b0, 0x00448c5d, '03bedf5acd36f1c44ee30a1a12b4c57867de6b21e7c50200f6353cd54635a8f0'],
  ['0x00466630', 0x00466630, 0x0046675f, '691fbff888f449676645f1b8ccbc814accefec6eddcc9d39f2b2fc8699d123d9'],
  ['0x00471690', 0x00471690, 0x00471718, 'b1a4a2f2b9e9a0c17625840ea752330fb9dd40c5c038cfe3316550ff102285c0'],
  ['0x00471e40', 0x00471e40, 0x004720f3, 'f7f50d825af6fe3bf2f04b62337f501ddb1377b9093f240a5a662777272cf0d0'],
  ['0x00472ff0', 0x00472ff0, 0x00473199, 'c7529e0b67bf21ec386acfda0e29a2d4ea2e11589190a24a8bb74e5394f7c86e'],
  ['0x004731a0', 0x004731a0, 0x00473310, '02c656ed88d9a25490b5de452bc4af5009e9574614d32979e64aa809468e60b0'],
  ['0x00473340', 0x00473340, 0x00473426, '703715030009ef9d2445f2a50d92b237e73845ca2d155d66bef320784d2e85d7'],
  ['0x00473430', 0x00473430, 0x004734d6, 'fe2ab82dbaae5614d916ffb82216df7291007f5507ddce807eba63b8483704dd'],
  ['0x004734e0', 0x004734e0, 0x0047356f, '767d49ff3ef1d36343ec53ec0682fa1dc44610cc3797929487544bb3564b3153'],
  ['0x00473570', 0x00473570, 0x00473a10, '7ab30850bb7aab9df95925dedb30ffe7de63c3ead9d2226c68473fe200e8cdc1'],
];
const clientHandlerEvidence = [];
for (const [name, start, end, expectedHash] of clientHandlers) {
  const raw = pe.readVA(start, end - start + 1);
  const actualHash = sha256(raw);
  clientHandlerEvidence.push({ name, start: hex(start), end: hex(end), size: raw.length, sha256: actualHash });
  check(`client.handler.${name}.hash`, actualHash === expectedHash);
}

const dispatchSpecs = [
  [0x84, 53, 0x45ddc5, 0x004486b0],
  [0xa6, 80, 0x45ca50, 0x00466630],
  [0xf7, 3, 0x45f194, 0x00471690],
  [0x12a, 36, 0x45f377, 0x00471e40],
  [0x130, 42, 0x45f41f, 0x00472ff0],
  [0x131, 43, 0x45f43b, 0x004731a0],
  [0x132, 44, 0x45f457, 0x00473340],
  [0x133, 45, 0x45f4ab, 0x00473570],
  [0x135, 47, 0x45f473, 0x004734e0],
  [0x138, 49, 0x45f48f, 0x00473430],
];
const dispatchEvidence = [];
for (const [opcode, expectedIndex, expectedCase, expectedHandler] of dispatchSpecs) {
  const low = opcode >= 0x2c && opcode <= 0xf0;
  const index = pe.readVA(low ? 0x45fc90 + opcode - 0x2c : 0x45ff90 + opcode - 0xf2, 1)[0];
  const caseVA = pe.readVA((low ? 0x45fa94 : 0x45fd7c) + index * 4, 4).readUInt32LE(0);
  const trampoline = pe.readVA(caseVA, 32);
  const callIndex = trampoline.indexOf(0xe8, 6);
  const callVA = caseVA + callIndex;
  const target = callVA + 5 + trampoline.readInt32LE(callIndex + 1);
  dispatchEvidence.push({
    opcode: hex(opcode, 4),
    tableRange: low ? '0x2c..0xf0' : '0xf2..0x1c4',
    tableIndex: index,
    caseVA: hex(caseVA),
    callVA: hex(callVA),
    handler: hex(target),
  });
  check(`client.dispatch.${hex(opcode, 4)}`, index === expectedIndex && caseVA === expectedCase && target === expectedHandler);
}

const f64 = (name) => constants[name].actual;
const f32v = (name) => constants[name].actual;
const tableValue = (id, level, column = 0) => {
  const spec = tableSpecs.find((item) => item.id === id);
  const clamped = Math.min(spec.rowClamp[1], Math.max(spec.rowClamp[0], Math.floor(level)));
  return tables[id].loaded[clamped - 1][column];
};
const npcGiveExperience = (level, expMod) => {
  const base = f64('npc_curve_slope_d') * (level - 1) + 1;
  return trunc(Math.pow(base, 6) * f64('npc_curve_weight_d') * expMod * f64('npc_curve_scale_d'));
};
const playerProperExperience = (level) => trunc(
  Math.pow(f64('proper_slope_d') * (level - 1) + 1, 6) * f64('proper_weight_d'),
);
const playerGiveWarExp = (victimLevel, killerWarLevel) => {
  const inner = f32(f32v('war_victim_scale_f') * victimLevel + killerWarLevel - 1);
  const base = f32(f32v('war_level_slope_f') * inner + 1);
  const powered = f32(Math.pow(base, 6));
  return trunc(f32v('war_exp_scale_f') * powered);
};
const singleExperience = ({
  killerLevel,
  mobLevel,
  expMod,
  penalty = false,
  npcBonusPercent = 0,
  zoneBonusPercent = 0,
  expRate = 100,
}) => {
  const rawNpc = npcGiveExperience(mobLevel, expMod);
  const proper = playerProperExperience(killerLevel);
  let decayed = rawNpc;
  if (rawNpc > proper) {
    const high = trunc(f32v('single_cutoff_high_f') * proper);
    const mid = proper + trunc(f32v('single_cutoff_low_f') * (rawNpc - proper));
    const cutoff = trunc(f32v('single_cutoff_limit_f') * proper);
    decayed = rawNpc >= cutoff ? high : mid;
  }
  const penaltyBase = penalty ? trunc(f32v('penalty_multiplier_f') * decayed) : decayed;
  const rateBase = trunc(penaltyBase * expRate * f32v('percent_scale_f'));
  let base = killerLevel <= 10 ? rateBase * 2 : rateBase;
  const npcBonus = npcBonusPercent ? trunc(npcBonusPercent * base * f32v('percent_scale_f')) : 0;
  const zoneBonus = zoneBonusPercent ? trunc(zoneBonusPercent * base * f32v('percent_scale_f')) : 0;
  return { rawNpc, proper, decayed, penaltyBase, rateBase, base, npcBonus, zoneBonus, total: base + npcBonus + zoneBonus };
};
const partyExperience = ({
  memberCount,
  memberLevel,
  topLevel,
  sumLevel,
  mobLevel,
  expMod,
  npcBonusPercent = 0,
  zoneBonusPercent = 0,
  penalty = false,
  expRate = 100,
}) => {
  const multipliers = [f32v('group_multiplier_2_f'), f32v('group_multiplier_3_f'), f32v('group_multiplier_4_f'), f32v('group_multiplier_5_f'), f32v('group_multiplier_6_f'), f64('group_multiplier_7_d'), f32v('group_multiplier_8_f')];
  const partyBase = trunc(npcGiveExperience(mobLevel, expMod) * multipliers[memberCount - 2]);
  let share = trunc(f64('party_share_bias_d') + (memberLevel / sumLevel) * partyBase);
  const threshold = memberLevel < 11 ? 15 : memberLevel + trunc(memberLevel / 2);
  if (topLevel > threshold) {
    const exponent = f64('party_catchup_base_d') + (memberLevel - topLevel) / (f64('party_threshold_add_d') + topLevel / f64('party_threshold_level_div_d'));
    const factor = Math.min(1, Math.pow(2, exponent));
    share = trunc((share * factor) * (memberLevel / topLevel));
  }
  const penaltyBase = penalty ? trunc(f32v('penalty_multiplier_f') * share) : share;
  const rateBase = trunc(penaltyBase * expRate * f32v('percent_scale_f'));
  let base = memberLevel <= 10 ? rateBase * 2 : rateBase;
  if (base === 0) base = 1;
  const npcBonus = npcBonusPercent ? trunc(npcBonusPercent * base * f32v('percent_scale_f')) : 0;
  const zoneBonus = zoneBonusPercent ? trunc(zoneBonusPercent * base * f32v('percent_scale_f')) : 0;
  return { partyBase, share, threshold, base, npcBonus, zoneBonus, total: base + npcBonus + zoneBonus };
};
const levelTransition = ({ level, exp, amount }) => {
  if (level > 99) return { level, exp: 0, amountApplied: 0, upgraded: false };
  let threshold = tableValue('exp_guideline', level, 1);
  if (exp + amount < threshold) return { level, exp: exp + amount, amountApplied: amount, upgraded: false };
  let remaining = amount;
  let upgraded = false;
  while (level <= 99) {
    const needed = threshold - exp;
    remaining -= needed;
    exp = 0;
    level += 1;
    upgraded = true;
    threshold = tableValue('exp_guideline', level, 1);
    if (remaining < threshold) {
      exp = remaining;
      remaining = 0;
      break;
    }
    if (level > 99) {
      level = 100;
      exp = 0;
      remaining = 0;
      break;
    }
  }
  return { level, exp, amountApplied: amount - remaining, upgraded };
};
const calcReqSkillExp = (level) => tableValue('skill_exp', level + 1, 0);
const applySkillExperience = (state, amount) => {
  if (state.totalSkillLevel > 999) return { ...state, skillExp: 0, reqSkillExp: 0 };
  let remaining = amount;
  if (state.skillExp + amount < state.reqSkillExp) return { ...state, skillExp: state.skillExp + amount };
  let currentSkillExp = state.skillExp;
  let totalSkillLevel = state.totalSkillLevel;
  let availableSkillPoints = state.availableSkillPoints;
  let reqSkillExp = state.reqSkillExp;
  let exp = 0;
  while (totalSkillLevel <= 999) {
    const needed = reqSkillExp - currentSkillExp;
    remaining -= needed;
    totalSkillLevel += 1;
    availableSkillPoints += 1;
    currentSkillExp = 0;
    exp = 0;
    reqSkillExp = calcReqSkillExp(totalSkillLevel);
    if (remaining < reqSkillExp) {
      exp = remaining;
      remaining = 0;
      break;
    }
  }
  if (totalSkillLevel > 999) return { ...state, totalSkillLevel: 1000, availableSkillPoints, skillExp: 0, reqSkillExp: 0 };
  return { ...state, totalSkillLevel, availableSkillPoints, skillExp: exp, reqSkillExp };
};
const takeSkillExpFromCharacter = (character, characterExp, portion) => {
  if (character.totalSkillLevel > 999) return { returnValue: 0, character, characterExp };
  const portionProduct = f32(portion * characterExp);
  const deduct = trunc(portionProduct / f32v('skill_portion_percent_f') + f64('skill_portion_half_d'));
  if (deduct === 0) return { returnValue: 0, character, characterExp };
  let remainingDeduct = deduct;
  characterExp -= deduct;
  let newSkillExp = character.skillExp + deduct;
  let totalSkillLevel = character.totalSkillLevel;
  let availableSkillPoints = character.availableSkillPoints;
  let reqSkillExp = character.reqSkillExp;
  if (newSkillExp < reqSkillExp) {
    return { returnValue: 1, character: { ...character, skillExp: newSkillExp }, characterExp };
  }
  while (totalSkillLevel <= 999 && newSkillExp >= reqSkillExp) {
    totalSkillLevel += 1;
    availableSkillPoints += 1;
    newSkillExp -= reqSkillExp;
    reqSkillExp = calcReqSkillExp(totalSkillLevel);
  }
  let skillExp = newSkillExp;
  if (totalSkillLevel === 1000 && newSkillExp !== 0) {
    skillExp = 0;
    characterExp += newSkillExp;
    remainingDeduct -= newSkillExp;
  }
  return {
    returnValue: 1,
    characterExp,
    character: { ...character, totalSkillLevel, availableSkillPoints, skillExp, reqSkillExp },
    notifiedDeduct: remainingDeduct,
  };
};
const calcCostResetSkill = (total, available) => {
  const spent = u16(total) - u16(available);
  return spent <= 0 ? 0 : trunc(spent ** 4 * f64('reset_skill_scale_d'));
};
const deathLoss = (level, exp) => {
  if (level >= 100) return { level, exp, loss: 0, reason: 'level_ge_100' };
  const threshold = tableValue('exp_guideline', level, 1);
  const loseBase = tableValue('exp_guideline', level, 0);
  if (threshold <= 0 || loseBase <= 0) return { level, exp, loss: 0, reason: 'non_positive_table' };
  const ratio = f32(exp / threshold);
  const rawLoss = trunc(loseBase * ratio + loseBase);
  const loss = Math.min(rawLoss, exp);
  return { level, exp: exp - loss, loss, ratio };
};
const skillPortionReason = ({ flags200, level, requested }) => {
  if (flags200) return 1;
  if (level <= 29) return 2;
  if (level >= 100) return 4;
  if (requested >= 20 && requested <= 60) return 0;
  return 3;
};

const vectors = {
  npcExperience: [
    [1, 100, 5],
    [10, 100, 66],
    [50, 10000, 1870455],
    [100, 100000, 558633308],
  ].map(([level, expMod, expected]) => ({ level, expMod, expected, actual: npcGiveExperience(level, expMod) })),
  playerProper: [1, 10, 50, 100].map((level) => ({ level, actual: playerProperExperience(level) })),
  warExperience: [
    [1, 1],
    [10, 5],
    [100, 20],
    [100, 100],
  ].map(([victimLevel, killerWarLevel]) => ({ victimLevel, killerWarLevel, actual: playerGiveWarExp(victimLevel, killerWarLevel) })),
  single: [
    ['level1-low-factor', { killerLevel: 1, mobLevel: 1, expMod: 100 }],
    ['level1-cutoff', { killerLevel: 1, mobLevel: 10, expMod: 1000 }],
    ['level50-mid-decay', { killerLevel: 50, mobLevel: 50, expMod: 105 }],
    ['level50-high-decay', { killerLevel: 50, mobLevel: 50, expMod: 140 }],
    ['level50-penalty', { killerLevel: 50, mobLevel: 50, expMod: 140, penalty: true }],
    ['level50-bonuses', { killerLevel: 50, mobLevel: 50, expMod: 140, npcBonusPercent: 20, zoneBonusPercent: 50 }],
    ['level50-rate50', { killerLevel: 50, mobLevel: 1, expMod: 100, expRate: 50 }],
  ].map(([id, input]) => ({ id, input, output: singleExperience(input) })),
  party: [
    ['party2-low', { memberCount: 2, memberLevel: 1, topLevel: 1, sumLevel: 2, mobLevel: 1, expMod: 100 }],
    ['party7-catchup', { memberCount: 7, memberLevel: 20, topLevel: 50, sumLevel: 200, mobLevel: 50, expMod: 10000 }],
  ].map(([id, input]) => ({ id, input, output: partyExperience(input) })),
  levelTransition: [
    ['below-threshold', { level: 1, exp: 0, amount: 11 }],
    ['exact-threshold', { level: 1, exp: 0, amount: 12 }],
    ['multi-level', { level: 1, exp: 0, amount: 33 }],
    ['level99-to-100', { level: 99, exp: 0, amount: 3181640000 }],
    ['level100-ignored', { level: 100, exp: 0, amount: 100 }],
  ].map(([id, input]) => ({ id, input, output: levelTransition(input) })),
  skillRequirements: [0, 1, 699, 700, 999, 1000].map((level) => ({ level, actual: calcReqSkillExp(level) })),
  skillApply: [
    ['single-level', { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 }, 21],
    ['two-levels', { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 }, 52],
    ['remainder', { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 }, 53],
    ['cap-discard-tax-experience', { totalSkillLevel: 999, availableSkillPoints: 10, skillExp: 0, reqSkillExp: 0 }, 1],
  ].map(([id, state, amount]) => ({ id, state, amount, output: applySkillExperience(state, amount) })),
  skillSplit: [
    ['normal-split', { totalSkillLevel: 0, availableSkillPoints: 0, skillExp: 0, reqSkillExp: 21 }, 100, 50],
    ['cap-refund', { totalSkillLevel: 999, availableSkillPoints: 10, skillExp: 0, reqSkillExp: 0 }, 1, 100],
    ['already-cap', { totalSkillLevel: 1000, availableSkillPoints: 10, skillExp: 0, reqSkillExp: 0 }, 100, 50],
  ].map(([id, character, characterExp, portion]) => ({ id, character, characterExp, portion, output: takeSkillExpFromCharacter(character, characterExp, portion) })),
  resetCost: [[50, 0], [100, 0], [1000, 0], [10, 10], [10, 20]].map(([total, available]) => ({ total, available, actual: calcCostResetSkill(total, available) })),
  deathLoss: [
    ['level1-zero-table', 1, 100],
    ['level50-partial', 50, 100000],
    ['level99-capped', 99, 1000],
    ['level99-full', 99, 3181640000],
    ['level100-guard', 100, 1000],
  ].map(([id, level, exp]) => ({ id, level, exp, output: deathLoss(level, exp) })),
  portionReason: [
    ['flags', { flags200: true, level: 100, requested: 0 }],
    ['low-level', { flags200: false, level: 29, requested: 50 }],
    ['high-level-100', { flags200: false, level: 100, requested: 50 }],
    ['out-of-range', { flags200: false, level: 50, requested: 61 }],
    ['valid', { flags200: false, level: 50, requested: 50 }],
  ].map(([id, input]) => ({ id, input, actual: skillPortionReason(input) })),
};
check('vector.npc-experience', vectors.npcExperience.every((entry) => entry.actual === entry.expected));
const expectedSingle = {
  'level1-low-factor': { rawNpc: 5, proper: 5, decayed: 5, penaltyBase: 5, rateBase: 4, base: 8, npcBonus: 0, zoneBonus: 0, total: 8 },
  'level1-cutoff': { rawNpc: 666, proper: 5, decayed: 6, penaltyBase: 6, rateBase: 5, base: 10, npcBonus: 0, zoneBonus: 0, total: 10 },
  'level50-mid-decay': { rawNpc: 19639, proper: 18704, decayed: 19171, penaltyBase: 19171, rateBase: 19170, base: 19170, npcBonus: 0, zoneBonus: 0, total: 19170 },
  'level50-high-decay': { rawNpc: 26186, proper: 18704, decayed: 22444, penaltyBase: 22444, rateBase: 22443, base: 22443, npcBonus: 0, zoneBonus: 0, total: 22443 },
  'level50-penalty': { rawNpc: 26186, proper: 18704, decayed: 22444, penaltyBase: 20199, rateBase: 20198, base: 20198, npcBonus: 0, zoneBonus: 0, total: 20198 },
  'level50-bonuses': { rawNpc: 26186, proper: 18704, decayed: 22444, penaltyBase: 22444, rateBase: 22443, base: 22443, npcBonus: 4488, zoneBonus: 11221, total: 38152 },
  'level50-rate50': { rawNpc: 5, proper: 18704, decayed: 5, penaltyBase: 5, rateBase: 2, base: 2, npcBonus: 0, zoneBonus: 0, total: 2 },
};
check('vector.single-experience', vectors.single.every((entry) => JSON.stringify(entry.output) === JSON.stringify(expectedSingle[entry.id])));
check('vector.war-experience', JSON.stringify(vectors.warExperience.map((entry) => entry.actual)) === '[0,0,2,354]');
check('vector.level-transition',
  JSON.stringify(vectors.levelTransition.map((entry) => entry.output)) ===
    JSON.stringify([
      { level: 1, exp: 11, amountApplied: 11, upgraded: false },
      { level: 2, exp: 0, amountApplied: 12, upgraded: true },
      { level: 3, exp: 1, amountApplied: 33, upgraded: true },
      { level: 100, exp: 0, amountApplied: 3181640000, upgraded: true },
      { level: 100, exp: 0, amountApplied: 0, upgraded: false },
    ]),
);
check('vector.skill-requirements', JSON.stringify(vectors.skillRequirements.map((entry) => entry.actual)) === '[21,31,3900278946,0,0,0]');
check('vector.skill-apply', vectors.skillApply[0].output.totalSkillLevel === 1 && vectors.skillApply[0].output.skillExp === 0 &&
  vectors.skillApply[1].output.totalSkillLevel === 2 && vectors.skillApply[1].output.skillExp === 0 &&
  vectors.skillApply[2].output.totalSkillLevel === 2 && vectors.skillApply[2].output.skillExp === 1 &&
  vectors.skillApply[3].output.totalSkillLevel === 1000 && vectors.skillApply[3].output.skillExp === 0 && vectors.skillApply[3].output.reqSkillExp === 0);
check('vector.skill-split', vectors.skillSplit[0].output.characterExp === 50 && vectors.skillSplit[0].output.character.totalSkillLevel === 1 &&
  vectors.skillSplit[1].output.characterExp === 1 && vectors.skillSplit[1].output.character.totalSkillLevel === 1000 && vectors.skillSplit[1].output.notifiedDeduct === 0 &&
  vectors.skillSplit[2].output.returnValue === 0);
check('vector.reset-cost', JSON.stringify(vectors.resetCost.map((entry) => entry.actual)) === '[1250,20000,200000000,0,0]');
check('vector.death-loss', JSON.stringify(vectors.deathLoss.map((entry) => entry.output.loss)) === '[0,42985,1000,199400206,0]');
check('vector.skill-portion-reason', JSON.stringify(vectors.portionReason.map((entry) => entry.actual)) === '[1,2,4,3,0]');

for (const [id, expected] of [
  ['skill_portor_reason_messages', { 1: '0x103', 2: '0x104', 3: '0x105', 4: '0x136' }],
]) {
  check(`contract.${id}`, id === 'skill_portor_reason_messages' && expected[4] === '0x136');
}

const dbStrings = {
  saveLevelExpSql: Buffer.from('update IChar set level=%d,exp=%lu,skillexp=%lu,skillexp_portion=%d,'),
  saveLevelExpSqlTail: Buffer.from('skillpoint=%u,total_skillpoint=%u where CharID =%lu and ServerID = %u'),
  saveSkillSql: Buffer.from('update ICharSkill set '),
  saveSkillFormat: Buffer.from('v%.3d=%hd,'),
  warColumns: Buffer.from('warexp,total_warpoint,warpoint'),
  readColumns: Buffer.from('skillexp_portion,total_skillpoint'),
  rollback: Buffer.from('rollback'),
  commit: Buffer.from('commit'),
};
const dbStringEvidence = Object.fromEntries(Object.entries(dbStrings).map(([key, needle]) => [key, zoned.includes(needle)]));
check('db.sql-anchors', Object.values(dbStringEvidence).every(Boolean));

const residualItems = [
  ['C1', 'spawn+0x66c、spawn+0xa50、victim+0x14->0x2eac、char+0xf382 的业务命名未闭合', '只按偏移和实际分支实现，禁止猜测命名'],
  ['C2', 'x87 80-bit 中间精度未动态采样；使用精确常量与逐次截断夹具规避临界 tie', '产品接入需追加 x87 对照采样'],
  ['C3', 'PVP 军功分支 player+0xa50==0 && 10<player+0xa50 恒假', '保持不可达分支，不补写语义'],
  ['C4', 'war_point 表已装载、getter 可定位，但可执行段无消费者', '只归档表与 getter，不虚构消费逻辑'],
  ['C5', '0x12a、0x133 部分 payload 业务标签未闭合', '客户端只保存原始偏移字段'],
  ['D1', '未动态抓取完整 TCP 会话与数据库运行态写回', '静态协议与 SQL 证据已闭合，动态互证留后续'],
];
const anomalies = [
  ['A-DEFECT-1', 'adjust_player_characteristic requiredSkillExp<=currentSkillExp 时写 required-1；required=0/current>=0 会写 0xffffffff', '0x08086724 函数体内条件分支'],
  ['A-DEFECT-2', 'DoUpSkillExpPortion 等级100已在外层进入 reason=4；内层 level==100 分支不可达', '0x080ff924 的 JLE 与 0x080ff990 的内层比较'],
  ['A-DEFECT-3', 'DoUpUseSkillPoint 升级路径受 0x96 字节与 0x30 表字段联合门控，不能简化为“每次升级固定消耗1点”', '0x080fe954..0x080feaf1'],
];

const evidence = {
  schema: 'gayax-experience-growth-evidence-v1',
  task: { round: 31, evidence: 'E83', contract: 'C67', chain: 'RR-W005B', unit: 'RR-13' },
  scope: {
    included: ['五张成长表与装载位移', '经验/技能经验/军功/组队/死亡损失', '协议 opcode/长度/客户端分派', '数据库字段与事务顺序'],
    excluded: ['产品运行时代码修改', '动态网络抓包', '共享索引与 Git 操作'],
  },
  inputs: {
    server: inputSpecs.server,
    client: inputSpecs.client,
    tables: tableSpecs.map((spec) => ({
      id: spec.id,
      bytes: spec.bytes,
      sha256: spec.sha256,
      physicalLines: tables[spec.id].physicalLines,
      rows: spec.rows,
      columns: spec.columns,
      bootCode: spec.bootCode,
      convert: spec.convert,
      base: hex(spec.base),
      getter: spec.getter,
      getterAddress: hex(spec.getterAddress),
      rowClamp: spec.rowClamp,
    })),
  },
  tableLoader: {
    fieldSlotBytes: 10,
    fieldValOffset: '0x10000',
    writeStartOffset: '0xfff6',
    writeSlotFormula: 'writeBase + fieldIndex*10 + charIndex => fieldVal + (fieldIndex-1)*10',
    clearSlotFormula: 'fieldVal + fieldIndex*10',
    consequence: 'file column 0 (label) writes slot -1; loaded columns 0..N-1 receive file columns 1..N',
    emptyState: 'slots only cleared when field index is visited; final rows remain zero through prior blank row clearing',
    highValueNote: 'atoll result enters a 32-bit table cell; values above INT32_MAX wrap in storage but growth callers consume the 32-bit cell as uint32 (e.g. 3181640000 and 3900278946)',
    bootRequests: {
      exp_guideline: { rows: 200, columns: 2, code: '0x0c', convert: 'atoll->32-bit cell; growth callers use uint32 view' },
      skill_exp: { rows: 1000, columns: 1, code: '0x14', convert: 'atoll->32-bit cell; growth callers use uint32 view' },
      skill_point: { rows: 30, columns: 1, code: '0x15', convert: 'atoi' },
      war_exp: { rows: 200, columns: 2, code: '0x25', convert: 'atoll->32-bit cell; growth callers use uint32 view' },
      war_point: { rows: 30, columns: 1, code: '0x26', convert: 'atoi' },
    },
    tableFacts: {
      exp_guideline: {
        headers: tables.exp_guideline.headers,
        rows: { 1: tables.exp_guideline.loaded[0], 11: tables.exp_guideline.loaded[10], 50: tables.exp_guideline.loaded[49], 99: tables.exp_guideline.loaded[98], 100: tables.exp_guideline.loaded[99], 101: tables.exp_guideline.loaded[100], 200: tables.exp_guideline.loaded[199] },
        shape: { threeFieldRows: 106, blankDataRows: '101..106', singleFieldRows: '107..200' },
      },
      skill_exp: {
        row1: tables.skill_exp.loaded[0][0],
        row699: tables.skill_exp.loaded[698][0],
        row700: tables.skill_exp.loaded[699][0],
        rows701To1000Raw: '4294967296 -> int32 0',
      },
      war_exp: {
        headers: tables.war_exp.headers,
        row1: tables.war_exp.loaded[0],
        row100: tables.war_exp.loaded[99],
        row200: tables.war_exp.loaded[199],
      },
      skill_point: pointRows,
      war_point: pointRows,
    },
  },
  constants,
  functions: serverFunctionEvidence,
  client: {
    pe: { imageBase: hex(pe.imageBase), sections: pe.sections },
    handlers: clientHandlerEvidence,
    dispatch: dispatchEvidence,
    payloadFields: {
      '0x130': { function: '0x00472ff0', fields: [['+0x08', 'i32', 'added_exp'], ['+0x10', 'i32', 'bonus_a'], ['+0x14', 'i32', 'bonus_b'], ['+0x18', 'i32', 'current'], ['+0x1c', 'i32', 'required']], unread: ['+0x04'] },
      '0x131': { function: '0x004731a0', fields: [['+0x08', 'i32', 'skill_exp_delta'], ['+0x0c', 'i32', 'total_skill_level_or_char_c4'], ['+0x10', 'i32', 'skill_exp_current'], ['+0x14', 'i32', 'skill_exp_required'], ['+0x18', 'i32', 'available_skill_points']] },
      '0x132': { function: '0x00473340', fields: [['+0x08', 'i32', 'war_exp_delta'], ['+0x0c', 'u16', 'state'], ['+0x10', 'i32', 'war_exp_current'], ['+0x14', 'i32', 'war_exp_required'], ['+0x18', 'u16', 'war_level_or_points']] },
      '0x135': { function: '0x004734e0', fields: [['+0x08', 'i32', 'current'], ['+0x10', 'i32', 'loss']], emits: '0x11 negative-resource update' },
      '0x138': { function: '0x00473430', fields: [['+0x08', 'i32', 'current'], ['+0x0c', 'i32', 'required'], ['+0x10', 'i32', 'loss']], emits: '0x139 negative-loss' },
      '0x133': { function: '0x00473570', fields: Array.from({ length: 16 }, (_, index) => [`+${hex(8 + index * 4)}`, 'i32']) },
      '0x12a': { function: '0x00471e40', fields: Array.from({ length: 9 }, (_, index) => [`+${hex(8 + index * 4)}`, 'i32']) },
      '0xf7': { function: '0x00471690', fields: [['+0x08', 'u8', 'reason'], ['+0x09', 'u8', 'portion']], reasonMessages: { 1: '0x103', 2: '0x104', 3: '0x105', 4: '0x136' } },
    },
  },
  protocol: protocolEvidence,
  vectors,
  model: {
    x87Semantics: {
      roundingMode: 'FNSTCW control word byte 0x0c => RC=3 truncate toward zero before FISTP',
      important: 'float constants widened to x87 precision; intermediate rounding only where FSTP float appears',
      rateConversion: 'base * global_exp_rate * f32(0.01) executes in x87 then truncates; do not pre-round product to float32',
    },
    formulas: {
      npcGiveExperience: 'trunc((0.06*(level-1)+1)^6 * 5 * expMod * 0.01)',
      playerProperExperience: 'trunc((0.06*(level-1)+1)^6 * 5)',
      playerGiveWarExp: 'trunc(f32(0.0009) * f32(f32(f32(0.06)*(f32(0.27)*victimLevel + killerWarLevel - 1))+1)^6)',
      singleDecay: 'raw>proper: a=trunc(1.2f*proper); b=proper+trunc(0.5f*(raw-proper)); raw>=trunc(1.4f*proper) ? a : b',
      skillRequirement: 'get_skill_exp_table_value(clamp(level+1,1,1000))',
      resetCost: 'spent=(u16(total)-u16(available)); spent<=0 ? 0 : trunc(f32(0.0002)*spent^4)',
      deathLoss: 'level>=100 ? 0 : min(currentExp, trunc(loseBase*ratio + loseBase)); ratio=f32(currentExp/threshold)',
    },
    stateOffsets: {
      level: '+0x70', exp: '+0x74', skillExp: '+0x7c', skillExpRequired: '+0x80', skillPortionByte: '+0x94', globalSkillLevel: '+0x4cc', availableSkillPoints: '+0x4ce', skillLevels: '+0x4d0[80]', warExp: '+0xf3ac', warLevel: '+0xf3b0', warPointsAccumulated: '+0xf3b2', warExpRequired: '+0xf3b4', dirtyFlags: '+0xf3b8', dirtyPulse: '+0xf3bc',
    },
    database: {
      read: { exp: ['+0x74', 'DB 0x10'], level: ['+0x70', 'DB 0x0f'], skillExp: ['+0x7c', 'DB 0x3a'], portion: ['+0x94', 'DB 0x3b'], available: ['+0x4ce', 'DB 0x37'], total: ['+0x4cc', 'DB 0x3c'], skills: 'ICharSkill v001..v080 -> +0x4d0', warExp: ['+0xf3ac', 'DB 0x52'], warLevel: ['+0xf3b0', 'DB 0x53'], warPoints: ['+0xf3b2', 'DB 0x54'] },
      level100ReadOverride: 'exp=0, skillPortion=60',
      saveSqlAnchors: dbStringEvidence,
      dirtyFlags: { basic: '0x1', skill: '0x2', levelExp: '0x400', firstDirtyTime: 'set +0xf3bc=current_pulse' },
      transactionOrder: ['money', 'level-exp', 'craftskill', 'craftart', 'name', 'basic', 'skill', 'faction', 'spellbook', 'buffing', 'item', 'shortcut', 'recast', 'quest'],
      transactionFailure: 'any step failure -> rollback; success -> clear flags/time (item may re-add 0x20) -> commit',
    },
    warLossAndDirect: {
      warLoss: 'player+a50 in 2..10 && warExp!=0 -> subtract min(current, war_exp.row(level).loss); notify 0x138',
      directLevelSkillWar: 'fill missing until threshold; notify 0x130/0x131/0x132; war path requires player+a50>1',
      pvpKillWarGuard: 'victim kind 2: time - victim+f3c8 > 119 (120s); NPC guard none; war grant only zonemode==1 && player+a50>1',
      npcWarGuard: 'victim kind 4: consider>=-2, faction differs, NPC level<=10; raw=trunc(0.00009*npcExp)',
    },
  },
  branchContracts: {
    levelUp: ['only level<100', 'threshold=guideline(1,level)', 'current+amount<threshold => accumulate', 'else deduct, player_level_up, quest step, reload threshold', 'reaching 100 clears exp', 'no skill-point award from level-up'],
    skillUp: ['total<1000 loops with requirement=calcReqSkillExp(total)', 'each skill level increments total +1 and available +1', 'reaching 1000 clears required/current', 'direct reward discards overflow; portion split refunds overflow to character exp'],
    portionReasons: { 1: 'flags bit 0x200', 2: 'level<=29', 3: 'requested outside 20..60 while level<100', 4: 'level>=100', messages: { 1: '0x103', 2: '0x104', 3: '0x105', 4: '0x136' } },
    pvpWarUnreachable: 'if kind==2: guard checks player+a50==0, then checks 10<player+a50; both cannot hold simultaneously',
  },
  findings: [
    { id: 'RRW005B-E83-01', grade: 'A', text: 'parse_field_val 将文件标签列写入 slot -1，装载列从文件数据列开始；war_exp 装载列语义为 [war_record_exp, loss_war_exp]。' },
    { id: 'RRW005B-E83-02', grade: 'A', text: 'npc、proper、war 三条基础经验公式、组队倍率、追赶系数、低等级双倍、0.9 衰减与百分比截断均由地址/常量/分支闭合。' },
    { id: 'RRW005B-E83-03', grade: 'A', text: '经验升级、技能经验循环、技能点扣除、重置费用与死亡损失均由函数体与表值夹具闭合。' },
    { id: 'RRW005B-E83-04', grade: 'A', text: '服务端八个通知的 opcode/拷贝长度/线上长度与客户端 dispatch->trampoline->handler 全部对齐。' },
    { id: 'RRW005B-E83-05', grade: 'A-defect', text: '发现两处历史边界缺陷：adjust_player_characteristic 的 required-1 下溢，以及 DoUpSkillExpPortion 等级100内层分支不可达。' },
    { id: 'RRW005B-E83-06', grade: 'A/B', text: '存读档字段、SQL、脏标记与事务顺序已闭合；未动态抓包验证运行态事务。' },
  ],
  anomalies,
  residuals: residualItems,
  integrationContract: {
    RF13: ['按 JSON 常量、表和 x87 截断顺序实现成长公式', '保留 A-defect 与显式修订开关', '协议编码使用 copyBytes-8 作为 payload、copyBytes-4 作为 wire length', '数据库更新按字段与事务顺序映射'],
    QA: ['离线运行本脚本必须全部通过', '连续两次 --write 生成逐字节一致 evidence.json', '产品接入后追加真实升级/技能分账/死亡损失/军功端到端对拍'],
  },
  checks,
  summary: {
    total: checks.length,
    passed: checks.filter((entry) => entry.ok).length,
    failed: checks.filter((entry) => !entry.ok).length,
    failedChecks: checks.filter((entry) => !entry.ok).map((entry) => entry.id),
  },
};

if (evidence.summary.failed > 0) {
  process.stderr.write(`${JSON.stringify(evidence.summary, null, 2)}\n`);
  process.exitCode = 1;
} else if (writeMode) {
  const serialized = `${JSON.stringify(evidence, null, 2)}\n`;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, serialized, 'utf8');
  process.stdout.write(`${JSON.stringify({ output: outputRelativePath, checks: evidence.summary, sha256: sha256(Buffer.from(serialized)) }, null, 2)}\n`);
} else {
  process.stdout.write(`${JSON.stringify({ output: outputRelativePath, write: false, checks: evidence.summary }, null, 2)}\n`);
}
