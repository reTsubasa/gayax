#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const SCHEMA_VERSION = 1;
const ROUND = Object.freeze({
  date: '2026-12-18',
  index: 79,
  evidenceId: 'E125',
  issue: 73,
  routeKey: 'R79E125',
  primaryRoutes: Object.freeze(['RR-11-U05', 'RR-11-U06']),
  relatedRoutes: Object.freeze(['RR-09-U04', 'RR-09-U06', 'RR-16-U06']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs';
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-79-RR-11-E125-spawn_battle_cast与BadCast清理静态闭环.md';
const outputDirectoryRelative = 'gayax-web/output/reverse-e125-spawn-battle-cast-static';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e125-spawn-battle-cast-static');
const writeMode = process.argv.includes('--write');
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const serverRoot = process.env.GAYAX_E125_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E125_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const tableDirectory = path.join(serverRoot, 'game', 'newworld', 'zoned');

const TABLE_SPECS = Object.freeze([
  {
    id: 'stat_bonus',
    file: 'stat_bonus.txt',
    bytes: 31_735,
    sha256: '3d00b8585e1957294c7e43aa823ee2eeb86bc3a78d6cb935cb9774aadb3aac5b',
    rows: 255,
    columns: 32,
    bootRows: 255,
    firstLabel: '1',
    lastLabel: '255',
    bootKind: 0x01,
    tableBase: 0x08374f80,
  },
  {
    id: 'strength',
    file: 'strength.txt',
    bytes: 2_799,
    sha256: 'f2cb79669c4492633270b4967075ba2da6124323de2b986b29096a4a5627c3e8',
    rows: 100,
    columns: 8,
    bootRows: 100,
    firstLabel: '1',
    lastLabel: '100',
    bootKind: 0x1b,
    tableBase: 0x083c0d20,
  },
  {
    id: 'strength_mod',
    file: 'strength_mod.txt',
    bytes: 227,
    sha256: 'd1422f89d98ab7ff4ab45746ec657186f16395fbd404f2e9d920cb08925b5292',
    rows: 4,
    columns: 6,
    bootRows: 4,
    firstLabel: 'none',
    lastLabel: 'hard',
    bootKind: 0x1c,
    tableBase: 0x083c19a0,
  },
  {
    id: 'random_1_100',
    file: 'random_1_100.txt',
    bytes: 6_824,
    sha256: 'b784e75e1286c60ed1059d64bc35166aff75a31e01fbb74a9b26b43dbbbd1ce6',
    rows: 1000,
    columns: 1,
    bootRows: 1000,
    firstLabel: '1',
    lastLabel: '1000',
    bootKind: 0x22,
    tableBase: 0x083cbc40,
  },
  {
    id: 'attack_vs_battle_cast',
    file: 'attack_vs_battle_cast.txt',
    bytes: 31_446,
    sha256: 'd2af04550f34ba50a2217bd0ef35c8ae289d70a16e7690a3eb890b5f330178bc',
    rows: 200,
    columns: 33,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
    bootKind: 0x23,
    tableBase: 0x083ccbe0,
  },
  {
    id: 'battle_cast_prob',
    file: 'battle_cast_prob.txt',
    bytes: 5_777,
    sha256: 'fa356f488dc177f5e0c05395176ddf4345e2290ddaee8b8a8877355af9bbee61',
    rows: 200,
    columns: 8,
    bootRows: 200,
    firstLabel: '1',
    lastLabel: '200',
    bootKind: 0x24,
    tableBase: 0x083d3300,
  },
  {
    id: 'war_balance_mod',
    file: 'war_balance_mod.txt',
    bytes: 218,
    sha256: 'feab7ca9800ff3b5b275ab94da053725c3c0e96f820dd53457675ab1f4a6e252',
    rows: 4,
    columns: 6,
    bootRows: 4,
    firstLabel: 'fac1',
    lastLabel: 'fac4',
    bootKind: 0x27,
    tableBase: 0x083d52c0,
  },
].map((entry) => Object.freeze({
  ...entry,
  logicalPath: `server/home/game/newworld/zoned/${entry.file}`,
  filePath: path.join(tableDirectory, entry.file),
})));

const DEPENDENCY_SPECS = Object.freeze([
  {
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    filePath: path.join(serverRoot, 'game', 'newworld', 'zoned', 'zoned'),
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  {
    id: 'e84_evidence',
    role: 'frozen-e84-combat-mob-contract',
    logicalPath: 'gayax-web/output/reverse-e84-combat-mob/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e84-combat-mob', 'evidence.json'),
    bytes: 93_432,
    sha256: '230bd27249db2e13f8f8618ab7e1c5b9e6540d84b5a340e7848d9bcf4d564901',
  },
  {
    id: 'e84_script',
    role: 'frozen-e84-verifier',
    logicalPath: 'gayax-web/scripts/verify-combat-mob-contract.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-combat-mob-contract.mjs'),
    bytes: 99_472,
    sha256: '743c65f229b523f15db6b6c333980819dfe7a6beaa3fb4294e51b38174847b0a',
  },
  {
    id: 'e117_evidence',
    role: 'frozen-e117-protocol-runtime-contract',
    logicalPath: 'gayax-web/output/reverse-e117-combat-protocol-runtime/evidence.json',
    filePath: path.join(projectRoot, 'output', 'reverse-e117-combat-protocol-runtime', 'evidence.json'),
    bytes: 132_472,
    sha256: '3a9e62a4920fbaa030fe79e2cb33b308508c90c05bec7b0ac74c6d51e7f9c7c0',
  },
  {
    id: 'e117_report',
    role: 'frozen-e117-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-65-RR-11-RR-16-E117-协议状态机战斗AI仇恨范围与掉落运行态.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-65-RR-11-RR-16-E117-协议状态机战斗AI仇恨范围与掉落运行态.md',
    ),
    bytes: 25_616,
    sha256: 'e345d7b7d6907e0c98d6c2b4b299a9cac45e3cae49d4652bcf49ea10191b0994',
  },
  {
    id: 'e117_script',
    role: 'frozen-e117-verifier',
    logicalPath: 'gayax-web/scripts/verify-e117-combat-protocol-runtime.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e117-combat-protocol-runtime.mjs'),
    bytes: 85_024,
    sha256: '2de4368eedf583eebc2e38e7724d6317f1689efb5c7c14e13a6458b2cd1771f1',
  },
  {
    id: 'e120_evidence',
    role: 'frozen-e120-static-contract',
    logicalPath: 'gayax-web/output/reverse-e120-weapon-skill-damage-static/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e120-weapon-skill-damage-static',
      'evidence.json',
    ),
    bytes: 275_887,
    sha256: 'c4fa5a56c0f663b31a59af6e2d73087b3966da4af814f63783881e2f8425f8bb',
  },
  {
    id: 'e120_script',
    role: 'frozen-e120-verifier',
    logicalPath: 'gayax-web/scripts/verify-e120-weapon-skill-damage-static.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e120-weapon-skill-damage-static.mjs'),
    bytes: 172_940,
    sha256: '56352b89c6a44eeca763d47d16610538bdf98a7e0474d0ce8b1379bcbdd83615',
  },
  {
    id: 'e120_report',
    role: 'frozen-e120-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-72-RR-09-RR-11-E120-武器伤害造数武器技能与非零craft双持编排静态闭环.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-72-RR-09-RR-11-E120-武器伤害造数武器技能与非零craft双持编排静态闭环.md',
    ),
    bytes: 18_202,
    sha256: '249b5096e335660b6ff8c86991a1a039c37f78aed15d5ea8a42ee36c8e2c6dde',
  },
]);

const SECTION_SPECS = Object.freeze([
  ['text', '.text', 1, 6, 0x0804a250, 0x002250, 1_004_384, '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f'],
  ['rodata', '.rodata', 1, 2, 0x0813f5e0, 0x0f75e0, 159_490, 'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7'],
  ['data', '.data', 1, 3, 0x08167000, 0x11f000, 77_472, '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd'],
  ['bss', '.bss', 8, 3, 0x0817a1c0, 0x1321c0, 398_805_760, null],
  ['stab', '.stab', 1, 0, 0, 0x1321c0, 1_134_036, 'c1cea722f73997031991c550c023a2d4d37e9d8bb8f5e781ae4bcd33a7110d39'],
  ['stabstr', '.stabstr', 3, 0, 0, 0x246f94, 849_598, '01ed33db1b79614200c46aa8a356bc38fc56a1491f59455ba9121e16b4b98c0e'],
  ['symtab', '.symtab', 2, 0, 0, 0x318cd0, 61_792, '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c'],
  ['strtab', '.strtab', 3, 0, 0, 0x327e30, 71_719, 'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891'],
].map(([id, name, type, flags, address, fileOffset, bytes, sha256]) => Object.freeze({
  id,
  name,
  type,
  flags,
  address,
  fileOffset,
  bytes,
  sha256,
})));

const FUNCTION_SPECS = Object.freeze([
  ['get_strength_table_value', 0x08121480, 66, '83b50db33ad5c767f7418ec67f9110e6c60fe65de3ce6105674f87fd10de4cb8'],
  ['get_strength_mod_table_value', 0x081214c4, 66, 'bb4d591dd2b1cff8776c4d64dc3e9b1651e9df7082dc907ce519bd914fe2c9d7'],
  ['get_strength_mod_table_row_index', 0x08121508, 351, '596fbaf4b4f18f07d4cd529003cb14c6ed0fa8ef3e109affb51de23ef6029f26'],
  ['get_war_balance_mod_table_value', 0x08121e68, 66, '8421fcd2c25bf7af7a8f22441b4477ce27cfa5654acdfc3526d45ef40472683e'],
  ['get_attack_vs_battle_cast_table_value', 0x08121d54, 74, '3170d65d77357139246fe200e1c22f792a9382f89cc2f611efb3f16a84ac8ad0'],
  ['get_battle_cast_prob_table_value', 0x08121da0, 69, 'ea3f7bc848108312d1a412bc0c44443cffef6b8a2bb7c62f5a5194321f4aa4ea'],
  ['get_stats_bonus_table_value', 0x08120d34, 69, 'ea8bf447ba7ff706533c91b92c89e419122b4dff42c221f1173b3a081b68c293'],
  ['get_rand_1_100_table_value', 0x08121d14, 64, '57dfc7927090eb00f32433d37f0fbe00d24e47bf7810af2574665fa7863cb679'],
  ['get_player_skill', 0x0808af14, 71, 'ad4b483389d39558bfd21c69509d902502ff8966925d833beb97bfef6dcf5063'],
  ['get_npc_skill', 0x0808af5c, 77, '81cccd80efa6d2344ffe38014a4bd9239219847c121232f9c504f76c6d6176d6'],
  ['get_spawn_skill', 0x0808afac, 239, '13806b556bd321f21006573bb6bee19da4b99cf52409cbf30341d9019f9e2d8d'],
  ['is_spawn_casting', 0x080a1088, 84, '991633db91e1af749cd32af41d0f643603a27a2d2c7c6aede91a3e2f87b8bfdd'],
  ['number1_100', 0x08123630, 73, '2dd793fd0d348ce8511176dfbaadd9558ab34f4b967d11801eaa30f8aa78a866'],
  ['spawn_battle_cast', 0x080c262c, 765, '35e9701135b45c7a46ef47066686fa3520d75dd63007401fc1228775fd672044'],
  ['adjust_pvx_balance', 0x080c1de0, 279, 'e9ec29584142ab5143fc9dd5b0a9d8a9ae54dacb4999896edc7e6c6e12c5fcdd'],
  ['spawn_badart_hit', 0x080a5628, 388, '80beb82ede233ca885cc123b7706be06cd55c2cb75c9020850e768f43ca8ffad'],
  ['spawn_full_resist', 0x080a57ac, 392, '925e0d10d41774f37e6436ad621b549417449343401184aa75f14f3b2f50f23a'],
  ['DoBadCast', 0x080a5c84, 141, 'a07ad34e7d47bff71420d9af2100d3e54be9fc936794ceda2aada3fa80cf0834'],
  ['get_neighbor_spawn', 0x080f8718, 393, '5e6f37a1f97af851e0c7e3dc032b600a043bf4711058ccc7678d076d096dd10e'],
  ['get_spawn_distance2', 0x080a6108, 86, 'bd6f0d49ba397be9b53fbb3a219240b669effdefaf404a0d23a60d43fa304b70'],
  ['get_spawn_distance2_duplicate', 0x080b8184, 98, 'e6e73871a77ca3a3b455ed52d9e380cb7eeb52b4a0b5ee0742d7a8485ae90996'],
  ['get_next_neighbor', 0x080f88a4, 481, 'ae89f76ac0a2d097af82593d26a3e1dba1a865f0296384f8c53a9fe02b343d83'],
  ['commit_addto_queue', 0x08067a68, 250, 'deb1fc0abfc7932de37a19a48156126a920db89d9eb8c9280b30873262957d49'],
  ['addto_queue', 0x08067b64, 234, '7ab0a142dc322de7ff20c94e8c0d2d890fa6023701832d8846fe8e64c4c306d9'],
  ['lmemcpy', 0x08065150, 135, '761275a9290df69c380e944de0defb5f5997a23409242939d0fb024b7218294e'],
].map(([name, address, bytes, sha256]) => Object.freeze({ name, address, bytes, sha256 })));

const FLOAT_CONSTANT_SPECS = Object.freeze([
  ['battle_cast_percent', 0x08151298, 0.009999999776482582, '0ad7233c'],
  ['percent_hundred', 0x0815129c, 100, '0000c842'],
  ['badart_distance_squared_limit', 0x0814ed84, 160000, '00401c48'],
  ['full_resist_distance_squared_limit', 0x0814ed88, 160000, '00401c48'],
]);

const BYTE_ANCHOR_SPECS = Object.freeze([
  ['is_casting_core', 0x080a1093, '8b450883b8600e0000007509', 'is_spawn_casting checks [spawn+0xe60] before returning zero'],
  ['battle_front_gates', 0x080c2637, '837d0c007507e9e502000089f68b45083b450c7508', 'spawn_battle_cast rejects null victim then attacker==victim'],
  ['battle_casting_gate', 0x080c2654, '83ec0cff750ce829eafdff83c41085c07506', 'spawn_battle_cast calls is_spawn_casting and returns on zero'],
  ['battle_skill_gate', 0x080c2695, '83ec086a21ff750ce80a89fcff83c4108945e8', 'spawn_battle_cast requests defender skill id 0x21 and stores signed result'],
  ['battle_attack_table', 0x080c26fa, '83ec088b4508ff703c8b45f083c00250e845f60500', 'attacker lookup uses attacker+0x3c level and skillValue+2 column'],
  ['battle_def_index', 0x080c2715, '8b550c8b45e8c1e00403423c8d500189d0c1f81fc1e81f8d0410d1f8', 'defender index trunc((skill*16 + level + 1)/2) toward zero'],
  ['battle_prob_stat', 0x080c2734, '83ec08ff75e48b450c8b40304850e859f60500', 'prob column is victim+0x30-1 and row is defender index'],
  ['battle_def_val', 0x080c2763, '8b45e00faf45dc50db042458d90598121508dec9d97dd4', 'defender value uses integer product times rodata 0.01 and truncation'],
  ['battle_pvx_branch1', 0x080c278d, '8b4508668b400425feff00006683f804752d', 'PVX branch tests attacker kind base 4 before victim kind base 2'],
  ['battle_pvx_branch2', 0x080c27cc, '8b4508668b400425feff00006683f8027528', 'PVX branch tests attacker kind base 2 and victim kind base 2'],
  ['battle_rate_clamp', 0x080c28c2, '837df4007f0cc745f401000000eb108d76', 'final success rate clamps low side at 1; following bytes clamp high side at 99'],
  ['battle_roll_compare', 0x080c28e1, 'e84a0d06003945f47d3c', 'calls number1_100 then compares rate >= roll for success'],
  ['battle_invalid_cleanup', 0x080c26ae, '8b45f8ff70146a048b45f88b4008ff30ff750c', 'invalid defender skill invokes spawn_badart_hit(victim,part,4,timeid)'],
  ['battle_fail_cleanup', 0x080c28fe, 'e8252dfeff83c4108b45f8c74024000000008b45f8833800740f8b45f88b00c780600e00', 'roll failure invokes bad-art hit, clears bstatus, and clears caster cast pointer when nonnull'],
  ['adjust_dispatch', 0x080c1e04, '8b4508668b400425feff00006683f802757e', 'adjust_pvx_balance only enters PvX branch when first kind base is 2'],
  ['adjust_strength_call', 0x080c1e50, '83ec088b450cff703c8b4508ff703ce8a4f60500', 'strength interval row index passes first spawn level then second spawn level'],
  ['adjust_war_call', 0x080c1ed0, '83ec088b45fc0fb780500a00004850ff7510', 'war-balance path reads unsigned16 runtime+0xa50 minus one'],
  ['badart_payload', 0x080a5628 + 0x0b, '8b4508668b00668945d08b450c668945d2', 'spawn_badart_hit copies source id and art id into payload offsets 8 and 10'],
  ['badart_threshold', 0x080a56cd, 'd90584ed1408d9c9dae9dfe080e445fecc80fc40', 'neighbor path uses 160000.0f at 0x0814ed84 and reject/unordered comparison'],
  ['badart_visibility', 0x080a5704, '8b45f48b55c083c2108a0402258000000084c0', 'visibility test reads holder+0x10+(source.id-1), requires 0x80 set and 0x04 clear'],
  ['fullresist_target', 0x080a57ac + 0x2a, '8b450c668b00668945d8', 'spawn_full_resist copies victim id into payload TargetId at +16'],
  ['fullresist_threshold', 0x080a5855, 'd90588ed1408d9c9dae9dfe080e445fecc80fc40', 'full-resist uses sibling 160000.0f constant at 0x0814ed88'],
  ['dobadcast_stride', 0x080a5c8f, '8b15c4d63f0889d0c1e00301d0d1e001d08d14c50000000029c28d04950000000005ccd63f08', 'DoBadCast computes output_queue+0xc+532*writeIndex'],
  ['dobadcast_header', 0x080a5cda, '66c740048cb38b45fc66c740060e008b45fc66c740080d00', 'DoBadCast overwrites copied packet bytes 0..5 with b38c/000e/000d'],
  ['number_cursor', 0x08123658, '8b15a880160842c745f8e803000089d099f77df8', 'number1_100 increments ran_idx and takes signed remainder modulo 1000'],
  ['getter_mod_clamp', 0x081214dc, '837d0c037e07c7450c030000008b550c89d0d1e001d0d1e00345086bd004b8a0193c088b040289c05dc3', 'get_strength_mod_table_value clamps its second argument (row) to 0..3 and indexes 6-column rows'],
  ['getter_rowindex_tail', 0x08121646, '8b450c3b45fc7c128b450c3b45f87f0ab803000000eb08', 'get_strength_mod_table_row_index returns interval 3 or -1 after four strength-table pairs'],
]);

const TABLE_BOOT_SPECS = Object.freeze([
  ['stat_bonus', 0x08123056, 0x01, 32, 255, 0x08162170, 0x08123064],
  ['strength', 0x0812333c, 0x1b, 8, 100, 0x08162327, 0x08123347],
  ['strength_mod', 0x08123356, 0x1c, 6, 4, 0x08162336, 0x08123361],
  ['random_1_100', 0x081233fe, 0x22, 1, 1000, 0x081623d8, 0x0812340c],
  ['attack_vs_battle_cast', 0x0812341b, 0x23, 33, 200, 0x081623eb, 0x08123429],
  ['battle_cast_prob', 0x08123438, 0x24, 8, 200, 0x08162407, 0x08123446],
  ['war_balance_mod', 0x0812348c, 0x27, 6, 4, 0x0816243c, 0x08123497],
]);

const TABLE_GETTER_SPECS = Object.freeze([
  ['stat_bonus', 'get_stats_bonus_table_value', 0x08120d34],
  ['strength', 'get_strength_table_value', 0x08121480],
  ['strength_mod', 'get_strength_mod_table_value', 0x081214c4],
  ['random_1_100', 'get_rand_1_100_table_value', 0x08121d14],
  ['attack_vs_battle_cast', 'get_attack_vs_battle_cast_table_value', 0x08121d54],
  ['battle_cast_prob', 'get_battle_cast_prob_table_value', 0x08121da0],
  ['war_balance_mod', 'get_war_balance_mod_table_value', 0x08121e68],
]);

const CALL_SCAN_SPECS = Object.freeze([
  ['get_rand_1_100_table_value', '08121d14', '0812364b'],
  ['get_attack_vs_battle_cast_table_value', '08121d54', '080c270a'],
  ['get_battle_cast_prob_table_value', '08121da0', '080c2742'],
  ['get_stats_bonus_table_value', '08120d34', '080613ae,08061702,08061a72,08076371,080763d3,08076460,0808e481,0808e560,0808e674,0808e788,0809ad66,0809ae02,0809aed0,0809c5be,0809c65a,0809c728,0809e3bb,0809e3d3,0809e767,080a00f7,080a179a,080a2cab,080a4eab,080b89e3,080b8a46,080b8bb8,080b8c37,080b8eaf,080b8f25,080b9103,080b9179,080c2758,080c304e,080c306d,080c367c,080c3697,080c36b5,080c36cf,080e891a,080e8a14,080e8b27,080e8c6b,080ea30f,080eac28'],
  ['get_strength_mod_table_row_index', '08121508', '080c1e5f'],
  ['get_strength_table_value', '08121480', '08121558,0812156d,0812159c,081215b1,081215e0,081215f5,08121624,08121639'],
  ['get_strength_mod_table_value', '081214c4', '080c1e7b'],
  ['get_war_balance_mod_table_value', '08121e68', '080c1ee2'],
  ['get_player_skill', '0808af14', '0808b006,0808f264,080cb5d0'],
  ['get_npc_skill', '0808af5c', '0808b070,080cb4dc'],
  ['get_spawn_skill', '0808afac', '0808e834,08093320,08097fa4,0809db7d,0809de68,0809dffd,0809e011,0809e067,0809e097,0809e738,0809eb90,080a4bc8,080b8305,080b871c,080b8bfb,080b8ef3,080b9147,080ba009,080ba261,080ba71f,080ba772,080babfb,080c269d,080c2d34,080c30b8,080c3247,080cb400,080e8840,080e899c,080e8af8,080e8c3c,080e8d38,080e8e4c,080e968f,080e9c10,080e9eec,080ea108,080eabb0,080eb4a1,080eb8ed,080ec3d4,080ec423,080ed4ef'],
  ['is_spawn_casting', '080a1088', '080922d7,0809247d,080a41a6,080a49e6,080b66ba,080b6b6a,080ba6c7,080bb0fe,080c09ca,080c0b12,080c0b36,080c1c2e,080c1d2e,080c1d7c,080c1daa,080c265a,080cc30a,080cdd27,080cddbf,080cde57,080cdfdb,080ce61e,080e966b,080ea492,080ea72f,080eb460,080eb8ac,080ec38a,080ed4cb,0811355e,0811385e,08113e56,08113f64,081140da,0811430a,0811438e,0811507c,081156d6,08115907,081251f5,08125244,081252dc,08125341,081253a1,08125406,08125de9,08125e19,08125efd,08125f2b,081260cd,081260fd,081261f5,08126225,08126321,08126351,0812644c,08126486,081268aa,08126936,08126a62,08126b02,08126ba2,08126c44'],
  ['number1_100', '08123630', '080b8add,080b8dab,080b8dca,080b902d,080b9281,080b9329,080b9618,080b985b,080bac85,080c28e1,080e8f37,080e8ff7,080e90d7,08125b49,08125d15'],
  ['spawn_battle_cast', '080c262c', '080ba738,080ba78b,080e96a6,080eb4b8,080eb904,080ec3eb,080ec43a,080ed506'],
  ['adjust_pvx_balance', '080c1de0', '0809de98,0809e4a7,0809eb3c,080b8a7c,080b92cf,080b9dc3,080b9e43,080c27bc,080c27fb,080e933f,080e9ae3,080ed19b,080edabb,08105ab3,08106153,0810693b,08109e42'],
  ['spawn_badart_hit', '080a5628', '08090035,0809ea99,0809eb15,080a0e7e,080a31a2,080a31fe,080a3258,080a3324,080a3393,080a33f3,080a3453,080a34dd,080a353b,080a35af,080a36cf,080a4191,080a41be,080a41f5,080a4228,080a425c,080a428c,080a42fc,080a434b,080a4397,080a43dc,080a4498,080a44d8,080a4520,080a4568,080a45a9,080a45ed,080a478f,080a47a8,080a494f,080a4987,080a49bc,080a49fe,080a4a33,080a4a67,080a4a97,080a4b05,080a4b3e,080a4b73,080a4bac,080a4bee,080a4c6c,080a4ce7,080a4d36,080a4d86,080a4ddf,080a4f17,080a4f57,080a4f9c,080a4fe4,080a5025,080a5069,080a5243,080a525c,080b7af4,080c26c1,080c28fe,080ea4bd,080ea75a,08100de7'],
  ['spawn_full_resist', '080a57ac', ''],
  ['DoBadCast', '080a5c84', '080a5738,080a57a2,080a58c0,080a592a'],
  ['get_neighbor_spawn', '080f8718', '0808c56d,0808d965,0808dac9,08090873,08090cc4,08094256,0809433e,080944a7,08098da5,0809f41f,0809f789,080a535f,080a553b,080a5677,080a57ff,080b4345,080bbf15,080c5151,080d5d39,080d6423,080d67ea,080d68fb,080d8e78,080dc11d,080dc350,080f83df,080fee49,080ff7b9,08100ef2,0811298b,0811a015,081209f4,08128961,0812a0af,0812a1e4,0812a317,0812a44b,0812f90e,0813077c,08130ea6,08130fdb,0813110f,0813206a'],
  ['get_spawn_distance2', '080a6108', '080743cd,08085dbb,0808c5a3,0808d99b,0808db0d,08090919,08091450,08091768,0809428f,08094377,080944fb,080a53ad,080a5599,080a56c5,080a584d,080bbf61,080c0c55,080cc9e1,080d343d,080d9e0b,080dab21,080db725,080db8fd,080dbaa2,080dc16e,080dc3a2,080dc5f9,080e78e9,080ef8e5,080efac1,080efd5d,080f33b1,080f46a5,080f5761,080f59f3,081004bf,08100f2b,081017bd,08129eb9,0812a109,0812a23d,0812a371,0812a4a5,081307d5,08130f01,08131035,08131169'],
  ['get_next_neighbor', '080f88a4', '0808c67a,0808da14,0808db9e,08090a85,08090e34,08094307,080943ef,08094574,08098e72,0809f6dc,0809f8bc,080a5428,080a5614,080a5740,080a58c8,080b43eb,080bbfdc,080c51f7,080d5db9,080d64fc,080d6869,080d69a1,080d8f21,080dc2ba,080dc4d2,080f84c2,080f8881,080feed7,080ff85f,08100fa4,08112a20,0811a08c,08120aea,08128a07,0812a184,0812a2b8,0812a3ec,0812a520,0812f9b8,08130850,08130f7c,081310b0,081311e4,081320c0'],
]);

