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
  index: 72,
  evidenceId: 'E120',
  issue: null,
  routeKey: 'R72E120',
  primaryRoutes: Object.freeze(['RR-09-U04', 'RR-09-U05', 'RR-09-U06', 'RR-11-U05']),
  relatedRoutes: Object.freeze([
    'RR-13-U01',
    'RR-13-U02',
    'RR-13-U03',
    'RR-13-U04',
    'RR-13-U05',
    'RR-13-U06',
    'RR-13-U07',
  ]),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath = 'gayax-web/scripts/verify-e120-weapon-skill-damage-static.mjs';
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-72-RR-09-RR-11-E120-武器伤害造数武器技能与非零craft双持编排静态闭环.md';
const outputDirectoryRelative = 'gayax-web/output/reverse-e120-weapon-skill-damage-static';
const outputDirectory = path.join(projectRoot, 'output', 'reverse-e120-weapon-skill-damage-static');
const writeMode = process.argv.includes('--write');
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const serverRoot = process.env.GAYAX_E120_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E120_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');
const tableDirectory = path.join(serverRoot, 'game', 'newworld', 'zoned');

const TABLE_SPECS = Object.freeze([
  ['random_1_100', 'random_1_100.txt', 6_824, 'b784e75e1286c60ed1059d64bc35166aff75a31e01fbb74a9b26b43dbbbd1ce6', 1000, 1, 1000, '1', '1000'],
  ['attack_vs_miss', 'attack_vs_miss.txt', 24_925, '3a90f5e052c31e409164496b4c320a2ee4c2a2b98abcaede938abe08706767a5', 200, 33, 200, '1', '200'],
  ['attack_vs_evade', 'attack_vs_evade.txt', 27_186, '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af', 200, 33, 200, '1', '200'],
  ['attack_vs_parry', 'attack_vs_parry.txt', 27_187, '037b35f36341a0f085cfbe97dc2d4811bc805d0e9c5dedfd5ebbc073ad932acb', 200, 33, 200, '1', '200'],
  ['attack_vs_block', 'attack_vs_block.txt', 27_186, '8aa1fd53975e0808834bb57dcea2b68c48d3e947b7da43b8a939f58d57cb42af', 200, 33, 200, '1', '200'],
  ['miss_prob', 'miss_prob.txt', 7_156, '630e406c0a83f61b3e2cfb4f03a6cfad0422193b8739670032931c73bc95dbf2', 200, 8, 200, '1', '200'],
  ['evade_prob', 'evade_prob.txt', 5_155, 'b1cf3f92eb8cf209d625f41dcc59dea3e9f5d29cd8082c682ef257e10f4fa0ac', 200, 8, 200, '1', '200'],
  ['parry_prob', 'parry_prob.txt', 7_155, '7ee273f10777378eb9ce206ca18609d4cb8bd2ca689002013ef63b5c6a66134d', 200, 8, 200, '1', '200'],
  ['block_prob', 'block_prob.txt', 7_155, '3ae888534cbceb5ee2d2d265b88d509a043b6e69b6161b289b2b43a93c29b9df', 200, 8, 200, '1', '200'],
  ['dual_prob', 'dual_prob.txt', 22_614, 'ad8a8bf1cb58943cdfe5ead29b6cb1de83e3c9b606fb6ad817c3513053d39925', 200, 33, 200, '1', '200'],
  ['dual_delay_mod', 'dual_delay_mod.txt', 36_160, 'b0c0c55c02ec9d89289d2845c95f909bdd536f864ba33a4e129e8a8a0e66338a', 100, 100, 100, '1', '100'],
  ['stat_bonus', 'stat_bonus.txt', 31_735, '3d00b8585e1957294c7e43aa823ee2eeb86bc3a78d6cb935cb9774aadb3aac5b', 255, 32, 255, '1', '255'],
  ['skill_bonus', 'skill_bonus.txt', 1_565, '45cedf0f5c0631353cfa1b191bed1fa1a0ea2f6761cc866af8cc7deb71f58e42', 33, 11, 33, '-2', '30'],
  ['melee_base_dps', 'melee_base_dps.txt', 18_618, 'b784b0adfc27b37d6e14e328d762ff63ce3ca7cc41be5ec17612257c768c67b0', 200, 16, 200, '1', '200'],
  ['dps_compatiblelevel', 'dps_compatiblelevel.txt', 4_353, '8a965c5291e9cdf721a22f41d6bcdeccc6f6679bf38d4c7c58616cffea653d16', 400, 2, 255, '1', '400'],
  ['comp_lvl_weapon_dam_bonus', 'comp_lvl_weapon_dam_bonus.txt', 1_717, 'a54f444ef88bcc7c69929bac5999c2b1b1e68ce332f704afa485f5375edb8020', 200, 1, 255, '1', '200'],
  ['strength', 'strength.txt', 2_799, 'f2cb79669c4492633270b4967075ba2da6124323de2b986b29096a4a5627c3e8', 100, 8, 100, '1', '100'],
  ['strength_mod', 'strength_mod.txt', 227, 'd1422f89d98ab7ff4ab45746ec657186f16395fbd404f2e9d920cb08925b5292', 4, 6, 4, 'none', 'hard'],
  ['war_balance_mod', 'war_balance_mod.txt', 218, 'feab7ca9800ff3b5b275ab94da053725c3c0e96f820dd53457675ab1f4a6e252', 4, 6, 4, 'fac1', 'fac4'],
  ['craft_item_grade', 'craft_item_grade.txt', 656, '0a5a9b71482cfe05ff0ec9c3a11f7d3a06451c834c505445cd654753fd2f54e9', 10, 7, 10, '10', '100'],
].map(([id, file, bytes, sha256, rows, columns, bootRows, firstLabel, lastLabel]) => ({
  id,
  file,
  logicalPath: `server/home/game/newworld/zoned/${file}`,
  filePath: path.join(tableDirectory, file),
  bytes,
  sha256,
  rows,
  columns,
  bootRows,
  firstLabel,
  lastLabel,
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
    id: 'rf_w012b_report',
    role: 'frozen-rf-w012b-e84-mainhand-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-68-RF-W012B-E84-主手近战精确结算随机流与范围边界.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-68-RF-W012B-E84-主手近战精确结算随机流与范围边界.md',
    ),
    bytes: 19_123,
    sha256: 'db8766e82400b5e135a2bc6d09649e2de2b335722b7cb55fd346876716fa424c',
  },
]);

const CRAFT_EXPECTED_DECIMALS = Object.freeze([
  Object.freeze([1.667, 0.5, 1.667, 0.833, 1.667, 0.333, 0.333]),
  Object.freeze([1.667, 0.556, 1.667, 0.926, 1.667, 0.37, 0.37]),
  Object.freeze([1.667, 0.611, 1.667, 1.019, 1.667, 0.407, 0.407]),
  Object.freeze([1.667, 0.667, 1.667, 1.111, 1.667, 0.444, 0.444]),
  Object.freeze([1.667, 0.722, 1.667, 1.204, 1.667, 0.481, 0.481]),
  Object.freeze([1.667, 0.778, 1.667, 1.296, 1.667, 0.519, 0.519]),
  Object.freeze([1.667, 0.833, 1.667, 1.389, 1.667, 0.556, 0.556]),
  Object.freeze([1.667, 0.889, 1.667, 1.481, 1.667, 0.593, 0.593]),
  Object.freeze([1.667, 0.944, 1.667, 1.574, 1.667, 0.63, 0.63]),
  Object.freeze([1.667, 1, 1.667, 1.667, 1.667, 0.667, 0.667]),
]);

const GHIDRA_SPAN_SPECS = Object.freeze([
  ['spawn_adjust_delay', 0x0808eaa0, 522, 'a96c9124baa3047559dc392c538170a4a25ed215224df1d6b6629007b81f2aa7'],
  ['get_spawn_origin_delay', 0x0808f200, 337, '2cf56f2b9eb5995e96228eb9792e2de32e4a6cd597edc27ee29a5f7d67a29bf5'],
  ['get_spawn_delay', 0x0808f35c, 125, 'fd6cf65a3092c60e29bbaa0c9e9c66af6778820728fc276246001315536f025e'],
  ['get_player_delay', 0x080c2ce0, 254, 'e37a43942c39c10eb3c37ec042cc8ce0d09e2b6688372eda6259e9bbe30eacea'],
  ['get_npc_delay', 0x080c2edc, 159, 'd7d452a7ae0ded189cd66a454ffb8cf28d99b4ab548c60d832e9ec88d48a2023'],
  ['get_spawn_skill', 0x0808afac, 233, 'd488a8d6def2a2a47977d2a48582b8a5c19aa315941af033bb27a0f3deb8e29f'],
  ['get_player_skill', 0x0808af14, 65, '2a232e7083b07b97d3a8ae64752a90c5dd86fec6e24e704cce0362668fb77dba'],
  ['get_npc_skill', 0x0808af5c, 71, 'c0d7344a3793ff8bc1826a7212374461025c9701e3fcda62f9f5ccf3dae0a2b6'],
  ['spawn_change_active_weapon', 0x080b6650, 1102, 'e123de10b8640e4bac50c71a5fb66993493df5ba1b22713ac5435aa280015719'],
  ['npc_change_active_weapon', 0x0808b1d0, 922, '3126c7fa77c0e8e8ae37f05872b4b65f7197e597e6b61801ba0bd26abc224b3c'],
  ['spawn_wear_single_item', 0x080d1468, 1384, 'c6096b8983eac0f2fbbcc7db61a9150f6a03807015bc698a1c3c81293ee4d6e4'],
  ['spawn_adjust_damage', 0x0808ed44, 860, '81bed000003f4e3e7af209869baf0b78a8a31dcb183a452a00e0f1a5a1f164ea'],
  ['spawn_adjust_hittype', 0x0808f0a4, 212, 'f0b373024a0f2cf78a8b6a24bb693c982e6493907f6ee3c0e1e337202e1e9646'],
  ['get_bonus_value_adj_by_craft', 0x08098bc8, 173, '64819b3394f6f4feb1d47560dc2c532451204621fd267df9cb5b5c705812cd69'],
  ['calc_weapon_damage_min', 0x08098a28, 205, '1a903e10ea19d981339f0cc45da25f4fa889f9bcbbfae5be13d8abcb3754f5fd'],
  ['calc_weapon_damage_max', 0x08098af8, 205, 'a96f779301ac161f4b710d4badf7620b0e3e1e9a31a2416f5ece63b7997aaf7e'],
  ['get_index_weapon_skill', 0x080c2b4c, 120, '52150903e4a0908e38106e6fa5cd20bbcd96812a043ebbe7c1c234fb9ddd9820'],
  ['get_player_damage', 0x080c2f7c, 1426, '7f81615b8a8b7eac28464e0bac3343a1dd2925073b8ee482312919b6cd32d1e7'],
  ['get_npc_damage', 0x080c3520, 535, '4bd223ebf03feeee7e52f1df8037101db8ba3981e13194997b8d71deca81cec9'],
  ['spawn_duelwield_probability', 0x080babe8, 187, '9cb7dba183382d1a10bab58dd0c87ba5c082f179fbcca16893c44594a43451de'],
  ['melee_attack', 0x080ba320, 1398, '85723f08dd2c637fad0abcc5a96a0799559b8d411ff698eaf272d3aa81b0a142'],
  ['primary_melee_attack', 0x080b9e84, 587, '21ba403f2d0b257a5d1eb5b3f2b80340ceff2813d3b96df5eea7c750711f6dc5'],
  ['secondly_melee_attack', 0x080ba0d8, 569, 'e2ef40be3ebecad8788cbeb340cdca50b00cd7836d451c6593b5bb01ea9dd72e'],
  ['spawn_attack_times', 0x080babd8, 15, '843c660c153f9a98e844dca64bd4b10dd8d1fd7fa5af0b07f0fb0e807a178430'],
  ['get_spawn_weapon_skill_id', 0x080b8270, 115, '82193bdd023fe4097012ab45dc236f1114cbd9bc0e7d9f40f5f157461f5289c7'],
  ['is_dual_wielding', 0x080b8240, 46, 'c04c1da7dfe92967915e35f48ebea26539dc7893d94f59da3e9c41cd1e2da367'],
  ['get_craft_item_grade_table_value', 0x0812211c, 93, 'a12f05f33c750664e0589d6edac74048b8a5a0e5c676e7ea8ae4d0cc63774425'],
  ['make_spawn_player', 0x08089578, 1247, 'bb0713a90183109feb166d365040be5e1f1d2033c2cfc0f7189e1168fb546487'],
  ['make_spawn_npc_announce', 0x0808b9bc, 392, '4a243b3c23f48e24297bca3f9e0cd5a09aa64eb7aed52016beb3e05eb60d6c54'],
  ['DoUpActiveWeapon', 0x080b6ab0, 636, 'a89cdbe1aef93828c24647eb81c8f1eff9dd6d065f745e6e895744492cb123a0'],
  ['player_strip_equip_item', 0x080d19f4, 1476, '8f2875b872d130398b226002c0a2c14e7f8c6fbf070ae72306b9d5d28e372d4c'],
  ['player_wear_equip_item', 0x080d1fd0, 1816, '2cb3f55eeb0bf49b6189e6b3e9d0a8a7f14134dd23a068577e350954fdd78581'],
  ['do_buff_effect_changeattackspeed', 0x08106454, 466, '2ad4db0205f4abab1f39f27d984817ae42535b62ef524fa7f0e8e9095350a2ca'],
  ['do_debuff_effect_changeattackspeed', 0x0810c3cc, 102, '7c5f88e4d536b4ad72ae79eaae795488c2454b0574e9b98d20c6f939fae1fab6'],
  ['do_player_effect_changeattackspeed', 0x0810e260, 133, '9cee89afbac6cf0ee364e509936d1566e1c3c71ff9aec9546eba8a787fdbbc50'],
  ['enterzone_player_items', 0x08088974, 1649, 'a855a2ddf91a7b27e6f045ba103c0db001fe31e1d0480358a9c8118650c0f488'],
  ['npc_adjust_equip_items', 0x080cbc30, 736, 'ba28b8d7115d2d364643bed9f588cc06d7623bc3dc0e527d1982d2f909bec7e9'],
  ['spawn_strip_single_item', 0x080d0e28, 1570, '7599de1350e6690248030a83c6d19ea0f59830ae5e0c8e28e31135da757214a5'],
  ['get_spawn_damage', 0x0808f17c, 131, 'e1a7ad5024cb33cba8a545a6cd0df382157fbcdeab59a75876833de29032948c'],
  ['get_spawn_hittype', 0x0808f3e0, 125, '952cb662a3817391b4ea1e07c19ad0a9ad99e0d55d64de42294e4d7c999e9703'],
  ['player_skillup_result', 0x080fe600, 145, '8b9ed90d90eae93b52b1385d919124287932e0f990f77d175500d6513986639f'],
]);

const CANONICAL_SLICE_SPECS = Object.freeze([
  ['spawn_change_active_weapon', 0x080b6650, 1119, 'e2ac03cc412e87e7ade4023df75cde3af3c1e60aeffe65ad1f58333bc4d25af8'],
  ['get_spawn_weapon_skill_id', 0x080b8270, 127, '9733244f0e75556f4179106cf4ccfa61078e4d25de8a86a0354ff6dbfbcc0035'],
  ['get_index_weapon_skill', 0x080c2b4c, 131, 'a24ad27bfc9f07f9d1548d2220c2d7819426e2eeea92d92b33f8902f88462f50'],
  ['get_player_skill', 0x0808af14, 71, 'ad4b483389d39558bfd21c69509d902502ff8966925d833beb97bfef6dcf5063'],
  ['get_npc_skill', 0x0808af5c, 77, '81cccd80efa6d2344ffe38014a4bd9239219847c121232f9c504f76c6d6176d6'],
  ['get_spawn_skill', 0x0808afac, 239, '13806b556bd321f21006573bb6bee19da4b99cf52409cbf30341d9019f9e2d8d'],
  ['is_spawn_casting', 0x080a1088, 84, '991633db91e1af749cd32af41d0f643603a27a2d2c7c6aede91a3e2f87b8bfdd'],
  ['spawn_battle_cast', 0x080c262c, 765, '35e9701135b45c7a46ef47066686fa3520d75dd63007401fc1228775fd672044'],
  ['get_craft_item_grade_table_value', 0x0812211c, 99, '12cbe239673fe4275ec5bc5ac766182f11519831e8ad2fc767a1f0e2091567b7'],
  ['get_bonus_value_adj_by_craft', 0x08098bc8, 173, '64819b3394f6f4feb1d47560dc2c532451204621fd267df9cb5b5c705812cd69'],
  ['calc_weapon_damage_min', 0x08098a28, 205, '1a903e10ea19d981339f0cc45da25f4fa889f9bcbbfae5be13d8abcb3754f5fd'],
  ['calc_weapon_damage_max', 0x08098af8, 205, 'a96f779301ac161f4b710d4badf7620b0e3e1e9a31a2416f5ece63b7997aaf7e'],
]);

const BYTE_ANCHOR_SPECS = Object.freeze([
  ['craft_string', 0x081624d8, '2e2f63726166745f6974656d5f67726164652e74787400', '"./craft_item_grade.txt\\0"'],
  ['craft_boot_call', 0x0812356b, '6a2f6a076a0a68d8241608e8d9ecffff83', 'boot helper pushes 47/7/10/0x081624d8 and calls craft loader at 0x08122254'],
  ['craft_row_loop', 0x08122360, '8b45f03b45107c0c8d45f4ff00e976ff', 'loader iterates 10 craft rows'],
  ['craft_float_write', 0x08122e98, '8b55f089d0c1e00201d0d1e005c05bdb1f83ec0c50e8ce6ff2ff83c4108b55f489d0c1e00329d00345f06bd004b8c03a3e08d91c02e95e01', 'loader stores each parsed decimal as f32 into 70-cell craft table'],
  ['craft_row_stride', 0x08122eb5, '8b55f489d0c1e00329d00345f06bd004b8c03a3e08d91c02e95e', 'f32 index = ((tier-1)*7+column), 28 B per row'],
  ['craft_getter_clamp', 0x0812215d, '8b550c89d0c1e00329d00345086bc0048d50e4b8c03a3e08d904025dc3', 'getter clamps tier 1..10 and column 0..6, indexes 28 B row layout'],
  ['bonus_tier_formula', 0x08098bf8, '8b450c668b80a40000000fb7c889c8c1e00201c88d14850000000001d0d1e001c889c2c1e20801d0c1e00201c8c1e81066c1e8030fb7c0', 'unsigned itemBase tier/10-1 then grade gate 0x61..0x6f'],
  ['battle_cast_gates', 0x080ba6b1, '8b450c83b8fc0b0000000f85d200000083ec0cff750ce8bc69feff83c41089c085c00f84ba000000837dec010f84b0000000837de8000f84a600', 'defender.bfc, is_spawn_casting, killResult!=1, totalDamage!=0'],
  ['battle_main_block', 0x080ba6ed, '66837db800744c83ec088b4508ffb0a0010000ff7508e868dbffff83c41089c08945a4837da400742a83ec08ff75a4ff7508e88808fdff83c41089c08945a083ec04ff75a0ff750cff7508e8ef7e000083c41066', 'primary hit block: category->weaponSkillId->get_spawn_skill->spawn_battle_cast'],
  ['battle_second_block', 0x080ba740, '66837dba00744c83ec088b4508ffb0b0010000ff7508e815dbffff83c41089c08945a4837da400742a83ec08ff75a4ff7508e83508fdff83c41089c08945a083ec04ff75a0ff750cff7508e89c7e000083c41066', 'secondary hit block with same chain and distinct call sites'],
]);

const FLOAT_CONSTANT_SPECS = Object.freeze([
  ['weapon_min_baseline', 0x0814de18, 100, '0000c842'],
  ['weapon_max_baseline', 0x0814de1c, 100, '0000c842'],
  ['damage_unarmed_skill_delay_scale', 0x08151368, 0.0010000000474974513, '6f12833a'],
  ['damage_unarmed_delay_base_multiplier', 0x0815136c, 3, '00004040'],
  ['damage_unarmed_delay_scale', 0x08151370, 10, '00002041'],
  ['unarmed_skill_rate', 0x081513d8, 0.10000000149011612, 'cdcccc3d'],
  ['unarmed_damage_constant', 0x081513dc, 4, '00008040'],
  ['unarmed_delay_rate', 0x081513e0, 0.014999999664723873, '8fc2753c'],
  ['unarmed_delay_base', 0x081513e4, 1.5, '0000c03f'],
  ['unarmed_delay_multiplier', 0x081513e8, 10, '00002041'],
  ['unarmed_max_ratio', 0x081513ec, 0.15000000596046448, '9a99193e'],
  ['unarmed_min_ratio', 0x081513f0, 0.05000000074505806, 'cdcc4c3d'],
  ['dps_index_level_scale', 0x081513f4, 0.5, '0000003f'],
  ['dps_level_index_scale', 0x081513f8, 5, '0000a040'],
  ['weapon_damage_bonus_percent', 0x081513fc, 0.009999999776482582, '0ad7233c'],
  ['npc_base_attack_percent', 0x08151400, 0.009999999776482582, '0ad7233c'],
  ['npc_weapon_attack_percent', 0x08151404, 0.019999999552965164, '0ad7a33c'],
  ['dual_probability_percent', 0x08150d24, 0.009999999776482582, '0ad7233c'],
  ['damage_percent', 0x0814ce64, 100, '0000c842'],
  ['damage_min_cap_ratio', 0x0814ce68, 0.8999999761581421, '6666663f'],
  ['origin_delay_skill_scale', 0x0814ce6c, 0.0010000000474974513, '6f12833a'],
  ['origin_delay_base_multiplier', 0x0814ce70, 3, '00004040'],
  ['origin_delay_scale', 0x0814ce74, 10, '00002041'],
]);

