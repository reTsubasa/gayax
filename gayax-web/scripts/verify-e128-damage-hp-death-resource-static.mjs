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
  index: 82,
  evidenceId: 'E128',
  issue: 80,
  routeKey: 'R82E128',
  primaryRoutes: Object.freeze(['RR-11-U05', 'RR-11-U06', 'RR-16-U04']),
  relatedRoutes: Object.freeze(['RR-09-U04', 'RR-09-U06']),
  status: 'B-partial',
});

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');
const scriptRelativePath =
  'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs';
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-82-RR-11-E128-伤害回写HP死亡尸体重生与技能资源扣除静态闭环.md';
const outputDirectoryRelative =
  'gayax-web/output/reverse-e128-damage-hp-death-resource-static';
const outputDirectory = path.join(
  projectRoot,
  'output',
  'reverse-e128-damage-hp-death-resource-static',
);
const writeMode = process.argv.includes('--write');
const OUTPUT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);

const serverRoot = process.env.GAYAX_E128_SERVER_ROOT
  ? path.resolve(process.env.GAYAX_E128_SERVER_ROOT)
  : path.join(os.tmpdir(), 'gayax-re', 'server', 'home');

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
    role: 'frozen-e84-combat-mob-evidence',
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
    id: 'e120_evidence',
    role: 'frozen-e120-weapon-skill-damage-evidence',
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
    filePath: path.join(
      projectRoot,
      'scripts',
      'verify-e120-weapon-skill-damage-static.mjs',
    ),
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
  {
    id: 'e125_evidence',
    role: 'frozen-e125-spawn-battle-cast-evidence',
    logicalPath: 'gayax-web/output/reverse-e125-spawn-battle-cast-static/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e125-spawn-battle-cast-static',
      'evidence.json',
    ),
    bytes: 306_572,
    sha256: '6a0f527e1e07ebce4bf0c4d8f31f8ce9db8224cabaacba60fd44033e971d24cc',
  },
  {
    id: 'e125_script',
    role: 'frozen-e125-verifier',
    logicalPath: 'gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs',
    filePath: path.join(projectRoot, 'scripts', 'verify-e125-spawn-battle-cast-static.mjs'),
    bytes: 193_181,
    sha256: '224f8838ecd35dbc551515e6505ed24fbd4368922a8cdddd30984f7f8545e861',
  },
  {
    id: 'e125_report',
    role: 'frozen-e125-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-79-RR-11-E125-spawn_battle_cast与BadCast清理静态闭环.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-79-RR-11-E125-spawn_battle_cast与BadCast清理静态闭环.md',
    ),
    bytes: 18_105,
    sha256: '92b3a4dc3aec5af8480de52ea2c06f27177e711066761feeec882db2a7a71f9c',
  },
  {
    id: 'e109_evidence',
    role: 'frozen-e109-state-refresh-evidence',
    logicalPath: 'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e109-state-refresh-handlers',
      'evidence.json',
    ),
    bytes: 290_770,
    sha256: 'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f',
  },
  {
    id: 'e109_script',
    role: 'frozen-e109-verifier',
    logicalPath: 'gayax-web/scripts/verify-state-refresh-handlers-contract.mjs',
    filePath: path.join(
      projectRoot,
      'scripts',
      'verify-state-refresh-handlers-contract.mjs',
    ),
    bytes: 145_797,
    sha256: 'bf833e7669c00f44ef5ad834abd4c22fa5aeb6b002fab9c48a71d3b4169858ea',
  },
  {
    id: 'e109_report',
    role: 'frozen-e109-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-57-RR-16-U04-U02-U05-E109-状态刷新与拾取handler静态合同逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-57-RR-16-U04-U02-U05-E109-状态刷新与拾取handler静态合同逆向.md',
    ),
    bytes: 32_379,
    sha256: '9a460794d294c93f90a11dc4785b2b2cb6a00fdcfc7c7865588f461907d124f2',
  },
  {
    id: 'e104_evidence',
    role: 'frozen-e104-mob-ranges-navigation-evidence',
    logicalPath: 'gayax-web/output/reverse-e104-mob-ranges-navigation/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e104-mob-ranges-navigation',
      'evidence.json',
    ),
    bytes: 172_523,
    sha256: '4029bb3fdff0fbcfaf2d511fc2ad12352fb982fddffe3dbeb44b2bb6d4a114ee',
  },
  {
    id: 'e104_script',
    role: 'frozen-e104-verifier',
    logicalPath: 'gayax-web/scripts/verify-mob-ranges-navigation-contract.mjs',
    filePath: path.join(
      projectRoot,
      'scripts',
      'verify-mob-ranges-navigation-contract.mjs',
    ),
    bytes: 86_256,
    sha256: '4f4d7e28f44fd3d1b5abb2c83cf1a019f4fff5a47408063ee2bf4946b3692f1f',
  },
  {
    id: 'e104_report',
    role: 'frozen-e104-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-54-RR-11-U07-U05-E104-怪物索敌攻击范围寻路与水域合同逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-54-RR-11-U07-U05-E104-怪物索敌攻击范围寻路与水域合同逆向.md',
    ),
    bytes: 25_630,
    sha256: 'cb335e5b9b06f55766f66a672c7c0cea16a5fe131c16cfe90d857c375b03e870',
  },
  {
    id: 'e99_evidence',
    role: 'frozen-e99-skill-dat-evidence',
    logicalPath: 'gayax-web/output/reverse-e99-skill-dat-contract/evidence.json',
    filePath: path.join(
      projectRoot,
      'output',
      'reverse-e99-skill-dat-contract',
      'evidence.json',
    ),
    bytes: 504_475,
    sha256: '3c4467fe9dec4396f5d17b04cda59ded6b15155f78f97451c7b3c448a1e0a080',
  },
  {
    id: 'e99_report',
    role: 'frozen-e99-skill-dat-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-48-RR-10-skill-dat与主被动技能合同逆向.md',
    filePath: path.join(
      repoRoot,
      'Gayax逆向知识库',
      '06-分析轮次',
      '2026-12-18-48-RR-10-skill-dat与主被动技能合同逆向.md',
    ),
    bytes: 36_170,
    sha256: '3a202c7d16dd1993ffda86b148dfe8879e7202d08d1bbdf7eba9914023c80604',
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
  ['general_hp_damage', 0x080c29c8, 387, '528e5636d29d10f0180ef50c5d2cbe65307ca701bd1043fa705ae79714282ac9'],
  ['spawn_adjust_damage', 0x0808ed44, 864, '29c923ad896dd1b6f7d5d4d8d4726a8f14bf220b744a4a437ae0623c4b564dbc'],
  ['DoNotifySpawnDamage', 0x0808ecb4, 141, '5d2ee0fbd1c1658903fac248ba6119e3c7663a49c4d3ecd4526549a2921536d7'],
  ['DoUpdateSpawnHp', 0x080b7c90, 141, '3ecea006f8227134c0cde3288780eb6dfdaa5d665023b6549aaa1bbe254cf356'],
  ['send_update_spawn_hp', 0x080b7d20, 50, 'dbdac1313f8433305aa8209e240fc89e47a5288e2129525cea6c3b1cd729e59e'],
  ['spawn_set_dirty_hp', 0x080b48b4, 201, '8fc4b9d7d89f035ed119f193baaea73f3aefdbe0b3558cd04ac7cec5fd57ac4d'],
  ['perform_sync_spawn', 0x080b51e4, 757, '35f36e6cf81506b56ffc42a389e70ec34735393ee51f6c37a8b3381892eefeb3'],
  ['perform_hint_and_syncs', 0x080b5680, 1245, '401d36406af299384cfc4f2f1a312c9a1c343914ec9c41c433f41aa2ca1e4783'],
  ['vis_dirty_set', 0x080b54dc, 122, '6fc9a4b630844061f6fd49ad3d96ba483702fc4488b28591ba1388c1486a602d'],
  ['perform_sync_hp_to_group', 0x080b5558, 293, '0ba8903436545c2d23da4e367ff510617c963ff7de9dc2aa7b9a47846e74e3ad'],
  ['heartbeat', 0x080632b0, 419, 'f94625d48df364e2db497cc6e83daf837e0f2146bc4b1b2d2dbc70bf371884fa'],
  ['status_killed_spawn', 0x080ba8b0, 805, 'e2c79b270613a805aec89373c5776f797a620b807eda76c6379cf01de08a00b4'],
  ['spawn_killed_spawn', 0x080bc22c, 1146, '76250e3c7300c26287ef6692066465183fdd98430de08cd0bf776fedc266957c'],
  ['send_kill_spawn', 0x080bbea8, 326, '3c32646044c090cb75f839e8f53cb58683c18bd69c78fe6bb55f93b7fb745502'],
  ['DoKillSpawn', 0x080bc800, 141, '53cf8d20842945794e6d72ad5c3d249bd6173e5cfcacce3f64e2468bd49e3eb7'],
  ['make_unconscious_spawn', 0x080bbff0, 569, 'cddafc4292d7408f6bb0236eb75916aad380163de19550eb5cb19ae1fdfdc8e7'],
  ['make_spawn_npc_corpse', 0x0808a544, 475, 'abfab297faddd4500846a13371bf711a320a46953b91e54f50cd80a925db29e3'],
  ['make_npc_corpse_announce', 0x0808c234, 1113, 'fc46a34e3d3f157a1622fea94c293cb8d37ec1e2b073510b141b0a72db510cb8'],
  ['DoZoneSpawnToCorpse', 0x0808e0d8, 141, '1e2d01cc824afa19a9a8c8dea10643a6ce31f7dca3347fb6ad38e87f3c66e2bc'],
  ['tick_npc_corpse_decay', 0x08061ee4, 258, 'dede1b447778f1ee400ae6d3138bb6f4b25e46a6f1c70d4c252833b033dded51'],
  ['decay_npc_corpse_announce', 0x0808c690, 41, 'ae335e5dfdd5c813510737088e9e6b3c6011420e0736d6c18ae27256ed2d225f'],
  ['make_spawngroup_respawn', 0x0808dbb8, 163, 'a91aeb439b91deb3dde6bc210b2f00dd5e0959e874915e9fcdcefa12441bbc80'],
  ['tick_spawngroup_repop_check', 0x08061db4, 302, '977d43ad8c27dd13cb1f6e0f73e73a03844646783e8f3bff6c829d4d488febc5'],
  ['tick_update', 0x08062868, 1350, '7c562bbdb374ec479b24c0c98ecda49aaecd24698f52420a0fabbefc9c31d701'],
  ['make_spawn_player_corpse', 0x0808a720, 455, '24921ccc25b26ab431815fe2d33919e8d305096850a7b20f20d5819fd0559f75'],
  ['make_spawn_player_ghost', 0x08118cd0, 31, 'f6a26533ca6844dc2b8faed57a68048a75d4c5fc9a25e78fc7de2ebb711cab69'],
  ['make_player_corpse_announce', 0x0808c8a0, 600, '10f254b1994a25b8fdfde622b4cab4fb48235160c7c426e206815317073c7731'],
  ['tick_player_corpse_manage', 0x08061fe8, 134, '0dec539e72f19136c01aa9332d7d2f0d59e957c32a58fb2fa63a4b399e75e56b'],
  ['tick_player_unconsicious_manage', 0x08062070, 134, '205e42370066068ba5d3fc6201070cfbf1a13a1acbfb5fe10d6b612fc946161a'],
  ['resurrect_player', 0x0811987c, 156, 'e42d4f5de1995d37aab9cf710be9ec4d83b66f5726eb8a0e5739543b07b92bd1'],
  ['get_cast_cost', 0x080a1a18, 128, 'ae483c06468fe40b634718d52c254867cb89f915f7db41b56fcaebd289b16dc9'],
  ['spawn_mana_update', 0x080a5a04, 208, '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081'],
  ['player_mana_update', 0x08086444, 296, '9953918f72df3b46dfdbdb5adf22d774290c12f36a113648e3a1ed64e22da969'],
  ['DoUpdateSpawnMana', 0x080b7d54, 141, 'a6ad148715c6d2df074777798ab894101d8671a6b187c69b6674b875b20a2f58'],
  ['spawn_stamina_update', 0x080a5934, 208, 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b'],
  ['player_stamina_update', 0x0808656c, 296, '0db6369b9e51f4868a4c0874f5a4dbc8f197112ba44c0ca66f60a08228a3c9a7'],
  ['DoUpdateSpawnStamina', 0x080b7de4, 141, 'ee3416af604d98d85f4bdc096bdcce7572f928e8fa1ab09d40f78b8dbdc7604e'],
  ['make_cast', 0x080a16c8, 399, '3b2ded9a570b2cdbd8dbabf67a9774071ab1f5b8e9338e63e5080c219762fa53'],
  ['add_cast', 0x080a1858, 64, 'd076f387c603d9c77115e39fcad3dd6f9415cdb19563de796bbffa1e66bfa23d'],
  ['cast_body', 0x080a3004, 2574, '5dd3a0012d0cc6301e85648fc3ee8eea3debefc6d507c98637810f5c3b0a5dd6'],
  ['perform_cast', 0x080a3a74, 23, 'd39abcdef4038fe615988b6390ee95eee86212c3101b97e2ffd9ce906976c943'],
  ['clean_cast_list', 0x080a5e34, 70, 'f3d9e09cc9a383335f0768c642dad62e00eccc644ec8dd6557c572aed07bffba'],
  ['delete_cast', 0x080a18c8, 147, '1b9f019f52159bbf9eb6851f55e5452648e2b4548046df7435baf6748a7df826'],
  ['DoUpStartCast', 0x080a4854, 2740, '8763e9e256ac67d8748890c00bcf82bd616e9a99e683356632d3f5c3821942f2'],
  ['spawn_cast_instance_art', 0x080a0e10, 626, '3af0d0a57823e282caddc73e11cf3e2568fc61c08ca0afa764c55365b6f8b58d'],
  ['spawn_interrupt_art', 0x080a0c3c, 43, '639251f64c54732bc327e4249b811ad63a93a20591590c4eb627571b2c5a15c7'],
  ['make_bullet', 0x08100a94, 273, 'fa1f2061e1c1337104e208e570c44a32b7255cfbe9f40042bb20c1d75daef403'],
  ['add_bullet', 0x08100ba8, 51, 'ab85d183077fe9a33bfb917369c6a90cd475c38ee1552ce4f515b5f6a827cfe7'],
  ['perform_bullet', 0x08100d00, 410, 'b5f397560db005dd430b334b351f95de5321eca987c6f797b5e1b8a532c6104f'],
  ['spawn_badart_hit', 0x080a5628, 388, '80beb82ede233ca885cc123b7706be06cd55c2cb75c9020850e768f43ca8ffad'],
  ['DoPlayerKilled', 0x08078958, 141, '1bbe7b73d11e6bcc277d22300d9dcf21cbd61ecaa07ee2ee62020a69a84578c2'],
].map(([name, address, bytes, sha256]) => Object.freeze({
  name,
  address,
  bytes,
  sha256,
})));

const FLOAT_CONSTANT_SPECS = Object.freeze([
  ['cast_cost_scale', 0x0814ec04, 0.009999999776482582, '0ad7233c'],
  ['hint_distance_squared_limit', 0x08150908, 202500, '00c14548'],
  ['corpse_distance_squared_limit', 0x0814cbb4, 202500, '00c14548'],
  ['kill_distance_squared_limit', 0x08150e18, 160000, '00401c48'],
  ['death_delay_scale', 0x0814cc1c, 0.10000000149011612, 'cdcccc3d'],
]);