const assertions = [];
const assertionIds = new Set();

function addAssertion(area, id, statement, pass, observed) {
  if (assertionIds.has(id)) throw new Error(`duplicate assertion id: ${id}`);
  assertionIds.add(id);
  assertions.push({
    id,
    area,
    statement,
    pass: Boolean(pass),
    observed,
  });
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function hex(value, width = 8) {
  return `0x${(value >>> 0).toString(16).padStart(width, '0')}`;
}

function bytesHex(value) {
  return Buffer.from(value).toString('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function clampInt(value, min, max) {
  const numeric = Number(value) | 0;
  if (numeric < min) return min;
  if (numeric > max) return max;
  return numeric;
}

function truncTowardZero(value) {
  return Math.trunc(value);
}

function f32(value) {
  return Math.fround(value);
}

function parseHexAddresses(csv) {
  if (csv === '') return [];
  return csv.split(',').map((item) => `0x${item}`);
}

function parseTsv(buffer) {
  const rawLines = buffer.toString('latin1').replaceAll('\r', '').split('\n');
  while (rawLines.length > 0 && rawLines.at(-1) === '') rawLines.pop();
  const header = rawLines[0].split('\t').map((cell) => cell.trim());
  const labels = [];
  const rows = [];
  let raggedRows = 0;
  let invalidCells = 0;
  let integerCells = 0;
  for (const line of rawLines.slice(1)) {
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length !== header.length) raggedRows += 1;
    labels.push(cells[0]);
    const values = cells.slice(1).map((cell) => {
      const numeric = cell === '' ? Number.NaN : Number(cell);
      if (!Number.isFinite(numeric)) invalidCells += 1;
      if (Number.isInteger(numeric)) integerCells += 1;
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
    integerCells,
    numericCellCount: rows.length * (rows[0]?.length ?? 0),
  };
}

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return { buffer, bytes: buffer.length, sha256: sha256(buffer) };
}

const dependencyEvidence = [];
const dependencyBuffers = new Map();
for (const spec of DEPENDENCY_SPECS) {
  const exists = fs.existsSync(spec.filePath);
  addAssertion('dependency', `dependency.${spec.id}.exists`, `${spec.id} exists`, exists, exists);
  if (!exists) continue;
  const identity = fileIdentity(spec.filePath);
  dependencyBuffers.set(spec.id, identity.buffer);
  const matched = identity.bytes === spec.bytes && identity.sha256 === spec.sha256;
  addAssertion(
    'dependency',
    `dependency.${spec.id}.identity`,
    `${spec.id} bytes and SHA-256 match`,
    matched,
    {
      bytes: identity.bytes,
      sha256: identity.sha256,
      expectedBytes: spec.bytes,
      expectedSha256: spec.sha256,
    },
  );
  dependencyEvidence.push({
    id: spec.id,
    role: spec.role,
    logicalPath: spec.logicalPath,
    bytes: identity.bytes,
    sha256: identity.sha256,
    matched,
  });
}

const tableEvidence = [];
const tables = {};
for (const spec of TABLE_SPECS) {
  const exists = fs.existsSync(spec.filePath);
  addAssertion('table', `table.${spec.id}.exists`, `${spec.file} exists`, exists, exists);
  if (!exists) continue;
  const identity = fileIdentity(spec.filePath);
  const identityMatched = identity.bytes === spec.bytes && identity.sha256 === spec.sha256;
  addAssertion(
    'table',
    `table.${spec.id}.identity`,
    `${spec.file} bytes and SHA-256 match`,
    identityMatched,
    {
      bytes: identity.bytes,
      sha256: identity.sha256,
      expectedBytes: spec.bytes,
      expectedSha256: spec.sha256,
    },
  );
  const parsed = parseTsv(identity.buffer);
  const shapeMatched =
    parsed.rows.length === spec.rows
    && parsed.dataColumnCount === spec.columns
    && parsed.headerColumnCount === spec.columns + 1
    && parsed.raggedRows === 0
    && parsed.invalidCells === 0
    && parsed.labels[0] === spec.firstLabel
    && parsed.labels.at(-1) === spec.lastLabel;
  addAssertion(
    'table',
    `table.${spec.id}.shape`,
    `${spec.file} rows, columns, labels, and numeric cells match`,
    shapeMatched,
    {
      rows: parsed.rows.length,
      columns: parsed.dataColumnCount,
      headerColumnCount: parsed.headerColumnCount,
      firstLabel: parsed.labels[0],
      lastLabel: parsed.labels.at(-1),
      raggedRows: parsed.raggedRows,
      invalidCells: parsed.invalidCells,
    },
  );
  const allIntegerValued =
    parsed.invalidCells === 0
    && parsed.integerCells === parsed.numericCellCount
    && parsed.numericCellCount > 0;
  addAssertion(
    'table',
    `table.${spec.id}.integer_cells`,
    `${spec.file} contains only integer-valued numeric cells`,
    allIntegerValued,
    {
      numericCellCount: parsed.numericCellCount,
      integerCells: parsed.integerCells,
      nonIntegerCells: parsed.numericCellCount - parsed.integerCells,
    },
  );
  tables[spec.id] = parsed;
  tableEvidence.push({
    id: spec.id,
    file: spec.file,
    logicalPath: spec.logicalPath,
    bytes: identity.bytes,
    sha256: identity.sha256,
    identityMatched,
    header: parsed.header,
    rows: parsed.rows.length,
    columns: parsed.dataColumnCount,
    bootRows: spec.bootRows,
    bootKind: hex(spec.bootKind, 2),
    tableBase: hex(spec.tableBase),
    firstLabel: parsed.labels[0],
    lastLabel: parsed.labels.at(-1),
    shapeMatchesFile: shapeMatched,
    shapeMatchesBootLoader: parsed.rows.length === spec.bootRows,
    allCellsIntegerValued: allIntegerValued,
    firstCell: parsed.rows[0]?.[0] ?? null,
    lastCell: parsed.rows.at(-1)?.at(-1) ?? null,
  });
}
addAssertion(
  'table',
  'table.census.7',
  'all seven E125 canonical tables are present and boot shapes match',
  tableEvidence.length === 7 && tableEvidence.every((entry) => entry.shapeMatchesBootLoader),
  {
    count: tableEvidence.length,
    bootShapeMismatches: tableEvidence
      .filter((entry) => !entry.shapeMatchesBootLoader)
      .map((entry) => entry.id),
  },
);

const zonedBuffer = dependencyBuffers.get('zoned');
if (!zonedBuffer) throw new Error('canonical zoned dependency is unavailable');

const elfHeader = {
  magic: zonedBuffer.subarray(0, 4).toString('hex'),
  elfClass: zonedBuffer.readUInt8(4),
  endianness: zonedBuffer.readUInt8(5),
  type: zonedBuffer.readUInt16LE(16),
  machine: zonedBuffer.readUInt16LE(18),
  entry: zonedBuffer.readUInt32LE(24),
  programHeaderOffset: zonedBuffer.readUInt32LE(28),
  programHeaderEntrySize: zonedBuffer.readUInt16LE(42),
  programHeaderCount: zonedBuffer.readUInt16LE(44),
  sectionHeaderOffset: zonedBuffer.readUInt32LE(32),
  sectionHeaderEntrySize: zonedBuffer.readUInt16LE(46),
  sectionHeaderCount: zonedBuffer.readUInt16LE(48),
  sectionNameStringIndex: zonedBuffer.readUInt16LE(50),
};
addAssertion(
  'binary',
  'elf.identity.elf32_le_i386',
  'zoned is a little-endian ELF32 i386 executable',
  elfHeader.magic === '7f454c46'
    && elfHeader.elfClass === 1
    && elfHeader.endianness === 1
    && elfHeader.machine === 3
    && elfHeader.entry === 0x0804a250,
  {
    magic: elfHeader.magic,
    elfClass: elfHeader.elfClass,
    endianness: elfHeader.endianness,
    machine: elfHeader.machine,
    entry: hex(elfHeader.entry),
  },
);

const elfSegments = [];
for (let index = 0; index < elfHeader.programHeaderCount; index += 1) {
  const offset = elfHeader.programHeaderOffset + index * elfHeader.programHeaderEntrySize;
  elfSegments.push({
    index,
    type: zonedBuffer.readUInt32LE(offset),
    fileOffset: zonedBuffer.readUInt32LE(offset + 4),
    virtualAddress: zonedBuffer.readUInt32LE(offset + 8),
    physicalAddress: zonedBuffer.readUInt32LE(offset + 12),
    fileSize: zonedBuffer.readUInt32LE(offset + 16),
    memorySize: zonedBuffer.readUInt32LE(offset + 20),
    flags: zonedBuffer.readUInt32LE(offset + 24),
    alignment: zonedBuffer.readUInt32LE(offset + 28),
  });
}
const executableLoadSegments = elfSegments.filter(
  (segment) => segment.type === 1 && (segment.flags & 1) !== 0,
);
const writableDataLoadSegment = elfSegments.find(
  (segment) => segment.type === 1 && segment.virtualAddress === 0x08167000,
);
const dataVaddrEnd =
  writableDataLoadSegment.virtualAddress + writableDataLoadSegment.memorySize;
const bssStart = writableDataLoadSegment.virtualAddress + writableDataLoadSegment.fileSize;
addAssertion(
  'binary',
  'elf.segments.two_pt_load',
  'ELF has one executable PT_LOAD and one data PT_LOAD with expected bounds',
  elfSegments.filter((segment) => segment.type === 1).length === 2
    && executableLoadSegments.length === 1
    && executableLoadSegments[0].fileOffset === 0
    && executableLoadSegments[0].virtualAddress === 0x08048000
    && executableLoadSegments[0].fileSize === 1_172_706
    && writableDataLoadSegment.fileOffset === 0x11f000
    && writableDataLoadSegment.fileSize === 78_272
    && writableDataLoadSegment.memorySize === 398_884_032
    && bssStart === 0x0817a1c0
    && dataVaddrEnd === 0x1fdcecc0,
  {
    executableLoadSegments,
    dataSegment: writableDataLoadSegment,
    bssStart: hex(bssStart),
    dataVaddrEnd: hex(dataVaddrEnd),
  },
);

function virtualToFileOffset(virtualAddress, length = 1) {
  for (const segment of elfSegments) {
    if (
      segment.type === 1
      && virtualAddress >= segment.virtualAddress
      && virtualAddress + length <= segment.virtualAddress + segment.fileSize
    ) {
      return segment.fileOffset + (virtualAddress - segment.virtualAddress);
    }
  }
  throw new Error(`unmapped ELF address ${hex(virtualAddress)} length ${length}`);
}

function bytesAt(virtualAddress, length) {
  const offset = virtualToFileOffset(virtualAddress, length);
  return zonedBuffer.subarray(offset, offset + length);
}

function fileBytesAt(fileOffset, length) {
  return zonedBuffer.subarray(fileOffset, fileOffset + length);
}

const elfSections = [];
for (let index = 0; index < elfHeader.sectionHeaderCount; index += 1) {
  const offset = elfHeader.sectionHeaderOffset + index * elfHeader.sectionHeaderEntrySize;
  elfSections.push({
    index,
    nameOffset: zonedBuffer.readUInt32LE(offset),
    type: zonedBuffer.readUInt32LE(offset + 4),
    flags: zonedBuffer.readUInt32LE(offset + 8),
    address: zonedBuffer.readUInt32LE(offset + 12),
    fileOffset: zonedBuffer.readUInt32LE(offset + 16),
    bytes: zonedBuffer.readUInt32LE(offset + 20),
    link: zonedBuffer.readUInt32LE(offset + 24),
    info: zonedBuffer.readUInt32LE(offset + 28),
    alignment: zonedBuffer.readUInt32LE(offset + 32),
    entrySize: zonedBuffer.readUInt32LE(offset + 36),
  });
}
const sectionStringTable = elfSections[elfHeader.sectionNameStringIndex];
for (const section of elfSections) {
  let end = section.nameOffset;
  while (
    end < sectionStringTable.bytes
    && zonedBuffer[sectionStringTable.fileOffset + end] !== 0
  ) {
    end += 1;
  }
  section.name = zonedBuffer
    .subarray(sectionStringTable.fileOffset + section.nameOffset, sectionStringTable.fileOffset + end)
    .toString('ascii');
}
const sectionEvidence = SECTION_SPECS.map((spec) => {
  const actual = elfSections.find((section) => section.name === spec.name);
  const actualBytes = actual?.bytes ?? -1;
  const actualType = actual?.type ?? -1;
  const actualFlags = actual?.flags ?? -1;
  const actualAddress = actual?.address ?? -1;
  const actualFileOffset = actual?.fileOffset ?? -1;
  const noBits = actualType === 8;
  const actualSha = noBits
    ? null
    : actual
      ? sha256(fileBytesAt(actualFileOffset, actualBytes))
      : null;
  const matched =
    actual !== undefined
    && actualType === spec.type
    && actualFlags === spec.flags
    && actualAddress === spec.address
    && actualFileOffset === spec.fileOffset
    && actualBytes === spec.bytes
    && (noBits ? spec.sha256 === null : actualSha === spec.sha256);
  addAssertion(
    'binary.section',
    `section.${spec.id}`,
    `${spec.name} type, flags, bounds, and ${noBits ? 'NOBITS' : 'SHA-256'} match`,
    matched,
    {
      actual: actual
        ? {
            type: actualType,
            flags: actualFlags,
            address: hex(actualAddress),
            fileOffset: hex(actualFileOffset, 6),
            bytes: actualBytes,
            sha256: actualSha,
          }
        : null,
      expected: {
        type: spec.type,
        flags: spec.flags,
        address: hex(spec.address),
        fileOffset: hex(spec.fileOffset, 6),
        bytes: spec.bytes,
        sha256: spec.sha256,
      },
    },
  );
  return {
    id: spec.id,
    name: spec.name,
    type: actualType,
    flags: actualFlags,
    address: hex(actualAddress),
    fileOffset: hex(actualFileOffset, 6),
    bytes: actualBytes,
    sha256: actualSha,
    matched,
  };
});
const bssSection = sectionEvidence.find((section) => section.id === 'bss');
addAssertion(
  'binary.section',
  'section.bss.end_matches_segment',
  'NOBITS .bss and writable PT_LOAD share the same end address 0x1fdcecc0',
  bssSection
    && bssSection.address === hex(bssStart)
    && Number.parseInt(bssSection.address, 16) + bssSection.bytes === dataVaddrEnd,
  {
    bssStart: bssSection?.address ?? null,
    bssBytes: bssSection?.bytes ?? null,
    computedEnd: hex(
      (Number.parseInt(bssSection?.address ?? '0', 16) + (bssSection?.bytes ?? 0)) >>> 0,
    ),
    segmentEnd: hex(dataVaddrEnd),
  },
);

const loaderTempGlobalAddress = 0x1fdb5fc0;
addAssertion(
  'binary.layout',
  'layout.large_bss_immediate_valid',
  'loader immediate 0x1fdb5fc0 is inside the 398,805,760 B .bss range and is not an unmapped pointer',
  loaderTempGlobalAddress >= bssStart && loaderTempGlobalAddress < dataVaddrEnd,
  {
    immediate: hex(loaderTempGlobalAddress),
    bssStart: hex(bssStart),
    bssEnd: hex(dataVaddrEnd),
  },
);

const functionEvidence = FUNCTION_SPECS.map((spec) => {
  const actualBytes = bytesAt(spec.address, spec.bytes);
  const actualSha = sha256(actualBytes);
  const matched = actualSha === spec.sha256;
  addAssertion(
    'binary.span',
    `span.${spec.name}`,
    `${spec.name} full span matches (${spec.bytes} B${spec.name === 'get_spawn_distance2_duplicate' ? ', duplicate symbol' : ''})`,
    matched,
    {
      address: hex(spec.address),
      bytes: spec.bytes,
      sha256: actualSha,
      expectedSha256: spec.sha256,
    },
  );
  return {
    name: spec.name,
    address: hex(spec.address),
    bytes: spec.bytes,
    sha256: actualSha,
    matched,
  };
});
addAssertion(
  'binary.span',
  'span.census.25',
  'all 25 required function/duplicate-symbol spans match their full byte hashes',
  functionEvidence.length === 25 && functionEvidence.every((entry) => entry.matched),
  {
    count: functionEvidence.length,
    mismatches: functionEvidence.filter((entry) => !entry.matched).map((entry) => entry.name),
  },
);

const floatConstantEvidence = FLOAT_CONSTANT_SPECS.map(
  ([name, address, expectedValue, expectedHex]) => {
    const raw = bytesAt(address, 4);
    const actualHex = bytesHex(raw);
    const actualValue = raw.readFloatLE(0);
    const matched = actualHex === expectedHex && Object.is(actualValue, expectedValue);
    addAssertion(
      'binary.constant',
      `constant.${name}`,
      `${name} raw f32 bytes and value match`,
      matched,
      { address: hex(address), expectedValue, actualValue, expectedHex, actualHex },
    );
    return {
      name,
      category: 'ieee754-f32',
      address: hex(address),
      bytes: 4,
      expectedValue,
      actualValue,
      hex: actualHex,
      matched,
    };
  },
);

const tableBaseEvidence = TABLE_GETTER_SPECS.map(([tableId, functionName, functionAddress]) => {
  const spec = TABLE_SPECS.find((entry) => entry.id === tableId);
  const span = FUNCTION_SPECS.find((entry) => entry.name === functionName);
  const bytes = bytesAt(functionAddress, span.bytes);
  const expectedHex = bytesHex(Buffer.from([
    spec.tableBase & 0xff,
    (spec.tableBase >>> 8) & 0xff,
    (spec.tableBase >>> 16) & 0xff,
    (spec.tableBase >>> 24) & 0xff,
  ]));
  const hitOffset = bytes.indexOf(Buffer.from(expectedHex, 'hex'));
  const matched =
    hitOffset >= 0
    && bytes.indexOf(Buffer.from(expectedHex, 'hex'), hitOffset + 1) < 0
    && spec.tableBase >= bssStart
    && spec.tableBase < dataVaddrEnd;
  addAssertion(
    'binary.layout',
    `table_base.${tableId}`,
    `${functionName} materializes unique BSS table base ${hex(spec.tableBase)}`,
    matched,
    {
      functionAddress: hex(functionAddress),
      encodingAddress: hitOffset >= 0 ? hex(functionAddress + hitOffset) : null,
      expectedHex,
      tableBase: hex(spec.tableBase),
      bssRange: [hex(bssStart), hex(dataVaddrEnd)],
    },
  );
  return {
    tableId,
    functionName,
    functionAddress: hex(functionAddress),
    encodingAddress: hitOffset >= 0 ? hex(functionAddress + hitOffset) : null,
    tableBase: hex(spec.tableBase),
    encodingHex: expectedHex,
    matched,
  };
});

const byteAnchorEvidence = BYTE_ANCHOR_SPECS.map(([name, address, expectedHex, semantics]) => {
  const actual = bytesAt(address, expectedHex.length / 2);
  const actualHex = actual.toString('hex');
  const matched = actualHex === expectedHex;
  addAssertion(
    'binary.anchor',
    `anchor.${name}`,
    `${name} raw bytes match`,
    matched,
    { address: hex(address), bytes: actual.length, expectedHex, actualHex },
  );
  return {
    name,
    address: hex(address),
    bytes: actual.length,
    hex: actualHex,
    semantics,
    matched,
  };
});

const tableBootEvidence = TABLE_BOOT_SPECS.map(
  ([tableId, startAddress, expectedKind, expectedColumns, expectedRows, stringAddress, callSite]) => {
    const raw = bytesAt(startAddress, 24);
    const kind = raw[1];
    const columns = raw[3];
    const rowsPushOpcode = raw[4];
    const rowsPushBytes = rowsPushOpcode === 0x68 ? 5 : 2;
    const rows = rowsPushOpcode === 0x68 ? raw.readUInt32LE(5) : raw[5];
    const filenamePushOffset = 4 + rowsPushBytes;
    const filenameOpcode = raw[filenamePushOffset];
    const filenamePointer = raw.readUInt32LE(filenamePushOffset + 1);
    const callOffset = filenamePushOffset + 5;
    const callOpcode = raw[callOffset];
    const target = (
      startAddress
      + callOffset
      + 5
      + raw.readInt32LE(callOffset + 1)
    ) >>> 0;
    const actualCallSite = startAddress + callOffset;
    const wrapperBytes = callOffset + 5;
    const wrapperHex = raw.subarray(0, wrapperBytes).toString('hex');
    const rowsEncodingMatched =
      rowsPushOpcode === (expectedRows > 127 ? 0x68 : 0x6a);
    let filename = '';
    try {
      let end = stringAddress;
      while (bytesAt(end, 1)[0] !== 0) end += 1;
      filename = bytesAt(stringAddress, end - stringAddress).toString('latin1');
    } catch {
      filename = '';
    }
    const tableSpec = TABLE_SPECS.find((entry) => entry.id === tableId);
    const matched =
      raw[0] === 0x6a
      && raw[2] === 0x6a
      && rowsEncodingMatched
      && filenameOpcode === 0x68
      && kind === expectedKind
      && columns === expectedColumns
      && rows === expectedRows
      && filenamePointer === stringAddress
      && filename === `./${tableSpec.file}`
      && callOpcode === 0xe8
      && actualCallSite === callSite
      && target === 0x08122254;
    addAssertion(
      'binary.table_boot',
      `table_boot.${tableId}`,
      `${tableSpec.file} boot wrapper pushes kind/columns/rows/filename and calls 0x08122254`,
      matched,
      {
        startAddress: hex(startAddress),
        callSite: hex(actualCallSite),
        target: hex(target),
        kind: hex(kind, 2),
        columns,
        rows,
        rowsPushOpcode: hex(rowsPushOpcode, 2),
        rowsEncodingMatched,
        wrapperBytes,
        filenamePointer: hex(filenamePointer),
        filename,
        rawHex: wrapperHex,
      },
    );
    return {
      tableId,
      startAddress: hex(startAddress),
      callSite: hex(actualCallSite),
      target: hex(target),
      kind: hex(kind, 2),
      columns,
      rows,
      rowsPushOpcode: hex(rowsPushOpcode, 2),
      rowsEncodingMatched,
      wrapperBytes,
      filenamePointer: hex(filenamePointer),
      filename,
      rawHex: wrapperHex,
      matched,
    };
  },
);

function scanDirectCalls(targetSpecs) {
  const text = executableLoadSegments[0];
  if (!text) throw new Error('executable PT_LOAD segment is missing');
  const targetMap = new Map(
    targetSpecs.map(([name, address]) => [
      Number.parseInt(address, 16),
      { name, callers: [] },
    ]),
  );
  for (let offset = 0; offset + 5 <= text.fileSize; offset += 1) {
    if (zonedBuffer[text.fileOffset + offset] !== 0xe8) continue;
    const relative = zonedBuffer.readInt32LE(text.fileOffset + offset + 1);
    const source = (text.virtualAddress + offset) >>> 0;
    const target = (source + 5 + relative) >>> 0;
    const entry = targetMap.get(target);
    if (entry) entry.callers.push(source);
  }
  return Object.fromEntries(
    [...targetMap.entries()].map(([address, entry]) => [
      entry.name,
      { target: hex(address), callers: entry.callers.map((caller) => hex(caller)) },
    ]),
  );
}

const directCallScan = scanDirectCalls(CALL_SCAN_SPECS);
const callScanEvidence = [];
for (const [name, targetHex, expectedCsv] of CALL_SCAN_SPECS) {
  const actual = directCallScan[name];
  const expectedCallers = parseHexAddresses(expectedCsv);
  const matched =
    actual !== undefined
    && actual.target === `0x${targetHex}`
    && actual.callers.length === expectedCallers.length
    && actual.callers.every((caller, index) => caller === expectedCallers[index]);
  addAssertion(
    'binary.calls',
    `call_scan.${name}`,
    `${name} direct CALL set exactly matches (${expectedCallers.length})`,
    matched,
    {
      target: actual?.target ?? null,
      count: actual?.callers.length ?? 0,
      callers: actual?.callers ?? [],
    },
  );
  callScanEvidence.push({
    name,
    target: actual?.target ?? `0x${targetHex}`,
    count: actual?.callers.length ?? 0,
    callers: actual?.callers ?? [],
    matched,
  });
}
const callScanByName = Object.fromEntries(callScanEvidence.map((entry) => [entry.name, entry]));
const duplicateDistance2Scan = scanDirectCalls([
  ['get_spawn_distance2_duplicate', '080b8184'],
])[ 'get_spawn_distance2_duplicate'];
addAssertion(
  'binary.calls',
  'call_scan.get_spawn_distance2_duplicate',
  'the distinct 0x080b8184 get_spawn_distance2 symbol has exactly three direct callers and is not the bad-art target',
  duplicateDistance2Scan.target === '0x080b8184'
    && isDeepStrictEqual(duplicateDistance2Scan.callers, [
      '0x080b4c35',
      '0x080b58a4',
      '0x080b5d6c',
    ])
    && !duplicateDistance2Scan.callers.includes('0x080a56c5')
    && !duplicateDistance2Scan.callers.includes('0x080a584d'),
  duplicateDistance2Scan,
);

const spawnBattleCastInternalCallTargets = Object.freeze([
  ['0x080c2632', '0x08049aa0', 'mcount'],
  ['0x080c265a', '0x080a1088', 'is_spawn_casting'],
  ['0x080c269d', '0x0808afac', 'get_spawn_skill'],
  ['0x080c26c1', '0x080a5628', 'spawn_badart_hit'],
  ['0x080c270a', '0x08121d54', 'get_attack_vs_battle_cast_table_value'],
  ['0x080c2742', '0x08121da0', 'get_battle_cast_prob_table_value'],
  ['0x080c2758', '0x08120d34', 'get_stats_bonus_table_value'],
  ['0x080c27bc', '0x080c1de0', 'adjust_pvx_balance'],
  ['0x080c27fb', '0x080c1de0', 'adjust_pvx_balance'],
  ['0x080c28e1', '0x08123630', 'number1_100'],
  ['0x080c28fe', '0x080a5628', 'spawn_badart_hit'],
]);
const spawnBattleCastInternalCalls = [];
const spawnBattleCastRawE8Sites = [];
const executableCodeStart = executableLoadSegments[0].virtualAddress;
const executableCodeEnd =
  executableCodeStart + executableLoadSegments[0].fileSize;
for (
  let offset = 0;
  offset + 5 <= 765;
  offset += 1
) {
  const source = 0x080c262c + offset;
  if (bytesAt(source, 1)[0] !== 0xe8) continue;
  const relative = bytesAt(source + 1, 4).readInt32LE(0);
  const target = (source + 5 + relative) >>> 0;
  const targetInExecutableSegment =
    target >= executableCodeStart && target < executableCodeEnd;
  spawnBattleCastRawE8Sites.push({
    callSite: hex(source),
    relative,
    target: hex(target),
    targetInExecutableSegment,
  });
  if (!targetInExecutableSegment) continue;
  const expected = spawnBattleCastInternalCallTargets.find(
    ([callSite]) => Number.parseInt(callSite, 16) === source,
  );
  spawnBattleCastInternalCalls.push({
    callSite: hex(source),
    relative,
    target: hex(target),
    targetName: expected?.[2] ?? null,
  });
}
addAssertion(
  'binary.calls',
  'call_graph.spawn_battle_cast_internal_11',
  'the full 765 B spawn_battle_cast span contains 15 raw E8 bytes, of which 4 are immediates and exactly 11 resolve inside the executable PT_LOAD to direct rel32 calls at expected sites/targets',
  spawnBattleCastInternalCalls.length === spawnBattleCastInternalCallTargets.length
    && spawnBattleCastRawE8Sites.length === 15
    && isDeepStrictEqual(
      spawnBattleCastRawE8Sites
        .filter((entry) => !entry.targetInExecutableSegment)
        .map((entry) => entry.callSite),
      ['0x080c26a7', '0x080c26aa', '0x080c271a', '0x080c272a'],
    )
    && spawnBattleCastInternalCalls.every((actual, index) => {
      const [expectedCallSite, expectedTarget, expectedName] =
        spawnBattleCastInternalCallTargets[index];
      return actual.callSite === expectedCallSite
        && actual.target === expectedTarget
        && actual.targetName === expectedName;
    }),
  {
    address: hex(0x080c262c),
    bytes: 765,
    executableRange: [hex(executableCodeStart), hex(executableCodeEnd)],
    rawE8Count: spawnBattleCastRawE8Sites.length,
    embeddedImmediateE8Sites: spawnBattleCastRawE8Sites.filter(
      (entry) => !entry.targetInExecutableSegment,
    ),
    count: spawnBattleCastInternalCalls.length,
    calls: spawnBattleCastInternalCalls,
    expectedCalls: spawnBattleCastInternalCallTargets.map(
      ([callSite, target, targetName]) => ({ callSite, target, targetName }),
    ),
  },
);

const e84Evidence = JSON.parse(
  dependencyBuffers.get('e84_evidence').toString('utf8'),
);
const e117Evidence = JSON.parse(
  dependencyBuffers.get('e117_evidence').toString('utf8'),
);
const e120Evidence = JSON.parse(
  dependencyBuffers.get('e120_evidence').toString('utf8'),
);
const e84ResidualText = e84Evidence.residuals.join('\n');
const e84ResidualChecks = {
  craftResidual: e84ResidualText.includes('get_bonus_value_adj_by_craft'),
  skillMapResidual: e84ResidualText.includes('get_index_weapon_skill'),
  tableBoundaryResidual: e84ResidualText.includes('skill_bonus(row=33)'),
  defectResidual: e84ResidualText.includes('defender_protect_evade'),
};
addAssertion(
  'dependency.crosscheck',
  'crosscheck.e84_frozen',
  'E84 remains 227/227 with failed=0 and retains craft, skill-map, skill_bonus(row=33), and defender_protect_evade residuals',
  e84Evidence.summary.total === 227
    && e84Evidence.summary.passed === 227
    && e84Evidence.summary.failed === 0
    && Object.values(e84ResidualChecks).every(Boolean),
  {
    summary: e84Evidence.summary,
    residualsRetained: e84ResidualChecks,
  },
);
addAssertion(
  'dependency.crosscheck',
  'crosscheck.e117_frozen',
  'E117 remains staticOnly=true/runtimeClaim=false with blocked probe and 142/142 assertions failed=[]',
  e117Evidence.staticOnly === true
    && e117Evidence.runtimeClaim === false
    && e117Evidence.runtimeProbe?.status === 'blocked'
    && e117Evidence.summary.assertionCount === 142
    && e117Evidence.summary.passedAssertions === 142
    && e117Evidence.summary.uniqueAssertionIds === 142
    && isDeepStrictEqual(e117Evidence.summary.failedAssertions, []),
  {
    staticOnly: e117Evidence.staticOnly,
    runtimeClaim: e117Evidence.runtimeClaim,
    runtimeProbeStatus: e117Evidence.runtimeProbe?.status ?? null,
    summary: e117Evidence.summary,
  },
);
const e120BattleCastResidual = e120Evidence.residuals.find(
  (entry) => entry.id === 'E120-R08',
);
const e120BattleCastCallScan = e120Evidence.binaryEvidence.directCallScan.find(
  (entry) => entry.name === 'spawn_battle_cast',
);
const e120CallGraphFixture = e120Evidence.assertions.find(
  (entry) => entry.id === 'callgraph.craft_and_battlecast_sites',
);
const e120MeleeCallers =
  e120CallGraphFixture?.observed?.actual?.battleCastMeleeCallers;
const e120CallsiteMatch =
  isDeepStrictEqual(e120MeleeCallers, ['0x080ba738', '0x080ba78b'])
  && isDeepStrictEqual(
    e120BattleCastCallScan?.callers,
    directCallScan.spawn_battle_cast.callers,
  )
  && directCallScan.spawn_battle_cast.callers.includes('0x080ba738')
  && directCallScan.spawn_battle_cast.callers.includes('0x080ba78b');
addAssertion(
  'dependency.crosscheck',
  'crosscheck.e120_frozen_and_callsites',
  'E120 remains 308/308 failed=0 with unchanged E120-R08 blocked and matching 8-caller/melee-callsite sets',
  e120Evidence.staticOnly === true
    && e120Evidence.runtimeClaim === false
    && e120Evidence.summary.assertionCount === 308
    && e120Evidence.summary.passedAssertions === 308
    && e120Evidence.summary.failedAssertionCount === 0
    && e120Evidence.summary.uniqueAssertionIds === 308
    && isDeepStrictEqual(e120Evidence.summary.failedAssertionIds, [])
    && e120BattleCastResidual?.status === 'blocked'
    && e120BattleCastResidual?.staticOnly === true
    && e120BattleCastResidual?.runtimeClaim === false
    && e120CallsiteMatch,
  {
    summary: e120Evidence.summary,
    e120R08: e120BattleCastResidual ?? null,
    e120Callers: e120BattleCastCallScan?.callers ?? [],
    e125Callers: directCallScan.spawn_battle_cast.callers,
    e120MeleeCallers: e120MeleeCallers ?? [],
    callsiteMatch: e120CallsiteMatch,
    evidenceIdentityMatched: dependencyEvidence.find(
      (entry) => entry.id === 'e120_evidence',
    )?.matched ?? false,
  },
);

const stabSection = elfSections.find((section) => section.name === '.stab');
const stabStrSection = elfSections.find((section) => section.name === '.stabstr');
const stabBuffer = fileBytesAt(stabSection.fileOffset, stabSection.bytes);
const stabStrBuffer = fileBytesAt(stabStrSection.fileOffset, stabStrSection.bytes);
function stabString(index) {
  let end = index;
  while (end < stabStrBuffer.length && stabStrBuffer[end] !== 0) end += 1;
  return stabStrBuffer.subarray(index, end).toString('latin1');
}
const stabDescriptors = {
  ArtTag: [],
  castTag: [],
  t_BadCast: [],
};
for (let offset = 0, index = 0; offset + 12 <= stabBuffer.length; offset += 12, index += 1) {
  const strx = stabBuffer.readUInt32LE(offset);
  if (strx >= stabStrBuffer.length) continue;
  const descriptor = stabString(strx);
  for (const prefix of Object.keys(stabDescriptors)) {
    if (!descriptor.startsWith(`${prefix}:`)) continue;
    const rawEntry = stabBuffer.subarray(offset, offset + 12);
    stabDescriptors[prefix].push({
      stabIndex: index,
      stabFileOffset: hex(stabSection.fileOffset + offset, 6),
      rawEntryHex: rawEntry.toString('hex'),
      typeCode: rawEntry[4],
      other: rawEntry[5],
      descriptorSize: rawEntry.readUInt16LE(6),
      value: rawEntry.readUInt32LE(8),
      descriptorSha256: sha256(Buffer.from(descriptor, 'latin1')),
      descriptor,
    });
  }
}
const artTagStyle = /style:\((?:77|139),2\),2912,32/;
const artTagOccurrencesMatched =
  stabDescriptors.ArtTag.length === 2
  && stabDescriptors.ArtTag.every((entry) => artTagStyle.test(entry.descriptor));
addAssertion(
  'binary.stabs',
  'stabs.arttag_style_offset',
  'both ArtTag STABS descriptors place style at bit offset 2912 (byte 0x16c)',
  artTagOccurrencesMatched,
  stabDescriptors.ArtTag.map((entry) => ({
    stabIndex: entry.stabIndex,
    stabFileOffset: entry.stabFileOffset,
    style: entry.descriptor.match(/style:\([^)]+\),2912,32/)?.[0] ?? null,
    descriptorSha256: entry.descriptorSha256,
  })),
);

const castTagFields = [
  ['ch', 0, 32],
  ['vict', 32, 32],
  ['part', 64, 32],
  ['ib', 96, 32],
  ['round', 128, 32],
  ['timeid', 160, 32],
  ['slottype', 192, 16],
  ['slotnum', 208, 16],
  ['mpcost', 224, 32],
  ['spcost', 256, 32],
  ['bstatus', 288, 32],
  ['castingadj', 320, 32],
  ['next', 352, 32],
];
const castTagOccurrencesMatched =
  stabDescriptors.castTag.length === 4
  && stabDescriptors.castTag.every((entry) => (
    entry.descriptor.includes('=s48')
    && castTagFields.every(([field, bitOffset, bitSize]) => (
      new RegExp(`${field}:[^;]*,${bitOffset},${bitSize}(?:;|$)`).test(entry.descriptor)
    ))
  ));
addAssertion(
  'binary.stabs',
  'stabs.casttag_layout',
  'all four castTag descriptors are 48 B and place part@byte8, timeid@byte20, bstatus@byte36',
  castTagOccurrencesMatched,
  {
    occurrences: stabDescriptors.castTag.length,
    fields: castTagFields.map(([field, bitOffset, bitSize]) => ({
      field,
      bitOffset,
      bitSize,
      byteOffset: bitOffset / 8,
      byteSize: bitSize / 8,
    })),
    occurrencesMatched: stabDescriptors.castTag.map((entry) => ({
      stabIndex: entry.stabIndex,
      stabFileOffset: entry.stabFileOffset,
      descriptorSha256: entry.descriptorSha256,
    })),
  },
);

const badCastFields = [
  ['magic_number', 0, 16],
  ['PktLen', 16, 16],
  ['opcode', 32, 16],
  ['timecode', 48, 16],
  ['SpawnId', 64, 16],
  ['SpellId', 80, 16],
  ['TimeId', 96, 16],
  ['Cause', 112, 16],
  ['TargetId', 128, 16],
];
const badCastOccurrencesMatched =
  stabDescriptors.t_BadCast.length === 3
  && stabDescriptors.t_BadCast.every((entry) => (
    entry.descriptor.includes('=s18')
    && badCastFields.every(([field, bitOffset, bitSize]) => (
      new RegExp(`${field}:[^;]*,${bitOffset},${bitSize}(?:;|$)`).test(entry.descriptor)
    ))
  ));
addAssertion(
  'binary.stabs',
  'stabs.badcast_layout',
  'all three t_BadCast descriptors are 18 B with nine little-endian 16-bit fields at offsets 0..16',
  badCastOccurrencesMatched,
  {
    occurrences: stabDescriptors.t_BadCast.length,
    fields: badCastFields.map(([field, bitOffset, bitSize]) => ({
      field,
      bitOffset,
      bitSize,
      byteOffset: bitOffset / 8,
      byteSize: bitSize / 8,
    })),
    occurrencesMatched: stabDescriptors.t_BadCast.map((entry) => ({
      stabIndex: entry.stabIndex,
      stabFileOffset: entry.stabFileOffset,
      descriptorSha256: entry.descriptorSha256,
    })),
  },
);

const MODEL_CONSTANTS = Object.freeze({
  battleCastPercent: 0.009999999776482582,
  percentHundred: 100,
  badArtDistanceSquaredLimit: 160000,
  fullResistDistanceSquaredLimit: 160000,
  outputQueueBase: 0x083fd6c0,
  outputQueueWriteIndexAddress: 0x083fd6c4,
  outputQueueFullAddress: 0x083fd6c8,
  outputQueueRecordBase: 0x083fd6cc,
  outputQueueRecordStride: 532,
  outputQueueCapacity: 150000,
  badCastPacketBytes: 18,
  badCastRecordHeaderBytes: 22,
  pulseTimecodeAddress: 0x083e982c,
  rngCursorAddress: 0x081680a8,
  rngPeriod: 1000,
  badArtNeighborRangeFloat: 400,
});

function captureThrown(callback) {
  try {
    callback();
    return { threw: false, error: null };
  } catch (error) {
    return { threw: true, error: String(error?.message ?? error) };
  }
}

function readUint16LE(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8)) & 0xffff;
}