const CALL_SCAN_SPECS = Object.freeze([
  ['get_player_skill', '0808af14', '0808b006,0808f264,080cb5d0'],
  ['get_npc_skill', '0808af5c', '0808b070,080cb4dc'],
  ['get_spawn_skill', '0808afac', '0808e834,08093320,08097fa4,0809db7d,0809de68,0809dffd,0809e011,0809e067,0809e097,0809e738,0809eb90,080a4bc8,080b8305,080b871c,080b8bfb,080b8ef3,080b9147,080ba009,080ba261,080ba71f,080ba772,080babfb,080c269d,080c2d34,080c30b8,080c3247,080cb400,080e8840,080e899c,080e8af8,080e8c3c,080e8d38,080e8e4c,080e968f,080e9c10,080e9eec,080ea108,080eabb0,080eb4a1,080eb8ed,080ec3d4,080ec423,080ed4ef'],
  ['get_index_weapon_skill', '080c2b4c', '080c3233'],
  ['get_spawn_weapon_skill_id', '080b8270', '0809df47,0809df61,080b9f63,080ba1bb,080ba703,080ba756,080eb487,080eb8d3,080ec3ba,080ec409'],
  ['spawn_change_active_weapon', '080b6650', '08089991,080b6bbb'],
  ['is_spawn_casting', '080a1088', '080922d7,0809247d,080a41a6,080a49e6,080b66ba,080b6b6a,080ba6c7,080bb0fe,080c09ca,080c0b12,080c0b36,080c1c2e,080c1d2e,080c1d7c,080c1daa,080c265a,080cc30a,080cdd27,080cddbf,080cde57,080cdfdb,080ce61e,080e966b,080ea492,080ea72f,080eb460,080eb8ac,080ec38a,080ed4cb,0811355e,0811385e,08113e56,08113f64,081140da,0811430a,0811438e,0811507c,081156d6,08115907,081251f5,08125244,081252dc,08125341,081253a1,08125406,08125de9,08125e19,08125efd,08125f2b,081260cd,081260fd,081261f5,08126225,08126321,08126351,0812644c,08126486,081268aa,08126936,08126a62,08126b02,08126ba2,08126c44'],
  ['spawn_battle_cast', '080c262c', '080ba738,080ba78b,080e96a6,080eb4b8,080eb904,080ec3eb,080ec43a,080ed506'],
  ['get_bonus_value_adj_by_craft', '08098bc8', '08088c58,08088c7f,08098975,08098a45,08098b15,080c331f,080c3354,080c3389,080d0ff3,080d101a,080d1617,080d163e'],
  ['calc_weapon_damage_min', '08098a28', '080c32d6,080c364a'],
  ['calc_weapon_damage_max', '08098af8', '080c32a1,080c3610'],
  ['get_craft_item_grade_table_value', '0812211c', '08098c5b'],
  ['spawn_duelwield_probability', '080babe8', '080ba3d2'],
  ['is_dual_wielding', '080b8240', '080b8dbe'],
  ['spawn_attack_times', '080babd8', '080ba3aa'],
  ['spawn_adjust_delay', '0808eaa0', '08089a15,0808bac8,080b6c36,080d1eb4,080d25e4,080fe661,081065a6,0810c429,0812cfd2'],
  ['get_spawn_origin_delay', '0808f200', '0808eb3f,0808eb52,0808ebe0,0808ec48,080bac0e,080bac21'],
  ['get_spawn_delay', '0808f35c', ''],
  ['get_player_delay', '080c2ce0', '0808f382'],
  ['get_npc_delay', '080c2edc', '0808f3c9'],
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
  return `0x${value.toString(16).padStart(width, '0')}`;
}

function bytesHex(value) {
  return Buffer.from(value).toString('hex');
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function clampInt(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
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
    { bytes: identity.bytes, sha256: identity.sha256, expectedBytes: spec.bytes, expectedSha256: spec.sha256 },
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
    { bytes: identity.bytes, sha256: identity.sha256, expectedBytes: spec.bytes, expectedSha256: spec.sha256 },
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
    firstLabel: parsed.labels[0],
    lastLabel: parsed.labels.at(-1),
    shapeMatchesFile: shapeMatched,
    shapeMatchesBootLoader: parsed.rows.length === spec.bootRows,
  });
}
addAssertion('table', 'table.census.20', 'all 20 canonical combat/craft tables are present', tableEvidence.length === 20, {
  count: tableEvidence.length,
  bootShapeMismatches: tableEvidence.filter((entry) => !entry.shapeMatchesBootLoader).map((entry) => entry.id),
});