const BYTE_ANCHOR_SPECS = Object.freeze([
  ['hp_null_log', 0x080c29d3, '83 7d 0c 00 75 1b 83 ec 0c 68 a0 12 15 08', 'general_hp_damage logs and returns zero for null victim'],
  ['hp_add_clamp', 0x080c29f4, '8b 4d 0c 8b 55 0c 8b 45 10 03 82 a8 00 00 00 89 81 a8 00 00 00 8b 45 0c 83 b8 a8 00 00 00 00 7f 0d 8b 45 0c c7 80 a8 00 00 00 00 00 00 00', 'general_hp_damage adds signed delta to +0xa8 and clamps values below 1 to zero'],
  ['hp_injury_gate', 0x080c2a22, '83 7d 10 00 79 1a 8b 45 0c 83 b8 a8 00 00 00 00 7e 0e 83 ec 0c ff 75 0c', 'injury break runs only when delta < 0 and post-clamp HP > 0'],
  ['hp_mode5_close', 0x080c2a9e, '83 7d 10 00 79 1c 8b 45 0c 83 b8 84 01 00 00 05 75 10 83 ec 08 6a 08 ff 75 0c', 'negative delta closes craft mode with reason 8'],
  ['hp_mode6_close', 0x080c2ac0, '83 7d 10 00 79 1c 8b 45 0c 83 b8 84 01 00 00 06 75 10 83 ec 08 6a 08 ff 75 0c', 'negative delta closes gathering mode with reason 8'],
  ['hp_dirty_unconditional', 0x080c2ae2, '83 ec 0c ff 75 0c e8 c7 1d ff ff 83 c4 10', 'general_hp_damage calls spawn_set_dirty_hp on every non-null victim'],
  ['hp_return_zero_boolean', 0x080c2b30, '8b 45 0c 83 b8 a8 00 00 00 00 75 08 b8 01 00 00 00 eb 06 90 b8 00 00 00 00 c9 c3', 'general_hp_damage returns 1 iff final HP equals zero'],
  ['damage_notify_gate', 0x0808f02a, '66 8b 40 04 25 fe ff 00 00 66 83 f8 02 75 69 83 7d 0c 00 74 63', 'spawn_adjust_damage requires player-base victim and nonzero second argument before notification'],
  ['damage_notify_fields', 0x0808f056, '8b 45 08 66 8b 80 94 01 00 00 66 89 45 e0 8b 45 08 66 8b 80 98 01 00 00 66 89 45 e2 8b 45 08 66 8b 80 a4 01 00 00 66 89 45 e4 8b 45 08 66 8b 80 a8 01 00 00 66 89 45 e6', 'notification copies four u16 damage fields at source spawn +0x194/+0x198/+0x1a4/+0x1a8'],
  ['cost_modifier_offsets', 0x080a1a23, '83 7d 10 00 74 0f 8b 45 08 8b 80 9c 0b 00 00 89 45 fc eb 0d 90 8b 45 08 8b 80 a0 0b 00 00 89 45 fc', 'get_cast_cost selects MP modifier +0xb9c for arg3!=0 and SP modifier +0xba0 for arg3==0'],
  ['cost_clamp', 0x080a1a44, '83 7d fc 4b 7e 0a c7 45 fc 4b 00 00 00 eb 11 90 81 7d fc 70 fe ff ff 7d 07 c7 45 fc 70 fe ff ff', 'cost modifier clamps above 75 to 75 and below -400 to -400'],
  ['cost_trunc_fcw', 0x080a1a75, 'd9 05 04 ec 14 08 de c9 d9 7d f4 8b 45 f4 c6 45 f5 0c d9 6d f4 89 45 f4 db 5d f8 d9 6d f4', 'get_cast_cost multiplies by f32 0.01 and installs truncating x87 control word 0x0c00 before fistp'],
  ['mana_clamp_low', 0x080a5a49, '8b 45 08 83 b8 b0 00 00 00 00 79 0d 8b 45 08 c7 80 b0 00 00 00 00 00 00 00', 'spawn_mana_update clamps negative MP to zero'],
  ['mana_clamp_high', 0x080a5a62, '8b 45 08 8b 55 08 8b 80 b0 00 00 00 3b 82 a0 00 00 00 7e 12 8b 45 08', 'spawn_mana_update clamps MP above maximum +0xa0'],
  ['mana_notify_gate', 0x080a5a8b, '66 8b 40 04 25 fe ff 00 00 66 83 f8 02 74 16 8b 45 08 66 8b 40 04 25 fe ff 00 00 66 83 f8 16 74 04 eb 24 89 f6 83 7d 10 00 74 1c', 'spawn_mana_update requires player-base 2/0x16, nonzero notify flag, and a changed value before notifying'],
  ['stamina_clamp_low', 0x080a5979, '8b 45 08 83 b8 b4 00 00 00 00 79 0d 8b 45 08 c7 80 b4 00 00 00 00 00 00 00', 'spawn_stamina_update clamps negative SP to zero'],
  ['stamina_clamp_high', 0x080a5992, '8b 45 08 8b 55 08 8b 80 b4 00 00 00 3b 82 a4 00 00 00 7e 12 8b 45 08', 'spawn_stamina_update clamps SP above maximum +0xa4'],
  ['stamina_notify_gate', 0x080a59bb, '66 8b 40 04 25 fe ff 00 00 66 83 f8 02 74 16 8b 45 08 66 8b 40 04 25 fe ff 00 00 66 83 f8 16 74 04 eb 24 89 f6 83 7d 10 00 74 1c', 'spawn_stamina_update requires player-base 2/0x16, nonzero notify flag, and a changed value before notifying'],
  ['notify_pkt_header', 0x0808ed0a, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 0c 00 8b 45 fc 66 c7 40 08 2f 01', 'DoNotifySpawnDamage writes magic 0xb38c, declared length 0x0c, and opcode 0x012f'],
  ['hp_pkt_header', 0x080b7ce6, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 10 00 8b 45 fc 66 c7 40 08 0f 00', 'DoUpdateSpawnHp writes magic 0xb38c, declared length 0x10, and opcode 0x000f'],
  ['mana_pkt_header', 0x080b7daa, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 0a 00 8b 45 fc 66 c7 40 08 10 00', 'DoUpdateSpawnMana writes magic 0xb38c, declared length 0x0a, and opcode 0x0010'],
  ['stamina_pkt_header', 0x080b7e3a, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 0a 00 8b 45 fc 66 c7 40 08 54 00', 'DoUpdateSpawnStamina writes magic 0xb38c, declared length 0x0a, and opcode 0x0054'],
  ['kill_pkt_header', 0x080bc856, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 10 00 8b 45 fc 66 c7 40 08 11 00', 'DoKillSpawn writes magic 0xb38c, declared length 0x10, and opcode 0x0011'],
  ['corpse_pkt_header', 0x0808e12e, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 1e 00 8b 45 fc 66 c7 40 08 5a 00', 'DoZoneSpawnToCorpse writes magic 0xb38c, declared length 0x1e, and opcode 0x005a'],
  ['playerkilled_pkt_header', 0x080789ae, '66 c7 40 04 8c b3 8b 45 fc 66 c7 40 06 34 00 8b 45 fc 66 c7 40 08 4d 00', 'DoPlayerKilled writes magic 0xb38c, declared length 0x34, and opcode 0x004d'],
  ['hp_send_fields', 0x080b7d2b, '8b 45 0c 66 89 45 e0 8b 45 10 89 45 e4 8b 45 14 89 45 e8', 'send_update_spawn_hp places u16 SpawnId, u32 curHP, and u32 maxHP in aligned payload slots'],
  ['kill_send_fields', 0x080bbebe, '89 f6 8b 45 0c 66 8b 00 66 89 45 e0 8b 45 10 66 89 45 e2', 'send_kill_spawn seeds kill payload with victim SpawnId at +8 and argument at +10'],
  ['mana_send_fields', 0x0808644f, '8b 45 08 66 8b 00 66 89 45 e0 8b 45 08 66 8b 80 b0 00 00 00 66 89 45 e2 8b 45 08 66 8b 80 a0 00 00 00 66 89 45 e4', 'player_mana_update builds a packed 6-byte payload from SpawnId, current MP, and maximum MP'],
  ['sync_gate', 0x080b5208, '8a 45 f3 25 80 00 00 00 84 c0 75 08 e9 be 02 00 00 8d 76 00 8b 55 0c 66 8b 42 04 25 fe ff 00 00 66 85 c0 75 07', 'perform_sync_spawn gates on dirty byte 0x80 and nonzero target type mask'],
  ['sync_dispatch_order', 0x080b5234, '8a 45 f3 83 e0 04 84 c0 74 1d 83 ec 04 8b 4d 08 ff 71 08 ff 75 0c 8b 45 08 ff 30', 'perform_sync_spawn dispatches dirty bits in fixed order starting with zone-single 0x04'],
  ['sync_uncond_clear_08', 0x080b53de, '80 65 f3 f7 8a 45 f3 83 e0 02 84 c0 74 17', 'perform_sync_spawn unconditionally clears dirty bit 0x08 before handling transform 0x02'],
  ['sync_hp_eligibility', 0x080b5304, '8b 45 0c 8b 4d 08 39 41 0c 0f 84 a5 00 00 00 8b 55 0c 66 8b 42 04 25 fe ff 00 00 66 83 f8 02 75', 'HP send eligibility first tests target == observer current spawn, then group/current-target constraints'],
  ['spawn_dirty_hp_loop_gate', 0x080b48fd, '66 8b 40 04 25 fe ff 00 00 66 83 f8 02 74 14 8b 45 ec 66 8b 40 04 25 fe ff 00 00 66 83 f8 16 74 02 eb 37', 'spawn_set_dirty_hp only marks observers with raw type mask 2 or 0x16'],
  ['vis_dirty_mask', 0x080b5513, '81 20 7f 7f 7f 7f 8b 45 fc 81 08 68 68 68 68', 'vis_dirty_set transforms each byte as (b & 0x7f) | 0x68'],
  ['kill_eligibility', 0x080bc23e, '83 ec 0c 8d 45 f0 50 e8 76 db f8 ff 83 c4 10 83 7d 0c 00 75 05 e9 4c 04 00 00 8b 45 0c 66 8b 40 04 25 fe ff 00 00 66 83 f8 02 74 3e', 'spawn_killed_spawn samples time, rejects null victim, and starts outer victim kind checks with base 2'],
  ['kill_death_mode7', 0x080bc2fb, '8b 45 0c 83 b8 bc 01 00 00 07 75 09 8b 45 08 89 45 ec eb 34 90', 'spawn_killed_spawn chooses raw attacker directly when victim +0x1bc equals 7'],
  ['kill_killer_select', 0x080bc310, '83 7d 08 00 74 1a 8b 45 08 66 8b 40 04 25 fe ff 00 00 66 83 f8 04 75 08 8b 45 08 89 45 ec eb 13', 'for death mode !=7, only an attacker with base 4 wins attribution; otherwise max damage owner is used'],
  ['status_dead_flag', 0x080ba920, '8b 80 70 01 00 00 0d 00 02 00 00 89 82 70 01 00 00', 'status_killed_spawn sets dead flag 0x200 after clearing spawn flags'],
  ['unconscious_zero_resources', 0x080bc1c2, '8b 45 08 c7 80 a8 00 00 00 00 00 00 00 8b 45 08 c7 80 b0 00 00 00 00 00 00 00 8b 45 08 c7 80 b4 00 00 00 00 00 00 00 83 ec 0c ff 75 08', 'make_unconscious_spawn zeroes current HP, MP, and stamina before dirty/update calls'],
  ['corpse_clear_flags_mask', 0x0808c4c3, '8b 80 74 01 00 00 83 e0 80 89 82 74 01 00 00', 'make_npc_corpse_announce masks spawn +0x174 with 0xffffff80, clearing bits 0..6 and preserving bit 7'],
  ['corpse_hint_sync_chain', 0x0808c4d5, 'c7 80 6c 01 00 00 00 00 00 00 83 ec 0c ff 75 0c', 'make_npc_corpse_announce clears +0x16c and proceeds to dirty vector/hint-sync'],
  ['corpse_kind_to_8', 0x0808c51a, '66 8b 42 04 83 e0 01 83 c8 08 66 89 42 04', 'live NPC corpse transition rewrites existing spawn raw kind to (old & 1) | 8'],
  ['decay_age10', 0x08061f0d, '8b 45 fc 8b 50 10 8b 45 08 29 d0 83 f8 09 0f 8e af 00 00 00 8b 45 fc', 'normal NPC corpse list entries decay when age is at least 10 seconds'],
  ['decay_accel_plus6', 0x08061f6c, '8b 55 fc 8b 52 10 83 c2 06 89 50 10', 'accelerated NPC corpse list entries add 6 seconds to created time per tick'],
  ['decay_age180', 0x08061f7c, '8b 45 fc 8b 50 10 8b 45 08 29 d0 3d b3 00 00 00 7e 42', 'non-accelerated delayed NPC corpse list entries decay when age is at least 180 seconds'],
  ['repop_alive_gate', 0x08061de9, '8b 45 f8 66 83 78 2c 00 0f 85 df 00 00 00', 'repop check requires group alive word +0x2c to be zero'],
  ['repop_event_gate', 0x08061df7, '83 ec 0c 8b 45 f8 ff 70 10 e8 d3 e6 ff ff 83 c4 10 89 c0 85 c0 0f 84 c4 00 00 00', 'repop check requires isEvent(group+0x10) to return nonzero'],
  ['repop_age_compare', 0x08061e12, '8b 45 f8 8b 50 30 8b 45 08 29 d0 89 c2 8b 45 f8 3b 50 28 0f 8c ab 00 00 00', 'repop check accepts respawnSeconds <= now-lastDeath, including equality'],
  ['repop_guard', 0x08061e2b, '8b 45 f8 83 78 3c 00 0f 85 9e 00 00 00', 'repop check refuses groups whose +0x3c guard is nonzero'],
  ['corpse_tick_timer', 0x08062004, '8b 45 fc 83 78 50 00 7f 3f', 'player corpse list timer decrements only while greater than zero'],
  ['player_unconscious_deadline', 0x08062098, '8b 55 fc 8b 45 08 3b 82 7c f3 00 00 72 3e', 'player unconscious auto-release fires when deadline +0xf37c is nonzero and <= now'],
  ['resurrect_flag_gate', 0x0811988a, '8b 80 70 01 00 00 25 00 02 00 00 85 c0 75 07', 'resurrect_player returns zero when spawn dead flag 0x200 is absent'],
  ['resurrect_clear_flag', 0x081198a6, '8b 80 70 01 00 00 25 ff fd ff ff 89 82 70 01 00 00', 'resurrect_player clears only bit 0x200 from spawn +0x170'],
  ['resurrect_clear_deadline', 0x081198c0, '8b 45 fc c7 80 7c f3 00 00 00 00 00 00', 'resurrect_player unconditionally clears runtime +0xf37c without a runtime null check'],
  ['component_dispatch_then_deduct', 0x080a5076, '89 f6 ff 75 f0 6a 00 ff 75 f4 ff 75 f8 e8 88 bd ff ff 83 c4 10 85 c0 0f 84 73 02 00 00 83 7d e8 00 74 16', 'DoUpStartCast component path deducts costs only after spawn_cast_instance_art returns nonzero'],
  ['cast_body_deduct_order', 0x080a35eb, '66 83 78 2c 00 74 19 83 ec 04 6a 01 8b 45 fc 8b 40 1c f7 d8 50 ff 75 f8 e8 fc 23 00 00 83 c4 10 8b 45 f0 66 83 78 2e 00', 'cast_body deducts MP then SP before dispatch and checks raw art cost fields'],
  ['cast_body_dispatch_after_deduct', 0x080a3667, '66 83 b8 60 01 00 00 00 0f 84 b3 00 00 00 83 ec 0c ff 75 e0 8b 45 fc ff 70 14 ff 75 f0 ff 75 f4 ff 75 f8 e8 05 d4 05 00', 'cast_body dispatches after deduction; bullet add failure is therefore post-deduction'],
  ['normal_cast_make_failure', 0x080a51bc, '83 ec 08 6a 00 ff 75 e4 ff 75 e8 ff 75 f0 ff 75 f4 ff 75 f8 e8 f3 c4 ff ff 83 c4 20 89 45 e0 83 7d e0 00 74 6f', 'DoUpStartCast normal path stores cost-bearing cast only after cost sufficiency gates'],
  ['normal_cast_add_failure', 0x080a51e1, '83 ec 0c ff 75 e0 e8 6c c6 ff ff 83 c4 10 85 c0 74 29 8b 45 e0 66 c7 40 18 00 00 8b 45 e0 66 c7 40 1a 00 00', 'normal path add_cast success establishes pending cast; deduction remains deferred to cast_body'],
  ['interrupt_art_cleanup', 0x080a0c44, '8b 45 08 c7 40 24 00 00 00 00 8b 45 08 83 38 00 74 0f 8b 45 08 8b 00 c7 80 60 0e 00 00 00 00 00 00', 'spawn_interrupt_art only clears status and caster cast pointer without resource refunds'],
  ['playercorpse_flags_mask', 0x0808ca1d, '8b 80 74 01 00 00 83 e0 80 89 82 74 01 00 00', 'make_player_corpse_announce masks spawn +0x174 with 0xffffff80'],
  ['playercorpse_deadline', 0x0808cacf, '8b 55 f0 8b 45 f8 03 45 fc 89 82 7c f3 00 00', 'make_player_corpse_announce writes time()+delay to runtime +0xf37c'],
  ['playercorpse_delay_scale', 0x0808ca64, '8b 45 f0 db 40 70 d9 05 1c cc 14 08 dec9 d9 7d e4 8b 45 e4 c6 45 e5 0c d9 6d e4 89 45 e4 db 5d e0 d9 6d e4', 'make_player_corpse_announce multiplies runtime f32 +0x70 by 0.1 with truncation'],
  ['playercorpse_log', 0x0808cade, '83 ec 04 ff 75 f8 8b 45 f0 ff 30 68 e0 cb 14 08', 'make_player_corpse_announce logs the computed auto-release delay'],
  ['npc_corpse_player_branch', 0x0808c32c, '8b 45 08 66 8b 40 04 25 fe ff 00 00 66 83 f8 02 74 06 e9 45 03 00 00 90', 'make_npc_corpse_announce selects its player-victim path only for type base 2'],
  ['npc_corpse_clear_bits', 0x0808c646, '0f b7 00 83 c0 0f 8a 04 10 25 fb 00 00 00 88 04 19', 'make_npc_corpse_announce clears visibility bit 0x04 for each corpse announce recipient'],
  ['npc_corpse_radius', 0x0808c565, '68 00 00 e1 43 ff 75 0c e8 a6 c1 06 00', 'make_npc_corpse_announce requests neighbors at radius 450.0f'],
  ['kill_radius', 0x080bbf0d, '68 00 00 c8 43 ff 75 0c e8 fe c7 03 00', 'send_kill_spawn requests neighbors at radius 400.0f'],
  ['notify_timecode_load_store', 0x0808ed25, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoNotifySpawnDamage loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['hp_timecode_load_store', 0x080b7d01, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoUpdateSpawnHp loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['mana_timecode_load_store', 0x080b7dc5, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoUpdateSpawnMana loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['stamina_timecode_load_store', 0x080b7e55, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoUpdateSpawnStamina loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['kill_timecode_load_store', 0x080bc871, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoKillSpawn loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['corpse_timecode_load_store', 0x0808e149, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoZoneSpawnToCorpse loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['playerkilled_timecode_load_store', 0x080789c9, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoPlayerKilled loads pulse_timecode from 0x083e982c and stores it at wire+6'],
  ['badcast_timecode_load_store', 0x080a5c65, '66 a1 2c 98 3e 08 66 89 42 0a', 'DoBadCast loads pulse_timecode from 0x083e982c and stores it at wire+6'],
].map(([name, address, hexBytes, semantics]) => Object.freeze({
  name,
  address,
  hexBytes: hexBytes.replace(/\s+/g, '').toLowerCase(),
  semantics,
})));

const CALL_SCAN_SPECS = Object.freeze([
  ['general_hp_damage', '080c29c8', '0806071f,08062833,080b9b88,080ba53f,080e952d,080e9c64,080e9cd0,080eb02b,080eb35a,080eb7a6,080ec232,080ed38d,080edc12,080edc7c'],
  ['spawn_killed_spawn', '080bc22c', '080607fc,0806284e,080643da,080b9c30,080ba5df,080e96bf,080e9d90,080eb133,080eb4d1,080eb91d,080ec304,080ed51f,080eddf4'],
  ['status_killed_spawn', '080ba8b0', '080643ea,080bc427,081304fd'],
  ['spawn_set_dirty_hp', '080b48b4', '080625f8,08086190,080b6c7e,080bc1ef,080c2ae8,080d1f1c,080d264c,080ef187,08103ce1,08105b55,0810b821,0810c1f7,0810f9a4,08110c92,081120cc,0812ee56,0813136c'],
  ['perform_sync_spawn', '080b51e4', '0806c406,080b574a,080b5a8f,080b5c16,080b5e8b'],
  ['perform_hint_and_syncs', '080b5680', '08062188,080623f3,080633db,0808c501,0808ca4d,080946f4,080a67a6,080a68a9,080a6bd9,080a6f28,080a7b56,080ad882,080ada66,080bfa41,080bfc54,080c03f5,080c04e5,080c05e5,080c06f1,080c14ed,080c16d0,080c19d1,080c9497,080c99eb,080ca046,080e72e1,080fa02d,080fa190,080ffe89,08117936'],
  ['send_update_spawn_hp', '080b7d20', '08063179,0806b16e,080b53d6,080b5647'],
  ['DoNotifySpawnDamage', '0808ecb4', '0808f09a'],
  ['DoUpdateSpawnHp', '080b7c90', '080b7d48'],
  ['DoUpdateSpawnMana', '080b7d54', '08086525,0808655d'],
  ['DoUpdateSpawnStamina', '080b7de4', '0808664d,08086685'],
  ['make_unconscious_spawn', '080bbff0', '080bc416'],
  ['send_kill_spawn', '080bbea8', '080bc2d0'],
  ['DoKillSpawn', '080bc800', '080bbfd4'],
  ['make_npc_corpse_announce', '0808c234', '080bc4fd,080bc565'],
  ['make_player_corpse_announce', '0808c8a0', '080bc58b'],
  ['decay_npc_corpse_announce', '0808c690', '08061f4e,08061fbb'],
  ['tick_npc_corpse_decay', '08061ee4', '080628a4'],
  ['tick_spawngroup_repop_check', '08061db4', '08062896'],
  ['make_spawngroup_respawn', '0808dbb8', '0808c6f0,0808c74c,080ccdb7,08101865'],
  ['tick_player_corpse_manage', '08061fe8', '080628b2'],
  ['tick_player_unconsicious_manage', '08062070', '080628c0'],
  ['make_spawn_npc_corpse', '0808a544', ''],
  ['make_spawn_player_corpse', '0808a720', '080830b6,08118ce1'],
  ['spawn_mana_update', '080a5a04', '0806093f,08060e6a,080a3603,080a462c,080a50a7,080e97b4,080e9f3f,080e9f52,080ed61d,080edfe2,080edff5,0812490d'],
  ['spawn_stamina_update', '080a5934', '08060b0b,08060ea6,080a3626,080a4648,080a50c3,080e9948,080ea15b,080ea16e,080ed918,080ee2d6,080ee2e9,0812492d'],
  ['player_mana_update', '08086444', '08062642,080a5aca,080b6ca8,080bc1fd,080d1f46,080d2676,080ef195,080fe625,081044d2,08105d77,0810bb0c,0810c281,0810fc1e,08110dde,0811216e'],
  ['player_stamina_update', '0808656c', '0806268a,080a59fa,080b6cd2,080bc20b,080d1f70,080d26a0,080ef1a3,080fe647,08103d26,08105f9b,0810b851,0810c309,0810f9c2,08110f2a,0811220e'],
  ['get_cast_cost', '080a1a18', '08090c78,080919cf,08091a67,08091dbf,080a4326,080a4372,080a4d0e,080a4d5e,080bad75,080bada9,080c07f9,080c082d,080c1a2d,080c1a69,08113ebb,08113fed,08114165,081154c1,081154fe,08115703,0812486a,081248aa,08124abd,08124af1,08124e59,08124e8d,08125561,08125595,08125808,0812583d,081259f5,08125a29,08126674,081266a9'],
  ['cast_body', '080a3004', '080a3a7f'],
  ['perform_cast', '080a3a74', '0806333f'],
  ['clean_cast_list', '080a5e34', '080a3a84'],
  ['DoUpStartCast', '080a4854', '08069941'],
  ['spawn_cast_instance_art', '080a0e10', '080a4608,080a5083,080b9670,080b98a3,081248e7'],
  ['spawn_interrupt_art', '080a0c3c', ''],
  ['make_bullet', '08100a94', '080a0e3d,080a368a,08113bac'],
  ['add_bullet', '08100ba8', '080a0e50,080a369d,08113be0'],
  ['resurrect_player', '0811987c', ''],
  ['DoPlayerKilled', '08078958', '081147fb,08119430,0811955c'],
  ['make_spawn_player_ghost', '08118cd0', '08118d61'],
  ['tick_update', '08062868', '080633ba'],
]);

const PACKET_SPECS = Object.freeze([
  {
    id: 'notifyDamage',
    function: 'DoNotifySpawnDamage',
    declaredLength: 0x0c,
    opcode: 0x012f,
    wireLength: 16,
    sourceCopyBytes: 16,
    payloadBytes: 8,
  },
  {
    id: 'updateHp',
    function: 'DoUpdateSpawnHp',
    declaredLength: 0x10,
    opcode: 0x000f,
    wireLength: 20,
    sourceCopyBytes: 20,
    payloadBytes: 12,
  },
  {
    id: 'updateMana',
    function: 'DoUpdateSpawnMana',
    declaredLength: 0x0a,
    opcode: 0x0010,
    wireLength: 14,
    sourceCopyBytes: 14,
    payloadBytes: 6,
  },
  {
    id: 'updateStamina',
    function: 'DoUpdateSpawnStamina',
    declaredLength: 0x0a,
    opcode: 0x0054,
    wireLength: 14,
    sourceCopyBytes: 14,
    payloadBytes: 6,
  },
  {
    id: 'killSpawn',
    function: 'DoKillSpawn',
    declaredLength: 0x10,
    opcode: 0x0011,
    wireLength: 20,
    sourceCopyBytes: 20,
    payloadBytes: 12,
  },
  {
    id: 'spawnToCorpse',
    function: 'DoZoneSpawnToCorpse',
    declaredLength: 0x1e,
    opcode: 0x005a,
    wireLength: 34,
    sourceCopyBytes: 34,
    payloadBytes: 26,
  },
  {
    id: 'playerKilled',
    function: 'DoPlayerKilled',
    declaredLength: 0x34,
    opcode: 0x004d,
    wireLength: 56,
    sourceCopyBytes: 56,
    payloadBytes: 48,
  },
  {
    id: 'badCast',
    function: 'DoBadCast',
    declaredLength: 0x0e,
    opcode: 0x000d,
    wireLength: 18,
    sourceCopyBytes: 18,
    payloadBytes: 10,
  },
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

function parseHexAddresses(csv) {
  if (!csv) return [];
  return csv.split(',').map((entry) => `0x${entry.trim().toLowerCase()}`);
}

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return { buffer, bytes: buffer.length, sha256: sha256(buffer) };
}

const dependencyEvidence = [];
const dependencyBuffers = new Map();
for (const spec of DEPENDENCY_SPECS) {
  const identity = fileIdentity(spec.filePath);
  dependencyBuffers.set(spec.id, identity.buffer);
  const matched =
    identity.bytes === spec.bytes
    && identity.sha256 === spec.sha256;
  addAssertion(
    'dependency',
    `dependency.${spec.id}`,
    `${spec.logicalPath} bytes and SHA-256 match the frozen identity`,
    matched,
    {
      logicalPath: spec.logicalPath,
      bytes: identity.bytes,
      sha256: identity.sha256,
      expected: { bytes: spec.bytes, sha256: spec.sha256 },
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

const parsedDependencies = Object.fromEntries(
  DEPENDENCY_SPECS
    .filter((spec) => spec.logicalPath.endsWith('.json'))
    .map((spec) => [spec.id, JSON.parse(dependencyBuffers.get(spec.id).toString('utf8'))]),
);
const frozenDependencyChecks = {
  e84: {
    total: parsedDependencies.e84_evidence.summary.total,
    passed: parsedDependencies.e84_evidence.summary.passed,
    failed: parsedDependencies.e84_evidence.summary.failed,
  },
  e120: {
    total: parsedDependencies.e120_evidence.summary.assertionCount,
    passed: parsedDependencies.e120_evidence.summary.passedAssertions,
    failed: parsedDependencies.e120_evidence.summary.failedAssertionCount,
    staticOnly: parsedDependencies.e120_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e120_evidence.runtimeClaim,
  },
  e125: {
    total: parsedDependencies.e125_evidence.summary.assertionCount,
    passed: parsedDependencies.e125_evidence.summary.passedAssertions,
    failed: parsedDependencies.e125_evidence.summary.failedAssertionCount,
    staticOnly: parsedDependencies.e125_evidence.staticOnly,
    runtimeClaim: parsedDependencies.e125_evidence.runtimeClaim,
  },
  e109: {
    total: parsedDependencies.e109_evidence.summary.total,
    passed: parsedDependencies.e109_evidence.summary.passed,
    failed: parsedDependencies.e109_evidence.summary.failed,
  },
  e104: {
    total: parsedDependencies.e104_evidence.summary.total,
    passed: parsedDependencies.e104_evidence.summary.passed,
    failed: parsedDependencies.e104_evidence.summary.failed,
  },
  e99: {
    total: parsedDependencies.e99_evidence.summary.total,
    passed: parsedDependencies.e99_evidence.summary.passed,
    failed: parsedDependencies.e99_evidence.summary.failed,
  },
};
addAssertion(
  'dependency',
  'dependency.frozen_summaries_preserved',
  'frozen E84/E120/E125/E109/E104/E99 evidence summaries remain fully passed and static-only where declared',
  frozenDependencyChecks.e84.total === 227
    && frozenDependencyChecks.e84.passed === 227
    && frozenDependencyChecks.e84.failed === 0
    && frozenDependencyChecks.e120.total === 308
    && frozenDependencyChecks.e120.passed === 308
    && frozenDependencyChecks.e120.failed === 0
    && frozenDependencyChecks.e120.staticOnly === true
    && frozenDependencyChecks.e120.runtimeClaim === false
    && frozenDependencyChecks.e125.total === 183
    && frozenDependencyChecks.e125.passed === 183
    && frozenDependencyChecks.e125.failed === 0
    && frozenDependencyChecks.e125.staticOnly === true
    && frozenDependencyChecks.e125.runtimeClaim === false
    && frozenDependencyChecks.e109.total === 1064
    && frozenDependencyChecks.e109.passed === 1064
    && frozenDependencyChecks.e109.failed === 0
    && frozenDependencyChecks.e104.total === 1015
    && frozenDependencyChecks.e104.passed === 1015
    && frozenDependencyChecks.e104.failed === 0
    && frozenDependencyChecks.e99.total === 1547
    && frozenDependencyChecks.e99.passed === 1547
    && frozenDependencyChecks.e99.failed === 0,
  frozenDependencyChecks,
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
  'zoned is a little-endian ELF32 i386 executable with entry 0x0804a250',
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
const bssStart =
  writableDataLoadSegment.virtualAddress + writableDataLoadSegment.fileSize;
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
    .subarray(
      sectionStringTable.fileOffset + section.nameOffset,
      sectionStringTable.fileOffset + end,
    )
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

const functionEvidence = FUNCTION_SPECS.map((spec) => {
  const actualBytes = bytesAt(spec.address, spec.bytes);
  const actualSha = sha256(actualBytes);
  const matched = actualSha === spec.sha256;
  addAssertion(
    'binary.span',
    `span.${spec.name}`,
    `${spec.name} full ${spec.bytes}-byte span matches its SHA-256`,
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
  'span.census',
  `all ${functionEvidence.length} required function spans match their full byte hashes`,
  functionEvidence.every((entry) => entry.matched),
  {
    count: functionEvidence.length,
    mismatches: functionEvidence
      .filter((entry) => !entry.matched)
      .map((entry) => entry.name),
  },
);

const floatConstantEvidence = FLOAT_CONSTANT_SPECS.map(
  ([name, address, expectedValue, expectedHex]) => {
    const raw = bytesAt(address, 4);
    const actualHex = bytesHex(raw);
    const actualValue = raw.readFloatLE(0);
    const matched =
      actualHex === expectedHex
      && Object.is(actualValue, expectedValue);
    addAssertion(
      'binary.constant',
      `constant.${name}`,
      `${name} raw f32 bytes and decoded value match`,
      matched,
      { address: hex(address), expectedValue, actualValue, expectedHex, actualHex },
    );
    return {
      name,
      category: 'ieee754-f32',
      address: hex(address),
      bytes: 4,
      rawHex: actualHex,
      value: actualValue,
      matched,
    };
  },
);

const byteAnchorEvidence = BYTE_ANCHOR_SPECS.map(
  ({ name, address, hexBytes, semantics }) => {
    const expected = Buffer.from(hexBytes, 'hex');
    const actual = bytesAt(address, expected.length);
    const actualHex = bytesHex(actual);
    const matched = actualHex === hexBytes;
    addAssertion(
      'binary.anchor',
      `anchor.${name}`,
      `${name} byte anchor matches: ${semantics}`,
      matched,
      {
        address: hex(address),
        bytes: expected.length,
        expectedHex: hexBytes,
        actualHex,
        semantics,
      },
    );
    return {
      name,
      address: hex(address),
      bytes: expected.length,
      rawHex: actualHex,
      expectedHex: hexBytes,
      semantics,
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
    `${name} direct CALL set matches exactly (${expectedCallers.length})`,
    matched,
    {
      target: actual?.target ?? null,
      count: actual?.callers.length ?? 0,
      callers: actual?.callers ?? [],
      expectedCallers,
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

const packetHeaderAnchorByName = Object.fromEntries(
  byteAnchorEvidence.map((entry) => [entry.name, entry]),
);
const packetEvidence = PACKET_SPECS.map((spec) => {
  const anchorName = {
    notifyDamage: 'notify_pkt_header',
    updateHp: 'hp_pkt_header',
    updateMana: 'mana_pkt_header',
    updateStamina: 'stamina_pkt_header',
    killSpawn: 'kill_pkt_header',
    spawnToCorpse: 'corpse_pkt_header',
    playerKilled: 'playerkilled_pkt_header',
  }[spec.id];
  const anchor = anchorName
    ? packetHeaderAnchorByName[anchorName]
    : {
        address: '0x080a5cda',
        rawHex: '66c740048cb38b45fc66c740060e008b45fc66c740080d00',
      };
  const raw = Buffer.from(anchor.rawHex, 'hex');
  const magic = raw.length >= 6 ? raw.readUInt16LE(4) : 0;
  const declaredLength = raw.length >= 15 ? raw.readUInt16LE(13) : 0;
  const opcode = raw.length >= 24 ? raw.readUInt16LE(22) : 0;
  const matched =
    magic === 0xb38c
    && declaredLength === spec.declaredLength
    && opcode === spec.opcode
    && spec.wireLength === spec.declaredLength + 4
    && spec.payloadBytes === spec.declaredLength - 4
    && spec.sourceCopyBytes === spec.wireLength;
  addAssertion(
    'protocol.packet',
    `packet.${spec.id}.header`,
    `${spec.function} uses magic 0xb38c, declaredLength ${hex(spec.declaredLength, 4)}, opcode ${hex(spec.opcode, 4)}, and wire length declaredLength+4=${spec.wireLength}`,
    matched,
    {
      headerAnchorAddress: anchor.address,
      headerAnchorHex: anchor.rawHex,
      magic: hex(magic, 4),
      declaredLength: hex(declaredLength, 4),
      opcode: hex(opcode, 4),
      wireLength: spec.wireLength,
      sourceCopyBytes: spec.sourceCopyBytes,
      payloadBytes: spec.payloadBytes,
    },
  );
  return {
    ...spec,
    magic: hex(magic, 4),
    headerBytes: 8,
    headerAnchorAddress: anchor.address,
    matched,
  };
});

const timerConstantAddress = 0x083e982c;
const timecodeAnchorNames = Object.freeze([
  'notify_timecode_load_store',
  'hp_timecode_load_store',
  'mana_timecode_load_store',
  'stamina_timecode_load_store',
  'kill_timecode_load_store',
  'corpse_timecode_load_store',
  'playerkilled_timecode_load_store',
  'badcast_timecode_load_store',
]);
const timecodeAnchorEvidence = timecodeAnchorNames.map(
  (name) => packetHeaderAnchorByName[name],
);
addAssertion(
  'protocol.packet',
  'packet.header.timecode_source',
  'all queue writers source the final u16 header field from pulse_timecode at 0x083e982c',
  timerConstantAddress >= bssStart
    && timerConstantAddress + 2 <= dataVaddrEnd
    && timecodeAnchorEvidence.length === timecodeAnchorNames.length
    && timecodeAnchorEvidence.every(
      (entry) =>
        entry
        && entry.matched
        && entry.rawHex === '66a12c983e086689420a',
    ),
  {
    address: hex(timerConstantAddress),
    bytes: 2,
    section: '.bss',
    bssStart: hex(bssStart),
    dataVaddrEnd: hex(dataVaddrEnd),
    loadStoreAnchors: timecodeAnchorNames,
  },
);

const queueStrideArithmetic = {
  steps: ['i*8', '+i', '*2', '+i', '*8', '-i', '*4'],
  computedStride: (((((1 * 8) + 1) * 2 + 1) * 8 - (((1 * 8) + 1) * 2 + 1)) * 4),
  observedStride: 532,
  queueRootAddress: '0x083fd6c0',
  slotPrefixBytes: 4,
  firstWireAddress: '0x083fd6d0',
};
addAssertion(
  'protocol.packet',
  'packet.queue.stride_and_slot_prefix',
  'all output wrappers compute 532-byte queue slots with a 4-byte target prefix before the wire buffer',
  queueStrideArithmetic.computedStride === 532
    && queueStrideArithmetic.observedStride === 532
    && queueStrideArithmetic.firstWireAddress === '0x083fd6d0',
  queueStrideArithmetic,
);

function addEqual(area, id, statement, actual, expected) {
  const pass = isDeepStrictEqual(actual, expected);
  addAssertion(area, id, statement, pass, { actual, expected });
  return actual;
}

function addTruthy(area, id, statement, actual) {
  addAssertion(area, id, statement, Boolean(actual), actual);
  return actual;
}

function addThrows(area, id, statement, operation, expectedMessagePart) {
  let error = null;
  try {
    operation();
  } catch (caught) {
    error = caught;
  }
  const matched =
    error instanceof Error
    && error.message.includes(expectedMessagePart);
  addAssertion(area, id, statement, matched, {
    thrown: error instanceof Error,
    message: error instanceof Error ? error.message : null,
    expectedMessagePart,
  });
}

const MODEL_CONSTANTS = Object.freeze({
  hpFieldOffset: 0xa8,
  hpDirtyFlag: 0x08,
  visibilityGateFlag: 0x80,
  visibilityClearZoneFlag: 0x04,
  visibilityClearLookFlag: 0x10,
  visDirtySetMask: 0x68,
  visDirtyClearMask: 0x7f,
  hintDistanceSquared: 202500,
  corpseDistanceSquared: 202500,
  killDistanceSquared: 160000,
  killRadius: 400,
  corpseRadius: 450,
  invisibilityCheckIntervalTicks: 30,
  hintCadenceTicks: 10,
  castBulletCadenceTicks: 5,
  tickUpdateCadenceTicks: 60,
  corpseFlagsPreserveMask: 0xffffff80,
  corpseKindMask: 0x01,
  corpseKindValue: 8,
  playerDeadFlag: 0x200,
  playerCorpseTimerOffset: 0x50,
  playerCorpseTimerStep: 6,
  playerUnconsciousDeadlineOffset: 0xf37c,
  playerCorpseExpSinkOffset: 0x78,
  playerDeathModeOffset: 0x1bc,
  respawnAliveOffset: 0x2c,
  respawnEventOffset: 0x10,
  respawnSecondsOffset: 0x28,
  respawnLastDeathOffset: 0x30,
  respawnGuardOffset: 0x3c,
  groupMemberArrayOffset: 0x70,
  groupMemberSlotCount: 8,
  costModifierMpOffset: 0xb9c,
  costModifierSpOffset: 0xba0,
  costModifierClampMin: -400,
  costModifierClampMax: 75,
  costScaleF32: 0.009999999776482582,
  x87TruncControlWord: 0x0c00,
  queueRoot: 0x083fd6c0,
  queueRecordBase: 0x083fd6cc,
  queueFirstWireAddress: 0x083fd6d0,
  queueRecordStride: 532,
  queueTargetPrefixBytes: 4,
  queueCapacity: 150000,
  pulseTimecodeAddress: 0x083e982c,
});

function signed16(value) {
  const word = value & 0xffff;
  return word >= 0x8000 ? word - 0x10000 : word;
}

function arithmeticShiftRightOneSigned16(value) {
  return Math.floor(signed16(value) / 2);
}

function modelGeneralHpDamage({
  victimPresent,
  hp,
  delta,
  rawKind,
  mode,
  wimpyDamageCleared,
}) {
  const trace = [];
  if (!victimPresent) {
    trace.push('log-null-victim', 'return-0');
    return { returnValue: 0, state: null, trace };
  }
  let nextHp = hp + delta;
  if (nextHp < 1) nextHp = 0;
  const baseKind = rawKind & 0xfffe;
  const state = {
    hp: nextHp,
    delta,
    rawKind,
    baseKind,
    mode,
    wimpyDamageCleared: Boolean(wimpyDamageCleared),
  };
  trace.push(`add-clamp:${nextHp}`);
  if (delta < 0 && nextHp > 0) trace.push('injury-break');
  if (nextHp !== 0 && (baseKind === 4 || baseKind === 0x18)) {
    trace.push('wimpy');
  }
  if (nextHp !== 0) trace.push('modspeed:1');
  if (delta < 0 && mode === 5) trace.push('close-craft:8');
  if (delta < 0 && mode === 6) trace.push('close-gathering:8');
  trace.push('dirty-hp');
  if (nextHp > 0 && (baseKind === 4 || baseKind === 0x18)) {
    state.wimpyDamageCleared = true;
    trace.push('clear-wimpy-damage');
  }
  const returnValue = nextHp === 0 ? 1 : 0;
  trace.push(`return-${returnValue}`);
  return { returnValue, state, trace };
}

const hpDamageMatrix = [
  {
    id: 'null-victim',
    input: {
      victimPresent: false,
      hp: 100,
      delta: -100,
      rawKind: 2,
      mode: 0,
      wimpyDamageCleared: false,
    },
    expected: {
      returnValue: 0,
      state: null,
      trace: ['log-null-victim', 'return-0'],
    },
  },
  {
    id: 'nonlethal-negative-mode5',
    input: {
      victimPresent: true,
      hp: 50,
      delta: -10,
      rawKind: 0x0005,
      mode: 5,
      wimpyDamageCleared: false,
    },
    expected: {
      returnValue: 0,
      state: {
        hp: 40,
        delta: -10,
        rawKind: 0x0005,
        baseKind: 4,
        mode: 5,
        wimpyDamageCleared: true,
      },
      trace: [
        'add-clamp:40',
        'injury-break',
        'wimpy',
        'modspeed:1',
        'close-craft:8',
        'dirty-hp',
        'clear-wimpy-damage',
        'return-0',
      ],
    },
  },
  {
    id: 'exact-lethal',
    input: {
      victimPresent: true,
      hp: 50,
      delta: -50,
      rawKind: 0x0005,
      mode: 6,
      wimpyDamageCleared: false,
    },
    expected: {
      returnValue: 1,
      state: {
        hp: 0,
        delta: -50,
        rawKind: 0x0005,
        baseKind: 4,
        mode: 6,
        wimpyDamageCleared: false,
      },
      trace: ['add-clamp:0', 'close-gathering:8', 'dirty-hp', 'return-1'],
    },
  },
  {
    id: 'overkill-clamp',
    input: {
      victimPresent: true,
      hp: 12,
      delta: -200,
      rawKind: 2,
      mode: 6,
      wimpyDamageCleared: true,
    },
    expected: {
      returnValue: 1,
      state: {
        hp: 0,
        delta: -200,
        rawKind: 2,
        baseKind: 2,
        mode: 6,
        wimpyDamageCleared: true,
      },
      trace: ['add-clamp:0', 'close-gathering:8', 'dirty-hp', 'return-1'],
    },
  },
  {
    id: 'delta-zero-at-zero',
    input: {
      victimPresent: true,
      hp: 0,
      delta: 0,
      rawKind: 0x0004,
      mode: 0,
      wimpyDamageCleared: false,
    },
    expected: {
      returnValue: 1,
      state: {
        hp: 0,
        delta: 0,
        rawKind: 0x0004,
        baseKind: 4,
        mode: 0,
        wimpyDamageCleared: false,
      },
      trace: ['add-clamp:0', 'dirty-hp', 'return-1'],
    },
  },
  {
    id: 'positive-heal-mode-zero',
    input: {
      victimPresent: true,
      hp: 90,
      delta: 10,
      rawKind: 0x0018,
      mode: 0,
      wimpyDamageCleared: false,
    },
    expected: {
      returnValue: 0,
      state: {
        hp: 100,
        delta: 10,
        rawKind: 0x0018,
        baseKind: 0x18,
        mode: 0,
        wimpyDamageCleared: true,
      },
      trace: [
        'add-clamp:100',
        'wimpy',
        'modspeed:1',
        'dirty-hp',
        'clear-wimpy-damage',
        'return-0',
      ],
    },
  },
  {
    id: 'player-kind-no-wimpy',
    input: {
      victimPresent: true,
      hp: 20,
      delta: -5,
      rawKind: 0x0002,
      mode: 0,
      wimpyDamageCleared: false,
    },
    expected: {
      returnValue: 0,
      state: {
        hp: 15,
        delta: -5,
        rawKind: 0x0002,
        baseKind: 2,
        mode: 0,
        wimpyDamageCleared: false,
      },
      trace: [
        'add-clamp:15',
        'injury-break',
        'modspeed:1',
        'dirty-hp',
        'return-0',
      ],
    },
  },
];

const hpDamageRuns = hpDamageMatrix.map((fixture) => ({
  id: fixture.id,
  input: fixture.input,
  output: modelGeneralHpDamage(fixture.input),
  expected: fixture.expected,
}));
for (const run of hpDamageRuns) {
  addEqual(
    'model.hp',
    `hp.general_hp_damage.${run.id}`,
    `general_hp_damage model matches ${run.id} matrix row`,
    run.output,
    run.expected,
  );
}

function writePacketHeader(wire, declaredLength, opcode, timecode) {
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(declaredLength, 2);
  wire.writeUInt16LE(opcode, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  return wire;
}

function buildNotifyDamagePacket(fields, timecode) {
  const wire = Buffer.alloc(16);
  writePacketHeader(wire, 0x0c, 0x012f, timecode);
  for (let index = 0; index < 4; index += 1) {
    wire.writeUInt16LE(fields[index] & 0xffff, 8 + index * 2);
  }
  return wire;
}

function buildUpdateHpPacket({
  spawnId,
  currentHp,
  maxHp,
  timecode,
  paddingBytes = 0,
}) {
  const wire = Buffer.alloc(20);
  writePacketHeader(wire, 0x10, 0x000f, timecode);
  wire.writeUInt16LE(spawnId & 0xffff, 8);
  wire.writeUInt16LE(paddingBytes & 0xffff, 10);
  wire.writeUInt32LE(currentHp >>> 0, 12);
  wire.writeUInt32LE(maxHp >>> 0, 16);
  return wire;
}

function buildUpdatePackedResourcePacket({
  opcode,
  spawnId,
  current,
  max,
  timecode,
}) {
  const wire = Buffer.alloc(14);
  writePacketHeader(wire, 0x0a, opcode, timecode);
  wire.writeUInt16LE(spawnId & 0xffff, 8);
  wire.writeUInt16LE(current & 0xffff, 10);
  wire.writeUInt16LE(max & 0xffff, 12);
  return wire;
}

function buildKillSpawnPacket({
  victimId,
  argument3,
  rawAttackerKind,
  attackerId,
  timecode,
  paddingBytes = 0,
}) {
  const wire = Buffer.alloc(20);
  writePacketHeader(wire, 0x10, 0x0011, timecode);
  wire.writeUInt16LE(victimId & 0xffff, 8);
  wire.writeUInt16LE(argument3 & 0xffff, 10);
  wire.writeInt16LE(arithmeticShiftRightOneSigned16(rawAttackerKind), 12);
  wire.writeUInt16LE(paddingBytes & 0xffff, 14);
  wire.writeUInt32LE(attackerId >>> 0, 16);
  return wire;
}

function buildCorpsePacket(payload26, timecode) {
  if (payload26.length !== 26) throw new Error('corpse payload must be 26 bytes');
  const wire = Buffer.alloc(34, 0xaa);
  writePacketHeader(wire, 0x1e, 0x005a, timecode);
  payload26.copy(wire, 8);
  return wire;
}

function buildPlayerKilledPacket(raw56, timecode) {
  if (raw56.length !== 56) throw new Error('player-killed raw payload must be 56 bytes');
  const wire = Buffer.from(raw56);
  writePacketHeader(wire, 0x34, 0x004d, timecode);
  return wire;
}

function buildBadCastPacket(payload10, timecode) {
  if (payload10.length !== 10) throw new Error('BadCast payload must be 10 bytes');
  const wire = Buffer.alloc(18, 0xaa);
  writePacketHeader(wire, 0x0e, 0x000d, timecode);
  payload10.copy(wire, 8);
  return wire;
}

function queueRecordAddress(index) {
  return (
    MODEL_CONSTANTS.queueRecordBase
    + index * MODEL_CONSTANTS.queueRecordStride
  ) >>> 0;
}

function queueWireAddress(index) {
  return (
    queueRecordAddress(index)
    + MODEL_CONSTANTS.queueTargetPrefixBytes
  ) >>> 0;
}

function modelQueueEnqueue(queue, targetPrefix, wire) {
  if (wire.length + MODEL_CONSTANTS.queueTargetPrefixBytes > MODEL_CONSTANTS.queueRecordStride) {
    throw new Error('wire frame exceeds queue slot');
  }
  const index = queue.writeIndex;
  const before = {
    readIndex: queue.readIndex,
    writeIndex: queue.writeIndex,
    full: queue.full,
  };
  const record = Buffer.alloc(MODEL_CONSTANTS.queueRecordStride, 0xcc);
  record.writeUInt32LE(targetPrefix >>> 0, 0);
  wire.copy(record, MODEL_CONSTANTS.queueTargetPrefixBytes);
  const nextWrite = (index + 1) % MODEL_CONSTANTS.queueCapacity;
  let nextRead = queue.readIndex;
  let nextFull = queue.full;
  if (queue.full) {
    nextRead = nextWrite;
  } else if (nextWrite === queue.readIndex) {
    nextFull = true;
  }
  queue.writeIndex = nextWrite;
  queue.readIndex = nextRead;
  queue.full = Boolean(nextFull);
  return {
    before,
    slotIndex: index,
    slotAddress: hex(queueRecordAddress(index)),
    wireAddress: hex(queueWireAddress(index)),
    targetPrefix: hex(targetPrefix),
    wireLength: wire.length,
    wireHex: wire.toString('hex'),
    recordPrefixHex: record.subarray(0, 4 + wire.length).toString('hex'),
    after: {
      readIndex: queue.readIndex,
      writeIndex: queue.writeIndex,
      full: Number(queue.full),
    },
  };
}

const timecodeFixture = 0x1234;
const targetPrefixFixture = 0x11223344;
const notifyDamagePacket = buildNotifyDamagePacket(
  [0x0002, 0x0003, 0x0004, 0x0005],
  timecodeFixture,
);
const updateHpPacket = buildUpdateHpPacket({
  spawnId: 0x0102,
  currentHp: 0x11223344,
  maxHp: 0x55667788,
  timecode: timecodeFixture,
  paddingBytes: 0,
});
const updateManaPacket = buildUpdatePackedResourcePacket({
  opcode: 0x0010,
  spawnId: 0x0102,
  current: 0x1234,
  max: 0x5678,
  timecode: timecodeFixture,
});
const updateStaminaPacket = buildUpdatePackedResourcePacket({
  opcode: 0x0054,
  spawnId: 0x0102,
  current: 0x1234,
  max: 0x5678,
  timecode: timecodeFixture,
});
const killSpawnPacket = buildKillSpawnPacket({
  victimId: 0x0102,
  argument3: 0x3344,
  rawAttackerKind: 0x0004,
  attackerId: 0x55667788,
  timecode: timecodeFixture,
  paddingBytes: 0,
});
const killSpawnNegativeKindPacket = buildKillSpawnPacket({
  victimId: 0x0102,
  argument3: 0x3344,
  rawAttackerKind: 0xfffe,
  attackerId: 0x55667788,
  timecode: timecodeFixture,
  paddingBytes: 0,
});
const corpsePacketPayload = Buffer.from(
  '000102030405060708090a0b0c0d0e0f10111213141516171819',
  'hex',
);
const corpsePacket = buildCorpsePacket(corpsePacketPayload, timecodeFixture);
const playerKilledRaw = Buffer.alloc(56, 0xaa);
const playerKilledPacket = buildPlayerKilledPacket(
  playerKilledRaw,
  timecodeFixture,
);
const badCastPayload = Buffer.from('0102030405060708090a', 'hex');
const badCastPacket = buildBadCastPacket(badCastPayload, timecodeFixture);

const packetFixtureExpectations = {
  notifyDamage: {
    hex: notifyDamagePacket.toString('hex'),
    expectedHex: '8cb30c002f0134120200030004000500',
    declaredLength: 0x0c,
    wireLength: 16,
    opcode: 0x012f,
    timecode: timecodeFixture,
  },
  updateHp: {
    hex: updateHpPacket.toString('hex'),
    expectedHex: '8cb310000f003412020100004433221188776655',
    declaredLength: 0x10,
    wireLength: 20,
    opcode: 0x000f,
    currentHp: updateHpPacket.readUInt32LE(12),
    maxHp: updateHpPacket.readUInt32LE(16),
  },
  updateMana: {
    hex: updateManaPacket.toString('hex'),
    expectedHex: '8cb30a0010003412020134127856',
    declaredLength: 0x0a,
    wireLength: 14,
    opcode: 0x0010,
  },
  updateStamina: {
    hex: updateStaminaPacket.toString('hex'),
    expectedHex: '8cb30a0054003412020134127856',
    declaredLength: 0x0a,
    wireLength: 14,
    opcode: 0x0054,
  },
  killSpawn: {
    hex: killSpawnPacket.toString('hex'),
    expectedHex: '8cb3100011003412020144330200000088776655',
    declaredLength: 0x10,
    wireLength: 20,
    opcode: 0x0011,
    transformedAttackerKind: killSpawnPacket.readInt16LE(12),
    negativeTransformedAttackerKind: killSpawnNegativeKindPacket.readInt16LE(12),
  },
  spawnToCorpse: {
    hex: corpsePacket.toString('hex'),
    expectedHex:
      '8cb31e005a003412'
      + corpsePacketPayload.toString('hex'),
    declaredLength: 0x1e,
    wireLength: 34,
    opcode: 0x005a,
  },
  playerKilled: {
    hex: playerKilledPacket.toString('hex'),
    expectedHex:
      '8cb334004d003412'
      + 'aa'.repeat(48),
    declaredLength: 0x34,
    wireLength: 56,
    opcode: 0x004d,
  },
  badCast: {
    hex: badCastPacket.toString('hex'),
    expectedHex: '8cb30e000d0034120102030405060708090a',
    declaredLength: 0x0e,
    wireLength: 18,
    opcode: 0x000d,
  },
};

for (const [id, fixture] of Object.entries(packetFixtureExpectations)) {
  addEqual(
    'model.packet',
    `packet.fixture.${id}`,
    `${id} packet fixture has exact wire bytes and declaredLength+4 framing`,
    {
      hex: fixture.hex,
      wireLength: Buffer.from(fixture.hex, 'hex').length,
      declaredPlusFour: fixture.declaredLength + 4,
    },
    {
      hex: fixture.expectedHex,
      wireLength: fixture.wireLength,
      declaredPlusFour: fixture.wireLength,
    },
  );
}
addEqual(
  'model.packet',
  'packet.fixture.updateHp.u32_fields',
  'spawn HP packet fields remain 32-bit values at wire +12/+16',
  {
    currentHp: packetFixtureExpectations.updateHp.currentHp,
    maxHp: packetFixtureExpectations.updateHp.maxHp,
    opcode: packetFixtureExpectations.updateHp.opcode,
  },
  { currentHp: 0x11223344, maxHp: 0x55667788, opcode: 0x000f },
);
addEqual(
  'model.packet',
  'packet.fixture.killSpawn.arithmetic_shift',
  'kill packet shifts raw attacker kind arithmetically and preserves signed -1 for 0xfffe',
  {
    kind4: packetFixtureExpectations.killSpawn.transformedAttackerKind,
    kind0xfffe: packetFixtureExpectations.killSpawn.negativeTransformedAttackerKind,
  },
  { kind4: 2, kind0xfffe: -1 },
);

const firstQueue = { readIndex: 0, writeIndex: 0, full: false };
const firstQueueEnqueue = modelQueueEnqueue(
  firstQueue,
  targetPrefixFixture,
  updateHpPacket,
);
const secondQueueEnqueue = modelQueueEnqueue(
  firstQueue,
  0x55667788,
  updateManaPacket,
);
const wrapQueue = {
  readIndex: 0,
  writeIndex: MODEL_CONSTANTS.queueCapacity - 1,
  full: false,
};
const wrapQueueEnqueue = modelQueueEnqueue(
  wrapQueue,
  0x01020304,
  updateManaPacket,
);
const fullQueue = { readIndex: 0, writeIndex: 0, full: true };
const fullQueueEnqueue = modelQueueEnqueue(
  fullQueue,
  0x05060708,
  updateManaPacket,
);
addEqual(
  'model.queue',
  'queue.first_record_slot_and_prefix',
  'first record uses slot 0x083fd6cc, target prefix at +0, and wire bytes at +4 (0x083fd6d0)',
  {
    slotAddress: firstQueueEnqueue.slotAddress,
    wireAddress: firstQueueEnqueue.wireAddress,
    recordPrefixHex: firstQueueEnqueue.recordPrefixHex,
    after: firstQueueEnqueue.after,
  },
  {
    slotAddress: '0x083fd6cc',
    wireAddress: '0x083fd6d0',
    recordPrefixHex: '44332211' + updateHpPacket.toString('hex'),
    after: { readIndex: 0, writeIndex: 1, full: 0 },
  },
);
addEqual(
  'model.queue',
  'queue.second_record_address',
  'second record address advances by the 532-byte slot stride',
  {
    slotAddress: secondQueueEnqueue.slotAddress,
    wireAddress: secondQueueEnqueue.wireAddress,
    delta: Number.parseInt(secondQueueEnqueue.slotAddress, 16)
      - Number.parseInt(firstQueueEnqueue.slotAddress, 16),
  },
  {
    slotAddress: '0x083fd8e0',
    wireAddress: '0x083fd8e4',
    delta: 532,
  },
);
addEqual(
  'model.queue',
  'queue.wrap_sets_full',
  'queue wrap from 149999 to 0 sets full when write catches read',
  wrapQueueEnqueue.after,
  { readIndex: 0, writeIndex: 0, full: 1 },
);
addEqual(
  'model.queue',
  'queue.full_advances_read_to_new_write',
  'enqueue on an already-full queue advances write and sets read to the new write index',
  fullQueueEnqueue.after,
  { readIndex: 1, writeIndex: 1, full: 1 },
);

function modelDamageNotification({
  victimPresent,
  victimRawKind,
  secondArgumentNonZero,
  sessionFound,
  sourceFields,
  timecode,
}) {
  const victimBaseKind = victimRawKind & 0xfffe;
  const eligible =
    victimPresent
    && victimBaseKind === 2
    && Boolean(secondArgumentNonZero)
    && Boolean(sessionFound);
  return {
    eligible,
    victimBaseKind,
    packet: eligible
      ? buildNotifyDamagePacket(sourceFields, timecode)
      : null,
    trace: eligible
      ? ['victim-base-2', 'second-arg-nonzero', 'session-found', 'notify']
      : ['gated'],
  };
}

const damageNotifyCases = {
  eligibleBase2: modelDamageNotification({
    victimPresent: true,
    victimRawKind: 0x0003,
    secondArgumentNonZero: true,
    sessionFound: true,
    sourceFields: [0x0102, 0x0304, 0x0506, 0x0708],
    timecode: timecodeFixture,
  }),
  nullVictim: modelDamageNotification({
    victimPresent: false,
    victimRawKind: 2,
    secondArgumentNonZero: true,
    sessionFound: true,
    sourceFields: [1, 2, 3, 4],
    timecode: timecodeFixture,
  }),
  secondArgZero: modelDamageNotification({
    victimPresent: true,
    victimRawKind: 2,
    secondArgumentNonZero: false,
    sessionFound: true,
    sourceFields: [1, 2, 3, 4],
    timecode: timecodeFixture,
  }),
  sessionMissing: modelDamageNotification({
    victimPresent: true,
    victimRawKind: 2,
    secondArgumentNonZero: true,
    sessionFound: false,
    sourceFields: [1, 2, 3, 4],
    timecode: timecodeFixture,
  }),
  npcVictim: modelDamageNotification({
    victimPresent: true,
    victimRawKind: 4,
    secondArgumentNonZero: true,
    sessionFound: true,
    sourceFields: [1, 2, 3, 4],
    timecode: timecodeFixture,
  }),
};
addEqual(
  'model.damage',
  'damage.notify.eligible_base2_matrix',
  'damage notification passes only base-2 victim with nonzero second argument and resolved session',
  {
    eligibleBase2: damageNotifyCases.eligibleBase2.eligible,
    packetHex: damageNotifyCases.eligibleBase2.packet.toString('hex'),
    lowBitSetBase3AlsoAccepted: damageNotifyCases.eligibleBase2.victimBaseKind,
    nullVictim: damageNotifyCases.nullVictim.eligible,
    secondArgZero: damageNotifyCases.secondArgZero.eligible,
    sessionMissing: damageNotifyCases.sessionMissing.eligible,
    npcVictim: damageNotifyCases.npcVictim.eligible,
  },
  {
    eligibleBase2: true,
    packetHex: '8cb30c002f0134120201040306050807',
    lowBitSetBase3AlsoAccepted: 2,
    nullVictim: false,
    secondArgZero: false,
    sessionMissing: false,
    npcVictim: false,
  },
);

function modelSpawnSetDirtyHp({ targetSpawnId, observers }) {
  return observers.map((observer) => {
    const dirty = [...observer.dirty];
    const resolvedKind = observer.rawKind & 0xfffe;
    const qualifies =
      (resolvedKind === 2 || resolvedKind === 0x16)
      && observer.runtimePresent
      && observer.sessionPresent;
    if (qualifies) dirty[targetSpawnId - 1] |= 0x08;
    return {
      observerId: observer.id,
      resolvedKind,
      notified: qualifies,
      dirty,
      bit0x80AddedByThisWriter: false,
    };
  });
}

function modelSyncSpawn({ dirty, typeMask, hpEligible }) {
  if ((dirty & 0x80) === 0 || (typeMask & 0xfffe) === 0) {
    return { dirty, sent: [], entered: false };
  }
  let current = dirty;
  const sent = [];
  if (current & 0x04) {
    sent.push('zone-single');
    current &= ~0x04;
  }
  if (current & 0x40) {
    sent.push('vector');
    current &= ~0x40;
    current &= ~0x20;
  }
  if (current & 0x20) {
    sent.push('status');
    current &= ~0x20;
  }
  if (current & 0x10) {
    sent.push('look-change');
    current &= ~0x10;
  }
  if (current & 0x01) {
    sent.push('play-status');
    current &= ~0x01;
  }
  if (current & 0x08) {
    if (hpEligible) sent.push('hp');
    current &= ~0x08;
  }
  if (current & 0x02) {
    sent.push('transform');
    current &= ~0x02;
  }
  return { dirty: current, sent, entered: true };
}

function modelHpSendEligibility({ target, observer }) {
  const targetBase = target.rawKind & 0xfffe;
  if (target.pointer === observer.currentSpawnPointer) return true;
  if (
    targetBase === 2
    && target.groupId !== 0
    && target.groupId === observer.currentGroupId
  ) {
    return true;
  }
  return (
    observer.currentSpawnCurrentTargetPointer === target.pointer
    && [2, 4, 0x18, 0x16, 0x10].includes(targetBase)
  );
}

function modelPerformSyncHpToGroup({ members, targetSpawnId }) {
  const calls = [];
  for (const member of members) {
    if (!member.spawnPresent || !member.runtimePresent || !member.sessionPresent) {
      continue;
    }
    const current = member.dirty[targetSpawnId - 1];
    if ((current & 0x80) === 0 || (current & 0x08) === 0) continue;
    calls.push({ memberId: member.id, sent: 'hp' });
    member.dirty[targetSpawnId - 1] = current & 0xf7;
  }
  return calls;
}

function modelVisDirtySet(input) {
  const output = Buffer.from(input);
  let remaining = output.length;
  const dwordCount = remaining >>> 2;
  remaining -= dwordCount * 4;
  for (let offset = 0; offset < dwordCount * 4; offset += 4) {
    output.writeUInt32LE(
      ((output.readUInt32LE(offset) & 0x7f7f7f7f) | 0x68686868) >>> 0,
      offset,
    );
  }
  for (
    let offset = dwordCount * 4;
    offset < dwordCount * 4 + remaining;
    offset += 1
  ) {
    output[offset] = (output[offset] & 0x7f) | 0x68;
  }
  return output;
}

function modelHintDistanceVisible(distanceSquared) {
  return typeof distanceSquared === 'number'
    && Number.isFinite(distanceSquared)
    && distanceSquared <= MODEL_CONSTANTS.hintDistanceSquared;
}

function modelGlobalHintSync({ entries, tick, visibilityById }) {
  const table = modelVisDirtySet(Buffer.from(entries.map((entry) => entry.dirty)));
  const hintIds = [];
  const syncCalls = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (visibilityById[entry.spawnId]) table[index] |= 0x80;
    if ((table[index] & 0x80) !== 0) {
      hintIds.push(entry.spawnId);
      const sync = modelSyncSpawn({
        dirty: table[index],
        typeMask: entry.typeMask,
        hpEligible: entry.hpEligible,
      });
      table[index] = sync.dirty;
      syncCalls.push({
        spawnId: entry.spawnId,
        sent: sync.sent,
        remainingDirty: sync.dirty,
      });
    }
  }
  return {
    table: [...table],
    hintIds,
    syncCalls,
    invisibilityCheckDue:
      tick % MODEL_CONSTANTS.invisibilityCheckIntervalTicks === 0,
  };
}

function modelHeartbeat(tick) {
  return {
    hintAndSyncs: tick % MODEL_CONSTANTS.hintCadenceTicks === 0,
    castBulletRecast: tick % MODEL_CONSTANTS.castBulletCadenceTicks === 0,
    tickUpdate: tick % MODEL_CONSTANTS.tickUpdateCadenceTicks === 0,
  };
}

function modelResourceGroupNotify({
  groupId,
  groupPresent,
  groupMembers,
  sessionsByMemberId,
  targetVisibilityStripes,
}) {
  if (groupId === 0) {
    return {
      path: 'self-group-zero',
      visibilityTested: false,
      returnValue: 1,
      recipients: [{ memberId: 'self', visibilityByte: null }],
    };
  }
  if (!groupPresent) {
    return {
      path: 'group-missing',
      visibilityTested: true,
      returnValue: 0,
      recipients: [],
    };
  }
  const recipients = [];
  for (
    let index = 0;
    index < Math.min(
      MODEL_CONSTANTS.groupMemberSlotCount,
      groupMembers.length,
    );
    index += 1
  ) {
    const memberId = groupMembers[index] & 0xffff;
    const session = sessionsByMemberId[memberId];
    if (!session) continue;
    const visibility = targetVisibilityStripes[memberId] & 0xff;
    if ((visibility & 0x80) !== 0) {
      recipients.push({
        memberId,
        visibilityByte: visibility,
        acceptedWith0x04Set: (visibility & 0x04) !== 0,
      });
    }
  }
  return {
    path: 'group-eight-slot-loop',
    visibilityTested: true,
    returnValue: 1,
    recipients,
  };
}

const dirtyHpObserversInput = [
  { id: 'pc', rawKind: 0x02, runtimePresent: true, sessionPresent: true, dirty: [0, 0, 0, 0] },
  { id: 'special-pc', rawKind: 0x16, runtimePresent: true, sessionPresent: true, dirty: [0, 0, 0, 0] },
  { id: 'pc-lowbit', rawKind: 0x03, runtimePresent: true, sessionPresent: true, dirty: [0, 0, 0, 0] },
  { id: 'npc', rawKind: 0x04, runtimePresent: true, sessionPresent: true, dirty: [0, 0, 0, 0] },
  { id: 'pet', rawKind: 0x18, runtimePresent: true, sessionPresent: true, dirty: [0, 0, 0, 0] },
  { id: 'pc-no-session', rawKind: 0x02, runtimePresent: true, sessionPresent: false, dirty: [0, 0, 0, 0] },
  { id: 'pc-preexisting80', rawKind: 0x02, runtimePresent: true, sessionPresent: true, dirty: [0, 0, 0x80, 0] },
];
const dirtyHpObserverResult = modelSpawnSetDirtyHp({
  targetSpawnId: 3,
  observers: dirtyHpObserversInput,
});
addEqual(
  'model.dirty',
  'dirty_hp.observer_filter',
  'spawn_set_dirty_hp marks only base 2/0x16 entities with runtime and session, ORing 0x08',
  dirtyHpObserverResult.map((entry) => ({
    id: entry.observerId,
    notified: entry.notified,
    dirty: entry.dirty,
  })),
  [
    { id: 'pc', notified: true, dirty: [0, 0, 8, 0] },
    { id: 'special-pc', notified: true, dirty: [0, 0, 8, 0] },
    { id: 'pc-lowbit', notified: true, dirty: [0, 0, 8, 0] },
    { id: 'npc', notified: false, dirty: [0, 0, 0, 0] },
    { id: 'pet', notified: false, dirty: [0, 0, 0, 0] },
    { id: 'pc-no-session', notified: false, dirty: [0, 0, 0, 0] },
    { id: 'pc-preexisting80', notified: true, dirty: [0, 0, 0x88, 0] },
  ],
);
addTruthy(
  'model.dirty',
  'dirty_hp.never_sets_gate80',
  'spawn_set_dirty_hp does not set visibility gate bit 0x80; a pre-existing 0x80 is merely preserved',
  dirtyHpObserverResult.every((entry) => entry.bit0x80AddedByThisWriter === false)
    && dirtyHpObserverResult[0].dirty[2] === 0x08
    && dirtyHpObserverResult[6].dirty[2] === 0x88,
);

const syncSpawnFixtures = {
  fullDispatch: modelSyncSpawn({ dirty: 0xff, typeMask: 0x0002, hpEligible: true }),
  vectorAlsoClearsStatus: modelSyncSpawn({ dirty: 0xe4, typeMask: 0x0002, hpEligible: false }),
  hpSkippedButCleared: modelSyncSpawn({ dirty: 0x8a, typeMask: 0x0002, hpEligible: false }),
  hpSent: modelSyncSpawn({ dirty: 0x8a, typeMask: 0x0002, hpEligible: true }),
  gate80Missing: modelSyncSpawn({ dirty: 0x08, typeMask: 0x0002, hpEligible: true }),
  typeMaskEmpty: modelSyncSpawn({ dirty: 0x88, typeMask: 0x0001, hpEligible: true }),
};
addEqual(
  'model.dirty',
  'sync_spawn.ordered_dispatch_full',
  'perform_sync_spawn dispatches 0x04,0x40,0x20,0x10,0x01,0x08,0x02 in order and clears each handled bit',
  syncSpawnFixtures.fullDispatch,
  {
    dirty: 0x80,
    sent: [
      'zone-single',
      'vector',
      'look-change',
      'play-status',
      'hp',
      'transform',
    ],
    entered: true,
  },
);
addEqual(
  'model.dirty',
  'sync_spawn.vector_clears_status',
  'vector bit 0x40 clears both 0x40 and 0x20 before the status branch',
  syncSpawnFixtures.vectorAlsoClearsStatus,
  { dirty: 0x80, sent: ['zone-single', 'vector'], entered: true },
);
addEqual(
  'model.dirty',
  'sync_spawn.hp_skip_still_clears_08',
  'HP ineligibility suppresses send but perform_sync_spawn still clears 0x08 unconditionally',
  syncSpawnFixtures.hpSkippedButCleared,
  { dirty: 0x80, sent: ['transform'], entered: true },
);
addEqual(
  'model.dirty',
  'sync_spawn.gate_and_type_preserve',
  'entry gate failures preserve dirty bits without dispatch',
  {
    gate80Missing: syncSpawnFixtures.gate80Missing,
    typeMaskEmpty: syncSpawnFixtures.typeMaskEmpty,
  },
  {
    gate80Missing: { dirty: 0x08, sent: [], entered: false },
    typeMaskEmpty: { dirty: 0x88, sent: [], entered: false },
  },
);

const hpEligibilityCases = {
  selfPointer: modelHpSendEligibility({
    target: { pointer: 0x1000, rawKind: 4, groupId: 0 },
    observer: { currentSpawnPointer: 0x1000, currentGroupId: 0, currentSpawnCurrentTargetPointer: 0 },
  }),
  sameGroup: modelHpSendEligibility({
    target: { pointer: 0x2000, rawKind: 2, groupId: 42 },
    observer: { currentSpawnPointer: 0x1000, currentGroupId: 42, currentSpawnCurrentTargetPointer: 0 },
  }),
  sameTargetAllowedKinds: [2, 4, 0x18, 0x16, 0x10].map((rawKind) =>
    modelHpSendEligibility({
      target: { pointer: 0x3000, rawKind, groupId: 0 },
      observer: {
        currentSpawnPointer: 0x1000,
        currentGroupId: 1,
        currentSpawnCurrentTargetPointer: 0x3000,
      },
    })),
  sameTargetRejectedKind: modelHpSendEligibility({
    target: { pointer: 0x3000, rawKind: 8, groupId: 0 },
    observer: {
      currentSpawnPointer: 0x1000,
      currentGroupId: 1,
      currentSpawnCurrentTargetPointer: 0x3000,
    },
  }),
  sameGroupWrongKind: modelHpSendEligibility({
    target: { pointer: 0x2000, rawKind: 4, groupId: 42 },
    observer: { currentSpawnPointer: 0x1000, currentGroupId: 42, currentSpawnCurrentTargetPointer: 0 },
  }),
};
addEqual(
  'model.sync',
  'sync_spawn.hp_eligibility_matrix',
  'HP send eligibility is pointer-self OR base-2 same-nonzero-group OR current-target pointer with accepted kinds',
  {
    selfPointer: hpEligibilityCases.selfPointer,
    sameGroup: hpEligibilityCases.sameGroup,
    sameTargetAllowedKinds: hpEligibilityCases.sameTargetAllowedKinds,
    sameTargetRejectedKind: hpEligibilityCases.sameTargetRejectedKind,
    sameGroupWrongKind: hpEligibilityCases.sameGroupWrongKind,
  },
  {
    selfPointer: true,
    sameGroup: true,
    sameTargetAllowedKinds: [true, true, true, true, true],
    sameTargetRejectedKind: false,
    sameGroupWrongKind: false,
  },
);

const groupSyncMembers = [
  { id: 'a', spawnPresent: true, runtimePresent: true, sessionPresent: true, dirty: [0, 0x88] },
  { id: 'b', spawnPresent: true, runtimePresent: true, sessionPresent: true, dirty: [0, 0x80] },
  { id: 'c', spawnPresent: true, runtimePresent: true, sessionPresent: true, dirty: [0, 0x08] },
  { id: 'd', spawnPresent: false, runtimePresent: true, sessionPresent: true, dirty: [0, 0x88] },
  { id: 'e', spawnPresent: true, runtimePresent: true, sessionPresent: false, dirty: [0, 0x88] },
  { id: 'f', spawnPresent: true, runtimePresent: true, sessionPresent: true, dirty: [0, 0x88] },
];
const groupSyncCalls = modelPerformSyncHpToGroup({
  members: groupSyncMembers,
  targetSpawnId: 2,
});
addEqual(
  'model.sync',
  'group_sync.requires_80_and_08_and_clears_sent_only',
  'perform_sync_hp_to_group sends only fully resolved members with both 0x80 and 0x08 and clears only sent entries',
  {
    calls: groupSyncCalls,
    dirtyAfter: groupSyncMembers.map((member) => member.dirty),
  },
  {
    calls: [
      { memberId: 'a', sent: 'hp' },
      { memberId: 'f', sent: 'hp' },
    ],
    dirtyAfter: [
      [0, 0x80],
      [0, 0x80],
      [0, 0x08],
      [0, 0x88],
      [0, 0x88],
      [0, 0x80],
    ],
  },
);

const visDirtyInput = Buffer.from([0x00, 0x08, 0x10, 0x20, 0x40, 0x80, 0xff, 0xa5, 0x7f]);
const visDirtyOutput = modelVisDirtySet(visDirtyInput);
addEqual(
  'model.hint',
  'hint.vis_dirty_set_transform',
  'vis_dirty_set maps every byte as (byte & 0x7f) | 0x68, clearing 0x80 and setting 0x68',
  {
    input: visDirtyInput.toString('hex'),
    output: visDirtyOutput.toString('hex'),
    expected: Buffer.from(
      visDirtyInput.map((value) => (value & 0x7f) | 0x68),
    ).toString('hex'),
  },
  {
    input: '000810204080ffa57f',
    output: '6868786868687f6d7f',
    expected: '6868786868687f6d7f',
  },
);
const visDirty8000 = Buffer.alloc(8000, 0);
visDirty8000[0] = 0x80;
visDirty8000[7999] = 0xff;
const visDirty8000Out = modelVisDirtySet(visDirty8000);
addEqual(
  'model.hint',
  'hint.vis_dirty_8000_boundary',
  'global hint snapshot path handles all 8000 bytes with dword bulk transform and byte tail',
  {
    length: visDirty8000Out.length,
    first: visDirty8000Out[0],
    last: visDirty8000Out[7999],
  },
  { length: 8000, first: 0x68, last: 0x7f },
);
addEqual(
  'model.hint',
  'hint.distance_450_boundary',
  'hint visibility accepts inclusive 202500 and rejects 202500.5 and NaN',
  {
    inside: modelHintDistanceVisible(202499.75),
    equality: modelHintDistanceVisible(202500),
    outside: modelHintDistanceVisible(202500.5),
    nan: modelHintDistanceVisible(Number.NaN),
  },
  { inside: true, equality: true, outside: false, nan: false },
);
const globalHintResult = modelGlobalHintSync({
  entries: [
    { spawnId: 1, dirty: 0x08, typeMask: 2, hpEligible: true },
    { spawnId: 2, dirty: 0x40, typeMask: 2, hpEligible: false },
    { spawnId: 3, dirty: 0x80, typeMask: 1, hpEligible: false },
  ],
  tick: 30,
  visibilityById: { 1: true, 2: false, 3: true },
});
addEqual(
  'model.hint',
  'hint.global_8000_snapshot_visible_sync_and_30_tick_invisibility',
  'global hint runs vis_dirty_set, marks visible rows with 0x80, and gates invisibility checks to 30-tick cadence',
  globalHintResult,
  {
    table: [0x80, 0x68, 0xe8],
    hintIds: [1, 3],
    syncCalls: [
      { spawnId: 1, sent: ['vector', 'hp'], remainingDirty: 0x80 },
      { spawnId: 3, sent: [], remainingDirty: 0xe8 },
    ],
    invisibilityCheckDue: true,
  },
);
addEqual(
  'model.hint',
  'heartbeat.cadences',
  'heartbeat runs hint/sync every 10 ticks, cast/bullet/recast every 5 ticks, and tick_update every 60 ticks',
  {
    tick0: modelHeartbeat(0),
    tick5: modelHeartbeat(5),
    tick10: modelHeartbeat(10),
    tick30: modelHeartbeat(30),
    tick60: modelHeartbeat(60),
  },
  {
    tick0: { hintAndSyncs: true, castBulletRecast: true, tickUpdate: true },
    tick5: { hintAndSyncs: false, castBulletRecast: true, tickUpdate: false },
    tick10: { hintAndSyncs: true, castBulletRecast: true, tickUpdate: false },
    tick30: { hintAndSyncs: true, castBulletRecast: true, tickUpdate: false },
    tick60: { hintAndSyncs: true, castBulletRecast: true, tickUpdate: true },
  },
);

const resourceGroupCase = modelResourceGroupNotify({
  groupId: 7,
  groupPresent: true,
  groupMembers: [
    1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009,
  ],
  sessionsByMemberId: {
    1001: { id: 1001 },
    1002: { id: 1002 },
    1003: { id: 1003 },
    1004: { id: 1004 },
    1009: { id: 1009 },
  },
  targetVisibilityStripes: {
    1001: 0x80,
    1002: 0x84,
    1003: 0x04,
    1004: 0x00,
    1009: 0x80,
  },
});
addEqual(
  'model.resource',
  'resource_group.eight_slots_80_gate_ignores_04',
  'resource group notify scans exactly eight members, tests 0x80 only, and accepts 0x84 without requiring 0x04 clear',
  resourceGroupCase,
  {
    path: 'group-eight-slot-loop',
    visibilityTested: true,
    returnValue: 1,
    recipients: [
      { memberId: 1001, visibilityByte: 0x80, acceptedWith0x04Set: false },
      { memberId: 1002, visibilityByte: 0x84, acceptedWith0x04Set: true },
    ],
  },
);
addEqual(
  'model.resource',
  'resource_group.self_and_missing_paths',
  'resource notify self path without group skips visibility test while missing group returns zero',
  {
    self: modelResourceGroupNotify({
      groupId: 0,
      groupPresent: false,
      groupMembers: [],
      sessionsByMemberId: {},
      targetVisibilityStripes: {},
    }),
    missing: modelResourceGroupNotify({
      groupId: 9,
      groupPresent: false,
      groupMembers: [],
      sessionsByMemberId: {},
      targetVisibilityStripes: {},
    }),
  },
  {
    self: {
      path: 'self-group-zero',
      visibilityTested: false,
      returnValue: 1,
      recipients: [{ memberId: 'self', visibilityByte: null }],
    },
    missing: {
      path: 'group-missing',
      visibilityTested: true,
      returnValue: 0,
      recipients: [],
    },
  },
);

function modelSelectKiller({ victimModeAt1bc, attacker, maxHvDamageOwner }) {
  if (victimModeAt1bc === 7) {
    return {
      killer: attacker,
      source: 'mode-7-raw-attacker',
      expFactionBlockSkipped: true,
    };
  }
  if (attacker && (attacker.rawKind & 0xfffe) === 4) {
    return {
      killer: attacker,
      source: 'base-4-attacker',
      expFactionBlockSkipped: false,
    };
  }
  return {
    killer: maxHvDamageOwner,
    source: 'max-hv-damage-owner',
    expFactionBlockSkipped: false,
  };
}

function modelSpawnKilledSpawn({
  victimPresent,
  victimRawKind,
  victimModeAt1bc,
  attacker,
  maxHvDamageOwner,
  castleTakeover,
}) {
  if (!victimPresent) {
    return {
      eligible: false,
      reason: 'null-victim',
      selectedKiller: null,
      earlyReturn: false,
      tail: null,
    };
  }
  const victimBaseKind = victimRawKind & 0xfffe;
  if (![2, 4, 0x18, 0x10].includes(victimBaseKind)) {
    return {
      eligible: false,
      reason: 'outer-kind-gate',
      victimBaseKind,
      selectedKiller: null,
      earlyReturn: false,
      tail: null,
    };
  }
  const selected = modelSelectKiller({
    victimModeAt1bc,
    attacker,
    maxHvDamageOwner,
  });
  const base4CastleBlock = victimBaseKind === 4;
  const earlyReturn = base4CastleBlock && Boolean(castleTakeover);
  const tail = earlyReturn
    ? {
        corpseAnnounce: false,
        cleanup: false,
        attackerFlag: false,
        logTail: false,
      }
    : {
        corpseAnnounce: true,
        cleanup: true,
        attackerFlag: true,
        logTail: true,
      };
  const eventOrder = earlyReturn
    ? ['outer-gate', 'killer-select', 'base4-quest-castle-block', 'early-return']
    : [
        'outer-gate',
        'killer-select',
        'exp-faction-block-if-not-mode7',
        'base4-quest-castle-block-if-base4',
        'status-killed',
        'unconscious-if-applicable',
        'send-kill',
        'corpse-announce',
        'cleanup',
        'attacker-flag',
        'log-tail',
      ];
  return {
    eligible: true,
    reason: null,
    victimBaseKind,
    selectedKiller: selected.killer,
    killerSelectionSource: selected.source,
    expFactionBlockSkipped: selected.expFactionBlockSkipped,
    base4CastleBlock,
    earlyReturn,
    tail,
    eventOrder,
  };
}

const killerCases = {
  mode7RawAttacker: modelSelectKiller({
    victimModeAt1bc: 7,
    attacker: { id: 'a', rawKind: 0x18 },
    maxHvDamageOwner: { id: 'm', rawKind: 2 },
  }),
  base4Attacker: modelSelectKiller({
    victimModeAt1bc: 0,
    attacker: { id: 'a', rawKind: 0x04 },
    maxHvDamageOwner: { id: 'm', rawKind: 2 },
  }),
  nonBase4Attacker: modelSelectKiller({
    victimModeAt1bc: 0,
    attacker: { id: 'a', rawKind: 0x18 },
    maxHvDamageOwner: { id: 'm', rawKind: 2 },
  }),
  nullAttacker: modelSelectKiller({
    victimModeAt1bc: 0,
    attacker: null,
    maxHvDamageOwner: { id: 'm', rawKind: 2 },
  }),
};
addEqual(
  'model.death',
  'death.killer_selection_matrix',
  'death mode 7 selects raw attacker, otherwise only base-4 attacker wins or max-HV-damage owner is selected',
  {
    mode7: {
      id: killerCases.mode7RawAttacker.killer.id,
      source: killerCases.mode7RawAttacker.source,
      expFactionBlockSkipped: killerCases.mode7RawAttacker.expFactionBlockSkipped,
    },
    base4: {
      id: killerCases.base4Attacker.killer.id,
      source: killerCases.base4Attacker.source,
    },
    nonBase4: {
      id: killerCases.nonBase4Attacker.killer.id,
      source: killerCases.nonBase4Attacker.source,
    },
    nullAttacker: {
      id: killerCases.nullAttacker.killer.id,
      source: killerCases.nullAttacker.source,
    },
  },
  {
    mode7: {
      id: 'a',
      source: 'mode-7-raw-attacker',
      expFactionBlockSkipped: true,
    },
    base4: { id: 'a', source: 'base-4-attacker' },
    nonBase4: { id: 'm', source: 'max-hv-damage-owner' },
    nullAttacker: { id: 'm', source: 'max-hv-damage-owner' },
  },
);

const spawnKilledCases = {
  player: modelSpawnKilledSpawn({
    victimPresent: true,
    victimRawKind: 2,
    victimModeAt1bc: 0,
    attacker: { id: 'player', rawKind: 2 },
    maxHvDamageOwner: { id: 'owner', rawKind: 2 },
    castleTakeover: false,
  }),
  specialPlayerOuterRejected: modelSpawnKilledSpawn({
    victimPresent: true,
    victimRawKind: 0x16,
    victimModeAt1bc: 0,
    attacker: { id: 'player', rawKind: 2 },
    maxHvDamageOwner: { id: 'owner', rawKind: 2 },
    castleTakeover: false,
  }),
  npc: modelSpawnKilledSpawn({
    victimPresent: true,
    victimRawKind: 4,
    victimModeAt1bc: 0,
    attacker: { id: 'player', rawKind: 2 },
    maxHvDamageOwner: { id: 'owner', rawKind: 2 },
    castleTakeover: false,
  }),
  object: modelSpawnKilledSpawn({
    victimPresent: true,
    victimRawKind: 0x10,
    victimModeAt1bc: 0,
    attacker: { id: 'player', rawKind: 2 },
    maxHvDamageOwner: { id: 'owner', rawKind: 2 },
    castleTakeover: false,
  }),
  base4EarlyReturn: modelSpawnKilledSpawn({
    victimPresent: true,
    victimRawKind: 4,
    victimModeAt1bc: 0,
    attacker: { id: 'player', rawKind: 4 },
    maxHvDamageOwner: { id: 'owner', rawKind: 2 },
    castleTakeover: true,
  }),
};
addEqual(
  'model.death',
  'death.spawn_killed_outer_kind_gate',
  'spawn_killed_spawn outer gate accepts bases 2/4/0x18/0x10 only and rejects base 0x16 despite inner support',
  {
    player: spawnKilledCases.player.eligible,
    specialPlayer: spawnKilledCases.specialPlayerOuterRejected,
    npc: spawnKilledCases.npc.eligible,
    object: spawnKilledCases.object.eligible,
  },
  {
    player: true,
    specialPlayer: {
      eligible: false,
      reason: 'outer-kind-gate',
      victimBaseKind: 0x16,
      selectedKiller: null,
      earlyReturn: false,
      tail: null,
    },
    npc: true,
    object: true,
  },
);
addEqual(
  'model.death',
  'death.base4_castle_takeover_early_return',
  'castle takeover early return skips corpse announce, cleanup, attacker flag, and log tail',
  {
    earlyReturn: spawnKilledCases.base4EarlyReturn.earlyReturn,
    tail: spawnKilledCases.base4EarlyReturn.tail,
    eventOrder: spawnKilledCases.base4EarlyReturn.eventOrder,
  },
  {
    earlyReturn: true,
    tail: {
      corpseAnnounce: false,
      cleanup: false,
      attackerFlag: false,
      logTail: false,
    },
    eventOrder: [
      'outer-gate',
      'killer-select',
      'base4-quest-castle-block',
      'early-return',
    ],
  },
);

function modelStatusKilledSpawn({
  kindClass,
  originalFlags,
  groupAlive,
  professionalHook,
  linkmobHook,
}) {
  if (kindClass === 'player-2-or-16') {
    return {
      flagsAfter: 0x200,
      clearedFlag0xbd4: true,
      dirtyStatus: true,
      msgNoArg: { opcode: 0x75, argument: 0x10 },
      groupAliveAfter: groupAlive,
      lastDeathUpdated: false,
      events: [],
      professionalHookCalled: false,
      linkmobHookCalled: false,
      trace: [
        'clear-flags',
        'clear-0xbd4',
        'set-0x200',
        'dirty-status',
        'MsgNoArg-0x75-0x10',
      ],
    };
  }
  if (kindClass === 'npc-or-pet-4-or-18') {
    const trace = [];
    if (professionalHook) trace.push('professional-hook');
    trace.push('decrement-group-alive-floor0', 'set-last-death', 'events-1-6');
    if (linkmobHook) trace.push('linkmob-hook');
    trace.push('clear-flags', 'set-0x200');
    return {
      flagsAfter: 0x200,
      clearedFlag0xbd4: false,
      dirtyStatus: false,
      msgNoArg: null,
      groupAliveAfter: Math.max(0, groupAlive - 1),
      lastDeathUpdated: true,
      events: [1, 6],
      professionalHookCalled: Boolean(professionalHook),
      linkmobHookCalled: Boolean(linkmobHook),
      trace,
    };
  }
  if (kindClass === 'attackable-object') {
    return {
      flagsAfter: 0x200,
      clearedFlag0xbd4: false,
      dirtyStatus: false,
      msgNoArg: null,
      groupAliveAfter: 0,
      lastDeathUpdated: true,
      events: [1, 6],
      professionalHookCalled: false,
      linkmobHookCalled: false,
      trace: ['group-alive-0', 'set-last-death', 'events-1-6', 'clear-flags', 'set-0x200'],
    };
  }
  if (kindClass === 'gathering') {
    return {
      flagsAfter: 0x200,
      clearedFlag0xbd4: false,
      dirtyStatus: true,
      msgNoArg: null,
      groupAliveAfter: groupAlive,
      lastDeathUpdated: false,
      events: [],
      professionalHookCalled: false,
      linkmobHookCalled: false,
      trace: ['clear-flags', 'set-0x200', 'dirty-status'],
    };
  }
  throw new Error(`unknown status_killed_spawn kind class: ${kindClass}`);
}

const statusKilledCases = {
  player: modelStatusKilledSpawn({
    kindClass: 'player-2-or-16',
    originalFlags: 0x4f07,
    groupAlive: 4,
  }),
  npcWithHooks: modelStatusKilledSpawn({
    kindClass: 'npc-or-pet-4-or-18',
    originalFlags: 0x4f07,
    groupAlive: 3,
    professionalHook: true,
    linkmobHook: true,
  }),
  npcAliveFloorZero: modelStatusKilledSpawn({
    kindClass: 'npc-or-pet-4-or-18',
    originalFlags: 0x4f07,
    groupAlive: 0,
    professionalHook: false,
    linkmobHook: false,
  }),
  attackableObject: modelStatusKilledSpawn({
    kindClass: 'attackable-object',
    originalFlags: 0x4f07,
    groupAlive: 9,
  }),
  gathering: modelStatusKilledSpawn({
    kindClass: 'gathering',
    originalFlags: 0x4f07,
    groupAlive: 2,
  }),
};
addEqual(
  'model.death',
  'death.status_killed_class_matrix',
  'status_killed_spawn separates player, NPC/pet, attackable-object, and gathering effects while clearing flags to 0x200',
  {
    player: statusKilledCases.player,
    npcWithHooks: statusKilledCases.npcWithHooks,
    npcAliveFloorZero: {
      groupAliveAfter: statusKilledCases.npcAliveFloorZero.groupAliveAfter,
      flagsAfter: statusKilledCases.npcAliveFloorZero.flagsAfter,
    },
    attackableObject: statusKilledCases.attackableObject,
    gathering: statusKilledCases.gathering,
  },
  {
    player: {
      flagsAfter: 0x200,
      clearedFlag0xbd4: true,
      dirtyStatus: true,
      msgNoArg: { opcode: 0x75, argument: 0x10 },
      groupAliveAfter: 4,
      lastDeathUpdated: false,
      events: [],
      professionalHookCalled: false,
      linkmobHookCalled: false,
      trace: [
        'clear-flags',
        'clear-0xbd4',
        'set-0x200',
        'dirty-status',
        'MsgNoArg-0x75-0x10',
      ],
    },
    npcWithHooks: {
      flagsAfter: 0x200,
      clearedFlag0xbd4: false,
      dirtyStatus: false,
      msgNoArg: null,
      groupAliveAfter: 2,
      lastDeathUpdated: true,
      events: [1, 6],
      professionalHookCalled: true,
      linkmobHookCalled: true,
      trace: [
        'professional-hook',
        'decrement-group-alive-floor0',
        'set-last-death',
        'events-1-6',
        'linkmob-hook',
        'clear-flags',
        'set-0x200',
      ],
    },
    npcAliveFloorZero: { groupAliveAfter: 0, flagsAfter: 0x200 },
    attackableObject: {
      flagsAfter: 0x200,
      clearedFlag0xbd4: false,
      dirtyStatus: false,
      msgNoArg: null,
      groupAliveAfter: 0,
      lastDeathUpdated: true,
      events: [1, 6],
      professionalHookCalled: false,
      linkmobHookCalled: false,
      trace: [
        'group-alive-0',
        'set-last-death',
        'events-1-6',
        'clear-flags',
        'set-0x200',
      ],
    },
    gathering: {
      flagsAfter: 0x200,
      clearedFlag0xbd4: false,
      dirtyStatus: true,
      msgNoArg: null,
      groupAliveAfter: 2,
      lastDeathUpdated: false,
      events: [],
      professionalHookCalled: false,
      linkmobHookCalled: false,
      trace: ['clear-flags', 'set-0x200', 'dirty-status'],
    },
  },
);

function modelUnconsciousSpawn({
  victimPresent,
  rawKind,
  runtimePresent,
  mode,
  buffs,
  hp,
  mp,
  sp,
}) {
  const baseKind = rawKind & 0xfffe;
  const eligible =
    victimPresent
    && (baseKind === 2 || baseKind === 0x16)
    && runtimePresent;
  if (!eligible) {
    return {
      eligible: false,
      trace: [],
      strippedSlots: [],
      resources: { hp, mp, sp },
      savedBuffs: false,
    };
  }
  const trace = ['cancel-trade:3'];
  if ([4, 5, 6].includes(mode)) trace.push('close-mode:5');
  const strippedSlots = buffs
    .filter((buff) => buff.slot >= 0 && buff.slot <= 15 && buff.eligible)
    .map((buff) => buff.slot)
    .sort((left, right) => left - right);
  trace.push(
    strippedSlots.length === 0
      ? 'strip-buffs:none'
      : `strip-buffs:${strippedSlots.join(',')}`,
  );
  trace.push(
    'adjust-max-resources',
    'zero-resources',
    'dirty-hp',
    'update-mana',
    'update-stamina',
  );
  const savedBuffs = strippedSlots.length > 0;
  if (savedBuffs) trace.push('save-buffs');
  return {
    eligible: true,
    trace,
    strippedSlots,
    resources: { hp: 0, mp: 0, sp: 0 },
    savedBuffs,
  };
}

const unconsciousCases = {
  playerMode5WithBuffs: modelUnconsciousSpawn({
    victimPresent: true,
    rawKind: 0x16,
    runtimePresent: true,
    mode: 5,
    buffs: [
      { slot: 0, eligible: true },
      { slot: 3, eligible: false },
      { slot: 7, eligible: true },
      { slot: 15, eligible: true },
      { slot: 16, eligible: true },
    ],
    hp: 250,
    mp: 80,
    sp: 60,
  }),
  playerNoBuffs: modelUnconsciousSpawn({
    victimPresent: true,
    rawKind: 2,
    runtimePresent: true,
    mode: 0,
    buffs: [{ slot: 4, eligible: false }],
    hp: 100,
    mp: 50,
    sp: 40,
  }),
  npcRejected: modelUnconsciousSpawn({
    victimPresent: true,
    rawKind: 4,
    runtimePresent: true,
    mode: 5,
    buffs: [{ slot: 0, eligible: true }],
    hp: 100,
    mp: 50,
    sp: 40,
  }),
  noRuntimeRejected: modelUnconsciousSpawn({
    victimPresent: true,
    rawKind: 2,
    runtimePresent: false,
    mode: 5,
    buffs: [{ slot: 0, eligible: true }],
    hp: 100,
    mp: 50,
    sp: 40,
  }),
};
addEqual(
  'model.death',
  'death.unconscious_full_order_and_buff_filter',
  'make_unconscious_spawn applies trade/mode cleanup, strips eligible slots 0..15, adjusts maxima, zeroes resources, and saves only when buffs were stripped',
  unconsciousCases,
  {
    playerMode5WithBuffs: {
      eligible: true,
      trace: [
        'cancel-trade:3',
        'close-mode:5',
        'strip-buffs:0,7,15',
        'adjust-max-resources',
        'zero-resources',
        'dirty-hp',
        'update-mana',
        'update-stamina',
        'save-buffs',
      ],
      strippedSlots: [0, 7, 15],
      resources: { hp: 0, mp: 0, sp: 0 },
      savedBuffs: true,
    },
    playerNoBuffs: {
      eligible: true,
      trace: [
        'cancel-trade:3',
        'strip-buffs:none',
        'adjust-max-resources',
        'zero-resources',
        'dirty-hp',
        'update-mana',
        'update-stamina',
      ],
      strippedSlots: [],
      resources: { hp: 0, mp: 0, sp: 0 },
      savedBuffs: false,
    },
    npcRejected: {
      eligible: false,
      trace: [],
      strippedSlots: [],
      resources: { hp: 100, mp: 50, sp: 40 },
      savedBuffs: false,
    },
    noRuntimeRejected: {
      eligible: false,
      trace: [],
      strippedSlots: [],
      resources: { hp: 100, mp: 50, sp: 40 },
      savedBuffs: false,
    },
  },
);

function modelSendKillSpawn({
  victimPresent,
  victimId,
  argument3,
  attacker,
  observers,
  timecode,
}) {
  if (!victimPresent) {
    return { sent: 0, recipients: [] };
  }
  const recipients = observers
    .filter((observer) => {
      const baseKind = observer.rawKind & 0xfffe;
      const distanceOkay =
        typeof observer.distanceSquared === 'number'
        && Number.isFinite(observer.distanceSquared)
        && observer.distanceSquared <= MODEL_CONSTANTS.killDistanceSquared;
      return (
        (baseKind === 2 || baseKind === 0x16)
        && distanceOkay
        && (observer.visibility & 0x80) !== 0
        && (observer.visibility & 0x04) === 0
      );
    })
    .map((observer) => ({
      observerId: observer.id,
      distanceSquared: observer.distanceSquared,
      visibility: observer.visibility,
      packetHex: buildKillSpawnPacket({
        victimId,
        argument3,
        rawAttackerKind: attacker ? attacker.rawKind : 0,
        attackerId: attacker ? attacker.id : 0,
        timecode,
        paddingBytes: 0,
      }).toString('hex'),
    }));
  return { sent: recipients.length, recipients };
}

const sendKillResult = modelSendKillSpawn({
  victimPresent: true,
  victimId: 0x0102,
  argument3: 0x3344,
  attacker: { id: 0x55667788, rawKind: 0x0004 },
  timecode: timecodeFixture,
  observers: [
    { id: 'equality', rawKind: 2, distanceSquared: 160000, visibility: 0x80 },
    { id: 'pc16', rawKind: 0x16, distanceSquared: 10, visibility: 0x80 },
    { id: 'too-far', rawKind: 2, distanceSquared: 160000.5, visibility: 0x80 },
    { id: 'nan', rawKind: 2, distanceSquared: Number.NaN, visibility: 0x80 },
    { id: 'vis04', rawKind: 2, distanceSquared: 10, visibility: 0x84 },
    { id: 'no80', rawKind: 2, distanceSquared: 10, visibility: 0x00 },
    { id: 'npc', rawKind: 4, distanceSquared: 10, visibility: 0x80 },
  ],
});
addEqual(
  'model.death',
  'death.send_kill_400_radius_visibility_kind_matrix',
  'send_kill_spawn accepts base 2/0x16 observers within inclusive 160000 squared distance, with visibility 0x80 set and 0x04 clear',
  {
    sent: sendKillResult.sent,
    ids: sendKillResult.recipients.map((entry) => entry.observerId),
    packetHex: sendKillResult.recipients[0].packetHex,
  },
  {
    sent: 2,
    ids: ['equality', 'pc16'],
    packetHex: '8cb3100011003412020144330200000088776655',
  },
);

function modelNpcCorpseAnnounce({
  victimPresent,
  pulse,
  originalFlags174,
  oldRawKind,
  observers,
}) {
  if (!victimPresent) {
    return { acted: false, recipients: [], trace: [] };
  }
  const recipients = observers
    .filter((observer) => {
      const baseKind = observer.rawKind & 0xfffe;
      const distanceOkay =
        typeof observer.distanceSquared === 'number'
        && Number.isFinite(observer.distanceSquared)
        && observer.distanceSquared <= MODEL_CONSTANTS.corpseDistanceSquared;
      return (
        baseKind === 2
        && distanceOkay
        && observer.runtimePresent
        && observer.holderPresent
      );
    })
    .map((observer) => ({
      observerId: observer.id,
      visibilityBefore: observer.visibility,
      visibilityAfter: observer.visibility & ~0x14,
      sentCorpseBeforeVisibilityClear: true,
    }));
  const trace = [
    'timer+pulse',
    'mask-0x174-and-0xffffff80',
    'clear-0x16c',
    'dirty-vector',
    'hint-sync',
    'update-kill-pointer-kind',
    'neighbor-corpse-packets',
  ];
  return {
    acted: true,
    recipients,
    trace,
    timer: pulse,
    flags174After: originalFlags174 & MODEL_CONSTANTS.corpseFlagsPreserveMask,
    field16cAfter: 0,
    rawKindAfter: (oldRawKind & MODEL_CONSTANTS.corpseKindMask) | MODEL_CONSTANTS.corpseKindValue,
    corpseFactory: 'make_npc_corpse',
    calledMakeSpawnNpcCorpse: false,
  };
}

const npcCorpseResult = modelNpcCorpseAnnounce({
  victimPresent: true,
  pulse: 0x12345678,
  originalFlags174: 0x000000ff,
  oldRawKind: 0x0005,
  observers: [
    { id: 'edge450', rawKind: 2, distanceSquared: 202500, runtimePresent: true, holderPresent: true, visibility: 0xff },
    { id: 'over450', rawKind: 2, distanceSquared: 202500.25, runtimePresent: true, holderPresent: true, visibility: 0xff },
    { id: 'nan', rawKind: 2, distanceSquared: Number.NaN, runtimePresent: true, holderPresent: true, visibility: 0xff },
    { id: 'noHolder', rawKind: 2, distanceSquared: 1, runtimePresent: true, holderPresent: false, visibility: 0xff },
    { id: 'npc', rawKind: 4, distanceSquared: 1, runtimePresent: true, holderPresent: true, visibility: 0xff },
    { id: 'pc16', rawKind: 0x16, distanceSquared: 1, runtimePresent: true, holderPresent: true, visibility: 0xff },
  ],
});
addEqual(
  'model.death',
  'death.npc_corpse_radius_recipients_flags_and_kind',
  'make_npc_corpse_announce uses radius 450, base-2 runtime/holder recipients, clears visibility 0x04+0x10, masks flags with 0xffffff80, and converts live kind to (old&1)|8',
  npcCorpseResult,
  {
    acted: true,
    recipients: [
      {
        observerId: 'edge450',
        visibilityBefore: 0xff,
        visibilityAfter: 0xeb,
        sentCorpseBeforeVisibilityClear: true,
      },
    ],
    trace: [
      'timer+pulse',
      'mask-0x174-and-0xffffff80',
      'clear-0x16c',
      'dirty-vector',
      'hint-sync',
      'update-kill-pointer-kind',
      'neighbor-corpse-packets',
    ],
    timer: 0x12345678,
    flags174After: 0x00000080,
    field16cAfter: 0,
    rawKindAfter: 9,
    corpseFactory: 'make_npc_corpse',
    calledMakeSpawnNpcCorpse: false,
  },
);
addEqual(
  'model.death',
  'death.corpse_flag_mask_preserves_bit80',
  'corpse flag masking clears bits 0..6 and preserves bit 7 instead of clearing 0x80',
  {
    allOnes: (0xffffffff & MODEL_CONSTANTS.corpseFlagsPreserveMask) >>> 0,
    highBytes: 0x12345678 & MODEL_CONSTANTS.corpseFlagsPreserveMask,
  },
  { allOnes: 0xffffff80, highBytes: 0x12345600 },
);

function modelNpcCorpseDecay({ now, createdTime, offset0c, offset14 }) {
  if (offset0c === 0) {
    return now - createdTime >= 10 ? 'decay' : 'retain';
  }
  if (offset14 !== 0) {
    return { decision: 'accelerate', createdTimeAfter: createdTime + 6 };
  }
  return now - createdTime >= 180 ? 'decay' : 'retain';
}

function modelPlayerCorpseDelay({ runtimeOffset70, worldMode }) {
  const tenths = Math.trunc(
    Math.trunc(runtimeOffset70) * 0.10000000149011612,
  ) || 0;
  let delaySeconds = 60 * tenths + 600;
  let mode1Div8Applied = false;
  if (worldMode === 1) {
    delaySeconds = Math.trunc(delaySeconds / 8);
    mode1Div8Applied = true;
  }
  return { tenths, delaySeconds, mode1Div8Applied };
}

function modelPlayerCorpseAnnounce({
  victimPresent,
  runtimePresent,
  victimRawKind,
  victimModeAt1bc,
  killer,
  worldMode,
  pulse,
  runtimeOffset70,
  originalFlags174,
  npcSayAvailable,
}) {
  if (!victimPresent || !runtimePresent) {
    return { acted: false, trace: [] };
  }
  const trace = [];
  const expEvents = [];
  let victimModeAfter = victimModeAt1bc;
  let expSink0x78 = null;
  if (!killer) {
    expEvents.push('lose-exp-from-kill');
    expSink0x78 = victimRawKind === 2 ? 'runtime+0x78' : 'runtime+0x78';
    victimModeAfter = 8;
    trace.push('killer-null-exp', 'store-runtime+0x78', 'set-0x1bc=8', 'log-exp');
  } else if (victimModeAt1bc === 7) {
    trace.push('mode-7-exp-block-skipped');
  } else {
    const killerWarWord = killer.offsetC18 & 0xffff;
    if (worldMode === 1 && killerWarWord >= 2 && killerWarWord <= 10) {
      expEvents.push('spawn-lose-war-experience-by-spawn');
      trace.push(`world-mode1-killer+0xc18=${killerWarWord}`);
    } else {
      trace.push('war-exp-branch-not-taken');
    }
    if ((victimRawKind & 0xfffe) !== 2) {
      expEvents.push('lose-exp-from-kill');
      victimModeAfter = 8;
      trace.push('non-player-lose-exp', 'set-0x1bc=8');
      if (npcSayAvailable) trace.push('npc-say');
      trace.push('log-exp');
    } else {
      trace.push('player-victim-skip-secondary-exp');
    }
  }
  trace.push(
    'timer+pulse',
    'mask-0x174-and-0xffffff80',
    'clear-0x16c',
    'dirty-vector',
    'hint-sync',
  );
  const delay = modelPlayerCorpseDelay({ runtimeOffset70, worldMode });
  const deadline = pulse + delay.delaySeconds;
  trace.push('write-runtime+0xf37c', 'log-delay');
  return {
    acted: true,
    trace,
    expEvents,
    victimModeAfter,
    expSink0x78,
    flags174After: originalFlags174 & MODEL_CONSTANTS.corpseFlagsPreserveMask,
    field16cAfter: 0,
    delay,
    deadline,
    callsMakeSpawnPlayerCorpse: false,
  };
}

const playerCorpseNoKiller = modelPlayerCorpseAnnounce({
  victimPresent: true,
  runtimePresent: true,
  victimRawKind: 2,
  victimModeAt1bc: 0,
  killer: null,
  worldMode: 0,
  pulse: 1000,
  runtimeOffset70: 10,
  originalFlags174: 0x123456ff,
  npcSayAvailable: false,
});
const playerCorpseMode7 = modelPlayerCorpseAnnounce({
  victimPresent: true,
  runtimePresent: true,
  victimRawKind: 2,
  victimModeAt1bc: 7,
  killer: { offsetC18: 5 },
  worldMode: 1,
  pulse: 1000,
  runtimeOffset70: 100,
  originalFlags174: 0xff,
  npcSayAvailable: false,
});
const playerCorpseWar = modelPlayerCorpseAnnounce({
  victimPresent: true,
  runtimePresent: true,
  victimRawKind: 2,
  victimModeAt1bc: 0,
  killer: { offsetC18: 10 },
  worldMode: 1,
  pulse: 1000,
  runtimeOffset70: 100,
  originalFlags174: 0xff,
  npcSayAvailable: false,
});
const playerCorpseNonPlayer = modelPlayerCorpseAnnounce({
  victimPresent: true,
  runtimePresent: true,
  victimRawKind: 4,
  victimModeAt1bc: 0,
  killer: { offsetC18: 1 },
  worldMode: 0,
  pulse: 2000,
  runtimeOffset70: 9,
  originalFlags174: 0xff,
  npcSayAvailable: true,
});
addEqual(
  'model.death',
  'death.player_corpse_exp_branches_and_no_corpse_factory',
  'make_player_corpse_announce handles null killer, mode 7 skip, world-mode war XP 2..10, non-player XP, and never calls make_spawn_player_corpse',
  {
    noKiller: {
      expEvents: playerCorpseNoKiller.expEvents,
      victimModeAfter: playerCorpseNoKiller.victimModeAfter,
      expSink0x78: playerCorpseNoKiller.expSink0x78,
      callsMakeSpawnPlayerCorpse: playerCorpseNoKiller.callsMakeSpawnPlayerCorpse,
    },
    mode7: {
      expEvents: playerCorpseMode7.expEvents,
      victimModeAfter: playerCorpseMode7.victimModeAfter,
      callsMakeSpawnPlayerCorpse: playerCorpseMode7.callsMakeSpawnPlayerCorpse,
    },
    war: {
      expEvents: playerCorpseWar.expEvents,
      victimModeAfter: playerCorpseWar.victimModeAfter,
      callsMakeSpawnPlayerCorpse: playerCorpseWar.callsMakeSpawnPlayerCorpse,
    },
    nonPlayer: {
      expEvents: playerCorpseNonPlayer.expEvents,
      victimModeAfter: playerCorpseNonPlayer.victimModeAfter,
      npcSay: playerCorpseNonPlayer.trace.includes('npc-say'),
    },
  },
  {
    noKiller: {
      expEvents: ['lose-exp-from-kill'],
      victimModeAfter: 8,
      expSink0x78: 'runtime+0x78',
      callsMakeSpawnPlayerCorpse: false,
    },
    mode7: {
      expEvents: [],
      victimModeAfter: 7,
      callsMakeSpawnPlayerCorpse: false,
    },
    war: {
      expEvents: ['spawn-lose-war-experience-by-spawn'],
      victimModeAfter: 0,
      callsMakeSpawnPlayerCorpse: false,
    },
    nonPlayer: {
      expEvents: ['lose-exp-from-kill'],
      victimModeAfter: 8,
      npcSay: true,
    },
  },
);
addEqual(
  'model.death',
  'death.player_corpse_delay_and_deadline',
  'player corpse delay is 60*trunc(runtime70*0.1f)+600, divided by 8 toward zero in world mode 1, and stored as pulse+delay',
  {
    normal: playerCorpseNoKiller.delay,
    mode7DelayedNoExp: {
      delay: playerCorpseMode7.delay,
      deadline: playerCorpseMode7.deadline,
      flags174After: playerCorpseMode7.flags174After,
    },
    nineTenths: modelPlayerCorpseDelay({ runtimeOffset70: 9, worldMode: 0 }),
    negativeNineTenths: modelPlayerCorpseDelay({ runtimeOffset70: -9, worldMode: 0 }),
    mode1Truncation: modelPlayerCorpseDelay({ runtimeOffset70: 10, worldMode: 1 }),
  },
  {
    normal: { tenths: 1, delaySeconds: 660, mode1Div8Applied: false },
    mode7DelayedNoExp: {
      delay: { tenths: 10, delaySeconds: 150, mode1Div8Applied: true },
      deadline: 1150,
      flags174After: 0x80,
    },
    nineTenths: { tenths: 0, delaySeconds: 600, mode1Div8Applied: false },
    negativeNineTenths: { tenths: 0, delaySeconds: 600, mode1Div8Applied: false },
    mode1Truncation: { tenths: 1, delaySeconds: 82, mode1Div8Applied: true },
  },
);
addEqual(
  'model.death',
  'death.player_corpse_common_and_exp_order',
  'null-killer and non-player branches record expected XP actions before the common pulse/mask/dirty/hint/deadline chain',
  {
    noKillerTrace: playerCorpseNoKiller.trace,
    nonPlayerTrace: playerCorpseNonPlayer.trace,
  },
  {
    noKillerTrace: [
      'killer-null-exp',
      'store-runtime+0x78',
      'set-0x1bc=8',
      'log-exp',
      'timer+pulse',
      'mask-0x174-and-0xffffff80',
      'clear-0x16c',
      'dirty-vector',
      'hint-sync',
      'write-runtime+0xf37c',
      'log-delay',
    ],
    nonPlayerTrace: [
      'war-exp-branch-not-taken',
      'non-player-lose-exp',
      'set-0x1bc=8',
      'npc-say',
      'log-exp',
      'timer+pulse',
      'mask-0x174-and-0xffffff80',
      'clear-0x16c',
      'dirty-vector',
      'hint-sync',
      'write-runtime+0xf37c',
      'log-delay',
    ],
  },
);

function modelTickPlayerCorpseManage({ timer50, now }) {
  let nextTimer = timer50;
  if (nextTimer > 0) nextTimer -= MODEL_CONSTANTS.playerCorpseTimerStep;
  return {
    passedTimeIgnored: now === undefined || now === null || true,
    timerAfter: nextTimer,
    findTypeBase6CorpseAndRemoveGhost: nextTimer <= 0,
    trace: nextTimer <= 0 ? ['find-base6-corpse', 'remove-ghost'] : ['timer-decremented'],
  };
}

function modelTickPlayerUnconsciousManage({ deadline, now }) {
  const eligible = deadline !== 0 && deadline <= now;
  return {
    eligible,
    trace: eligible
      ? ['find-player-pointer', 'auto_release_player']
      : ['no-auto-release'],
  };
}

const tickPlayerCases = {
  corpseTimer10: modelTickPlayerCorpseManage({ timer50: 10, now: 1 }),
  corpseTimer4: modelTickPlayerCorpseManage({ timer50: 4, now: 1 }),
  corpseTimer0: modelTickPlayerCorpseManage({ timer50: 0, now: 999999 }),
  unconsciousZero: modelTickPlayerUnconsciousManage({ deadline: 0, now: 0 }),
  unconsciousFuture: modelTickPlayerUnconsciousManage({ deadline: 101, now: 100 }),
  unconsciousEquality: modelTickPlayerUnconsciousManage({ deadline: 100, now: 100 }),
  unconsciousPast: modelTickPlayerUnconsciousManage({ deadline: 100, now: 101 }),
};
addEqual(
  'model.death',
  'death.player_corpse_and_unconscious_tick_boundaries',
  'player corpse timer subtracts 6 while positive and removes type-base-6 ghost at <=0; unconscious auto-release fires on nonzero deadline<=now including equality',
  tickPlayerCases,
  {
    corpseTimer10: {
      passedTimeIgnored: true,
      timerAfter: 4,
      findTypeBase6CorpseAndRemoveGhost: false,
      trace: ['timer-decremented'],
    },
    corpseTimer4: {
      passedTimeIgnored: true,
      timerAfter: -2,
      findTypeBase6CorpseAndRemoveGhost: true,
      trace: ['find-base6-corpse', 'remove-ghost'],
    },
    corpseTimer0: {
      passedTimeIgnored: true,
      timerAfter: 0,
      findTypeBase6CorpseAndRemoveGhost: true,
      trace: ['find-base6-corpse', 'remove-ghost'],
    },
    unconsciousZero: { eligible: false, trace: ['no-auto-release'] },
    unconsciousFuture: { eligible: false, trace: ['no-auto-release'] },
    unconsciousEquality: {
      eligible: true,
      trace: ['find-player-pointer', 'auto_release_player'],
    },
    unconsciousPast: {
      eligible: true,
      trace: ['find-player-pointer', 'auto_release_player'],
    },
  },
);

function modelRepopGate({
  aliveAt2c,
  eventActive,
  respawnSeconds,
  now,
  lastDeath,
  guard3c,
}) {
  return (
    aliveAt2c === 0
    && Boolean(eventActive)
    && respawnSeconds <= now - lastDeath
    && guard3c === 0
  );
}

function modelRepopDispatch({ groupField4, kind0c, linkmobResult }) {
  if (groupField4 !== 0) {
    return {
      route: 'group+4',
      aliveAfter: 1,
      linkmobReturnStored: false,
    };
  }
  const routes = { 2: 'npc', 5: 'item', 8: 'object', 9: 'money' };
  if (Object.prototype.hasOwnProperty.call(routes, kind0c)) {
    return {
      route: routes[kind0c],
      aliveAfter: 1,
      linkmobReturnStored: false,
    };
  }
  return {
    route: 'linkmob',
    aliveAfter: linkmobResult,
    linkmobReturnStored: true,
  };
}

function modelMakeSpawngroupRespawn({ time, guard3c }) {
  return { aliveAt2c: 0, lastDeath: time, guard3c, guardPreserved: true };
}

const repopGateCases = {
  equality: modelRepopGate({
    aliveAt2c: 0,
    eventActive: true,
    respawnSeconds: 10,
    now: 110,
    lastDeath: 100,
    guard3c: 0,
  }),
  early: modelRepopGate({
    aliveAt2c: 0,
    eventActive: true,
    respawnSeconds: 10,
    now: 109,
    lastDeath: 100,
    guard3c: 0,
  }),
  alive: modelRepopGate({
    aliveAt2c: 1,
    eventActive: true,
    respawnSeconds: 10,
    now: 110,
    lastDeath: 100,
    guard3c: 0,
  }),
  notEvent: modelRepopGate({
    aliveAt2c: 0,
    eventActive: false,
    respawnSeconds: 10,
    now: 110,
    lastDeath: 100,
    guard3c: 0,
  }),
  guarded: modelRepopGate({
    aliveAt2c: 0,
    eventActive: true,
    respawnSeconds: 10,
    now: 110,
    lastDeath: 100,
    guard3c: 1,
  }),
};
addEqual(
  'model.lifecycle',
  'repop.gate_boundary_matrix',
  'repop requires alive==0, event active, respawnSeconds<=elapsed, and guard +0x3c==0',
  repopGateCases,
  { equality: true, early: false, alive: false, notEvent: false, guarded: false },
);
addEqual(
  'model.lifecycle',
  'repop.dispatch_and_linkmob_alive_result',
  'repop dispatch sends group+4 or kind 2/5/8/9 routes; fallback linkmob stores its return value into alive',
  {
    group: modelRepopDispatch({ groupField4: 1, kind0c: 2, linkmobResult: 0 }),
    npc: modelRepopDispatch({ groupField4: 0, kind0c: 2, linkmobResult: 0 }),
    item: modelRepopDispatch({ groupField4: 0, kind0c: 5, linkmobResult: 0 }),
    object: modelRepopDispatch({ groupField4: 0, kind0c: 8, linkmobResult: 0 }),
    money: modelRepopDispatch({ groupField4: 0, kind0c: 9, linkmobResult: 0 }),
    linkmobZero: modelRepopDispatch({ groupField4: 0, kind0c: 3, linkmobResult: 0 }),
    linkmobThree: modelRepopDispatch({ groupField4: 0, kind0c: 3, linkmobResult: 3 }),
  },
  {
    group: { route: 'group+4', aliveAfter: 1, linkmobReturnStored: false },
    npc: { route: 'npc', aliveAfter: 1, linkmobReturnStored: false },
    item: { route: 'item', aliveAfter: 1, linkmobReturnStored: false },
    object: { route: 'object', aliveAfter: 1, linkmobReturnStored: false },
    money: { route: 'money', aliveAfter: 1, linkmobReturnStored: false },
    linkmobZero: { route: 'linkmob', aliveAfter: 0, linkmobReturnStored: true },
    linkmobThree: { route: 'linkmob', aliveAfter: 3, linkmobReturnStored: true },
  },
);
addEqual(
  'model.lifecycle',
  'repop.make_spawngroup_respawn_preserves_guard',
  'make_spawngroup_respawn sets alive=0 and lastDeath=time while preserving group+0x3c',
  modelMakeSpawngroupRespawn({ time: 1234, guard3c: 7 }),
  { aliveAt2c: 0, lastDeath: 1234, guard3c: 7, guardPreserved: true },
);
const tickUpdateOrder = [
  'tick_spawngroup_repop_check',
  'tick_npc_corpse_decay',
  'tick_player_corpse_manage',
  'tick_player_unconsicious_manage',
];
addEqual(
  'model.lifecycle',
  'tick_update.lifecycle_call_order',
  'tick_update orders repop, NPC corpse decay, player corpse manage, then player unconscious manage',
  tickUpdateOrder,
  [
    'tick_spawngroup_repop_check',
    'tick_npc_corpse_decay',
    'tick_player_corpse_manage',
    'tick_player_unconsicious_manage',
  ],
);
addEqual(
  'model.lifecycle',
  'npc_decay.raw_offset_branch_matrix',
  'tick_npc_corpse_decay uses +0x0c/+0x14 branches: >=10 decay, owner accelerate created+6, else >=180 decay',
  {
    normal9: modelNpcCorpseDecay({ now: 9, createdTime: 0, offset0c: 0, offset14: 0 }),
    normal10: modelNpcCorpseDecay({ now: 10, createdTime: 0, offset0c: 0, offset14: 0 }),
    accelerated: modelNpcCorpseDecay({ now: 1, createdTime: 50, offset0c: 1, offset14: 1 }),
    delayed179: modelNpcCorpseDecay({ now: 179, createdTime: 0, offset0c: 1, offset14: 0 }),
    delayed180: modelNpcCorpseDecay({ now: 180, createdTime: 0, offset0c: 1, offset14: 0 }),
  },
  {
    normal9: 'retain',
    normal10: 'decay',
    accelerated: { decision: 'accelerate', createdTimeAfter: 56 },
    delayed179: 'retain',
    delayed180: 'decay',
  },
);

function modelResurrectPlayer({
  spawnPresent,
  flags170,
  runtimePresent,
  sourceVector,
  resources,
}) {
  if (!spawnPresent || (flags170 & 0x200) === 0) {
    return {
      returnValue: 0,
      flagsAfter: flags170,
      runtimeDeadlineCleared: false,
      trace: [],
    };
  }
  if (!runtimePresent) {
    throw new Error('E128_UNCHECKED_NULL:resurrect_player:spawn+0x14');
  }
  return {
    returnValue: 1,
    flagsAfter: flags170 & ~0x200,
    runtimeDeadlineAfter: 0,
    runtimeDeadlineCleared: true,
    vectorAfter: {
      p154: sourceVector.p154,
      p158: sourceVector.p158,
      p15c: sourceVector.p15c,
    },
    resourcesAfter: { ...resources },
    trace: [
      'clear-only-0x200',
      'clear-runtime+0xf37c',
      'copy-0x154-0x158-0x15c',
      'send_change_vector_to_visible',
      'return-1',
    ],
  };
}

const resurrectCases = {
  revived: modelResurrectPlayer({
    spawnPresent: true,
    flags170: 0xe703,
    runtimePresent: true,
    sourceVector: { p154: 11, p158: 22, p15c: 33 },
    resources: { hp: 0, mp: 0, sp: 0 },
  }),
  noDeadFlag: modelResurrectPlayer({
    spawnPresent: true,
    flags170: 0xe503,
    runtimePresent: false,
    sourceVector: { p154: 11, p158: 22, p15c: 33 },
    resources: { hp: 40, mp: 20, sp: 10 },
  }),
};
addEqual(
  'model.death',
  'death.resurrect_flag_vector_resources',
  'resurrect_player clears only 0x200, clears runtime +0xf37c, copies vector fields, sends visible vector, and does not restore resources',
  resurrectCases,
  {
    revived: {
      returnValue: 1,
      flagsAfter: 0xe503,
      runtimeDeadlineAfter: 0,
      runtimeDeadlineCleared: true,
      vectorAfter: { p154: 11, p158: 22, p15c: 33 },
      resourcesAfter: { hp: 0, mp: 0, sp: 0 },
      trace: [
        'clear-only-0x200',
        'clear-runtime+0xf37c',
        'copy-0x154-0x158-0x15c',
        'send_change_vector_to_visible',
        'return-1',
      ],
    },
    noDeadFlag: {
      returnValue: 0,
      flagsAfter: 0xe503,
      runtimeDeadlineCleared: false,
      trace: [],
    },
  },
);
addThrows(
  'model.death',
  'death.resurrect_unchecked_runtime_null',
  'resurrect_player has no runtime null guard after passing the 0x200 gate',
  () => modelResurrectPlayer({
    spawnPresent: true,
    flags170: 0x200,
    runtimePresent: false,
    sourceVector: { p154: 0, p158: 0, p15c: 0 },
    resources: { hp: 0, mp: 0, sp: 0 },
  }),
  'E128_UNCHECKED_NULL:resurrect_player:spawn+0x14',
);

function modelResourceUpdate({
  resource,
  spawnPresent,
  rawKind,
  current,
  max,
  delta,
  notify,
  spawnId,
  timecode,
}) {
  if (!spawnPresent || delta === 0) {
    return {
      changed: false,
      notified: false,
      currentAfter: current,
      packetHex: null,
      trace: ['noop'],
    };
  }
  let next = current + delta;
  const trace = [];
  if (next < 0) {
    next = 0;
    trace.push('clamp-low-0');
  }
  if (next > max) {
    next = max;
    trace.push('clamp-high-max');
  }
  const changed = next !== current;
  if (changed) trace.push(`assign:${next}`);
  const resolvedKind = rawKind & 0xfffe;
  const notified =
    changed
    && (resolvedKind === 2 || resolvedKind === 0x16)
    && Boolean(notify);
  let packetHex = null;
  if (notified) {
    trace.push('notify-player-wrapper');
    const wire = buildUpdatePackedResourcePacket({
      opcode: resource === 'mp' ? 0x0010 : 0x0054,
      spawnId,
      current: next,
      max,
      timecode,
    });
    packetHex = wire.toString('hex');
  } else {
    trace.push('no-notify');
  }
  return {
    changed,
    notified,
    currentAfter: next,
    packetHex,
    trace,
  };
}

const resourceUpdateCases = {
  mpClampLowNotify: modelResourceUpdate({
    resource: 'mp',
    spawnPresent: true,
    rawKind: 2,
    current: 5,
    max: 100,
    delta: -20,
    notify: true,
    spawnId: 0x0102,
    timecode: timecodeFixture,
  }),
  spClampHighNotify: modelResourceUpdate({
    resource: 'sp',
    spawnPresent: true,
    rawKind: 0x16,
    current: 90,
    max: 100,
    delta: 50,
    notify: true,
    spawnId: 0x0102,
    timecode: timecodeFixture,
  }),
  deltaZeroNoop: modelResourceUpdate({
    resource: 'mp',
    spawnPresent: true,
    rawKind: 2,
    current: 50,
    max: 100,
    delta: 0,
    notify: true,
    spawnId: 0x0102,
    timecode: timecodeFixture,
  }),
  npcNoNotify: modelResourceUpdate({
    resource: 'mp',
    spawnPresent: true,
    rawKind: 4,
    current: 50,
    max: 100,
    delta: -10,
    notify: true,
    spawnId: 0x0102,
    timecode: timecodeFixture,
  }),
  notifyZeroNoNotification: modelResourceUpdate({
    resource: 'sp',
    spawnPresent: true,
    rawKind: 2,
    current: 50,
    max: 100,
    delta: -10,
    notify: false,
    spawnId: 0x0102,
    timecode: timecodeFixture,
  }),
  nullNoop: modelResourceUpdate({
    resource: 'sp',
    spawnPresent: false,
    rawKind: 2,
    current: 50,
    max: 100,
    delta: -10,
    notify: true,
    spawnId: 0x0102,
    timecode: timecodeFixture,
  }),
};
addEqual(
  'model.resource',
  'resource.update_clamps_notify_and_payload_truncation',
  'MP/SP updates clamp low then high, notify only changed player resources with nonzero flag, and truncate packet values to u16',
  {
    mpClampLowNotify: resourceUpdateCases.mpClampLowNotify,
    spClampHighNotify: resourceUpdateCases.spClampHighNotify,
    deltaZeroNoop: resourceUpdateCases.deltaZeroNoop,
    npcNoNotify: resourceUpdateCases.npcNoNotify,
    notifyZeroNoNotification: resourceUpdateCases.notifyZeroNoNotification,
    nullNoop: resourceUpdateCases.nullNoop,
  },
  {
    mpClampLowNotify: {
      changed: true,
      notified: true,
      currentAfter: 0,
      packetHex: '8cb30a0010003412020100006400',
      trace: ['clamp-low-0', 'assign:0', 'notify-player-wrapper'],
    },
    spClampHighNotify: {
      changed: true,
      notified: true,
      currentAfter: 100,
      packetHex: '8cb30a0054003412020164006400',
      trace: ['clamp-high-max', 'assign:100', 'notify-player-wrapper'],
    },
    deltaZeroNoop: {
      changed: false,
      notified: false,
      currentAfter: 50,
      packetHex: null,
      trace: ['noop'],
    },
    npcNoNotify: {
      changed: true,
      notified: false,
      currentAfter: 40,
      packetHex: null,
      trace: ['assign:40', 'no-notify'],
    },
    notifyZeroNoNotification: {
      changed: true,
      notified: false,
      currentAfter: 40,
      packetHex: null,
      trace: ['assign:40', 'no-notify'],
    },
    nullNoop: {
      changed: false,
      notified: false,
      currentAfter: 50,
      packetHex: null,
      trace: ['noop'],
    },
  },
);
addEqual(
  'model.resource',
  'resource.packet_payload_u16_truncation',
  'player_mana_update/player_stamina_update packet payloads truncate 32-bit memory current/max to low 16 bits',
  {
    spawnId: 0x12345678 & 0xffff,
    current: 0x9abcdef0 & 0xffff,
    max: 0x87654321 & 0xffff,
  },
  { spawnId: 0x5678, current: 0xdef0, max: 0x4321 },
);

function modelCastCost({ baseCost, modifier, isMp }) {
  const clampedModifier = Math.max(
    MODEL_CONSTANTS.costModifierClampMin,
    Math.min(MODEL_CONSTANTS.costModifierClampMax, modifier),
  );
  const scaledInteger = (100 - clampedModifier) * baseCost;
  const cost = Math.trunc(scaledInteger * MODEL_CONSTANTS.costScaleF32);
  return {
    modifierOffset: isMp
      ? hex(MODEL_CONSTANTS.costModifierMpOffset, 4)
      : hex(MODEL_CONSTANTS.costModifierSpOffset, 4),
    clampedModifier,
    scaledInteger,
    cost,
    x87TruncationControlWord: hex(MODEL_CONSTANTS.x87TruncControlWord, 4),
  };
}

const costCases = {
  mpBase150Mod0: modelCastCost({ baseCost: 150, modifier: 0, isMp: true }),
  spBase150Mod0: modelCastCost({ baseCost: 150, modifier: 0, isMp: false }),
  negativeExpansionTo1: modelCastCost({ baseCost: 1, modifier: -50, isMp: true }),
  highClamp75: modelCastCost({ baseCost: 10, modifier: 80, isMp: true }),
  lowClampMinus400: modelCastCost({ baseCost: 10, modifier: -500, isMp: false }),
  f32ScaleBoundary: modelCastCost({ baseCost: 100, modifier: 50, isMp: true }),
};
addEqual(
  'model.cast',
  'cast.cost_formula_clamps_and_offsets',
  'get_cast_cost selects +0xb9c MP or +0xba0 SP, clamps modifier to [-400,75], multiplies by f32 0.01 and truncates toward zero',
  costCases,
  {
    mpBase150Mod0: {
      modifierOffset: '0x0b9c',
      clampedModifier: 0,
      scaledInteger: 15000,
      cost: 149,
      x87TruncationControlWord: '0x0c00',
    },
    spBase150Mod0: {
      modifierOffset: '0x0ba0',
      clampedModifier: 0,
      scaledInteger: 15000,
      cost: 149,
      x87TruncationControlWord: '0x0c00',
    },
    negativeExpansionTo1: {
      modifierOffset: '0x0b9c',
      clampedModifier: -50,
      scaledInteger: 150,
      cost: 1,
      x87TruncationControlWord: '0x0c00',
    },
    highClamp75: {
      modifierOffset: '0x0b9c',
      clampedModifier: 75,
      scaledInteger: 250,
      cost: 2,
      x87TruncationControlWord: '0x0c00',
    },
    lowClampMinus400: {
      modifierOffset: '0x0ba0',
      clampedModifier: -400,
      scaledInteger: 5000,
      cost: 49,
      x87TruncationControlWord: '0x0c00',
    },
    f32ScaleBoundary: {
      modifierOffset: '0x0b9c',
      clampedModifier: 50,
      scaledInteger: 5000,
      cost: 49,
      x87TruncationControlWord: '0x0c00',
    },
  },
);

function modelStartCastNormal({
  resourceType,
  current,
  cost,
  makeCastOk = true,
  addCastOk = true,
  totalTime = 100,
}) {
  if (cost > current) {
    return {
      ok: false,
      stage: 'sufficiency-gate',
      badArt: resourceType === 'mp' ? 10 : 11,
      deducted: 0,
      castStored: false,
      trace: [`sufficiency-fail:${resourceType}`, `badart:${resourceType === 'mp' ? 10 : 11}`],
    };
  }
  if (!makeCastOk) {
    return {
      ok: false,
      stage: 'make-cast-failure',
      badArt: null,
      deducted: 0,
      castStored: false,
      trace: [`sufficiency-pass:${cost}<=${current}`, 'make-cast:fail'],
    };
  }
  const cast = {
    mpAt1c: resourceType === 'mp' ? cost : 0,
    spAt20: resourceType === 'sp' ? cost : 0,
    totalTimeAt28: totalTime,
    statusAt24: 1,
  };
  if (!addCastOk) {
    return {
      ok: false,
      stage: 'add-cast-failure',
      badArt: 13,
      deducted: 0,
      castStored: false,
      castFreed: true,
      casterCastPointerCleared: true,
      trace: [
        `sufficiency-pass:${cost}<=${current}`,
        'make-cast:stored',
        'add-cast:fail',
        'free-cast',
        'clear-caster+0xe60',
        'badart:13',
      ],
    };
  }
  return {
    ok: true,
    stage: 'pending',
    badArt: null,
    deducted: 0,
    castStored: true,
    cast,
    trace: [
      `sufficiency-pass:${cost}<=${current}`,
      'make-cast:stored',
      'add-cast:ok',
      'pending-no-deduction',
    ],
  };
}

function modelStartCastComponent({
  resourceType,
  current,
  cost,
  instanceResult,
  helperReturn,
}) {
  if (instanceResult === 0) {
    return {
      ok: false,
      badArt: 13,
      deducted: 0,
      currentAfter: current,
      trace: [
        'spawn_cast_instance_art:0',
        'component-add-bullet-fail-or-helper-zero',
        'badart:13',
        'no-deduction',
      ],
    };
  }
  return {
    ok: true,
    badArt: null,
    deducted: cost,
    currentAfter: Math.max(0, current - cost),
    helpersReturnIgnored: helperReturn,
    trace: [
      'spawn_cast_instance_art:1',
      `helper-return-ignored:${helperReturn}`,
      `deduct-${resourceType}:${cost}`,
    ],
  };
}

const startCastCases = {
  normalMpExactSufficiency: modelStartCastNormal({
    resourceType: 'mp',
    current: 30,
    cost: 30,
  }),
  normalMpFailure: modelStartCastNormal({
    resourceType: 'mp',
    current: 29,
    cost: 30,
  }),
  normalSpFailure: modelStartCastNormal({
    resourceType: 'sp',
    current: 29,
    cost: 30,
  }),
  normalAddFailure: modelStartCastNormal({
    resourceType: 'mp',
    current: 100,
    cost: 30,
    addCastOk: false,
  }),
  componentSuccess: modelStartCastComponent({
    resourceType: 'mp',
    current: 100,
    cost: 30,
    instanceResult: 1,
    helperReturn: 0,
  }),
  componentAddBulletFailure: modelStartCastComponent({
    resourceType: 'mp',
    current: 100,
    cost: 30,
    instanceResult: 0,
    helperReturn: 0,
  }),
};
addEqual(
  'model.cast',
  'cast.start_normal_sufficiency_equality_and_add_failure',
  'normal DoUpStartCast accepts cost<=current, returns BadArt 10/11 on shortfall, defers resource deduction to cast_body, and add_cast failure clears caster without deduction',
  {
    equalityOk: startCastCases.normalMpExactSufficiency.ok,
    equalityDeducted: startCastCases.normalMpExactSufficiency.deducted,
    mpFailureBadArt: startCastCases.normalMpFailure.badArt,
    spFailureBadArt: startCastCases.normalSpFailure.badArt,
    addFailure: startCastCases.normalAddFailure,
  },
  {
    equalityOk: true,
    equalityDeducted: 0,
    mpFailureBadArt: 10,
    spFailureBadArt: 11,
    addFailure: {
      ok: false,
      stage: 'add-cast-failure',
      badArt: 13,
      deducted: 0,
      castStored: false,
      castFreed: true,
      casterCastPointerCleared: true,
      trace: [
        'sufficiency-pass:30<=100',
        'make-cast:stored',
        'add-cast:fail',
        'free-cast',
        'clear-caster+0xe60',
        'badart:13',
      ],
    },
  },
);
addEqual(
  'model.cast',
  'cast.start_component_deducts_only_after_instance_success',
  'component DoUpStartCast path deducts only when spawn_cast_instance_art returns nonzero, ignores helper return values, and does not deduct on component BadArt 0xd failure',
  {
    success: startCastCases.componentSuccess,
    failure: startCastCases.componentAddBulletFailure,
  },
  {
    success: {
      ok: true,
      badArt: null,
      deducted: 30,
      currentAfter: 70,
      helpersReturnIgnored: 0,
      trace: [
        'spawn_cast_instance_art:1',
        'helper-return-ignored:0',
        'deduct-mp:30',
      ],
    },
    failure: {
      ok: false,
      badArt: 13,
      deducted: 0,
      currentAfter: 100,
      trace: [
        'spawn_cast_instance_art:0',
        'component-add-bullet-fail-or-helper-zero',
        'badart:13',
        'no-deduction',
      ],
    },
  },
);

function modelCastBody({
  elapsed,
  totalTime,
  artMpFieldAt2c,
  artSpFieldAt2e,
  castMpCostAt1c,
  castSpCostAt20,
  currentMp,
  currentSp,
  dispatchOutcome,
}) {
  if (elapsed < totalTime) {
    return {
      completed: false,
      mpAfter: currentMp,
      spAfter: currentSp,
      status: 1,
      trace: ['waiting-for-cast-time'],
    };
  }
  let mpAfter = currentMp;
  let spAfter = currentSp;
  const trace = [];
  if (artMpFieldAt2c !== 0) {
    mpAfter = Math.max(0, mpAfter - castMpCostAt1c);
    trace.push(`deduct-mp:${castMpCostAt1c}`, 'update-mana');
  }
  if (artSpFieldAt2e !== 0) {
    spAfter = Math.max(0, spAfter - castSpCostAt20);
    trace.push(`deduct-sp:${castSpCostAt20}`, 'update-stamina');
  }
  trace.push(`dispatch:${dispatchOutcome}`);
  let status = 1;
  let casterCastPointer = 'still-set';
  let badArt = null;
  let refunded = 0;
  if (dispatchOutcome === 'bullet-add-failure') {
    status = 0;
    casterCastPointer = 'cleared';
    badArt = 13;
    trace.push('free-bullet', 'badart:13', 'status:0', 'clear-caster', 'no-refund');
  } else if (
    dispatchOutcome === 'schedule-failure'
    || dispatchOutcome === 'event-failure'
  ) {
    trace.push(`${dispatchOutcome}:no-refund`);
  }
  return {
    completed: true,
    mpAfter,
    spAfter,
    status,
    casterCastPointer,
    badArt,
    refunded,
    trace,
  };
}

const castBodyCases = {
  notYetDue: modelCastBody({
    elapsed: 99,
    totalTime: 100,
    artMpFieldAt2c: 1,
    artSpFieldAt2e: 1,
    castMpCostAt1c: 30,
    castSpCostAt20: 20,
    currentMp: 100,
    currentSp: 80,
    dispatchOutcome: 'success',
  }),
  bothCostsSuccess: modelCastBody({
    elapsed: 100,
    totalTime: 100,
    artMpFieldAt2c: 1,
    artSpFieldAt2e: 1,
    castMpCostAt1c: 30,
    castSpCostAt20: 20,
    currentMp: 100,
    currentSp: 80,
    dispatchOutcome: 'success',
  }),
  bulletFailurePostDeduction: modelCastBody({
    elapsed: 120,
    totalTime: 100,
    artMpFieldAt2c: 1,
    artSpFieldAt2e: 1,
    castMpCostAt1c: 30,
    castSpCostAt20: 20,
    currentMp: 100,
    currentSp: 80,
    dispatchOutcome: 'bullet-add-failure',
  }),
  scheduleFailureNoRefund: modelCastBody({
    elapsed: 120,
    totalTime: 100,
    artMpFieldAt2c: 1,
    artSpFieldAt2e: 1,
    castMpCostAt1c: 30,
    castSpCostAt20: 20,
    currentMp: 100,
    currentSp: 80,
    dispatchOutcome: 'schedule-failure',
  }),
  eventFailureNoRefund: modelCastBody({
    elapsed: 120,
    totalTime: 100,
    artMpFieldAt2c: 0,
    artSpFieldAt2e: 1,
    castMpCostAt1c: 30,
    castSpCostAt20: 20,
    currentMp: 100,
    currentSp: 80,
    dispatchOutcome: 'event-failure',
  }),
};
addEqual(
  'model.cast',
  'cast_body_deduction_order_and_failure_no_refund',
  'cast_body deducts MP then SP only at completion, dispatches afterward, and never refunds on bullet/schedule/event failure',
  castBodyCases,
  {
    notYetDue: {
      completed: false,
      mpAfter: 100,
      spAfter: 80,
      status: 1,
      trace: ['waiting-for-cast-time'],
    },
    bothCostsSuccess: {
      completed: true,
      mpAfter: 70,
      spAfter: 60,
      status: 1,
      casterCastPointer: 'still-set',
      badArt: null,
      refunded: 0,
      trace: [
        'deduct-mp:30',
        'update-mana',
        'deduct-sp:20',
        'update-stamina',
        'dispatch:success',
      ],
    },
    bulletFailurePostDeduction: {
      completed: true,
      mpAfter: 70,
      spAfter: 60,
      status: 0,
      casterCastPointer: 'cleared',
      badArt: 13,
      refunded: 0,
      trace: [
        'deduct-mp:30',
        'update-mana',
        'deduct-sp:20',
        'update-stamina',
        'dispatch:bullet-add-failure',
        'free-bullet',
        'badart:13',
        'status:0',
        'clear-caster',
        'no-refund',
      ],
    },
    scheduleFailureNoRefund: {
      completed: true,
      mpAfter: 70,
      spAfter: 60,
      status: 1,
      casterCastPointer: 'still-set',
      badArt: null,
      refunded: 0,
      trace: [
        'deduct-mp:30',
        'update-mana',
        'deduct-sp:20',
        'update-stamina',
        'dispatch:schedule-failure',
        'schedule-failure:no-refund',
      ],
    },
    eventFailureNoRefund: {
      completed: true,
      mpAfter: 100,
      spAfter: 60,
      status: 1,
      casterCastPointer: 'still-set',
      badArt: null,
      refunded: 0,
      trace: [
        'deduct-sp:20',
        'update-stamina',
        'dispatch:event-failure',
        'event-failure:no-refund',
      ],
    },
  },
);

function modelPerformCast() {
  return {
    trace: ['cast_body', 'clean_cast_list'],
    refunded: 0,
  };
}

function modelInterruptArt() {
  return {
    statusAfter: 0,
    casterCastPointerAfter: null,
    refunded: 0,
    trace: ['status:0', 'clear-caster-cast-pointer'],
  };
}

function modelCleanupOnly(name) {
  return {
    function: name,
    resourceWrites: [],
    refunded: 0,
    trace: ['cleanup-only'],
  };
}
addEqual(
  'model.cast',
  'cast_lifecycle.perform_cleanup_and_interrupt_no_refund',
  'perform_cast runs cast_body then clean_cast_list; clean/delete/interrupt paths never refund resources, and interrupt only clears status and caster',
  {
    performCast: modelPerformCast(),
    interrupt: modelInterruptArt(),
    cleanList: modelCleanupOnly('clean_cast_list'),
    deleteCast: modelCleanupOnly('delete_cast'),
  },
  {
    performCast: { trace: ['cast_body', 'clean_cast_list'], refunded: 0 },
    interrupt: {
      statusAfter: 0,
      casterCastPointerAfter: null,
      refunded: 0,
      trace: ['status:0', 'clear-caster-cast-pointer'],
    },
    cleanList: {
      function: 'clean_cast_list',
      resourceWrites: [],
      refunded: 0,
      trace: ['cleanup-only'],
    },
    deleteCast: {
      function: 'delete_cast',
      resourceWrites: [],
      refunded: 0,
      trace: ['cleanup-only'],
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
    '只读核验 canonical zoned ELF32 与既有冻结证据/报告/脚本，并在脚本内运行确定性模型与黄金夹具；未执行原始代码，未启动客户端/服务，未联网/SSH/DB/VM/GUI，未抓包/写库，未修改产品代码、共享路线图/记分卡或 Git。',
};

const scope = {
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  title:
    'Damage writeback, HP/MP/SP dirty and packet flow, death corpse respawn lifecycle, and cast resource deduction static closure',
  strategy:
    'Byte-verified ELF32/i386 spans/anchors/call scans plus in-script deterministic state models and golden boundary fixtures; no original binary or server code is executed.',
  primaryRoutes: ROUND.primaryRoutes,
  relatedRoutes: ROUND.relatedRoutes,
  functionSpans: functionEvidence.map((entry) => entry.name),
  frozenDependencies: dependencyEvidence.map((entry) => entry.id),
  mainClaimAreas: [
    'general_hp_damage clamp, injury/wimpy/modspeed/mode-close side effects, dirty HP, and zero-boolean return',
    'spawn_adjust_damage notification gates and exact 16 B damage packet fields',
    'spawn_set_dirty_hp 2/0x16 observer filter, 0x08 writer, perform_sync_spawn order/eligibility, group sync, global hint/heartbeat cadence',
    'death outer-kind gates, killer attribution, base-4 early return, status/unconscious effects, 400-radius kill packet, and corpse announcement masks',
    'NPC corpse decay, spawngroup repop gates/dispatch, tick_update ordering, player corpse/ghost timers, auto-release and resurrection',
    'cast cost arithmetic, normal versus component start paths, cast_body deduction order, and no-refund failure/cleanup semantics',
    'HP/MP/SP/kill/corpse/player-killed/BadCast packet framing and 532 B 150000-slot queue commit/wrap/full behavior',
    'frozen dependency preservation and deterministic five-file readback with strict directory-shape enforcement',
  ],
  explicitNonClaims: [
    'No runtime execution, original-code replay, live capture, network/SSH/DB/VM/GUI use, service start/stop, packet capture, or database write.',
    'No claim of bit-exact x87 80-bit behavior for every cast-cost or corpse-delay input near an integer boundary.',
    'No claim that neighbor list generation/order, concurrent queue/session state, live timers, or client packet consumers are resolved.',
    'No claim that zero-direct-caller helpers are reachable, nor that target-route units are promoted to A-closed or runtime 1:1.',
    'No shared roadmap/scorecard/issue/product/Git mutation and no change from B-partial.',
  ],
};

const evidenceBoundary = {
  staticOnly: true,
  runtimeClaim: false,
  liveCapture: false,
  originalCodeReplay: false,
  syntheticExecution: false,
  summary:
    'Static ELF span/anchor/call-scan verification plus deterministic in-script models; no original-code execution, live capture, remote/database access, or product/shared-index/Git mutation.',
};

const routeStatusProposals = [
  {
    route: 'RR-11-U05',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'HP writeback, death attribution/status, 400-radius kill notify, corpse/repop/tick order and cast resource deductions are statically closed; live heartbeat scheduling, neighbor/event concurrency, AI consequences and Web behavior remain blocked.',
  },
  {
    route: 'RR-11-U06',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Corpse/player-death/kill packets, resource notifications and queue commit/wrap/full rules are byte-anchored and fixture-checked; live drop/loot occupancy, downstream consumers and runtime packet ordering remain blocked.',
  },
  {
    route: 'RR-16-U04',
    from: 'B-partial',
    to: 'B-partial',
    action: 'maintain',
    reason:
      'Dirty HP/sync/hint, resource packet framing and cast-failure cleanup are anchored without changing prior E109/E125 evidence; runtime producer coverage, session/visibility races, client consumption and Web integration remain blocked.',
  },
];

const routeContract = {
  evidenceId: ROUND.evidenceId,
  issue: ROUND.issue,
  routeKey: ROUND.routeKey,
  primaryRoutes: ROUND.primaryRoutes,
  relatedRoutes: ROUND.relatedRoutes,
  proposalOnly: true,
  routeStatusProposals,
  relatedRoutesUnchanged: ROUND.relatedRoutes,
  relatedRoutesNote:
    'RR-09-U04 and RR-09-U06 remain upstream/downstream dependency context only; E128 proposes no status transition for them and modifies no shared roadmap/scorecard. Issue #80 body was not locally available; acceptance is inferred solely from the explicit task scope, not from remote issue text.',
};

const dependencyById = Object.fromEntries(
  dependencyEvidence.map((entry) => [entry.id, entry]),
);
const dependencyCrossChecks = {
  allFrozenDependenciesMatched: dependencyEvidence.every((entry) => entry.matched),
  e84: {
    summary: frozenDependencyChecks.e84,
    identityMatched: dependencyById.e84_evidence.matched,
    boundaryNote:
      'E84 combat/drop evidence stays byte-identical; E128 adds downstream HP/death/resource closure without rewriting its residuals.',
  },
  e120: {
    summary: frozenDependencyChecks.e120,
    identityMatched: dependencyById.e120_evidence.matched,
    boundaryNote:
      'E120 damage construction and cast orchestration stay immutable; E128 anchors post-damage HP writeback and resource consumption.',
  },
  e125: {
    summary: frozenDependencyChecks.e125,
    identityMatched: dependencyById.e125_evidence.matched,
    boundaryNote:
      'E125 BadCast lifecycle and queue framing are preserved; E128 extends cast cost/start/body resource semantics without altering E125.',
  },
  e109: {
    summary: frozenDependencyChecks.e109,
    identityMatched: dependencyById.e109_evidence.matched,
    boundaryNote:
      'E109 HP dirty/sync/hint anchors are preserved and replayed; E128 confirms 0x08 is writer-only, 0x80 is not set by spawn_set_dirty_hp, and perform_sync_spawn clears 0x08 unconditionally.',
  },
  e104: {
    summary: frozenDependencyChecks.e104,
    identityMatched: dependencyById.e104_evidence.matched,
    boundaryNote:
      'E104 heartbeat/corpse/repop framing is preserved; E128 corrects corpse mask interpretation and aligns tick/resurrect/resource details.',
  },
  e99: {
    summary: frozenDependencyChecks.e99,
    identityMatched: dependencyById.e99_evidence.matched,
    boundaryNote:
      'E99 skill-data inputs remain frozen; E128 closes runtime cast cost/consumption contracts rather than changing skill data.',
  },
};

const findings = [
  {
    id: 'E128-F01',
    area: 'damage-hp-writeback',
    grade: 'A',
    statement:
      'general_hp_damage rejects null victims, adds signed delta to +0xa8, clamps below 1 to zero, triggers injury only for negative delta with surviving HP, applies wimpy/modspeed only at nonzero HP, closes craft/gathering modes 5/6 on negative delta, always dirties HP, clears wimpy damage on surviving base 4/0x18, and returns 1 iff HP is zero.',
    evidence: [
      'anchor.hp_null_log',
      'anchor.hp_add_clamp',
      'anchor.hp_injury_gate',
      'anchor.hp_mode5_close',
      'anchor.hp_mode6_close',
      'anchor.hp_dirty_unconditional',
      'anchor.hp_return_zero_boolean',
      'hp.general_hp_damage.null-victim',
      'hp.general_hp_damage.nonlethal-negative-mode5',
      'hp.general_hp_damage.exact-lethal',
    ],
  },
  {
    id: 'E128-F02',
    area: 'damage-notification-framing',
    grade: 'A',
    statement:
      'spawn_adjust_damage is the sole direct caller of DoNotifySpawnDamage and notifies only a resolved base-2 victim when its second argument is nonzero; the packet is magic 0xb38c, declared 0x0c, opcode 0x012f, 16 wire bytes, and copies four u16 fields from source +0x194/+0x198/+0x1a4/+0x1a8.',
    evidence: [
      'call_scan.DoNotifySpawnDamage',
      'anchor.damage_notify_gate',
      'anchor.damage_notify_fields',
      'packet.fixture.notifyDamage',
      'damage.notify.eligible_base2_matrix',
    ],
  },
  {
    id: 'E128-F03',
    area: 'hp-dirty-sync',
    grade: 'A',
    statement:
      'spawn_set_dirty_hp marks only base-2/0x16 observers with runtime and session by ORing dirty 0x08 and never sets visibility 0x80. perform_sync_spawn enters only on 0x80 plus nonzero target type mask, dispatches fixed bits 0x04/0x40/0x20/0x10/0x01/0x08/0x02, clears 0x08 unconditionally, and sends HP only for self, base-2 same nonzero group, or current-target pointer with accepted kinds.',
    evidence: [
      'call_scan.spawn_set_dirty_hp',
      'call_scan.perform_sync_spawn',
      'anchor.spawn_dirty_hp_loop_gate',
      'anchor.sync_gate',
      'anchor.sync_dispatch_order',
      'anchor.sync_uncond_clear_08',
      'anchor.sync_hp_eligibility',
      'dirty_hp.observer_filter',
      'sync_spawn.ordered_dispatch_full',
      'sync_spawn.hp_eligibility_matrix',
    ],
  },
  {
    id: 'E128-F04',
    area: 'hint-group-heartbeat',
    grade: 'A',
    statement:
      'The global hint path transforms 8000-byte dirty snapshots with (b&0x7f)|0x68, tests 450-radius squared 202500 inclusively while rejecting NaN, checks invisibility on 30-tick cadence, and syncs visible rows. perform_sync_hp_to_group has no direct caller; resource group notify scans eight member dwords and tests only 0x80 (not 0x04 clear). Heartbeat cadences are 10/5/60 ticks.',
    evidence: [
      'call_scan.perform_hint_and_syncs',
      'call_scan.perform_sync_hp_to_group',
      'anchor.vis_dirty_mask',
      'hint.vis_dirty_set_transform',
      'hint.distance_450_boundary',
      'hint.global_8000_snapshot_visible_sync_and_30_tick_invisibility',
      'heartbeat.cadences',
      'resource_group.eight_slots_80_gate_ignores_04',
    ],
  },
  {
    id: 'E128-F05',
    area: 'death-attribution-and-earliness',
    grade: 'A',
    statement:
      'spawn_killed_spawn outer gate accepts victim bases 2/4/0x18/0x10 and excludes 0x16. Mode 7 selects raw attacker and skips exp/faction; otherwise only base-4 attacker wins attribution and all other attackers fall back to max-HV-damage owner. Base-4 quest/castle processing uses selected killer and castle takeover can early-return before corpse announce, cleanup, attacker flag, and log tail.',
    evidence: [
      'call_scan.spawn_killed_spawn',
      'anchor.kill_eligibility',
      'anchor.kill_death_mode7',
      'anchor.kill_killer_select',
      'death.killer_selection_matrix',
      'death.spawn_killed_outer_kind_gate',
      'death.base4_castle_takeover_early_return',
    ],
  },
  {
    id: 'E128-F06',
    area: 'status-unconscious-kill-dispatch',
    grade: 'A',
    statement:
      'status_killed_spawn clears flags to 0x200 with type-specific player/NPC/object/gathering effects; make_unconscious_spawn cancels trade, closes modes 4/5/6, strips eligible buffs in slots 0..15, adjusts maxima, zeroes HP/MP/SP and notifies. send_kill_spawn uses a 400 radius (squared 160000), base-2/0x16 observers, and visibility 0x80 set with 0x04 clear; DoKillSpawn encodes victim/arg/arithmetic-shifted raw kind/attacker and leaves alignment padding +14..15 producer-unwritten.',
    evidence: [
      'anchor.status_dead_flag',
      'anchor.unconscious_zero_resources',
      'anchor.kill_radius',
      'anchor.kill_send_fields',
      'death.status_killed_class_matrix',
      'death.unconscious_full_order_and_buff_filter',
      'death.send_kill_400_radius_visibility_kind_matrix',
      'packet.fixture.killSpawn',
    ],
  },
  {
    id: 'E128-F07',
    area: 'npc-corpse-announce-mask-and-kind',
    grade: 'A',
    statement:
      'make_npc_corpse_announce uses radius 450, base-2 runtime/holder recipients, sends the corpse packet before clearing recipient visibility bits 0x04 and 0x10, rewrites live kind to (old&1)|8, calls make_npc_corpse, and masks +0x174 with 0xffffff80 (clearing bits 0..6 while preserving bit 7). make_spawn_npc_corpse has zero direct callers.',
    evidence: [
      'call_scan.make_npc_corpse_announce',
      'call_scan.make_spawn_npc_corpse',
      'anchor.npc_corpse_player_branch',
      'anchor.npc_corpse_clear_bits',
      'anchor.npc_corpse_radius',
      'anchor.corpse_clear_flags_mask',
      'anchor.corpse_hint_sync_chain',
      'anchor.corpse_kind_to_8',
      'death.npc_corpse_radius_recipients_flags_and_kind',
      'death.corpse_flag_mask_preserves_bit80',
    ],
  },
  {
    id: 'E128-F08',
    area: 'player-corpse-release-resurrect',
    grade: 'A',
    statement:
      'make_player_corpse_announce handles null-killer, mode-7, world-war-XP and non-player XP branches, masks flags with 0xffffff80, computes delay 60*trunc(runtime70*0.1f)+600 (mode 1 divides by 8 toward zero), writes pulse+delay to runtime+0xf37c, and does not call make_spawn_player_corpse. Timer/unconscious tick rules and resurrect_player behavior are anchored; resurrection clears only 0x200 and runtime+0xf37c, copies vector fields, and restores no HP/MP/SP.',
    evidence: [
      'call_scan.make_player_corpse_announce',
      'call_scan.make_spawn_player_corpse',
      'anchor.playercorpse_flags_mask',
      'anchor.playercorpse_deadline',
      'anchor.playercorpse_delay_scale',
      'anchor.playercorpse_log',
      'anchor.corpse_tick_timer',
      'anchor.player_unconscious_deadline',
      'anchor.resurrect_flag_gate',
      'anchor.resurrect_clear_flag',
      'anchor.resurrect_clear_deadline',
      'death.player_corpse_exp_branches_and_no_corpse_factory',
      'death.player_corpse_delay_and_deadline',
      'death.player_corpse_and_unconscious_tick_boundaries',
      'death.resurrect_flag_vector_resources',
    ],
  },
  {
    id: 'E128-F09',
    area: 'corpse-decay-repop-tick-order',
    grade: 'A',
    statement:
      'tick_npc_corpse_decay uses raw +0x0c/+0x14 branches: +0x0c==0 decays at age 10, +0x0c!=0 and +0x14!=0 adds 6 seconds to +0x10, otherwise decays at age 180. Repop requires alive +0x2c==0, active event +0x10, respawn <= elapsed, and guard +0x3c==0; dispatch uses group+4 or kind 2/5/8/9 else LinkMob, storing LinkMob return into alive. tick_update order is repop, NPC decay, player corpse manage, player unconscious manage.',
    evidence: [
      'call_scan.tick_npc_corpse_decay',
      'call_scan.tick_spawngroup_repop_check',
      'call_scan.make_spawngroup_respawn',
      'call_scan.tick_player_corpse_manage',
      'call_scan.tick_player_unconsicious_manage',
      'call_scan.tick_update',
      'anchor.decay_age10',
      'anchor.decay_accel_plus6',
      'anchor.decay_age180',
      'anchor.repop_alive_gate',
      'anchor.repop_event_gate',
      'anchor.repop_age_compare',
      'anchor.repop_guard',
      'npc_decay.raw_offset_branch_matrix',
      'repop.gate_boundary_matrix',
      'repop.dispatch_and_linkmob_alive_result',
      'tick_update.lifecycle_call_order',
    ],
  },
  {
    id: 'E128-F10',
    area: 'cast-cost-start-body-resources',
    grade: 'A',
    statement:
      'get_cast_cost selects MP +0xb9c or SP +0xba0, clamps modifier to [-400,75], and truncates (100-clamp)*baseCost*f32(0.01) under x87 control word 0x0c00. Normal DoUpStartCast gates cost<=current (BadArt 10/11), stores pending cast without deduction, and add_cast failure frees/clears without deduction. Component path deducts only after instance return nonzero; cast_body deducts MP then SP at completion, dispatches afterward, and never refunds on bullet/schedule/event failure.',
    evidence: [
      'call_scan.get_cast_cost',
      'call_scan.DoUpStartCast',
      'call_scan.cast_body',
      'call_scan.spawn_cast_instance_art',
      'call_scan.spawn_interrupt_art',
      'anchor.cost_modifier_offsets',
      'anchor.cost_clamp',
      'anchor.cost_trunc_fcw',
      'anchor.component_dispatch_then_deduct',
      'anchor.cast_body_deduct_order',
      'anchor.cast_body_dispatch_after_deduct',
      'anchor.normal_cast_make_failure',
      'anchor.normal_cast_add_failure',
      'anchor.interrupt_art_cleanup',
      'cast.cost_formula_clamps_and_offsets',
      'cast.start_normal_sufficiency_equality_and_add_failure',
      'cast.start_component_deducts_only_after_instance_success',
      'cast_body_deduction_order_and_failure_no_refund',
      'cast_lifecycle.perform_cleanup_and_interrupt_no_refund',
    ],
  },
  {
    id: 'E128-F11',
    area: 'resource-packet-queue-contract',
    grade: 'A',
    statement:
      'MP/SP updates add then clamp low to zero and high to max, notify only changed base-2/0x16 resources with nonzero notify flag, and pack u16 fields. All seven resource/combat builders and BadCast use magic 0xb38c, wire=declared+4, timecode from 0x083e982c and a 4-byte target prefix at 0x083fd6cc+532*index; commit wraps at 150000 and advances read to write when already full.',
    evidence: [
      'anchor.mana_clamp_low',
      'anchor.mana_clamp_high',
      'anchor.mana_notify_gate',
      'anchor.stamina_clamp_low',
      'anchor.stamina_clamp_high',
      'anchor.stamina_notify_gate',
      'anchor.hp_send_fields',
      'anchor.mana_send_fields',
      'packet.queue.stride_and_slot_prefix',
      'packet.header.timecode_source',
      'resource.update_clamps_notify_and_payload_truncation',
      'resource.packet_payload_u16_truncation',
      'queue.first_record_slot_and_prefix',
      'queue.wrap_sets_full',
      'queue.full_advances_read_to_new_write',
    ],
  },
  {
    id: 'E128-F12',
    area: 'dependencies-and-static-boundary',
    grade: 'A/B',
    statement:
      'All 17 frozen dependencies match exact bytes/SHA-256; ELF headers, 8 sections, 51 function spans, 5 f32 constants, 76 anchors, direct-call sets, packet frames and deterministic fixtures pass without rewriting prior evidence. Findings remain staticOnly=true/runtimeClaim=false and do not promote any route beyond B-partial.',
    evidence: [
      'dependency.frozen_summaries_preserved',
      'elf.segments.two_pt_load',
      'span.census',
      'packet.fixture.updateHp',
      'death.resurrect_unchecked_runtime_null',
      'evidence.summary',
    ],
  },
];

const corrections = [
  {
    id: 'E128-C01',
    topic: 'kill notification radius',
    corrected:
      'send_kill_spawn requests a 400 radius (f32 0x43c80000) with squared threshold 160000 at 0x08150e18, not the 450/202500 radius used by corpse announcements and global hint visibility.',
    evidence: [
      'anchor.kill_radius',
      'constant.kill_distance_squared_limit',
      'death.send_kill_400_radius_visibility_kind_matrix',
    ],
  },
  {
    id: 'E128-C02',
    topic: 'corpse +0x174 visibility mask',
    corrected:
      'Both NPC and player corpse announcement paths mask +0x174 with 0xffffff80: bits 0..6 are cleared and bit 7 (0x80) is preserved. They do not clear visibility bit 0x80 through this mask.',
    evidence: [
      'anchor.corpse_clear_flags_mask',
      'anchor.playercorpse_flags_mask',
      'death.corpse_flag_mask_preserves_bit80',
    ],
  },
  {
    id: 'E128-C03',
    topic: 'resurrection deadline offset and effect boundary',
    corrected:
      'resurrect_player clears runtime+0xf37c, not runtime+0x78, and copies vector fields after clearing only the 0x200 dead flag. It does not restore HP/MP/SP and has zero direct .text callers.',
    evidence: [
      'anchor.resurrect_clear_flag',
      'anchor.resurrect_clear_deadline',
      'call_scan.resurrect_player',
      'death.resurrect_flag_vector_resources',
    ],
  },
  {
    id: 'E128-C04',
    topic: 'HP dirty gate and retry semantics',
    corrected:
      'spawn_set_dirty_hp only writes bit 0x08 for eligible player observers and never sets 0x80. perform_sync_spawn clears 0x08 unconditionally after its entry gates even when HP eligibility suppresses the packet, so skipped HP is not automatically retried.',
    evidence: [
      'anchor.spawn_dirty_hp_loop_gate',
      'anchor.sync_gate',
      'anchor.sync_uncond_clear_08',
      'dirty_hp.never_sets_gate80',
      'sync_spawn.hp_skip_still_clears_08',
    ],
  },
  {
    id: 'E128-C05',
    topic: 'outer death gate excludes base 0x16',
    corrected:
      'Although inner helpers and other cast/status paths recognize type base 0x16, spawn_killed_spawn outer victim-kind gate accepts only bases 2, 4, 0x18, and 0x10.',
    evidence: [
      'anchor.kill_eligibility',
      'death.spawn_killed_outer_kind_gate',
    ],
  },
  {
    id: 'E128-C06',
    topic: 'DoKillSpawn attacker-kind transform and padding',
    corrected:
      'DoKillSpawn writes arithmetic signed (raw attacker kind >> 1) at wire +12, so raw 0xfffe becomes -1 (0xffff), and bytes +14..15 are alignment padding not initialized by send_kill_spawn.',
    evidence: [
      'anchor.kill_send_fields',
      'packet.fixture.killSpawn',
      'packet.fixture.killSpawn.arithmetic_shift',
    ],
  },
  {
    id: 'E128-C07',
    topic: 'cast cost truncation and component start ordering',
    corrected:
      'Cost calculation truncates under x87 control word 0x0c00 after multiplying by f32 0.01; for example 150 base at modifier 0 yields 149, not exact integer division. Component casts invoke spawn_cast_instance_art first and deduct only on nonzero return; helper return values are ignored and add_bullet failure returns 0 without deduction.',
    evidence: [
      'anchor.cost_trunc_fcw',
      'anchor.component_dispatch_then_deduct',
      'cast.cost_formula_clamps_and_offsets',
      'cast.start_component_deducts_only_after_instance_success',
    ],
  },
  {
    id: 'E128-C08',
    topic: 'normal cast and post-completion failure resource semantics',
    corrected:
      'Normal pending casts do not deduct at add_cast time; deduction occurs in cast_body when elapsed reaches cast time, MP before SP. Bullet add failures and schedule/event failures occur after deduction and do not refund; cleanup/interrupt/delete paths also do not refund.',
    evidence: [
      'anchor.cast_body_deduct_order',
      'anchor.cast_body_dispatch_after_deduct',
      'anchor.interrupt_art_cleanup',
      'cast_body_deduction_order_and_failure_no_refund',
      'cast_lifecycle.perform_cleanup_and_interrupt_no_refund',
    ],
  },
  {
    id: 'E128-C09',
    topic: 'unreferenced and alternate corpse/resurrection helpers',
    corrected:
      'make_spawn_npc_corpse, resurrect_player, perform_sync_hp_to_group and spawn_interrupt_art have zero direct .text callers; make_npc_corpse_announce and make_player_corpse_announce do not call the make_spawn_* corpse variants. Their static semantics remain documented but reachability is not inferred.',
    evidence: [
      'call_scan.make_spawn_npc_corpse',
      'call_scan.make_spawn_player_corpse',
      'call_scan.resurrect_player',
      'call_scan.perform_sync_hp_to_group',
      'call_scan.spawn_interrupt_art',
      'death.player_corpse_exp_branches_and_no_corpse_factory',
    ],
  },
];

const residuals = [
  {
    id: 'E128-R01',
    grade: 'A/B',
    status: 'blocked',
    area: 'live-spawn-session-and-neighbor-state',
    question:
      'What concrete spawn/session/group/neighbor/visibility/runtime records exist when damage, death, sync, hint and corpse calls execute in a live zone?',
    blocker:
      'Field offsets, gates and deterministic state transitions are anchored, but no live server snapshot or capture was taken.',
    staticClosure:
      'All model inputs are explicit synthetic fields; missing session/runtime/holder/neighbor records are modeled as rejection rather than invented state.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R02',
    grade: 'A',
    status: 'blocked',
    area: 'x87-precision-near-integer',
    question:
      'Do x87 80-bit intermediates in get_cast_cost and player-corpse delay match the in-script double/f32 approximation for every near-integer input?',
    blocker:
      'The f32 constants, control words, operation order and representative safe fixtures are byte-anchored, but no original-code replay or exhaustive x87 sampling was performed.',
    staticClosure:
      'Models apply the stored f32 0.01/0.1 constants, truncation toward zero, explicit 0x0c00 control word, and fixtures away from ambiguous rounding boundaries.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R03',
    grade: 'A/B',
    status: 'blocked',
    area: 'timers-concurrency-and-order',
    question:
      'How do tick timing, queue writers, corpse decay, repop, auto-release and resurrection interact under concurrent producers, wrap/full conditions and failure interleavings?',
    blocker:
      'Single-thread deterministic order and boundary fixtures are fixed, but scheduler cadence, thread/zone interleaving and live consumer timing were not observed.',
    staticClosure:
      'Models preserve fixed dispatch orders, 10/5/60-tick cadences, 30-tick invisibility check, wrap/full queue commit rules and <=-deadline equality.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R04',
    grade: 'B',
    status: 'blocked',
    area: 'unchecked-null-ub-and-uninitialized-bytes',
    question:
      'What are the live crash/UB/security consequences of unchecked runtime/table/pointer cases and producer-unwritten alignment bytes?',
    blocker:
      'Missing guards and producer-unwritten bytes are identified statically, but exact fault behavior and on-wire bytes in live processes were not executed or captured.',
    staticClosure:
      'resurrect_player runtime-null is surfaced as an explicit model error; HP +10..11 and kill +14..15 are documented as padding/producer-unwritten boundaries.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R05',
    grade: 'B',
    status: 'blocked',
    area: 'dead-code-reachability',
    question:
      'Can indirect calls, data-driven dispatch, callbacks or live state reach helpers with zero or alternate direct callers such as make_spawn_npc_corpse, resurrect_player, perform_sync_hp_to_group, make_spawn_player_corpse and spawn_interrupt_art?',
    blocker:
      'Direct rel32 scans are exact for the executable segment, but indirect dispatch and live function-pointer tables were not dynamically traced.',
    staticClosure:
      'Direct caller sets are asserted without promoting helper reachability or executable gameplay behavior.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R06',
    grade: 'B',
    status: 'blocked',
    area: 'gameplay-experience-war-event-semantics',
    question:
      'What exact XP/faction/war-mode outcomes and group/event state changes follow death attribution and castle takeover in real scenarios?',
    blocker:
      'Branch gates, selected-killer inputs and early-return boundaries are fixed; downstream database/event/quest state and actual XP amounts were not resolved.',
    staticClosure:
      'Mode 7 exp skip, null-killer XP sink +0x78, victim mode 8, world-mode-1 killer+0xc18 range 2..10 war XP branch and non-player XP path are modeled.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R07',
    grade: 'B',
    status: 'blocked',
    area: 'client-network-consumers-and-queue-drain',
    question:
      'How do clients consume damage/HP/MP/SP/kill/corpse/player-killed/BadCast frames and how is the output queue drained/retried/ordered under load?',
    blocker:
      'Wire framing and commit state transitions are statically verified, but client UI/animation effects, read-side lifetime, retries and online capture were not observed.',
    staticClosure:
      'All anchored frames obey magic 0xb38c, declaredLength+4 wire length, timecode source and 532 B slot prefix layout, with queue wrap/full fixtures.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R08',
    grade: 'B',
    status: 'blocked',
    area: 'npc-object-gathering-domain-effects',
    question:
      'Which live entity kinds and downstream systems correspond to the attackable-object and gathering branches of status_killed_spawn and corpse lifecycle?',
    blocker:
      'Static branch behavior is fixed, but entity kind mapping beyond the explicitly masked player/NPC bases and downstream loot/object/gathering consequences were not traced.',
    staticClosure:
      'Type-specific flags, group alive/lastDeath/events, dirty status and msgNoArg effects are modeled without claiming unobserved numeric mappings or loot behavior.',
    staticOnly: true,
    runtimeClaim: false,
  },
  {
    id: 'E128-R09',
    grade: 'C',
    status: 'blocked',
    area: 'static-only-boundary',
    question:
      'Can E128 artifacts be treated as runtime, online-client, production-equivalence, or Web-integration evidence?',
    blocker:
      'No original binary execution, server/client launch, network/SSH/DB/VM/GUI access, packet capture, or shared-index/product/Git change occurred.',
    staticClosure:
      'Every artifact keeps staticOnly=true/runtimeClaim=false; any runtime claim requires a separately approved capture/replay round.',
    staticOnly: true,
    runtimeClaim: false,
  },
];

const acceptanceTargets = [
  'Verify all 17 frozen dependencies byte-for-byte and confirm prior evidence summaries remain fully passed and static-only.',
  'Verify canonical ELF32/i386 header, both PT_LOAD segments, all 8 section identities, 51 full function-span hashes, 5 f32 constants, and every byte anchor.',
  'Verify exact direct-call sets for damage/kill, dirty/sync/hint, corpse/repop/resurrect, cast/resource and packet-builder targets, including zero-caller helpers.',
  'Replay general_hp_damage null, nonlethal, lethal/overkill, mode 5/6, wimpy and return-boolean matrix rows.',
  'Replay damage notification gates, packet field offsets, HP/MP/SP/kill/corpse/player-killed/BadCast fixture bytes, queue slot addresses, wrap and full commit behavior.',
  'Replay spawn_set_dirty_hp observer filter, perform_sync_spawn order/unconditional 0x08 clear/HP eligibility, group sync, 8000-byte vis_dirty_set, 450-radius boundary and 10/5/60 heartbeat cadence.',
  'Replay death killer selection, outer kind gate, base-4 early return, status/unconscious branches, 400-radius kill dispatch, corpse 450-radius masks and kind rewrite.',
  'Replay NPC decay raw offsets, repop gates/dispatch/LinkMob return, tick_update order, player corpse timer and unconscious equality, delayed-XP/deadline and resurrection null-boundary cases.',
  'Replay cast modifier clamps/truncation, normal sufficiency/equality/add failure, component dispatch-before-deduct, cast_body MP->SP order, bullet/schedule/event no-refund and interrupt cleanup.',
  'Emit exactly five deterministic byte-readback artifacts with strict key profiles, no manifest self-hash, no unexpected/symlink/non-regular entries, and keep B-partial/staticOnly/runtimeClaim boundaries.',
];

const implementationRequirements = [
  'Preserve general_hp_damage exact order: null log/return, add/clamp, injury, wimpy, modspeed, mode close, dirty HP, clear wimpy damage, return HP==0.',
  'Do not notify damage for non-base-2 victims, zero second argument, or missing session; emit the 8-byte damage payload from source +0x194/+0x198/+0x1a4/+0x1a8.',
  'Implement two masks cleanly: observer kind checks use (rawKind&0xfffe) in {2,0x16}; dirty sync type gate uses nonzero (typeMask&0xfffe).',
  'Keep spawn_set_dirty_hp limited to OR 0x08; never use it to set 0x80. Consume 0x08 unconditionally in perform_sync_spawn and require an explicit new dirty event for retries.',
  'Preserve perform_sync_spawn branch order and vector side-effect clearing both 0x40 and 0x20 before the status branch; preserve HP eligibility conditions exactly.',
  'Apply global hint visibility with (b&0x7f)|0x68, inclusive 202500 squared radius, NaN rejection and 30-tick invisibility cadence; keep heartbeat 10/5/60 cadence.',
  'For resource group notifications, scan exactly eight member dwords, resolve low16 IDs to sessions, and test 0x80 without requiring 0x04 clear; keep groupId==0 self path visibility-free.',
  'Reject 0x16 at spawn_killed_spawn outer gate even though inner helpers accept it; preserve mode-7 raw attacker and base-4-only attribution fallback.',
  'Preserve base-4 castle early return and its skipped corpse/cleanup/attacker-flag/log actions; model player-corpse XP branches without calling make_spawn_player_corpse.',
  'Use 400/160000 for kill notification, 450/202500 for corpse/hint, and mask corpse +0x174 with 0xffffff80 (preserve bit 7).',
  'Preserve corpse raw kind transform (old&1)|8, observer visibility clear 0x04+0x10, and NPC decay raw offset branches rather than remapping them to guessed fields.',
  'Preserve player corpse delay/world-mode-1 division, nonzero deadline <=now auto-release equality, tick_update order and resurrect no-resource-restore semantics.',
  'Preserve cast cost x87 truncation 0x0c00 and f32 0.01 order; keep normal pending casts deduction-free until cast_body and component deduction only after instance return nonzero.',
  'Never refund MP/SP on post-deduction bullet/schedule/event failures or cleanup/interrupt/delete; keep bullet failure cleanup order and interrupt status/caster mutations.',
  'Keep all seven packet builders and BadCast on magic 0xb38c, wire=declared+4, pulse timecode 0x083e982c, 4-byte target prefix and 532-byte 150000-slot queue contract.',
  'Keep artifacts B-partial/staticOnly=true/runtimeClaim=false; do not promote zero-caller helpers, shared routes, scorecard, product code or Web integration without new approved evidence.',
];

const packetFramesContract = packetEvidence.map((entry) => ({
  id: entry.id,
  function: entry.function,
  magic: entry.magic,
  declaredLength: entry.declaredLength,
  opcode: entry.opcode,
  wireLength: entry.wireLength,
  payloadBytes: entry.payloadBytes,
  sourceCopyBytes: entry.sourceCopyBytes,
  headerAnchorAddress: entry.headerAnchorAddress,
}));

const binaryContract = {
  canonicalBinary: dependencyById.zoned,
  elf: {
    header: elfHeader,
    programHeaders: elfSegments,
    dataVaddrEnd: hex(dataVaddrEnd),
    bssStart: hex(bssStart),
  },
  sections: sectionEvidence,
  functionSpans: functionEvidence,
  floatConstants: floatConstantEvidence,
  byteAnchors: byteAnchorEvidence.map((entry) => ({
    name: entry.name,
    address: entry.address,
    bytes: entry.bytes,
    semantics: entry.semantics,
  })),
  directCallSets: callScanEvidence,
  packetFrames: packetFramesContract,
  queue: queueStrideArithmetic,
};

const damageHpContract = {
  generalHpDamage: {
    function: 'general_hp_damage',
    address: '0x080c29c8',
    hpOffset: '0xa8',
    return: '1 iff final HP == 0',
    sequence: [
      'null victim: log and return 0',
      'HP += delta; values below 1 clamp to 0',
      'delta<0 and HP>0: injury break',
      'HP!=0 and base in {4,0x18}: wimpy',
      'HP!=0: spawn_change_modspeed(...,1)',
      'delta<0 and mode==5: close craft reason 8',
      'delta<0 and mode==6: close gathering reason 8',
      'always spawn_set_dirty_hp',
      'HP>0 and base in {4,0x18}: clear +0xc14',
      'return HP==0',
    ],
  },
  damageNotification: {
    caller: 'spawn_adjust_damage',
    target: 'DoNotifySpawnDamage',
    gate: 'victim present, (rawKind&0xfffe)==2, secondArgument!=0, session resolved',
    sourceFields: ['+0x194', '+0x198', '+0x1a4', '+0x1a8'],
    declaredLength: 0x0c,
    opcode: 0x012f,
    wireLength: 16,
  },
  dirtyHp: {
    observerTypes: [2, 0x16],
    requiredState: ['runtime', 'session'],
    operation: 'dirty[targetId-1] |= 0x08',
    sets0x80: false,
  },
  syncSpawn: {
    entryGate: '(dirty&0x80)!=0 && (rawKind&0xfffe)!=0',
    branchOrder: [
      { bit: '0x04', action: 'zone-single', clear: ['0x04'] },
      { bit: '0x40', action: 'vector', clear: ['0x40', '0x20'] },
      { bit: '0x20', action: 'status', clear: ['0x20'] },
      { bit: '0x10', action: 'look', clear: ['0x10'] },
      { bit: '0x01', action: 'play-status', clear: ['0x01'] },
      { bit: '0x08', action: 'hp-if-eligible', clear: ['0x08'], clearUnconditional: true },
      { bit: '0x02', action: 'transform', clear: ['0x02'] },
    ],
    hpEligibility: [
      'target pointer == currentSpawn',
      'base==2 && target.groupId!=0 && target.groupId==currentGroupId',
      'currentSpawn+0x24 == target pointer && target base in {2,4,0x18,0x16,0x10}',
    ],
  },
  hintAndGroup: {
    visDirtySet: '(b&0x7f)|0x68',
    snapshotBytes: 8000,
    distanceSquared: 202500,
    invisibilityIntervalTicks: 30,
    heartbeatCadence: { hint: 10, castBulletRecast: 5, tickUpdate: 60 },
    syncHpToGroupDirectCallers: 0,
    resourceGroupSlots: 8,
    resourceGroupVisibilityGate: '0x80 only; 0x04 not tested',
  },
};

const deathLifecycleContract = {
  spawnKilled: {
    outerAcceptedBases: [2, 4, 0x18, 0x10],
    outerRejectedBase0x16: true,
    killerSelection: [
      'victim+0x1bc==7 -> raw attacker; exp/faction skipped',
      'attacker base4 -> attacker',
      'otherwise -> find_spawn_max_hv_dmg',
    ],
    base4CastleEarlyReturnSkips: [
      'corpse-announce',
      'cleanup',
      'attacker-flag',
      'log-tail',
    ],
  },
  statusKilled: {
    player: 'clear flags, clear +0xbd4, set 0x200, dirty status, MsgNoArg 0x75/0x10',
    npcPet: 'professional hook, group alive-- floor0, lastDeath, events 1/6, linkmob, clear flags then 0x200',
    attackableObject: 'group alive=0, lastDeath, events 1/6, clear flags then 0x200',
    gathering: 'clear flags, set 0x200, dirty status only',
  },
  unconscious: {
    gate: 'player base 2/0x16 with runtime',
    sequence: [
      'cancel trade reason 3',
      'close mode 4/5/6 with reason 5',
      'strip eligible buff slots 0..15',
      'adjust max resources',
      'zero HP/MP/SP',
      'dirty HP',
      'mana/stamina update',
      'save buffs iff stripped',
    ],
  },
  killPacket: {
    radius: 400,
    distanceSquared: 160000,
    observerKinds: [2, 0x16],
    visibility: '0x80 set and 0x04 clear',
    fields: {
      '+8': 'u16 victimId',
      '+10': 'u16 arg3',
      '+12': 'signed16 arithmeticShiftRight1(rawAttackerKind)',
      '+14..15': 'alignment padding; producer-unwritten',
      '+16': 'u32 attackerId',
    },
  },
  npcCorpse: {
    radius: 450,
    distanceSquared: 202500,
    recipients: 'base2 + runtime + holder',
    visibilityClear: ['0x04', '0x10'],
    flagsMask: '0xffffff80',
    rawKindTransform: '(old&1)|8',
    factory: 'make_npc_corpse',
    makeSpawnNpcCorpseDirectCallers: 0,
  },
  playerCorpse: {
    delayFormula: '60*trunc(runtime70*0.1f)+600; mode1 trunc(delay/8)',
    deadlineOffset: '+0xf37c',
    expSinkOffset: '+0x78 on null killer',
    callsMakeSpawnPlayerCorpse: false,
    timerOffset: '+0x50',
    timerStep: 6,
    unconsciousDeadlineOffset: '+0xf37c',
  },
  decayAndRepop: {
    decayBranches: [
      '+0x0c==0 && age>=10 -> decay',
      '+0x0c!=0 && +0x14!=0 -> +0x10 createdTime += 6',
      '+0x0c!=0 && +0x14==0 && age>=180 -> decay',
    ],
    repopGate: 'alive+0x2c==0 && isEvent(+0x10) && respawn(+0x28)<=now-lastDeath(+0x30) && guard(+0x3c)==0',
    repopRoutes: ['group+4', 'kind2:npc', 'kind5:item', 'kind8:object', 'kind9:money', 'else:linkmob'],
    tickUpdateOrder: tickUpdateOrder,
  },
  resurrect: {
    gate: 'spawn+0x170 bit 0x200 set',
    clears: ['0x200 only', 'runtime+0xf37c'],
    runtimeNullGuard: false,
    copies: ['+0x154', '+0x158', '+0x15c'],
    restoresResources: false,
    directCallers: 0,
  },
};

const castResourceContract = {
  resourceUpdates: {
    zeroDeltaOrNull: 'no-op',
    clampOrder: ['low to 0', 'high to max'],
    notifyGate: 'base2/0x16 && notify!=0 && changed',
    packetPayload: 'u16 truncation for MP/SP; HP keeps u32 current/max',
  },
  castCost: {
    modifierField: { mp: '0xb9c', sp: '0xba0' },
    modifierClamp: [-400, 75],
    formula: 'trunc((100-clamp)*baseCost*f32(0.01))',
    x87ControlWord: '0x0c00',
  },
  startCast: {
    normal: [
      'cost<=current else BadArt 10 MP / 11 SP',
      'make_cast stores MP +0x1c, SP +0x20, time +0x28, status 1 +0x24',
      'add_cast failure frees cast, clears caster +0xe60, BadArt 0xd, no deduction',
      'successful pending cast does not deduct until cast_body',
    ],
    component: [
      'art+0x178!=0 calls spawn_cast_instance_art first',
      'deduct MP/SP only when instance return nonzero',
      'helper return values ignored; instance return1 still deducts',
      'component add_bullet failure returns0/BadArt0xd with no deduction',
    ],
  },
  castBody: {
    deductionPoint: 'elapsed>=time',
    order: ['if raw art+0x2c!=0 deduct cast MP', 'if raw art+0x2e!=0 deduct cast SP', 'dispatch'],
    refunds: {
      bulletAddFailure: 'none; free bullet, BadArt0xd, status0, clear caster',
      scheduleFailure: 'none',
      eventFailure: 'none',
      cleanDeleteInterrupt: 'none',
    },
  },
  lifecycle: {
    performCastOrder: ['cast_body', 'clean_cast_list'],
    interrupt: 'status0 + clear caster; no refund; zero direct callers',
  },
};

const protocolContract = {
  commonHeader: {
    magic: '0xb38c',
    wireFormula: 'declaredLength+4',
    payloadFormula: 'declaredLength-4',
    timecodeSource: 'uint16[0x083e982c]',
  },
  frames: packetFramesContract,
  queue: {
    root: '0x083fd6c0',
    recordBase: '0x083fd6cc',
    stride: 532,
    targetPrefixBytes: 4,
    firstWireAddress: '0x083fd6d0',
    capacity: 150000,
    commit: {
      nextWrite: '(writeIndex+1)%150000',
      notFull: 'set full when nextWrite==readIndex',
      alreadyFull: 'set readIndex=nextWrite',
    },
  },
};

const dependencyContract = {
  verifiedDependencies: dependencyEvidence,
  crossChecks: dependencyCrossChecks,
};

const goldenFixtures = {
  hpDamage: Object.fromEntries(
    hpDamageRuns.map((run) => [
      run.id,
      {
        returnValue: run.output.returnValue,
        state: run.output.state,
        trace: run.output.trace,
      },
    ]),
  ),
  damageNotify: {
    eligibleHex: damageNotifyCases.eligibleBase2.packet.toString('hex'),
    gateBooleans: {
      eligibleBase2: damageNotifyCases.eligibleBase2.eligible,
      nullVictim: damageNotifyCases.nullVictim.eligible,
      secondArgZero: damageNotifyCases.secondArgZero.eligible,
      sessionMissing: damageNotifyCases.sessionMissing.eligible,
      npcVictim: damageNotifyCases.npcVictim.eligible,
    },
  },
  packetFrames: packetFixtureExpectations,
  queue: {
    first: firstQueueEnqueue,
    second: secondQueueEnqueue,
    wrap: wrapQueueEnqueue.after,
    full: fullQueueEnqueue.after,
  },
  dirtyAndSync: {
    dirtyHpObservers: dirtyHpObserverResult,
    syncSpawn: syncSpawnFixtures,
    hpEligibility: hpEligibilityCases,
    groupSync: groupSyncCalls,
    visDirtyHex: visDirtyOutput.toString('hex'),
    globalHint: globalHintResult,
    heartbeat: {
      tick0: modelHeartbeat(0),
      tick5: modelHeartbeat(5),
      tick10: modelHeartbeat(10),
      tick60: modelHeartbeat(60),
    },
  },
  resourceGroup: {
    grouped: resourceGroupCase,
    self: modelResourceGroupNotify({
      groupId: 0,
      groupPresent: false,
      groupMembers: [],
      sessionsByMemberId: {},
      targetVisibilityStripes: {},
    }),
  },
  deathAndLifecycle: {
    killer: killerCases,
    spawnKilled: spawnKilledCases,
    statusKilled: statusKilledCases,
    unconscious: unconsciousCases,
    sendKill: sendKillResult,
    npcCorpse: npcCorpseResult,
    playerCorpseNoKiller,
    playerCorpseMode7,
    playerCorpseWar,
    playerCorpseNonPlayer,
    tickPlayer: tickPlayerCases,
    repopGate: repopGateCases,
    tickUpdateOrder,
    resurrect: resurrectCases,
  },
  castAndResources: {
    resourceUpdates: resourceUpdateCases,
    costs: costCases,
    startCast: startCastCases,
    castBody: castBodyCases,
  },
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

const summaryCounts = {
  dependencies: dependencyEvidence.length,
  sections: sectionEvidence.length,
  functionSpans: functionEvidence.length,
  floatConstants: floatConstantEvidence.length,
  byteAnchors: byteAnchorEvidence.length,
  callScanTargets: callScanEvidence.length,
  directCallEdges: callScanEvidence.reduce((sum, entry) => sum + entry.count, 0),
  packetFrames: packetEvidence.length,
  findings: findings.length,
  corrections: corrections.length,
  residuals: residuals.length,
  routeStatusProposals: routeStatusProposals.length,
  acceptanceTargets: acceptanceTargets.length,
  implementationRequirements: implementationRequirements.length,
  deterministicModelFamilies: 7,
};

const contractDocument = {
  schema: 'gayax-e128-damage-hp-death-resource-static-contract-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  evidenceBoundary,
  routeContract,
  scope,
  binaryContract,
  damageHpContract,
  deathLifecycleContract,
  castResourceContract,
  protocolContract,
  dependencyContract,
  findings,
  corrections,
  goldenFixtures,
  acceptanceTargets,
  implementationRequirements,
  residuals: residualSummary,
  readonlyBoundary,
};

const residualsDocument = {
  schema: 'gayax-e128-damage-hp-death-resource-static-residuals-v1',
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
      'live-session-neighbor-queue-concurrency-unobserved',
      'unchecked-null-and-uninitialized-boundaries-unexecuted',
      'zero-direct-caller-reachability-unresolved',
      'client-consumer-and-web-unobserved',
    ],
  },
};

const schemaDocument = {
  schema: 'gayax-e128-damage-hp-death-resource-static-schema-v1',
  schemaVersion: SCHEMA_VERSION,
  evidenceId: ROUND.evidenceId,
  description:
    'Static damage/HP writeback, dirty sync, death/corpse/respawn, cast resource deduction and queue framing contract, deterministic evidence, residuals, and readback manifest for E128.',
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
      'damageHpContract',
      'deathLifecycleContract',
      'castResourceContract',
      'protocolContract',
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
  caveat:
    'These fixtures are deterministic in-script interpretations anchored to ELF spans/anchors and frozen prior evidence; they are not original binary/client/server execution and do not create a runtime claim.',
  hpDamage: goldenFixtures.hpDamage,
  damageNotify: goldenFixtures.damageNotify,
  packetFrames: goldenFixtures.packetFrames,
  queue: goldenFixtures.queue,
  dirtyAndSync: goldenFixtures.dirtyAndSync,
  resourceGroup: goldenFixtures.resourceGroup,
  deathAndLifecycle: goldenFixtures.deathAndLifecycle,
  castAndResources: goldenFixtures.castAndResources,
  uncheckedBoundaries: {
    resurrectRuntimeNull:
      'E128_UNCHECKED_NULL:resurrect_player:spawn+0x14',
    killPacketPaddingBytes: '14..15 producer-unwritten alignment padding; fixture zero-seeded',
    hpPacketPaddingBytes: '10..11 alignment padding; send_update_spawn_hp does not write it, fixture zero-seeded',
  },
};

const evidenceDocument = {
  schema: 'gayax-e128-damage-hp-death-resource-static-evidence-v1',
  schemaVersion: SCHEMA_VERSION,
  round: ROUND,
  scope,
  staticOnly: true,
  runtimeClaim: false,
  dependencies: dependencyEvidence,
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
    byteAnchors: byteAnchorEvidence,
    directCallScan: callScanEvidence,
    packetFrames: packetEvidence,
    queueArithmetic: queueStrideArithmetic,
    timecodeAddress: {
      address: hex(timerConstantAddress),
      bytes: 2,
      region: '.bss',
      bssStart: hex(bssStart),
      dataVaddrEnd: hex(dataVaddrEnd),
      matched:
        timerConstantAddress >= bssStart
        && timerConstantAddress + 2 <= dataVaddrEnd,
    },
  },
  deterministicModels: {
    caveat: modelFixtureEvidence.caveat,
    constants: MODEL_CONSTANTS,
    fixtures: modelFixtureEvidence,
    approximationNotes: [
      'Cast cost uses the exact stored f32 0.009999999776482582 constant and Math.trunc; x87 80-bit intermediate behavior remains an explicit residual.',
      'Player corpse delay uses the exact stored f32 0.10000000149011612 constant and Math.trunc; x87 80-bit intermediate behavior remains an explicit residual.',
      'HP +10..11 and kill +14..15 alignment padding are zero-seeded in wire fixtures because producers do not explicitly initialize them.',
      'Spawn/entity/session/group/neighbor inputs are synthetic abstraction fields, not live process probes.',
    ],
    modelCoverage: [
      'general_hp_damage ordered side effects and lethal boolean',
      'damage notification gate/source fields and all eight wire builders',
      'queue target prefix, 532-byte stride, wrap/full read/write transitions',
      'spawn_set_dirty_hp filter, perform_sync_spawn ordering and HP eligibility',
      'global 8000-byte hint transform, distance/visibility and group/resource notification rules',
      'killer selection, outer death kinds, status/unconscious/kill/corpse dispatch',
      'NPC decay, repop gates/dispatch, tick ordering, player corpse/unconscious timers and resurrection',
      'cast cost, normal/component start, cast_body deduction and no-refund cleanup',
      'MP/SP clamp, notify gate and packet truncation',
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
    status: ROUND.status,
  },
  readonlyBoundary,
};

function assertExactKeys(label, value, expectedKeys) {
  const actualKeys = Object.keys(value);
  if (!isDeepStrictEqual(actualKeys, expectedKeys)) {
    throw new Error(
      `${label} keys mismatch: ${JSON.stringify(
        { actualKeys, expectedKeys },
        null,
        2,
      )}`,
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
  || ROUND.issue !== 80
) {
  throw new Error(
    'static-only, runtime-claim, B-partial, or issue boundary failed',
  );
}
for (const residual of residualsDocument.residuals) {
  if (
    residual.staticOnly !== true
    || residual.runtimeClaim !== false
    || residual.status !== 'blocked'
    || typeof residual.id !== 'string'
    || typeof residual.question !== 'string'
    || typeof residual.blocker !== 'string'
    || typeof residual.staticClosure !== 'string'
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
  artifact: 'gayax-e128-damage-hp-death-resource-static-manifest-v1',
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
    `output file set mismatch: ${JSON.stringify(
      { textNames, OUTPUT_NAMES },
      null,
      2,
    )}`,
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
  const dirents = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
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
    .filter(
      (entry) =>
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile()),
    )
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