function writeUint16LE(bytes, offset, value) {
  const word = Number(value) & 0xffff;
  bytes[offset] = word & 0xff;
  bytes[offset + 1] = (word >>> 8) & 0xff;
}

function writeUint32LE(bytes, offset, value) {
  const dword = Number(value) >>> 0;
  bytes[offset] = dword & 0xff;
  bytes[offset + 1] = (dword >>> 8) & 0xff;
  bytes[offset + 2] = (dword >>> 16) & 0xff;
  bytes[offset + 3] = (dword >>> 24) & 0xff;
}

function createOutputQueue(overrides = {}) {
  return {
    base: MODEL_CONSTANTS.outputQueueBase,
    readIndex: overrides.readIndex ?? 0,
    writeIndex: overrides.writeIndex ?? 0,
    full: overrides.full ?? 0,
    records: overrides.records ? [...overrides.records] : [],
    commitEvents: overrides.commitEvents ? [...overrides.commitEvents] : [],
  };
}

function createRng(cursor = 0) {
  return { cursor: cursor | 0, draws: [] };
}

function createE125Model({ parsedTables, constants }) {
  function uncheckedNull(functionName, detail) {
    throw new Error(`E125_UNCHECKED_NULL:${functionName}:${detail}`);
  }

  function uncheckedColumn(functionName, detail) {
    throw new Error(`E125_UNCHECKED_COLUMN:${functionName}:${detail}`);
  }

  function tableCell(tableId, rowIndex, columnIndex, functionName) {
    const parsed = parsedTables[tableId];
    if (!parsed) throw new Error(`missing E125 table: ${tableId}`);
    if (rowIndex < 0 || rowIndex >= parsed.rows.length) {
      throw new Error(`E125_TABLE_ROW_OUT_OF_RANGE:${functionName}:${rowIndex}`);
    }
    const row = parsed.rows[rowIndex];
    if (columnIndex < 0 || columnIndex >= row.length) {
      uncheckedColumn(functionName, `table=${tableId},row=${rowIndex},column=${columnIndex}`);
    }
    return row[columnIndex];
  }

  function getStatsBonusTableValue(column, rowLabel) {
    const row = clampInt(rowLabel, 1, 255);
    return tableCell('stat_bonus', row - 1, column | 0, 'get_stats_bonus_table_value');
  }

  function getStrengthTableValue(column, rowLabel) {
    const row = clampInt(rowLabel, 1, 100);
    return tableCell('strength', row - 1, column | 0, 'get_strength_table_value');
  }

  function getStrengthModTableValue(column, rowIndex) {
    const row = clampInt(rowIndex, 0, 3);
    return tableCell('strength_mod', row, column | 0, 'get_strength_mod_table_value');
  }

  function getWarBalanceModTableValue(column, rowIndex) {
    const row = clampInt(rowIndex, 0, 3);
    return tableCell('war_balance_mod', row, column | 0, 'get_war_balance_mod_table_value');
  }

  function getRandomOneHundredTableValue(index) {
    const clamped = clampInt(index, 0, 999);
    return tableCell(
      'random_1_100',
      clamped,
      0,
      'get_random_one_hundred_table_value',
    );
  }

  function getAttackVsBattleCastTableValue(column, rowLabel) {
    const row = clampInt(rowLabel, 1, 200);
    return tableCell(
      'attack_vs_battle_cast',
      row - 1,
      column | 0,
      'get_attack_vs_battle_cast_table_value',
    );
  }

  function getBattleCastProbTableValue(column, rowLabel) {
    const row = clampInt(rowLabel, 1, 200);
    return tableCell(
      'battle_cast_prob',
      row - 1,
      column | 0,
      'get_battle_cast_prob_table_value',
    );
  }

  function getStrengthModRowIndex(firstLevel, secondLevel) {
    const first = clampInt(firstLevel, 1, 100);
    const second = clampInt(secondLevel, 1, 200);
    for (let rowIndex = 0; rowIndex < 4; rowIndex += 1) {
      const lower = getStrengthTableValue(rowIndex * 2, first);
      const upper = getStrengthTableValue(rowIndex * 2 + 1, first);
      if (second >= lower && second <= upper) return rowIndex;
    }
    return -1;
  }

  function adjustPvxBalance(firstSpawn, secondSpawn, field) {
    if (!firstSpawn || !secondSpawn) return 0;
    const firstKind = Number(firstSpawn.kind ?? 0) & 0xfffe;
    const secondKind = Number(secondSpawn.kind ?? 0) & 0xfffe;
    if (
      firstKind === 2
      && (secondKind === 4 || secondKind === 0x18 || secondKind === 0x16)
    ) {
      const rowIndex = getStrengthModRowIndex(firstSpawn.level, secondSpawn.level);
      if (rowIndex === -1) return 0;
      return getStrengthModTableValue(field, rowIndex);
    }
    if (firstKind === 2 && secondKind === 2) {
      const runtime = firstSpawn.runtime ?? null;
      if (!runtime) return 0;
      const groupWord = Number(runtime.warBalanceGroupWord ?? 0) & 0xffff;
      return getWarBalanceModTableValue(field, groupWord - 1);
    }
    return 100;
  }

  function number1_100(rng) {
    const cursorBefore = rng.cursor | 0;
    const value = getRandomOneHundredTableValue(cursorBefore);
    const cursorAfter = ((cursorBefore + 1) % constants.rngPeriod) | 0;
    rng.cursor = cursorAfter;
    rng.draws.push({ cursorBefore, cursorAfter, value });
    return value;
  }

  function isSpawnCasting(spawn) {
    if (spawn === null || spawn === undefined) {
      uncheckedNull('is_spawn_casting', 'spawn argument');
    }
    const cast = spawn.cast ?? null;
    if (cast === null) return 0;
    if ((Number(cast.bstatus ?? 0) | 0) === 0) return 0;
    if (!cast.part) {
      uncheckedNull('is_spawn_casting', 'cast+0x24 nonzero with cast.part null');
    }
    return Number(cast.part.style ?? 0) | 0;
  }

  function createBadCastPayload({
    sourceId,
    artId,
    timeId,
    cause,
    targetId,
  }) {
    const payload = Array(18).fill(null);
    writeUint16LE(payload, 8, sourceId);
    writeUint16LE(payload, 10, artId);
    writeUint16LE(payload, 12, timeId);
    writeUint16LE(payload, 14, cause);
    writeUint16LE(payload, 16, targetId);
    return payload;
  }

  function payloadToHex(payload) {
    return payload
      .map((value) => (value === null ? '??' : Number(value).toString(16).padStart(2, '0')))
      .join('');
  }

  function commitAddToQueue(queue) {
    if (!queue) uncheckedNull('commit_addto_queue', 'queue argument');
    const before = {
      readIndex: queue.readIndex,
      writeIndex: queue.writeIndex,
      full: queue.full,
    };
    let nextWriteIndex = queue.writeIndex + 1;
    if (nextWriteIndex >= MODEL_CONSTANTS.outputQueueCapacity) nextWriteIndex = 0;
    queue.writeIndex = nextWriteIndex;
    if (before.full === 0) {
      if (queue.writeIndex === queue.readIndex) queue.full = 1;
    } else {
      queue.readIndex = queue.writeIndex;
    }
    const event = {
      function: 'commit_addto_queue',
      before,
      after: {
        readIndex: queue.readIndex,
        writeIndex: queue.writeIndex,
        full: queue.full,
      },
      capacity: MODEL_CONSTANTS.outputQueueCapacity,
      wrapped: nextWriteIndex === 0 && before.writeIndex === MODEL_CONSTANTS.outputQueueCapacity - 1,
      fullReached: before.full === 0 && queue.full === 1,
      droppedOldest: before.full === 1,
    };
    queue.commitEvents.push(event);
    return event;
  }

  function doBadCast(holderValue, payload, queue, timecode) {
    if (!queue) uncheckedNull('DoBadCast', 'output_queue pointer');
    if (!Array.isArray(payload) || payload.length !== 18) {
      throw new Error('E125_BADCAST_PAYLOAD_LENGTH');
    }
    if (queue.writeIndex < 0 || queue.writeIndex >= MODEL_CONSTANTS.outputQueueCapacity) {
      throw new Error(`E125_QUEUE_INDEX_OUT_OF_RANGE:${queue.writeIndex}`);
    }
    const initialHeaderBytes = payload.slice(0, 8);
    const packet = new Uint8Array(18);
    for (let index = 8; index < 18; index += 1) {
      const value = payload[index];
      if (!Number.isInteger(value) || value < 0 || value > 255) {
        throw new Error(`E125_BADCAST_PAYLOAD_BYTE:${index}:${value}`);
      }
      packet[index] = value;
    }
    writeUint16LE(packet, 0, 0xb38c);
    writeUint16LE(packet, 2, 0x000e);
    writeUint16LE(packet, 4, 0x000d);
    writeUint16LE(packet, 6, timecode);
    const recordIndex = queue.writeIndex;
    const recordAddress = (
      MODEL_CONSTANTS.outputQueueRecordBase
      + recordIndex * MODEL_CONSTANTS.outputQueueRecordStride
    ) >>> 0;
    const recordPrefix = new Uint8Array(22);
    writeUint32LE(recordPrefix, 0, holderValue);
    recordPrefix.set(packet, 4);
    const record = {
      sequence: queue.records.length,
      recordIndex,
      recordAddress: hex(recordAddress),
      holderValue: Number(holderValue) >>> 0,
      packetHex: Buffer.from(packet).toString('hex'),
      recordPrefixHex: Buffer.from(recordPrefix).toString('hex'),
      payloadInitialHeaderBytes: initialHeaderBytes,
      payloadInitialHex: payloadToHex(payload),
      wireFields: {
        magic_number: readUint16LE(packet, 0),
        PktLen: readUint16LE(packet, 2),
        opcode: readUint16LE(packet, 4),
        timecode: readUint16LE(packet, 6),
        SpawnId: readUint16LE(packet, 8),
        SpellId: readUint16LE(packet, 10),
        TimeId: readUint16LE(packet, 12),
        Cause: readUint16LE(packet, 14),
        TargetId: readUint16LE(packet, 16),
      },
    };
    queue.records.push(record);
    const commit = commitAddToQueue(queue);
    return { record, commit };
  }

  function getSpawnDistance2(firstSpawn, secondSpawn) {
    const first = firstSpawn.position ?? [0, 0, 0];
    const second = secondSpawn.position ?? [0, 0, 0];
    const dx = f32(Number(first[0] ?? 0) - Number(second[0] ?? 0));
    const dy = f32(Number(first[1] ?? 0) - Number(second[1] ?? 0));
    const dz = f32(Number(first[2] ?? 0) - Number(second[2] ?? 0));
    return dx * dx + dy * dy + dz * dz;
  }

  function dispatchBadCastMessage({
    source,
    payload,
    timeId,
    limit,
    queue,
    timecode,
    thresholdAddress,
  }) {
    const trace = [];
    const enqueued = [];
    if (timeId === 0) {
      const sourceKind = Number(source.kind ?? 0) & 0xfffe;
      const kindAccepted = sourceKind === 2 || sourceKind === 0x16;
      const runtime = source.runtime ?? null;
      const holder = runtime?.holder ?? null;
      const accepted = kindAccepted && holder !== null;
      trace.push({
        mode: 'direct',
        sourceKind,
        kindAccepted,
        runtimePresent: runtime !== null,
        holderPresent: holder !== null,
        accepted,
      });
      if (accepted) enqueued.push(doBadCast(holder.value, payload, queue, timecode));
      return { mode: 'direct', trace, enqueued, thresholdAddress: null };
    }

    const visibilityOffset = 0x10 + ((Number(source.id) & 0xffff) - 1);
    for (const [index, neighbor] of (source.neighbors ?? []).entries()) {
      const neighborKind = Number(neighbor.kind ?? 0) & 0xfffe;
      const kindAccepted = neighborKind === 2 || neighborKind === 0x16;
      if (!kindAccepted) {
        trace.push({
          index,
          neighborId: neighbor.id ?? null,
          neighborKind,
          kindAccepted: false,
          accepted: false,
          reason: 'neighbor-kind',
        });
        continue;
      }
      const distanceSquared = getSpawnDistance2(neighbor, source);
      const withinThreshold = Number.isFinite(distanceSquared) && distanceSquared <= limit;
      if (!withinThreshold) {
        trace.push({
          index,
          neighborId: neighbor.id ?? null,
          neighborKind,
          kindAccepted: true,
          distanceSquared: Number.isNaN(distanceSquared) ? 'NaN' : distanceSquared,
          withinThreshold: false,
          accepted: false,
          reason: 'distance',
        });
        continue;
      }
      const runtime = neighbor.runtime ?? null;
      const holder = runtime?.holder ?? null;
      if (holder === null) {
        trace.push({
          index,
          neighborId: neighbor.id ?? null,
          neighborKind,
          kindAccepted: true,
          distanceSquared,
          withinThreshold: true,
          runtimePresent: runtime !== null,
          holderPresent: holder !== null,
          accepted: false,
          reason: runtime ? 'holder-null' : 'runtime-null',
        });
        continue;
      }
      const visibilityByte = Number(holder.visibility?.[visibilityOffset] ?? 0) & 0xff;
      const visibleBit = (visibilityByte & 0x80) !== 0;
      const blockedBit = (visibilityByte & 0x04) !== 0;
      const accepted = visibleBit && !blockedBit;
      trace.push({
        index,
        neighborId: neighbor.id ?? null,
        neighborKind,
        kindAccepted: true,
        distanceSquared,
        withinThreshold: true,
        runtimePresent: true,
        holderPresent: true,
        visibilityOffset,
        visibilityByte,
        visibleBit,
        blockedBit,
        accepted,
        reason: accepted ? 'accepted' : 'visibility',
      });
      if (accepted) enqueued.push(doBadCast(holder.value, payload, queue, timecode));
    }
    return { mode: 'neighbor', trace, enqueued, thresholdAddress };
  }

  function spawnBadArtHit(source, artId, cause, timeId, context) {
    const payload = createBadCastPayload({
      sourceId: source.id,
      artId,
      timeId,
      cause,
      targetId: 0,
    });
    const payloadInitialHeaderBytes = payload.slice(0, 8);
    const payloadInitialHex = payloadToHex(payload);
    const dispatch = dispatchBadCastMessage({
      source,
      payload,
      timeId,
      limit: MODEL_CONSTANTS.badArtDistanceSquaredLimit,
      queue: context.queue,
      timecode: context.timecode,
      thresholdAddress: '0x0814ed84',
    });
    return {
      function: 'spawn_badart_hit',
      payloadInitialHeaderBytes,
      payloadInitialHex,
      ...dispatch,
    };
  }

  function spawnFullResist(source, victim, artId, cause, timeId, context) {
    const payload = createBadCastPayload({
      sourceId: source.id,
      artId,
      timeId,
      cause,
      targetId: victim.id,
    });
    const payloadInitialHeaderBytes = payload.slice(0, 8);
    const payloadInitialHex = payloadToHex(payload);
    const dispatch = dispatchBadCastMessage({
      source,
      payload,
      timeId,
      limit: MODEL_CONSTANTS.fullResistDistanceSquaredLimit,
      queue: context.queue,
      timecode: context.timecode,
      thresholdAddress: '0x0814ed88',
    });
    return {
      function: 'spawn_full_resist',
      targetId: Number(victim.id) & 0xffff,
      payloadInitialHeaderBytes,
      payloadInitialHex,
      ...dispatch,
    };
  }

  function snapshotBattleState(attacker, victim, rng, queue) {
    return {
      attackerPresent: attacker !== null && attacker !== undefined,
      attackerCastCleared: attacker ? attacker.cast === null : null,
      attackerGrowthMarker: attacker?.growthMarker ?? null,
      victimPresent: victim !== null && victim !== undefined,
      victimCastPointerPresent: victim ? (victim.cast ?? null) !== null : null,
      victimBstatus: victim?.cast?.bstatus ?? null,
      victimGrowthMarker: victim?.growthMarker ?? null,
      victimStatusMarker: victim?.statusMarker ?? null,
      rngCursor: rng.cursor,
      rngDrawCount: rng.draws.length,
      queueWriteIndex: queue.writeIndex,
      queueReadIndex: queue.readIndex,
      queueFull: queue.full,
      queueRecordCount: queue.records.length,
    };
  }

  function spawnBattleCast(attacker, victim, attackerSkillIndex, context) {
    const rng = context.rng;
    const queue = context.queue;
    const before = snapshotBattleState(attacker, victim, rng, queue);
    const gateTrace = [];
    const trace = [];

    function finish(extra) {
      return {
        entryInvoked: true,
        gateTrace,
        trace,
        before,
        after: snapshotBattleState(attacker, victim, rng, queue),
        rngDrawn: rng.draws.length > before.rngDrawCount,
        ...extra,
      };
    }

    function stopAt(gate, observed, outcome) {
      const entry = { gate, passed: false };
      if (observed !== null) entry.observed = observed;
      gateTrace.push(entry);
      return finish({
        resolved: false,
        outcome,
        cleanupInvoked: false,
        success: null,
      });
    }

    if (victim === null || victim === undefined) {
      return stopAt('victim!=null', null, 'victim-null');
    }
    gateTrace.push({ gate: 'victim!=null', passed: true });

    if (attacker === victim) {
      return stopAt('attacker!=victim', 'same-reference', 'attacker-equals-victim');
    }
    gateTrace.push({ gate: 'attacker!=victim', passed: true });

    const castingValue = isSpawnCasting(victim);
    gateTrace.push({
      gate: 'is_spawn_casting(victim)!=0',
      passed: castingValue !== 0,
      observed: castingValue,
    });
    if (castingValue === 0) {
      return finish({
        resolved: false,
        outcome: 'not-casting',
        cleanupInvoked: false,
        success: null,
      });
    }

    const cast = victim.cast ?? null;
    gateTrace.push({
      gate: 'cast=[victim+0xe60]!=null',
      passed: cast !== null,
      observed: cast !== null,
    });
    if (cast === null) {
      return finish({
        resolved: false,
        outcome: 'cast-pointer-null',
        cleanupInvoked: false,
        success: null,
      });
    }

    const partStyle = Number(cast.part?.style ?? 0) | 0;
    gateTrace.push({
      gate: '[cast.part+0x16c]==1',
      passed: partStyle === 1,
      observed: partStyle,
    });
    if (partStyle !== 1) {
      return finish({
        resolved: false,
        outcome: 'part-style-not-one',
        cleanupInvoked: false,
        success: null,
      });
    }

    const defenderSkill21 = Number(victim.battleCastSkill21 ?? 0) | 0;
    gateTrace.push({
      gate: 'get_spawn_skill(victim,0x21)>=1',
      passed: defenderSkill21 >= 1,
      observed: defenderSkill21,
    });

    function cleanupInvalidOrFailure(reason) {
      const badArt = spawnBadArtHit(
        victim,
        cast.part.artId,
        4,
        cast.timeid,
        { queue, timecode: context.timecode },
      );
      cast.bstatus = 0;
      let casterCastCleared = false;
      if (cast.ch !== null && cast.ch !== undefined) {
        cast.ch.cast = null;
        casterCastCleared = true;
      }
      trace.push({
        function: 'cleanup_cast',
        reason,
        order: [
          'spawn_badart_hit(victim,cast.part.artId,4,cast.timeid)',
          'cast.bstatus=0',
          'if(cast.ch!=null) cast.ch.cast=null',
        ],
        casterCastCleared,
      });
      return { badArt, casterCastCleared };
    }

    if (defenderSkill21 < 1) {
      const cleanup = cleanupInvalidOrFailure('defender-skill-below-one');
      return finish({
        resolved: true,
        outcome: 'invalid-defender-skill-cleanup',
        cleanupInvoked: true,
        cleanup,
        success: false,
        rngDrawn: false,
      });
    }

    if (!attacker) {
      uncheckedNull('spawn_battle_cast', 'attacker checked only after valid defender skill');
    }

    const attackColumn = (Number(attackerSkillIndex) | 0) + 2;
    const attackerValue = getAttackVsBattleCastTableValue(attackColumn, attacker.level);
    const defenderIndexRaw = truncTowardZero(
      (defenderSkill21 * 16 + (Number(victim.level) | 0) + 1) / 2,
    );
    const probability = getBattleCastProbTableValue(
      (Number(victim.battleCastClass ?? 1) | 0) - 1,
      defenderIndexRaw,
    );
    const statBonus = getStatsBonusTableValue(0x1c, victim.battleCastStatRow);
    const defenderValue = truncTowardZero(
      constants.battleCastPercent * f32(probability * statBonus),
    );
    const attackerKind = Number(attacker.kind ?? 0) & 0xfffe;
    const victimKind = Number(victim.kind ?? 0) & 0xfffe;
    let pvxMode = 'none-default-100';
    let rateModifier = constants.percentHundred;
    let rawRate;
    if (attackerKind === 4 && victimKind === 2) {
      pvxMode = 'strength-mod';
      rateModifier = adjustPvxBalance(victim, attacker, 1);
      rawRate = truncTowardZero(rateModifier * (defenderValue / attackerValue));
    } else if (attackerKind === 2 && victimKind === 2) {
      pvxMode = 'war-balance-mod';
      rateModifier = adjustPvxBalance(victim, attacker, 1);
      rawRate = truncTowardZero(rateModifier * (defenderValue / attackerValue));
    } else {
      rawRate = truncTowardZero(
        constants.percentHundred * (defenderValue / attackerValue),
      );
    }
    const clampedRate = clampInt(rawRate, 1, 99);
    const roll = number1_100(rng);
    const success = clampedRate >= roll;
    const calculations = {
      attackerSkillIndex: Number(attackerSkillIndex) | 0,
      attackColumn,
      attackerValue,
      defenderSkill21,
      defenderIndexRaw,
      probability,
      statBonus,
      defenderValue,
      attackerKind,
      victimKind,
      pvxMode,
      rateModifier,
      rawRate,
      clampedRate,
      roll,
      successRule: 'roll<=clampedRate',
    };

    if (success) {
      return finish({
        resolved: true,
        outcome: 'roll-success',
        cleanupInvoked: false,
        success: true,
        calculations,
      });
    }

    const cleanup = cleanupInvalidOrFailure('roll-greater-than-clamped-rate');
    return finish({
      resolved: true,
      outcome: 'roll-failure-cleanup',
      cleanupInvoked: true,
      cleanup,
      success: false,
      calculations,
    });
  }

  return {
    constants,
    getStatsBonusTableValue,
    getStrengthTableValue,
    getStrengthModTableValue,
    getWarBalanceModTableValue,
    getRandomOneHundredTableValue,
    getAttackVsBattleCastTableValue,
    getBattleCastProbTableValue,
    getStrengthModRowIndex,
    adjustPvxBalance,
    number1_100,
    isSpawnCasting,
    createBadCastPayload,
    commitAddToQueue,
    doBadCast,
    getSpawnDistance2,
    spawnBadArtHit,
    spawnFullResist,
    spawnBattleCast,
    snapshotBattleState,
  };
}