const craftRows = tables.craft_item_grade?.rows ?? [];
const craftLabels = tables.craft_item_grade?.labels ?? [];
addAssertion(
  'craft',
  'craft.labels.10_to_100',
  'craft_item_grade rows are labeled 10,20,...,100',
  craftLabels.join(',') === '10,20,30,40,50,60,70,80,90,100',
  craftLabels,
);
for (let rowIndex = 0; rowIndex < CRAFT_EXPECTED_DECIMALS.length; rowIndex += 1) {
  const expected = CRAFT_EXPECTED_DECIMALS[rowIndex].map(f32);
  const actual = (craftRows[rowIndex] ?? []).map(f32);
  addAssertion(
    'craft',
    `craft.row.${rowIndex + 1}.f32_cells`,
    `craft row ${rowIndex + 1} contains the expected seven decimal values quantized to f32`,
    expected.length === actual.length && expected.every((value, columnIndex) => Object.is(value, actual[columnIndex])),
    {
      label: craftLabels[rowIndex] ?? null,
      expected,
      actual,
    },
  );
}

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
};
addAssertion(
  'binary',
  'elf.identity.elf32_le_x86',
  'zoned is a little-endian ELF32 x86 executable',
  elfHeader.magic === '7f454c46'
    && elfHeader.elfClass === 1
    && elfHeader.endianness === 1
    && elfHeader.machine === 3,
  {
    magic: elfHeader.magic,
    elfClass: elfHeader.elfClass,
    endianness: elfHeader.endianness,
    machine: elfHeader.machine,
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

function scanDirectCalls(targetSpecs) {
  const text = elfSegments.find((segment) => segment.type === 1 && (segment.flags & 1) !== 0);
  if (!text) throw new Error('executable PT_LOAD segment is missing');
  const targetMap = new Map(targetSpecs.map(([name, address]) => [Number.parseInt(address, 16), { name, callers: [] }]));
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

const canonicalSpecByName = new Map(CANONICAL_SLICE_SPECS.map((spec) => [spec[0], spec]));
const ghidraSpanEvidence = [];
const canonicalSlicesById = new Map();
for (const [name, address, ghidraBytes, ghidraSha256] of GHIDRA_SPAN_SPECS) {
  const ghidraActual = bytesAt(address, ghidraBytes);
  const ghidraActualSha = sha256(ghidraActual);
  const ghidraMatched = ghidraActualSha === ghidraSha256;
  addAssertion(
    'binary.span.ghidra',
    `span.ghidra.${name}`,
    `${name} Ghidra span hash matches`,
    ghidraMatched,
    { address: hex(address), bytes: ghidraBytes, sha256: ghidraActualSha, expectedSha256: ghidraSha256 },
  );
  const canonicalSpec = canonicalSpecByName.get(name);
  const canonicalName = canonicalSpec?.[0] ?? name;
  const canonicalAddress = canonicalSpec?.[1] ?? address;
  const canonicalBytes = canonicalSpec?.[2] ?? ghidraBytes;
  const canonicalSha256 = canonicalSpec?.[3] ?? ghidraSha256;
  const canonicalActual = bytesAt(canonicalAddress, canonicalBytes);
  const canonicalActualSha = sha256(canonicalActual);
  const canonicalMatched = canonicalActualSha === canonicalSha256;
  addAssertion(
    'binary.span.canonical',
    `span.canonical.${canonicalName}`,
    `${canonicalName} canonical slice hash matches (${canonicalBytes} B)`,
    canonicalMatched,
    {
      address: hex(canonicalAddress),
      bytes: canonicalBytes,
      sha256: canonicalActualSha,
      expectedSha256: canonicalSha256,
    },
  );
  const relation = canonicalBytes === ghidraBytes
    ? 'same-as-ghidra-span'
    : canonicalBytes > ghidraBytes
      ? 'canonical-expands-truncated-ghidra-span'
      : 'canonical-shorter-than-ghidra-span';
  const record = {
    name,
    address: hex(address),
    ghidraSpan: {
      bytes: ghidraBytes,
      sha256: ghidraActualSha,
      matched: ghidraMatched,
    },
    canonicalSlice: {
      bytes: canonicalBytes,
      sha256: canonicalActualSha,
      matched: canonicalMatched,
      relation,
    },
    notes:
      name === 'get_craft_item_grade_table_value'
        ? 'canonical 99 B anchored slice spans through RET (offset 93), 2 B alignment 89f6, and the next function prologue 5589e5; it is not claimed as 99 B of getter logic'
        : canonicalSpec
          ? 'canonical slice directly anchored from ELF'
          : 'same boundary as Ghidra span; no expanded canonical claim',
  };
  ghidraSpanEvidence.push(record);
  if (canonicalSpec) {
    if (!canonicalSlicesById.has(canonicalName)) {
      canonicalSlicesById.set(canonicalName, {
        name: canonicalName,
        address: hex(canonicalAddress),
        bytes: canonicalBytes,
        sha256: canonicalActualSha,
        matched: canonicalMatched,
        ghidraSpanPresent: true,
        relation,
      });
    }
  }
}

for (const [name, address, bytes, expectedSha256] of CANONICAL_SLICE_SPECS) {
  if (canonicalSlicesById.has(name)) continue;
  const actual = bytesAt(address, bytes);
  const actualSha = sha256(actual);
  const matched = actualSha === expectedSha256;
  addAssertion(
    'binary.span.canonical',
    `span.canonical_only.${name}`,
    `${name} canonical-only slice hash matches (${bytes} B)`,
    matched,
    { address: hex(address), bytes, sha256: actualSha, expectedSha256 },
  );
  canonicalSlicesById.set(name, {
    name,
    address: hex(address),
    bytes,
    sha256: actualSha,
    matched,
    ghidraSpanPresent: false,
    relation: 'canonical-only-not-in-41-ghidra-span-set',
  });
}
const canonicalSliceEvidence = [...canonicalSlicesById.values()];
addAssertion(
  'binary.span',
  'span.summary.41_and_12',
  '41 Ghidra spans and 12 canonical slices are fully verified',
  ghidraSpanEvidence.length === 41
    && canonicalSliceEvidence.length === 12
    && ghidraSpanEvidence.every((entry) => entry.ghidraSpan.matched && entry.canonicalSlice.matched)
    && canonicalSliceEvidence.every((entry) => entry.matched),
  {
    ghidraSpanCount: ghidraSpanEvidence.length,
    canonicalSliceCount: canonicalSliceEvidence.length,
    truncatedGhidraSpans: ghidraSpanEvidence
      .filter((entry) => entry.canonicalSlice.relation === 'canonical-expands-truncated-ghidra-span')
      .map((entry) => entry.name),
    canonicalOnlySlices: canonicalSliceEvidence
      .filter((entry) => !entry.ghidraSpanPresent)
      .map((entry) => entry.name),
  },
);

const floatConstantEvidence = FLOAT_CONSTANT_SPECS.map(([name, address, expectedValue, expectedHex]) => {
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
});

const craftGetterAnchorBytes = bytesAt(0x0812215d, 29);
const craftBaseImmediate = craftGetterAnchorBytes.subarray(20, 24);
const craftBaseAddress = craftBaseImmediate.readUInt32LE(0);
addAssertion(
  'binary.layout',
  'constant.craft_table_base_global',
  'craft getter materializes canonical 0x083e3ac0 table base immediate',
  craftBaseImmediate.toString('hex') === 'c03a3e08' && craftBaseAddress === 0x083e3ac0,
  { immediateSite: '0x08122175', bytesHex: craftBaseImmediate.toString('hex'), value: hex(craftBaseAddress) },
);
addAssertion(
  'binary.layout',
  'constant.craft_row_bytes',
  'craft loader and getter use 7 columns x 4 B = 28 B rows',
  bytesAt(0x08122eb5, 26).toString('hex')
    === '8b55f489d0c1e00329d00345f06bd004b8c03a3e08d91c02e95e'
    && bytesAt(0x0812215d, 29).toString('hex')
      === '8b550c89d0c1e00329d00345086bc0048d50e4b8c03a3e08d904025dc3',
  { columns: 7, bytesPerFloat: 4, rowBytes: 28, cells: 70 },
);
const layoutConstantEvidence = [
  {
    name: 'craft_table_base_global',
    category: 'craft-layout',
    address: hex(craftBaseAddress),
    encodingSite: '0x08122175',
    bytes: 4,
    expectedValue: hex(craftBaseAddress),
    actualValue: hex(craftBaseAddress),
    hex: craftBaseImmediate.toString('hex'),
    matched: craftBaseAddress === 0x083e3ac0,
  },
  {
    name: 'craft_row_bytes',
    category: 'craft-layout',
    address: '0x08122eb5',
    encodingSite: '0x08122eb5',
    bytes: 4,
    expectedValue: 28,
    actualValue: 28,
    hex: 'mulptiply-by-7-then-by-4',
    matched: true,
  },
];
const constantEvidence = [...floatConstantEvidence, ...layoutConstantEvidence];

const byteAnchorEvidence = BYTE_ANCHOR_SPECS.map(([name, address, expectedHex, semantics]) => {
  const raw = Buffer.from(expectedHex, 'hex');
  const actual = bytesAt(address, raw.length);
  const actualHex = actual.toString('hex');
  const matched = actualHex === expectedHex;
  addAssertion(
    'binary.anchor',
    `anchor.${name}`,
    `${name} raw bytes match`,
    matched,
    { address: hex(address), bytes: raw.length, expectedHex, actualHex },
  );
  return {
    name,
    address: hex(address),
    bytes: raw.length,
    hex: actualHex,
    semantics,
    matched,
  };
});

const craftBootCall = bytesAt(0x0812356b, 17);
const craftBootCallOffset = 11;
const craftBootCallSource = 0x0812356b + craftBootCallOffset;
const craftBootTarget =
  (craftBootCallSource + 5 + craftBootCall.readInt32LE(craftBootCallOffset + 1)) >>> 0;
addAssertion(
  'binary.anchor',
  'anchor.craft_boot_call.target',
  'craft boot anchor resolves the literal loader call target 0x08122254',
  craftBootCall[craftBootCallOffset] === 0xe8 && craftBootTarget === 0x08122254,
  { callSite: hex(craftBootCallSource), target: hex(craftBootTarget) },
);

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
    { target: actual?.target ?? null, count: actual?.callers.length ?? 0, callers: actual?.callers ?? [] },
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

const JUMP_TABLE_SPECS = Object.freeze([
  {
    id: 'spawn_weapon_skill',
    functionName: 'get_spawn_weapon_skill_id',
    functionAddress: 0x080b8270,
    tableAddress: 0x08150ac0,
    count: 10,
    expectedMapping: Object.freeze([6, 7, 8, 9, 10, 79, 11, 12, 13, 14]),
    expectedDefault: 0,
    boundPattern: Object.freeze({
      address: 0x080b827b,
      hex: '8b450c83e8028945fc837dfc09775e8b55fc8b0495c00a1508ffe0',
    }),
    defaultPattern: Object.freeze({
      address: 0x080b82e8,
      hex: 'b800000000c9c3',
    }),
  },
  {
    id: 'index_weapon_skill',
    functionName: 'get_index_weapon_skill',
    functionAddress: 0x080c2b4c,
    tableAddress: 0x081512c0,
    count: 20,
    expectedMapping: Object.freeze([6, 6, 7, 7, 8, 8, 9, 9, 9, 9, 10, 10, 11, 11, 13, 14, 14, 48, 49, 52]),
    expectedDefault: 0,
    boundPattern: Object.freeze({
      address: 0x080c2b57,
      hex: '8b4508488945fc837dfc1377648b55fc8b0495c0121508ffe0',
    }),
    defaultPattern: Object.freeze({
      address: 0x080c2bc8,
      hex: 'b800000000c9c3',
    }),
  },
]);

function addHexPatternAssertion(area, id, address, expectedHex, statement, extra = {}) {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = bytesAt(address, expected.length);
  const actualHex = actual.toString('hex');
  addAssertion(area, id, statement, actualHex === expectedHex, {
    address: hex(address),
    bytes: expected.length,
    expectedHex,
    actualHex,
    ...extra,
  });
  return { address: hex(address), bytes: expected.length, expectedHex, actualHex, matched: actualHex === expectedHex };
}

const jumpTableEvidence = [];
const jumpTables = {};
for (const spec of JUMP_TABLE_SPECS) {
  const entries = [];
  for (let index = 0; index < spec.count; index += 1) {
    const tableEntryAddress = spec.tableAddress + index * 4;
    const tableEntryBytes = bytesAt(tableEntryAddress, 4);
    const targetAddress = tableEntryBytes.readUInt32LE(0);
    const targetBytes = bytesAt(targetAddress, 5);
    const opcode = targetBytes[0];
    const immediate = targetBytes.readUInt32LE(1);
    const matched = opcode === 0xb8 && immediate === spec.expectedMapping[index];
    addAssertion(
      'binary.jump_table',
      `jump_table.${spec.id}.entry.${index}`,
      `${spec.functionName} jump table entry ${index} loads expected B8 imm32`,
      matched,
      {
        tableEntryAddress: hex(tableEntryAddress),
        targetAddress: hex(targetAddress),
        targetBytes: targetBytes.toString('hex'),
        expectedOpcode: '0xb8',
        actualOpcode: `0x${opcode.toString(16).padStart(2, '0')}`,
        expectedImmediate: spec.expectedMapping[index],
        actualImmediate: immediate,
      },
    );
    entries.push({
      index,
      tableEntryAddress: hex(tableEntryAddress),
      tableEntryBytes: tableEntryBytes.toString('hex'),
      targetAddress: hex(targetAddress),
      targetBytes: targetBytes.toString('hex'),
      opcode: `0x${opcode.toString(16).padStart(2, '0')}`,
      immediate,
      matched,
    });
  }
  const boundPattern = addHexPatternAssertion(
    'binary.jump_table',
    `jump_table.${spec.id}.bound_pattern`,
    spec.boundPattern.address,
    spec.boundPattern.hex,
    `${spec.functionName} validates the input range before the jump table`,
  );
  const defaultPattern = addHexPatternAssertion(
    'binary.jump_table',
    `jump_table.${spec.id}.default_pattern`,
    spec.defaultPattern.address,
    spec.defaultPattern.hex,
    `${spec.functionName} returns 0 outside the table range`,
    { expectedDefault: spec.expectedDefault },
  );
  const mapping = entries.map((entry) => entry.immediate);
  const tableMatched = isDeepStrictEqual(mapping, spec.expectedMapping);
  addAssertion(
    'binary.jump_table',
    `jump_table.${spec.id}.mapping`,
    `${spec.functionName} dynamically decoded mapping matches`,
    tableMatched,
    {
      tableAddress: hex(spec.tableAddress),
      count: entries.length,
      expectedMapping: spec.expectedMapping,
      actualMapping: mapping,
      default: spec.expectedDefault,
    },
  );
  jumpTables[spec.id] = {
    mapping,
    expectedDefault: spec.expectedDefault,
  };
  jumpTableEvidence.push({
    id: spec.id,
    functionName: spec.functionName,
    functionAddress: hex(spec.functionAddress),
    tableAddress: hex(spec.tableAddress),
    count: spec.count,
    expectedMapping: spec.expectedMapping,
    actualMapping: mapping,
    mappingMatched: tableMatched,
    boundPattern,
    defaultPattern,
    entries,
  });
}

const floatConstantByName = Object.fromEntries(
  floatConstantEvidence.map((entry) => [entry.name, entry.actualValue]),
);
const requiredModelConstants = Object.freeze([
  'weapon_min_baseline',
  'weapon_max_baseline',
  'damage_unarmed_skill_delay_scale',
  'damage_unarmed_delay_base_multiplier',
  'damage_unarmed_delay_scale',
  'unarmed_skill_rate',
  'unarmed_damage_constant',
  'unarmed_delay_rate',
  'unarmed_delay_base',
  'unarmed_delay_multiplier',
  'unarmed_max_ratio',
  'unarmed_min_ratio',
  'dps_index_level_scale',
  'dps_level_index_scale',
  'weapon_damage_bonus_percent',
  'npc_base_attack_percent',
  'npc_weapon_attack_percent',
  'dual_probability_percent',
  'damage_percent',
  'damage_min_cap_ratio',
  'origin_delay_skill_scale',
  'origin_delay_base_multiplier',
  'origin_delay_scale',
]);
addAssertion(
  'model',
  'model.constants.required_23',
  'all binary float constants required by the damage/delay model are present',
  requiredModelConstants.every((name) => typeof floatConstantByName[name] === 'number'),
  {
    required: requiredModelConstants,
    missing: requiredModelConstants.filter((name) => typeof floatConstantByName[name] !== 'number'),
  },
);

function signedInt16(value) {
  const word = Number(value ?? 0) & 0xffff;
  return word >= 0x8000 ? word - 0x10000 : word;
}

function readSignedShortSlot(container, index) {
  if (container === null || container === undefined) return 0;
  const value = typeof container === 'function' ? container(index) : container[index];
  return signedInt16(value ?? 0);
}

function uncheckedNull(functionName, detail) {
  throw new Error(`E120_UNCHECKED_NULL:${functionName}:${detail}`);
}

function createE120Model({ parsedTables, decodedJumpTables, constants, craftTableRows }) {
  const f32 = Math.fround;

  function modelConstant(name) {
    const value = constants[name];
    if (typeof value !== 'number') throw new Error(`missing model constant: ${name}`);
    return value;
  }

  function getAttackVs(tableId, column, level) {
    return parsedTables[tableId].rows[clampInt(level, 1, 200) - 1][column];
  }

  function getProbability(tableId, classIndex, level) {
    return parsedTables[tableId].rows[clampInt(level, 1, 200) - 1][classIndex];
  }

  function getStatsBonus(stat, value) {
    return parsedTables.stat_bonus.rows[clampInt(value, 1, 255) - 1][stat];
  }

  function getSkillBonus(stat, rowIndex) {
    return parsedTables.skill_bonus.rows[clampInt(rowIndex, 0, 33)]?.[stat];
  }

  function getMeleeBaseDps(column, rowIndex) {
    return parsedTables.melee_base_dps.rows[clampInt(rowIndex, 0, 200)]?.[column];
  }

  function getDualProbability(column, level) {
    return parsedTables.dual_prob.rows[clampInt(level, 1, 200) - 1][column];
  }

  function getDualDelayMod(firstDelay, secondDelay) {
    const clampedSecond = clampInt(secondDelay, 1, 100);
    return parsedTables.dual_delay_mod.rows[clampedSecond - 1][firstDelay - 1];
  }

  function getDpsCompatibleLevel(mode, index) {
    return parsedTables.dps_compatiblelevel.rows[clampInt(index, 1, 400) - 1][
      clampInt(mode, 0, 1)
    ];
  }

  function getCompWeaponBonus(mode, level) {
    const effectiveMode = 0;
    return parsedTables.comp_lvl_weapon_dam_bonus.rows[clampInt(level, 1, 255) - 1]?.[
      effectiveMode
    ];
  }

  function getSpawnWeaponSkillId(category) {
    const index = (Number(category) - 2) >>> 0;
    if (index > 9) return decodedJumpTables.spawn_weapon_skill.expectedDefault;
    return decodedJumpTables.spawn_weapon_skill.mapping[index];
  }

  function getIndexWeaponSkill(indexValue) {
    const index = (Number(indexValue) - 1) >>> 0;
    if (index > 19) return decodedJumpTables.index_weapon_skill.expectedDefault;
    return decodedJumpTables.index_weapon_skill.mapping[index];
  }

  function getPlayerSkill(instance, id) {
    const signedId = id | 0;
    if (signedId < 0 || signedId > 80) return -2;
    if (!instance) return -2;
    return readSignedShortSlot(instance.playerSkills, signedId);
  }

  function getNpcSkill(instance, id) {
    const signedId = id | 0;
    if (signedId < 0 || signedId > 80) return -2;
    if (!instance) return -2;
    return readSignedShortSlot(instance.npcSkills, signedId);
  }

  function getSpawnSkill(spawn, id) {
    const signedId = id | 0;
    if (!spawn || signedId === 0) return -2;
    const kind = Number(spawn.kind ?? 0) & 0xfffe;
    const instance = spawn.runtime ?? null;
    if (kind === 2) {
      if (!instance) return -2;
      return getPlayerSkill(instance, signedId) + readSignedShortSlot(spawn.skillAddends, signedId);
    }
    if (kind === 4 || kind === 0x18) {
      if (!instance) return -2;
      return getNpcSkill(instance, signedId) + readSignedShortSlot(spawn.skillAddends, signedId);
    }
    return -2;
  }

  function getCraftItemGradeTableValue(column, tierArg) {
    const clampedColumn = clampInt(column | 0, 0, 6);
    const clampedTier = clampInt(tierArg | 0, 1, 10);
    return f32(craftTableRows[clampedTier - 1][clampedColumn]);
  }

  function getBonusValueAdjByCraft(slotRecord, itemBase, column) {
    if (!slotRecord) return 0;
    const rawTier = Number(itemBase?.tier ?? 0) & 0xffff;
    const tierArg = Math.floor(rawTier / 10) - 1;
    const grade = Number(slotRecord.grade ?? 0) & 0xff;
    if (grade < 97 || grade > 111) return 0;
    return f32(getCraftItemGradeTableValue(column, tierArg) * (grade - 100));
  }

  function calcWeaponDamage(baseStat, itemBase, slotRecord, feature, trace) {
    const craft = getBonusValueAdjByCraft(slotRecord, itemBase, 0);
    trace?.push({
      function: 'get_bonus_value_adj_by_craft',
      column: 0,
      craft,
      grade: slotRecord?.grade ?? null,
      tier: itemBase?.tier ?? null,
    });
    for (let index = 0; index < 8; index += 1) {
      if (signedInt16(itemBase.features?.[index] ?? -1) === feature) {
        const value = signedInt16(itemBase.values?.[index] ?? 0);
        return truncTowardZero(((value + 100 + craft) / 100) * baseStat);
      }
    }
    return truncTowardZero(((100 + craft) / 100) * baseStat);
  }

  function calcWeaponMin(baseStat, itemBase, slotRecord, trace) {
    return calcWeaponDamage(baseStat, itemBase, slotRecord, -0x1591, trace);
  }

  function calcWeaponMax(baseStat, itemBase, slotRecord, trace) {
    return calcWeaponDamage(baseStat, itemBase, slotRecord, -0x1590, trace);
  }

  function snapshotCaches(attacker) {
    return {
      bbc: attacker.caches?.bbc ?? null,
      bc0: attacker.caches?.bc0 ?? null,
      bc4: attacker.caches?.bc4 ?? null,
    };
  }

  function writeCaches(attacker, values, trace) {
    attacker.caches ??= { bbc: 0, bc0: 0, bc4: 0 };
    const mapping = Object.freeze([
      ['bbc', 2],
      ['bc0', 1],
      ['bc4', 3],
    ]);
    for (const [field, column] of mapping) {
      attacker.caches[field] = f32(values[field]);
      trace?.push({
        function: 'write_craft_cache',
        offset: `0x${field === 'bbc' ? 'bbc' : field === 'bc0' ? 'bc0' : 'bc4'}`,
        column,
        field,
        value: attacker.caches[field],
      });
    }
  }

  function getPlayerDamage(attacker, slot, wantMax, trace = []) {
    const runtime = attacker.runtime ?? null;
    if (!runtime) return 0;
    const modeRaw = attacker.modeRaw | 0;
    const itemBase = runtime.equipment?.[slot] ?? null;
    const selectedStat = wantMax ? attacker.stat4c : attacker.stat58;
    const statIndex = modeRaw === 2 ? (wantMax ? 24 : 25) : (wantMax ? 14 : 15);
    const selectedStatBonus = getStatsBonus(statIndex, selectedStat);
    const local48 = modeRaw === 1 ? getStatsBonus(31, selectedStat) : 100;

    let minDamage;
    let maxDamage;
    let delay;
    let rawSkillForBonus;

    if (!itemBase) {
      if (modeRaw !== 0) return 0;
      rawSkillForBonus = getSpawnSkill(attacker, 0x0c);
      trace.push({
        function: 'get_spawn_skill',
        id: 0x0c,
        value: rawSkillForBonus,
      });
      const skillLevel = Math.max(0, rawSkillForBonus);
      const skillAttackCount = truncTowardZero(
        modelConstant('unarmed_damage_constant')
          + modelConstant('unarmed_skill_rate') * skillLevel,
      );
      delay = truncTowardZero(
        modelConstant('unarmed_delay_multiplier')
          * (
            modelConstant('unarmed_delay_base')
            - modelConstant('unarmed_delay_rate') * skillLevel
          ),
      );
      const attackProduct = truncTowardZero(skillAttackCount * delay);
      maxDamage = truncTowardZero(modelConstant('unarmed_max_ratio') * attackProduct);
      minDamage = truncTowardZero(modelConstant('unarmed_min_ratio') * attackProduct);
      if (wantMax === 1) {
        writeCaches(attacker, { bbc: 0, bc0: 0, bc4: 0 }, trace);
      }
    } else {
      if (itemBase.category === 0 || itemBase.category === 15) return 0;
      const weaponSkillIndex = getIndexWeaponSkill(itemBase.category);
      rawSkillForBonus = getSpawnSkill(attacker, weaponSkillIndex);
      trace.push(
        {
          function: 'get_index_weapon_skill',
          category: itemBase.category,
          value: weaponSkillIndex,
        },
        {
          function: 'get_spawn_skill',
          id: weaponSkillIndex,
          value: rawSkillForBonus,
        },
      );
      const slotRecord = runtime.slotRecords?.[slot] ?? null;
      maxDamage = calcWeaponMax(itemBase.baseMax, itemBase, slotRecord, trace);
      minDamage = calcWeaponMin(itemBase.baseMin, itemBase, slotRecord, trace);
      delay = itemBase.delayByte;
      if (wantMax === 1) {
        const craftCacheValues = { bbc: 0, bc0: 0, bc4: 0 };
        for (const [field, column] of [['bbc', 2], ['bc0', 1], ['bc4', 3]]) {
          craftCacheValues[field] = getBonusValueAdjByCraft(slotRecord, itemBase, column);
          trace.push({
            function: 'get_bonus_value_adj_by_craft',
            column,
            craft: craftCacheValues[field],
            grade: slotRecord?.grade ?? null,
            tier: itemBase?.tier ?? null,
          });
        }
        writeCaches(attacker, craftCacheValues, trace);
      }
    }

    const skillLevel = Math.max(0, rawSkillForBonus);
    const chosenDamage = wantMax === 1 ? maxDamage : minDamage;
    const baseDpsColumn = (modeRaw === 1 ? 8 : 0) + (attacker.class - 1);
    const dpsIndex = truncTowardZero(
      modelConstant('dps_index_level_scale') * (skillLevel * 10 + attacker.level + 1),
    );
    const baseDps = getMeleeBaseDps(baseDpsColumn, dpsIndex);
    const meleeSkillBonus = getSkillBonus(6, rawSkillForBonus + 2);
    const compatibleLevelRaw = getDpsCompatibleLevel(
      modeRaw,
      truncTowardZero(
        modelConstant('dps_level_index_scale')
          * ((maxDamage + minDamage) / ((delay * 2) / modelConstant('damage_percent'))),
      ),
    );
    const compatibleLevel = Math.min(compatibleLevelRaw, attacker.level);
    const weaponBonus = getCompWeaponBonus(0, compatibleLevel);
    const weaponTerm =
      modelConstant('weapon_damage_bonus_percent')
      * weaponBonus
      * modelConstant('weapon_damage_bonus_percent')
      * (chosenDamage * meleeSkillBonus);
    const delayTerm =
      modelConstant('unarmed_skill_rate')
      * delay
      * modelConstant('weapon_damage_bonus_percent')
      * baseDps;
    const value =
      modelConstant('weapon_damage_bonus_percent')
      * local48
      * (weaponTerm + delayTerm)
      * modelConstant('weapon_damage_bonus_percent')
      * selectedStatBonus;
    return truncTowardZero(value);
  }

  function getNpcDamage(npc, slot, wantMax, trace = []) {
    const runtime = npc.runtime ?? null;
    if (!runtime) return 0;
    const baseAttack = wantMax ? runtime.baseAttackMax : runtime.baseAttackMin;
    const itemBase = runtime.equipment?.[slot] ?? null;
    let weaponDamage = 0;
    if (itemBase) {
      if (itemBase.category === 0 || itemBase.category === 15) return 0;
      const slotRecord = runtime.slotRecords?.[slot] ?? null;
      weaponDamage = wantMax === 1
        ? calcWeaponMax(itemBase.baseMax, itemBase, slotRecord, trace)
        : calcWeaponMin(itemBase.baseMin, itemBase, slotRecord, trace);
    }
    const statValue = wantMax ? npc.stat4c : npc.stat58;
    const statBonus = getStatsBonus(wantMax ? 24 : 25, statValue);
    const weaponTerm = truncTowardZero(
      modelConstant('npc_weapon_attack_percent') * (weaponDamage * npc.level),
    );
    const baseTerm = truncTowardZero(
      modelConstant('npc_base_attack_percent') * (baseAttack * statBonus),
    );
    return weaponTerm + baseTerm;
  }

  function getSpawnOriginDelay(spawn, slot) {
    if (!spawn) return 10000;
    const kind = Number(spawn.kind ?? 0) & 0xfffe;
    if (kind === 2) {
      const instance = spawn.runtime;
      if (!instance) uncheckedNull('get_spawn_origin_delay', 'player instance');
      const itemBase = instance.equipment?.[slot] ?? null;
      if (!itemBase) {
        const rawSkill = getPlayerSkill(instance, 0x0c);
        return truncTowardZero(
          (
            modelConstant('origin_delay_base_multiplier')
            - modelConstant('origin_delay_skill_scale') * rawSkill
          ) * modelConstant('origin_delay_scale'),
        );
      }
      if (itemBase.category === 0 || itemBase.category === 15) return 10000;
      return itemBase.delayByte;
    }
    if (kind === 4 || kind === 0x18) {
      const instance = spawn.runtime;
      if (!instance) return 10000;
      return instance.npcOriginDelay;
    }
    return 10000;
  }

  function getPlayerDelay(spawn, slot) {
    const instance = spawn?.runtime;
    if (!instance) uncheckedNull('get_player_delay', 'player instance');
    const itemBase = instance.equipment?.[slot] ?? null;
    if (!itemBase) {
      if ((spawn.modeRaw | 0) !== 0) return 0;
      const rawSkill = getSpawnSkill(spawn, 0x0c);
      const skillLevel = Math.max(0, rawSkill);
      return truncTowardZero(
        (
          modelConstant('damage_unarmed_delay_base_multiplier')
          - modelConstant('damage_unarmed_skill_delay_scale') * skillLevel
        ) * modelConstant('damage_unarmed_delay_scale'),
      );
    }
    if (itemBase.category === 0 || itemBase.category === 15) return 0;
    return itemBase.delayByte;
  }

  function getNpcDelay(spawn, slot) {
    const instance = spawn?.runtime;
    if (!instance) uncheckedNull('get_npc_delay', 'npc instance');
    const itemBase = instance.equipment?.[slot] ?? null;
    if (!itemBase) return instance.npcOriginDelay;
    if (itemBase.category === 0 || itemBase.category === 15) return 0;
    return itemBase.delayByte;
  }

  function getSpawnDelay(spawn, slot) {
    if (!spawn) uncheckedNull('get_spawn_delay', 'spawn argument');
    const kind = Number(spawn.kind ?? 0) & 0xfffe;
    if (kind === 2) return getPlayerDelay(spawn, slot);
    if (kind === 4 || kind === 0x18) return getNpcDelay(spawn, slot);
    return 0;
  }

  function spawnAdjustDelay(spawn) {
    if (!spawn) return { errorRoutineCalled: true, skipped: false, originCalls: [] };
    const before = {
      cache19c: spawn.delayCache19c ?? null,
      cache1ac: spawn.delayCache1ac ?? null,
    };
    if (((spawn.flags170 ?? 0) & 0x200) !== 0) {
      return {
        errorRoutineCalled: false,
        skipped: true,
        originCalls: [],
        before,
        after: before,
      };
    }
    const modifier = clampInt((spawn.modifierBA4 ?? 0) + (spawn.modifierBA8 ?? 0), -90, 100);
    const scaled = (origin) => truncTowardZero((origin * 100) / (100 + modifier));
    const mode = spawn.modeRaw | 0;
    const originCalls = [];
    let cache19c;
    let cache1ac;
    if (mode === 0) {
      originCalls.push(1, 0);
      cache19c = scaled(getSpawnOriginDelay(spawn, 1));
      cache1ac = scaled(getSpawnOriginDelay(spawn, 0));
    } else if (mode === 1) {
      originCalls.push(2);
      cache19c = scaled(getSpawnOriginDelay(spawn, 2));
      cache1ac = 10000;
    } else if (mode === 2) {
      originCalls.push(3);
      cache19c = scaled(getSpawnOriginDelay(spawn, 3));
      cache1ac = 10000;
    } else {
      cache19c = 10000;
      cache1ac = 10000;
    }
    spawn.delayCache19c = cache19c;
    spawn.delayCache1ac = cache1ac;
    return {
      errorRoutineCalled: false,
      skipped: false,
      modifier,
      mode,
      originCalls,
      before,
      after: { cache19c, cache1ac },
    };
  }

  function isSpawnCasting(spawn) {
    if (!spawn) uncheckedNull('is_spawn_casting', 'spawn argument');
    const castState = spawn.casting ?? null;
    if (!castState) return 0;
    if ((castState.state24 ?? 0) === 0) return 0;
    if (!castState.linked) uncheckedNull('is_spawn_casting', 'linked cast pointer');
    return castState.linked.value16c | 0;
  }

  function activeGroupSlots(group) {
    if (group === 0) return [0, 1];
    if (group === 1) return [2];
    if (group === 2) return [3, 4];
    return [];
  }

  function spawnChangeActiveWeapon(spawn, oldGroup, newGroup) {
    const trace = [];
    if (oldGroup === newGroup) return { result: 0, gate: 'same-group', strips: [], wears: [], trace };
    trace.push({ gate: 'same-group', passed: true });
    if (isSpawnCasting(spawn) !== 0) {
      trace.push({ gate: 'not-casting', passed: false });
      return { result: 0, gate: 'casting', strips: [], wears: [], trace };
    }
    trace.push({ gate: 'not-casting', passed: true });
    const itemBases = spawn.itemBases ?? [];
    const slotRecords = spawn.slotRecords ?? [];
    if (newGroup === 1 && !itemBases[2]) {
      trace.push({ gate: 'new-group-1-slot-2', passed: false });
      return { result: 0, gate: 'missing-new-primary', strips: [], wears: [], trace };
    }
    trace.push({ gate: 'new-group-1-slot-2', passed: newGroup !== 1 || Boolean(itemBases[2]) });
    if (newGroup === 2 && !itemBases[3]) {
      trace.push({ gate: 'new-group-2-slot-3', passed: false });
      return { result: 0, gate: 'missing-new-secondary', strips: [], wears: [], trace };
    }
    trace.push({ gate: 'new-group-2-slot-3', passed: newGroup !== 2 || Boolean(itemBases[3]) });
    const strips = activeGroupSlots(oldGroup)
      .filter((slot) => Boolean(itemBases[slot]))
      .map((slot) => ({
        function: 'spawn_strip_single_item',
        slot,
        itemBase: itemBases[slot],
        slotRecord: slotRecords[slot] ?? null,
      }));
    const wears = activeGroupSlots(newGroup)
      .filter((slot) => Boolean(itemBases[slot]))
      .map((slot) => ({
        function: 'spawn_wear_single_item',
        slot,
        itemBase: itemBases[slot],
        slotRecord: slotRecords[slot] ?? null,
      }));
    return { result: 1, gate: 'executed', strips, wears, trace: [...trace, { gates: ['strip-old', 'wear-new'] }] };
  }

  function isDualWielding(spawn) {
    if (!spawn) uncheckedNull('is_dual_wielding', 'spawn argument');
    const value = spawn.secondaryCategory1b0 | 0;
    return value > 1 && value <= 7;
  }

  function spawnDuelwieldProbability(spawn, roll) {
    const skill = getSpawnSkill(spawn, 0x12);
    const slot1OriginDelay = getSpawnOriginDelay(spawn, 1);
    const slot0OriginDelay = getSpawnOriginDelay(spawn, 0);
    const dualProb = getDualProbability(skill + 2, spawn.level);
    const delayMod = getDualDelayMod(slot1OriginDelay, slot0OriginDelay);
    const threshold = truncTowardZero(
      modelConstant('dual_probability_percent') * (dualProb * delayMod),
    );
    return {
      rolled: true,
      skill,
      slot1OriginDelay,
      slot0OriginDelay,
      dualProb,
      delayMod,
      threshold,
      roll,
      success: roll <= threshold,
    };
  }

  function spawnAttackTimes() {
    return 1;
  }

  function spawnBattleCastBoundary(attacker, defender, skillValue, hand, callSite) {
    return {
      entry: '0x080c262c',
      callSite,
      hand,
      skillValue,
      attackerKind: attacker.kind ?? null,
      defenderBfc: defender.bfc ?? null,
      entryInvoked: true,
      sideEffectsResolved: false,
    };
  }

  function simulateMeleeOrchestration(input) {
    const attacker = input.attacker;
    const defender = input.defender;
    const attackTimes = spawnAttackTimes();
    const activeMode = attacker.modeRaw | 0;
    const class30 = attacker.class | 0;
    const dualGateRolled = activeMode === 0 && class30 === 3;
    const probability = dualGateRolled
      ? spawnDuelwieldProbability(attacker, input.dualRoll)
      : { rolled: false, success: false, threshold: null, dualProb: null, delayMod: null };
    const secondaryCategory1b0 = attacker.secondaryCategory1b0 | 0;
    const secondaryEligible =
      probability.success === true && activeMode === 0 && secondaryCategory1b0 !== 10;
    const attackCalls = [];
    for (let index = 0; index < attackTimes; index += 1) {
      attackCalls.push({ call: 'primary_melee_attack', entry: '0x080b9e84', callSite: '0x080ba469' });
      if (secondaryEligible) {
        attackCalls.push({
          call: 'secondary_melee_attack',
          entry: '0x080ba0d8',
          callSite: '0x080ba4aa',
        });
      }
    }
    const gateTrace = [];
    const bfcPass = (defender.bfc | 0) === 0;
    gateTrace.push({ gate: 'defender.bfc==0', passed: bfcPass });
    let castingPass = false;
    if (bfcPass) {
      const castingValue = isSpawnCasting(defender);
      castingPass = castingValue !== 0;
      gateTrace.push({ gate: 'is_spawn_casting!=0', passed: castingPass, observed: castingValue });
    }
    let killPass = false;
    if (bfcPass && castingPass) {
      killPass = (input.killResult | 0) !== 1;
      gateTrace.push({ gate: 'killResult!=1', passed: killPass, observed: input.killResult });
    }
    let damagePass = false;
    if (bfcPass && castingPass && killPass) {
      damagePass = (input.totalDamage | 0) !== 0;
      gateTrace.push({
        gate: 'totalDamage!=0',
        passed: damagePass,
        observed: input.totalDamage,
      });
    }
    const battleCastCalls = [];
    const battleCastSkips = [];
    if (bfcPass && castingPass && killPass && damagePass) {
      const castHand = (hand, offsetName, category, hit, callSite) => {
        if (!hit) return;
        const weaponSkillId = getSpawnWeaponSkillId(category);
        if (weaponSkillId === 0) {
          battleCastSkips.push({ hand, offset: offsetName, reason: 'weaponSkillIdZero', category });
          return;
        }
        const skillValue = getSpawnSkill(attacker, weaponSkillId);
        battleCastCalls.push(
          spawnBattleCastBoundary(attacker, defender, skillValue, hand, callSite),
        );
      };
      castHand(
        'primary',
        '0x1a0',
        attacker.mainHandCategory1a0,
        input.primaryHit,
        '0x080ba738',
      );
      castHand(
        'secondary',
        '0x1b0',
        attacker.secondaryCategory1b0,
        input.secondaryHit && secondaryEligible,
        '0x080ba78b',
      );
    }
    return {
      attackTimes,
      dualGateRolled,
      probability,
      secondaryEligible,
      attackCalls,
      gateTrace,
      battleCastCalls,
      battleCastSkips,
    };
  }

  return {
    getAttackVs,
    getProbability,
    getStatsBonus,
    getSkillBonus,
    getMeleeBaseDps,
    getDualProbability,
    getDualDelayMod,
    getDpsCompatibleLevel,
    getCompWeaponBonus,
    getSpawnWeaponSkillId,
    getIndexWeaponSkill,
    getPlayerSkill,
    getNpcSkill,
    getSpawnSkill,
    getCraftItemGradeTableValue,
    getBonusValueAdjByCraft,
    calcWeaponMin,
    calcWeaponMax,
    getPlayerDamage,
    getNpcDamage,
    getSpawnOriginDelay,
    getPlayerDelay,
    getNpcDelay,
    getSpawnDelay,
    spawnAdjustDelay,
    isSpawnCasting,
    spawnChangeActiveWeapon,
    isDualWielding,
    spawnDuelwieldProbability,
    spawnAttackTimes,
    simulateMeleeOrchestration,
    snapshotCaches,
  };
}

const model = createE120Model({
  parsedTables: tables,
  decodedJumpTables: jumpTables,
  constants: floatConstantByName,
  craftTableRows: craftRows,
});

function checkEqual(id, statement, actual, expected, extra = {}) {
  const matched = isDeepStrictEqual(actual, expected);
  addAssertion('fixture', id, statement, matched, {
    actual,
    expected,
    ...extra,
  });
  return actual;
}

function capturedError(functionName, callback) {
  try {
    callback();
  } catch (error) {
    return `${functionName}:${error.message}`;
  }
  return `${functionName}:no-error`;
}

const fixtureEvidence = {
  jumpTables: {},
  skills: {},
  craft: {},
  damage: {},
  delays: {},
  activeWeapon: {},
  dualWield: {},
  battleCast: {},
};

const spawnWeaponSkillTableCases = [
  [-1, 0],
  [0, 0],
  [1, 0],
  [2, 6],
  [3, 7],
  [4, 8],
  [5, 9],
  [6, 10],
  [7, 79],
  [8, 11],
  [9, 12],
  [10, 13],
  [11, 14],
  [12, 0],
];
const spawnWeaponSkillTableActual = spawnWeaponSkillTableCases.map(([category]) => (
  model.getSpawnWeaponSkillId(category)
));
checkEqual(
  'jump_table.spawn_weapon_skill.fixture',
  'get_spawn_weapon_skill_id maps category 2..11 and returns 0 outside',
  spawnWeaponSkillTableActual,
  spawnWeaponSkillTableCases.map(([, expected]) => expected),
);
fixtureEvidence.jumpTables.spawnWeaponSkill = {
  inputs: spawnWeaponSkillTableCases.map(([category]) => category),
  outputs: spawnWeaponSkillTableActual,
};

const indexWeaponSkillCases = [
  [-1, 0],
  [0, 0],
  [1, 6],
  [2, 6],
  [3, 7],
  [4, 7],
  [5, 8],
  [6, 8],
  [7, 9],
  [8, 9],
  [9, 9],
  [10, 9],
  [11, 10],
  [12, 10],
  [13, 11],
  [14, 11],
  [15, 13],
  [16, 14],
  [17, 14],
  [18, 48],
  [19, 49],
  [20, 52],
  [21, 0],
];
const indexWeaponSkillActual = indexWeaponSkillCases.map(([index]) => (
  model.getIndexWeaponSkill(index)
));
checkEqual(
  'jump_table.index_weapon_skill.fixture',
  'get_index_weapon_skill maps index 1..20 and returns 0 outside',
  indexWeaponSkillActual,
  indexWeaponSkillCases.map(([, expected]) => expected),
);
fixtureEvidence.jumpTables.indexWeaponSkill = {
  inputs: indexWeaponSkillCases.map(([index]) => index),
  outputs: indexWeaponSkillActual,
};

const playerSkills = Array(81).fill(0);
playerSkills[0] = 11;
playerSkills[6] = 20;
playerSkills[7] = 17;
playerSkills[12] = -1;
playerSkills[18] = 4;
playerSkills[80] = -7;
const npcSkills = Array(81).fill(0);
npcSkills[6] = 10;
npcSkills[18] = 2;
npcSkills[80] = -5;
const sharedRuntime = {
  playerSkills,
  npcSkills,
  equipment: {},
  slotRecords: {},
};

const playerSkillCases = [-1, 0, 80, 81];
const playerSkillValues = playerSkillCases.map((id) => model.getPlayerSkill(sharedRuntime, id));
checkEqual(
  'skill.player.bounds_and_signed',
  'get_player_skill bounds id to 0..80 and reads signed short values',
  playerSkillValues,
  [-2, 11, -7, -2],
);
const npcSkillValues = playerSkillCases.map((id) => model.getNpcSkill(sharedRuntime, id));
checkEqual(
  'skill.npc.bounds_and_signed',
  'get_npc_skill bounds id to 0..80 and reads signed short values',
  npcSkillValues,
  [-2, 0, -5, -2],
);
checkEqual(
  'skill.instance_null_returns_minus_two',
  'player and npc skill getters return -2 for a null instance or out-of-range id',
  [
    model.getPlayerSkill(null, 6),
    model.getNpcSkill(null, 6),
    model.getPlayerSkill(sharedRuntime, -1),
    model.getNpcSkill(sharedRuntime, 81),
  ],
  [-2, -2, -2, -2],
);
fixtureEvidence.skills.getters = {
  playerCases: playerSkillCases,
  playerValues: playerSkillValues,
  npcCases: playerSkillCases,
  npcValues: npcSkillValues,
};

const spawnSkillAddends = { 0: 99, 6: 3, 12: -1, 18: 0, 80: -2, 81: 7 };
const pcSkillSpawn = {
  kind: 2,
  runtime: sharedRuntime,
  skillAddends: spawnSkillAddends,
};
const npcSkillSpawn = {
  kind: 4,
  runtime: sharedRuntime,
  skillAddends: { 6: -4, 18: 0, 80: 2, 81: 7 },
};
const spawnSkillCases = [0, 6, 12, 80, 81];
const spawnSkillValues = spawnSkillCases.map((id) => model.getSpawnSkill(pcSkillSpawn, id));
checkEqual(
  'skill.spawn.pc_and_overflow',
  'get_spawn_skill adds signed spawn delta to bounded PC skill and preserves id=81 overflow defect',
  spawnSkillValues,
  [-2, 23, -2, -9, 5],
);
const npcSpawnSkillValues = spawnSkillCases.map((id) => model.getSpawnSkill(npcSkillSpawn, id));
checkEqual(
  'skill.spawn.npc_and_overflow',
  'get_spawn_skill adds signed spawn delta to bounded NPC skill and preserves id=81 overflow defect',
  npcSpawnSkillValues,
  [-2, 6, 0, -3, 5],
);
checkEqual(
  'skill.spawn.kind_mask_and_invalid',
  'get_spawn_skill masks kind with 0xfffe and returns -2 for null or unsupported kinds',
  [
    model.getSpawnSkill({ ...pcSkillSpawn, kind: 3 }, 6),
    model.getSpawnSkill({ ...npcSkillSpawn, kind: 5 }, 6),
    model.getSpawnSkill({ ...npcSkillSpawn, kind: 0x18 }, 6),
    model.getSpawnSkill({ ...pcSkillSpawn, runtime: null }, 6),
    model.getSpawnSkill(null, 6),
    model.getSpawnSkill({ ...pcSkillSpawn, kind: 8 }, 6),
  ],
  [23, 6, 6, -2, -2, -2],
);
fixtureEvidence.skills.spawn = {
  cases: spawnSkillCases,
  pc: spawnSkillValues,
  npc: npcSpawnSkillValues,
  pcOverflowDetail: {
    id: 81,
    boundedPlayerValue: model.getPlayerSkill(sharedRuntime, 81),
    addend: spawnSkillAddends[81],
    result: model.getSpawnSkill(pcSkillSpawn, 81),
  },
};

const tier40ItemWithSentinelGrade = {
  category: 1,
  baseMin: 40,
  baseMax: 80,
  delayByte: 50,
  tier: 40,
  grade: 97,
  features: [-0x1592, -0x1591, -0x1590, -1, -1, -1, -1, -1],
  values: [300, 20, -10, 222, 333, 444, 555, 666],
};
const grade103RecordWithSentinelTier = {
  grade: 103,
  tier: 70,
  category: 15,
  delayByte: 99,
};
const f32Craft1667 = f32(1.667);
const expectedCraft3 = f32(3 * f32Craft1667);
const expectedCraft1 = f32(3 * f32(0.611));
const expectedCraft2 = f32(3 * f32(1.667));
const expectedCraft3Column = f32(3 * f32(1.019));
checkEqual(
  'craft.getter_clamp_and_f32',
  'craft getter clamps tier 1..10 and column 0..6 and returns f32 cells',
  [
    model.getCraftItemGradeTableValue(0, 3),
    model.getCraftItemGradeTableValue(-5, 0),
    model.getCraftItemGradeTableValue(99, 999),
  ],
  [
    f32Craft1667,
    f32Craft1667,
    f32(0.667),
  ],
);
checkEqual(
  'craft.bonus_nominal_f32',
  'grade 103 and tier 40 produce the f32 craft bonus for every tested column',
  [
    model.getBonusValueAdjByCraft(grade103RecordWithSentinelTier, tier40ItemWithSentinelGrade, 0),
    model.getBonusValueAdjByCraft(grade103RecordWithSentinelTier, tier40ItemWithSentinelGrade, 1),
    model.getBonusValueAdjByCraft(grade103RecordWithSentinelTier, tier40ItemWithSentinelGrade, 2),
    model.getBonusValueAdjByCraft(grade103RecordWithSentinelTier, tier40ItemWithSentinelGrade, 3),
  ],
  [expectedCraft3, expectedCraft1, expectedCraft2, expectedCraft3Column],
);
checkEqual(
  'craft.grade_and_null_gates',
  'craft bonus returns 0 for null record, grade 96, grade 100, and grade 112',
  [
    model.getBonusValueAdjByCraft(null, tier40ItemWithSentinelGrade, 0),
    model.getBonusValueAdjByCraft({ grade: 96, tier: 70 }, tier40ItemWithSentinelGrade, 0),
    model.getBonusValueAdjByCraft({ grade: 100, tier: 70 }, tier40ItemWithSentinelGrade, 0),
    model.getBonusValueAdjByCraft({ grade: 112, tier: 70 }, tier40ItemWithSentinelGrade, 0),
  ],
  [0, 0, 0, 0],
);
checkEqual(
  'craft.grade_97_and_111_edges',
  'craft bonus accepts inclusive grade edges 97 and 111',
  [
    model.getBonusValueAdjByCraft({ grade: 97, tier: 70 }, tier40ItemWithSentinelGrade, 0),
    model.getBonusValueAdjByCraft({ grade: 111, tier: 70 }, tier40ItemWithSentinelGrade, 0),
  ],
  [f32(-3 * f32Craft1667), f32(11 * f32Craft1667)],
);
const itemWithTier100AndSentinelGrade = {
  ...tier40ItemWithSentinelGrade,
  tier: 100,
  grade: 103,
};
checkEqual(
  'craft.field_separation_sentinels',
  'craft bonus reads grade only from slotRecord and tier only from itemBase',
  [
    model.getBonusValueAdjByCraft(grade103RecordWithSentinelTier, tier40ItemWithSentinelGrade, 1),
    model.getBonusValueAdjByCraft({ grade: 97, tier: 70 }, { ...tier40ItemWithSentinelGrade, grade: 103 }, 1),
    model.getBonusValueAdjByCraft(grade103RecordWithSentinelTier, itemWithTier100AndSentinelGrade, 1),
  ],
  [expectedCraft1, f32(-3 * f32(0.611)), f32(3 * f32(0.944))],
);
fixtureEvidence.craft.bonus = {
  itemBase: {
    tier: 40,
    sentinelGrade: 97,
  },
  slotRecord: {
    grade: 103,
    sentinelTier: 70,
  },
  itemBaseCol0: model.getBonusValueAdjByCraft(
    grade103RecordWithSentinelTier,
    tier40ItemWithSentinelGrade,
    0,
  ),
  slotColumns: {
    '0xbbc': model.getBonusValueAdjByCraft(
      grade103RecordWithSentinelTier,
      tier40ItemWithSentinelGrade,
      2,
    ),
    '0xbc0': model.getBonusValueAdjByCraft(
      grade103RecordWithSentinelTier,
      tier40ItemWithSentinelGrade,
      1,
    ),
    '0xbc4': model.getBonusValueAdjByCraft(
      grade103RecordWithSentinelTier,
      tier40ItemWithSentinelGrade,
      3,
    ),
  },
};

const featureCraftTrace = [];
const craftFeatureMin = model.calcWeaponMin(
  40,
  tier40ItemWithSentinelGrade,
  grade103RecordWithSentinelTier,
  featureCraftTrace,
);
const craftFeatureMax = model.calcWeaponMax(
  80,
  tier40ItemWithSentinelGrade,
  grade103RecordWithSentinelTier,
  featureCraftTrace,
);
checkEqual(
  'craft.calc_feature_separated_values',
  'calc_weapon_damage_min/max match feature sentinels, values, and nonzero craft',
  [craftFeatureMin, craftFeatureMax],
  [50, 76],
);
checkEqual(
  'craft.calc_feature_trace',
  'min and max each query craft column 0 before selecting their own feature value',
  featureCraftTrace.map((entry) => [entry.column, entry.craft, entry.grade, entry.tier]),
  [
    [0, expectedCraft3, 103, 40],
    [0, expectedCraft3, 103, 40],
  ],
);
const fallbackItem = {
  ...tier40ItemWithSentinelGrade,
  features: [-1, -1, -1, -1, -1, -1, -1, -1],
};
checkEqual(
  'craft.calc_fallback_and_null_record',
  'weapon damage uses 100-baseline fallback without feature match and handles null record',
  [
    model.calcWeaponMin(40, fallbackItem, grade103RecordWithSentinelTier),
    model.calcWeaponMax(80, fallbackItem, grade103RecordWithSentinelTier),
    model.calcWeaponMin(40, fallbackItem, null),
    model.calcWeaponMax(80, fallbackItem, null),
  ],
  [42, 84, 40, 80],
);
fixtureEvidence.craft.weaponFeature = {
  min: craftFeatureMin,
  max: craftFeatureMax,
  minTrace: featureCraftTrace[0],
  maxTrace: featureCraftTrace[1],
};

function createItem(overrides = {}) {
  return {
    category: 1,
    baseMin: 40,
    baseMax: 80,
    delayByte: 50,
    tier: 40,
    grade: 97,
    features: [-1, -1, -1, -1, -1, -1, -1, -1],
    values: [0, 0, 0, 0, 0, 0, 0, 0],
    ...overrides,
  };
}

function createPlayer({
  equipment = {},
  slotRecords = {},
  modeRaw = 0,
  caches = { bbc: 9, bc0: 8, bc4: 7 },
  playerSkills: skills = Array(81).fill(0),
  skillAddends = {},
} = {}) {
  return {
    kind: 2,
    runtime: {
      equipment,
      slotRecords,
      playerSkills: skills,
      npcSkills: Array(81).fill(0),
    },
    skillAddends,
    class: 1,
    level: 1,
    stat58: 1,
    stat4c: 1,
    modeRaw,
    caches,
  };
}

function createNpc({
  equipment = {},
  slotRecords = {},
  baseAttackMin = 200,
  baseAttackMax = 300,
  npcOriginDelay = 77,
} = {}) {
  return {
    kind: 4,
    runtime: {
      equipment,
      slotRecords,
      playerSkills: Array(81).fill(0),
      npcSkills: Array(81).fill(0),
      baseAttackMin,
      baseAttackMax,
      npcOriginDelay,
    },
    skillAddends: {},
    level: 10,
    stat58: 1,
    stat4c: 1,
    modeRaw: 0,
  };
}

const e84WeaponItem = createItem();
const e84PlayerMode0 = createPlayer({
  equipment: { 0: e84WeaponItem, 1: e84WeaponItem, 2: e84WeaponItem, 3: e84WeaponItem },
});
const e84PlayerMode1 = createPlayer({
  equipment: { 0: e84WeaponItem, 1: e84WeaponItem, 2: e84WeaponItem, 3: e84WeaponItem },
  modeRaw: 1,
});
const e84PlayerMode2 = createPlayer({
  equipment: { 0: e84WeaponItem, 1: e84WeaponItem, 2: e84WeaponItem, 3: e84WeaponItem },
  modeRaw: 2,
});
const e84UnarmedPlayer = createPlayer();
checkEqual(
  'damage.player_e84_craft_zero',
  'craft-zero PC fixtures preserve E84 values 45/61, 43/58, 42/66, and unarmed 8/10',
  [
    model.getPlayerDamage(e84PlayerMode0, 1, 0),
    model.getPlayerDamage(e84PlayerMode0, 1, 1),
    model.getPlayerDamage(e84PlayerMode1, 2, 0),
    model.getPlayerDamage(e84PlayerMode1, 2, 1),
    model.getPlayerDamage(e84PlayerMode2, 3, 0),
    model.getPlayerDamage(e84PlayerMode2, 3, 1),
    model.getPlayerDamage(e84UnarmedPlayer, 0, 0),
    model.getPlayerDamage(e84UnarmedPlayer, 0, 1),
  ],
  [45, 61, 43, 58, 42, 66, 8, 10],
);
checkEqual(
  'damage.player_e84_slot0_and_gates',
  'E84 slot0 matches, mode1 empty slot returns 0, null runtime returns 0, and category 0/15 return 0',
  [
    model.getPlayerDamage(e84PlayerMode0, 0, 0),
    model.getPlayerDamage(
      createPlayer({ modeRaw: 1 }),
      1,
      0,
    ),
    model.getPlayerDamage(
      { ...e84PlayerMode0, runtime: null },
      1,
      0,
    ),
    model.getPlayerDamage(
      createPlayer({ equipment: { 1: createItem({ category: 0 }) } }),
      1,
      0,
    ),
    model.getPlayerDamage(
      createPlayer({ equipment: { 1: createItem({ category: 15 }) } }),
      1,
      1,
    ),
  ],
  [45, 0, 0, 0, 0],
);

const craftEquipment = {
  0: fallbackItem,
  1: fallbackItem,
  2: fallbackItem,
  3: fallbackItem,
};
const craftSlotRecords = {
  0: grade103RecordWithSentinelTier,
  1: grade103RecordWithSentinelTier,
  2: grade103RecordWithSentinelTier,
  3: grade103RecordWithSentinelTier,
};
const craftPlayerMode0 = createPlayer({
  equipment: craftEquipment,
  slotRecords: craftSlotRecords,
});
const craftPlayerMode1 = createPlayer({
  equipment: craftEquipment,
  slotRecords: craftSlotRecords,
  modeRaw: 1,
});
const craftPlayerMode2 = createPlayer({
  equipment: craftEquipment,
  slotRecords: craftSlotRecords,
  modeRaw: 2,
});
checkEqual(
  'damage.player_e120_craft_modes',
  'nonzero craft fixture yields PC 47/64, 44/60, and 43/69 across modes 0..2',
  [
    model.getPlayerDamage(craftPlayerMode0, 1, 0),
    model.getPlayerDamage(craftPlayerMode0, 1, 1),
    model.getPlayerDamage(craftPlayerMode1, 2, 0),
    model.getPlayerDamage(craftPlayerMode1, 2, 1),
    model.getPlayerDamage(craftPlayerMode2, 3, 0),
    model.getPlayerDamage(craftPlayerMode2, 3, 1),
  ],
  [47, 64, 44, 60, 43, 69],
);
const playerMaxTrace = [];
const craftPlayerMax = model.getPlayerDamage(craftPlayerMode0, 1, 1, playerMaxTrace);
const playerMinTrace = [];
const craftPlayerMinAttacker = createPlayer({
  equipment: craftEquipment,
  slotRecords: craftSlotRecords,
  caches: { bbc: 91, bc0: 92, bc4: 93 },
});
const craftPlayerMin = model.getPlayerDamage(craftPlayerMinAttacker, 1, 0, playerMinTrace);
checkEqual(
  'damage.player_craft_trace_order',
  'max calls craft columns 0,0,2,1,3 and writes caches; min calls only columns 0,0 and leaves caches untouched',
  {
    maxValue: craftPlayerMax,
    maxCraftColumns: playerMaxTrace
      .filter((entry) => entry.function === 'get_bonus_value_adj_by_craft')
      .map((entry) => entry.column),
    maxCacheWrites: playerMaxTrace
      .filter((entry) => entry.function === 'write_craft_cache')
      .map((entry) => [entry.offset, entry.column, entry.value]),
    minValue: craftPlayerMin,
    minCraftColumns: playerMinTrace
      .filter((entry) => entry.function === 'get_bonus_value_adj_by_craft')
      .map((entry) => entry.column),
    minCaches: model.snapshotCaches(craftPlayerMinAttacker),
  },
  {
    maxValue: 64,
    maxCraftColumns: [0, 0, 2, 1, 3],
    maxCacheWrites: [
      ['0xbbc', 2, expectedCraft2],
      ['0xbc0', 1, expectedCraft1],
      ['0xbc4', 3, expectedCraft3Column],
    ],
    minValue: 47,
    minCraftColumns: [0, 0],
    minCaches: { bbc: 91, bc0: 92, bc4: 93 },
  },
);
const unarmedMaxAttacker = createPlayer({ caches: { bbc: 11, bc0: 12, bc4: 13 } });
const unarmedMaxTrace = [];
const unarmedMax = model.getPlayerDamage(unarmedMaxAttacker, 0, 1, unarmedMaxTrace);
const unarmedMinAttacker = createPlayer({ caches: { bbc: 21, bc0: 22, bc4: 23 } });
const unarmedMinTrace = [];
const unarmedMin = model.getPlayerDamage(unarmedMinAttacker, 0, 0, unarmedMinTrace);
checkEqual(
  'damage.player_unarmed_cache_contract',
  'unarmed max zeroes three craft caches; unarmed min performs no write or clear',
  {
    max: unarmedMax,
    maxCaches: model.snapshotCaches(unarmedMaxAttacker),
    maxTrace: unarmedMaxTrace,
    min: unarmedMin,
    minCaches: model.snapshotCaches(unarmedMinAttacker),
    minTrace: unarmedMinTrace,
  },
  {
    max: 10,
    maxCaches: { bbc: 0, bc0: 0, bc4: 0 },
    maxTrace: [
      { function: 'get_spawn_skill', id: 0x0c, value: 0 },
      { function: 'write_craft_cache', offset: '0xbbc', column: 2, field: 'bbc', value: 0 },
      { function: 'write_craft_cache', offset: '0xbc0', column: 1, field: 'bc0', value: 0 },
      { function: 'write_craft_cache', offset: '0xbc4', column: 3, field: 'bc4', value: 0 },
    ],
    min: 8,
    minCaches: { bbc: 21, bc0: 22, bc4: 23 },
    minTrace: [{ function: 'get_spawn_skill', id: 0x0c, value: 0 }],
  },
);
const nonzeroPlayerSkills = Array(81).fill(0);
nonzeroPlayerSkills[7] = 20;
const nonzeroSkillPlayer = createPlayer({
  equipment: { 1: createItem({ category: 3 }) },
  playerSkills: nonzeroPlayerSkills,
  skillAddends: { 7: 2 },
});
const nonzeroSkillTrace = [];
const nonzeroSkillDamage = model.getPlayerDamage(nonzeroSkillPlayer, 1, 0, nonzeroSkillTrace);
const zeroSkillPlayer = createPlayer({
  equipment: { 1: createItem({ category: 3 }) },
});
const zeroSkillDamage = model.getPlayerDamage(zeroSkillPlayer, 1, 0);
checkEqual(
  'damage.player_weapon_skill_chain',
  'get_player_damage resolves category through index->spawn skill and uses the resulting level',
  {
    trace: nonzeroSkillTrace.filter((entry) => (
      entry.function === 'get_index_weapon_skill' || entry.function === 'get_spawn_skill'
    )),
    differsFromZeroSkill: nonzeroSkillDamage !== zeroSkillDamage,
    nonzeroSkillDamage,
    zeroSkillDamage,
  },
  {
    trace: [
      { function: 'get_index_weapon_skill', category: 3, value: 7 },
      { function: 'get_spawn_skill', id: 7, value: 22 },
    ],
    differsFromZeroSkill: true,
    nonzeroSkillDamage: 1040,
    zeroSkillDamage: 45,
  },
);
const playerBlockedAttacker = createPlayer({
  equipment: { 1: createItem({ category: 0 }) },
  caches: { bbc: 5, bc0: 6, bc4: 7 },
});
const playerBlockedTrace = [];
checkEqual(
  'damage.player_category_block_trace',
  'category 0 returns before skill resolution and before cache writes',
  {
    damage: model.getPlayerDamage(playerBlockedAttacker, 1, 1, playerBlockedTrace),
    caches: model.snapshotCaches(playerBlockedAttacker),
    trace: playerBlockedTrace,
  },
  {
    damage: 0,
    caches: { bbc: 5, bc0: 6, bc4: 7 },
    trace: [],
  },
);
fixtureEvidence.damage.player = {
  e84CraftZero: {
    mode0: [45, 61],
    mode1: [43, 58],
    mode2: [42, 66],
    unarmed: [8, 10],
  },
  e120Craft: {
    craftOnlyMinMax: [42, 84],
    featureSentinelMinMax: [craftFeatureMin, craftFeatureMax],
    mode0: [47, 64],
    mode1: [44, 60],
    mode2: [43, 69],
    cachesAfterMax: model.snapshotCaches(craftPlayerMode0),
  },
  skillChain: {
    category: 3,
    resolvedSkillIndex: 7,
    resolvedSkillRaw: 22,
    damage: nonzeroSkillDamage,
    zeroSkillDamage,
  },
};

const npcUnarmed = createNpc();
const npcE84Weapon = createNpc({
  equipment: { 1: e84WeaponItem },
});
const npcCraftWeapon = createNpc({
  equipment: { 1: fallbackItem },
  slotRecords: { 1: grade103RecordWithSentinelTier },
});
checkEqual(
  'damage.npc_e84_and_e120',
  'NPC damage yields 161/248 unarmed, 168/263 craft-zero weapon, and 169/264 nonzero craft',
  [
    model.getNpcDamage(npcUnarmed, 1, 0),
    model.getNpcDamage(npcUnarmed, 1, 1),
    model.getNpcDamage(npcE84Weapon, 1, 0),
    model.getNpcDamage(npcE84Weapon, 1, 1),
    model.getNpcDamage(npcCraftWeapon, 1, 0),
    model.getNpcDamage(npcCraftWeapon, 1, 1),
  ],
  [161, 248, 168, 263, 169, 264],
);
const npcMaxTrace = [];
const npcCraftMax = model.getNpcDamage(npcCraftWeapon, 1, 1, npcMaxTrace);
const npcMinTrace = [];
const npcCraftMin = model.getNpcDamage(npcCraftWeapon, 1, 0, npcMinTrace);
checkEqual(
  'damage.npc_craft_record_and_category',
  'NPC max/min pass the NPC craft record with tier/grade separation, and category 0/15 return 0',
  {
    min: npcCraftMin,
    max: npcCraftMax,
    minTrace: npcMinTrace,
    maxTrace: npcMaxTrace,
    nullRuntime: model.getNpcDamage({ ...npcCraftWeapon, runtime: null }, 1, 0),
    category0: model.getNpcDamage(
      createNpc({ equipment: { 1: createItem({ category: 0 }) } }),
      1,
      0,
    ),
    category15: model.getNpcDamage(
      createNpc({ equipment: { 1: createItem({ category: 15 }) } }),
      1,
      1,
    ),
  },
  {
    min: 169,
    max: 264,
    minTrace: [{
      function: 'get_bonus_value_adj_by_craft',
      column: 0,
      craft: expectedCraft3,
      grade: 103,
      tier: 40,
    }],
    maxTrace: [{
      function: 'get_bonus_value_adj_by_craft',
      column: 0,
      craft: expectedCraft3,
      grade: 103,
      tier: 40,
    }],
    nullRuntime: 0,
    category0: 0,
    category15: 0,
  },
);
fixtureEvidence.damage.npc = {
  craftZero: {
    unarmed: [161, 248],
    withWeapon: [168, 263],
  },
  craft103Tier40: {
    withWeapon: [169, 264],
    craftColumn0: expectedCraft3,
  },
};

const delayItems = [60, 50, 70, 80, 90].map((delayByte) => createItem({ delayByte }));
function createDelayPlayer({
  delays = [60, 50, 70, 80, 90],
  modeRaw = 0,
  flags170 = 0,
  modifierBA4 = 0,
  modifierBA8 = 0,
  cache19c = 111,
  cache1ac = 222,
  playerSkills: skills = Array(81).fill(0),
} = {}) {
  const equipment = {};
  delays.forEach((delayByte, slot) => {
    if (delayByte !== null) equipment[slot] = createItem({ delayByte });
  });
  return {
    ...createPlayer({ equipment, modeRaw, playerSkills: skills }),
    flags170,
    modifierBA4,
    modifierBA8,
    delayCache19c: cache19c,
    delayCache1ac: cache1ac,
  };
}

const negativeUnarmedSkills = Array(81).fill(0);
negativeUnarmedSkills[12] = -1000;
const originNegativePlayer = createDelayPlayer({
  delays: [null, null, null, null, null],
  playerSkills: negativeUnarmedSkills,
});
const originWeaponPlayer = createDelayPlayer({ delays: [60, 55, 70, 80, null] });
const originCategory0Player = createDelayPlayer({
  delays: [60, 50, 70, 80, null],
});
originCategory0Player.runtime.equipment[1] = createItem({ category: 0, delayByte: 50 });
const originCategory15Player = createDelayPlayer({
  delays: [60, 50, 70, 80, null],
});
originCategory15Player.runtime.equipment[1] = createItem({ category: 15, delayByte: 50 });
const originNpc = createNpc({ npcOriginDelay: 77 });
const originNpcNullRuntime = { ...originNpc, runtime: null };
checkEqual(
  'delay.origin_and_spawn_dispatch',
  'origin delay distinguishes PC unarmed raw negative skill, PC weapon/category gates, NPC delay, and unsupported kinds',
  {
    nullSpawn: model.getSpawnOriginDelay(null, 0),
    pcNegativeRaw: model.getSpawnOriginDelay(originNegativePlayer, 1),
    pcWeapon: model.getSpawnOriginDelay(originWeaponPlayer, 1),
    pcCategory0: model.getSpawnOriginDelay(originCategory0Player, 1),
    pcCategory15: model.getSpawnOriginDelay(originCategory15Player, 1),
    npc: model.getSpawnOriginDelay(originNpc, 4),
    npcNullRuntime: model.getSpawnOriginDelay(originNpcNullRuntime, 0),
    unsupported: model.getSpawnOriginDelay({ kind: 8, runtime: originNpc.runtime }, 0),
  },
  {
    nullSpawn: 10000,
    pcNegativeRaw: 40,
    pcWeapon: 55,
    pcCategory0: 10000,
    pcCategory15: 10000,
    npc: 77,
    npcNullRuntime: 10000,
    unsupported: 10000,
  },
);

const playerDelayNegative = createDelayPlayer({
  delays: [null, null, null, null, null],
  playerSkills: negativeUnarmedSkills,
});
const playerDelayEmptyMode1 = createDelayPlayer({
  delays: [null, null, null, null, null],
  modeRaw: 1,
  playerSkills: negativeUnarmedSkills,
});
const playerDelayWeaponMode1 = createDelayPlayer({
  delays: [60, 55, 70, 80, null],
  modeRaw: 1,
});
const playerDelayCategory0 = createDelayPlayer({ delays: [60, null, null, null, null] });
playerDelayCategory0.runtime.equipment[1] = createItem({ category: 0, delayByte: 50 });
const npcDelayWeapon = createNpc({
  equipment: { 1: createItem({ delayByte: 55 }) },
  npcOriginDelay: 77,
});
const npcDelayCategory0 = createNpc({
  equipment: { 1: createItem({ category: 0, delayByte: 55 }) },
  npcOriginDelay: 77,
});
const npcDelayCategory15 = createNpc({
  equipment: { 1: createItem({ category: 15, delayByte: 55 }) },
  npcOriginDelay: 77,
});
checkEqual(
  'delay.player_npc_and_wrapper',
  'player_delay clamps negative unarmed skill, active non-weapon mode returns 0, weapon categories gate, and spawn_delay dispatches',
  {
    playerNegativeClamped: model.getPlayerDelay(playerDelayNegative, 1),
    playerEmptyMode1: model.getPlayerDelay(playerDelayEmptyMode1, 1),
    playerWeaponMode1: model.getPlayerDelay(playerDelayWeaponMode1, 1),
    playerCategory0: model.getPlayerDelay(playerDelayCategory0, 1),
    npcEmpty: model.getNpcDelay(createNpc({ npcOriginDelay: 77 }), 1),
    npcWeapon: model.getNpcDelay(npcDelayWeapon, 1),
    npcCategory0: model.getNpcDelay(npcDelayCategory0, 1),
    npcCategory15: model.getNpcDelay(npcDelayCategory15, 1),
    spawnDelayPc: model.getSpawnDelay(playerDelayWeaponMode1, 1),
    spawnDelayNpc: model.getSpawnDelay(createNpc({ npcOriginDelay: 77 }), 1),
    spawnDelayOther: model.getSpawnDelay({ kind: 8 }, 1),
  },
  {
    playerNegativeClamped: 30,
    playerEmptyMode1: 0,
    playerWeaponMode1: 55,
    playerCategory0: 0,
    npcEmpty: 77,
    npcWeapon: 55,
    npcCategory0: 0,
    npcCategory15: 0,
    spawnDelayPc: 55,
    spawnDelayNpc: 77,
    spawnDelayOther: 0,
  },
);

const originPcNullRuntime = { ...originNegativePlayer, runtime: null };
const uncheckedNullErrors = {
  originPcInstance: capturedError('origin', () => (
    model.getSpawnOriginDelay(originPcNullRuntime, 0)
  )),
  playerDelayInstance: capturedError('playerDelay', () => (
    model.getPlayerDelay(originNpcNullRuntime, 0)
  )),
  npcDelayInstance: capturedError('npcDelay', () => (
    model.getNpcDelay(originNpcNullRuntime, 0)
  )),
  spawnDelayNull: capturedError('spawnDelay', () => model.getSpawnDelay(null, 0)),
  isCastingNull: capturedError('casting', () => model.isSpawnCasting(null)),
};
checkEqual(
  'delay.unchecked_null_boundaries',
  'unchecked null contracts are explicit model errors rather than silent safety behavior',
  Object.values(uncheckedNullErrors).every((message) => message.includes('E120_UNCHECKED_NULL')),
  true,
  { errors: uncheckedNullErrors },
);

const adjustSkipSpawn = createDelayPlayer({
  flags170: 0x200,
  cache19c: 111,
  cache1ac: 222,
});
const adjustMode0Spawn = createDelayPlayer({ modifierBA4: 20, modifierBA8: 5 });
const adjustMode1Spawn = createDelayPlayer({ modeRaw: 1, modifierBA4: 20, modifierBA8: 5 });
const adjustMode2Spawn = createDelayPlayer({ modeRaw: 2, modifierBA4: 20, modifierBA8: 5 });
const adjustBadModeSpawn = createDelayPlayer({ modeRaw: 3, modifierBA4: 20, modifierBA8: 5 });
const adjustLowerClampSpawn = createDelayPlayer({ modifierBA4: -200, modifierBA8: 10 });
const adjustUpperClampSpawn = createDelayPlayer({ modifierBA4: 200, modifierBA8: 50 });
const adjustResults = {
  nullSpawn: model.spawnAdjustDelay(null),
  skipped: model.spawnAdjustDelay(adjustSkipSpawn),
  mode0: model.spawnAdjustDelay(adjustMode0Spawn),
  mode1: model.spawnAdjustDelay(adjustMode1Spawn),
  mode2: model.spawnAdjustDelay(adjustMode2Spawn),
  badMode: model.spawnAdjustDelay(adjustBadModeSpawn),
  lowerClamp: model.spawnAdjustDelay(adjustLowerClampSpawn),
  upperClamp: model.spawnAdjustDelay(adjustUpperClampSpawn),
};
checkEqual(
  'delay.spawn_adjust_modes_and_clamps',
  'spawn_adjust_delay honors the 0x200 skip, clamps modifiers to -90..100, scales origins, and writes mode-specific caches',
  {
    nullSpawnError: adjustResults.nullSpawn.errorRoutineCalled,
    skipped: [
      adjustResults.skipped.skipped,
      adjustResults.skipped.originCalls,
      adjustResults.skipped.before,
      adjustResults.skipped.after,
    ],
    mode0: [
      adjustResults.mode0.originCalls,
      adjustResults.mode0.modifier,
      adjustResults.mode0.after,
    ],
    mode1: [
      adjustResults.mode1.originCalls,
      adjustResults.mode1.modifier,
      adjustResults.mode1.after,
    ],
    mode2: [
      adjustResults.mode2.originCalls,
      adjustResults.mode2.modifier,
      adjustResults.mode2.after,
    ],
    badMode: [adjustResults.badMode.originCalls, adjustResults.badMode.after],
    lowerClamp: [
      adjustResults.lowerClamp.originCalls,
      adjustResults.lowerClamp.modifier,
      adjustResults.lowerClamp.after,
    ],
    upperClamp: [
      adjustResults.upperClamp.originCalls,
      adjustResults.upperClamp.modifier,
      adjustResults.upperClamp.after,
    ],
  },
  {
    nullSpawnError: true,
    skipped: [true, [], { cache19c: 111, cache1ac: 222 }, { cache19c: 111, cache1ac: 222 }],
    mode0: [[1, 0], 25, { cache19c: 40, cache1ac: 48 }],
    mode1: [[2], 25, { cache19c: 56, cache1ac: 10000 }],
    mode2: [[3], 25, { cache19c: 64, cache1ac: 10000 }],
    badMode: [[], { cache19c: 10000, cache1ac: 10000 }],
    lowerClamp: [[1, 0], -90, { cache19c: 500, cache1ac: 600 }],
    upperClamp: [[1, 0], 100, { cache19c: 25, cache1ac: 30 }],
  },
);
fixtureEvidence.delays = {
  origin: {
    pcNegativeRaw: 40,
    playerNegativeClamped: 30,
    npcOriginFallback: 77,
  },
  adjust: {
    mode0: adjustResults.mode0.after,
    mode1: adjustResults.mode1.after,
    mode2: adjustResults.mode2.after,
    lowerClamp: adjustResults.lowerClamp.after,
    upperClamp: adjustResults.upperClamp.after,
  },
};

checkEqual(
  'casting.is_spawn_casting',
  'is_spawn_casting checks pointer, +0x24, then +0x16c',
  [
    model.isSpawnCasting({ casting: null }),
    model.isSpawnCasting({ casting: { state24: 0, linked: { value16c: 9 } } }),
    model.isSpawnCasting({ casting: { state24: 1, linked: { value16c: 7 } } }),
    model.isSpawnCasting({ casting: { state24: 1, linked: { value16c: -3 } } }),
  ],
  [0, 0, 7, -3],
);

function createActiveSpawn({
  missingSlots = [],
  casting = null,
} = {}) {
  const itemBases = Array.from({ length: 5 }, (_, slot) => (
    missingSlots.includes(slot) ? null : { label: `itemBase-slot-${slot}`, category: slot + 2 }
  ));
  const slotRecords = Array.from({ length: 5 }, (_, slot) => ({
    label: `slotRecord-slot-${slot}`,
    grade: 100 + slot,
  }));
  return { itemBases, slotRecords, casting };
}

function compactActiveResult(result) {
  return {
    result: result.result,
    strips: result.strips.map((entry) => entry.slot),
    wears: result.wears.map((entry) => entry.slot),
  };
}

const activeBase = createActiveSpawn();
const activeCasting = createActiveSpawn({
  casting: { state24: 1, linked: { value16c: 5 } },
});
const activeMissing2 = createActiveSpawn({ missingSlots: [2] });
const activeMissing3 = createActiveSpawn({ missingSlots: [3] });
const activeOld0To1 = createActiveSpawn();
const activeOld1To0 = createActiveSpawn();
const activeOld2To1 = createActiveSpawn();
const activeInvalidOld = createActiveSpawn();
const activeInvalidNew = createActiveSpawn();
const activePartialOld0 = createActiveSpawn({ missingSlots: [1] });
const activeResultDetails = {
  same: compactActiveResult(model.spawnChangeActiveWeapon(activeBase, 0, 0)),
  casting: compactActiveResult(model.spawnChangeActiveWeapon(activeCasting, 0, 1)),
  missingNew1: compactActiveResult(model.spawnChangeActiveWeapon(activeMissing2, 0, 1)),
  missingNew2: compactActiveResult(model.spawnChangeActiveWeapon(activeMissing3, 0, 2)),
  old0To1: compactActiveResult(model.spawnChangeActiveWeapon(activeOld0To1, 0, 1)),
  old1To0: compactActiveResult(model.spawnChangeActiveWeapon(activeOld1To0, 1, 0)),
  old2To1: compactActiveResult(model.spawnChangeActiveWeapon(activeOld2To1, 2, 1)),
  invalidOld: compactActiveResult(model.spawnChangeActiveWeapon(activeInvalidOld, 9, 1)),
  invalidNew: compactActiveResult(model.spawnChangeActiveWeapon(activeInvalidNew, 0, 9)),
  partialOld0: compactActiveResult(model.spawnChangeActiveWeapon(activePartialOld0, 0, 1)),
};
checkEqual(
  'active_weapon.change_groups_and_gates',
  'spawn_change_active_weapon implements reorder gates, old/new groups, and preservation of invalid-group side effects',
  activeResultDetails,
  {
    same: { result: 0, strips: [], wears: [] },
    casting: { result: 0, strips: [], wears: [] },
    missingNew1: { result: 0, strips: [], wears: [] },
    missingNew2: { result: 0, strips: [], wears: [] },
    old0To1: { result: 1, strips: [0, 1], wears: [2] },
    old1To0: { result: 1, strips: [2], wears: [0, 1] },
    old2To1: { result: 1, strips: [3, 4], wears: [2] },
    invalidOld: { result: 1, strips: [], wears: [2] },
    invalidNew: { result: 1, strips: [0, 1], wears: [] },
    partialOld0: { result: 1, strips: [0], wears: [2] },
  },
);
const activeOld0To1Detailed = model.spawnChangeActiveWeapon(createActiveSpawn(), 0, 1);
checkEqual(
  'active_weapon.change_side_effect_identities',
  'strip and wear side effects preserve distinct itemBase and slotRecord object identities',
  {
    stripSlots: activeOld0To1Detailed.strips.map((entry) => entry.slot),
    wearSlots: activeOld0To1Detailed.wears.map((entry) => entry.slot),
    stripItemIdentities: activeOld0To1Detailed.strips.map((entry) => entry.itemBase.label),
    stripRecordIdentities: activeOld0To1Detailed.strips.map((entry) => entry.slotRecord.label),
    wearItemIdentities: activeOld0To1Detailed.wears.map((entry) => entry.itemBase.label),
    wearRecordIdentities: activeOld0To1Detailed.wears.map((entry) => entry.slotRecord.label),
  },
  {
    stripSlots: [0, 1],
    wearSlots: [2],
    stripItemIdentities: ['itemBase-slot-0', 'itemBase-slot-1'],
    stripRecordIdentities: ['slotRecord-slot-0', 'slotRecord-slot-1'],
    wearItemIdentities: ['itemBase-slot-2'],
    wearRecordIdentities: ['slotRecord-slot-2'],
  },
);
fixtureEvidence.activeWeapon = activeResultDetails;

const dualWieldingCases = [0, 1, 2, 3, 7, 8, -2];
const dualWieldingValues = dualWieldingCases.map((value) => (
  model.isDualWielding({ secondaryCategory1b0: value })
));
checkEqual(
  'dual_wielding.range',
  'is_dual_wielding is true only for 2..7',
  dualWieldingValues,
  [false, false, true, true, true, false, false],
);
checkEqual(
  'attack_times.always_one',
  'spawn_attack_times always returns 1',
  model.spawnAttackTimes(),
  1,
);

const dualSpawn = createPlayer({
  equipment: {
    0: createItem({ delayByte: 50 }),
    1: createItem({ delayByte: 50 }),
  },
});
dualSpawn.level = 1;
const duelAt9 = model.spawnDuelwieldProbability(dualSpawn, 9);
const duelAt10 = model.spawnDuelwieldProbability(dualSpawn, 10);
const duelIgnoreGate = model.spawnDuelwieldProbability(
  { ...dualSpawn, modeRaw: 1, class: 2 },
  9,
);
checkEqual(
  'dual_wielding.probability_fixture',
  'dual probability at level 1/skill 0/delay 50 resolves threshold 9, roll 9 succeeds, roll 10 fails, and direct function ignores caller gates',
  {
    threshold: duelAt9.threshold,
    dualProb: duelAt9.dualProb,
    delayMod: duelAt9.delayMod,
    originDelays: [duelAt9.slot1OriginDelay, duelAt9.slot0OriginDelay],
    skill: duelAt9.skill,
    roll9: duelAt9.success,
    roll10: duelAt10.success,
    ignoresCallerGates: duelIgnoreGate.success,
  },
  {
    threshold: 9,
    dualProb: 8,
    delayMod: 119,
    originDelays: [50, 50],
    skill: 0,
    roll9: true,
    roll10: false,
    ignoresCallerGates: true,
  },
);
fixtureEvidence.dualWield = {
  rangeInputs: dualWieldingCases,
  rangeOutputs: dualWieldingValues,
  probability: {
    threshold: duelAt9.threshold,
    dualProb: duelAt9.dualProb,
    delayMod: duelAt9.delayMod,
    roll9: duelAt9.success,
    roll10: duelAt10.success,
  },
};

function createOrchestrationInput(overrides = {}) {
  const skills = Array(81).fill(0);
  skills[6] = 20;
  const attacker = {
    ...createPlayer({
      equipment: {
        0: createItem({ category: 2, delayByte: 50 }),
        1: createItem({ category: 2, delayByte: 50 }),
      },
      playerSkills: skills,
    }),
    class: 3,
    mainHandCategory1a0: 2,
    secondaryCategory1b0: 2,
  };
  const defender = {
    bfc: 0,
    casting: { state24: 1, linked: { value16c: 5 } },
  };
  return {
    attacker,
    defender,
    dualRoll: 9,
    primaryHit: true,
    secondaryHit: true,
    killResult: 0,
    totalDamage: 100,
    ...overrides,
  };
}

function compactBattleCastResult(result) {
  return {
    attackTimes: result.attackTimes,
    dualGateRolled: result.dualGateRolled,
    probabilitySuccess: result.probability.success,
    threshold: result.probability.threshold,
    secondaryEligible: result.secondaryEligible,
    attackCalls: result.attackCalls.map((entry) => [entry.call, entry.entry, entry.callSite]),
    gateTrace: result.gateTrace,
    battleCastCalls: result.battleCastCalls.map((entry) => [
      entry.hand,
      entry.entry,
      entry.callSite,
      entry.skillValue,
      entry.entryInvoked,
      entry.sideEffectsResolved,
    ]),
    battleCastSkips: result.battleCastSkips.map((entry) => [entry.hand, entry.offset, entry.reason]),
  };
}

const fullOrchestration = model.simulateMeleeOrchestration(createOrchestrationInput());
checkEqual(
  'battle_cast.full_orchestration',
  'dual-wielding fixture runs primary then secondary and then passes four gates before primary then secondary battle-cast calls',
  compactBattleCastResult(fullOrchestration),
  {
    attackTimes: 1,
    dualGateRolled: true,
    probabilitySuccess: true,
    threshold: 9,
    secondaryEligible: true,
    attackCalls: [
      ['primary_melee_attack', '0x080b9e84', '0x080ba469'],
      ['secondary_melee_attack', '0x080ba0d8', '0x080ba4aa'],
    ],
    gateTrace: [
      { gate: 'defender.bfc==0', passed: true },
      { gate: 'is_spawn_casting!=0', passed: true, observed: 5 },
      { gate: 'killResult!=1', passed: true, observed: 0 },
      { gate: 'totalDamage!=0', passed: true, observed: 100 },
    ],
    battleCastCalls: [
      ['primary', '0x080c262c', '0x080ba738', 20, true, false],
      ['secondary', '0x080c262c', '0x080ba78b', 20, true, false],
    ],
    battleCastSkips: [],
  },
);

const modeGateInput = createOrchestrationInput();
modeGateInput.attacker.modeRaw = 1;
const classGateInput = createOrchestrationInput();
classGateInput.attacker.class = 2;
const secondaryType10Input = createOrchestrationInput();
secondaryType10Input.attacker.secondaryCategory1b0 = 10;
const failedRollInput = createOrchestrationInput({ dualRoll: 10 });
const callerGateResults = {
  mode1: compactBattleCastResult(model.simulateMeleeOrchestration(modeGateInput)),
  class2: compactBattleCastResult(model.simulateMeleeOrchestration(classGateInput)),
  secondary10: compactBattleCastResult(model.simulateMeleeOrchestration(secondaryType10Input)),
  roll10: compactBattleCastResult(model.simulateMeleeOrchestration(failedRollInput)),
};
checkEqual(
  'battle_cast.caller_and_secondary_gates',
  'melee_attack rolls dual only for mode 0/class 3 and suppresses secondary for failed roll, type 10, or non-mode-0',
  Object.fromEntries(Object.entries(callerGateResults).map(([key, value]) => [
    key,
    {
      dualGateRolled: value.dualGateRolled,
      probabilitySuccess: value.probabilitySuccess,
      secondaryEligible: value.secondaryEligible,
      attackCalls: value.attackCalls.map((entry) => entry[0]),
      secondaryBattleCastCalls: value.battleCastCalls.filter((entry) => entry[0] === 'secondary'),
    },
  ])),
  {
    mode1: {
      dualGateRolled: false,
      probabilitySuccess: false,
      secondaryEligible: false,
      attackCalls: ['primary_melee_attack'],
      secondaryBattleCastCalls: [],
    },
    class2: {
      dualGateRolled: false,
      probabilitySuccess: false,
      secondaryEligible: false,
      attackCalls: ['primary_melee_attack'],
      secondaryBattleCastCalls: [],
    },
    secondary10: {
      dualGateRolled: true,
      probabilitySuccess: true,
      secondaryEligible: false,
      attackCalls: ['primary_melee_attack'],
      secondaryBattleCastCalls: [],
    },
    roll10: {
      dualGateRolled: true,
      probabilitySuccess: false,
      secondaryEligible: false,
      attackCalls: ['primary_melee_attack'],
      secondaryBattleCastCalls: [],
    },
  },
);

function gateFailureResult(input) {
  return compactBattleCastResult(model.simulateMeleeOrchestration(input));
}
const bfcFailureInput = createOrchestrationInput();
bfcFailureInput.defender.bfc = 1;
const castingFailureInput = createOrchestrationInput();
castingFailureInput.defender.casting = null;
const killFailureInput = createOrchestrationInput({ killResult: 1 });
const damageFailureInput = createOrchestrationInput({ totalDamage: 0 });
const primaryOnlyInput = createOrchestrationInput({ secondaryHit: false });
const invalidCategoryInput = createOrchestrationInput();
invalidCategoryInput.attacker.mainHandCategory1a0 = 0;
const negativeCastSkillInput = createOrchestrationInput();
negativeCastSkillInput.attacker.runtime.playerSkills[6] = 0;
negativeCastSkillInput.attacker.skillAddends[6] = -2;
const gateFailureDetails = {
  bfc: gateFailureResult(bfcFailureInput),
  casting: gateFailureResult(castingFailureInput),
  kill: gateFailureResult(killFailureInput),
  damage: gateFailureResult(damageFailureInput),
  primaryOnly: gateFailureResult(primaryOnlyInput),
  invalidCategory: gateFailureResult(invalidCategoryInput),
  negativeCastSkill: gateFailureResult(negativeCastSkillInput),
};
checkEqual(
  'battle_cast.gate_order_short_circuit',
  'battle-cast gates short-circuit in bfc, casting, killResult, totalDamage order',
  {
    bfc: gateFailureDetails.bfc.gateTrace,
    casting: gateFailureDetails.casting.gateTrace,
    kill: gateFailureDetails.kill.gateTrace,
    damage: gateFailureDetails.damage.gateTrace,
  },
  {
    bfc: [{ gate: 'defender.bfc==0', passed: false }],
    casting: [
      { gate: 'defender.bfc==0', passed: true },
      { gate: 'is_spawn_casting!=0', passed: false, observed: 0 },
    ],
    kill: [
      { gate: 'defender.bfc==0', passed: true },
      { gate: 'is_spawn_casting!=0', passed: true, observed: 5 },
      { gate: 'killResult!=1', passed: false, observed: 1 },
    ],
    damage: [
      { gate: 'defender.bfc==0', passed: true },
      { gate: 'is_spawn_casting!=0', passed: true, observed: 5 },
      { gate: 'killResult!=1', passed: true, observed: 0 },
      { gate: 'totalDamage!=0', passed: false, observed: 0 },
    ],
  },
);
checkEqual(
  'battle_cast.hand_blocks_and_invalid_category',
  'battle-cast skips zero weapon-skill mapping, invokes primary only for primary hit, and does not gate negative spawn skill',
  {
    primaryOnlyCalls: gateFailureDetails.primaryOnly.battleCastCalls,
    invalidCategoryCalls: gateFailureDetails.invalidCategory.battleCastCalls,
    invalidCategorySkips: gateFailureDetails.invalidCategory.battleCastSkips,
    negativeSkillCalls: gateFailureDetails.negativeCastSkill.battleCastCalls,
  },
  {
    primaryOnlyCalls: [['primary', '0x080c262c', '0x080ba738', 20, true, false]],
    invalidCategoryCalls: [['secondary', '0x080c262c', '0x080ba78b', 20, true, false]],
    invalidCategorySkips: [['primary', '0x1a0', 'weaponSkillIdZero']],
    negativeSkillCalls: [
      ['primary', '0x080c262c', '0x080ba738', -2, true, false],
      ['secondary', '0x080c262c', '0x080ba78b', -2, true, false],
    ],
  },
);
fixtureEvidence.battleCast = {
  full: compactBattleCastResult(fullOrchestration),
  gateFailures: {
    bfc: gateFailureDetails.bfc.gateTrace,
    casting: gateFailureDetails.casting.gateTrace,
    kill: gateFailureDetails.kill.gateTrace,
    damage: gateFailureDetails.damage.gateTrace,
  },
  negativeSkillUnGated: gateFailureDetails.negativeCastSkill.battleCastCalls,
};

const playerDamageRange = [0x080c2f7c, 0x080c2f7c + 1426];
const npcDamageRange = [0x080c3520, 0x080c3520 + 535];
const callNumber = (addressText) => Number.parseInt(addressText, 16);
const callersInRange = (callers, range) => callers.filter((caller) => {
  const value = callNumber(caller);
  return value >= range[0] && value < range[1];
});
const callScanCrossChecks = {
  playerCraftCalls: callersInRange(
    callScanByName.get_bonus_value_adj_by_craft.callers,
    playerDamageRange,
  ),
  npcDamageCalls: callersInRange([
    ...callScanByName.calc_weapon_damage_min.callers,
    ...callScanByName.calc_weapon_damage_max.callers,
  ], npcDamageRange).sort(),
  craftMinCallers: callScanByName.calc_weapon_damage_min.callers,
  craftMaxCallers: callScanByName.calc_weapon_damage_max.callers,
  battleCastMeleeCallers: callScanByName.spawn_battle_cast.callers.filter((caller) => (
    caller === '0x080ba738' || caller === '0x080ba78b'
  )),
  spawnDelayCallers: callScanByName.get_spawn_delay.callers,
};
checkEqual(
  'callgraph.craft_and_battlecast_sites',
  'direct CALL scan pins player craft cache sites, NPC craft sites, min/max callers, melee battle-cast sites, and zero get_spawn_delay callers',
  callScanCrossChecks,
  {
    playerCraftCalls: ['0x080c331f', '0x080c3354', '0x080c3389'],
    npcDamageCalls: ['0x080c3610', '0x080c364a'],
    craftMinCallers: ['0x080c32d6', '0x080c364a'],
    craftMaxCallers: ['0x080c32a1', '0x080c3610'],
    battleCastMeleeCallers: ['0x080ba738', '0x080ba78b'],
    spawnDelayCallers: [],
  },
);

const e84Evidence = JSON.parse(dependencyBuffers.get('e84_evidence').toString('utf8'));
const e117Evidence = JSON.parse(dependencyBuffers.get('e117_evidence').toString('utf8'));
const e84ResidualChecks = {
  craftResidual: e84Evidence.residuals.some((entry) => (
    entry.includes('get_bonus_value_adj_by_craft')
  )),
  skillMapResidual: e84Evidence.residuals.some((entry) => (
    entry.includes('get_index_weapon_skill')
  )),
  tableBoundaryResidual: e84Evidence.residuals.some((entry) => (
    entry.includes('skill_bonus(row=33)')
  )),
  defectResidual: e84Evidence.residuals.some((entry) => (
    entry.includes('defender_protect_evade')
  )),
};
checkEqual(
  'dependency.e84_boundary_preserved',
  'E84 frozen evidence remains 227/227 and retains the craft, skill-map, table-boundary, and defect residuals',
  {
    total: e84Evidence.summary.total,
    passed: e84Evidence.summary.passed,
    failed: e84Evidence.summary.failed,
    ...e84ResidualChecks,
  },
  {
    total: 227,
    passed: 227,
    failed: 0,
    craftResidual: true,
    skillMapResidual: true,
    tableBoundaryResidual: true,
    defectResidual: true,
  },
);
checkEqual(
  'dependency.e117_static_boundary',
  'E117 frozen evidence remains static-only with blocked runtime probe',
  {
    staticOnly: e117Evidence.staticOnly,
    runtimeClaim: e117Evidence.runtimeClaim,
    runtimeProbeStatus: e117Evidence.runtimeProbe?.status,
    passedAssertions: e117Evidence.summary.passedAssertions,
    failedAssertions: e117Evidence.summary.failedAssertions,
  },
  {
    staticOnly: true,
    runtimeClaim: false,
    runtimeProbeStatus: 'blocked',
    passedAssertions: 142,
    failedAssertions: [],
  },
);

const craftGetterCanonicalBytes = bytesAt(0x0812211c, 99);
const craftGetterGhidraBytes = bytesAt(0x0812211c, 93);
const craftGetterBoundary = {
  function: 'get_craft_item_grade_table_value',
  ghidraSpan: {
    bytes: 93,
    lastByte: craftGetterGhidraBytes.subarray(92, 93).toString('hex'),
  },
  canonicalSlice: {
    bytes: 99,
    retOffset: 93,
    throughRetBytes: 94,
    retByte: craftGetterCanonicalBytes.subarray(93, 94).toString('hex'),
    alignmentOffset: 94,
    alignmentBytes: craftGetterCanonicalBytes.subarray(94, 96).toString('hex'),
    nextPrologueOffset: 96,
    nextPrologueBytes: craftGetterCanonicalBytes.subarray(96, 99).toString('hex'),
  },
  statement:
    'The 99 B canonical slice is not 99 B of getter logic: RET is at offset 93, followed by 2 B alignment and the 3 B next-function prologue.',
};
addAssertion(
  'binary.slice',
  'slice.craft_getter_boundary',
  craftGetterBoundary.statement,
  craftGetterGhidraBytes[92] === 0x5d
    && craftGetterCanonicalBytes[93] === 0xc3
    && craftGetterBoundary.canonicalSlice.alignmentBytes === '89f6'
    && craftGetterBoundary.canonicalSlice.nextPrologueBytes === '5589e5',
  craftGetterBoundary,
);

const readonlyBoundary = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  networkAccess: false,
  sshAccess: false,
  dbAccess: false,
  vmOrGuiInvocation: false,
  serviceStartStop: false,
  injectionOrCapture: false,
  syntheticExecution: false,
  productRuntimeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读校验 canonical zoned ELF32、20 张 zoned TSV 与 E84/E117 冻结证据，并运行脚本内确定性纯函数/字节模型；未启动客户端/服务、未联网/SSH/VM/GUI、未抓包/写库、未修改产品资源/共享索引/Git。',
});

const scope = {
  evidenceId: ROUND.evidenceId,
  title:
    'Weapon skill dispatch, nonzero craft weapon damage, delay composition, active weapon groups, dual-wield probability, and melee-to-battle-cast orchestration',
  strategy:
    'Byte-verified ELF32/i386 control flow and data tables plus deterministic pure-function fixtures; no original binary code is executed.',
  ghidraSpanFunctions: GHIDRA_SPAN_SPECS.map(([name]) => name),
  canonicalOnlyFunctions: CANONICAL_SLICE_SPECS
    .map(([name]) => name)
    .filter((name) => !GHIDRA_SPAN_SPECS.some(([ghidraName]) => ghidraName === name)),
  mainClaimAreas: [
    'weapon-category-to-skill-id jump tables and signed skill lookup/addition',
    'craft grade/tier gate, f32 table getter, feature min/max and craft-only fallback damage',
    'PC/NPC damage fixtures across E84 craft-zero and E120 nonzero-craft cases, including max-only craft caches',
    'origin/player/NPC/spawn delays and spawn_adjust_delay mode/cache behavior',
    'is_spawn_casting and spawn_change_active_weapon reorder gates, strip/wear groups, and invalid-group return',
    'is_dual_wielding, spawn_duelwield_probability threshold/caller gates, and spawn_attack_times',
    'melee_attack call order and spawn_battle_cast gate order plus primary/secondary skill call sites',
    'E84/E117 frozen dependency preservation and deterministic five-file artifact readback',
  ],
  explicitNonClaims: [
    'No runtime capture, service execution, database write, network access, GUI/VM use, or original-code replay.',
    'No claim of exact x87 80-bit near-integer equivalence.',
    'No claim that the abstract itemBase/slotRecord fixtures capture every field or lookup in live 84 B structures.',
    'No claim that spawn_battle_cast growth/experience/RNG or damage-kill side effects are closed.',
    'No shared route, scorecard, issue, or product-file mutation.',
  ],
};

const findings = [
  {
    id: 'E120-F01',
    area: 'weapon-skill-dispatch',
    grade: 'A',
    statement:
      'ELF jump-table targets decode spawn mapping [6,7,8,9,10,79,11,12,13,14] for categories 2..11 and index mapping [6,6,7,7,8,8,9,9,9,9,10,10,11,11,13,14,14,48,49,52] for indices 1..20; out-of-range inputs return 0.',
    evidence: [
      'jump_table.spawn_weapon_skill.mapping',
      'jump_table.index_weapon_skill.mapping',
      'jump_table.spawn_weapon_skill.fixture',
      'jump_table.index_weapon_skill.fixture',
    ],
  },
  {
    id: 'E120-F02',
    area: 'skill-lookup',
    grade: 'A',
    statement:
      'get_player_skill and get_npc_skill enforce signed id 0..80, return -2 for invalid id or null instance, read signed 16-bit entries at +0x4ce/+0x4da; get_spawn_skill masks kind with 0xfffe, dispatches kind 2/4/0x18, and adds a signed spawn addend without an outer id>80 guard.',
    evidence: [
      'skill.player.bounds_and_signed',
      'skill.npc.bounds_and_signed',
      'skill.instance_null_returns_minus_two',
      'skill.spawn.pc_and_overflow',
      'skill.spawn.npc_and_overflow',
      'skill.spawn.kind_mask_and_invalid',
    ],
  },
  {
    id: 'E120-F03',
    area: 'craft-getter',
    grade: 'A',
    statement:
      'Craft bonus reads grade byte slotRecord+0x17, gates inclusive 97..111, derives tierArg=floor(ushort[itemBase+0xa4]/10)-1, clamps getter tier 1..10 and column 0..6, and returns f32(table[clamp(tier)-1][clamp(column)] * (grade-100)).',
    evidence: [
      'binary.anchor.bonus_tier_formula',
      'constant.craft_table_base_global',
      'craft.row.4.f32_cells',
      'craft.getter_clamp_and_f32',
      'craft.bonus_nominal_f32',
      'craft.grade_and_null_gates',
      'craft.field_separation_sentinels',
    ],
  },
  {
    id: 'E120-F04',
    area: 'weapon-damage',
    grade: 'A',
    statement:
      'calc_weapon_damage_min/max each read craft column 0, scan eight signed 16-bit features at itemBase+0x1a+2*i for -0x1591/-0x1590, use values at itemBase+0x2a+2*i, and fall back to 100+craft; E84 craft-zero and E120 craft103/tier40 golden values all preserve.',
    evidence: [
      'craft.calc_feature_separated_values',
      'craft.calc_feature_trace',
      'craft.calc_fallback_and_null_record',
      'damage.player_e84_craft_zero',
      'damage.player_e120_craft_modes',
      'damage.npc_e84_and_e120',
    ],
  },
  {
    id: 'E120-F05',
    area: 'damage-caches-and-modes',
    grade: 'A',
    statement:
      'PC max damage writes craft columns 2,1,3 into attacker+0xbbc/+0xbc0/+0xbc4 after column-0 damage calculation; PC min writes no craft cache; unarmed max zeroes all three caches while unarmed min leaves them untouched. E120 PC golden pairs are 47/64, 44/60, 43/69 across modes 0..2; NPC is 169/264.',
    evidence: [
      'damage.player_craft_trace_order',
      'damage.player_unarmed_cache_contract',
      'callgraph.craft_and_battlecast_sites',
      'damage.player_e120_craft_modes',
      'damage.npc_e84_and_e120',
    ],
  },
  {
    id: 'E120-F06',
    area: 'delay-composition',
    grade: 'A',
    statement:
      'Origin, player, NPC, and spawn-delay paths retain distinct null, category 0/15, empty-slot, and negative-skill behavior; spawn_adjust_delay skips on flags170&0x200, clamps combined BA4+BA8 to -90..100, scales origins by 100/(100+modifier), and writes mode-specific +0x19c/+0x1ac caches.',
    evidence: [
      'delay.origin_and_spawn_dispatch',
      'delay.player_npc_and_wrapper',
      'delay.unchecked_null_boundaries',
      'delay.spawn_adjust_modes_and_clamps',
      'call_scan.get_spawn_delay',
    ],
  },
  {
    id: 'E120-F07',
    area: 'active-weapon-and-dual-wield',
    grade: 'A',
    statement:
      'spawn_change_active_weapon gates same-group/casting/new-group slots, strips old groups 0:[0,1], 1:[2], 2:[3,4] and wears the new group; invalid groups skip only their side effects while returning 1. is_dual_wielding accepts 2..7; level1/skill0/delay50/50 yields dualProb 8, delayMod 119, threshold 9 with roll9 success and roll10 failure; spawn_attack_times is always 1.',
    evidence: [
      'active_weapon.change_groups_and_gates',
      'active_weapon.change_side_effect_identities',
      'dual_wielding.range',
      'dual_wielding.probability_fixture',
      'attack_times.always_one',
    ],
  },
  {
    id: 'E120-F08',
    area: 'melee-battle-cast-orchestration',
    grade: 'A',
    statement:
      'melee_attack calls primary then secondary when mode0/class3 roll and caller gates permit; spawn_battle_cast then enforces bfc==0, is_spawn_casting!=0, killResult!=1, totalDamage!=0 in order, and invokes primary/secondary skill chains at 0x080ba738/0x080ba78b.',
    evidence: [
      'battle_cast.full_orchestration',
      'battle_cast.caller_and_secondary_gates',
      'battle_cast.gate_order_short_circuit',
      'battle_cast.hand_blocks_and_invalid_category',
      'callgraph.craft_and_battlecast_sites',
    ],
  },
];

const corrections = [
  {
    id: 'E120-C01',
    topic: 'NPC craft-record call sites and table base',
    corrected:
      '0x080c3610 and 0x080c364a directly call calc_weapon_damage_max/min, not get_bonus_value_adj_by_craft. The NPC damage/delay body reads a 16-bit equipment slot word at runtime+0x57c+2*slot, subtracts 1, and selects a 84 B record at runtime+0x700+(word-1)*84; the craft record is never hard-coded to row 0 or to the battle slot number.',
    evidence: [
      'call_scan.calc_weapon_damage_max',
      'call_scan.calc_weapon_damage_min',
      'callgraph.craft_and_battlecast_sites',
      'damage.npc_craft_record_and_category',
    ],
  },
  {
    id: 'E120-C02',
    topic: 'Craft getter canonical 99 B slice',
    corrected:
      'get_craft_item_grade_table_value has 94 B through RET at canonical offset 93; bytes 94..95 are 89f6 alignment and bytes 96..98 are 5589e5, the next function prologue. Only offsets 0..93 belong to the getter body.',
    evidence: ['binary.slice.craft_getter_boundary', 'span.canonical.get_craft_item_grade_table_value'],
  },
  {
    id: 'E120-C03',
    topic: 'PC negative unarmed skill in origin vs player delay',
    corrected:
      'get_spawn_origin_delay uses raw signed skill and yields 40 for skill -1000, while get_player_delay clamps negative skill to 0 and yields 30. The two functions must not share a single clamped implementation.',
    evidence: ['delay.origin_and_spawn_dispatch', 'delay.player_npc_and_wrapper'],
  },
  {
    id: 'E120-C04',
    topic: 'get_spawn_skill overflow id',
    corrected:
      'get_spawn_skill does not reject id>80 before reading/adding the spawn addend; playerNpc getter returns -2, and addend 7 produces 5 for id 81. The defect is preserved rather than repaired in the deterministic model.',
    evidence: ['skill.spawn.pc_and_overflow', 'skill.spawn.npc_and_overflow'],
  },
  {
    id: 'E120-C05',
    topic: 'Craft cache write asymmetry',
    corrected:
      'Only PC max damage writes craft cache fields +0xbbc/+0xbc0/+0xbc4; min performs columns 0,0 for min/max damage but leaves caches untouched. Unarmed max explicitly writes three zero floats; unarmed min writes nothing.',
    evidence: ['damage.player_craft_trace_order', 'damage.player_unarmed_cache_contract'],
  },
  {
    id: 'E120-C06',
    topic: 'Invalid active-weapon group return',
    corrected:
      'Invalid old/new groups do not fail the function: their strip/wear side-effect list is empty, but once same-group, casting, and new-group slot gates pass the function returns 1.',
    evidence: ['active_weapon.change_groups_and_gates'],
  },
];

const residuals = [
  {
    id: 'E120-R01',
    grade: 'A/B',
    status: 'blocked',
    area: 'x87-precision',
    question:
      'Can x87 80-bit intermediates and RC=3 truncation diverge from JS double plus Math.trunc near exact integer boundaries?',
    blocker:
      'Static instructions and constants are fixed, but no original-code execution or controlled x87 boundary replay was performed.',
    staticClosure:
      'The model preserves binary f32 constants, f32 craft-table values, truncation direction, and golden fixtures; it does not claim bit-identical x87 behavior.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R02',
    grade: 'A/B',
    status: 'blocked',
    area: 'runtime-slots',
    question:
      'Do live 84 B slotRecord/itemBase records and the NPC slot-word-to-record lookup match the abstract fixtures in every reachable state?',
    blocker:
      'The model abstracts grade/tier/category/base/feature fields and passes slotRecords by slot. No live memory dump or runtime capture verifies empty-state fallbacks, stale values, or record lifetime.',
    staticClosure:
      'Static code fixes PC row base +0xd28 and NPC row base +0x700 with 84 B stride; PC empty-slot references and NPC empty fallback +0x6bc are recorded as runtime boundaries.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R03',
    grade: 'A',
    status: 'blocked',
    area: 'casting-null',
    question:
      'What happens in is_spawn_casting when spawn is null or castState+0x24 is nonzero but the linked cast pointer is null?',
    blocker:
      'The binary dereferences [spawn+0xe60] first and does not guard a null spawn or linked pointer; the deterministic model raises E120_UNCHECKED_NULL instead of claiming safe handling.',
    staticClosure:
      'Non-null pointer/state/linked-read ordering and return values are fixed by fixture.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R04',
    grade: 'A',
    status: 'blocked',
    area: 'spawn-skill-overflow',
    question:
      'What live callers can pass weapon-skill ids outside 0..80 to get_spawn_skill, and what gameplay effect follows from the resulting addend-only value?',
    blocker:
      'Static fixture proves id=81 with addend 7 returns 5, but reachable caller inputs and downstream consumers were not captured.',
    staticClosure:
      'Outer get_spawn_skill lacks an id bound check while player/NPC getters return -2; addends remain unbounded signed 16-bit additions.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R05',
    grade: 'A',
    status: 'blocked',
    area: 'active-weapon-invalid-group',
    question:
      'Are invalid active-weapon group values ever produced by live equipment state, and do callers interpret return 1 as full success?',
    blocker:
      'The static contract preserves the return-1/side-effect asymmetry; live callers and group value provenance are not observed.',
    staticClosure:
      'For invalid old/new groups, the respective strip/wear list is empty while gates still return 1.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R06',
    grade: 'A/B',
    status: 'blocked',
    area: 'craft-cache-consumers',
    question:
      'Which live combat stages consume attacker+0xbbc/+0xbc0/+0xbc4, and what happens to stale values after min/unarmed paths?',
    blocker:
      'Write sites, column mapping, and no-write behavior are static; consumers and multi-frame lifetimes were not dynamically observed.',
    staticClosure:
      'Max weapon damage writes three columns and unarmed max zeros them; min and unarmed-min do not update or clear them.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R07',
    grade: 'A',
    status: 'blocked',
    area: 'delay-negative-skill',
    question:
      'Does any normal skill state produce the negative raw unarmed skill difference between origin delay (40) and player delay (30)?',
    blocker:
      'The static divergence is proven under skill -1000, but reachable live skill values and timer consumers were not captured.',
    staticClosure:
      'get_spawn_origin_delay leaves raw skill unclamped; get_player_delay clamps negative skill to zero before its delay formula.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R08',
    grade: 'B',
    status: 'blocked',
    area: 'battle-cast-internals',
    question:
      'What growth, experience, random draws, status effects, and side effects occur inside spawn_battle_cast after the fixed call boundary?',
    blocker:
      'This round resolves entry, gate order, hand skill resolution, callsites, and skill argument only; spawn_battle_cast internals are deliberately represented with sideEffectsResolved=false.',
    staticClosure:
      'Four gates and two primary/secondary call boundaries are byte-anchored and fixture-verified.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R09',
    grade: 'A/B',
    status: 'blocked',
    area: 'kill-dual-runtime',
    question:
      'How do live killResult, random roll source, defense outcome, and real equipped slots affect the modeled dual-wield and battle-cast paths?',
    blocker:
      'Threshold and gate behavior are deterministic in fixtures, but no live RNG stream, kill event, or real equipment loadout was captured.',
    staticClosure:
      'Caller gates, threshold calculation, roll 9/10 edge, and short-circuiting gates are fixed statically.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R10',
    grade: 'A/B',
    status: 'blocked',
    area: 'inherited-e84',
    question:
      'Do inherited E84 table/bounds gaps, defender_protect_evade reading the parry table, and spawn_adjust_damage mode=2 double-call defects remain unchanged under live inputs?',
    blocker:
      'E120 preserves the frozen E84 evidence verbatim and does not claim runtime validation; craft and skill-map behavior are refined statically, but E84 boundary rows and both compatibility defects remain open.',
    staticClosure:
      'E84 evidence remains 227/227 with residual strings intact: skill_bonus(row=33), dual_delay_mod(firstDelay=0) and related boundaries; defender_protect_evade calls the parry table; spawn_adjust_damage mode=2 double-calls the same slot.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R11',
    grade: 'A',
    status: 'blocked',
    area: 'spawn-delay-wrapper',
    question:
      'Is get_spawn_delay invoked indirectly or by a non-rel32 dispatch, and how is a null spawn handled in live use?',
    blocker:
      'Direct CALL scan finds zero callers, and the wrapper dereferences spawn without a null guard; indirect invocation and live null reachability remain unobserved.',
    staticClosure:
      'Direct-call set is empty; kind 2/4/0x18 dispatch and unsupported-kind return 0 are encoded in the model.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E120-R12',
    grade: 'C',
    status: 'blocked',
    area: 'static-only-boundary',
    question: 'Can these artifacts be used as runtime, online-server, or production-parity evidence?',
    blocker:
      'No client/server execution, network connection, SSH/VM/GUI, packet capture, database write, or service start/stop was performed.',
    staticClosure:
      'All artifacts remain staticOnly=true and runtimeClaim=false; any runtime claim requires a separate approved replay/capture round.',
    staticOnly: true,
    runtimeClaim: false,
  },
];

const routeStatusProposals = [
  {
    route: 'RR-09-U04',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Nonzero craft bonus, get_index_weapon_skill, PC/NPC damage fixtures, and weapon-skill dispatch are now statically closed, but x87 precision and live skill/equipment record semantics remain blocked.',
  },
  {
    route: 'RR-09-U05',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Origin/player/NPC/spawn delay formulas, clamp differences, and spawn_adjust_delay are statically anchored, while live action frames, cooldown confirmation, client timing, and equipment state remain open.',
  },
  {
    route: 'RR-09-U06',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Dual-wield range/threshold/caller gates and active-weapon reorder side effects are statically closed, while live RNG/kill flow, element/death rules, and runtime slot semantics remain open.',
  },
  {
    route: 'RR-11-U05',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Melee primary/secondary call order, battle-cast gates, hand skill resolution, and active-weapon reorder are statically anchored; E104 runtime gaps plus battle-cast internals and live RNG/side effects remain blocked.',
  },
];

const acceptanceTargets = [
  'Recompute both jump tables from ELF pointer entries and B8 immediates; reject any default/range drift.',
  'Replay craft getter and min/max fixtures for grade 96/97/100/103/111/112, tier 40, f32 column values, and both feature sentinel paths.',
  'Preserve E84 PC 45/61, 43/58, 42/66, 8/10 and NPC 161/248, 168/263 regression fixtures exactly.',
  'Preserve E120 craft103/tier40 values: craft-only 42/84, feature 50/76, PC modes 47/64, 44/60, 43/69, NPC 169/264.',
  'Replay cache traces: max columns 0,0,2,1,3 writes +0xbbc/+0xbc0/+0xbc4; min columns 0,0 leave caches untouched; unarmed max zeros them.',
  'Replay origin/player/NPC/spawn delays, negative-skill 40 vs 30 divergence, adjust mode 0/1/2 caches, skip flag, and -90/+100 clamps.',
  'Replay active-weapon groups 0/1/2, invalid-group asymmetry, casting/same-group/missing-slot gates, and dual roll 9/10 threshold 9.',
  'Replay battle-cast gate order and primary/secondary callsites 0x080ba738/0x080ba78b with skill ids and sideEffectsResolved=false.',
  'Verify all four non-manifest artifacts byte-exactly, manifest self-exclusion, five-file fixed set, no timestamps, and no unexpected or symlinked entries.',
];

const implementationRequirements = [
  'Keep spawn/index weapon-skill mappings exact, use unsigned range-reject semantics outside categories 2..11 and indices 1..20, and default to 0.',
  'Keep player/npc skill bounds 0..80 and signed 16-bit reads distinct from get_spawn_skill addend semantics; record id>80 overflow as a known defect, not silently clamp it.',
  'Read craft grade only from slotRecord+0x17 and tier only from ushort itemBase+0xa4; clamp getter tier 1..10 and column 0..6 and quantize each result to f32.',
  'Compute min/max craft column 0 first, match features -0x1591/-0x1590 in order, then apply the 100+craft fallback with truncation toward zero.',
  'Do not collapse E84 craft-zero and E120 nonzero-craft expectations; keep both PC mode matrices and both NPC cases as regression fixtures.',
  'Do not write craft caches on min paths; max weapon paths write columns 2,1,3 to +0xbbc/+0xbc0/+0xbc4 and unarmed max writes zeroes.',
  'Keep origin-delay raw-skill behavior separate from player-delay negative-skill clamping, and preserve mode-specific +0x19c/+0x1ac adjust-delay caches.',
  'Keep active-weapon group slots, strip-before-wear order, invalid-group return-1 behavior, and casting/same-group/missing-slot gates explicit.',
  'Gate dual probability in melee_attack for mode0/class3 only and suppress secondary on failed roll, mode!=0, or secondary category 10; keep spawn_attack_times=1.',
  'Preserve battle-cast gate order bfc, casting, killResult, totalDamage and primary/secondary callsites; keep internal growth/XP/RNG explicitly unresolved until runtime evidence exists.',
  'Keep all artifacts staticOnly=true and runtimeClaim=false; never promote these static fixtures to runtime parity or A-closed without approved capture.',
];

const fixtureGoldenValues = {
  e84CraftZero: {
    pc: {
      mode0: [45, 61],
      mode1: [43, 58],
      mode2: [42, 66],
      unarmed: [8, 10],
    },
    npc: {
      unarmed: [161, 248],
      withWeapon: [168, 263],
    },
  },
  e120Craft103Tier40: {
    craftOnlyMinMax: [42, 84],
    featureSentinelMinMax: [50, 76],
    pc: {
      mode0: [47, 64],
      mode1: [44, 60],
      mode2: [43, 69],
    },
    npcWithWeapon: [169, 264],
    column0Craft: expectedCraft3,
    cacheColumns: {
      '0xbbc': expectedCraft2,
      '0xbc0': expectedCraft1,
      '0xbc4': expectedCraft3Column,
    },
  },
  skillChain: {
    category3Index: 7,
    rawSkill: 22,
    zeroSkillDamage: 45,
    skill22Damage: 1040,
  },
  delays: {
    pcOriginNegativeSkill: 40,
    playerDelayNegativeSkillClamped: 30,
    adjustMode0: { modifier: 25, cache19c: 40, cache1ac: 48 },
    adjustMode1: { modifier: 25, cache19c: 56, cache1ac: 10000 },
    adjustMode2: { modifier: 25, cache19c: 64, cache1ac: 10000 },
    adjustLowerClamp: { modifier: -90, cache19c: 500, cache1ac: 600 },
    adjustUpperClamp: { modifier: 100, cache19c: 25, cache1ac: 30 },
  },
  dualWield: {
    level: 1,
    skill: 0,
    originDelays: [50, 50],
    dualProb: 8,
    delayMod: 119,
    threshold: 9,
    roll9: true,
    roll10: false,
  },
  battleCast: {
    attackCalls: [
      ['primary_melee_attack', '0x080b9e84', '0x080ba469'],
      ['secondary_melee_attack', '0x080ba0d8', '0x080ba4aa'],
    ],
    gates: [
      'defender.bfc==0',
      'is_spawn_casting!=0',
      'killResult!=1',
      'totalDamage!=0',
    ],
    battleCastCalls: [
      ['primary', '0x080ba738', '0x080c262c', 20],
      ['secondary', '0x080ba78b', '0x080c262c', 20],
    ],
  },
};

const callEdgesTotal = callScanEvidence.reduce((sum, entry) => sum + entry.count, 0);
const jumpTableEntryCount = jumpTableEvidence.reduce((sum, entry) => sum + entry.entries.length, 0);
const tableRowTotal = tableEvidence.reduce((sum, entry) => sum + entry.rows, 0);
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

const summaryCounts = {
  dependencies: dependencyEvidence.length,
  tables: tableEvidence.length,
  tableRows: tableRowTotal,
  ghidraSpans: ghidraSpanEvidence.length,
  canonicalSlices: canonicalSliceEvidence.length,
  constants: constantEvidence.length,
  anchors: byteAnchorEvidence.length,
  callScanTargets: callScanEvidence.length,
  directCallEdges: callEdgesTotal,
  jumpTableEntries: jumpTableEntryCount,
  findings: findings.length,
  corrections: corrections.length,
  residuals: residuals.length,
  routeStatusProposals: routeStatusProposals.length,
  acceptanceTargets: acceptanceTargets.length,
  implementationRequirements: implementationRequirements.length,
};

const evidenceBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  originalCodeReplay: false,
  syntheticExecution: false,
  summary:
    'Byte/table/control-flow verification plus deterministic in-script models; no original client/server execution, live capture, DB/network access, or product mutation.',
};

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
      '战技映射、非零 craft 伤害、延迟、主动武器组、双持概率与近战到 battle-cast 的静态合同已闭合；x87/84 B 运行态记录、真实 RNG/kill、battle-cast 内部副作用与实机槽位仍 blocked。',
  },
  routeStatusProposals,
  relatedRoutesUnchanged: ROUND.relatedRoutes,
  relatedRoutesNote:
    'RR-13-U01..RR-13-U07 are listed only as downstream skill-growth/experience relationship context; E120 makes no status proposal for them and writes no shared roadmap/scorecard.',
};