const model = createE125Model({
  parsedTables: tables,
  constants: MODEL_CONSTANTS,
});

function checkEqual(area, id, statement, actual, expected) {
  const pass = isDeepStrictEqual(actual, expected);
  addAssertion(area, id, statement, pass, { actual, expected });
  return pass;
}

const tableGetterFixtures = {
  attackVsBattleCast: {
    levelLowClamp: model.getAttackVsBattleCastTableValue(32, -5),
    levelHighClamp: model.getAttackVsBattleCastTableValue(32, 999),
    golden: model.getAttackVsBattleCastTableValue(11, 63),
  },
  battleCastProb: {
    indexLowClamp: model.getBattleCastProbTableValue(4, -5),
    indexHighClamp: model.getBattleCastProbTableValue(4, 999),
    lowGolden: model.getBattleCastProbTableValue(0, 9),
    mainGolden: model.getBattleCastProbTableValue(3, 84),
  },
  statsBonus: {
    rowLowClamp: model.getStatsBonusTableValue(28, -20),
    rowHighClamp: model.getStatsBonusTableValue(28, 999),
    mainGolden: model.getStatsBonusTableValue(28, 70),
  },
  strength: {
    rowLowClamp: model.getStrengthTableValue(7, -1),
    rowHighClamp: model.getStrengthTableValue(7, 101),
    intervalMain: model.getStrengthModRowIndex(40, 63),
    intervalLow: model.getStrengthModRowIndex(1, 1),
    intervalHigh: model.getStrengthModRowIndex(100, 200),
    intervalClampedFirst: model.getStrengthModRowIndex(-5, 1),
    intervalClampedSecond: model.getStrengthModRowIndex(1, 201),
  },
  strengthMod: {
    rowLowClamp: model.getStrengthModTableValue(2, -5),
    rowHighClamp: model.getStrengthModTableValue(2, 99),
    mainGolden: model.getStrengthModTableValue(1, 2),
  },
  warBalanceMod: {
    rowLowClamp: model.getWarBalanceModTableValue(1, -1),
    rowHighClamp: model.getWarBalanceModTableValue(1, 99),
    mainGolden: model.getWarBalanceModTableValue(1, 3),
  },
  randomOneHundred: {
    indexLowClamp: model.getRandomOneHundredTableValue(-1),
    indexHighClamp: model.getRandomOneHundredTableValue(1000),
    cursor0: model.getRandomOneHundredTableValue(0),
    cursor999: model.getRandomOneHundredTableValue(999),
  },
};
checkEqual(
  'model.table_getter',
  'getter.attack_and_probability_row_clamps',
  'attack_vs_battle_cast and battle_cast_prob clamp only their second (row) argument and preserve direct column values',
  {
    attackLow: tableGetterFixtures.attackVsBattleCast.levelLowClamp,
    attackHigh: tableGetterFixtures.attackVsBattleCast.levelHighClamp,
    attackGolden: tableGetterFixtures.attackVsBattleCast.golden,
    probLow: tableGetterFixtures.battleCastProb.indexLowClamp,
    probHigh: tableGetterFixtures.battleCastProb.indexHighClamp,
    probLowGolden: tableGetterFixtures.battleCastProb.lowGolden,
    probMainGolden: tableGetterFixtures.battleCastProb.mainGolden,
  },
  {
    attackLow: 1596,
    attackHigh: 2792,
    attackGolden: 793,
    probLow: 60,
    probHigh: 2162,
    probLowGolden: 0,
    probMainGolden: 559,
  },
);
checkEqual(
  'model.table_getter',
  'getter.stats_and_random_row_clamps',
  'stat_bonus clamps row 1..255 and random_1_100 clamps direct index 0..999',
  {
    statsLow: tableGetterFixtures.statsBonus.rowLowClamp,
    statsHigh: tableGetterFixtures.statsBonus.rowHighClamp,
    statsMain: tableGetterFixtures.statsBonus.mainGolden,
    randomLow: tableGetterFixtures.randomOneHundred.indexLowClamp,
    randomHigh: tableGetterFixtures.randomOneHundred.indexHighClamp,
    randomFirst: tableGetterFixtures.randomOneHundred.cursor0,
    randomLast: tableGetterFixtures.randomOneHundred.cursor999,
  },
  {
    statsLow: 69,
    statsHigh: 190,
    statsMain: 95,
    randomLow: 39,
    randomHigh: 33,
    randomFirst: 39,
    randomLast: 33,
  },
);
checkEqual(
  'model.table_getter',
  'getter.modifier_row_clamps',
  'strength_mod and war_balance_mod clamp only the row index 0..3 while columns remain direct 0..5',
  {
    strengthModLow: tableGetterFixtures.strengthMod.rowLowClamp,
    strengthModHigh: tableGetterFixtures.strengthMod.rowHighClamp,
    strengthModMain: tableGetterFixtures.strengthMod.mainGolden,
    warBalanceLow: tableGetterFixtures.warBalanceMod.rowLowClamp,
    warBalanceHigh: tableGetterFixtures.warBalanceMod.rowHighClamp,
    warBalanceMain: tableGetterFixtures.warBalanceMod.mainGolden,
  },
  {
    strengthModLow: 100,
    strengthModHigh: 50,
    strengthModMain: 90,
    warBalanceLow: 80,
    warBalanceHigh: 80,
    warBalanceMain: 80,
  },
);
checkEqual(
  'model.table_getter',
  'getter.strength_intervals',
  'strength row clamp and inclusive level-pair intervals resolve lvl40/lvl63 to row 2',
  {
    strengthLow: tableGetterFixtures.strength.rowLowClamp,
    strengthHigh: tableGetterFixtures.strength.rowHighClamp,
    main: tableGetterFixtures.strength.intervalMain,
    low: tableGetterFixtures.strength.intervalLow,
    high: tableGetterFixtures.strength.intervalHigh,
    clampedFirst: tableGetterFixtures.strength.intervalClampedFirst,
    clampedSecond: tableGetterFixtures.strength.intervalClampedSecond,
  },
  {
    strengthLow: 200,
    strengthHigh: 200,
    main: 2,
    low: 1,
    high: 3,
    clampedFirst: 1,
    clampedSecond: 3,
  },
);

const rngFixtures = [0, 45, 60, 89, 166, 999].map((cursor) => {
  const rng = createRng(cursor);
  const value = model.number1_100(rng);
  return {
    cursorBefore: cursor,
    value,
    cursorAfter: rng.cursor,
    draw: rng.draws[0],
  };
});
checkEqual(
  'model.rng',
  'rng.known_cursor_values',
  'number1_100 reads random_1_100[cursor] before advancing modulo 1000',
  rngFixtures.map(({ cursorBefore, value, cursorAfter }) => ({
    cursorBefore,
    value,
    cursorAfter,
  })),
  [
    { cursorBefore: 0, value: 39, cursorAfter: 1 },
    { cursorBefore: 45, value: 60, cursorAfter: 46 },
    { cursorBefore: 60, value: 1, cursorAfter: 61 },
    { cursorBefore: 89, value: 61, cursorAfter: 90 },
    { cursorBefore: 166, value: 53, cursorAfter: 167 },
    { cursorBefore: 999, value: 33, cursorAfter: 0 },
  ],
);

const pvxFixtures = {
  nullFirst: model.adjustPvxBalance(null, { kind: 4, level: 63 }, 1),
  nullSecond: model.adjustPvxBalance({ kind: 2, level: 40 }, null, 1),
  attackerBase4: model.adjustPvxBalance(
    { kind: 2, level: 40, runtime: { warBalanceGroupWord: 4 } },
    { kind: 4, level: 63 },
    1,
  ),
  attackerBase0x18: model.adjustPvxBalance(
    { kind: 2, level: 40, runtime: { warBalanceGroupWord: 4 } },
    { kind: 0x18, level: 63 },
    1,
  ),
  attackerBase0x16: model.adjustPvxBalance(
    { kind: 2, level: 40, runtime: { warBalanceGroupWord: 4 } },
    { kind: 0x16, level: 63 },
    1,
  ),
  warBalance: model.adjustPvxBalance(
    { kind: 2, level: 40, runtime: { warBalanceGroupWord: 4 } },
    { kind: 2, level: 63 },
    1,
  ),
  warBalanceNullRuntime: model.adjustPvxBalance(
    { kind: 2, level: 40, runtime: null },
    { kind: 2, level: 63 },
    1,
  ),
  warBalanceGroupUnderflowClamped: model.adjustPvxBalance(
    { kind: 2, level: 40, runtime: { warBalanceGroupWord: 0 } },
    { kind: 2, level: 63 },
    1,
  ),
  defaultOtherKinds: model.adjustPvxBalance(
    { kind: 2, level: 40 },
    { kind: 8, level: 63 },
    1,
  ),
};
checkEqual(
  'model.pvx',
  'pvx.adjust_balance_branches',
  'adjust_pvx_balance returns 0 on null, strength_mod for base 2-vs-{4,16,18}, war_balance_mod for 2-vs-2 with group word clamp, else 100',
  pvxFixtures,
  {
    nullFirst: 0,
    nullSecond: 0,
    attackerBase4: 90,
    attackerBase0x18: 90,
    attackerBase0x16: 90,
    warBalance: 80,
    warBalanceNullRuntime: 0,
    warBalanceGroupUnderflowClamped: 80,
    defaultOtherKinds: 100,
  },
);

function createBattleCastScenario(overrides = {}) {
  const rng = overrides.rng ?? createRng(0);
  const queue = overrides.queue ?? createOutputQueue();
  const attackerKind = overrides.attackerKind ?? 4;
  const attackerLevel = overrides.attackerLevel ?? 63;
  const victimLevel = overrides.victimLevel ?? 40;
  const defenderSkill21 = overrides.defenderSkill21 ?? 8;
  const battleCastClass = overrides.battleCastClass ?? 4;
  const battleCastStatRow = overrides.battleCastStatRow ?? 70;
  const warBalanceGroupWord = overrides.warBalanceGroupWord ?? 4;
  const partStyle = overrides.partStyle ?? 1;
  const attacker = {
    id: 1,
    kind: attackerKind,
    level: attackerLevel,
    cast: null,
    growthMarker: 17,
  };
  const part = { artId: 0x4242, style: partStyle };
  const cast = {
    ch: attacker,
    part,
    timeid: overrides.castTimeId ?? 0,
    bstatus: overrides.bstatus ?? 2,
  };
  const victim = {
    id: 2,
    kind: 2,
    level: victimLevel,
    battleCastSkill21: defenderSkill21,
    battleCastClass,
    battleCastStatRow,
    runtime: {
      holder: { value: 0x5151, visibility: {} },
      warBalanceGroupWord,
    },
    cast,
    growthMarker: 23,
    statusMarker: 31,
  };
  attacker.cast = cast;
  if (overrides.castNull) {
    attacker.cast = null;
    victim.cast = null;
  }
  if (overrides.activeZero) cast.bstatus = 0;
  if (overrides.activeZero && victim.cast !== null) attacker.cast = cast;
  if (overrides.attackerNull) {
    cast.ch = null;
    attacker.cast = null;
  }
  if (overrides.partNull) cast.part = null;
  if (overrides.victimNull) {
    return {
      attacker: overrides.attackerNull ? null : attacker,
      victim: null,
      rng,
      queue,
      attackerSkillIndex: overrides.attackerSkillIndex ?? 9,
      timecode: overrides.timecode ?? 0x1234,
    };
  }
  if (overrides.sameObject) {
    return {
      attacker: victim,
      victim,
      rng,
      queue,
      attackerSkillIndex: overrides.attackerSkillIndex ?? 9,
      timecode: overrides.timecode ?? 0x1234,
    };
  }
  return {
    attacker: overrides.attackerNull ? null : attacker,
    victim,
    rng,
    queue,
    attackerSkillIndex: overrides.attackerSkillIndex ?? 9,
    timecode: overrides.timecode ?? 0x1234,
  };
}

function runBattleCastScenario(overrides = {}) {
  const scenario = createBattleCastScenario(overrides);
  const result = model.spawnBattleCast(
    scenario.attacker,
    scenario.victim,
    scenario.attackerSkillIndex,
    {
      rng: scenario.rng,
      queue: scenario.queue,
      timecode: scenario.timecode,
    },
  );
  return { scenario, result };
}

const battleCastMainRun = runBattleCastScenario();
const battleCastPvx2Run = runBattleCastScenario({ attackerKind: 2 });
const battleCastNonPvxRun = runBattleCastScenario({ attackerKind: 0x18 });
const battleCastEqualityRun = runBattleCastScenario({ rng: createRng(45) });
const battleCastFailureRun = runBattleCastScenario({ rng: createRng(89) });
const battleCastLowClampRun = runBattleCastScenario({
  attackerLevel: 200,
  attackerSkillIndex: 30,
  victimLevel: 1,
  defenderSkill21: 1,
  battleCastClass: 1,
  battleCastStatRow: 1,
  rng: createRng(60),
});
const battleCastHighClampRun = runBattleCastScenario({
  attackerKind: 8,
  attackerLevel: 1,
  attackerSkillIndex: 30,
  victimLevel: 200,
  defenderSkill21: 20,
  battleCastClass: 5,
  battleCastStatRow: 255,
  rng: createRng(0),
});
const battleCastInvalidSkillRun = runBattleCastScenario({ defenderSkill21: 0 });
const battleCastVictimNullRun = runBattleCastScenario({ victimNull: true });
const battleCastSameObjectRun = runBattleCastScenario({ sameObject: true });
const battleCastCastNullRun = runBattleCastScenario({ castNull: true });
const battleCastActiveZeroRun = runBattleCastScenario({ activeZero: true });
const battleCastStyleTwoRun = runBattleCastScenario({ partStyle: 2 });
const battleCastPartNullError = captureThrown(() => runBattleCastScenario({ partNull: true }));
const battleCastAttackerNullError = captureThrown(() => runBattleCastScenario({ attackerNull: true }));
const battleCastInvalidSkillNoCasterRun = runBattleCastScenario({
  attackerNull: true,
  defenderSkill21: 0,
});

checkEqual(
  'model.battle_cast',
  'battle_cast.main_golden',
  'main PVX fixture yields attackerValue 793, defenderValue 531, strength modifier 90, raw/clamped rate 60 and roll39 success',
  {
    outcome: battleCastMainRun.result.outcome,
    success: battleCastMainRun.result.success,
    calculations: battleCastMainRun.result.calculations,
    gates: battleCastMainRun.result.gateTrace,
    before: battleCastMainRun.result.before,
    after: battleCastMainRun.result.after,
    rngDrawn: battleCastMainRun.result.rngDrawn,
  },
  {
    outcome: 'roll-success',
    success: true,
    calculations: {
      attackerSkillIndex: 9,
      attackColumn: 11,
      attackerValue: 793,
      defenderSkill21: 8,
      defenderIndexRaw: 84,
      probability: 559,
      statBonus: 95,
      defenderValue: 531,
      attackerKind: 4,
      victimKind: 2,
      pvxMode: 'strength-mod',
      rateModifier: 90,
      rawRate: 60,
      clampedRate: 60,
      roll: 39,
      successRule: 'roll<=clampedRate',
    },
    gates: [
      { gate: 'victim!=null', passed: true },
      { gate: 'attacker!=victim', passed: true },
      { gate: 'is_spawn_casting(victim)!=0', passed: true, observed: 1 },
      { gate: 'cast=[victim+0xe60]!=null', passed: true, observed: true },
      { gate: '[cast.part+0x16c]==1', passed: true, observed: 1 },
      { gate: 'get_spawn_skill(victim,0x21)>=1', passed: true, observed: 8 },
    ],
    before: {
      attackerPresent: true,
      attackerCastCleared: false,
      attackerGrowthMarker: 17,
      victimPresent: true,
      victimCastPointerPresent: true,
      victimBstatus: 2,
      victimGrowthMarker: 23,
      victimStatusMarker: 31,
      rngCursor: 0,
      rngDrawCount: 0,
      queueWriteIndex: 0,
      queueReadIndex: 0,
      queueFull: 0,
      queueRecordCount: 0,
    },
    after: {
      attackerPresent: true,
      attackerCastCleared: false,
      attackerGrowthMarker: 17,
      victimPresent: true,
      victimCastPointerPresent: true,
      victimBstatus: 2,
      victimGrowthMarker: 23,
      victimStatusMarker: 31,
      rngCursor: 1,
      rngDrawCount: 1,
      queueWriteIndex: 0,
      queueReadIndex: 0,
      queueFull: 0,
      queueRecordCount: 0,
    },
    rngDrawn: true,
  },
);