const dependencyCrossChecks = {
  e84: {
    summary: {
      total: e84Evidence.summary.total,
      passed: e84Evidence.summary.passed,
      failed: e84Evidence.summary.failed,
    },
    residualsRetained: e84ResidualChecks,
    boundaryNote:
      'E84 frozen evidence is preserved byte-for-byte; E120 refines nonzero craft and skill-map statics without rewriting E84 residuals.',
  },
  e117: {
    staticOnly: e117Evidence.staticOnly,
    runtimeClaim: e117Evidence.runtimeClaim,
    runtimeProbeStatus: e117Evidence.runtimeProbe?.status,
    passedAssertions: e117Evidence.summary.passedAssertions,
    failedAssertions: e117Evidence.summary.failedAssertions,
    boundaryNote: 'E117 remains static-only with its runtime probe blocked.',
  },
};

const expandedCanonicalSlices = ghidraSpanEvidence
  .filter((entry) => entry.canonicalSlice.relation === 'canonical-expands-truncated-ghidra-span')
  .map((entry) => entry.name);
const unchangedGhidraSpans = ghidraSpanEvidence
  .filter((entry) => entry.canonicalSlice.relation === 'same-as-ghidra-span')
  .map((entry) => entry.name);
const canonicalOnlyFunctionNames = canonicalSliceEvidence
  .filter((entry) => !entry.ghidraSpanPresent)
  .map((entry) => entry.name);