checkEqual(
  'model.battle_cast',
  'battle_cast.pvx_rates',
  '2-vs-2 uses war_balance_mod rate 53; attacker base 0x18 bypasses the caller PVX rate branch and yields default rate 66',
  {
    pvx2: battleCastPvx2Run.result.calculations,
    nonPvx: battleCastNonPvxRun.result.calculations,
  },
  {
    pvx2: {
      attackerSkillIndex: 9,
      attackColumn: 11,
      attackerValue: 793,
      defenderSkill21: 8,
      defenderIndexRaw: 84,
      probability: 559,
      statBonus: 95,
      defenderValue: 531,
      attackerKind: 2,
      victimKind: 2,
      pvxMode: 'war-balance-mod',
      rateModifier: 80,
      rawRate: 53,
      clampedRate: 53,
      roll: 39,
      successRule: 'roll<=clampedRate',
    },
    nonPvx: {
      attackerSkillIndex: 9,
      attackColumn: 11,
      attackerValue: 793,
      defenderSkill21: 8,
      defenderIndexRaw: 84,
      probability: 559,
      statBonus: 95,
      defenderValue: 531,
      attackerKind: 0x18,
      victimKind: 2,
      pvxMode: 'none-default-100',
      rateModifier: 100,
      rawRate: 66,
      clampedRate: 66,
      roll: 39,
      successRule: 'roll<=clampedRate',
    },
  },
);

checkEqual(
  'model.battle_cast',
  'battle_cast.roll_equality_and_failure_cleanup',
  'roll60 equals rate60 and succeeds; roll61 exceeds rate60 and runs bad-art, bstatus0, caster-clear cleanup',
  {
    equality: {
      success: battleCastEqualityRun.result.success,
      outcome: battleCastEqualityRun.result.outcome,
      roll: battleCastEqualityRun.result.calculations.roll,
      rate: battleCastEqualityRun.result.calculations.clampedRate,
      cleanupInvoked: battleCastEqualityRun.result.cleanupInvoked,
      rngCursor: battleCastEqualityRun.result.after.rngCursor,
    },
    failure: {
      success: battleCastFailureRun.result.success,
      outcome: battleCastFailureRun.result.outcome,
      roll: battleCastFailureRun.result.calculations.roll,
      rate: battleCastFailureRun.result.calculations.clampedRate,
      cleanupInvoked: battleCastFailureRun.result.cleanupInvoked,
      before: battleCastFailureRun.result.before,
      after: battleCastFailureRun.result.after,
      cleanupOrder: battleCastFailureRun.result.cleanup.badArt.function
        ? battleCastFailureRun.result.trace.at(-1).order
        : null,
      queued: battleCastFailureRun.scenario.queue.records.map((record) => ({
        recordAddress: record.recordAddress,
        wireFields: record.wireFields,
      })),
    },
  },
  {
    equality: {
      success: true,
      outcome: 'roll-success',
      roll: 60,
      rate: 60,
      cleanupInvoked: false,
      rngCursor: 46,
    },
    failure: {
      success: false,
      outcome: 'roll-failure-cleanup',
      roll: 61,
      rate: 60,
      cleanupInvoked: true,
      before: {
        attackerPresent: true,
        attackerCastCleared: false,
        attackerGrowthMarker: 17,
        victimPresent: true,
        victimCastPointerPresent: true,
        victimBstatus: 2,
        victimGrowthMarker: 23,
        victimStatusMarker: 31,
        rngCursor: 89,
        rngDrawCount: 0,
        queueWriteIndex: 0,
        queueReadIndex: 0,
        queueFull: 0,
        queueRecordCount: 0,
      },
      after: {
        attackerPresent: true,
        attackerCastCleared: true,
        attackerGrowthMarker: 17,
        victimPresent: true,
        victimCastPointerPresent: true,
        victimBstatus: 0,
        victimGrowthMarker: 23,
        victimStatusMarker: 31,
        rngCursor: 90,
        rngDrawCount: 1,
        queueWriteIndex: 1,
        queueReadIndex: 0,
        queueFull: 0,
        queueRecordCount: 1,
      },
      cleanupOrder: [
        'spawn_badart_hit(victim,cast.part.artId,4,cast.timeid)',
        'cast.bstatus=0',
        'if(cast.ch!=null) cast.ch.cast=null',
      ],
      queued: [
        {
          recordAddress: '0x083fd6cc',
          wireFields: {
            magic_number: 0xb38c,
            PktLen: 0x000e,
            opcode: 0x000d,
            timecode: 0x1234,
            SpawnId: 2,
            SpellId: 0x4242,
            TimeId: 0,
            Cause: 4,
            TargetId: 0,
          },
        },
      ],
    },
  },
);

checkEqual(
  'model.battle_cast',
  'battle_cast.low_and_high_rate_clamps',
  'low fixture yields defenderValue0/rawRate0/clamped1 with roll1; high fixture yields 4107/257/clamped99',
  {
    low: {
      calculations: battleCastLowClampRun.result.calculations,
      success: battleCastLowClampRun.result.success,
    },
    high: {
      calculations: battleCastHighClampRun.result.calculations,
      success: battleCastHighClampRun.result.success,
    },
  },
  {
    low: {
      calculations: {
        attackerSkillIndex: 30,
        attackColumn: 32,
        attackerValue: 2792,
        defenderSkill21: 1,
        defenderIndexRaw: 9,
        probability: 0,
        statBonus: 69,
        defenderValue: 0,
        attackerKind: 4,
        victimKind: 2,
        pvxMode: 'strength-mod',
        rateModifier: 60,
        rawRate: 0,
        clampedRate: 1,
        roll: 1,
        successRule: 'roll<=clampedRate',
      },
      success: true,
    },
    high: {
      calculations: {
        attackerSkillIndex: 30,
        attackColumn: 32,
        attackerValue: 1596,
        defenderSkill21: 20,
        defenderIndexRaw: 260,
        probability: 2162,
        statBonus: 190,
        defenderValue: 4107,
        attackerKind: 8,
        victimKind: 2,
        pvxMode: 'none-default-100',
        rateModifier: 100,
        rawRate: 257,
        clampedRate: 99,
        roll: 39,
        successRule: 'roll<=clampedRate',
      },
      success: true,
    },
  },
);

checkEqual(
  'model.battle_cast',
  'battle_cast.invalid_skill_cleanup_without_rng',
  'defender skill below 1 performs ordered cleanup without calling number1_100',
  {
    outcome: battleCastInvalidSkillRun.result.outcome,
    success: battleCastInvalidSkillRun.result.success,
    cleanupInvoked: battleCastInvalidSkillRun.result.cleanupInvoked,
    rngDrawn: battleCastInvalidSkillRun.result.rngDrawn,
    before: battleCastInvalidSkillRun.result.before,
    after: battleCastInvalidSkillRun.result.after,
    lastGate: battleCastInvalidSkillRun.result.gateTrace.at(-1),
    queueFields: battleCastInvalidSkillRun.scenario.queue.records.map(
      (record) => record.wireFields,
    ),
  },
  {
    outcome: 'invalid-defender-skill-cleanup',
    success: false,
    cleanupInvoked: true,
    rngDrawn: false,
    before: {
      attackerPresent: true,
      attackerCastCleared: false,
      attackerGrowthMarker: 17,
      victimPresent: true,
      victimCastPointerPresent: true,
      victimBstatus: 2,
      victimGrowthMarker: 23,
      victimStatusMarker: 31,
      rngCursor: 0,
      rngDrawCount: 0,
      queueWriteIndex: 0,
      queueReadIndex: 0,
      queueFull: 0,
      queueRecordCount: 0,
    },
    after: {
      attackerPresent: true,
      attackerCastCleared: true,
      attackerGrowthMarker: 17,
      victimPresent: true,
      victimCastPointerPresent: true,
      victimBstatus: 0,
      victimGrowthMarker: 23,
      victimStatusMarker: 31,
      rngCursor: 0,
      rngDrawCount: 0,
      queueWriteIndex: 1,
      queueReadIndex: 0,
      queueFull: 0,
      queueRecordCount: 1,
    },
    lastGate: {
      gate: 'get_spawn_skill(victim,0x21)>=1',
      passed: false,
      observed: 0,
    },
    queueFields: [
      {
        magic_number: 0xb38c,
        PktLen: 0x000e,
        opcode: 0x000d,
        timecode: 0x1234,
        SpawnId: 2,
        SpellId: 0x4242,
        TimeId: 0,
        Cause: 4,
        TargetId: 0,
      },
    ],
  },
);

const battleCastEarlyGateEvidence = {
  victimNull: {
    outcome: battleCastVictimNullRun.result.outcome,
    gateTrace: battleCastVictimNullRun.result.gateTrace,
    rngDrawn: battleCastVictimNullRun.result.rngDrawn,
  },
  sameObject: {
    outcome: battleCastSameObjectRun.result.outcome,
    gateTrace: battleCastSameObjectRun.result.gateTrace,
    rngDrawn: battleCastSameObjectRun.result.rngDrawn,
  },
  castNull: {
    outcome: battleCastCastNullRun.result.outcome,
    gateTrace: battleCastCastNullRun.result.gateTrace,
    rngDrawn: battleCastCastNullRun.result.rngDrawn,
  },
  bstatusZero: {
    outcome: battleCastActiveZeroRun.result.outcome,
    gateTrace: battleCastActiveZeroRun.result.gateTrace,
    rngDrawn: battleCastActiveZeroRun.result.rngDrawn,
  },
  partStyleTwo: {
    outcome: battleCastStyleTwoRun.result.outcome,
    gateTrace: battleCastStyleTwoRun.result.gateTrace,
    rngDrawn: battleCastStyleTwoRun.result.rngDrawn,
  },
};
checkEqual(
  'model.battle_cast',
  'battle_cast.early_gate_order',
  'victim-null, same-reference, non-casting, invalid style and part-style2 gates short-circuit before RNG',
  battleCastEarlyGateEvidence,
  {
    victimNull: {
      outcome: 'victim-null',
      gateTrace: [{ gate: 'victim!=null', passed: false }],
      rngDrawn: false,
    },
    sameObject: {
      outcome: 'attacker-equals-victim',
      gateTrace: [
        { gate: 'victim!=null', passed: true },
        { gate: 'attacker!=victim', passed: false, observed: 'same-reference' },
      ],
      rngDrawn: false,
    },
    castNull: {
      outcome: 'not-casting',
      gateTrace: [
        { gate: 'victim!=null', passed: true },
        { gate: 'attacker!=victim', passed: true },
        {
          gate: 'is_spawn_casting(victim)!=0',
          passed: false,
          observed: 0,
        },
      ],
      rngDrawn: false,
    },
    bstatusZero: {
      outcome: 'not-casting',
      gateTrace: [
        { gate: 'victim!=null', passed: true },
        { gate: 'attacker!=victim', passed: true },
        {
          gate: 'is_spawn_casting(victim)!=0',
          passed: false,
          observed: 0,
        },
      ],
      rngDrawn: false,
    },
    partStyleTwo: {
      outcome: 'part-style-not-one',
      gateTrace: [
        { gate: 'victim!=null', passed: true },
        { gate: 'attacker!=victim', passed: true },
        { gate: 'is_spawn_casting(victim)!=0', passed: true, observed: 2 },
        { gate: 'cast=[victim+0xe60]!=null', passed: true, observed: true },
        { gate: '[cast.part+0x16c]==1', passed: false, observed: 2 },
      ],
      rngDrawn: false,
    },
  },
);
checkEqual(
  'model.battle_cast',
  'battle_cast.unchecked_null_boundaries',
  'active cast with null part and null attacker after valid skill raise explicit unchecked-null errors',
  {
    partNull: battleCastPartNullError,
    attackerNull: battleCastAttackerNullError,
  },
  {
    partNull: {
      threw: true,
      error: 'E125_UNCHECKED_NULL:is_spawn_casting:cast+0x24 nonzero with cast.part null',
    },
    attackerNull: {
      threw: true,
      error: 'E125_UNCHECKED_NULL:spawn_battle_cast:attacker checked only after valid defender skill',
    },
  },
);

const battleCastUncheckedBoundaryEvidence = {
  nullSpawn: captureThrown(() => model.isSpawnCasting(null)),
  attackerTableColumn: captureThrown(() =>
    runBattleCastScenario({ attackerSkillIndex: 31 })
  ),
  probabilityColumn: captureThrown(() =>
    runBattleCastScenario({ battleCastClass: 9 })
  ),
  statBonusColumnHigh: captureThrown(() =>
    model.getStatsBonusTableValue(32, 70)
  ),
  statBonusColumnNegative: captureThrown(() =>
    model.getStatsBonusTableValue(-1, 70)
  ),
};
checkEqual(
  'model.battle_cast',
  'battle_cast.unchecked_spawn_and_table_columns',
  'is_spawn_casting(null) and out-of-range table columns fail explicitly instead of reading unmodeled memory',
  battleCastUncheckedBoundaryEvidence,
  {
    nullSpawn: {
      threw: true,
      error: 'E125_UNCHECKED_NULL:is_spawn_casting:spawn argument',
    },
    attackerTableColumn: {
      threw: true,
      error:
        'E125_UNCHECKED_COLUMN:get_attack_vs_battle_cast_table_value:table=attack_vs_battle_cast,row=62,column=33',
    },
    probabilityColumn: {
      threw: true,
      error:
        'E125_UNCHECKED_COLUMN:get_battle_cast_prob_table_value:table=battle_cast_prob,row=83,column=8',
    },
    statBonusColumnHigh: {
      threw: true,
      error:
        'E125_UNCHECKED_COLUMN:get_stats_bonus_table_value:table=stat_bonus,row=69,column=32',
    },
    statBonusColumnNegative: {
      threw: true,
      error:
        'E125_UNCHECKED_COLUMN:get_stats_bonus_table_value:table=stat_bonus,row=69,column=-1',
    },
  },
);
checkEqual(
  'model.battle_cast',
  'battle_cast.invalid_skill_without_caster',
  'invalid defender skill cleans bad-art and bstatus without dereferencing a null caster pointer',
  {
    outcome: battleCastInvalidSkillNoCasterRun.result.outcome,
    success: battleCastInvalidSkillNoCasterRun.result.success,
    cleanupInvoked: battleCastInvalidSkillNoCasterRun.result.cleanupInvoked,
    rngDrawCount: battleCastInvalidSkillNoCasterRun.result.after.rngDrawCount,
    attackerPresent: battleCastInvalidSkillNoCasterRun.result.after.attackerPresent,
    casterCastCleared:
      battleCastInvalidSkillNoCasterRun.result.cleanup.casterCastCleared,
    victimBstatus: battleCastInvalidSkillNoCasterRun.result.after.victimBstatus,
    queueRecordCount:
      battleCastInvalidSkillNoCasterRun.result.after.queueRecordCount,
  },
  {
    outcome: 'invalid-defender-skill-cleanup',
    success: false,
    cleanupInvoked: true,
    rngDrawCount: 0,
    attackerPresent: false,
    casterCastCleared: false,
    victimBstatus: 0,
    queueRecordCount: 1,
  },
);

function createBadArtRuntime(holderValue = 0x5151, visibilityOffset = 18, visibilityByte = 0x80) {
  return {
    holder: {
      value: holderValue,
      visibility: { [visibilityOffset]: visibilityByte },
    },
  };
}

function runBadArtDirect({
  kind = 2,
  runtime = createBadArtRuntime(),
  position = [0, 0, 0],
  sourceId = 2,
  artId = 0x4242,
  cause = 4,
  timeId = 0,
  timecode = 0x1234,
} = {}) {
  const queue = createOutputQueue();
  const source = {
    id: sourceId,
    kind,
    position,
    runtime,
  };
  const result = model.spawnBadArtHit(
    source,
    artId,
    cause,
    timeId,
    { queue, timecode },
  );
  return { source, queue, result };
}

const badArtDirectMatrix = [
  { label: 'base2-even', kind: 2 },
  { label: 'base2-odd', kind: 3 },
  { label: 'base16-even', kind: 0x16 },
  { label: 'base16-odd', kind: 0x17 },
  { label: 'base4-even', kind: 4 },
  { label: 'base4-odd', kind: 5 },
  { label: 'base18-even', kind: 0x18 },
  { label: 'base18-odd', kind: 0x19 },
  { label: 'runtime-null', kind: 2, runtime: null },
  { label: 'holder-null', kind: 2, runtime: { holder: null } },
].map(({ label, kind, runtime }) => {
  const run = runBadArtDirect({ kind, runtime });
  const trace = run.result.trace[0];
  return {
    label,
    sourceKind: trace.sourceKind,
    kindAccepted: trace.kindAccepted,
    runtimePresent: trace.runtimePresent,
    holderPresent: trace.holderPresent,
    accepted: trace.accepted,
    enqueued: run.result.enqueued.length,
    queueRecords: run.queue.records.length,
  };
});
checkEqual(
  'model.badart',
  'badart.direct_kind_runtime_matrix',
  'direct BadArt accepts only kind bases 2/0x16 with a runtime holder; other kinds and null runtime/holder do not enqueue',
  badArtDirectMatrix,
  [
    {
      label: 'base2-even',
      sourceKind: 2,
      kindAccepted: true,
      runtimePresent: true,
      holderPresent: true,
      accepted: true,
      enqueued: 1,
      queueRecords: 1,
    },
    {
      label: 'base2-odd',
      sourceKind: 2,
      kindAccepted: true,
      runtimePresent: true,
      holderPresent: true,
      accepted: true,
      enqueued: 1,
      queueRecords: 1,
    },
    {
      label: 'base16-even',
      sourceKind: 0x16,
      kindAccepted: true,
      runtimePresent: true,
      holderPresent: true,
      accepted: true,
      enqueued: 1,
      queueRecords: 1,
    },
    {
      label: 'base16-odd',
      sourceKind: 0x16,
      kindAccepted: true,
      runtimePresent: true,
      holderPresent: true,
      accepted: true,
      enqueued: 1,
      queueRecords: 1,
    },
    {
      label: 'base4-even',
      sourceKind: 4,
      kindAccepted: false,
      runtimePresent: true,
      holderPresent: true,
      accepted: false,
      enqueued: 0,
      queueRecords: 0,
    },
    {
      label: 'base4-odd',
      sourceKind: 4,
      kindAccepted: false,
      runtimePresent: true,
      holderPresent: true,
      accepted: false,
      enqueued: 0,
      queueRecords: 0,
    },
    {
      label: 'base18-even',
      sourceKind: 0x18,
      kindAccepted: false,
      runtimePresent: true,
      holderPresent: true,
      accepted: false,
      enqueued: 0,
      queueRecords: 0,
    },
    {
      label: 'base18-odd',
      sourceKind: 0x18,
      kindAccepted: false,
      runtimePresent: true,
      holderPresent: true,
      accepted: false,
      enqueued: 0,
      queueRecords: 0,
    },
    {
      label: 'runtime-null',
      sourceKind: 2,
      kindAccepted: true,
      runtimePresent: false,
      holderPresent: false,
      accepted: false,
      enqueued: 0,
      queueRecords: 0,
    },
    {
      label: 'holder-null',
      sourceKind: 2,
      kindAccepted: true,
      runtimePresent: true,
      holderPresent: false,
      accepted: false,
      enqueued: 0,
      queueRecords: 0,
    },
  ],
);

const badArtDirectGoldenRun = runBadArtDirect({
  position: [9000, -9000, 9000],
});
checkEqual(
  'model.badart',
  'badart.direct_golden_payload_and_far_distance_bypass',
  'direct BadArt bypasses position/distance, emits uninitialized first 8 bytes plus 5 little-endian fields, and records 22 B prefix at queue slot 0',
  {
    function: badArtDirectGoldenRun.result.function,
    mode: badArtDirectGoldenRun.result.mode,
    thresholdAddress: badArtDirectGoldenRun.result.thresholdAddress,
    payloadInitialHeaderBytes:
      badArtDirectGoldenRun.result.payloadInitialHeaderBytes,
    payloadInitialHex: badArtDirectGoldenRun.result.payloadInitialHex,
    trace: badArtDirectGoldenRun.result.trace,
    enqueued: badArtDirectGoldenRun.result.enqueued.map((entry) => ({
      recordAddress: entry.record.recordAddress,
      holderValue: entry.record.holderValue,
      packetHex: entry.record.packetHex,
      recordPrefixHex: entry.record.recordPrefixHex,
      wireFields: entry.record.wireFields,
    })),
  },
  {
    function: 'spawn_badart_hit',
    mode: 'direct',
    thresholdAddress: null,
    payloadInitialHeaderBytes: [null, null, null, null, null, null, null, null],
    payloadInitialHex: '????????????????02004242000004000000',
    trace: [
      {
        mode: 'direct',
        sourceKind: 2,
        kindAccepted: true,
        runtimePresent: true,
        holderPresent: true,
        accepted: true,
      },
    ],
    enqueued: [
      {
        recordAddress: '0x083fd6cc',
        holderValue: 0x5151,
        packetHex: '8cb30e000d00341202004242000004000000',
        recordPrefixHex:
          '515100008cb30e000d00341202004242000004000000',
        wireFields: {
          magic_number: 0xb38c,
          PktLen: 0x000e,
          opcode: 0x000d,
          timecode: 0x1234,
          SpawnId: 2,
          SpellId: 0x4242,
          TimeId: 0,
          Cause: 4,
          TargetId: 0,
        },
      },
    ],
  },
);

function runBadArtNeighbor({
  neighborKind = 2,
  neighborId = 10,
  position = [400, 0, 0],
  runtime = undefined,
  visibilityByte = 0x80,
  holderValue = 0x6101,
  sourceId = 3,
  artId = 0x4242,
  cause = 4,
  timeId = 7,
  timecode = 0x1234,
} = {}) {
  const visibilityOffset = 0x10 + (sourceId - 1);
  const resolvedRuntime =
    runtime === undefined
      ? createBadArtRuntime(holderValue, visibilityOffset, visibilityByte)
      : runtime;
  const queue = createOutputQueue();
  const source = {
    id: sourceId,
    kind: 4,
    position: [0, 0, 0],
    runtime: createBadArtRuntime(0x9999, visibilityOffset, 0),
    neighbors: [
      {
        id: neighborId,
        kind: neighborKind,
        position,
        runtime: resolvedRuntime,
      },
    ],
  };
  const result = model.spawnBadArtHit(
    source,
    artId,
    cause,
    timeId,
    { queue, timecode },
  );
  return { source, queue, result };
}

const badArtNeighborKindMatrix = [
  2,
  3,
  0x16,
  0x17,
  4,
  5,
  0x18,
  0x19,
].map((rawKind) => {
  const run = runBadArtNeighbor({ neighborKind: rawKind });
  const trace = run.result.trace[0];
  return {
    rawKind,
    neighborKind: trace.neighborKind,
    kindAccepted: trace.kindAccepted,
    accepted: trace.accepted,
    reason: trace.reason,
    queueRecords: run.queue.records.length,
  };
});
checkEqual(
  'model.badart',
  'badart.neighbor_kind_matrix',
  'neighbor BadArt accepts kind bases 2/0x16, rejects bases 4/0x18, and enqueues only accepted neighbors',
  badArtNeighborKindMatrix,
  [
    { rawKind: 2, neighborKind: 2, kindAccepted: true, accepted: true, reason: 'accepted', queueRecords: 1 },
    { rawKind: 3, neighborKind: 2, kindAccepted: true, accepted: true, reason: 'accepted', queueRecords: 1 },
    { rawKind: 0x16, neighborKind: 0x16, kindAccepted: true, accepted: true, reason: 'accepted', queueRecords: 1 },
    { rawKind: 0x17, neighborKind: 0x16, kindAccepted: true, accepted: true, reason: 'accepted', queueRecords: 1 },
    { rawKind: 4, neighborKind: 4, kindAccepted: false, accepted: false, reason: 'neighbor-kind', queueRecords: 0 },
    { rawKind: 5, neighborKind: 4, kindAccepted: false, accepted: false, reason: 'neighbor-kind', queueRecords: 0 },
    { rawKind: 0x18, neighborKind: 0x18, kindAccepted: false, accepted: false, reason: 'neighbor-kind', queueRecords: 0 },
    { rawKind: 0x19, neighborKind: 0x18, kindAccepted: false, accepted: false, reason: 'neighbor-kind', queueRecords: 0 },
  ],
);

const badArtNeighborDistanceCases = {
  exact: runBadArtNeighbor({ position: [400, 0, 0] }),
  over: runBadArtNeighbor({ position: [401, 0, 0] }),
  nan: runBadArtNeighbor({ position: [Number.NaN, 0, 0] }),
  runtimeNull: runBadArtNeighbor({ runtime: null }),
  holderNull: runBadArtNeighbor({ runtime: { holder: null } }),
};
checkEqual(
  'model.badart',
  'badart.neighbor_distance_runtime_holder_matrix',
  'neighbor distance accepts exactly 160000, rejects 160801/NaN, and rejects null runtime or holder after distance passes',
  Object.fromEntries(
    Object.entries(badArtNeighborDistanceCases).map(([key, run]) => {
      const trace = run.result.trace[0];
      return [
        key,
        {
          distanceSquared: trace.distanceSquared,
          withinThreshold: trace.withinThreshold,
          runtimePresent: trace.runtimePresent,
          holderPresent: trace.holderPresent,
          accepted: trace.accepted,
          reason: trace.reason,
          queueRecords: run.queue.records.length,
        },
      ];
    }),
  ),
  {
    exact: {
      distanceSquared: 160000,
      withinThreshold: true,
      runtimePresent: true,
      holderPresent: true,
      accepted: true,
      reason: 'accepted',
      queueRecords: 1,
    },
    over: {
      distanceSquared: 160801,
      withinThreshold: false,
      runtimePresent: undefined,
      holderPresent: undefined,
      accepted: false,
      reason: 'distance',
      queueRecords: 0,
    },
    nan: {
      distanceSquared: 'NaN',
      withinThreshold: false,
      runtimePresent: undefined,
      holderPresent: undefined,
      accepted: false,
      reason: 'distance',
      queueRecords: 0,
    },
    runtimeNull: {
      distanceSquared: 160000,
      withinThreshold: true,
      runtimePresent: false,
      holderPresent: false,
      accepted: false,
      reason: 'runtime-null',
      queueRecords: 0,
    },
    holderNull: {
      distanceSquared: 160000,
      withinThreshold: true,
      runtimePresent: true,
      holderPresent: false,
      accepted: false,
      reason: 'holder-null',
      queueRecords: 0,
    },
  },
);