const binaryContract = {
  canonicalElf: {
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    sha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    elfClass: 'ELF32',
    endianness: 'little',
    machine: 'i386',
    entry: hex(elfHeader.entry),
    executableLoadSegments: elfSegments.filter((segment) => segment.type === 1 && (segment.flags & 1) !== 0).length,
  },
  dependencyArtifacts: dependencyEvidence,
  tableInputs: {
    count: tableEvidence.length,
    totalRows: tableRowTotal,
    entries: tableEvidence.map((entry) => ({
      id: entry.id,
      file: entry.file,
      bytes: entry.bytes,
      sha256: entry.sha256,
      rows: entry.rows,
      columns: entry.columns,
      bootRows: entry.bootRows,
      identityMatched: entry.identityMatched,
      shapeMatchesBootLoader: entry.shapeMatchesBootLoader,
    })),
  },
  functionEvidence: {
    ghidraSpans: ghidraSpanEvidence.length,
    canonicalSlices: canonicalSliceEvidence.length,
    canonicalExpandedFromGhidra: expandedCanonicalSlices,
    unchangedGhidraSpans,
    canonicalOnly: canonicalOnlyFunctionNames,
    craftGetterBoundary,
  },
  constants: constantEvidence,
  anchors: byteAnchorEvidence,
  craftBootCall: {
    callSite: hex(craftBootCallSource),
    target: hex(craftBootTarget),
    proof: 'literal loader call target resolves to 0x08122254',
  },
  directCallScan: callScanEvidence,
  callScanCrossChecks,
  jumpTables: jumpTableEvidence.map((entry) => ({
    id: entry.id,
    functionName: entry.functionName,
    functionAddress: entry.functionAddress,
    tableAddress: entry.tableAddress,
    count: entry.count,
    actualMapping: entry.actualMapping,
    mappingMatched: entry.mappingMatched,
    boundPatternMatched: entry.boundPattern.matched,
    defaultPatternMatched: entry.defaultPattern.matched,
  })),
};