const badArtVisibilityMatrix = [0x00, 0x04, 0x84, 0x80].map(
  (visibilityByte) => {
    const run = runBadArtNeighbor({ visibilityByte });
    const trace = run.result.trace[0];
    return {
      visibilityByte,
      visibilityOffset: trace.visibilityOffset,
      visibleBit: trace.visibleBit,
      blockedBit: trace.blockedBit,
      accepted: trace.accepted,
      reason: trace.reason,
      queueRecords: run.queue.records.length,
    };
  },
);
checkEqual(
  'model.badart',
  'badart.neighbor_visibility_bit_matrix',
  'neighbor visibility uses holder+0x10+(source.id-1), requires 0x80 set and 0x04 clear, and enqueues only 0x80',
  badArtVisibilityMatrix,
  [
    {
      visibilityByte: 0x00,
      visibilityOffset: 18,
      visibleBit: false,
      blockedBit: false,
      accepted: false,
      reason: 'visibility',
      queueRecords: 0,
    },
    {
      visibilityByte: 0x04,
      visibilityOffset: 18,
      visibleBit: false,
      blockedBit: true,
      accepted: false,
      reason: 'visibility',
      queueRecords: 0,
    },
    {
      visibilityByte: 0x84,
      visibilityOffset: 18,
      visibleBit: true,
      blockedBit: true,
      accepted: false,
      reason: 'visibility',
      queueRecords: 0,
    },
    {
      visibilityByte: 0x80,
      visibilityOffset: 18,
      visibleBit: true,
      blockedBit: false,
      accepted: true,
      reason: 'accepted',
      queueRecords: 1,
    },
  ],
);

checkEqual(
  'model.badart',
  'badart.neighbor_golden_payload_threshold_and_slot',
  'accepted neighbor emits source id3 at visibility offset 0x12, uses threshold 0x0814ed84, target0, and queue slot0',
  {
    mode: badArtNeighborDistanceCases.exact.result.mode,
    thresholdAddress:
      badArtNeighborDistanceCases.exact.result.thresholdAddress,
    payloadInitialHex:
      badArtNeighborDistanceCases.exact.result.payloadInitialHex,
    trace: badArtNeighborDistanceCases.exact.result.trace,
    record: {
      recordAddress:
        badArtNeighborDistanceCases.exact.result.enqueued[0].record
          .recordAddress,
      packetHex:
        badArtNeighborDistanceCases.exact.result.enqueued[0].record.packetHex,
      wireFields:
        badArtNeighborDistanceCases.exact.result.enqueued[0].record.wireFields,
    },
  },
  {
    mode: 'neighbor',
    thresholdAddress: '0x0814ed84',
    payloadInitialHex: '????????????????03004242070004000000',
    trace: [
      {
        index: 0,
        neighborId: 10,
        neighborKind: 2,
        kindAccepted: true,
        distanceSquared: 160000,
        withinThreshold: true,
        runtimePresent: true,
        holderPresent: true,
        visibilityOffset: 18,
        visibilityByte: 0x80,
        visibleBit: true,
        blockedBit: false,
        accepted: true,
        reason: 'accepted',
      },
    ],
    record: {
      recordAddress: '0x083fd6cc',
      packetHex: '8cb30e000d00341203004242070004000000',
      wireFields: {
        magic_number: 0xb38c,
        PktLen: 0x000e,
        opcode: 0x000d,
        timecode: 0x1234,
        SpawnId: 3,
        SpellId: 0x4242,
        TimeId: 7,
        Cause: 4,
        TargetId: 0,
      },
    },
  },
);

const fullResistDirectQueue = createOutputQueue();
const fullResistDirectSource = {
  id: 2,
  kind: 2,
  position: [9000, -9000, 9000],
  runtime: createBadArtRuntime(0x6202, 0x11, 0x80),
};
const fullResistDirectVictim = { id: 0x3344 };
const fullResistDirectResult = model.spawnFullResist(
  fullResistDirectSource,
  fullResistDirectVictim,
  0x7788,
  5,
  0,
  { queue: fullResistDirectQueue, timecode: 0xabcd },
);

const fullResistNeighborQueue = createOutputQueue();
const fullResistNeighborSource = {
  id: 4,
  kind: 4,
  position: [0, 0, 0],
  runtime: createBadArtRuntime(0x9999, 0x13, 0),
  neighbors: [
    {
      id: 11,
      kind: 0x17,
      position: [0, 400, 0],
      runtime: createBadArtRuntime(0x6303, 0x13, 0x80),
    },
    {
      id: 12,
      kind: 2,
      position: [0, 401, 0],
      runtime: createBadArtRuntime(0x6404, 0x13, 0x80),
    },
  ],
};
const fullResistNeighborVictim = { id: 0x4455 };
const fullResistNeighborResult = model.spawnFullResist(
  fullResistNeighborSource,
  fullResistNeighborVictim,
  0x5566,
  6,
  9,
  { queue: fullResistNeighborQueue, timecode: 0xbeef },
);

checkEqual(
  'model.full_resist',
  'full_resist.direct_and_neighbor_target_threshold_matrix',
  'FullResist uses targetId=victim.id, shared direct/neighbor dispatch, and distinct neighbor threshold address 0x0814ed88',
  {
    direct: {
      function: fullResistDirectResult.function,
      targetId: fullResistDirectResult.targetId,
      mode: fullResistDirectResult.mode,
      thresholdAddress: fullResistDirectResult.thresholdAddress,
      payloadInitialHex: fullResistDirectResult.payloadInitialHex,
      trace: fullResistDirectResult.trace,
      enqueued: fullResistDirectResult.enqueued.map((entry) => ({
        recordAddress: entry.record.recordAddress,
        packetHex: entry.record.packetHex,
        recordPrefixHex: entry.record.recordPrefixHex,
        wireFields: entry.record.wireFields,
      })),
    },
    neighbor: {
      function: fullResistNeighborResult.function,
      targetId: fullResistNeighborResult.targetId,
      mode: fullResistNeighborResult.mode,
      thresholdAddress: fullResistNeighborResult.thresholdAddress,
      payloadInitialHex: fullResistNeighborResult.payloadInitialHex,
      trace: fullResistNeighborResult.trace,
      enqueued: fullResistNeighborResult.enqueued.map((entry) => ({
        recordAddress: entry.record.recordAddress,
        packetHex: entry.record.packetHex,
        wireFields: entry.record.wireFields,
      })),
    },
  },
  {
    direct: {
      function: 'spawn_full_resist',
      targetId: 0x3344,
      mode: 'direct',
      thresholdAddress: null,
      payloadInitialHex: '????????????????02008877000005004433',
      trace: [
        {
          mode: 'direct',
          sourceKind: 2,
          kindAccepted: true,
          runtimePresent: true,
          holderPresent: true,
          accepted: true,
        },
      ],
      enqueued: [
        {
          recordAddress: '0x083fd6cc',
          packetHex: '8cb30e000d00cdab02008877000005004433',
          recordPrefixHex:
            '026200008cb30e000d00cdab02008877000005004433',
          wireFields: {
            magic_number: 0xb38c,
            PktLen: 0x000e,
            opcode: 0x000d,
            timecode: 0xabcd,
            SpawnId: 2,
            SpellId: 0x7788,
            TimeId: 0,
            Cause: 5,
            TargetId: 0x3344,
          },
        },
      ],
    },
    neighbor: {
      function: 'spawn_full_resist',
      targetId: 0x4455,
      mode: 'neighbor',
      thresholdAddress: '0x0814ed88',
      payloadInitialHex: '????????????????04006655090006005544',
      trace: [
        {
          index: 0,
          neighborId: 11,
          neighborKind: 0x16,
          kindAccepted: true,
          distanceSquared: 160000,
          withinThreshold: true,
          runtimePresent: true,
          holderPresent: true,
          visibilityOffset: 19,
          visibilityByte: 0x80,
          visibleBit: true,
          blockedBit: false,
          accepted: true,
          reason: 'accepted',
        },
        {
          index: 1,
          neighborId: 12,
          neighborKind: 2,
          kindAccepted: true,
          distanceSquared: 160801,
          withinThreshold: false,
          accepted: false,
          reason: 'distance',
        },
      ],
      enqueued: [
        {
          recordAddress: '0x083fd6cc',
          packetHex: '8cb30e000d00efbe04006655090006005544',
          wireFields: {
            magic_number: 0xb38c,
            PktLen: 0x000e,
            opcode: 0x000d,
            timecode: 0xbeef,
            SpawnId: 4,
            SpellId: 0x5566,
            TimeId: 9,
            Cause: 6,
            TargetId: 0x4455,
          },
        },
      ],
    },
  },
);

const badCastFramingQueue = createOutputQueue();
const badCastFramingPayload = model.createBadCastPayload({
  sourceId: 0x0102,
  artId: 0x0304,
  timeId: 0x0506,
  cause: 0x0708,
  targetId: 0x090a,
});
const badCastFramingFirst = model.doBadCast(
  0xa1b2c3d4,
  badCastFramingPayload,
  badCastFramingQueue,
  0x1234,
);
const badCastFramingSecond = model.doBadCast(
  0xa1b2c3d4,
  badCastFramingPayload,
  badCastFramingQueue,
  0x1234,
);
checkEqual(
  'model.output_queue',
  'dobadcast.packet_header_record_prefix_and_stride',
  'DoBadCast builds an 18 B packet, prepends a 4 B holder into a 22 B record prefix, and advances 532 B from slot0 to slot1',
  {
    payloadInitialHeaderBytes: badCastFramingPayload.slice(0, 8),
    payloadInitialHex: badCastFramingFirst.record.payloadInitialHex,
    packetHex: badCastFramingFirst.record.packetHex,
    recordPrefixHex: badCastFramingFirst.record.recordPrefixHex,
    wireFields: badCastFramingFirst.record.wireFields,
    firstRecord: {
      index: badCastFramingFirst.record.recordIndex,
      address: badCastFramingFirst.record.recordAddress,
      commit: badCastFramingFirst.commit,
    },
    secondRecord: {
      index: badCastFramingSecond.record.recordIndex,
      address: badCastFramingSecond.record.recordAddress,
      commit: badCastFramingSecond.commit,
    },
    addressDelta: Number.parseInt(
      badCastFramingSecond.record.recordAddress,
      16,
    ) - Number.parseInt(badCastFramingFirst.record.recordAddress, 16),
    finalQueueState: {
      writeIndex: badCastFramingQueue.writeIndex,
      readIndex: badCastFramingQueue.readIndex,
      full: badCastFramingQueue.full,
      recordCount: badCastFramingQueue.records.length,
    },
  },
  {
    payloadInitialHeaderBytes: [null, null, null, null, null, null, null, null],
    payloadInitialHex: '????????????????02010403060508070a09',
    packetHex: '8cb30e000d00341202010403060508070a09',
    recordPrefixHex:
      'd4c3b2a18cb30e000d00341202010403060508070a09',
    wireFields: {
      magic_number: 0xb38c,
      PktLen: 0x000e,
      opcode: 0x000d,
      timecode: 0x1234,
      SpawnId: 0x0102,
      SpellId: 0x0304,
      TimeId: 0x0506,
      Cause: 0x0708,
      TargetId: 0x090a,
    },
    firstRecord: {
      index: 0,
      address: '0x083fd6cc',
      commit: {
        function: 'commit_addto_queue',
        before: { readIndex: 0, writeIndex: 0, full: 0 },
        after: { readIndex: 0, writeIndex: 1, full: 0 },
        capacity: 150000,
        wrapped: false,
        fullReached: false,
        droppedOldest: false,
      },
    },
    secondRecord: {
      index: 1,
      address: '0x083fd8e0',
      commit: {
        function: 'commit_addto_queue',
        before: { readIndex: 0, writeIndex: 1, full: 0 },
        after: { readIndex: 0, writeIndex: 2, full: 0 },
        capacity: 150000,
        wrapped: false,
        fullReached: false,
        droppedOldest: false,
      },
    },
    addressDelta: 532,
    finalQueueState: {
      writeIndex: 2,
      readIndex: 0,
      full: 0,
      recordCount: 2,
    },
  },
);

const wrapQueue = createOutputQueue({
  writeIndex: 149999,
  readIndex: 0,
  full: 0,
});
const wrapCommit = model.commitAddToQueue(wrapQueue);
const fullQueue = createOutputQueue({
  writeIndex: 0,
  readIndex: 0,
  full: 1,
});
const fullCommit = model.commitAddToQueue(fullQueue);
const nullCommitError = captureThrown(() => model.commitAddToQueue(null));
const nullDoBadCastError = captureThrown(() =>
  model.doBadCast(0, badCastFramingPayload, null, 0x1234)
);
checkEqual(
  'model.output_queue',
  'queue.capacity_wrap_full_drop_and_unchecked_null',
  '150000-slot queue wraps 149999->0 and marks full, full commit advances read to catch write, and null queue pointers fail explicitly',
  {
    constants: {
      queueBase: MODEL_CONSTANTS.outputQueueBase,
      writeIndexAddress: MODEL_CONSTANTS.outputQueueWriteIndexAddress,
      fullAddress: MODEL_CONSTANTS.outputQueueFullAddress,
      recordBase: MODEL_CONSTANTS.outputQueueRecordBase,
      stride: MODEL_CONSTANTS.outputQueueRecordStride,
      capacity: MODEL_CONSTANTS.outputQueueCapacity,
      recordHeaderBytes: MODEL_CONSTANTS.badCastRecordHeaderBytes,
      packetBytes: MODEL_CONSTANTS.badCastPacketBytes,
      pulseTimecodeAddress: MODEL_CONSTANTS.pulseTimecodeAddress,
    },
    wrapCommit,
    wrapCommitCount: wrapQueue.commitEvents.length,
    fullCommit,
    fullCommitCount: fullQueue.commitEvents.length,
    nullCommitError,
    nullDoBadCastError,
  },
  {
    constants: {
      queueBase: 0x083fd6c0,
      writeIndexAddress: 0x083fd6c4,
      fullAddress: 0x083fd6c8,
      recordBase: 0x083fd6cc,
      stride: 532,
      capacity: 150000,
      recordHeaderBytes: 22,
      packetBytes: 18,
      pulseTimecodeAddress: 0x083e982c,
    },
    wrapCommit: {
      function: 'commit_addto_queue',
      before: { readIndex: 0, writeIndex: 149999, full: 0 },
      after: { readIndex: 0, writeIndex: 0, full: 1 },
      capacity: 150000,
      wrapped: true,
      fullReached: true,
      droppedOldest: false,
    },
    wrapCommitCount: 1,
    fullCommit: {
      function: 'commit_addto_queue',
      before: { readIndex: 0, writeIndex: 0, full: 1 },
      after: { readIndex: 1, writeIndex: 1, full: 1 },
      capacity: 150000,
      wrapped: false,
      fullReached: false,
      droppedOldest: true,
    },
    fullCommitCount: 1,
    nullCommitError: {
      threw: true,
      error: 'E125_UNCHECKED_NULL:commit_addto_queue:queue argument',
    },
    nullDoBadCastError: {
      threw: true,
      error: 'E125_UNCHECKED_NULL:DoBadCast:output_queue pointer',
    },
  },
);

const assertionSummaryBeforeEvidence = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
if (
  assertionSummaryBeforeEvidence.failed !== 0
  || assertionSummaryBeforeEvidence.uniqueIds !== assertionSummaryBeforeEvidence.total
) {
  throw new Error(
    `pre-evidence assertion failure: ${JSON.stringify(
      {
        summary: assertionSummaryBeforeEvidence,
        failures: assertions.filter((entry) => !entry.pass),
      },
      null,
      2,
    )}`,
  );
}

const readonlyBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  networkAccess: false,
  sshAccess: false,
  dbAccess: false,
  vmOrGuiInvocation: false,
  serviceStartStop: false,
  injectionOrCapture: false,
  originalCodeExecution: false,
  syntheticExecution: false,
  productCodeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读核验 canonical zoned ELF32、7 张 zoned TSV、E84/E117/E120 冻结证据与脚本内确定性模型；未执行原始代码，未启动客户端/服务，未联网/SSH/DB/VM/GUI，未抓包/写库，未修改产品代码、共享路线图/记分卡或 Git。',
};

const scope = {
  evidenceId: ROUND.evidenceId,
  title:
    'spawn_battle_cast internals, BadArt/FullResist dispatch, DoBadCast framing, and output queue static closure',
  strategy:
    'Byte-verified ELF32/i386 spans, anchors, tables, dynamic call scans, STABS layouts, and deterministic in-script models; no original function or client/server code is executed.',
  functionSpans: functionEvidence.map((entry) => entry.name),
  canonicalTables: tableEvidence.map((entry) => entry.id),
  frozenDependencies: dependencyEvidence.map((entry) => entry.id),
  mainClaimAreas: [
    'spawn_battle_cast full 765 B control flow, 8 direct callers, 11-call internal graph, and early gates',
    'attackerSkillIndex versus defender 0x21 skill separation plus attack/probability/stat formulas and clamps',
    'PVX strength/war modifiers, 1..99 rate clamp, one RNG draw per valid defender skill, roll<=rate',
    'shared invalid-skill and roll-failure cleanup order with caster-null handling',
    'spawn_badart_hit and spawn_full_resist direct/neighbor dispatch, payload fields, thresholds, visibility and distance rules',
    'DoBadCast 18 B packet/22 B record framing, 532 B record stride, 150000-slot queue, wrap, full and drop-oldest index rules',
    'STABS ArtTag/castTag/t_BadCast layouts and duplicate get_spawn_distance2 disambiguation',
    'E84/E117/E120 frozen evidence preservation and E120-R08 function-internal static closure without runtime promotion',
    'deterministic five-file artifact readback with strict shape, symlink and unexpected-entry rejection',
  ],
  explicitNonClaims: [
    'No runtime execution, live capture, service start/stop, database/network/SSH/GUI/VM access, or original-code replay.',
    'No claim of bit-exact x87 80-bit behavior for every near-integer input.',
    'No claim that live cast/skill/runtime records match the abstract model fields without replay.',
    'No claim that global RNG/queue concurrency, packet consumer behavior, neighbor-list generation, or FullResist reachability is resolved.',
    'No shared route/scorecard/issue/product/Git mutation and no promotion from B-partial.',
  ],
};

const evidenceBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  originalCodeReplay: false,
  syntheticExecution: false,
  summary:
    'Byte/table/STABS/control-flow verification plus deterministic in-script models; no original code execution, live capture, DB/network access, or product/shared-index/Git mutation.',
};

const routeStatusProposals = [
  {
    route: 'RR-11-U05',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'spawn_battle_cast gates, dual skill inputs, table formulas, PVX rate branches, RNG boundary, cleanup order, and 11-call internals are statically closed; x87 precision, live cast/skill state, downstream side effects, and E120-R08 runtime consequences remain blocked.',
  },
  {
    route: 'RR-11-U06',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'BadArt/FullResist payload/dispatch, neighbor distance/visibility, DoBadCast framing, and output-queue wrap/full behavior are statically anchored; global RNG/queue concurrency, packet consumer semantics, neighbor generation, and FullResist reachability remain blocked.',
  },
];

const routeContract = {
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  primaryRoutes: ROUND.primaryRoutes,
  relatedRoutes: ROUND.relatedRoutes,
  proposalOnly: true,
  statusProposal: {
    from: 'B-partial',
    to: 'B-partial',
    reason:
      'spawn_battle_cast 的内部闸门、双技能输入、概率公式、PVX/随机/清理与 BadArt/FullResist/DoBadCast/output_queue 静态合同已闭合；x87 精度、运行态 cast/skill 字段、全局 RNG/队列并发与消费者、邻居语义、FullResist 可达性及 E120-R08 下游运行态后果仍 blocked。',
  },
  routeStatusProposals,
  relatedRoutesUnchanged: ROUND.relatedRoutes,
  relatedRoutesNote:
    'RR-09-U04, RR-09-U06, and RR-16-U06 are listed only for upstream dependency or downstream consumer context; E125 makes no status proposal for them and writes no shared roadmap/scorecard. E120-R08 remains blocked even though the 765 B function-internal call graph is now closed.',
};

const dependencyCrossChecks = {
  e84: {
    summary: {
      total: e84Evidence.summary.total,
      passed: e84Evidence.summary.passed,
      failed: e84Evidence.summary.failed,
    },
    residualsRetained: e84ResidualChecks,
    identityMatched:
      dependencyEvidence.find((entry) => entry.id === 'e84_evidence')?.matched ?? false,
    boundaryNote:
      'E84 frozen evidence remains byte-identical and retains craft, skill-map, skill_bonus(row=33), and defender_protect_evade residual strings.',
  },
  e117: {
    staticOnly: e117Evidence.staticOnly,
    runtimeClaim: e117Evidence.runtimeClaim,
    runtimeProbeStatus: e117Evidence.runtimeProbe?.status ?? null,
    passedAssertions: e117Evidence.summary.passedAssertions,
    failedAssertions: e117Evidence.summary.failedAssertions,
    identityMatched:
      dependencyEvidence.find((entry) => entry.id === 'e117_evidence')?.matched ?? false,
    boundaryNote:
      'E117 remains staticOnly=true/runtimeClaim=false with its runtime probe blocked and 142/142 assertions.',
  },
  e120: {
    summary: {
      assertionCount: e120Evidence.summary.assertionCount,
      passedAssertions: e120Evidence.summary.passedAssertions,
      failedAssertionCount: e120Evidence.summary.failedAssertionCount,
      uniqueAssertionIds: e120Evidence.summary.uniqueAssertionIds,
    },
    e120R08: e120BattleCastResidual,
    callsiteCheck: {
      e120MeleeCallers,
      e120SpawnBattleCastCallers: e120BattleCastCallScan?.callers ?? [],
      e125SpawnBattleCastCallers: directCallScan.spawn_battle_cast.callers,
      callsiteMatch: e120CallsiteMatch,
    },
    identityMatched:
      dependencyEvidence.find((entry) => entry.id === 'e120_evidence')?.matched ?? false,
    evidenceUnchanged:
      dependencyEvidence.find((entry) => entry.id === 'e120_evidence')?.sha256 ===
        DEPENDENCY_SPECS.find((entry) => entry.id === 'e120_evidence').sha256,
    boundaryNote:
      'E120 evidence is preserved byte-for-byte; E125 closes spawn_battle_cast function-internal statics and keeps E120-R08 status blocked for runtime consequences.',
  },
};