const skillContract = {
  weave: [
    'category -> get_spawn_weapon_skill_id',
    'item category -> get_index_weapon_skill',
    'skill id -> get_player_skill|get_npc_skill -> get_spawn_skill(addend)',
  ],
  spawnWeaponSkillId: {
    function: 'get_spawn_weapon_skill_id',
    address: '0x080b8270',
    categoryRange: [2, 11],
    mapping: [6, 7, 8, 9, 10, 79, 11, 12, 13, 14],
    default: 0,
    rangeRule: 'unsigned index=(category-2)>>>0; index>9 returns 0',
  },
  indexWeaponSkill: {
    function: 'get_index_weapon_skill',
    address: '0x080c2b4c',
    indexRange: [1, 20],
    mapping: [6, 6, 7, 7, 8, 8, 9, 9, 9, 9, 10, 10, 11, 11, 13, 14, 14, 48, 49, 52],
    default: 0,
    rangeRule: 'unsigned index=(input-1)>>>0; index>19 returns 0',
  },
  playerSkill: {
    function: 'get_player_skill',
    address: '0x0808af14',
    idBoundsInclusive: [0, 80],
    instanceOffset: '0x4ce',
    strideBytes: 2,
    signed: true,
    invalidReturn: -2,
  },
  npcSkill: {
    function: 'get_npc_skill',
    address: '0x0808af5c',
    idBoundsInclusive: [0, 80],
    instanceOffset: '0x4da',
    strideBytes: 2,
    signed: true,
    invalidReturn: -2,
  },
  spawnSkill: {
    function: 'get_spawn_skill',
    address: '0x0808afac',
    kindWordMask: '0xfffe',
    kindDispatch: { 2: 'playerSkill', 4: 'npcSkill', 0x18: 'npcSkill' },
    runtimePointerOffset: 'spawn+0x14',
    nullOrZeroIdReturn: -2,
    addendType: 'signed 16-bit',
    outerIdBounds: null,
    overflowFixture: { id: 81, boundedGetter: -2, addend: 7, result: 5 },
  },
};

const craftAndDamageContract = {
  layout: {
    slotRecordBytes: 84,
    pcCraftRecordBase: 'runtime+0xd28',
    pcCraftRecordIndex: 'slot',
    npcCraftRecordBase: 'runtime+0x700',
    npcCraftRecordIndex: 'equipment slot word at runtime+0x57c+2*slot, minus 1',
    pcEmptySlotReferenceRegion: 'instance+0x574..+0x57c',
    npcEmptySlotDelay: 'instance+0x6bc',
    slotRecordGradeOffset: 'slotRecord+0x17',
    itemBaseCategoryOffset: 'itemBase+0x3d',
    itemBaseBaseMinOffset: 'itemBase+0x3f',
    itemBaseBaseMaxOffset: 'itemBase+0x40',
    itemBaseDelayByteOffset: 'itemBase+0x41',
    itemBaseTierOffset: 'itemBase+0xa4 (unsigned 16-bit)',
    itemBaseFeatureSlots: {
      count: 8,
      featureBase: 'itemBase+0x1a',
      valueBase: 'itemBase+0x2a',
      strideBytes: 2,
      signed: true,
    },
    craftTableBase: '0x083e3ac0',
    craftTableShape: { rows: 10, columns: 7, rowBytes: 28, cells: 70, cellType: 'f32' },
    craftCacheOffsets: {
      max: { '0xbbc': 2, '0xbc0': 1, '0xbc4': 3 },
      min: null,
      unarmedMax: { '0xbbc': 0, '0xbc0': 0, '0xbc4': 0 },
    },
  },
  craftGetter: {
    function: 'get_craft_item_grade_table_value',
    address: '0x0812211c',
    tierClampInclusive: [1, 10],
    columnClampInclusive: [0, 6],
    formula: 'f32(table[clamp(tierArg,1,10)-1][clamp(column,0,6)])',
    tableRowIndexing: 'tier40 -> floor(40/10)-1 = 3 -> table row index 2',
    canonicalSliceNote: craftGetterBoundary.statement,
  },
  craftBonus: {
    function: 'get_bonus_value_adj_by_craft',
    address: '0x08098bc8',
    slotRecordRequired: true,
    gradeGateInclusive: [97, 111],
    tierFormula: 'floor(unsigned16(itemBase+0xa4)/10)-1',
    returnFormula: 'f32(getCraftItemGradeTableValue(column,tierArg) * (grade-100))',
    grade103Tier40Column0: expectedCraft3,
  },
  weaponDamage: {
    functions: {
      min: { name: 'calc_weapon_damage_min', address: '0x08098a28', craftColumn: 0, feature: -0x1591 },
      max: { name: 'calc_weapon_damage_max', address: '0x08098af8', craftColumn: 0, feature: -0x1590 },
    },
    featureScan: 'first of 8 signed16 feature entries equal to requested feature; add its signed16 value',
    noFeatureFallback: 'trunc_toward_zero(((100+craft)/100)*baseStat)',
    matchedFeatureFormula: 'trunc_toward_zero(((featureValue+100+craft)/100)*baseStat)',
    featureFixture: { baseMin: 40, baseMax: 80, result: [50, 76] },
    craftOnlyFixture: { baseMin: 40, baseMax: 80, result: [42, 84] },
  },
  pcDamage: {
    function: 'get_player_damage',
    address: '0x080c2f7c',
    nullRuntimeReturn: 0,
    emptySlot: {
      nonMode0Return: 0,
      unarmedSkillId: 0x0c,
      unarmedCacheWrite: 'max only: three zero f32 values',
    },
    categoryBlock: [0, 15],
    modes: {
      0: { statIndices: { min: 15, max: 14 }, dpsColumnBase: 0, local48: 100 },
      1: { statIndices: { min: 15, max: 14 }, dpsColumnBase: 8, local48: 'stats_bonus[31][selectedStat]' },
      2: { statIndices: { min: 25, max: 24 }, dpsColumnBase: 0, local48: 100 },
    },
    craftCacheWritePolicy: 'max weapon only: columns 0,0,2,1,3 queried; +0xbbc=col2, +0xbc0=col1, +0xbc4=col3',
    minCraftQueryPolicy: 'columns 0,0 only; no cache write',
    goldens: {
      e84CraftZero: { mode0: [45, 61], mode1: [43, 58], mode2: [42, 66], unarmed: [8, 10] },
      e120Craft103Tier40: { mode0: [47, 64], mode1: [44, 60], mode2: [43, 69] },
      skillChain: { category: 3, skillId: 7, rawSkill: 22, damage: 1040, zeroSkillDamage: 45 },
    },
  },
  npcDamage: {
    function: 'get_npc_damage',
    address: '0x080c3520',
    nullRuntimeReturn: 0,
    categoryBlock: [0, 15],
    baseAttackFields: { min: 'runtime+0x6b4', max: 'runtime+0x6b8' },
    statIndices: { min: 25, max: 24 },
    weaponTerm: 'trunc(0.019999999552965164 * (weaponDamage * level))',
    baseTerm: 'trunc(0.009999999776482582 * (baseAttack * statsBonus))',
    result: 'weaponTerm + baseTerm',
    goldens: {
      craftZero: { unarmed: [161, 248], withWeapon: [168, 263] },
      craft103Tier40: [169, 264],
    },
  },
};