const findings = [
  {
    id: 'E125-F01',
    area: 'spawn-battle-cast-control-flow',
    grade: 'A',
    statement:
      'spawn_battle_cast at 0x080c262c is 765 B with 8 direct callers; its span contains 15 raw E8 bytes, of which 4 are embedded immediates and exactly 11 resolve inside the executable segment to expected direct rel32 calls. Early gates cover victim null, same reference, is_spawn_casting(victim), cast pointer/style, and defender skill 0x21>=1.',
    evidence: [
      'span.spawn_battle_cast',
      'call_scan.spawn_battle_cast',
      'call_graph.spawn_battle_cast_internal_11',
      'battle_cast.early_gate_order',
    ],
  },
  {
    id: 'E125-F02',
    area: 'dual-skill-inputs-and-formulas',
    grade: 'A',
    statement:
      'The third binary argument is attackerSkillIndex and selects attack_vs_battle_cast column attackerSkillIndex+2 with attacker.level clamped 1..200; defender 0x21 comes from get_spawn_skill(victim,0x21) and yields defenderIndexRaw=trunc((skill*16+victim.level+1)/2). Probability uses class column and clamped row 1..200; stat_bonus uses column 28 and clamped row 1..255; defenderValue=trunc(0.009999999776482582*f32(prob*stat)).',
    evidence: [
      'anchor.battle_attack_table',
      'anchor.battle_def_index',
      'anchor.battle_prob_stat',
      'anchor.battle_def_val',
      'stabs.casttag_layout',
      'getter.attack_and_probability_row_clamps',
      'getter.stats_and_random_row_clamps',
      'battle_cast.main_golden',
    ],
  },
  {
    id: 'E125-F03',
    area: 'pvx-rate-and-random-roll',
    grade: 'A',
    statement:
      'Caller-side PVX rate branching applies adjust_pvx_balance(victim,attacker,1) only for attacker kind base 4 versus victim base 2 and attacker base 2 versus victim base 2; all other attacker kinds use 100. Raw rate is truncated modifier*defenderValue/attackerValue, clamped 1..99; number1_100 is drawn once for every valid defender skill and success is roll<=clampedRate.',
    evidence: [
      'anchor.battle_pvx_branch1',
      'anchor.battle_pvx_branch2',
      'anchor.battle_rate_clamp',
      'anchor.battle_roll_compare',
      'pvx.adjust_balance_branches',
      'rng.known_cursor_values',
      'battle_cast.pvx_rates',
      'battle_cast.low_and_high_rate_clamps',
      'battle_cast.roll_equality_and_failure_cleanup',
    ],
  },
  {
    id: 'E125-F04',
    area: 'cast-cleanup',
    grade: 'A',
    statement:
      'Defender skill below 1 and roll>clampedRate share the same ordered cleanup: spawn_badart_hit(victim,cast.part.artId,4,cast.timeid), cast.bstatus=0, then clear cast.ch.cast only when cast.ch is nonnull. Invalid defender skill performs cleanup without any RNG draw; roll failure consumes one RNG draw.',
    evidence: [
      'anchor.battle_invalid_cleanup',
      'anchor.battle_fail_cleanup',
      'battle_cast.invalid_skill_cleanup_without_rng',
      'battle_cast.invalid_skill_without_caster',
      'battle_cast.roll_equality_and_failure_cleanup',
    ],
  },
  {
    id: 'E125-F05',
    area: 'badart-dispatch-and-neighbor-rules',
    grade: 'A',
    statement:
      'spawn_badart_hit builds an 18 B payload with uninitialized bytes 0..7 and fields sourceId+8, artId+10, timeId+12, cause+14, targetId+16=0. Direct timeId=0 accepts only kind bases 2/0x16 with a runtime holder and skips distance/visibility. Neighbor mode requires accepted neighbor kind, distanceSquared<=160000.0f at 0x0814ed84, nonnull runtime/holder, holder+0x10+(source.id-1) bit 0x80 set and 0x04 clear. The actual target is get_spawn_distance2 at 0x080a6108; duplicate 0x080b8184 has three unrelated callers.',
    evidence: [
      'anchor.badart_payload',
      'anchor.badart_threshold',
      'anchor.badart_visibility',
      'badart.direct_kind_runtime_matrix',
      'badart.direct_golden_payload_and_far_distance_bypass',
      'badart.neighbor_kind_matrix',
      'badart.neighbor_distance_runtime_holder_matrix',
      'badart.neighbor_visibility_bit_matrix',
      'badart.neighbor_golden_payload_threshold_and_slot',
      'call_scan.get_spawn_distance2',
      'call_scan.get_spawn_distance2_duplicate',
    ],
  },
  {
    id: 'E125-F06',
    area: 'full-resist-disambiguation',
    grade: 'A',
    statement:
      'spawn_full_resist shares BadArt payload/dispatch structure but writes victim.id into TargetId and uses the distinct 160000.0f threshold address 0x0814ed88. Its direct-call set is empty, while DoBadCast is called four times across spawn_badart_hit and spawn_full_resist.',
    evidence: [
      'anchor.fullresist_target',
      'anchor.fullresist_threshold',
      'call_scan.spawn_full_resist',
      'call_scan.DoBadCast',
      'full_resist.direct_and_neighbor_target_threshold_matrix',
    ],
  },
  {
    id: 'E125-F07',
    area: 'dobadcast-framing-and-output-queue',
    grade: 'A',
    statement:
      'DoBadCast copies 18 payload bytes to a 22 B record prefix after a 4 B holder, overwrites packet bytes 0..7 with magic 0xb38c, PktLen 0x000e, opcode 0x000d, and pulse timecode, and stores records at 0x083fd6cc + 532*index in a 150000-slot ring. commit_addto_queue advances write modulo 150000, sets full when write catches read, and on an already-full queue advances read to the new write index.',
    evidence: [
      'anchor.dobadcast_stride',
      'anchor.dobadcast_header',
      'stabs.badcast_layout',
      'dobadcast.packet_header_record_prefix_and_stride',
      'queue.capacity_wrap_full_drop_and_unchecked_null',
    ],
  },
  {
    id: 'E125-F08',
    area: 'e120-r08-static-closure-and-dependencies',
    grade: 'A',
    statement:
      'The 765 B spawn_battle_cast span calls only mcount, is_spawn_casting, get_spawn_skill, spawn_badart_hit, three table getters, adjust_pvx_balance, and number1_100; it contains no direct growth/XP/status mutation. E125 matches E120 direct callers and primary/secondary melee callsites 0x080ba738/0x080ba78b while preserving E84/E117/E120 evidence byte-for-byte; E120-R08 remains blocked for downstream/runtime consequences.',
    evidence: [
      'call_graph.spawn_battle_cast_internal_11',
      'crosscheck.e84_frozen',
      'crosscheck.e117_frozen',
      'crosscheck.e120_frozen_and_callsites',
      'dependency.e120_evidence.identity',
    ],
  },
];

const corrections = [
  {
    id: 'E125-C01',
    topic: 'attacker skill argument versus defender 0x21 skill',
    corrected:
      'The third spawn_battle_cast argument is not the defender skill. It is the resolved attackerSkillIndex used as column attackerSkillIndex+2 of attack_vs_battle_cast; the defender gate and defender index independently use get_spawn_skill(victim,0x21).',
    evidence: [
      'anchor.battle_attack_table',
      'anchor.battle_skill_gate',
      'battle_cast.main_golden',
    ],
  },
  {
    id: 'E125-C02',
    topic: 'row clamps and f32 calculation order',
    corrected:
      'attack_vs_battle_cast and battle_cast_prob clamp only their row argument to 1..200; stat_bonus clamps row to 1..255; class-1 and stat-row-0 columns are direct and unchecked. The f32 product prob*stat is formed before multiplication by the stored 0.009999999776482582 constant and truncation toward zero, not by integer percentage division.',
    evidence: [
      'getter.attack_and_probability_row_clamps',
      'getter.stats_and_random_row_clamps',
      'anchor.battle_def_val',
      'battle_cast.unchecked_spawn_and_table_columns',
    ],
  },
  {
    id: 'E125-C03',
    topic: 'rate clamp, equality and RNG draw count',
    corrected:
      'The final success rate is clamped to 1..99, not 0..100. Equality succeeds (roll<=rate). A valid defender skill always draws number1_100 even when the rate is 1 or the roll later fails; a defender skill below 1 draws no RNG.',
    evidence: [
      'anchor.battle_rate_clamp',
      'anchor.battle_roll_compare',
      'battle_cast.low_and_high_rate_clamps',
      'battle_cast.roll_equality_and_failure_cleanup',
      'battle_cast.invalid_skill_cleanup_without_rng',
    ],
  },
  {
    id: 'E125-C04',
    topic: 'cleanup paths and caster null pointer',
    corrected:
      'A defender skill below 1 is not an early return without side effects: it still emits spawn_badart_hit, clears bstatus, and conditionally clears the caster pointer. Both invalid-skill and roll-failure paths preserve the same exact order, and a null cast.ch skips only the final pointer write.',
    evidence: [
      'anchor.battle_invalid_cleanup',
      'anchor.battle_fail_cleanup',
      'battle_cast.invalid_skill_cleanup_without_rng',
      'battle_cast.invalid_skill_without_caster',
    ],
  },
  {
    id: 'E125-C05',
    topic: 'PVX kind support versus caller rate branch selection',
    corrected:
      'adjust_pvx_balance supports attacker bases 4, 0x16, and 0x18 when the first spawn base is 2, but the spawn_battle_cast caller selects PVX rate modification only for attacker base 4 and base 2. Attacker kind 0x18 therefore uses the default 100 modifier and yields rate 66 in the main fixture.',
    evidence: [
      'anchor.adjust_dispatch',
      'anchor.battle_pvx_branch1',
      'anchor.battle_pvx_branch2',
      'pvx.adjust_balance_branches',
      'battle_cast.pvx_rates',
    ],
  },
  {
    id: 'E125-C06',
    topic: 'BadArt direct bypass, neighbor visibility and distance identity',
    corrected:
      'Direct BadArt performs no position, distance, or visibility test; it only checks source kind base 2/0x16 and runtime holder. Neighbor checks occur in the order kind, inclusive 160000.0f distance, runtime/holder, then visibility byte at holder+0x10+(source.id-1) with 0x80 set and 0x04 clear. The 0x080b8184 duplicate symbol is unrelated.',
    evidence: [
      'anchor.badart_threshold',
      'anchor.badart_visibility',
      'badart.direct_kind_runtime_matrix',
      'badart.direct_golden_payload_and_far_distance_bypass',
      'badart.neighbor_kind_matrix',
      'badart.neighbor_distance_runtime_holder_matrix',
      'badart.neighbor_visibility_bit_matrix',
      'call_scan.get_spawn_distance2_duplicate',
    ],
  },
  {
    id: 'E125-C07',
    topic: 'FullResist target and threshold',
    corrected:
      'spawn_full_resist is not identical to spawn_badart_hit: TargetId is victim.id rather than zero and its neighbor distance literal is the separate address 0x0814ed88. Its direct call set is zero, so static semantics are proven without asserting a reachable gameplay caller.',
    evidence: [
      'anchor.fullresist_target',
      'anchor.fullresist_threshold',
      'call_scan.spawn_full_resist',
      'full_resist.direct_and_neighbor_target_threshold_matrix',
    ],
  },
  {
    id: 'E125-C08',
    topic: 'DoBadCast uninitialized prefix and ring-full read/write behavior',
    corrected:
      'The first 8 BadCast payload bytes are not initialized by the producer, but DoBadCast overwrites packet bytes 0..7 before recording; the persisted packet is 18 B and the record prefix is holder(4)+packet(18)=22 B. Record stride is 532 B at base 0x083fd6cc. On an already-full queue, commit advances write and then sets read=write, while wrap 149999->0 sets full.',
    evidence: [
      'anchor.dobadcast_stride',
      'anchor.dobadcast_header',
      'dobadcast.packet_header_record_prefix_and_stride',
      'queue.capacity_wrap_full_drop_and_unchecked_null',
    ],
  },
];

const residuals = [
  {
    id: 'E125-R01',
    grade: 'A',
    status: 'blocked',
    area: 'x87-and-f32-precision',
    question:
      'Do x87 80-bit intermediate products across the probability, 0.01 scaling and attacker/defender ratio paths agree bit-for-bit with the in-script f32/Math.trunc model on every near-integer input?',
    blocker:
      'The stored f32 constants, formula order, clamps and fixtures are anchored, but no original-code replay or dynamic x87 sampling was performed.',
    staticClosure:
      'The model uses 0.009999999776482582, Math.fround(probability*statBonus), truncation toward zero and golden fixtures including 0/low-clamp and 99/high-clamp rates.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E125-R02',
    grade: 'A',
    status: 'blocked',
    area: 'unchecked-null-table-and-divisor-boundaries',
    question:
      'Can live callers reach null cast/attacker/caster states, out-of-range table columns, or a zero attack denominator that the binary does not guard?',
    blocker:
      'Byte-level checks show missing guards, and the model surfaces them as explicit errors, but live reachability and the exact crash/UB consequences were not executed.',
    staticClosure:
      'is_spawn_casting(null), active cast with null part, null attacker after a valid defender skill, out-of-range attacker/probability/stat columns, and null output-queue pointers are explicit model errors.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E125-R03',
    grade: 'A/B',
    status: 'blocked',
    area: 'live-cast-and-skill-state',
    question:
      'What live values populate cast pointer, part.style, part.artId, timeid, bstatus, caster pointer, defender 0x21 skill, class and stat row at real callsites?',
    blocker:
      'STABS layouts and field offsets are byte-anchored, but the deterministic model takes abstract fields and no live spawn/cast snapshot was captured.',
    staticClosure:
      'ArtTag style at byte 0x16c, castTag part/timeid/bstatus offsets, t_BadCast fields, get_spawn_skill(victim,0x21), and all gate/formula operations are fixed statically.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E125-R04',
    grade: 'A/B',
    status: 'blocked',
    area: 'global-rng-and-queue-concurrency',
    question:
      'How do the global RNG cursor/table and 150000-slot output queue behave under concurrent producers, consumers, wrap and full conditions?',
    blocker:
      'Single-thread snapshots verify one draw and commit rules, but live RNG interleaving, consumer read order, packet transmission, overflow/drop lifetime and full-flag concurrency were not observed.',
    staticClosure:
      'RNG cursor 0x081680a8 with modulo-1000 table advance, queue base/write/read/full addresses, 532 B stride, wrap 149999->0 and full read=write commit behavior are modeled and fixture-checked.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E125-R05',
    grade: 'B',
    status: 'blocked',
    area: 'badart-fullresist-neighbor-and-gameplay',
    question:
      'How are neighbor lists populated/ordered, how are visibility and coordinates updated live, and what gameplay effects follow BadArt/FullResist packets?',
    blocker:
      'Two-argument distance/visibility rules and payloads are fixed statically, but neighbor management, visibility state, coordinate edge cases, packet consumers, and any callable route to spawn_full_resist were not captured.',
    staticClosure:
      'Thresholds 0x0814ed84/0x0814ed88, visibility offset/bits, accepted kinds, TargetId semantics and zero direct FullResist callers are byte-anchored and replay-tested.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E125-R06',
    grade: 'B',
    status: 'blocked',
    area: 'e120-r08-downstream-runtime',
    question:
      'What growth, experience, status, kill, quest or network consequences arise downstream of the helpers called by spawn_battle_cast?',
    blocker:
      'E125 closes the 765 B function-internal direct call graph and shows no direct growth/XP/status mutation, but indirect effects of BadArt/queue/table/RNG consumers and live caller state remain unobserved; E120-R08 stays blocked.',
    staticClosure:
      'The 11 direct calls, E120 caller/callsite match, and E120 evidence byte identity are asserted without rewriting E120 or promoting its residual.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E125-R07',
    grade: 'C',
    status: 'blocked',
    area: 'static-only-boundary',
    question:
      'Can E125 artifacts be treated as runtime, online-server, client-parity or production-equivalence evidence?',
    blocker:
      'No original code execution, client/server launch, network/SSH/DB/VM/GUI use, packet capture, service control, database write or shared-index/Git modification occurred.',
    staticClosure:
      'All artifacts remain staticOnly=true and runtimeClaim=false; any runtime claim requires a separately approved capture/replay round.',
    staticOnly: true,
    runtimeClaim: false,
  },
];

const acceptanceTargets = [
  'Verify all 9 frozen dependencies and all 7 canonical tables byte-for-byte, including 1,763 rows and boot shapes.',
  'Verify ELF headers/sections, 25 full function/duplicate spans, 4 f32 constants, 27 anchors, 7 table boot wrappers, and 7 getter table-base encodings.',
  'Verify each direct-call target set, the unrelated 0x080b8184 distance duplicate, and the exact 11-call spawn_battle_cast internal call graph with four embedded-immediate E8 exclusions.',
  'Verify STABS ArtTag/castTag/t_BadCast layouts and output queue addresses, stride 532, and capacity 150000.',
  'Replay getter clamps, RNG cursor values, PVX branches, the 793/531/90/60/roll39 main fixture, war-balance rate 53, 0x18 default rate 66, equality, failure, and 1/99 rate clamps.',
  'Replay early gate short-circuits, unchecked null/table failures, invalid-skill cleanup without RNG, null-caster cleanup, and roll-failure cleanup order.',
  'Replay BadArt direct/neighbor matrices, exact/over/NaN distance, null runtime/holder, visibility 0x00/0x04/0x84/0x80, FullResist target/threshold, and DoBadCast framing.',
  'Replay queue wrap 149999->0, full read=write drop-oldest behavior, slot0/slot1 addresses 0x083fd6cc/0x083fd8e0, and null pointer errors.',
  'Preserve E84 227/227, E117 142/142 blocked, and E120 308/308 plus E120-R08 blocked and callers/callsites; emit exactly five deterministic byte-readback artifacts with no unexpected or symlinked entries.',
];

const implementationRequirements = [
  'Keep attackerSkillIndex (column attackerSkillIndex+2) strictly separate from defender get_spawn_skill(victim,0x21); never collapse the two inputs.',
  'Preserve exact row clamps: attacker/defender rows 1..200, stat_bonus row 1..255, random cursor 0..999, strength rows 1..100 and modifier rows 0..3; fail explicitly on unchecked column access.',
  'Compute defenderValue with f32(probability*statBonus), the stored 0.009999999776482582 constant and truncation toward zero; document x87 residual separately.',
  'Select caller PVX rate modification only for attacker bases 4-vs-2 and 2-vs-2 while preserving the wider internal adjust_pvx_balance kind support.',
  'Clamp the final rate to 1..99, draw number1_100 exactly once for every valid defender skill, and treat roll==rate as success.',
  'Preserve cleanup order spawn_badart_hit -> bstatus=0 -> conditional caster cast clear, including cleanup on defender skill<1 with zero RNG and null caster pointer.',
  'Keep BadArt direct path free of distance/visibility checks; preserve neighbor order kind -> inclusive distance -> runtime/holder -> visibility offset/bits and the 0x080a6108 versus 0x080b8184 disambiguation.',
  'Keep FullResist TargetId=victim.id and distinct threshold constant 0x0814ed88; do not invent a reachable caller when direct callers are zero.',
  'Emit BadCast packet header b38c/000e/000d/timecode, preserve 18 B packet plus 4 B holder prefix, 532 B record stride and 150000-slot ring semantics without silently reordering writes.',
  'Keep artifacts staticOnly=true and runtimeClaim=false, E120-R08 blocked, and all shared routes/scorecard/product/Git files untouched unless a separate approved change requests otherwise.',
];

const fixtureGoldenValues = {
  tableGetters: {
    attackVsBattleCast: {
      lowClamp: tableGetterFixtures.attackVsBattleCast.levelLowClamp,
      highClamp: tableGetterFixtures.attackVsBattleCast.levelHighClamp,
      golden: tableGetterFixtures.attackVsBattleCast.golden,
    },
    battleCastProb: {
      lowClamp: tableGetterFixtures.battleCastProb.indexLowClamp,
      highClamp: tableGetterFixtures.battleCastProb.indexHighClamp,
      lowGolden: tableGetterFixtures.battleCastProb.lowGolden,
      mainGolden: tableGetterFixtures.battleCastProb.mainGolden,
    },
    statBonus: {
      lowClamp: tableGetterFixtures.statsBonus.rowLowClamp,
      highClamp: tableGetterFixtures.statsBonus.rowHighClamp,
      mainGolden: tableGetterFixtures.statsBonus.mainGolden,
    },
    strengthIntervalMain: tableGetterFixtures.strength.intervalMain,
    strengthModMain: tableGetterFixtures.strengthMod.mainGolden,
    warBalanceModMain: tableGetterFixtures.warBalanceMod.mainGolden,
  },
  rng: [
    { cursorBefore: 0, value: 39, cursorAfter: 1 },
    { cursorBefore: 45, value: 60, cursorAfter: 46 },
    { cursorBefore: 60, value: 1, cursorAfter: 61 },
    { cursorBefore: 89, value: 61, cursorAfter: 90 },
    { cursorBefore: 999, value: 33, cursorAfter: 0 },
  ],
  battleCast: {
    main: {
      attackerSkillIndex: 9,
      attackColumn: 11,
      attackerValue: 793,
      defenderSkill21: 8,
      defenderIndexRaw: 84,
      probability: 559,
      statBonus: 95,
      defenderValue: 531,
      attackerKind: 4,
      victimKind: 2,
      pvxMode: 'strength-mod',
      rateModifier: 90,
      rawRate: 60,
      clampedRate: 60,
      roll: 39,
      outcome: 'roll-success',
      success: true,
    },
    pvx2: {
      pvxMode: 'war-balance-mod',
      rateModifier: 80,
      rawRate: 53,
      clampedRate: 53,
      roll: 39,
      success: true,
    },
    nonPvxBase18: {
      pvxMode: 'none-default-100',
      rateModifier: 100,
      rawRate: 66,
      clampedRate: 66,
      roll: 39,
      success: true,
    },
    equality: { roll: 60, rate: 60, outcome: 'roll-success', success: true },
    failure: {
      roll: 61,
      rate: 60,
      outcome: 'roll-failure-cleanup',
      success: false,
      cleanupOrdered: true,
      queueRecordAddress: '0x083fd6cc',
    },
    lowClamp: {
      attackerValue: 2792,
      probability: 0,
      statBonus: 69,
      defenderValue: 0,
      rawRate: 0,
      clampedRate: 1,
      roll: 1,
      success: true,
    },
    highClamp: {
      attackerValue: 1596,
      probability: 2162,
      statBonus: 190,
      defenderValue: 4107,
      rawRate: 257,
      clampedRate: 99,
      roll: 39,
      success: true,
    },
    invalidSkill: {
      outcome: 'invalid-defender-skill-cleanup',
      success: false,
      rngDrawCount: 0,
      queueRecords: 1,
      victimBstatus: 0,
    },
  },
  badArt: {
    acceptedDirectKindsBase: [2, 0x16],
    rejectedDirectKindsBase: [4, 0x18],
    distanceSquaredThreshold: 160000,
    distanceThresholdAddress: '0x0814ed84',
    visibilityOffsetForSourceId3: 18,
    visibilityAcceptedBits: 0x80,
    visibilityRejectedBytes: [0x00, 0x04, 0x84],
    directPacketHex: '8cb30e000d00341202004242000004000000',
    neighborPacketHex: '8cb30e000d00341203004242070004000000',
  },
  fullResist: {
    directTargetId: 0x3344,
    neighborTargetId: 0x4455,
    distanceThresholdAddress: '0x0814ed88',
    directPacketHex: '8cb30e000d00cdab02008877000005004433',
    neighborPacketHex: '8cb30e000d00efbe04006655090006005544',
  },
  outputQueue: {
    queueBase: '0x083fd6c0',
    writeIndexAddress: '0x083fd6c4',
    fullAddress: '0x083fd6c8',
    recordBase: '0x083fd6cc',
    recordStride: 532,
    capacity: 150000,
    slot0Address: '0x083fd6cc',
    slot1Address: '0x083fd8e0',
    packetHex: '8cb30e000d00341202010403060508070a09',
    recordPrefixHex:
      'd4c3b2a18cb30e000d00341202010403060508070a09',
    wrapCommit: { beforeWrite: 149999, afterWrite: 0, read: 0, full: 1 },
    fullCommit: { beforeWrite: 0, beforeRead: 0, afterWrite: 1, afterRead: 1, full: 1 },
  },
};

const callEdgesTotal = callScanEvidence.reduce(
  (sum, entry) => sum + entry.count,
  0,
);
const tableRowTotal = tableEvidence.reduce(
  (sum, entry) => sum + entry.rows,
  0,
);
const summaryCounts = {
  dependencies: dependencyEvidence.length,
  tables: tableEvidence.length,
  tableRows: tableRowTotal,
  sections: sectionEvidence.length,
  functionSpans: functionEvidence.length,
  floatConstants: floatConstantEvidence.length,
  byteAnchors: byteAnchorEvidence.length,
  tableBoots: tableBootEvidence.length,
  tableGetters: tableBaseEvidence.length,
  callScanTargets: callScanEvidence.length,
  directCallEdges: callEdgesTotal,
  duplicateDistance2Callers: duplicateDistance2Scan.callers.length,
  spawnBattleCastInternalCalls: spawnBattleCastInternalCalls.length,
  spawnBattleCastRawE8Sites: spawnBattleCastRawE8Sites.length,
  stabsArtTag: stabDescriptors.ArtTag.length,
  stabsCastTag: stabDescriptors.castTag.length,
  stabsBadCast: stabDescriptors.t_BadCast.length,
  findings: findings.length,
  corrections: corrections.length,
  residuals: residuals.length,
  routeStatusProposals: routeStatusProposals.length,
  acceptanceTargets: acceptanceTargets.length,
  implementationRequirements: implementationRequirements.length,
};

const stabsContract = {
  ArtTag: {
    occurrences: stabDescriptors.ArtTag.length,
    sizeBytes: 32,
    styleField: {
      bitOffset: 2912,
      byteOffset: 0x16c,
      bitSize: 32,
      acceptedValue: 1,
    },
    descriptors: stabDescriptors.ArtTag.map((entry) => ({
      stabIndex: entry.stabIndex,
      stabFileOffset: entry.stabFileOffset,
      descriptorSha256: entry.descriptorSha256,
    })),
  },
  castTag: {
    occurrences: stabDescriptors.castTag.length,
    sizeBytes: 48,
    fields: castTagFields.map(([field, bitOffset, bitSize]) => ({
      field,
      bitOffset,
      bitSize,
      byteOffset: bitOffset / 8,
      byteSize: bitSize / 8,
    })),
    descriptors: stabDescriptors.castTag.map((entry) => ({
      stabIndex: entry.stabIndex,
      stabFileOffset: entry.stabFileOffset,
      descriptorSha256: entry.descriptorSha256,
    })),
  },
  t_BadCast: {
    occurrences: stabDescriptors.t_BadCast.length,
    sizeBytes: 18,
    fields: badCastFields.map(([field, bitOffset, bitSize]) => ({
      field,
      bitOffset,
      bitSize,
      byteOffset: bitOffset / 8,
      byteSize: bitSize / 8,
    })),
    descriptors: stabDescriptors.t_BadCast.map((entry) => ({
      stabIndex: entry.stabIndex,
      stabFileOffset: entry.stabFileOffset,
      descriptorSha256: entry.descriptorSha256,
    })),
  },
};

const binaryContract = {
  canonicalElf: {
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    elfClass: 'ELF32',
    endianness: 'little',
    machine: 'i386',
    entry: hex(elfHeader.entry),
    programHeaderCount: elfSegments.length,
    executableLoadSegments: executableLoadSegments.length,
    writableDataEnd: hex(dataVaddrEnd),
  },
  dependencyArtifacts: dependencyEvidence,
  tableInputs: {
    count: tableEvidence.length,
    totalRows: tableRowTotal,
    allDependencyIdentitiesMatched: dependencyEvidence.every(
      (entry) => entry.matched,
    ),
    allTableIdentitiesMatched: tableEvidence.every(
      (entry) => entry.identityMatched,
    ),
    allTableShapesMatchFile: tableEvidence.every(
      (entry) => entry.shapeMatchesFile,
    ),
    allTableShapesMatchBootLoader: tableEvidence.every(
      (entry) => entry.shapeMatchesBootLoader,
    ),
    entries: tableEvidence,
  },
  sections: sectionEvidence,
  functionSpans: functionEvidence,
  floatConstants: floatConstantEvidence,
  tableBaseEncodings: tableBaseEvidence,
  byteAnchors: byteAnchorEvidence,
  tableBootWrappers: tableBootEvidence,
  stabs: stabsContract,
  directCallScan: callScanEvidence,
  callCrossChecks: {
    duplicateDistance2: duplicateDistance2Scan,
    spawnBattleCastInternalTargets: spawnBattleCastInternalCallTargets.map(
      ([callSite, target, targetName]) => ({ callSite, target, targetName }),
    ),
    spawnBattleCastRawE8Sites,
    spawnBattleCastInternalCalls,
  },
};

const battleCastContract = {
  entry: {
    function: 'spawn_battle_cast',
    address: hex(0x080c262c),
    spanBytes: 765,
    sha256: functionEvidence.find(
      (entry) => entry.name === 'spawn_battle_cast',
    ).sha256,
    directCallerCount: callScanByName.spawn_battle_cast.count,
    directCallers: callScanByName.spawn_battle_cast.callers,
  },
  callerSites: {
    primary: {
      callSite: '0x080ba738',
      role: 'primary melee battle-cast call',
    },
    secondary: {
      callSite: '0x080ba78b',
      role: 'secondary melee battle-cast call',
    },
  },
  internalCallGraph: {
    rawE8Count: spawnBattleCastRawE8Sites.length,
    embeddedImmediateSites: spawnBattleCastRawE8Sites
      .filter((entry) => !entry.targetInExecutableSegment)
      .map((entry) => entry.callSite),
    directCalls: spawnBattleCastInternalCalls,
  },
  gateOrder: [
    'victim!=null',
    'attacker!=victim',
    'is_spawn_casting(victim)!=0 (cast!=null and cast.bstatus!=0)',
    'cast=[victim+0xe60]!=null (model explicit after casting gate)',
    '[cast.part+0x16c]==1',
    'get_spawn_skill(victim,0x21)>=1',
  ],
  skillArgument: {
    thirdArgument: 'attackerSkillIndex (signed int32)',
    attackerColumn: 'attackerSkillIndex+2',
    attackerRow: 'attack_vs_battle_cast row=clamp(attacker.level,1,200)',
    defenderSkill: 'get_spawn_skill(victim,0x21)',
    castLayout: {
      partOffset: 0x08,
      timeidOffset: 0x14,
      bstatusOffset: 0x24,
      partStyleOffset: 0x16c,
    },
  },
  formulas: {
    attackerValue:
      'attack_vs_battle_cast[clamp(attacker.level,1,200)-1][attackerSkillIndex+2]',
    defenderIndexRaw:
      'trunc_toward_zero((defenderSkill21*16 + victim.level + 1) / 2)',
    probability:
      'battle_cast_prob[clamp(defenderIndexRaw,1,200)-1][victim.battleCastClass-1]',
    statBonus: 'stat_bonus[clamp(victim.battleCastStatRow,1,255)-1][28]',
    defenderValue:
      'trunc_toward_zero(0.009999999776482582 * f32(probability * statBonus))',
    rawRate:
      'trunc_toward_zero(rateModifier * (defenderValue / attackerValue))',
    clampedRate: 'clamp(rawRate,1,99)',
    success: 'number1_100() <= clampedRate',
  },
  pvxRateBranches: {
    strengthMod: {
      condition: '(attacker.kind & 0xfffe)==4 && (victim.kind & 0xfffe)==2',
      modifier: 'adjust_pvx_balance(victim,attacker,1)',
      goldenModifier: 90,
    },
    warBalanceMod: {
      condition: '(attacker.kind & 0xfffe)==2 && (victim.kind & 0xfffe)==2',
      modifier: 'adjust_pvx_balance(victim,attacker,1)',
      goldenModifier: 80,
    },
    default: { modifier: 100 },
    adjustmentSupportOnly: [
      'first base 2',
      'second base 4, 0x16, or 0x18 -> strength_mod',
      'first base 2 and second base 2 -> war_balance_mod',
    ],
    callerNote:
      'The wider adjust_pvx_balance kind support does not change the caller branch: attacker kinds 0x16/0x18 use default 100 here.',
  },
  rng: {
    function: 'number1_100',
    address: '0x08123630',
    cursorAddress: '0x081680a8',
    period: 1000,
    drawCount: 'exactly once when defenderSkill21>=1; zero draws when defenderSkill21<1',
    equalityRule: 'roll<=clampedRate',
  },
  cleanup: {
    triggers: [
      'defenderSkill21<1 (no RNG draw)',
      'roll>clampedRate (one RNG draw)',
    ],
    order: [
      'spawn_badart_hit(victim,cast.part.artId,4,cast.timeid)',
      'cast.bstatus=0',
      'if(cast.ch!=null) cast.ch.cast=null',
    ],
    nullCasterBehavior: 'skip only the final caster-pointer write',
  },
  uncheckedBoundaries: {
    activeCastNullPart:
      'E125_UNCHECKED_NULL:is_spawn_casting:cast+0x24 nonzero with cast.part null',
    nullAttackerAfterValidSkill:
      'E125_UNCHECKED_NULL:spawn_battle_cast:attacker checked only after valid defender skill',
    firstInvalidAttackerColumn: 33,
    firstInvalidProbabilityColumn: 8,
    statBonusColumns: '0..31; model rejects column32 and negative columns',
  },
};

const badCastContract = {
  layouts: {
    ArtTag: stabsContract.ArtTag,
    castTag: stabsContract.castTag,
    t_BadCast: stabsContract.t_BadCast,
  },
  payload: {
    sizeBytes: 18,
    initialBytes: '0..7 uninitialized by producer',
    fields: [
      { offset: 8, field: 'SpawnId', source: 'source.id' },
      { offset: 10, field: 'SpellId', source: 'artId' },
      { offset: 12, field: 'TimeId', source: 'timeId' },
      { offset: 14, field: 'Cause', source: 'cause' },
      { offset: 16, field: 'TargetId', source: '0 for BadArt; victim.id for FullResist' },
    ],
  },
  dispatchOrder: {
    direct: 'timeId==0',
    neighbor: 'timeId!=0',
    neighborSequence: [
      'neighbor kind base 2/0x16',
      'get_spawn_distance2(neighbor,source) <= 160000.0f and ordered',
      'neighbor runtime nonnull and runtime.holder nonnull',
      'visibility byte holder+0x10+(source.id-1): 0x80 set and 0x04 clear',
      'DoBadCast',
    ],
  },
  spawnBadArtHit: {
    function: 'spawn_badart_hit',
    address: '0x080a5628',
    spanBytes: 388,
    directKinds: [2, 0x16],
    kindMask: '0xfffe',
    directDistanceOrVisibility: false,
    neighborThreshold: {
      address: '0x0814ed84',
      f32: 160000,
      comparison: 'inclusive; NaN or greater rejected',
    },
    visibility: {
      offsetFormula: 'holder+0x10+(source.id-1)',
      requiredSetMask: 0x80,
      requiredClearMask: 0x04,
      acceptedExample: 0x80,
      rejectedExamples: [0x00, 0x04, 0x84],
    },
    distanceFunction: {
      target: '0x080a6108',
      bytes: 86,
      directCallers: 47,
      badArtCallSites: ['0x080a56c5', '0x080a584d'],
      duplicate: {
        target: '0x080b8184',
        bytes: 98,
        directCallers: duplicateDistance2Scan.callers,
        unrelated: true,
      },
    },
  },
  spawnFullResist: {
    function: 'spawn_full_resist',
    address: '0x080a57ac',
    spanBytes: 392,
    directCallers: callScanByName.spawn_full_resist.callers,
    targetId: 'victim.id',
    neighborThreshold: {
      address: '0x0814ed88',
      f32: 160000,
      distinctFromBadArt: true,
    },
  },
};

const outputQueueContract = {
  queue: {
    base: '0x083fd6c0',
    readIndex: '0x083fd6c0',
    writeIndex: '0x083fd6c4',
    full: '0x083fd6c8',
    recordBase: '0x083fd6cc',
    capacity: 150000,
    recordStride: 532,
  },
  framing: {
    payloadBytes: 18,
    recordPrefixBytes: 22,
    holderBytes: 4,
    packetHeader: {
      magic_number: 0xb38c,
      PktLen: 0x000e,
      opcode: 0x000d,
      timecodeSource: 'unsigned16[0x083e982c]',
    },
    persistedRecordLayout: 'holder(4) + packet(18)',
    originalPayloadHeaderOverwritten: true,
  },
  commitAddToQueue: {
    function: 'commit_addto_queue',
    address: '0x08067a68',
    nextWrite: '(writeIndex+1)%150000',
    whenNotFull: 'set full=1 when new writeIndex==readIndex',
    whenAlreadyFull: 'set readIndex=new writeIndex after write advance',
  },
  goldenAddresses: {
    slot0: '0x083fd6cc',
    slot1: '0x083fd8e0',
    delta: 532,
  },
  uncheckedNulls: {
    commit: 'E125_UNCHECKED_NULL:commit_addto_queue:queue argument',
    doBadCast: 'E125_UNCHECKED_NULL:DoBadCast:output_queue pointer',
  },
};

const dependencyContract = {
  verifiedDependencies: dependencyEvidence,
  crossChecks: dependencyCrossChecks,
  inputTables: binaryContract.tableInputs,
};

const residualIds = residuals.map((entry) => entry.id);
const residualByGrade = residuals.reduce((counts, entry) => {
  counts[entry.grade] = (counts[entry.grade] ?? 0) + 1;
  return counts;
}, {});
const residualSummary = {
  total: residuals.length,
  status: residuals.every((entry) => entry.status === 'blocked')
    ? 'all-blocked'
    : 'mixed',
  byGrade: residualByGrade,
  ids: residualIds,
  allStaticOnly: residuals.every((entry) => entry.staticOnly === true),
  allRuntimeClaimFalse: residuals.every((entry) => entry.runtimeClaim === false),
};

const contractDocument = {
  schema: 'gayax-e125-spawn-battle-cast-static-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  evidenceBoundary,
  routeContract,
  scope,
  binaryContract,
  battleCastContract,
  badCastContract,
  outputQueueContract,
  dependencyContract,
  findings,
  corrections,
  goldenFixtures: fixtureGoldenValues,
  acceptanceTargets,
  implementationRequirements,
  residuals: residualSummary,
  readonlyBoundary,
};

const residualsDocument = {
  schema: 'gayax-e125-spawn-battle-cast-static-residuals-v1',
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
    allStatusBlocked: residuals.every((entry) => entry.status === 'blocked'),
    byGrade: residualByGrade,
    liveRuntimeAvailable: false,
    reasonCodes: [
      'no-original-code-execution',
      'no-live-capture',
      'x87-precision-unobserved',
      'runtime-cast-and-skill-state-unobserved',
      'rng-queue-concurrency-unobserved',
      'badart-fullresist-neighbor-semantics-unobserved',
      'e120-r08-downstream-runtime-open',
    ],
  },
};

const schemaDocument = {
  schema: 'gayax-e125-spawn-battle-cast-static-schema-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  description:
    'Static spawn_battle_cast, BadArt/FullResist dispatch, DoBadCast framing, and output-queue contract, deterministic evidence, residuals, and readback manifest for E125.',
  requiredTopLevelFiles: OUTPUT_NAMES,
  profiles: {
    'contract.json': [
      'schema',
      'schemaVersion',
      'round',
      'evidenceBoundary',
      'routeContract',
      'scope',
      'binaryContract',
      'battleCastContract',
      'badCastContract',
      'outputQueueContract',
      'dependencyContract',
      'findings',
      'corrections',
      'goldenFixtures',
      'acceptanceTargets',
      'implementationRequirements',
      'residuals',
      'readonlyBoundary',
    ],
    'evidence.json': [
      'schema',
      'schemaVersion',
      'round',
      'scope',
      'staticOnly',
      'runtimeClaim',
      'dependencies',
      'tables',
      'elfStructure',
      'binaryEvidence',
      'deterministicModels',
      'findings',
      'corrections',
      'routeStatusProposals',
      'acceptanceTargets',
      'implementationRequirements',
      'residuals',
      'assertions',
      'summary',
      'readonlyBoundary',
    ],
    'residuals.json': [
      'schema',
      'schemaVersion',
      'evidenceId',
      'date',
      'round',
      'status',
      'staticOnly',
      'runtimeClaim',
      'residuals',
      'blockedSummary',
    ],
    'manifest.json': [
      'schemaVersion',
      'artifact',
      'evidenceId',
      'round',
      'generatedBy',
      'script',
      'schema',
      'contract',
      'evidence',
      'residuals',
      'expectedFiles',
      'selfExcluded',
      'readbackContract',
      'readonlyBoundary',
    ],
  },
  constraints: {
    uniqueAssertionIds: true,
    deterministicJson: true,
    byteExactReadback: true,
    manifestExcludesSelf: true,
    evidenceExcludesManifestHash: true,
    unexpectedTopLevelEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    runtimeClaimMustRemainFalse: true,
    staticOnlyMustRemainTrue: true,
  },
};

const modelFixtureEvidence = {
  battleCast: {
    main: {
      outcome: battleCastMainRun.result.outcome,
      success: battleCastMainRun.result.success,
      calculations: battleCastMainRun.result.calculations,
      gateTrace: battleCastMainRun.result.gateTrace,
      before: battleCastMainRun.result.before,
      after: battleCastMainRun.result.after,
      rngDrawn: battleCastMainRun.result.rngDrawn,
    },
    pvx2: battleCastPvx2Run.result,
    nonPvxBase18: battleCastNonPvxRun.result,
    equality: battleCastEqualityRun.result,
    failure: battleCastFailureRun.result,
    lowClamp: battleCastLowClampRun.result,
    highClamp: battleCastHighClampRun.result,
    invalidSkill: battleCastInvalidSkillRun.result,
    invalidSkillNoCaster: battleCastInvalidSkillNoCasterRun.result,
    earlyGates: battleCastEarlyGateEvidence,
    uncheckedBoundaries: {
      partNull: battleCastPartNullError,
      attackerNull: battleCastAttackerNullError,
      ...battleCastUncheckedBoundaryEvidence,
    },
  },
  badArt: {
    directKindRuntimeMatrix: badArtDirectMatrix,
    directGolden: badArtDirectGoldenRun.result,
    neighborKindMatrix: badArtNeighborKindMatrix,
    neighborDistanceRuntimeHolder: Object.fromEntries(
      Object.entries(badArtNeighborDistanceCases).map(([key, run]) => [
        key,
        run.result,
      ]),
    ),
    neighborVisibilityMatrix: badArtVisibilityMatrix,
  },
  fullResist: {
    direct: fullResistDirectResult,
    neighbor: fullResistNeighborResult,
  },
  outputQueue: {
    firstFrame: {
      record: badCastFramingFirst.record,
      commit: badCastFramingFirst.commit,
    },
    secondFrame: {
      record: badCastFramingSecond.record,
      commit: badCastFramingSecond.commit,
    },
    wrapCommit,
    fullCommit,
    nullCommitError,
    nullDoBadCastError,
  },
};

const evidenceDocument = {
  schema: 'gayax-e125-spawn-battle-cast-static-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  scope,
  staticOnly: true,
  runtimeClaim: false,
  dependencies: dependencyEvidence,
  tables: tableEvidence,
  elfStructure: {
    header: elfHeader,
    programHeaders: elfSegments,
    sections: sectionEvidence,
    executableLoadSegments,
    writableDataLoadSegment,
  },
  binaryEvidence: {
    functionSpans: functionEvidence,
    floatConstants: floatConstantEvidence,
    tableBaseEncodings: tableBaseEvidence,
    byteAnchors: byteAnchorEvidence,
    tableBootWrappers: tableBootEvidence,
    directCallScan: callScanEvidence,
    directCallCrossChecks: {
      duplicateDistance2: duplicateDistance2Scan,
      spawnBattleCastInternalTargets:
        spawnBattleCastInternalCallTargets.map(
          ([callSite, target, targetName]) => ({
            callSite,
            target,
            targetName,
          }),
        ),
      spawnBattleCastRawE8Sites,
      spawnBattleCastInternalCalls,
    },
    stabs: stabsContract,
  },
  deterministicModels: {
    modelCaveat:
      'deterministicModels and fixtureEvidence are in-script interpretations anchored to binary bytes, tables and STABS; they are not original binary/client/server execution and do not create runtimeClaim.',
    constants: MODEL_CONSTANTS,
    tableGetterFixtures,
    rngFixtures,
    pvxFixtures,
    fixtureEvidence: modelFixtureEvidence,
    dependencyCrossChecks,
    helperModelCoverage: [
      'seven canonical table getters with row/index clamps and unchecked column errors',
      'strength interval lookup plus adjust_pvx_balance strength/war/default branches',
      'number1_100 cursor read-before-advance modulo 1000',
      'is_spawn_casting zero/cast/part/style paths and explicit unchecked nulls',
      'BadCast payload construction plus DoBadCast header/record/queue commit',
      'get_spawn_distance2 plus BadArt/FullResist direct and neighbor dispatch',
      'spawn_battle_cast gates, dual skills, formula, PVX, RNG, success and cleanup',
    ],
  },
  findings,
  corrections,
  routeStatusProposals,
  acceptanceTargets,
  implementationRequirements,
  residuals,
  assertions,
  summary: {
    assertionCount: assertionSummaryBeforeEvidence.total,
    passedAssertions: assertionSummaryBeforeEvidence.passed,
    failedAssertionCount: assertionSummaryBeforeEvidence.failed,
    failedAssertionIds: assertionSummaryBeforeEvidence.failedIds,
    uniqueAssertionIds: assertionSummaryBeforeEvidence.uniqueIds,
    ...summaryCounts,
    staticOnly: true,
    runtimeClaim: false,
  },
  readonlyBoundary,
};

function assertExactKeys(label, value, expectedKeys) {
  const actualKeys = Object.keys(value);
  if (!isDeepStrictEqual(actualKeys, expectedKeys)) {
    throw new Error(
      `${label} keys mismatch: ${JSON.stringify({ actualKeys, expectedKeys }, null, 2)}`,
    );
  }
}

assertExactKeys('schema.json', schemaDocument, [
  'schema',
  'schemaVersion',
  'evidenceId',
  'description',
  'requiredTopLevelFiles',
  'profiles',
  'constraints',
]);
assertExactKeys(
  'contract.json',
  contractDocument,
  schemaDocument.profiles['contract.json'],
);
assertExactKeys(
  'evidence.json',
  evidenceDocument,
  schemaDocument.profiles['evidence.json'],
);
assertExactKeys(
  'residuals.json',
  residualsDocument,
  schemaDocument.profiles['residuals.json'],
);
if (
  !isDeepStrictEqual(residualsDocument.residuals, residuals)
  || residualsDocument.staticOnly !== true
  || residualsDocument.runtimeClaim !== false
  || evidenceDocument.staticOnly !== true
  || evidenceDocument.runtimeClaim !== false
  || evidenceDocument.round.status !== 'B-partial'
  || residualsDocument.status !== 'B-partial'
  || contractDocument.round.status !== 'B-partial'
) {
  throw new Error('static-only, runtime-claim, or B-partial boundary failed');
}
for (const residual of residualsDocument.residuals) {
  if (
    residual.staticOnly !== true
    || residual.runtimeClaim !== false
    || residual.status !== 'blocked'
    || typeof residual.id !== 'string'
    || typeof residual.question !== 'string'
    || typeof residual.blocker !== 'string'
  ) {
    throw new Error(
      `invalid residual contract: ${JSON.stringify(residual, null, 2)}`,
    );
  }
}
if (
  !isDeepStrictEqual(
    routeStatusProposals.map((entry) => entry.route),
    ROUND.primaryRoutes,
  )
  || routeStatusProposals.some(
    (entry) =>
      entry.from !== 'B-partial'
      || entry.to !== 'B-partial'
      || entry.action !== 'maintain',
  )
  || !isDeepStrictEqual(routeContract.relatedRoutesUnchanged, ROUND.relatedRoutes)
  || routeContract.proposalOnly !== true
) {
  throw new Error('route proposal boundary failed');
}
if (
  evidenceDocument.summary.assertionCount !== assertionSummaryBeforeEvidence.total
  || evidenceDocument.summary.passedAssertions !== assertionSummaryBeforeEvidence.passed
  || evidenceDocument.summary.failedAssertionCount !== 0
  || evidenceDocument.summary.uniqueAssertionIds !==
    assertionSummaryBeforeEvidence.uniqueIds
) {
  throw new Error('evidence assertion summary mismatch');
}

function identityForText(text) {
  const buffer = Buffer.from(text, 'utf8');
  const lines = text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length;
  return { buffer, bytes: buffer.length, lines, sha256: sha256(buffer) };
}

function manifestEntry(relativePath, text) {
  const identity = identityForText(text);
  return {
    path: relativePath,
    bytes: identity.bytes,
    lines: identity.lines,
    sha256: identity.sha256,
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

const scriptBuffer = fs.readFileSync(scriptPath);
const scriptTextForIdentity = scriptBuffer.toString('utf8');
const scriptIdentity = {
  path: scriptRelativePath,
  bytes: scriptBuffer.length,
  lines: scriptTextForIdentity.endsWith('\n')
    ? scriptTextForIdentity.split('\n').length - 1
    : scriptTextForIdentity.split('\n').length,
  sha256: sha256(scriptBuffer),
};

const manifestDocument = {
  schemaVersion: SCHEMA_VERSION,
  artifact: 'gayax-e125-spawn-battle-cast-static-manifest-v1',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  generatedBy: scriptRelativePath,
  script: scriptIdentity,
  schema: manifestEntry(`${outputDirectoryRelative}/schema.json`, schemaText),
  contract: manifestEntry(`${outputDirectoryRelative}/contract.json`, contractText),
  evidence: manifestEntry(`${outputDirectoryRelative}/evidence.json`, evidenceText),
  residuals: manifestEntry(`${outputDirectoryRelative}/residuals.json`, residualsText),
  expectedFiles: OUTPUT_NAMES,
  selfExcluded: 'manifest.json',
  readbackContract: {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    unexpectedTopLevelEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    manifestIncludesSelf: false,
    evidenceExcludesManifestHash: true,
  },
  readonlyBoundary,
};
assertExactKeys(
  'manifest.json',
  manifestDocument,
  schemaDocument.profiles['manifest.json'],
);
const manifestText = stableJson(manifestDocument);
const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
if (evidenceText.includes(manifestHash)) {
  throw new Error('evidence.json unexpectedly contains the manifest hash');
}
computedTexts.set('manifest.json', manifestText);

const textNames = [...computedTexts.keys()];
if (
  textNames.length !== OUTPUT_NAMES.length
  || !isDeepStrictEqual(textNames, [...OUTPUT_NAMES])
) {
  throw new Error(
    `output file set mismatch: ${JSON.stringify({ textNames, OUTPUT_NAMES }, null, 2)}`,
  );
}

function inspectOutputDirectory() {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = dirents
    .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const expectedNonRegularEntries = dirents
    .filter((entry) => (
      OUTPUT_NAMES.includes(entry.name)
      && (entry.isSymbolicLink() || !entry.isFile())
    ))
    .map((entry) => ({
      name: entry.name,
      symbolicLink: entry.isSymbolicLink(),
      directory: entry.isDirectory(),
      regularFile: entry.isFile(),
    }));
  const missingExpectedEntries = OUTPUT_NAMES.filter(
    (name) => !entries.includes(name),
  );
  return {
    exists: true,
    directoryError: null,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

const beforeWrite = inspectOutputDirectory();
if (
  beforeWrite.directoryError !== null
  || beforeWrite.unexpectedEntries.length !== 0
  || beforeWrite.expectedNonRegularEntries.length !== 0
) {
  throw new Error(
    `pre-write output shape violation: ${JSON.stringify(beforeWrite, null, 2)}`,
  );
}

if (writeMode) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const fileName of OUTPUT_NAMES) {
    fs.writeFileSync(
      path.join(outputDirectory, fileName),
      computedTexts.get(fileName),
      { encoding: 'utf8' },
    );
  }
}

const afterWrite = inspectOutputDirectory();
const readbackMismatches = [];
const blockedEntries = new Set(
  afterWrite.expectedNonRegularEntries.map((entry) => entry.name),
);
for (const fileName of OUTPUT_NAMES) {
  const targetPath = path.join(outputDirectory, fileName);
  if (blockedEntries.has(fileName)) {
    readbackMismatches.push({
      entry: fileName,
      reason: 'non-regular-file-or-symlink',
    });
    continue;
  }
  if (
    !afterWrite.exists
    || afterWrite.missingExpectedEntries.includes(fileName)
  ) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason:
        onDisk.length === expected.length
          ? 'byte-mismatch'
          : 'length-mismatch',
      diskBytes: onDisk.length,
      expectedBytes: expected.length,
      diskSha256: sha256(onDisk),
      expectedSha256: sha256(expected),
    });
  }
}

const finalAssertionSummary = {
  total: assertions.length,
  passed: assertions.filter((entry) => entry.pass).length,
  failed: assertions.filter((entry) => !entry.pass).length,
  failedIds: assertions.filter((entry) => !entry.pass).map((entry) => entry.id),
  uniqueIds: assertionIds.size,
};
const shapeViolation =
  afterWrite.directoryError !== null
  || afterWrite.unexpectedEntries.length !== 0
  || afterWrite.expectedNonRegularEntries.length !== 0
  || afterWrite.missingExpectedEntries.length !== 0
  || !afterWrite.exists
  || afterWrite.entries.length !== OUTPUT_NAMES.length
  || readbackMismatches.length !== 0;
if (
  shapeViolation
  || finalAssertionSummary.failed !== 0
  || finalAssertionSummary.uniqueIds !== finalAssertionSummary.total
) {
  throw new Error(
    JSON.stringify(
      {
        mode: writeMode ? 'write' : 'readback',
        assertions: finalAssertionSummary,
        readback: {
          directory: afterWrite,
          mismatches: readbackMismatches,
        },
      },
      null,
      2,
    ),
  );
}

const outputIdentity = Object.fromEntries(
  OUTPUT_NAMES.map((fileName) => {
    const identity = identityForText(computedTexts.get(fileName));
    return [
      fileName,
      {
        bytes: identity.bytes,
        lines: identity.lines,
        sha256: identity.sha256,
      },
    ];
  }),
);

const result = {
  mode: writeMode ? 'write' : 'readback',
  evidenceId: ROUND.evidenceId,
  round: ROUND.index,
  routeKey: ROUND.routeKey,
  status: ROUND.status,
  staticOnly: true,
  runtimeClaim: false,
  assertions: finalAssertionSummary,
  readback: {
    checked: OUTPUT_NAMES.length,
    matched: OUTPUT_NAMES.length - readbackMismatches.length,
    mismatches: readbackMismatches,
    unexpectedEntries: afterWrite.unexpectedEntries,
    expectedNonRegularEntries: afterWrite.expectedNonRegularEntries,
    missingExpectedEntries: afterWrite.missingExpectedEntries,
  },
  script: scriptIdentity,
  files: outputIdentity,
  counts: summaryCounts,
};

process.stdout.write(`${stableJson(result)}`);