const delayContract = {
  originDelay: {
    function: 'get_spawn_origin_delay',
    address: '0x0808f200',
    nullSpawn: 10000,
    pcUnarmedFormula: 'trunc((3 - 0.0010000000474974513 * rawSignedSkill) * 10)',
    pcNegativeSkillFixture: { skill: -1000, result: 40 },
    pcWeapon: 'delayByte; category 0/15 -> 10000',
    npc: 'runtime+0x6bc value; null runtime -> 10000',
    unsupportedKind: 10000,
  },
  playerDelay: {
    function: 'get_player_delay',
    address: '0x080c2ce0',
    nullInstance: 'unchecked in binary; model raises E120_UNCHECKED_NULL',
    unarmedNonMode0: 0,
    unarmedFormula: 'trunc((3 - 0.0010000000474974513 * max(0,rawSignedSkill)) * 10)',
    negativeSkillFixture: { skill: -1000, result: 30 },
    weapon: 'delayByte; category 0/15 -> 0',
  },
  npcDelay: {
    function: 'get_npc_delay',
    address: '0x080c2edc',
    nullInstance: 'unchecked in binary; model raises E120_UNCHECKED_NULL',
    emptySlot: 'runtime+0x6bc',
    weapon: 'delayByte; category 0/15 -> 0',
  },
  spawnDelay: {
    function: 'get_spawn_delay',
    address: '0x0808f35c',
    directCallers: [],
    nullSpawn: 'unchecked in binary; model raises E120_UNCHECKED_NULL',
    dispatch: { 2: 'get_player_delay', 4: 'get_npc_delay', 0x18: 'get_npc_delay' },
    unsupportedKind: 0,
  },
  adjustDelay: {
    function: 'spawn_adjust_delay',
    address: '0x0808eaa0',
    skipMask: '0x200',
    modifierClampInclusive: [-90, 100],
    modifierSource: 'clamp(int32(spawn+0xba4)+int32(spawn+0xba8),-90,100)',
    scaling: 'trunc((origin * 100) / (100 + modifier))',
    modes: {
      0: { originSlots: [1, 0], cache19c: 'scaled(slot1)', cache1ac: 'scaled(slot0)' },
      1: { originSlots: [2], cache19c: 'scaled(slot2)', cache1ac: 10000 },
      2: { originSlots: [3], cache19c: 'scaled(slot3)', cache1ac: 10000 },
      invalid: { originSlots: [], cache19c: 10000, cache1ac: 10000 },
    },
    goldenMode25: {
      mode0: { cache19c: 40, cache1ac: 48 },
      mode1: { cache19c: 56, cache1ac: 10000 },
      mode2: { cache19c: 64, cache1ac: 10000 },
    },
  },
};

const activeWeaponContract = {
  isSpawnCasting: {
    function: 'is_spawn_casting',
    address: '0x080a1088',
    spawnStatePointerOffset: 'spawn+0xe60',
    stateGateOffset: '+0x24',
    linkedReadOffset: '+0x16c',
    zeroPaths: ['cast pointer null', 'state+0x24 equal 0'],
    nonzeroReturn: 'linked+0x16c',
    uncheckedNulls: ['spawn null before spawn+0xe60', 'state+0x24 nonzero with linked null'],
  },
  changeActiveWeapon: {
    function: 'spawn_change_active_weapon',
    address: '0x080b6650',
    gatesInOrder: ['oldGroup==newGroup', 'is_spawn_casting(spawn)!=0', 'newGroup==1 requires slot2', 'newGroup==2 requires slot3'],
    groupSlots: { 0: [0, 1], 1: [2], 2: [3, 4] },
    validReturn: 1,
    sameGroupReturn: 0,
    castingReturn: 0,
    missingNewGroupReturn: 0,
    sideEffectOrder: 'strip old group present slots, then wear new group present slots',
    invalidGroupBehavior: 'invalid group performs no strip/wear for that side but does not by itself change return 1',
  },
};

const dualWieldAndAttackTimesContract = {
  isDualWielding: {
    function: 'is_dual_wielding',
    address: '0x080b8240',
    observedField: 'spawn+0x1b0',
    trueRangeInclusive: [2, 7],
  },
  duelwieldProbability: {
    function: 'spawn_duelwield_probability',
    address: '0x080babe8',
    skillId: 0x12,
    dualProbTable: 'dual_prob[skill+2][level]',
    delayModTable: 'dual_delay_mod[firstSlot1OriginDelay][clamp(slot0OriginDelay,1,100)]',
    thresholdFormula: 'trunc(0.009999999776482582 * dualProb * delayMod)',
    successRule: 'roll <= threshold',
    fixture: { level: 1, skill: 0, delays: [50, 50], dualProb: 8, delayMod: 119, threshold: 9, roll9: true, roll10: false },
    noInternalCallerGate: true,
  },
  meleeCallerGates: {
    function: 'melee_attack',
    address: '0x080ba320',
    rollDualCondition: 'modeRaw==0 && class==3',
    secondaryEligibleCondition: 'probability.success && modeRaw==0 && secondaryCategory1b0!=10',
    attackOrderPerIteration: ['primary_melee_attack', 'secondary_melee_attack if eligible'],
  },
  attackTimes: {
    function: 'spawn_attack_times',
    address: '0x080babd8',
    returnValue: 1,
  },
};

const battleCastContract = {
  entry: { function: 'spawn_battle_cast', address: '0x080c262c', spanBytes: 765 },
  callers: {
    primary: { callSite: '0x080ba738', handCategoryOffset: 'attacker+0x1a0' },
    secondary: { callSite: '0x080ba78b', handCategoryOffset: 'attacker+0x1b0' },
  },
  attackCalls: {
    primary: { caller: 'melee_attack', entry: '0x080b9e84', callSite: '0x080ba469' },
    secondary: { caller: 'melee_attack', entry: '0x080ba0d8', callSite: '0x080ba4aa' },
  },
  gateOrder: [
    { gate: 'defender+0xbfc==0', callerSite: '0x080ba6b1' },
    { gate: 'is_spawn_casting(defender)!=0', callerSite: '0x080ba6c7' },
    { gate: 'killResult!=1', callerSite: '0x080ba6d9' },
    { gate: 'totalDamage!=0', callerSite: '0x080ba6e3' },
  ],
  handSkillChain: [
    'read category at hand offset',
    'get_spawn_weapon_skill_id(category)',
    'if weaponSkillId==0 skip hand',
    'get_spawn_skill(attacker,weaponSkillId)',
    'invoke spawn_battle_cast with resolved signed skill',
  ],
  skipBehavior: 'zero weapon-skill id skips the hand; negative spawn skill does not skip',
  boundaryFlags: { entryInvoked: true, sideEffectsResolved: false },
  golden: fixtureGoldenValues.battleCast,
};

const dependencyContract = {
  verifiedDependencies: dependencyEvidence,
  crossChecks: dependencyCrossChecks,
  inputTables: {
    verified: tableEvidence.map((entry) => entry.id),
    allDependencyIdentitiesMatched: dependencyEvidence.every((entry) => entry.matched),
    allTableIdentitiesMatched: tableEvidence.every((entry) => entry.identityMatched),
    allTableShapesMatchFile: tableEvidence.every((entry) => entry.shapeMatchesFile),
    allTableShapesMatchBootLoader: tableEvidence.every((entry) => entry.shapeMatchesBootLoader),
  },
};

const residualIds = residuals.map((entry) => entry.id);
const residualByGrade = residuals.reduce((counts, entry) => {
  counts[entry.grade] = (counts[entry.grade] ?? 0) + 1;
  return counts;
}, {});
const residualSummary = {
  total: residuals.length,
  status: residuals.every((entry) => entry.status === 'blocked') ? 'all-blocked' : 'mixed',
  byGrade: residualByGrade,
  ids: residualIds,
  allStaticOnly: residuals.every((entry) => entry.staticOnly === true),
  allRuntimeClaimFalse: residuals.every((entry) => entry.runtimeClaim === false),
};

const contractDocument = {
  schema: 'gayax-e120-weapon-skill-damage-static-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  evidenceBoundary,
  routeContract,
  scope,
  binaryContract,
  skillContract,
  craftAndDamageContract,
  delayContract,
  activeWeaponContract,
  dualWieldAndAttackTimesContract,
  battleCastContract,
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
  schema: 'gayax-e120-weapon-skill-damage-static-residuals-v1',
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
      'no-runtime-execution',
      'no-live-capture',
      'x87-precision-unobserved',
      'runtime-record-semantics-unobserved',
      'battle-cast-side-effects-open',
      'rng-kill-unobserved',
      'runtime-slot-state-unobserved',
    ],
  },
};

const schemaDocument = {
  schema: 'gayax-e120-weapon-skill-damage-static-schema-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  description:
    'Static weapon-skill, nonzero-craft damage, delay, active-weapon, dual-wield, and melee battle-cast contract, deterministic evidence, residuals, and readback manifest for E120.',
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
      'skillContract',
      'craftAndDamageContract',
      'delayContract',
      'activeWeaponContract',
      'dualWieldAndAttackTimesContract',
      'battleCastContract',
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

const evidenceDocument = {
  schema: 'gayax-e120-weapon-skill-damage-static-evidence-v1',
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
    executableLoadSegments: elfSegments.filter((segment) => segment.type === 1 && (segment.flags & 1) !== 0),
  },
  binaryEvidence: {
    ghidraSpans: ghidraSpanEvidence,
    canonicalSlices: canonicalSliceEvidence,
    craftGetterBoundary,
    constants: constantEvidence,
    byteAnchors: byteAnchorEvidence,
    craftBootCall: {
      source: hex(craftBootCallSource),
      target: hex(craftBootTarget),
      bytesHex: craftBootCall.toString('hex'),
    },
    directCallScan: callScanEvidence,
    callScanCrossChecks,
    jumpTables: jumpTableEvidence,
  },
  deterministicModels: {
    modelCaveat:
      'deterministicModels and fixture fixtures are in-script interpretation models anchored to binary bytes/tables; they are not original client/server execution and do not create runtimeClaim.',
    fixtureEvidence,
    dependencyCrossChecks,
    modelConstants: floatConstantByName,
    helperModelCoverage: [
      'get_stats_bonus/stat_bonus row clamp',
      'melee_base_dps/dps_compatiblelevel/comp_lvl_weapon_dam_bonus lookups',
      'skill_bonus row clamp and signed raw-skill indexing',
      'dual_prob/dual_delay_mod table lookups',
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
) {
  throw new Error('static-only or runtime-claim boundary failed');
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
    throw new Error(`invalid residual contract: ${JSON.stringify(residual, null, 2)}`);
  }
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
  artifact: 'gayax-e120-weapon-skill-damage-static-manifest-v1',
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
  const missingExpectedEntries = OUTPUT_NAMES.filter((name) => !entries.includes(name));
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
  if (!afterWrite.exists || afterWrite.missingExpectedEntries.includes(fileName)) {
    readbackMismatches.push({ entry: fileName, reason: 'missing' });
    continue;
  }
  const onDisk = fs.readFileSync(targetPath);
  const expected = Buffer.from(computedTexts.get(fileName), 'utf8');
  if (!onDisk.equals(expected)) {
    readbackMismatches.push({
      entry: fileName,
      reason: onDisk.length === expected.length ? 'byte-mismatch' : 'length-mismatch',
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
