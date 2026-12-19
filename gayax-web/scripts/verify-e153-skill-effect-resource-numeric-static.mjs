#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const WORK_ITEM = 'E153';
export const ISSUE = 127;
export const ROUND_INDEX = 128;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e153-skill-effect-resource-numeric-static.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e153-skill-effect-resource-numeric-static.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-128-RR-11-E153-技能效果分派伤害治疗与HP-MP-SP资源静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e153-skill-effect-resource-numeric-static',
);

export const ARTIFACT_NAMES = Object.freeze([
  'schema.json',
  'contract.json',
  'evidence.json',
  'residuals.json',
  'manifest.json',
]);
export const CONTENT_ARTIFACT_NAMES = Object.freeze(
  ARTIFACT_NAMES.filter((name) => name !== 'manifest.json'),
);

export const SCHEMA_DOCUMENT_SCHEMA =
  'gayax-e153-skill-effect-resource-numeric-static-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e153-skill-effect-resource-numeric-static-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e153-skill-effect-resource-numeric-static-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e153-skill-effect-resource-numeric-static-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e153-skill-effect-resource-numeric-static-manifest-v1';

const ZONED_PATH = path.join(
  os.tmpdir(),
  'gayax-re',
  'server',
  'home',
  'game',
  'newworld',
  'zoned',
  'zoned',
);

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    absolutePath: ZONED_PATH,
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  }),
  Object.freeze({
    id: 'art_frm',
    role: 'canonical-art-mysql-frm',
    logicalPath: 'gayax-web/imports/gayax-combat-art/source/Art.frm',
    bytes: 16_831,
    lines: 95,
    sha256:
      '98887c74727ef9526a6cda4c12d61d8d99ffc1d13cc5c334646eccc983b663b9',
  }),
  Object.freeze({
    id: 'art_myd',
    role: 'canonical-art-mysql-myd',
    logicalPath: 'gayax-web/imports/gayax-combat-art/source/Art.MYD',
    bytes: 2_426_736,
    lines: 2_981,
    sha256:
      'a024ac84d5bb547806aba9368d9deedbcddc72ced355be71ae9dadf4052c6389',
  }),
  Object.freeze({
    id: 'e99_script',
    role: 'frozen-e99-verifier',
    logicalPath: 'gayax-web/scripts/verify-skill-dat-contract.mjs',
    bytes: 159_325,
    lines: 4_140,
    sha256:
      '97387b1ee7cad9f2e809ae1ea1a0e9fdec5be6c6fa94ba73364ce7b7453d2b20',
  }),
  Object.freeze({
    id: 'e99_evidence',
    role: 'frozen-e99-skill-art-evidence',
    logicalPath: 'gayax-web/output/reverse-e99-skill-dat-contract/evidence.json',
    bytes: 504_475,
    lines: 14_818,
    sha256:
      '3c4467fe9dec4396f5d17b04cda59ded6b15155f78f97451c7b3c448a1e0a080',
  }),
  Object.freeze({
    id: 'e99_report',
    role: 'frozen-e99-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-48-RR-10-skill-dat与主被动技能合同逆向.md',
    bytes: 36_170,
    lines: 403,
    sha256:
      '3a202c7d16dd1993ffda86b148dfe8879e7202d08d1bbdf7eba9914023c80604',
  }),
  Object.freeze({
    id: 'e109_script',
    role: 'frozen-e109-verifier',
    logicalPath: 'gayax-web/scripts/verify-state-refresh-handlers-contract.mjs',
    bytes: 145_797,
    lines: 4_120,
    sha256:
      'bf833e7669c00f44ef5ad834abd4c22fa5aeb6b002fab9c48a71d3b4169858ea',
  }),
  Object.freeze({
    id: 'e109_evidence',
    role: 'frozen-e109-refresh-evidence',
    logicalPath:
      'gayax-web/output/reverse-e109-state-refresh-handlers/evidence.json',
    bytes: 290_770,
    lines: 9_967,
    sha256:
      'fd4274fb32b90fe483a5631093ec0b4ea3bcdd0040c0f0f8b70b31ce7b52b63f',
  }),
  Object.freeze({
    id: 'e109_report',
    role: 'frozen-e109-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-57-RR-16-U04-U02-U05-E109-状态刷新与拾取handler静态合同逆向.md',
    bytes: 32_379,
    lines: 465,
    sha256:
      '9a460794d294c93f90a11dc4785b2b2cb6a00fdcfc7c7865588f461907d124f2',
  }),
  Object.freeze({
    id: 'e120_script',
    role: 'frozen-e120-verifier',
    logicalPath: 'gayax-web/scripts/verify-e120-weapon-skill-damage-static.mjs',
    bytes: 172_940,
    lines: 4_700,
    sha256:
      '56352b89c6a44eeca763d47d16610538bdf98a7e0474d0ce8b1379bcbdd83615',
  }),
  Object.freeze({
    id: 'e120_evidence',
    role: 'frozen-e120-weapon-skill-evidence',
    logicalPath:
      'gayax-web/output/reverse-e120-weapon-skill-damage-static/evidence.json',
    bytes: 275_887,
    lines: 9_427,
    sha256:
      'c4fa5a56c0f663b31a59af6e2d73087b3966da4af814f63783881e2f8425f8bb',
  }),
  Object.freeze({
    id: 'e120_report',
    role: 'frozen-e120-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-72-RR-09-RR-11-E120-武器伤害造数武器技能与非零craft双持编排静态闭环.md',
    bytes: 18_202,
    lines: 206,
    sha256:
      '249b5096e335660b6ff8c86991a1a039c37f78aed15d5ea8a42ee36c8e2c6dde',
  }),
  Object.freeze({
    id: 'e125_script',
    role: 'frozen-e125-verifier',
    logicalPath: 'gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs',
    bytes: 193_181,
    lines: 5_586,
    sha256:
      '224f8838ecd35dbc551515e6505ed24fbd4368922a8cdddd30984f7f8545e861',
  }),
  Object.freeze({
    id: 'e125_evidence',
    role: 'frozen-e125-cast-evidence',
    logicalPath:
      'gayax-web/output/reverse-e125-spawn-battle-cast-static/evidence.json',
    bytes: 306_572,
    lines: 10_057,
    sha256:
      '6a0f527e1e07ebce4bf0c4d8f31f8ce9db8224cabaacba60fd44033e971d24cc',
  }),
  Object.freeze({
    id: 'e125_report',
    role: 'frozen-e125-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-79-RR-11-E125-spawn_battle_cast与BadCast清理静态闭环.md',
    bytes: 18_105,
    lines: 198,
    sha256:
      '92b3a4dc3aec5af8480de52ea2c06f27177e711066761feeec882db2a7a71f9c',
  }),
  Object.freeze({
    id: 'e128_script',
    role: 'frozen-e128-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs',
    bytes: 213_994,
    lines: 6_269,
    sha256:
      'e43adf7b8116c0826d9b4363a167021759a9f3bd8b8da97983c4c3b270d5e4f7',
  }),
  Object.freeze({
    id: 'e128_evidence',
    role: 'frozen-e128-damage-resource-evidence',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/evidence.json',
    bytes: 338_828,
    lines: 10_518,
    sha256:
      'a45064c870c9f2d693d45b5e5b9445c69fab2857198b49b2ea34b53cf92ae58e',
  }),
  Object.freeze({
    id: 'e128_report',
    role: 'frozen-e128-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-82-RR-11-E128-伤害回写HP死亡尸体重生与技能资源扣除静态闭环.md',
    bytes: 28_404,
    lines: 248,
    sha256:
      '70f6fe76cd58556682721c6598346d824c355c7e95c8b9f58979f76d7b42e1d6',
  }),
]);

const ELF_BASE = 0x08048000;
const WS = Object.freeze(/\s/);
const F32_002 = Math.fround(0.02);
const F32_001 = Math.fround(0.01);
const F32_05 = Math.fround(0.5);
const F32_100 = Math.fround(100);
const F64_001 = 0.01;
const F64_05 = 0.5;
const F64_04 = 0.4;
const MASK16 = 0xffff;

export const FUNCTION_SPECS = Object.freeze([
  ['do_direct_effect', '080eeab0', 1296, 1296, 'c84fde9c54cc1999e3689a5ee776c6693f925888daa354f6e76a8826ce360149', 'c84fde9c54cc1999e3689a5ee776c6693f925888daa354f6e76a8826ce360149'],
  ['do_buff_effect', '0810ade8', 2171, 2172, 'f04b301f1dd08d9355af69479f85c0ab8542be4ecbbfcdecc844f9b2666fb2cf', 'eab24bad60734d309e0a7ec9b6923a0f086cdae47607a4619e2074757d0f0175'],
  ['do_debuff_effect', '0810d4a8', 1363, 1364, '4af209d225d8a742b7518bf512bea09ec6aed0387238d51899ebaa328f5b4bfb', 'dfa68d5f8186c51c59cf74370c6a1d52cf423648f5d75511eb2fc3fc57f55f63'],
  ['do_passive_effect', '081116a4', 806, 808, '3485e8971a2b7af059f85d3774011e23d172da9c117deb5b606c2fc6b28b2983', 'ebb3cdbe9c93eb711f46eacd8cb3b0b29d8f8eab316bb7db8390b04eafece860'],
  ['do_depassive_effect', '08112548', 519, 524, '7d3b52606091e6a27d2a5ca2cdfca51d83d22255e392993490490e7597cbebde', 'cc0d58206b36d4e3de2f4e7043a75065c466f6dc41305a6a43d59556468829ab'],
  ['calc_general_resistance', '080e85ac', 609, 612, '6fd8cfff3ee7289c3683d33c26ff338c6b0d78c590c3c55b41b4953b0d3c07ff', '80676890bdde462d3cffe014060214fd290280dbceb5c1b992b079cd204ff598'],
  ['calc_general_dotpoint', '080e8810', 347, 348, '226f82a3fe64c44d9e02922df64bfebdb7358f16cfaaaf13df8e9a9221ef1afe', '800881b60bba1898b29cdc3895702035b2cebe175fb485c79cbe46c1c01e3d77'],
  ['calc_general_hitpoint', '080e896c', 347, 348, '53613ef1f26c52f4deb12e2134409b2d33ff4ae2c06d7cc6ad06affa247f8da6', 'c33f6f5da5e85c875f9723fc0d1ebd6ee44946c3bd25efb00ac1dceb1e73618f'],
  ['calc_general_random', '080e8ac8', 323, 324, 'ee343ccb0a7d5b78edf5518f3c311f10c62d6efafff8c4ef405070abc5c72a86', '980b81dda6f00b68a70cc8caaa8fc986418c462119fb8e57203a5997d6d61b95'],
  ['calc_general_nonrandom', '080e8c0c', 251, 252, 'c7c9dea39c429af4e541a737c225b4cbb0a9194f3ad9783151c10b8d3143752b', '69f03ccf084c5bd2d2f0daeafad17df66d310b6d831e494d687cbedb5505d60a'],
  ['calc_common_art_fixed_value', '080e8d08', 205, 208, '407b236f0080a41f2fdfefa02c2dd76ddebc927f84bf2e284d75570cb0307ab9', '95d8e347d1f30b7ea52772b9fbfcb7cea4a16260d3878fb53d9eceeddada47d3'],
  ['calc_dd_counter_resist', '080e914c', 119, 120, '278734a45891c7fc9a335dcf815521f04c35e2812ebee1889adaa943a0792a4a', '2ed9b53f44413486b5f472b10c88b1912441569f9d20abb2f1c6efd48952d3e2'],
  ['calc_resist_dice_roll', '080e91c4', 90, 92, '7850b790d2138d74bc4183c5b479477d5b4814b33bf2b8f7e57d65b0ed0398db', '2e1f7a4c48803e42ea5a9083e765abee9a8609a77938eaf232b2fa84f559d0ae'],
  ['get_resist_dice', '080e8448', 231, 232, '26699580f92827d6d83f749a8c4c1af4267521652493301f22e40d00aef6a03e', 'fa0d6f586c9c6ad71ccb4f6c30b295c900602d7c294e37ff125e312c00577ab0'],
  ['get_spawn_resistvalue', '0808ae9c', 119, 120, '57bfea598fd90f2ca078c34d9c68059f004e2db0b2c4f5dc60527171a87523ca', '2e962177c83cfe1d16a2273b70cfd546c3f4c37769f343e103f1ba6c226d1a91'],
  ['get_spawn_resist_mod', '080e8530', 123, 124, '39000b511d7e26fbcf41a024f01b3bbfbc9e02f00b1c77387d78e647222060c4', 'b2991b821e76b640bf5282d63e7770247feee0ca12d72ef9fe2fae6e483a66dc'],
  ['cast_art', '0809fc54', 1665, 1668, '98e243d39bac5144e7c93b6e69d82c0772948d992ef1e1c9381d390d71cf4906', 'b47212808f537f6a9d22a486d8482ad5e5ba3c556e4f70a373f0e6fa635bc761'],
  ['passive_cast_art', '080a02d8', 327, 328, '684283de844fa32f399e4755c35b1ffee84f059f25149ce4db7bca4cb0859cab', '26d6131eb01d06da32c26ce0c9085bcf6303b2da02162416cb6ed2f15b92a3c1'],
  ['spawn_debuff', '080a0558', 233, 236, '9388be8d810c87bcb3e54e51d43e91a942de7b32c6a2baff053ef641cd144fc5', '81b3e7035ae219c4dbaa2e7b65b77a8d58cfc55e09d55fae0d1681e02e5f54f6'],
  ['spawn_depassive', '080a0644', 265, 268, 'fa364d35b356fbd2e439ae64c1025ff288464fa89dd5915a197ffacb7379749a', 'c264c9437983f17893cf83f3436bc510ce933295bc96f7e3211f51beb45a82c1'],
  ['get_standard_hate_value', '08094034', 75, 76, 'd98262e0f3d2983a10a06169347c847690ce144de952997b6c447f4b23180348', 'bb9f8ba6b6498a13a6ac3262818d5ab47b0938778f3ab84819e7f2940a649a85'],
  ['do_direct_effect_healdmg', '080e9220', 1207, 1208, '76bf59794d4e4fa657f8f13571d8e4c0421e69586a6dc1be895008bc5b964e5f', '8e4bb9b3f5b49da5fafb1bfc0afc7da9c773896009ce6bbe4315777f4f921124'],
  ['do_direct_effect_manaburn', '080e96d8', 401, 404, '079cc024fdbf2fb3612e8e40edd0470653b624048bc28f5d1cafc36a0c079683', '2e524ee0fa7fed13ceca85af0e50b89f24c8af87db6dff0870e793d5ff7560bf'],
  ['do_direct_effect_staminaburn', '080e986c', 401, 404, '9a3c5878b3448ac7a1986c888cbbee99476552ded8d9f39e964a9543ecde79e5', '8fa4e1d75f7968624c0956eb70eaa016045efc9b34355e030e4221010960fb25'],
  ['do_direct_effect_hpdrain', '080e9a00', 936, 936, 'c7d0c57b57c6d10b2669c0526f620a5a590849168b2bc7d88755feaf512cdd7c', 'c7d0c57b57c6d10b2669c0526f620a5a590849168b2bc7d88755feaf512cdd7c'],
  ['do_direct_effect_proc_hpdrain', '080ed9d0', 1084, 1084, '5a09dd0f53a1049bfca09fd0721388e38a79511049a98fc0b74a67fdf598368c', '5a09dd0f53a1049bfca09fd0721388e38a79511049a98fc0b74a67fdf598368c'],
  ['do_passive_effect_hp', '08110b2c', 384, 384, 'e5c516e62784bca44305add2f6af14d22738a5ea04cda924a74676b8b6f5e3f4', 'e5c516e62784bca44305add2f6af14d22738a5ea04cda924a74676b8b6f5e3f4'],
  ['do_passive_effect_strength', '0810f544', 574, 576, '953eed8cc032cbd82ba4aa964a6c70be83382afe9417d5392d9447bc8b05acf1', 'ba0e2fdca574a2432ce480e4efaaa2292b77c044894973aa23b5ea110e3f3874'],
  ['do_depassive_effect_hp', '08112048', 142, 144, '5b74bbee3d83c83cb591c9c045c138842092dc53ffef919b53468d1d0467d855', '007c148dd133da12be5600f0ad408eeb8a39da9800cef854086687085e55e0e4'],
  ['do_buff_effect_changeattackspeed', '08106454', 481, 484, '592cd9df21b9e67b6fca994c5ed64886131e6ba15000e21a641dd4fba59091fd', 'e7d687cc3bea2dcbd4c0dfed1b7af6d528edf1fb82719c8e04534384a8d791cb'],
  ['do_debuff_effect_changeattackspeed', '0810c3cc', 103, 104, '1852ffebae41ebaeb6d794b915fff49c4250c61109e62706747aa641bb3eb599', '0b427db1a72dd811d2e59960edf9407f2d4881f0be93d07868169d411a5fc496'],
  ['get_art_value_table_value', '081213f4', 69, 72, '1870f47d87c251e6c37bb18571867461ed8154f617670ee3f6772d763169f1c2', '30487f06f46a4761d3747e2956a639a20b1461ad32d862dd99faf7a4556f595b'],
  ['get_stats_bonus_table_value', '08120d34', 69, 72, 'ea8bf447ba7ff706533c91b92c89e419122b4dff42c221f1173b3a081b68c293', '572907c0bdb76bc4cfdfdb7ecae5914846d24bd46c134d4a619682f43958960b'],
  ['get_skill_bonus_table_value', '08121260', 69, 72, 'db3bc5f36270b5d90eacbec9288009fd2b0eedcdaa3d3afa646ef8a2668c6547', 'c4be1caa7f3b59ceca51acec7f68de0efc03a5e451ef93f2581e2c623d35b46f'],
  ['get_dd_abs_table_value', '0812143c', 66, 68, 'ccaf45e455490cbeca65fde529d237564ed127bcf6d5033cf76b8269532bd8fa', '6141a7241d66984cbef6e45dbbb5ebf713ddc998395e21ddaeac2ba1cecdcfbe'],
  ['get_dd_counter_resist_table_value', '08121eac', 63, 64, '7a3b5f8491bc363f336870bcf56c3c98235a76f24ad298bdb56037bd71d69096', '1c4b89ed2604301896dae449f9f5943d81d567732975347b9b4562dfe6a77665'],
  ['get_strength_table_value', '08121480', 66, 68, '83b50db33ad5c767f7418ec67f9110e6c60fe65de3ce6105674f87fd10de4cb8', '54b8c36a4d9d2fe218eff048f58cb0997eaecc3e9ce3e212ac0cc324ea41ff27'],
  ['get_strength_mod_table_value', '081214c4', 66, 68, 'bb4d591dd2b1cff8776c4d64dc3e9b1651e9df7082dc907ce519bd914fe2c9d7', '6f5e4abe66a844cf0f03e3d151d89817ad12da7ae54817da07567fe1f8dfe75f'],
  ['do_event_effect', '08113bec', 323, 324, '17c30960ac1c8ecb8be8b22fc2aff83f921ed9b5a8920436dbeafdb5798da06f', '955be9c613a9c704545090f42e9aa32940bb77d86739b9b4627a42f7da95000d'],
  ['spawn_mana_update', '080a5a04', 208, 208, '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081', '3aa20f563d0c7b333cd1eec9c01846cc9160c18e027a0c7f98470f565b1d5081'],
  ['spawn_stamina_update', '080a5934', 208, 208, 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b', 'f6f6c49cd450bdf2db7023b6f71b99a792588c3a1f1510b72f8db2adb4cbc12b'],
  ['spawn_adjust_cmaxhp', '0808e8e4', 148, 148, 'bad535d2e3b4c240877ad6282904d482f83d32a2b629ef74317db62684c12a9e', 'bad535d2e3b4c240877ad6282904d482f83d32a2b629ef74317db62684c12a9e'],
  ['spawn_set_dirty_hp', '080b48b4', 201, 204, '8fc4b9d7d89f035ed119f193baaea73f3aefdbe0b3558cd04ac7cec5fd57ac4d', '47066c54d6dca2a09bb8977871881b2a36eafe77e2287cd75af1231c1edd6431'],
  ['spawn_adjust_damage', '0808ed44', 864, 864, '29c923ad896dd1b6f7d5d4d8d4726a8f14bf220b744a4a437ae0623c4b564dbc', '29c923ad896dd1b6f7d5d4d8d4726a8f14bf220b744a4a437ae0623c4b564dbc'],
  ['spawn_change_modspeed', '080c20b8', 731, 732, 'd75629b20b0f69d14d980c029eb1357e47eb9f88f88d530b1ffc7316d16e5e24', 'cb32326084354cb33d845fba1bb6cbd92950c1bd86ea987980cb832c60f8f078'],
  ['send_spawn_update_basicstat', '08103554', 302, 304, 'ea448168e89bda8a5724b33a8c3fb98017a4f19db914d3dfacac9c63cc8a0ade', '54ed841e73245bd7a92417c6e5f77742004ef8bd5624caca21401f73b3f24b0f'],
].map(([name, address, stSize, span, sha256, spanSha256]) =>
  Object.freeze({ name, address, stSize, span, sha256, spanSha256 }),
));

const FUNCTION_BY_NAME = Object.freeze(
  Object.fromEntries(FUNCTION_SPECS.map((spec) => [spec.name, spec])),
);

export const CONSTANT_SPECS = Object.freeze([
  ['damage_factor_002_f32', '08156d24', 'f32', '0ad7a33c', Math.fround(0.02), 'resistance T multiplier and resist roll multiplier'],
  ['percentage_100_f32', '08156d28', 'f32', '0000c842', Math.fround(100), 'factor denominator'],
  ['percentage_001_f64', '08156d30', 'f64', '7b14ae47e17a843f', 0.01, 'success bonus scalar'],
  ['percentage_001_f32', '08156d38', 'f32', '0ad7233c', Math.fround(0.01), 'resistance base / dotpoint / general helper scalar'],
  ['half_f32', '08156d3c', 'f32', '0000003f', Math.fround(0.5), 'expected row conversion'],
  ['damage_factor_002_f32_b', '08156d50', 'f32', '0ad7a33c', Math.fround(0.02), 'general-random and resist-dice scalar'],
  ['percentage_001_f64_b', '08156db8', 'f64', '7b14ae47e17a843f', 0.01, 'dd-counter-resist scalar'],
  ['damage_factor_002_f32_c', '08156dc0', 'f32', '0ad7a33c', Math.fround(0.02), 'resist dice roll scalar'],
  ['percentage_001_f32_b', '08156ed0', 'f32', '0ad7233c', Math.fround(0.01), 'shared generic scalar'],
  ['hate_power_factor_07_f64', '08156ed8', 'f64', '666666666666e63f', 0.7, 'hate multiplier constant'],
  ['standard_hate_04_f64', '0814d3f0', 'f64', '9a9999999999d93f', 0.4, 'standard hate post scalar'],
  ['half_f64', '08156fd0', 'f64', '000000000000e03f', 0.5, 'burn hate post scalar'],
  ['half_f64_b', '081570d8', 'f64', '000000000000e03f', 0.5, 'shared half scalar'],
  ['percentage_001_f32_c', '081570e0', 'f32', '0ad7233c', Math.fround(0.01), 'hpdrain leech scalar'],
].map(([id, address, type, bytesHex, value, semantic]) =>
  Object.freeze({ id, address, type, bytesHex, value, semantic }),
));

export const TABLE_BASES = Object.freeze({
  art: 0x083bdbe0,
  statsBonus: 0x08374f80,
  skillBonus: 0x083b6f20,
  ddAbs: 0x083bebe0,
  ddCounterResist: 0x083d5320,
  strength: 0x083c0d20,
  strengthMod: 0x083c19a0,
});

export const ACCESSOR_SPECS = Object.freeze([
  Object.freeze({
    name: 'get_art_value_table_value',
    address: '081213f4',
    bounds: { argument: 'second', min: 1, max: 255 },
    formula: 'base + 4*first + 16*(clamp(second,1,255)-1)',
    baseAddress: '083bdbe0',
    baseSequence: 'b8e0db3b088b0402',
  }),
  Object.freeze({
    name: 'get_stats_bonus_table_value',
    address: '08120d34',
    bounds: { argument: 'second', min: 1, max: 255 },
    formula: 'base + 4*first + 128*(clamp(second,1,255)-1)',
    baseAddress: '08374f80',
    baseSequence: 'b8804f37088b0402',
  }),
  Object.freeze({
    name: 'get_skill_bonus_table_value',
    address: '08121260',
    bounds: { argument: 'second', min: 0, max: 33 },
    formula: 'base + 4*(first + 10*clamp(second,0,33))',
    baseAddress: '083b6f20',
    baseSequence: 'b8206f3b088b0402',
  }),
  Object.freeze({
    name: 'get_dd_abs_table_value',
    address: '0812143c',
    bounds: { argument: 'second', min: 0, max: 256 },
    formula: 'base + 4*(first + 8*clamp(second,0,256))',
    baseAddress: '083bebe0',
    baseSequence: 'b8e0eb3b088b0402',
  }),
  Object.freeze({
    name: 'get_dd_counter_resist_table_value',
    address: '08121eac',
    bounds: { argument: 'first', min: 1, max: 200 },
    formula: 'base + 4 + 8*(clamp(first,1,200)-1)',
    baseAddress: '083d5320',
    baseSequence: 'b820533d088b0402',
  }),
  Object.freeze({
    name: 'get_strength_table_value',
    address: '08121480',
    bounds: { argument: 'second', min: 1, max: 100 },
    formula: 'base + 4*first + 32*(clamp(second,1,100)-1)',
    baseAddress: '083c0d20',
    baseSequence: 'b8200d3c088b0402',
  }),
  Object.freeze({
    name: 'get_strength_mod_table_value',
    address: '081214c4',
    bounds: { argument: 'second', min: 0, max: 3 },
    formula: 'base + 4*first + 24*clamp(second,0,3)',
    baseAddress: '083c19a0',
    baseSequence: 'b8a0193c088b0402',
  }),
]);

export const DISPATCH_TABLE_SPECS = Object.freeze([
  Object.freeze({
    id: 'direct',
    wrapperName: 'do_direct_effect',
    wrapperAddress: '080eeab0',
    wrapperPrefix: '5589e583ec08e8e5aff5ff8b4d148b451889',
    tableAddress: '08158070',
    firstEffect: 1,
    entries: 150,
    defaultAddress: '080eefbe',
    defaultCount: 111,
    nonDefaultCount: 39,
    uniqueTargets: 40,
    uniqueHandlers: 39,
    rawSha256:
      '9fabd460da975892982e060169c540d3b0ce25e58bff5a632d3a5c52553eea1c',
    handlerPrefix: 'do_direct_effect_',
  }),
  Object.freeze({
    id: 'buff',
    wrapperName: 'do_buff_effect',
    wrapperAddress: '0810ade8',
    wrapperPrefix: '5589e583ec08e8adecf3ff8b4d148b451889',
    tableAddress: '0815da30',
    firstEffect: 2,
    entries: 155,
    defaultAddress: '0810b661',
    defaultCount: 96,
    nonDefaultCount: 59,
    uniqueTargets: 60,
    uniqueHandlers: 59,
    rawSha256:
      'd7c2afba9d3fd3ae7074ba8030b9207ef342dd79ba94bee1c68195dbb6fa2991',
    handlerPrefix: 'do_buff_effect_',
  }),
  Object.freeze({
    id: 'debuff',
    wrapperName: 'do_debuff_effect',
    wrapperAddress: '0810d4a8',
    wrapperPrefix: '5589e583ec08e8edc5f3ff8b450c83e80289',
    tableAddress: '0815e6d0',
    firstEffect: 2,
    entries: 155,
    defaultAddress: '0810d9f9',
    defaultCount: 99,
    nonDefaultCount: 56,
    uniqueTargets: 57,
    uniqueHandlers: 56,
    rawSha256:
      '379d709067e4cd97f8b73c50327dca3cfd7e8c37ad4939504271bdadb280b966',
    handlerPrefix: 'do_debuff_effect_',
  }),
  Object.freeze({
    id: 'passive',
    wrapperName: 'do_passive_effect',
    wrapperAddress: '081116a4',
    wrapperPrefix: '5589e583ec08e8f183f3ff8b45188845ff8b',
    tableAddress: '081600f0',
    firstEffect: 129,
    entries: 27,
    defaultAddress: '081119c8',
    defaultCount: 6,
    nonDefaultCount: 21,
    uniqueTargets: 22,
    uniqueHandlers: 21,
    rawSha256:
      '1ffefc64bfbe7dffea6443b79dd36f00c81029536816045ab46794b27eb2b575',
    handlerPrefix: 'do_passive_effect_',
  }),
  Object.freeze({
    id: 'depassive',
    wrapperName: 'do_depassive_effect',
    wrapperAddress: '08112548',
    wrapperPrefix: '5589e583ec08e84d75f3ff8b450c2d810000',
    tableAddress: '08160420',
    firstEffect: 129,
    entries: 27,
    defaultAddress: '0811274d',
    defaultCount: 6,
    nonDefaultCount: 21,
    uniqueTargets: 22,
    uniqueHandlers: 21,
    rawSha256:
      '8db04f031627fc7c43d1f26d853d7b34476c3c51e7300231041c583dca8e9ac6',
    handlerPrefix: 'do_depassive_effect_',
  }),
]);

export const WRAPPER_CALLER_SPECS = Object.freeze([
  Object.freeze({
    wrapper: 'do_direct_effect',
    sites: ['080a024e', '08113d01'],
    callers: ['cast_art', 'do_event_effect'],
  }),
  Object.freeze({
    wrapper: 'do_buff_effect',
    sites: ['080a01bd'],
    callers: ['cast_art'],
  }),
  Object.freeze({
    wrapper: 'do_passive_effect',
    sites: ['080a0406'],
    callers: ['passive_cast_art'],
  }),
  Object.freeze({
    wrapper: 'do_debuff_effect',
    sites: ['080a0606'],
    callers: ['spawn_debuff'],
  }),
  Object.freeze({
    wrapper: 'do_depassive_effect',
    sites: ['080a06e5'],
    callers: ['spawn_depassive'],
  }),
]);

export const REQUIRED_FUNCTION_CALLS = Object.freeze([
  Object.freeze({
    name: 'calc_general_resistance',
    targets: [
      'get_spawn_resistvalue',
      'get_dd_abs_table_value',
      'get_resist_dice',
      'get_spawn_resist_mod',
      'number',
    ],
  }),
  Object.freeze({
    name: 'calc_general_dotpoint',
    targets: ['get_spawn_skill', 'get_art_value_table_value', 'get_stats_bonus_table_value'],
  }),
  Object.freeze({
    name: 'calc_general_hitpoint',
    targets: ['get_spawn_skill', 'get_art_value_table_value', 'get_stats_bonus_table_value'],
  }),
  Object.freeze({
    name: 'calc_general_random',
    targets: ['get_spawn_skill', 'get_stats_bonus_table_value', 'get_resist_dice'],
  }),
  Object.freeze({
    name: 'calc_general_nonrandom',
    targets: ['get_spawn_skill', 'get_stats_bonus_table_value'],
  }),
  Object.freeze({
    name: 'calc_common_art_fixed_value',
    targets: ['get_spawn_skill'],
  }),
  Object.freeze({
    name: 'calc_dd_counter_resist',
    targets: ['get_dd_counter_resist_table_value'],
  }),
  Object.freeze({
    name: 'calc_resist_dice_roll',
    targets: ['get_resist_dice'],
  }),
  Object.freeze({
    name: 'do_direct_effect_healdmg',
    targets: [
      'calc_general_hitpoint',
      'calc_general_resistance',
      'general_hp_damage',
      'send_battle_action_body',
    ],
  }),
  Object.freeze({
    name: 'do_direct_effect_manaburn',
    targets: [
      'calc_general_random',
      'spawn_mana_update',
      'get_standard_hate_value',
      'npc_memory_spawn_hostile_action',
    ],
  }),
  Object.freeze({
    name: 'do_direct_effect_staminaburn',
    targets: [
      'calc_general_random',
      'spawn_stamina_update',
      'get_standard_hate_value',
      'npc_memory_spawn_hostile_action',
    ],
  }),
  Object.freeze({
    name: 'do_direct_effect_hpdrain',
    targets: [
      'calc_general_hitpoint',
      'calc_general_resistance',
      'get_spawn_skill',
      'get_skill_bonus_table_value',
      'general_hp_damage',
    ],
  }),
  Object.freeze({
    name: 'do_direct_effect_proc_hpdrain',
    targets: [
      'calc_dd_counter_resist',
      'calc_general_resistance',
      'general_hp_damage',
      'send_battle_action_body',
    ],
  }),
  Object.freeze({
    name: 'do_passive_effect_hp',
    targets: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
  }),
  Object.freeze({
    name: 'do_passive_effect_strength',
    targets: [
      'spawn_adjust_damage',
      'spawn_change_modspeed',
      'send_spawn_update_basicstat',
    ],
  }),
  Object.freeze({
    name: 'do_depassive_effect_hp',
    targets: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
  }),
]);

export const PASSIVE_ATTRIBUTE_MAP = Object.freeze([
  Object.freeze({ effect: 129, family: 'strength', symbol: 'do_passive_effect_strength', rawOffset: 0x74, derivedOffset: 0x4c, depassiveSymbol: 'do_depassive_effect_strength' }),
  Object.freeze({ effect: 130, family: 'dexterity', symbol: 'do_passive_effect_dexterity', rawOffset: 0x80, derivedOffset: 0x58, depassiveSymbol: 'do_depassive_effect_dexterity' }),
  Object.freeze({ effect: 131, family: 'vitality', symbol: 'do_passive_effect_vitality', rawOffset: 0x78, derivedOffset: 0x50, depassiveSymbol: 'do_depassive_effect_vitality' }),
  Object.freeze({ effect: 132, family: 'mental', symbol: 'do_passive_effect_mental', rawOffset: 0x84, derivedOffset: 0x5c, depassiveSymbol: 'do_depassive_effect_mental' }),
  Object.freeze({ effect: 133, family: 'charisma', symbol: 'do_passive_effect_charisma', rawOffset: 0x7c, derivedOffset: 0x54, depassiveSymbol: 'do_depassive_effect_charisma' }),
  Object.freeze({ effect: 134, family: 'fire', symbol: 'do_passive_effect_fire', rawOffset: 0x88, derivedOffset: 0x60, depassiveSymbol: 'do_depassive_effect_fire' }),
  Object.freeze({ effect: 135, family: 'water', symbol: 'do_passive_effect_water', rawOffset: 0x8c, derivedOffset: 0x64, depassiveSymbol: 'do_depassive_effect_water' }),
  Object.freeze({ effect: 136, family: 'wind', symbol: 'do_passive_effect_wind', rawOffset: 0x90, derivedOffset: 0x68, depassiveSymbol: 'do_depassive_effect_wind' }),
  Object.freeze({ effect: 137, family: 'earth', symbol: 'do_passive_effect_earth', rawOffset: 0x94, derivedOffset: 0x6c, depassiveSymbol: 'do_depassive_effect_earth' }),
  Object.freeze({ effect: 138, family: 'spirit', symbol: 'do_passive_effect_spirit', rawOffset: 0x98, derivedOffset: 0x70, depassiveSymbol: 'do_depassive_effect_spirit' }),
]);

export const PASSIVE_RESOURCE_OFFSETS = Object.freeze({
  hp: 0xb7c,
  mana: 0xb80,
  stamina: 0xb84,
  regenHp: 0xb88,
  regenMp: 0xb8c,
  regenSp: 0xb90,
  adjustHate: 0xe78,
  physicalAbsorb: 0xbf4,
  adjustAttackRate: 0xbdc,
  meleeCriticalProb: 0xe80,
  artCriticalProb: 0xe88,
});

export const ART_SUBSET_SPECS = Object.freeze([
  Object.freeze({
    id: 'any-slot-1-150',
    minEffect: 1,
    maxEffect: 150,
    expectedRows: 3677,
    stateCounts: { fd: 2028, ff: 1649 },
    artIdListSha256:
      'afab1d755cdb5c02cd32f04dabb883188120b3aef050d652279b8ae0019e030f',
  }),
  Object.freeze({
    id: 'any-slot-2-156',
    minEffect: 2,
    maxEffect: 156,
    expectedRows: 3304,
    stateCounts: { fd: 1749, ff: 1555 },
    artIdListSha256:
      'a292b8b9e7c141e43126edbf9b931600a064c5740a2a9de99a4d1c4c7ff17c26',
  }),
  Object.freeze({
    id: 'any-slot-129-155',
    minEffect: 129,
    maxEffect: 155,
    expectedRows: 145,
    stateCounts: { fd: 9, ff: 136 },
    artIdListSha256:
      '3508d2207455822e77180fb51abde86d89db250cc0a41d584210936a5ac156e9',
  }),
  Object.freeze({
    id: 'recognized-passive-21',
    minEffect: null,
    maxEffect: null,
    expectedRows: 109,
    stateCounts: { fd: 4, ff: 105 },
    artIdListSha256:
      '1ef3a7d9e6c447e13d5fbeea9d72c2664ca988e623c4236543872abe64c514f6',
  }),
  Object.freeze({
    id: 'proc-117-122',
    minEffect: 117,
    maxEffect: 122,
    expectedRows: 456,
    stateCounts: { fd: 3, ff: 453 },
    artIdListSha256:
      '75189b0cd18d2d130a86e37d745ad8bc45741b7da457a9bc11eb1450058292e1',
  }),
]);

export const ART_SAMPLE_SPECS = Object.freeze([
  Object.freeze({ artId: 20001, rowIndex: 2828, rawState: 0xff, slots: [[117, -5, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]], style: 1, vsResist: 1, buffId: 0, rawSha256: '8549e6bf913698930f20bd2eeec0077e1447a722a8bc3b11f05e1fbaf7dce6fd' }),
  Object.freeze({ artId: 20201, rowIndex: 3028, rawState: 0xff, slots: [[118, -3, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]], style: 1, vsResist: 5, buffId: 0, rawSha256: '024d7d52833007e7cd72cc63c6b4b371b1691422d0d1bb96b273218d193f3673' }),
  Object.freeze({ artId: 20251, rowIndex: 3078, rawState: 0xff, slots: [[119, -3, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]], style: 1, vsResist: 5, buffId: 0, rawSha256: 'e4e7a1a8597031ebe5c09497cbe1cddb34dacb7bc6c95f02ecd73e61d4062e4e' }),
  Object.freeze({ artId: 20301, rowIndex: 3128, rawState: 0xff, slots: [[120, -3, 60, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]], style: 1, vsResist: 5, buffId: 0, rawSha256: '1be92c175d8fd7ee5c5a3431461c165a36ade42d6ba4801b8dc2d1a41e396077' }),
  Object.freeze({ artId: 20351, rowIndex: 3178, rawState: 0xff, slots: [[121, -3, 75, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]], style: 1, vsResist: 5, buffId: 0, rawSha256: '062b1dd1d91febfddab03e847994e9ab7cb5e5b4115afe9767cf5ddcc59bd0dd' }),
  Object.freeze({ artId: 20401, rowIndex: 3228, rawState: 0xff, slots: [[122, -3, 75, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]], style: 1, vsResist: 5, buffId: 0, rawSha256: '8b6219b3fc7a11c513fac22119cd2f57d7be440bf326e939dc1e4db6a12b4be6' }),
  Object.freeze({ artId: 50018, rowIndex: 3832, rawState: 0xfd, slots: [[117, -5000, -5000, 5000], [117, -5000, -5000, 7500], [117, -5000, -5000, 10000], [117, -5000, -5000, 12500]], style: 1, vsResist: 1, buffId: 0, rawSha256: '719f7d073d0d7bf7b9eea72b29fe703c456461fc0cfd45d6e5d0e4eea8adf8fa' }),
  Object.freeze({ artId: 50031, rowIndex: 3886, rawState: 0xff, slots: [[117, 5000, 5000, 5000], [117, 5000, 5000, 7500], [117, 5000, 5000, 10000], [117, 5000, 5000, 12500]], style: 1, vsResist: 1, buffId: 0, rawSha256: '3d68e5e1f778bd1b9c52a47231839660e8e00e17013d6fbfdfaa34f0a2894cbd' }),
  Object.freeze({ artId: 3251, rowIndex: 3516, rawState: 0xff, slots: [[129, 50, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], style: 5, vsResist: 3, buffId: 0, rawSha256: '78a6a3bd82528190ee985b945d3167b49733b20ac8d9fcef007143d64f946c24' }),
  Object.freeze({ artId: 6231, rowIndex: 3843, rawState: 0xff, slots: [[146, -25, 0, 0], [152, 10, 0, 0], [155, 10, 0, 0], [0, 0, 0, 0]], style: 5, vsResist: 6, buffId: 0, rawSha256: '75911496034be1a459520ceac32e29286f8a64f9a168605f5cda57abc2aeb690' }),
  Object.freeze({ artId: 6261, rowIndex: 3873, rawState: 0xff, slots: [[0, -25, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], style: 5, vsResist: 6, buffId: 0, rawSha256: '8baca32907bb9da5ac7bc9314eee27854660f7212030ee4863c0b66c16e4f367' }),
  Object.freeze({ artId: 2701, rowIndex: 3799, rawState: 0xff, slots: [[36, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], style: 5, vsResist: 7, buffId: 70, rawSha256: '0e3e3bb6841113e4bc300425af5e3dcd1c34bb6e0c0aa5d3d85d2c1700227b8f' }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({ id: 'E153-R01', grade: 'runtime-blocker', status: 'open', area: 'runtime-observation', question: 'Live spawn/session/target/neighbor/action-state and concurrent queue observations are absent.', blocker: 'No original server/client execution or live capture is permitted in this static round.', staticClosure: 'Dispatch tables, caller sites, numeric helpers and deterministic fixtures are statically verified only.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R02', grade: 'runtime-blocker', status: 'open', area: 'runtime-tables', question: 'Runtime Art/MySQL loading, BSS table contents and caller-supplied out-of-range indices are not observable.', blocker: 'Static files cannot prove live loaded rows or invalid caller indices without execution.', staticClosure: 'Art.frm/MYD file geometry and accessor clamp formulas are recovered; model fixtures inject explicit table values.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R03', grade: 'numeric-blocker', status: 'open', area: 'numeric-edge', question: 'Rmod=-100 zero division, NaN/Inf, int32 overflow and x87 FISTP near-integer precision are not exhaustively executed.', blocker: 'JavaScript double/fround models cover documented fixtures but are not an x87 emulator nor exhaustive over 32-bit inputs.', staticClosure: 'Representative goldens preserve f32 stores, operation order, CW=0x0c00 truncation and clamping formulas.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R04', grade: 'runtime-blocker', status: 'open', area: 'behavior-tail', question: 'Non-representative direct/buff/debuff handlers and mode2/siege/death/hate/summon tails are not pairwise runtime-closed.', blocker: 'Only representative handlers and call chains were statically recovered in this round.', staticClosure: 'All 196 non-default table targets and 318 defaults are resolved and symbol/hash pinned; selected handlers have detailed models.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R05', grade: 'runtime-blocker', status: 'open', area: 'passive-notify-tail', question: 'Downstream notification chains after all 21 passive and 21 depassive handlers are not individually runtime-closed.', blocker: 'Observed call targets are pinned, but live dirty/session/packet consequences were not replayed.', staticClosure: 'E99 21-handler layout/hash parity, attribute maps, resource offsets and representative HP/STR chains are closed statically.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R06', grade: 'static-oddity', status: 'open', area: 'hpdrain-flag', question: 'do_direct_effect_hpdrain passes an outFlag pointer to calc_general_resistance but does not read it afterward.', blocker: 'The downstream purpose or side effect of that write is not visible in this static path.', staticClosure: 'Call sites, argument placement and lack of a later read are recorded; no behavior is invented.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R07', grade: 'boundary', status: 'open', area: 'equivalence-boundary', question: 'No original-binary execution, network capture, DB access, client consumption, Web integration or 1:1 equivalence is claimed.', blocker: 'The round is static-only and does not alter product code or shared status ledgers.', staticClosure: 'Only deterministic local evidence and tests are produced; all proposed route statuses remain B-partial.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R08', grade: 'runtime-blocker', status: 'open', area: 'rng-state', question: 'Actual RNG stream, table cursor and runtime control-word state are not observed.', blocker: 'Numeric fixtures inject roll and table outputs instead of executing the server RNG.', staticClosure: 'Roll call order, comparison boundary and arithmetic branches are represented by deterministic model inputs.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R09', grade: 'static-coverage', status: 'open', area: 'indirect-dispatch', question: 'Indirect/virtual dispatch outside the five recovered effect tables and raw E8 scan is not proven absent.', blocker: 'Static E8 scanning resolves direct calls only; computed callbacks or VM/vtable paths require runtime tracing.', staticClosure: 'Five raw tables and their wrapper/caller wiring are dynamically resolved from the canonical ELF symbol table.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R10', grade: 'runtime-blocker', status: 'open', area: 'passive-slot-state', question: 'Passive 30-slot AoS duplicate stacking, overflow, removal ordering and lifetime behavior are not runtime-observed.', blocker: 'Only the recovered slot geometry and representative writes are statically known.', staticClosure: 'AoS offsets/stride, handler input offsets, value bounds and E99 slot contract are matched.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R11', grade: 'behavior-gap', status: 'open', area: 'event-tail', question: 'Exact heal/drain event words and damage/siege/death/hate tail branches are not fixture-executed end to end.', blocker: 'The round stops at representative calls and numeric/resource direction without exhaustive branch replay.', staticClosure: 'Resistance flag propagation and presence of event/damage/kill calls are pinned.', staticOnly: true, runtimeClaim: false }),
  Object.freeze({ id: 'E153-R12', grade: 'input-edge', status: 'open', area: 'type-mapping-edge', question: 'Resistance type values outside 1..5 and malformed Art fields are not runtime-tested for default behavior.', blocker: 'Static mappings cover documented 1..5 and helpers; malformed live records remain unobserved.', staticClosure: 'Type-to-offset mappings and Art anomalies are explicitly recorded without inventing defaults.', staticOnly: true, runtimeClaim: false }),
]);

export const CORRECTIONS = Object.freeze([
  Object.freeze({ id: 'E153-C01', area: 'resistance-branch', prior: 'Treat rolled resistance success as the main branch selector.', corrected: 'The arithmetic branch is selected by Rmod == 0; roll success only gates the caster success multiplier and outFlag.', evidence: 'calc_general_resistance calls get_spawn_resist_mod and number separately; Rmod=0 vs Rmod=2 with the same roll produces different bases.' }),
  Object.freeze({ id: 'E153-C02', area: 'resistance-gate', prior: 'Conflate caster+0xe84 and caster+0xe88.', corrected: 'The roll gate is signed32(caster+0xe88)+5 >= roll; the success scaling bonus is caster+0xe84+100.', evidence: 'Gate fixtures 94/99 pass, 94/100 fail, 95/100 pass, -5/1 fail; scaling fixtures use +0xe84 separately.' }),
  Object.freeze({ id: 'E153-C03', area: 'resistance-rounding', prior: 'Use one floating-point operation chain without f32 stores.', corrected: 'T is stored to f32, then the pre-success base and success-scaled base are f32 values before the final extended product and truncation.', evidence: 'Goldens 31/3, 16/1, 298/119, 304/121 and -3/-2 reproduce only with these stores.' }),
  Object.freeze({ id: 'E153-C04', area: 'general-random', prior: 'Apply one final truncation after multiplying all factors.', corrected: 'calc_general_random truncates once before victim multiplier and again at the end.', evidence: 'I=500,S=40,D=35,M=10 yields 1390; a single truncation yields 1399.' }),
  Object.freeze({ id: 'E153-C05', area: 'dotpoint-order', prior: 'Combine scalar factors algebraically and round once at the end.', corrected: 'Preserve the x87 left-to-right order of three f32(0.01) factors with one final truncation.', evidence: 'T=100,I=500,S=40 yields 1 because the ordered product is 1.9999998..., not 2.' }),
  Object.freeze({ id: 'E153-C06', area: 'skill-bonus-accessor', prior: 'Describe the skill bonus table as row*33+column.', corrected: 'get_skill_bonus_table_value clamps its second argument to 0..33 and computes base + 4*(first + 10*second).', evidence: '0x08121260 bytes c1e002/01d0/d1e0/6bd004 precede base 0x083b6f20 and [edx+eax].' }),
  Object.freeze({ id: 'E153-C07', area: 'dd-counter-accessor', prior: 'Use a simple base + 4*index formula for the dd counter table.', corrected: 'get_dd_counter_resist_table_value clamps level 1..200 and reads base + 4 + 8*(level-1).', evidence: '0x08121eac computes 4*level, lea edx,[eax-4], then [edx+earlier eax] after loading base 0x083d5320.' }),
  Object.freeze({ id: 'E153-C08', area: 'art-subset-hash', prior: 'Hash sorted ArtID lists or only 0xff rows.', corrected: 'Subset hashes use physical row order and include both 0xfd and 0xff records.', evidence: '3889 rows with fd=2155 and ff=1734; all five frozen subset hashes match only in physical order.' }),
  Object.freeze({ id: 'E153-C09', area: 'art-anomaly', prior: 'Assume every direct effect has an Art row and every style-5 row is recognized passive.', corrected: 'Direct effects 30/71 have no Art rows; 6261..6263 have effect=0 but nonzero min; 3270 and 2701..2710 are style-5 unrecognized nonzero effects.', evidence: 'Art census and raw sample hashes: 6261 min=-25; 2701 style=5 effect=36 buff_id=70; 3251 recognized effect=129.' }),
  Object.freeze({ id: 'E153-C10', area: 'dispatch-default', prior: 'Resolve the table default address as an STT_FUNC handler.', corrected: 'Defaults point to a leave/ret no-op tail (c9 c3); only non-default stub entries resolve via the first E8 to an STT_FUNC target.', evidence: 'Five tables resolve 196 handlers with zero unresolved; 318 entries use the default epilogue.' }),
  Object.freeze({ id: 'E153-C11', area: 'hpdrain-outflag', prior: 'Assume calc_general_resistance success flag controls hpdrain continuation.', corrected: 'hpdrain requires the returned resistance value < 0 and passes an outFlag pointer that is not read afterward.', evidence: 'Call edges and function span are pinned; the unused outFlag remains E153-R06.' }),
  Object.freeze({ id: 'E153-C12', area: 'passive-hp-chain', prior: 'Treat dirty HP as a fallback for non-HP passive types.', corrected: 'do_passive_effect_hp always calls spawn_adjust_cmaxhp; only player-base-2 with nonzero notify flag additionally calls spawn_set_dirty_hp.', evidence: 'Call sites 0x08110c84/0x08110ca2 and 0x08110c92 plus guard structure.' }),
  Object.freeze({ id: 'E153-C13', area: 'depassive-hp-chain', prior: 'Leave depassive HP adjustment unclamped or conditional on dirty notification.', corrected: 'do_depassive_effect_hp subtracts amount, clamps raw +0xb7c >= 0, then unconditionally calls spawn_adjust_cmaxhp followed by spawn_set_dirty_hp.', evidence: '0x08112048 span and call sites 0x081120be/0x081120cc.' }),
  Object.freeze({ id: 'E153-C14', area: 'strength-notify-chain', prior: 'Always notify all three downstream strength consumers.', corrected: 'STR base-2 with nonzero flag passes 1 to spawn_adjust_damage, spawn_change_modspeed and send_spawn_update_basicstat; otherwise the first two receive 0 and the third is skipped.', evidence: '0x0810f544 call sites 0x0810f734/0x0810f744/0x0810f754 and alternate 0x0810f768/0x0810f778.' }),
]);

export const ROUTE_PROPOSALS = Object.freeze([
  Object.freeze({ route: 'RR-10-U04', from: 'B-partial', to: 'B-partial', reason: 'Skill/Art row census, accessors, helper formulas and models are closed statically; live rng/runtime loading remain open.' }),
  Object.freeze({ route: 'RR-10-U05', from: 'B-partial', to: 'B-partial', reason: 'Direct/buff/debuff dispatch and representative handlers are pinned; non-representative tails remain open.' }),
  Object.freeze({ route: 'RR-10-U06', from: 'B-partial', to: 'B-partial', reason: 'Passive/depassive 21-handler parity and representative resource chains are closed; runtime notifications remain open.' }),
  Object.freeze({ route: 'RR-11-U05', from: 'B-partial', to: 'B-partial', reason: 'Cast-to-effect caller sites and resource direction are frozen; live combat/session effects remain unobserved.' }),
  Object.freeze({ route: 'RR-16-U04', from: 'B-partial', to: 'B-partial', reason: 'Static handler/resource contract is strengthened; no runtime or Web integration claim is made.' }),
]);

export const RELATED_ROUTES = Object.freeze(['RR-09-U04', 'RR-09-U06']);

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveRuntimeObserved: false,
  originalCodeExecuted: false,
  networkUsed: false,
  databaseModified: false,
  servicesStarted: false,
  productCodeModified: false,
  sharedIndexesModified: false,
  gitModifiedByScript: false,
  productionEquivalentClaimed: false,
  note:
    '仅新增 E153 verifier、专项测试、五份确定性 JSON 与本轮报告；只读解析本地 canonical zoned、Art.frm/MYD 与冻结前序证据，不执行原版二进制、不联网、不写库、不修改产品源码或共享台账。',
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function countLines(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8');
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
}

export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

export function stableJson(value, spacing = 2) {
  return `${JSON.stringify(canonicalize(value), null, spacing)}\n`;
}

function jsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function hexToInt(value) {
  if (!/^(?:0x)?[0-9a-fA-F]+$/.test(String(value))) {
    throw new Error(`invalid hexadecimal integer: ${value}`);
  }
  return Number.parseInt(String(value).replace(/^0x/, ''), 16);
}

function intHex(value, width = 8) {
  return (value >>> 0).toString(16).padStart(width, '0');
}

function typedConstantValue(buffer, offset, type) {
  if (type === 'f32') return buffer.readFloatLE(offset);
  if (type === 'f64') return buffer.readDoubleLE(offset);
  throw new Error(`unsupported constant type: ${type}`);
}

function filePin(buffer) {
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function sameValue(left, right) {
  if (typeof left === 'number' && typeof right === 'number') {
    return (
      Object.is(left, right)
      || Math.abs(left - right)
        <= Number.EPSILON * Math.max(1, Math.abs(left), Math.abs(right)) * 4
    );
  }
  return isDeepStrictEqual(left, right);
}

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
}

function requireInteger(value, label) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label}必须是安全整数`);
  }
  return value;
}

function requireFinite(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new RangeError(`${label}必须是有限数值`);
  }
  return numeric;
}

function clampInt(value, minimum, maximum) {
  const integer = Math.trunc(requireFinite(value, 'value'));
  return Math.max(minimum, Math.min(maximum, integer));
}

export function parseElf32(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 52) {
    throw new Error('ELF buffer too small');
  }
  if (!buffer.subarray(0, 4).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))) {
    throw new Error('ELF magic mismatch');
  }
  const header = {
    magic: buffer.subarray(0, 4).toString('hex'),
    class: buffer.readUInt8(4),
    data: buffer.readUInt8(5),
    version: buffer.readUInt8(6),
    osabi: buffer.readUInt8(7),
    type: buffer.readUInt16LE(16),
    machine: buffer.readUInt16LE(18),
    elfVersion: buffer.readUInt32LE(20),
    entry: buffer.readUInt32LE(24),
    programHeaderOffset: buffer.readUInt32LE(28),
    sectionHeaderOffset: buffer.readUInt32LE(32),
    programHeaderEntrySize: buffer.readUInt16LE(42),
    programHeaderCount: buffer.readUInt16LE(44),
    sectionHeaderEntrySize: buffer.readUInt16LE(46),
    sectionHeaderCount: buffer.readUInt16LE(48),
    sectionNameIndex: buffer.readUInt16LE(50),
  };
  const programHeaders = [];
  for (let index = 0; index < header.programHeaderCount; index += 1) {
    const offset =
      header.programHeaderOffset + index * header.programHeaderEntrySize;
    programHeaders.push({
      index,
      type: buffer.readUInt32LE(offset),
      offset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      physicalAddress: buffer.readUInt32LE(offset + 12),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
      alignment: buffer.readUInt32LE(offset + 28),
    });
  }
  const sectionHeaders = [];
  for (let index = 0; index < header.sectionHeaderCount; index += 1) {
    const offset =
      header.sectionHeaderOffset + index * header.sectionHeaderEntrySize;
    sectionHeaders.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      offset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      alignment: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const stringTable = sectionHeaders[header.sectionNameIndex];
  if (!stringTable || stringTable.offset + stringTable.size > buffer.length) {
    throw new Error('ELF section-name table out of bounds');
  }
  const readString = (offset, table) => {
    const start = table.offset + offset;
    if (start < table.offset || start >= table.offset + table.size) {
      throw new Error('ELF string offset out of bounds');
    }
    let end = start;
    while (end < table.offset + table.size && buffer[end] !== 0) end += 1;
    return buffer.subarray(start, end).toString('latin1');
  };
  const sections = sectionHeaders.map((section) => ({
    ...section,
    name: readString(section.nameOffset, stringTable),
    sha256:
      section.type === 8 || section.size === 0
        ? null
        : sha256(buffer.subarray(section.offset, section.offset + section.size)),
  }));
  const symbolTable = sections.find((section) => section.name === '.symtab');
  const symbolStrings = sections[symbolTable.link];
  const functionSymbols = [];
  let symbolCount = 0;
  for (
    let offset = symbolTable.offset;
    offset < symbolTable.offset + symbolTable.size;
    offset += symbolTable.entrySize
  ) {
    symbolCount += 1;
    const nameOffset = buffer.readUInt32LE(offset);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    const info = buffer.readUInt8(offset + 12);
    if (
      (info & 0x0f) === 2
      && value >= ELF_BASE + 0x2250
      && value < 0x08167000
      && size > 0
    ) {
      functionSymbols.push({
        name: readString(nameOffset, symbolStrings),
        address: value,
        stSize: size,
      });
    }
  }
  functionSymbols.sort((left, right) =>
    left.address - right.address || left.name.localeCompare(right.name),
  );
  const distinctAddresses = [
    ...new Set(functionSymbols.map((entry) => entry.address)),
  ].sort((left, right) => left - right);
  const nextAddressByAddress = new Map(
    distinctAddresses.map((address, index) => [
      address,
      distinctAddresses[index + 1] ?? null,
    ]),
  );
  const functionsByAddress = new Map();
  for (const symbol of functionSymbols) {
    if (!functionsByAddress.has(symbol.address)) {
      functionsByAddress.set(symbol.address, symbol);
    }
  }
  return {
    header,
    programHeaders,
    sectionHeaders,
    sections,
    functionSymbols,
    functionsByAddress,
    distinctFunctionAddresses: distinctAddresses,
    nextAddressByAddress,
    symbolCount,
  };
}

const FIELD_TYPES = new Map([
  [0, 'decimal'],
  [1, 'tinyint'],
  [2, 'smallint'],
  [3, 'int'],
  [4, 'float'],
  [5, 'double'],
  [7, 'timestamp'],
  [8, 'bigint'],
  [9, 'mediumint'],
  [10, 'date'],
  [11, 'time'],
  [12, 'datetime'],
  [13, 'year'],
  [14, 'newdate'],
  [15, 'varchar'],
  [16, 'bit'],
  [246, 'newdecimal'],
  [247, 'enum'],
  [248, 'set'],
  [249, 'tinyblob'],
  [250, 'mediumblob'],
  [251, 'longblob'],
  [252, 'blob'],
  [253, 'varchar'],
  [254, 'char'],
  [255, 'geometry'],
]);

const FIXED_WIDTHS = new Map([
  ['tinyint', 1],
  ['smallint', 2],
  ['mediumint', 3],
  ['int', 4],
  ['bigint', 8],
  ['float', 4],
  ['double', 8],
]);

const eucKr = new TextDecoder('euc-kr');

function readFrmColumnNames(buffer, start, columnCount, fieldsPerScreen) {
  let position = start;
  const names = [];
  for (let index = 0; index < columnCount; index += 1) {
    if (index > 0 && index % fieldsPerScreen === 0) {
      position += 8;
      while (buffer[position] === 0x20) position += 1;
      position += 3;
    }
    const nameLength = buffer[position];
    position += 1;
    if (nameLength < 2) {
      throw new Error(`FRM 列名长度异常: ${nameLength}`);
    }
    names.push(buffer.toString('latin1', position, position + nameLength - 1));
    position += nameLength - 1;
    if (index < columnCount - 1) position += 3;
  }
  return { names, end: position };
}

export function parseLegacyFrm(buffer) {
  if (buffer.length < 0x1000 || buffer[0] !== 0xfe || buffer[1] !== 0x01) {
    throw new Error('不是可识别的 MySQL FRM 文件');
  }
  const frmVersion = buffer[2];
  const ioSize = buffer.readUInt16LE(6);
  const temporaryKeyLength = buffer.readUInt16LE(14);
  const recordLength = buffer.readUInt16LE(16);
  const keyInfoLength = buffer.readUInt16LE(28);
  const mysqlVersionId = buffer.readUInt32LE(51);
  const recordOffset = ioSize + temporaryKeyLength + recordLength;
  const formInfoOffset =
    (Math.floor((recordOffset + keyInfoLength) / ioSize) + 1) * ioSize;
  if (formInfoOffset + 292 > buffer.length) {
    throw new Error('FRM FormInfo 超出文件范围');
  }
  const columnCount = buffer.readUInt16LE(formInfoOffset + 258);
  const fieldsPerScreen = buffer[formInfoOffset + 291];
  const namesStart = formInfoOffset + 291 + 1 + 46;
  const { names, end: namesEnd } = readFrmColumnNames(
    buffer,
    namesStart,
    columnCount,
    fieldsPerScreen,
  );
  let position = namesEnd + 1;
  const columns = [];
  for (const name of names) {
    if (position + 17 > buffer.length) {
      throw new Error(`FRM 列元数据不完整: ${name}`);
    }
    const data = buffer.subarray(position, position + 17);
    position += 17;
    const typeCode = data[13];
    const type = FIELD_TYPES.get(typeCode);
    if (!type) {
      throw new Error(`FRM 列 ${name} 使用了未支持的类型码 ${typeCode}`);
    }
    columns.push({
      name,
      type,
      typeCode,
      recordPosition:
        data[5] + (data[6] << 8) + ((data[4] & 0x7f) << 16),
      declaredLength: data[2],
      storedLength: data[3],
      intervalNumber: data[12],
      intervalLabels: [],
    });
  }
  const intervals = [];
  const metadataEnd = position;
  position =
    metadataEnd
    + names.length
    + names.reduce((total, name) => total + name.length, 0)
    + 2;
  let seenIntervals = 0;
  for (const column of columns) {
    if (column.intervalNumber <= seenIntervals) continue;
    while (seenIntervals < column.intervalNumber) {
      if (position >= buffer.length) {
        throw new Error(`FRM 缺少列 ${column.name} 的枚举标签`);
      }
      const labels = [];
      let current = [];
      while (position < buffer.length) {
        const byte = buffer[position];
        position += 1;
        if (byte === 0xff) {
          if (current.length > 0) {
            labels.push(eucKr.decode(Buffer.from(current)));
            current = [];
          }
        } else if (byte === 0x00) {
          break;
        } else {
          current.push(byte);
        }
      }
      intervals.push(labels);
      seenIntervals += 1;
    }
  }
  for (const column of columns) {
    if (column.intervalNumber > 0) {
      column.intervalLabels = intervals[column.intervalNumber - 1] || [];
    }
  }
  for (let index = 0; index < columns.length; index += 1) {
    const column = columns[index];
    const nextPosition =
      index + 1 < columns.length
        ? columns[index + 1].recordPosition
        : recordLength + 1;
    column.dataOffset = column.recordPosition - 1;
    column.recordWidth = nextPosition - column.recordPosition;
    const fixedWidth = FIXED_WIDTHS.get(column.type);
    if (fixedWidth !== undefined && column.recordWidth < fixedWidth) {
      throw new Error(`FRM 列 ${column.name} 的记录宽度不足`);
    }
    if (
      column.dataOffset < 1
      || column.dataOffset >= recordLength
      || column.recordWidth < 1
      || column.dataOffset + column.recordWidth > recordLength
    ) {
      throw new Error(`FRM 列 ${column.name} 超出固定记录范围`);
    }
  }
  return {
    frmVersion,
    mysqlVersionId,
    ioSize,
    recordLength,
    columns,
  };
}

function readSignedWidth(buffer, offset, width) {
  if (width === 1) return buffer.readInt8(offset);
  if (width === 2) return buffer.readInt16LE(offset);
  if (width === 4) return buffer.readInt32LE(offset);
  if (width === 8) return Number(buffer.readBigInt64LE(offset));
  let value = 0;
  for (let index = 0; index < width; index += 1) {
    value += buffer[offset + index] * 2 ** (8 * index);
  }
  const signBit = 2 ** (width * 8 - 1);
  return value >= signBit ? value - signBit * 2 : value;
}

function readUnsignedWidth(buffer, offset, width) {
  let value = 0n;
  for (let index = 0; index < width; index += 1) {
    value |= BigInt(buffer[offset + index]) << BigInt(index * 8);
  }
  return value <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(value)
    : `0x${value.toString(16)}`;
}

function readFrmColumnValue(record, column) {
  const offset = column.dataOffset;
  switch (column.type) {
    case 'tinyint':
    case 'smallint':
    case 'mediumint':
    case 'int':
    case 'bigint':
      return readSignedWidth(record, offset, FIXED_WIDTHS.get(column.type));
    case 'float':
      return record.readFloatLE(offset);
    case 'double':
      return record.readDoubleLE(offset);
    case 'enum':
      return record[offset];
    case 'set':
      return readUnsignedWidth(record, offset, column.recordWidth);
    case 'char':
    case 'varchar': {
      const field = record.subarray(offset, offset + column.recordWidth);
      const terminator = field.indexOf(0);
      const content = terminator >= 0 ? field.subarray(0, terminator) : field;
      return eucKr.decode(content).trimEnd();
    }
    default:
      throw new Error(`无法读取列 ${column.name} 的类型 ${column.type}`);
  }
}

export function readLegacyTableBuffers(
  frmBuffer,
  dataBuffer,
  { activeStates = [0xff] } = {},
) {
  const definition = parseLegacyFrm(frmBuffer);
  if (dataBuffer.length % definition.recordLength !== 0) {
    throw new Error(
      `MYD 长度 ${dataBuffer.length} 不是记录宽度 ${definition.recordLength} 的整数倍`,
    );
  }
  const activeStateSet = new Set(activeStates);
  if (
    activeStateSet.size === 0
    || [...activeStateSet].some(
      (state) => !Number.isInteger(state) || state < 0 || state > 0xff,
    )
  ) {
    throw new RangeError('MYD activeStates 必须是 0..255 的整数数组');
  }
  const physicalRowCount = dataBuffer.length / definition.recordLength;
  const rows = [];
  for (let rowIndex = 0; rowIndex < physicalRowCount; rowIndex += 1) {
    const record = dataBuffer.subarray(
      rowIndex * definition.recordLength,
      (rowIndex + 1) * definition.recordLength,
    );
    if (!activeStateSet.has(record[0])) continue;
    const row = {};
    for (const column of definition.columns) {
      row[column.name] = readFrmColumnValue(record, column);
    }
    rows.push(row);
  }
  return {
    ...definition,
    physicalRowCount,
    rows,
  };
}

export function readArtTable(frmBuffer, dataBuffer) {
  return readLegacyTableBuffers(frmBuffer, dataBuffer, {
    activeStates: [0xfd, 0xff],
  });
}

export function modelResistance({
  amount,
  resistDice,
  ddAbsValue,
  resistMod,
  casterSuccessBonus,
  casterDamageBonusPct,
  victimDamageMultiplier,
  roll,
  casterRollGate,
}) {
  const amountInt = requireInteger(amount, 'amount');
  const diceInt = requireInteger(resistDice, 'resistDice');
  const ddAbs = requireInteger(ddAbsValue, 'ddAbsValue');
  const modInt = requireInteger(resistMod, 'resistMod');
  const rollInt = requireInteger(roll, 'roll');
  const gateInt = requireInteger(casterRollGate, 'casterRollGate');
  const bonusInt = requireInteger(casterSuccessBonus, 'casterSuccessBonus');
  const damagePct = requireFinite(casterDamageBonusPct, 'casterDamageBonusPct');
  const victimMultiplier = requireFinite(
    victimDamageMultiplier,
    'victimDamageMultiplier',
  );
  const product32 = Math.imul(amountInt, diceInt);
  const t = Math.fround((product32 * F32_002) * ddAbs);
  const success = (((gateInt | 0) + 5) | 0) >= (rollInt | 0);
  let q;
  if (modInt === 0) {
    q = Math.fround(t * F32_001);
  } else {
    q = Math.fround(t / (Math.fround(modInt) + F32_100));
  }
  const baseBeforeSuccess = q;
  if (success) {
    q = Math.fround(q * (bonusInt + 100) * F64_001);
  }
  const baseAfterSuccess = q;
  const factor = (Math.fround(damagePct) + 100) / F32_100;
  const rawDamage = q * factor * Math.fround(victimMultiplier);
  return {
    product32,
    t,
    baseBeforeSuccess,
    baseAfterSuccess,
    q,
    factor,
    success,
    outFlag: success ? 1 : 0,
    rawDamage,
    result: Math.trunc(rawDamage),
  };
}

export function commonArtAmount({ objectAmount = null, spawnSkill = 0 } = {}) {
  if (objectAmount === null || objectAmount === undefined) {
    return Math.max(0, requireInteger(spawnSkill, 'spawnSkill'));
  }
  return Math.max(0, requireInteger(objectAmount, 'objectAmount'));
}

export function expectedArtRow({ amount, casterLevel }) {
  const integer = Math.imul(10, requireInteger(amount, 'amount'));
  const level = requireInteger(casterLevel, 'casterLevel');
  return Math.trunc((integer + level + 1) * F32_05);
}

export function interpolateArtAmount({ amount, artLevel, min, max }) {
  const amountInt = requireInteger(amount, 'amount');
  const levelInt = requireInteger(artLevel, 'artLevel');
  const minInt = requireInteger(min, 'min');
  const maxInt = requireInteger(max, 'max');
  return (
    (Math.imul((amountInt - levelInt) | 0, (maxInt - minInt) | 0) + minInt)
    | 0
  );
}

export function modelGeneralDotpoint({ tableValue, interpolated, stat }) {
  const t = requireFinite(tableValue, 'tableValue');
  const i = requireFinite(interpolated, 'interpolated');
  const s = requireFinite(stat, 'stat');
  return Math.trunc(t * F32_001 * i * F32_001 * s * F32_001);
}

export function modelGeneralHitpoint({ tableValue, stat }) {
  const t = requireFinite(tableValue, 'tableValue');
  const s = requireFinite(stat, 'stat');
  return Math.trunc(t * F32_001 * s * F32_001);
}

export function modelGeneralRandom({
  interpolated,
  stat,
  resistDice,
  victimMultiplier,
}) {
  const product32 = Math.imul(
    requireInteger(interpolated, 'interpolated'),
    requireInteger(stat, 'stat'),
  );
  const temp = Math.trunc(
    product32
      * F32_001
      * requireFinite(resistDice, 'resistDice')
      * F32_002,
  );
  return Math.trunc(
    temp * Math.fround(requireFinite(victimMultiplier, 'victimMultiplier')),
  );
}

export function modelGeneralNonrandom({ interpolated, stat }) {
  return Math.trunc(
    Math.imul(
      requireInteger(interpolated, 'interpolated'),
      requireInteger(stat, 'stat'),
    ) * F32_001,
  );
}

export function modelResistDiceRoll({ amount, resistDice }) {
  return Math.trunc(
    Math.imul(
      requireInteger(amount, 'amount'),
      requireInteger(resistDice, 'resistDice'),
    ) * F32_002,
  );
}

export function modelDdCounterResist({ tableValue, artMin }) {
  return Math.trunc(
    requireFinite(tableValue, 'tableValue')
      * requireInteger(artMin, 'artMin')
      * F64_001,
  );
}

export function modelStandardHate(casterLevel) {
  return Math.pow(requireFinite(casterLevel, 'casterLevel'), 1.5) * F64_04;
}

export function modelBurnHateHalf(standardHate) {
  return Math.abs(Math.trunc(requireFinite(standardHate, 'standardHate') * F64_05));
}

export function modelHpdrainLeech({ skillBonus, reference }) {
  return Math.trunc(
    requireFinite(skillBonus, 'skillBonus')
      * requireFinite(reference, 'reference')
      * F32_001,
  );
}

export function modelHpdrainSelfHeal({ currentHp, maxHp, leech }) {
  const current = requireFinite(currentHp, 'currentHp');
  const maximum = requireFinite(maxHp, 'maxHp');
  const amount = requireInteger(leech, 'leech');
  return Math.min(maximum, current + amount);
}

export function modelBurnResource({
  resource,
  current,
  max,
  delta,
  rawKind,
  notify,
}) {
  const currentInt = requireInteger(current, 'current');
  const maxInt = requireInteger(max, 'max');
  const deltaInt = requireInteger(delta, 'delta');
  const next = Math.max(0, Math.min(maxInt, currentInt + deltaInt));
  const changed = next !== currentInt;
  const resolvedKind = requireInteger(rawKind, 'rawKind') & 0xfffe;
  const notified = changed
    && (resolvedKind === 2 || resolvedKind === 0x16)
    && Boolean(notify);
  return {
    resource,
    changed,
    currentAfter: next,
    clampedLow: currentInt + deltaInt < 0,
    clampedHigh: currentInt + deltaInt > maxInt,
    notified,
  };
}

export function modelHostileMemory({ mode, victimRawKind }) {
  const resolved = requireInteger(victimRawKind, 'victimRawKind') & 0xfffe;
  return mode === 1 && (resolved === 4 || resolved === 0x18);
}

export function passiveSlotAddresses(actorBase, slotIndex, effectIndex = 0) {
  const base = requireInteger(actorBase, 'actorBase');
  const slot = requireInteger(slotIndex, 'slotIndex');
  const effect = requireInteger(effectIndex, 'effectIndex');
  if (slot < 0 || slot > 29) throw new RangeError('slotIndex 必须在 0..29');
  if (effect < 0 || effect > 3) throw new RangeError('effectIndex 必须在 0..3');
  const record = base + 0xe90 + slot * 0x20;
  return {
    record,
    artId: record,
    effect: record + 4 + effect * 2,
    amount: record + 0xc + effect * 4,
  };
}

export function modelPassiveAttribute({
  effect,
  raw,
  amount,
  operation,
}) {
  const attribute = PASSIVE_ATTRIBUTE_MAP.find((entry) => entry.effect === effect);
  if (!attribute) throw new RangeError(`unsupported passive attribute effect: ${effect}`);
  const rawAfter =
    operation === 'depassive'
      ? requireInteger(raw, 'raw') - requireInteger(amount, 'amount')
      : requireInteger(raw, 'raw') + requireInteger(amount, 'amount');
  return {
    effect,
    family: attribute.family,
    rawOffset: attribute.rawOffset,
    derivedOffset: attribute.derivedOffset,
    rawAfter,
    derivedAfter: clampInt(rawAfter, 0, 255),
  };
}

export function modelPassiveHp({
  actorPresent,
  artPresent,
  effectIndex,
  passiveSlot,
  deadFlag,
  amount,
  rawMaxHp,
  rawKind,
  notifyFlag,
}) {
  if (!actorPresent || !artPresent) {
    return { applied: false, reason: 'null-actor-or-art', calls: [] };
  }
  const effect = requireInteger(effectIndex, 'effectIndex');
  const slot = requireInteger(passiveSlot, 'passiveSlot');
  if (effect < 0 || effect > 3 || slot < 0 || slot > 29) {
    return { applied: false, reason: 'effect-index-or-passive-slot-out-of-range', calls: [] };
  }
  if (deadFlag) return { applied: false, reason: 'dead-flag-0x200', calls: [] };
  if (amount === 0) return { applied: false, reason: 'zero-amount', calls: [] };
  const rawAfter = requireInteger(rawMaxHp, 'rawMaxHp') + requireInteger(amount, 'amount');
  const resolvedKind = requireInteger(rawKind, 'rawKind') & 0xfffe;
  const calls = ['spawn_adjust_cmaxhp'];
  if (resolvedKind === 2 && Boolean(notifyFlag)) {
    calls.push('spawn_set_dirty_hp');
  }
  const slotAddresses = passiveSlotAddresses(0, slot, effect);
  return {
    applied: true,
    effectIndex: effect,
    passiveSlot: slot,
    recordOffset: slotAddresses.record,
    effectOffset: slotAddresses.effect,
    amountOffset: slotAddresses.amount,
    slotEffect: 139,
    slotAmount: amount,
    rawOffset: PASSIVE_RESOURCE_OFFSETS.hp,
    rawAfter,
    calls,
  };
}

export function modelDepassiveHp({
  actorPresent,
  deadFlag,
  amount,
  rawMaxHp,
}) {
  if (!actorPresent) return { applied: false, reason: 'null-actor', calls: [] };
  if (deadFlag) return { applied: false, reason: 'dead-flag-0x200', calls: [] };
  if (amount === 0) return { applied: false, reason: 'zero-amount', calls: [] };
  const rawAfter = Math.max(
    0,
    requireInteger(rawMaxHp, 'rawMaxHp') - requireInteger(amount, 'amount'),
  );
  return {
    applied: true,
    rawOffset: PASSIVE_RESOURCE_OFFSETS.hp,
    rawAfter,
    calls: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
  };
}

export function modelPassiveStrength({
  rawStrength,
  amount,
  rawKind,
  notifyFlag,
}) {
  const rawAfter = requireInteger(rawStrength, 'rawStrength') + requireInteger(amount, 'amount');
  const derivedAfter = clampInt(rawAfter, 0, 255);
  const resolvedKind = requireInteger(rawKind, 'rawKind') & 0xfffe;
  const notify = resolvedKind === 2 && Boolean(notifyFlag);
  const calls = notify
    ? [
        'spawn_adjust_damage:1',
        'spawn_change_modspeed:1',
        'send_spawn_update_basicstat:1',
      ]
    : ['spawn_adjust_damage:0', 'spawn_change_modspeed:0'];
  return {
    applied: true,
    slotEffect: 129,
    slotAmount: amount,
    rawOffset: 0x74,
    derivedOffset: 0x4c,
    rawAfter,
    derivedAfter,
    calls,
  };
}

export function artTableOffset(row, column) {
  return requireInteger(row, 'row') * 4
    + 16 * (clampInt(column, 1, 255) - 1);
}

export function statsBonusTableOffset(column, rowLabel) {
  return requireInteger(column, 'column') * 4
    + 128 * (clampInt(rowLabel, 1, 255) - 1);
}

export function skillBonusTableOffset(column, rowIndex) {
  return 4 * (requireInteger(column, 'column') + 10 * clampInt(rowIndex, 0, 33));
}

export function ddAbsTableOffset(row, column) {
  return 4 * (requireInteger(row, 'row') + 8 * clampInt(column, 0, 256));
}

export function ddCounterResistTableOffset(level) {
  return 4 + 8 * (clampInt(level, 1, 200) - 1);
}

export function strengthTableOffset(column, rowLabel) {
  return requireInteger(column, 'column') * 4
    + 32 * (clampInt(rowLabel, 1, 100) - 1);
}

export function strengthModTableOffset(column, rowIndex) {
  return requireInteger(column, 'column') * 4
    + 24 * clampInt(rowIndex, 0, 3);
}

function expectedCallBytes(site, target) {
  const call = Buffer.alloc(5);
  call[0] = 0xe8;
  call.writeInt32LE((target - (site + 5)) | 0, 1);
  return call;
}

function findContainingFunction(elf, site) {
  let match = null;
  for (const symbol of elf.functionSymbols) {
    if (symbol.address > site) break;
    if (site < symbol.address + symbol.stSize) {
      match = symbol;
    } else if (match && site >= match.address + match.stSize) {
      match = null;
    }
  }
  if (match) return match;
  const sorted = [...elf.functionSymbols].sort(
    (left, right) => left.address - right.address,
  );
  let nearest = null;
  for (const symbol of sorted) {
    if (symbol.address <= site) nearest = symbol;
    else break;
  }
  return nearest;
}

function scanDirectCalls(zoned, elf, startAddress, length) {
  const calls = [];
  const offset = startAddress - ELF_BASE;
  const end = offset + length;
  for (let cursor = offset; cursor + 5 <= end; cursor += 1) {
    if (zoned[cursor] !== 0xe8) continue;
    const site = ELF_BASE + cursor;
    const relative = zoned.readInt32LE(cursor + 1);
    const target = (site + 5 + relative) >>> 0;
    const symbol = elf.functionsByAddress.get(target);
    if (!symbol || symbol.name.startsWith('mcount')) continue;
    calls.push({
      site: intHex(site),
      siteAddress: site,
      target: intHex(target),
      targetAddress: target,
      targetName: symbol.name,
      bytesHex: zoned.subarray(cursor, cursor + 5).toString('hex'),
    });
  }
  return calls;
}

function scanTargetCallers(zoned, elf, targetAddress) {
  const text = elf.sections.find((section) => section.name === '.text');
  const start = text.offset;
  const end = text.offset + text.size;
  const matches = [];
  for (let cursor = start; cursor + 5 <= end; cursor += 1) {
    if (zoned[cursor] !== 0xe8) continue;
    const site = ELF_BASE + cursor;
    const target = (site + 5 + zoned.readInt32LE(cursor + 1)) >>> 0;
    if (target !== targetAddress) continue;
    const caller = findContainingFunction(elf, site);
    matches.push({
      site: intHex(site),
      callerName: caller?.name ?? null,
      callerAddress: caller ? intHex(caller.address) : null,
      bytesHex: zoned.subarray(cursor, cursor + 5).toString('hex'),
    });
  }
  return matches;
}

function resolveDispatchTables(zoned, elf) {
  const byName = new Map();
  for (const spec of DISPATCH_TABLE_SPECS) {
    const tableAddress = hexToInt(spec.tableAddress);
    const defaultAddress = hexToInt(spec.defaultAddress);
    const tableOffset = tableAddress - ELF_BASE;
    const raw = zoned.subarray(
      tableOffset,
      tableOffset + spec.entries * 4,
    );
    const rows = [];
    for (let index = 0; index < spec.entries; index += 1) {
      const effect = spec.firstEffect + index;
      const entry = raw.readUInt32LE(index * 4);
      if (entry === defaultAddress) {
        rows.push({
          effect,
          entry: intHex(entry),
          entryAddress: entry,
          isDefault: true,
          target: null,
          targetName: null,
          callSite: null,
          callOffset: null,
          resolved: true,
        });
        continue;
      }
      let resolved = null;
      for (let callOffset = 0; callOffset <= 155; callOffset += 1) {
        const stubOffset = entry - ELF_BASE + callOffset;
        if (stubOffset < 0 || stubOffset + 5 > zoned.length) break;
        if (zoned[stubOffset] !== 0xe8) continue;
        const site = entry + callOffset;
        const target = (site + 5 + zoned.readInt32LE(stubOffset + 1)) >>> 0;
        const symbol = elf.functionsByAddress.get(target);
        if (symbol) {
          resolved = {
            callOffset,
            callSite: intHex(site),
            callSiteAddress: site,
            target,
            targetName: symbol.name,
            targetSymbol: symbol,
            bytesHex: zoned.subarray(stubOffset, stubOffset + 5).toString('hex'),
          };
          break;
        }
      }
      rows.push({
        effect,
        entry: intHex(entry),
        entryAddress: entry,
        isDefault: false,
        target: resolved ? intHex(resolved.target) : null,
        targetName: resolved?.targetName ?? null,
        targetSize: resolved?.targetSymbol.stSize ?? null,
        targetSha256: resolved
          ? sha256(
              zoned.subarray(
                resolved.target - ELF_BASE,
                resolved.target - ELF_BASE + resolved.targetSymbol.stSize,
              ),
            )
          : null,
        callSite: resolved?.callSite ?? null,
        callOffset: resolved?.callOffset ?? null,
        callBytesHex: resolved?.bytesHex ?? null,
        resolved: Boolean(resolved),
      });
    }
    const nonDefaultRows = rows.filter((row) => !row.isDefault);
    const uniqueTargetAddresses = new Set(rows.map((row) => row.entry));
    const uniqueResolvedTargets = new Set(
      nonDefaultRows.filter((row) => row.targetAddress !== null || row.target).map((row) => row.target),
    );
    const uniqueHandlerNames = new Set(
      nonDefaultRows.map((row) => row.targetName).filter(Boolean),
    );
    const defaults = rows.filter((row) => row.isDefault);
    const defaultBytesHex = zoned
      .subarray(defaultAddress - ELF_BASE, defaultAddress - ELF_BASE + 2)
      .toString('hex');
    byName.set(spec.id, {
      ...spec,
      tableAddressValue: tableAddress,
      defaultAddressValue: defaultAddress,
      rawBytes: raw.length,
      actualRawSha256: sha256(raw),
      defaultCountActual: defaults.length,
      nonDefaultCountActual: nonDefaultRows.length,
      uniqueTargetCountActual: uniqueTargetAddresses.size,
      uniqueHandlerCountActual: uniqueResolvedTargets.size,
      uniqueSymbolCountActual: uniqueHandlerNames.size,
      unresolvedCount: nonDefaultRows.filter((row) => !row.resolved).length,
      defaultEffects: defaults.map((row) => row.effect),
      defaultBytesHex,
      rows,
    });
  }
  return byName;
}

function readInput(spec) {
  const absolute = spec.absolutePath
    ?? path.join(repoRoot, ...spec.logicalPath.split('/'));
  if (!fs.existsSync(absolute)) {
    return { exists: false, absolute, buffer: null };
  }
  const stat = fs.lstatSync(absolute);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`frozen input is not a regular non-link file: ${spec.logicalPath}`);
  }
  return { exists: true, absolute, buffer: fs.readFileSync(absolute) };
}

function createAssertionCollector() {
  const assertions = [];
  const ids = new Set();
  return {
    add(area, id, statement, pass, observed) {
      if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
      ids.add(id);
      assertions.push({
        area,
        id,
        statement,
        pass: Boolean(pass),
        observed,
      });
    },
    assertions,
    ids,
  };
}

function inspectDirectory(directory, expectedFiles, { label }) {
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: `${label} directory is missing: ${directory}`,
        files: [],
        unexpectedEntries: [],
        missingExpectedEntries: [...expectedFiles].sort(),
        nonRegularEntries: [],
      };
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: `${label} directory is a symlink-or-junction: ${directory}`,
      files: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      directoryError: `${label} path is not a directory: ${directory}`,
      files: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
    };
  }
  const expected = new Set(expectedFiles);
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const files = [];
  const unexpectedEntries = [];
  const nonRegularEntries = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    const entryStat = fs.lstatSync(entryPath);
    if (entryStat.isSymbolicLink()) {
      nonRegularEntries.push({ name: entry.name, kind: 'symlink-or-junction' });
      if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
      continue;
    }
    if (entryStat.isFile()) {
      files.push(entry.name);
      if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
      continue;
    }
    nonRegularEntries.push({
      name: entry.name,
      kind: entryStat.isDirectory() ? 'directory' : 'other',
    });
    if (!expected.has(entry.name)) unexpectedEntries.push(entry.name);
  }
  const missingExpectedEntries = expectedFiles
    .filter((name) => !files.includes(name))
    .sort();
  return {
    exists: true,
    directoryError: null,
    files: files.sort(),
    unexpectedEntries: unexpectedEntries.sort(),
    missingExpectedEntries,
    nonRegularEntries,
  };
}

function assertExactDirectory(shape, { label }) {
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.nonRegularEntries.map((entry) => entry.name).join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected ${label} entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
  if (shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing ${label} entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  assertSame(shape.files, [...ARTIFACT_NAMES].sort(), `${label} exact file set`);
}

export function computeArtCensus(table, dataBuffer, zoned = null, elf = null) {
  const rows = table.rows;
  const stateCounts = {};
  for (let index = 0; index < table.physicalRowCount; index += 1) {
    const state = intHex(dataBuffer[index * table.recordLength], 2);
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
  }
  const artIds = rows.map((row) => row.ArtID);
  const effectSlots = [];
  for (const row of rows) {
    for (let slot = 1; slot <= 4; slot += 1) {
      effectSlots.push(row[`effect${slot}`]);
    }
  }
  const nonzeroEffects = effectSlots.filter((effect) => effect !== 0);
  const uniqueEffects = [...new Set(nonzeroEffects)].sort((left, right) => left - right);
  const countBy = (values) => {
    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return Object.fromEntries(
      [...counts.entries()]
        .sort(([left], [right]) => String(left).localeCompare(String(right)))
        .map(([key, value]) => [String(key), value]),
    );
  };
  const styles = countBy(rows.map((row) => row.style));
  const vsResist = countBy(rows.map((row) => row.vs_resist));
  const recognizedPassiveEffects = [
    129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140,
    141, 142, 143, 144, 146, 147, 148, 152, 155,
  ];
  const recognizedSet = new Set(recognizedPassiveEffects);
  const hasAnyEffect = (row, predicate) =>
    [1, 2, 3, 4].some((slot) => predicate(row[`effect${slot}`]));
  const artIdListHash = (subsetRows) =>
    sha256(JSON.stringify(subsetRows.map((row) => row.ArtID)));
  const subsets = ART_SUBSET_SPECS.map((spec) => {
    const subsetRows = spec.minEffect === null
      ? rows.filter((row) => hasAnyEffect(row, (effect) => recognizedSet.has(effect)))
      : rows.filter((row) => hasAnyEffect(
          row,
          (effect) => effect >= spec.minEffect && effect <= spec.maxEffect,
        ));
    const subsetStateCounts = { fd: 0, ff: 0 };
    for (const row of subsetRows) {
      const rowIndex = rows.indexOf(row);
      const state = dataBuffer[rowIndex * table.recordLength] === 0xfd ? 'fd' : 'ff';
      subsetStateCounts[state] += 1;
    }
    return {
      ...spec,
      actualRows: subsetRows.length,
      actualStateCounts: subsetStateCounts,
      actualArtIdListSha256: artIdListHash(subsetRows),
    };
  });
  const zeroEffectNonzeroMin = rows
    .map((row) => {
      const allZero = [1, 2, 3, 4].every((slot) => row[`effect${slot}`] === 0);
      const mins = [1, 2, 3, 4].map((slot) => row[`effect${slot}_min`]);
      return allZero && mins.some((min) => min !== 0)
        ? { artId: row.ArtID, mins }
        : null;
    })
    .filter(Boolean);
  const styleFiveNonzeroUnrecognized = rows
    .filter(
      (row) =>
        row.style === 5
        && hasAnyEffect(row, (effect) => effect !== 0 && !recognizedSet.has(effect)),
    )
    .map((row) => ({
      artId: row.ArtID,
      effects: [1, 2, 3, 4].map((slot) => row[`effect${slot}`]),
      style: row.style,
      buffId: row.buff_id,
    }));
  const styleFiveAllZero = rows
    .filter((row) => row.style === 5 && hasAnyEffect(row, (effect) => effect === 0))
    .filter((row) => [1, 2, 3, 4].every((slot) => row[`effect${slot}`] === 0))
    .map((row) => row.ArtID);
  const defaultPassiveEffects = [145, 149, 150, 151, 153, 154];
  const defaultPassiveCounts = Object.fromEntries(
    defaultPassiveEffects.map((effect) => [
      String(effect),
      rows.filter((row) => hasAnyEffect(row, (value) => value === effect)).length,
    ]),
  );
  const directHandlerEffects = zoned && elf
    ? [...resolveDispatchTables(zoned, elf).get('direct').rows
        .filter((row) => !row.isDefault)
        .map((row) => row.effect)]
    : [];
  const directMissingInArt = directHandlerEffects.filter(
    (effect) => !uniqueEffects.includes(effect),
  );
  const zeroArtIdRowIndex = rows.findIndex((row) => row.ArtID === 0);
  return {
    physicalRowCount: table.physicalRowCount,
    activeRows: rows.length,
    recordLength: table.recordLength,
    columnCount: table.columns.length,
    stateCounts,
    zeroArtId: {
      rowIndex: zeroArtIdRowIndex,
      rawState: intHex(dataBuffer[zeroArtIdRowIndex * table.recordLength], 2),
      style: rows[zeroArtIdRowIndex].style,
    },
    uniqueArtIdCountIncludingZero: new Set(artIds).size,
    uniqueNonzeroArtIdCount: new Set(artIds.filter((id) => id !== 0)).size,
    styleCounts: styles,
    vsResistCounts: vsResist,
    nonzeroEffectSlotCount: nonzeroEffects.length,
    uniqueEffectCount: uniqueEffects.length,
    effectMinimum: uniqueEffects[0],
    effectMaximum: uniqueEffects[uniqueEffects.length - 1],
    recognizedPassiveEffects,
    recognizedPassiveRowCount: rows.filter((row) =>
      hasAnyEffect(row, (effect) => recognizedSet.has(effect))).length,
    recognizedPassiveHasZeroEffectId: recognizedSet.has(0),
    recognizedPassiveHasZeroArtId: rows
      .filter((row) => hasAnyEffect(row, (effect) => recognizedSet.has(effect)))
      .some((row) => row.ArtID === 0),
    subsets,
    zeroEffectNonzeroMin,
    zeroEffectRows: rows
      .filter((row) => [1, 2, 3, 4].every((slot) => row[`effect${slot}`] === 0))
      .map((row) => row.ArtID),
    directMissingInArt,
    defaultPassiveEffects,
    defaultPassiveCounts,
    styleFiveNonzeroUnrecognized,
    styleFiveAllZero,
    relevantColumns: [
      'ArtID', 'effect1', 'effect1_min', 'effect1_max', 'effect1_radius',
      'effect2', 'effect3', 'effect4', 'vs_resist', 'buff_id', 'style',
      'effect1_time', 'effected_num', 'effected_deg',
    ].map((name) => {
      const column = table.columns.find((entry) => entry.name === name);
      return {
        name,
        type: column.type,
        dataOffset: column.dataOffset,
        recordWidth: column.recordWidth,
      };
    }),
  };
}

function modelArtSamples(table, dataBuffer) {
  return ART_SAMPLE_SPECS.map((spec) => {
    const rowIndex = table.rows.findIndex((row) => row.ArtID === spec.artId);
    const row = table.rows[rowIndex];
    const raw = dataBuffer.subarray(
      rowIndex * table.recordLength,
      (rowIndex + 1) * table.recordLength,
    );
    const slots = [1, 2, 3, 4].map((slot) => [
      row[`effect${slot}`],
      row[`effect${slot}_min`],
      row[`effect${slot}_max`],
      row[`effect${slot}_radius`],
    ]);
    const observed = {
      artId: spec.artId,
      rowIndex,
      rawState: raw[0],
      slots,
      style: row.style,
      vsResist: row.vs_resist,
      buffId: row.buff_id,
      rawSha256: sha256(raw),
    };
    return {
      expected: spec,
      observed,
      matched:
        rowIndex === spec.rowIndex
        && raw[0] === spec.rawState
        && isDeepStrictEqual(slots, spec.slots)
        && row.style === spec.style
        && row.vs_resist === spec.vsResist
        && row.buff_id === spec.buffId
        && observed.rawSha256 === spec.rawSha256,
    };
  });
}

export function runSkillEffectResourceNumericStaticModels() {
  const resistanceCases = [
    {
      id: 'r0-amount40-d20-b20',
      inputs: {
        amount: 40,
        resistDice: 20,
        ddAbsValue: 20,
        resistMod: 0,
        casterSuccessBonus: 900,
        casterDamageBonusPct: 0,
        victimDamageMultiplier: 1,
      },
      expectedSuccess: 31,
      expectedFailure: 3,
    },
    {
      id: 'r100-amount40-d20-b20',
      inputs: {
        amount: 40,
        resistDice: 20,
        ddAbsValue: 20,
        resistMod: 100,
        casterSuccessBonus: 900,
        casterDamageBonusPct: 0,
        victimDamageMultiplier: 1,
      },
      expectedSuccess: 16,
      expectedFailure: 1,
    },
    {
      id: 'r2-amount40-d19-b200',
      inputs: {
        amount: 40,
        resistDice: 19,
        ddAbsValue: 200,
        resistMod: 2,
        casterSuccessBonus: 150,
        casterDamageBonusPct: 100,
        victimDamageMultiplier: 2,
      },
      expectedSuccess: 298,
      expectedFailure: 119,
    },
    {
      id: 'r0-amount40-d19-b200',
      inputs: {
        amount: 40,
        resistDice: 19,
        ddAbsValue: 200,
        resistMod: 0,
        casterSuccessBonus: 150,
        casterDamageBonusPct: 100,
        victimDamageMultiplier: 2,
      },
      expectedSuccess: 304,
      expectedFailure: 121,
    },
    {
      id: 'r5-negative',
      inputs: {
        amount: 5,
        resistDice: 19,
        ddAbsValue: -300,
        resistMod: 5,
        casterSuccessBonus: 49,
        casterDamageBonusPct: -50.5,
        victimDamageMultiplier: 0.75,
      },
      expectedSuccess: -3,
      expectedFailure: -2,
    },
    {
      id: 'r0-negative',
      inputs: {
        amount: 5,
        resistDice: 19,
        ddAbsValue: -300,
        resistMod: 0,
        casterSuccessBonus: 49,
        casterDamageBonusPct: -50.5,
        victimDamageMultiplier: 0.75,
      },
      expectedSuccess: -3,
      expectedFailure: -2,
    },
  ];
  const resistanceGoldens = resistanceCases.map((entry) => {
    const success = modelResistance({
      ...entry.inputs,
      casterRollGate: 94,
      roll: 99,
    });
    const failure = modelResistance({
      ...entry.inputs,
      casterRollGate: 94,
      roll: 100,
    });
    return {
      ...entry,
      success,
      failure,
      matched:
        success.result === entry.expectedSuccess
        && failure.result === entry.expectedFailure
        && success.outFlag === 1
        && failure.outFlag === 0,
    };
  });
  const gateCases = [
    { gate: 94, roll: 99, expected: true },
    { gate: 94, roll: 100, expected: false },
    { gate: 95, roll: 100, expected: true },
    { gate: -5, roll: 1, expected: false },
  ].map((entry) => {
    const result = modelResistance({
      amount: 40,
      resistDice: 20,
      ddAbsValue: 20,
      resistMod: 0,
      casterSuccessBonus: 900,
      casterDamageBonusPct: 0,
      victimDamageMultiplier: 1,
      casterRollGate: entry.gate,
      roll: entry.roll,
    });
    return { ...entry, success: result.success, outFlag: result.outFlag, matched: result.success === entry.expected };
  });
  const directFormulaGoldens = [
    {
      id: 'common-amount-clamp',
      inputs: [
        { objectAmount: -7, spawnSkill: 99 },
        { objectAmount: null, spawnSkill: 42 },
      ],
      actual: [
        commonArtAmount({ objectAmount: -7, spawnSkill: 99 }),
        commonArtAmount({ objectAmount: null, spawnSkill: 42 }),
      ],
      expected: [0, 42],
    },
    {
      id: 'expected-row',
      inputs: { amount: 10, casterLevel: 50 },
      actual: expectedArtRow({ amount: 10, casterLevel: 50 }),
      expected: 75,
    },
    {
      id: 'interpolation',
      inputs: { amount: 5, artLevel: 2, min: -25, max: 10 },
      actual: interpolateArtAmount({ amount: 5, artLevel: 2, min: -25, max: 10 }),
      expected: 80,
    },
    {
      id: 'dotpoint-ordering',
      inputs: { tableValue: 100, interpolated: 500, stat: 40 },
      actual: modelGeneralDotpoint({ tableValue: 100, interpolated: 500, stat: 40 }),
      expected: 1,
    },
    {
      id: 'hitpoint-ordering',
      inputs: { tableValue: 100, stat: 40 },
      actual: modelGeneralHitpoint({ tableValue: 100, stat: 40 }),
      expected: 0,
    },
    {
      id: 'general-random-double-truncation',
      inputs: { interpolated: 500, stat: 40, resistDice: 35, victimMultiplier: 10 },
      actual: modelGeneralRandom({ interpolated: 500, stat: 40, resistDice: 35, victimMultiplier: 10 }),
      expected: 1390,
    },
    {
      id: 'general-random-quarter-multiplier',
      inputs: { interpolated: 500, stat: 40, resistDice: 35, victimMultiplier: 0.25 },
      actual: modelGeneralRandom({ interpolated: 500, stat: 40, resistDice: 35, victimMultiplier: 0.25 }),
      expected: 34,
    },
    {
      id: 'general-nonrandom',
      inputs: { interpolated: 500, stat: 40 },
      actual: modelGeneralNonrandom({ interpolated: 500, stat: 40 }),
      expected: 199,
    },
    {
      id: 'fixed-identity',
      inputs: { interpolated: 123 },
      actual: 123,
      expected: 123,
    },
    {
      id: 'resist-dice-roll',
      inputs: { amount: 40, resistDice: 20 },
      actual: modelResistDiceRoll({ amount: 40, resistDice: 20 }),
      expected: 15,
    },
    {
      id: 'dd-counter-resist-truncation',
      inputs: { tableValue: 150, artMin: -25 },
      actual: modelDdCounterResist({ tableValue: 150, artMin: -25 }),
      expected: -37,
    },
    {
      id: 'standard-hate-level100',
      inputs: { casterLevel: 100 },
      actual: modelStandardHate(100),
      expected: 400,
    },
    {
      id: 'standard-hate-level25',
      inputs: { casterLevel: 25 },
      actual: modelStandardHate(25),
      expected: 50,
    },
  ].map((entry) => ({
    ...entry,
    matched: isDeepStrictEqual(entry.actual, entry.expected),
  }));
  const accessorGoldens = [
    {
      id: 'art-clamp-high',
      actual: artTableOffset(3, 258),
      expected: 4076,
    },
    {
      id: 'stats-clamp-high',
      actual: statsBonusTableOffset(3, 258),
      expected: 32524,
    },
    {
      id: 'skill-bonus-10-column-stride',
      actual: skillBonusTableOffset(7, 34),
      expected: 1348,
    },
    {
      id: 'dd-abs-clamp-high',
      actual: ddAbsTableOffset(2, 300),
      expected: 8200,
    },
    {
      id: 'dd-counter-header-and-stride',
      actual: {
        clampLow: ddCounterResistTableOffset(0),
        clampHigh: ddCounterResistTableOffset(201),
        level200: ddCounterResistTableOffset(200),
      },
      expected: { clampLow: 4, clampHigh: 1596, level200: 1596 },
    },
    {
      id: 'strength-row-clamp',
      actual: {
        clampLow: strengthTableOffset(2, 0),
        clampHigh: strengthTableOffset(2, 103),
      },
      expected: { clampLow: 8, clampHigh: 3176 },
    },
    {
      id: 'strength-mod-row-clamp',
      actual: {
        level3: strengthModTableOffset(2, 3),
        clampHigh: strengthModTableOffset(2, 9),
      },
      expected: { level3: 80, clampHigh: 80 },
    },
  ].map((entry) => ({
    ...entry,
    matched: isDeepStrictEqual(entry.actual, entry.expected),
  }));
  const behaviorFixtures = {
    burnMana: {
      update: modelBurnResource({
        resource: 'mp',
        current: 100,
        max: 120,
        delta: -36,
        rawKind: 4,
        notify: 1,
      }),
      hate: modelBurnHateHalf(modelStandardHate(100)),
      hostileMemory: modelHostileMemory({ mode: 1, victimRawKind: 4 }),
    },
    burnStaminaPlayer: {
      update: modelBurnResource({
        resource: 'sp',
        current: 30,
        max: 100,
        delta: -38,
        rawKind: 2,
        notify: 1,
      }),
      hate: modelBurnHateHalf(modelStandardHate(25)),
      hostileMemory: modelHostileMemory({ mode: 0, victimRawKind: 2 }),
    },
    resistDiceRoll: modelResistDiceRoll({ amount: 40, resistDice: 20 }),
    hpdrain: {
      gate: { negativeContinues: -1 < 0, zeroStops: 0 < 0 },
      leech: modelHpdrainLeech({ skillBonus: 25, reference: 400 }),
      selfHeal: modelHpdrainSelfHeal({ currentHp: 950, maxHp: 1000, leech: 99 }),
      resistanceOutFlagRead: false,
    },
    eventBranchContract: {
      healdmgUsesOutFlagToSelectEventWord: true,
      eventWords: [0x10, 0x07],
      procHealDrainPropagateOutFlag: true,
    },
  };
  const passiveFixtures = {
    slotAddresses: passiveSlotAddresses(0x1000, 29, 0),
    slotAddressesEffect3: passiveSlotAddresses(0x1000, 29, 3),
    attributePassiveHighClamp: modelPassiveAttribute({
      effect: 129,
      raw: 244,
      amount: 20,
      operation: 'passive',
    }),
    attributeDepassiveLowClamp: modelPassiveAttribute({
      effect: 133,
      raw: 5,
      amount: 10,
      operation: 'depassive',
    }),
    passiveHpPlayerNotify: modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 0,
      passiveSlot: 4,
      deadFlag: false,
      amount: 50,
      rawMaxHp: 1000,
      rawKind: 2,
      notifyFlag: 1,
    }),
    passiveHpNonPlayer: modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 1,
      passiveSlot: 5,
      deadFlag: false,
      amount: 50,
      rawMaxHp: 1000,
      rawKind: 4,
      notifyFlag: 1,
    }),
    passiveHpDeadGuard: modelPassiveHp({
      actorPresent: true,
      artPresent: true,
      effectIndex: 0,
      passiveSlot: 0,
      deadFlag: true,
      amount: 50,
      rawMaxHp: 1000,
      rawKind: 2,
      notifyFlag: 1,
    }),
    depassiveHpClamp: modelDepassiveHp({
      actorPresent: true,
      deadFlag: false,
      amount: 120,
      rawMaxHp: 100,
    }),
    passiveStrengthPlayerNotify: modelPassiveStrength({
      rawStrength: 244,
      amount: 20,
      rawKind: 2,
      notifyFlag: 1,
    }),
    passiveStrengthNonPlayer: modelPassiveStrength({
      rawStrength: 100,
      amount: 25,
      rawKind: 4,
      notifyFlag: 1,
    }),
  };
  const passiveModelExpectations = {
    slotAddresses: {
      record: 0x2230,
      artId: 0x2230,
      effect: 0x2234,
      amount: 0x223c,
    },
    slotAddressesEffect3: {
      record: 0x2230,
      artId: 0x2230,
      effect: 0x223a,
      amount: 0x2248,
    },
    attributePassiveHighClamp: {
      rawAfter: 264,
      derivedAfter: 255,
    },
    attributeDepassiveLowClamp: {
      rawAfter: -5,
      derivedAfter: 0,
    },
    passiveHpPlayerNotify: {
      rawAfter: 1050,
      calls: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
    },
    passiveHpNonPlayer: {
      rawAfter: 1050,
      calls: ['spawn_adjust_cmaxhp'],
    },
    depassiveHpClamp: {
      rawAfter: 0,
      calls: ['spawn_adjust_cmaxhp', 'spawn_set_dirty_hp'],
    },
    passiveStrengthPlayerNotify: {
      rawAfter: 264,
      derivedAfter: 255,
      calls: [
        'spawn_adjust_damage:1',
        'spawn_change_modspeed:1',
        'send_spawn_update_basicstat:1',
      ],
    },
    passiveStrengthNonPlayer: {
      rawAfter: 125,
      derivedAfter: 125,
      calls: ['spawn_adjust_damage:0', 'spawn_change_modspeed:0'],
    },
  };
  return {
    resistanceGoldens,
    gateCases,
    directFormulaGoldens,
    accessorGoldens,
    behaviorFixtures,
    passiveFixtures,
    passiveModelExpectations,
  };
}

export function verifySkillEffectResourceNumericStaticEvidence() {
  const collector = createAssertionCollector();
  const loaded = new Map();
  for (const spec of INPUT_SPECS) {
    const result = readInput(spec);
    const pass =
      result.exists
      && result.buffer.length === spec.bytes
      && countLines(result.buffer) === spec.lines
      && sha256(result.buffer) === spec.sha256;
    collector.add(
      'dependency',
      `dependency.${spec.id}`,
      `${spec.logicalPath} exists as regular file and matches frozen bytes/lines/SHA-256`,
      pass,
      {
        exists: result.exists,
        bytes: result.buffer?.length ?? null,
        lines: result.buffer ? countLines(result.buffer) : null,
        sha256: result.buffer ? sha256(result.buffer) : null,
      },
    );
    if (result.exists) loaded.set(spec.id, result.buffer);
  }
  collector.add(
    'dependency',
    'dependency.census',
    'all 18 frozen dependency identities are present and exact',
    collector.assertions.every((entry) => entry.pass),
    { count: INPUT_SPECS.length },
  );

  const parsedEvidence = {
    e99: JSON.parse(loaded.get('e99_evidence').toString('utf8')),
    e109: JSON.parse(loaded.get('e109_evidence').toString('utf8')),
    e120: JSON.parse(loaded.get('e120_evidence').toString('utf8')),
    e125: JSON.parse(loaded.get('e125_evidence').toString('utf8')),
    e128: JSON.parse(loaded.get('e128_evidence').toString('utf8')),
  };
  const frozenSummaries = {
    e99: parsedEvidence.e99.summary,
    e109: parsedEvidence.e109.summary,
    e120: parsedEvidence.e120.summary,
    e125: parsedEvidence.e125.summary,
    e128: parsedEvidence.e128.summary,
  };
  const frozenChecks = [
    ['e99', frozenSummaries.e99.total === 1547 && frozenSummaries.e99.passed === 1547 && frozenSummaries.e99.failed === 0],
    ['e109', frozenSummaries.e109.total === 1064 && frozenSummaries.e109.passed === 1064 && frozenSummaries.e109.failed === 0 && frozenSummaries.e109.uniqueIds === 1064],
    ['e120', frozenSummaries.e120.assertionCount === 308 && frozenSummaries.e120.passedAssertions === 308 && frozenSummaries.e120.failedAssertionCount === 0],
    ['e125', frozenSummaries.e125.assertionCount === 183 && frozenSummaries.e125.passedAssertions === 183 && frozenSummaries.e125.failedAssertionCount === 0],
    ['e128', frozenSummaries.e128.assertionCount === 275 && frozenSummaries.e128.passedAssertions === 275 && frozenSummaries.e128.failedAssertionCount === 0],
  ];
  for (const [id, pass] of frozenChecks) {
    collector.add(
      'frozen.summary',
      `frozen.${id}`,
      `frozen ${id} assertion summary remains intact`,
      pass,
      frozenSummaries[id],
    );
  }
  collector.add(
    'frozen.summary',
    'frozen.census',
    'all five frozen evidence summaries retain failed=0 and exact counts',
    frozenChecks.every(([, pass]) => pass),
    { count: frozenChecks.length },
  );

  const zoned = loaded.get('zoned');
  const elf = parseElf32(zoned);
  const headerChecks = [
    ['elf.identity', elf.header.magic === '7f454c46' && elf.header.class === 1 && elf.header.data === 1 && elf.header.version === 1 && elf.header.osabi === 0],
    ['elf.type-machine', elf.header.type === 2 && elf.header.machine === 3 && elf.header.elfVersion === 1],
    ['elf.layout', elf.header.entry === 0x0804a250 && elf.header.programHeaderOffset === 52 && elf.header.sectionHeaderOffset === 0x00318848],
    ['elf.section-header-geometry', elf.header.sectionHeaderEntrySize === 40 && elf.header.sectionHeaderCount === 29 && elf.header.sectionNameIndex === 26],
    ['elf.program-header-geometry', elf.header.programHeaderEntrySize === 32 && elf.header.programHeaderCount === 6],
  ];
  for (const [id, pass] of headerChecks) {
    collector.add('elf.header', id, `${id} matches canonical ELF32/i386 header`, pass, elf.header);
  }
  const execLoad = elf.programHeaders.find(
    (entry) => entry.type === 1 && entry.offset === 0 && entry.virtualAddress === 0x08048000,
  );
  const dataLoad = elf.programHeaders.find(
    (entry) => entry.type === 1 && entry.offset === 0x11f000 && entry.virtualAddress === 0x08167000,
  );
  collector.add(
    'elf.program-header',
    'ph.exec-load',
    'executable PT_LOAD matches file offset/VA/file size/alignment',
    Boolean(
      execLoad
      && execLoad.fileSize === 1_172_706
      && execLoad.memorySize === 1_172_706
      && execLoad.flags === 5
      && execLoad.alignment === 4096
    ),
    execLoad ?? null,
  );
  collector.add(
    'elf.program-header',
    'ph.data-load',
    'data PT_LOAD matches file offset/VA/file size/memory size/alignment',
    Boolean(
      dataLoad
      && dataLoad.fileSize === 78_272
      && dataLoad.memorySize === 398_884_032
      && dataLoad.flags === 6
      && dataLoad.alignment === 4096
    ),
    dataLoad ?? null,
  );
  const sectionSpecs = [
    { name: '.text', type: 1, address: 0x0804a250, offset: 0x2250, size: 1_004_384, entrySize: 0, sha256: '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f' },
    { name: '.rodata', type: 1, address: 0x0813f5e0, offset: 0xf75e0, size: 159_490, entrySize: 0, sha256: 'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7' },
    { name: '.data', type: 1, address: 0x08167000, offset: 0x11f000, size: 77_472, entrySize: 0, sha256: '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd' },
    { name: '.bss', type: 8, address: 0x0817a1c0, offset: 0x1321c0, size: 398_805_760, entrySize: 0, sha256: null },
    { name: '.shstrtab', type: 3, address: 0, offset: 0x318768, size: 222, entrySize: 0, sha256: '3f8b42fc4278e523215145b23be7a29d3f67d45049f28c60fd78b43d37dccd53' },
    { name: '.symtab', type: 2, address: 0, offset: 0x318cd0, size: 61_792, entrySize: 16, sha256: '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c' },
    { name: '.strtab', type: 3, address: 0, offset: 0x327e30, size: 71_719, entrySize: 0, sha256: 'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891' },
  ];
  for (const spec of sectionSpecs) {
    const actual = elf.sections.find((section) => section.name === spec.name);
    const pass = Boolean(
      actual
      && actual.type === spec.type
      && actual.address === spec.address
      && actual.offset === spec.offset
      && actual.size === spec.size
      && actual.entrySize === spec.entrySize
      && actual.sha256 === spec.sha256
    );
    collector.add(
      'elf.section',
      `section.${spec.name.slice(1)}`,
      `${spec.name} bounds, type and SHA-256 match`,
      pass,
      actual
        ? {
            type: actual.type,
            address: actual.address,
            offset: actual.offset,
            size: actual.size,
            entrySize: actual.entrySize,
            sha256: actual.sha256,
          }
        : null,
    );
  }
  collector.add(
    'elf.header',
    'elf.symbol-census',
    'ELF symbol table contains 3862 symbols and 2982 STT_FUNC entries over 2981 distinct code addresses',
    elf.symbolCount === 3862
      && elf.functionSymbols.length === 2982
      && elf.distinctFunctionAddresses.length === 2981,
    {
      symbolCount: elf.symbolCount,
      functionSymbols: elf.functionSymbols.length,
      distinctFunctionAddresses: elf.distinctFunctionAddresses.length,
    },
  );

  const spans = FUNCTION_SPECS.map((spec) => {
    const addressValue = hexToInt(spec.address);
    const symbol = elf.functionSymbols.find(
      (entry) => entry.name === spec.name && entry.address === addressValue,
    );
    const nextAddress = elf.nextAddressByAddress.get(addressValue) ?? null;
    const actualSpan = nextAddress === null ? null : nextAddress - addressValue;
    const offset = addressValue - ELF_BASE;
    const actualSha =
      symbol ? sha256(zoned.subarray(offset, offset + symbol.stSize)) : null;
    const actualSpanSha =
      actualSpan === null
        ? null
        : sha256(zoned.subarray(offset, offset + actualSpan));
    const matched = Boolean(
      symbol
      && symbol.stSize === spec.stSize
      && actualSpan === spec.span
      && actualSha === spec.sha256
      && actualSpanSha === spec.spanSha256
    );
    collector.add(
      'elf.span',
      `span.${spec.name}`,
      `${spec.name} @0x${spec.address} stSize/span and raw SHA-256 match`,
      matched,
      {
        address: spec.address,
        stSize: symbol?.stSize ?? null,
        span: actualSpan,
        sha256: actualSha,
        spanSha256: actualSpanSha,
      },
    );
    return {
      name: spec.name,
      address: spec.address,
      stSize: symbol?.stSize ?? null,
      span: actualSpan,
      sha256: actualSha,
      spanSha256: actualSpanSha,
      matched,
    };
  });
  collector.add(
    'elf.span',
    'span.census',
    `all ${FUNCTION_SPECS.length} representative spans match exact symbol geometry and bytes`,
    spans.every((entry) => entry.matched),
    { count: spans.length },
  );

  const constants = CONSTANT_SPECS.map((spec) => {
    const address = hexToInt(spec.address);
    const width = spec.type === 'f64' ? 8 : 4;
    const actualBytes = zoned.subarray(address - ELF_BASE, address - ELF_BASE + width);
    const actualValue = typedConstantValue(actualBytes, 0, spec.type);
    const matched =
      actualBytes.toString('hex') === spec.bytesHex
      && sameValue(actualValue, spec.value);
    collector.add(
      'elf.constant',
      `constant.${spec.id}`,
      `${spec.id} @0x${spec.address} raw bytes and ${spec.type} value match`,
      matched,
      { bytesHex: actualBytes.toString('hex'), value: actualValue },
    );
    return {
      ...spec,
      actualBytesHex: actualBytes.toString('hex'),
      actualValue,
      matched,
    };
  });
  collector.add(
    'elf.constant',
    'constant.census',
    `all ${CONSTANT_SPECS.length} numeric constants match bytes and typed values`,
    constants.every((entry) => entry.matched),
    { count: constants.length },
  );

  const defaultAnchors = DISPATCH_TABLE_SPECS.map((spec) => {
    const address = hexToInt(spec.defaultAddress);
    const actual = zoned.subarray(address - ELF_BASE, address - ELF_BASE + 2);
    const matched = actual.toString('hex') === 'c9c3';
    collector.add(
      'elf.anchor',
      `anchor.default.${spec.id}`,
      `${spec.id} table default @0x${spec.defaultAddress} is leave/ret no-op`,
      matched,
      { bytesHex: actual.toString('hex') },
    );
    return { id: spec.id, address: spec.defaultAddress, bytesHex: actual.toString('hex'), matched };
  });
  const wrapperPrefixes = DISPATCH_TABLE_SPECS.map((spec) => {
    const address = hexToInt(spec.wrapperAddress);
    const actual = zoned.subarray(address - ELF_BASE, address - ELF_BASE + 18);
    const matched = actual.toString('hex') === spec.wrapperPrefix;
    collector.add(
      'elf.anchor',
      `anchor.wrapper.${spec.id}`,
      `${spec.id} wrapper first 18 bytes match frozen stack-frame/bootstrap-call prefix`,
      matched,
      { bytesHex: actual.toString('hex'), expectedHex: spec.wrapperPrefix },
    );
    return {
      id: spec.id,
      address: spec.wrapperAddress,
      bytesHex: actual.toString('hex'),
      expectedHex: spec.wrapperPrefix,
      matched,
    };
  });
  const accessorAnchors = ACCESSOR_SPECS.map((spec) => {
    const address = hexToInt(spec.address);
    const bytes = zoned.subarray(
      address - ELF_BASE,
      address - ELF_BASE + FUNCTION_BY_NAME[spec.name].stSize,
    );
    const expected = Buffer.from(spec.baseSequence, 'hex');
    const byteOffset = bytes.indexOf(expected);
    const matched = byteOffset >= 0;
    collector.add(
      'elf.anchor',
      `anchor.accessor.${spec.name}`,
      `${spec.name} contains base-address load/read sequence ${spec.baseSequence}`,
      matched,
      { bytesHex: expected.toString('hex'), byteOffset },
    );
    return {
      name: spec.name,
      address: spec.address,
      bytesHex: expected.toString('hex'),
      byteOffset,
      matched,
    };
  });

  const dispatchTables = resolveDispatchTables(zoned, elf);
  const dispatchEvidence = {};
  for (const spec of DISPATCH_TABLE_SPECS) {
    const actual = dispatchTables.get(spec.id);
    const tableAddress = hexToInt(spec.tableAddress);
    const tableEnd = tableAddress + spec.entries * 4;
    const inExecLoad = Boolean(
      execLoad
      && tableAddress >= execLoad.virtualAddress
      && tableEnd <= execLoad.virtualAddress + execLoad.fileSize,
    );
    collector.add(
      'table.dispatch',
      `dispatch.${spec.id}.raw`,
      `${spec.id} raw table SHA-256 matches`,
      actual.actualRawSha256 === spec.rawSha256,
      { bytes: actual.rawBytes, sha256: actual.actualRawSha256 },
    );
    collector.add(
      'table.dispatch',
      `dispatch.${spec.id}.exec-load`,
      `${spec.id} table lies entirely in executable PT_LOAD`,
      inExecLoad,
      { tableAddress: spec.tableAddress, tableEnd: intHex(tableEnd) },
    );
    collector.add(
      'table.dispatch',
      `dispatch.${spec.id}.bounds`,
      `${spec.id} default/non-default counts match frozen table geometry`,
      actual.defaultCountActual === spec.defaultCount
        && actual.nonDefaultCountActual === spec.nonDefaultCount
        && actual.defaultBytesHex === 'c9c3',
      {
        defaultCount: actual.defaultCountActual,
        nonDefaultCount: actual.nonDefaultCountActual,
        defaultBytesHex: actual.defaultBytesHex,
      },
    );
    collector.add(
      'table.dispatch',
      `dispatch.${spec.id}.resolution`,
      `${spec.id} non-default stubs resolve exactly to STT_FUNC targets`,
      actual.unresolvedCount === 0
        && actual.uniqueTargetCountActual === spec.uniqueTargets
        && actual.uniqueHandlerCountActual === spec.uniqueHandlers
        && actual.uniqueSymbolCountActual === spec.uniqueHandlers,
      {
        unresolvedCount: actual.unresolvedCount,
        uniqueTargets: actual.uniqueTargetCountActual,
        uniqueHandlers: actual.uniqueHandlerCountActual,
      },
    );
    collector.add(
      'table.dispatch',
      `dispatch.${spec.id}.symbols`,
      `${spec.id} handler symbol names are unique and carry the expected prefix`,
      actual.rows
        .filter((row) => !row.isDefault)
        .every((row) => row.targetName?.startsWith(spec.handlerPrefix))
        && new Set(
          actual.rows.filter((row) => !row.isDefault).map((row) => row.targetName),
        ).size === spec.uniqueHandlers,
      { prefix: spec.handlerPrefix },
    );
    dispatchEvidence[spec.id] = actual;
  }
  const passiveDefaultEffects = dispatchEvidence.passive.defaultEffects;
  collector.add(
    'table.dispatch',
    'dispatch.passive-defaults',
    'passive/depassive default effects are exactly 145,149,150,151,153,154',
    isDeepStrictEqual(passiveDefaultEffects, [145, 149, 150, 151, 153, 154])
      && isDeepStrictEqual(
        dispatchEvidence.depassive.defaultEffects,
        [145, 149, 150, 151, 153, 154],
      ),
    { passive: passiveDefaultEffects, depassive: dispatchEvidence.depassive.defaultEffects },
  );
  const buffEffects = dispatchEvidence.buff.rows
    .filter((row) => !row.isDefault)
    .map((row) => row.effect);
  const debuffEffects = dispatchEvidence.debuff.rows
    .filter((row) => !row.isDefault)
    .map((row) => row.effect);
  const buffExtraEffects = buffEffects.filter((effect) => !debuffEffects.includes(effect));
  const debuffExtraEffects = debuffEffects.filter((effect) => !buffEffects.includes(effect));
  collector.add(
    'table.dispatch',
    'dispatch.buff-debuff-relation',
    'buff has exactly three extra effects 123/124/125 and debuff has no independent non-default entry',
    isDeepStrictEqual(buffExtraEffects, [123, 124, 125])
      && debuffExtraEffects.length === 0,
    { buffExtraEffects, debuffExtraEffects },
  );
  const passiveEffects = dispatchEvidence.passive.rows
    .filter((row) => !row.isDefault)
    .map((row) => row.effect);
  const depassiveEffects = dispatchEvidence.depassive.rows
    .filter((row) => !row.isDefault)
    .map((row) => row.effect);
  collector.add(
    'table.dispatch',
    'dispatch.passive-depassive-relation',
    'passive and depassive expose the same 21 non-default effects',
    isDeepStrictEqual(passiveEffects, depassiveEffects),
    { passiveEffects, depassiveEffects },
  );

  const e99PassiveContract = parsedEvidence.e99.binaryEvidence.server.passiveContract;
  const e99Handlers = new Map(
    (e99PassiveContract.handlers ?? []).map((entry) => [entry.effect, entry]),
  );
  const e99PassiveComparison = dispatchEvidence.passive.rows
    .filter((row) => !row.isDefault)
    .map((row) => {
      const frozen = e99Handlers.get(row.effect);
      const expectedEntry = frozen ? hexToInt(frozen.entry) : null;
      const targetAddress = hexToInt(row.target);
      const matched = Boolean(
        frozen
        && frozen.effect === row.effect
        && frozen.symbol === row.targetName
        && expectedEntry === targetAddress
        && frozen.size === row.targetSize
        && frozen.sha256 === row.targetSha256
      );
      collector.add(
        'table.passive-e99',
        `passive.e99.${row.effect}`,
        `effect ${row.effect} ${row.targetName} matches frozen E99 symbol/entry/size/hash`,
        matched,
        {
          effect: row.effect,
          canonicalSymbol: row.targetName,
          canonicalEntry: row.target,
          canonicalStubEntry: row.entry,
          canonicalSize: row.targetSize,
          canonicalSha256: row.targetSha256,
          e99Symbol: frozen?.symbol ?? null,
          e99Entry: frozen?.entry ?? null,
          e99Size: frozen?.size ?? null,
          e99Sha256: frozen?.sha256 ?? null,
          actorOffset: frozen?.actorOffset ?? null,
        },
      );
      return {
        effect: row.effect,
        symbol: row.targetName,
        entry: row.target,
        stubEntry: row.entry,
        size: row.targetSize,
        sha256: row.targetSha256,
        e99ActorOffset: frozen?.actorOffset ?? null,
        e99Semantic: frozen?.semantic ?? null,
        matched,
      };
    });
  collector.add(
    'table.passive-e99',
    'passive.e99.census',
    'all 21 canonical passive dispatch targets match the frozen E99 handler contract',
    e99PassiveComparison.length === 21
      && e99Handlers.size === 21
      && e99PassiveComparison.every((entry) => entry.matched),
    { count: e99PassiveComparison.length, e99HandlerCount: e99Handlers.size },
  );
  const e99Slots = e99PassiveContract.cast?.slots;
  collector.add(
    'table.passive-e99',
    'passive.e99.slot-geometry',
    'canonical passive AoS geometry matches E99 actor+0xe90 stride 0x20, 4 effect u16 and 4 amount i32 slots',
    Boolean(
      e99Slots
      && e99Slots.artIdBaseOffset === 'actor+0xe90'
      && e99Slots.artIdStrideBytes === 32
      && e99Slots.effectIdBaseOffset === 'actor+0xe94'
      && e99Slots.effectSlotStrideBytes === 2
      && e99Slots.amountBaseOffset === 'actor+0xe9c'
      && e99Slots.amountSlotStrideBytes === 4
      && e99Slots.maximum === 30
      && e99Slots.effectSlotsPerArt === 4
    ),
    e99Slots ?? null,
  );

  const callsByFunction = {};
  for (const spec of FUNCTION_SPECS) {
    const address = hexToInt(spec.address);
    callsByFunction[spec.name] = scanDirectCalls(
      zoned,
      elf,
      address,
      spec.stSize,
    );
  }
  for (const spec of DISPATCH_TABLE_SPECS) {
    const table = dispatchEvidence[spec.id];
    const expectedTargets = [
      ...new Set(
        table.rows.filter((row) => !row.isDefault).map((row) => row.targetName),
      ),
    ].sort();
    const actualTargets = [
      ...new Set(callsByFunction[spec.wrapperName].map((call) => call.targetName)),
    ].sort();
    collector.add(
      'callgraph',
      `callgraph.wrapper.${spec.id}`,
      `${spec.wrapperName} directly calls exactly the ${expectedTargets.length} non-default table handler symbols`,
      isDeepStrictEqual(actualTargets, expectedTargets),
      { expectedCount: expectedTargets.length, actualCount: actualTargets.length },
    );
  }
  const wrapperCallerEvidence = {};
  for (const spec of WRAPPER_CALLER_SPECS) {
    const wrapperAddress = hexToInt(FUNCTION_BY_NAME[spec.wrapper].address);
    const callers = scanTargetCallers(zoned, elf, wrapperAddress);
    const sites = callers.map((entry) => entry.site).sort();
    const callerNames = callers.map((entry) => entry.callerName);
    const matched =
      isDeepStrictEqual(sites, [...spec.sites].sort())
      && isDeepStrictEqual(callerNames, spec.callers);
    collector.add(
      'callgraph',
      `callgraph.callers.${spec.wrapper}`,
      `${spec.wrapper} has exactly the frozen direct caller sites and containing functions`,
      matched,
      { sites, callerNames },
    );
    wrapperCallerEvidence[spec.wrapper] = callers;
  }
  const requiredCallEvidence = [];
  for (const spec of REQUIRED_FUNCTION_CALLS) {
    const calls = callsByFunction[spec.name] ?? [];
    const names = new Set(calls.map((entry) => entry.targetName));
    const missing = spec.targets.filter((target) => !names.has(target));
    const matched = missing.length === 0;
    collector.add(
      'callgraph',
      `callgraph.required.${spec.name}`,
      `${spec.name} retains all ${spec.targets.length} required direct targets`,
      matched,
      { missing, targets: spec.targets },
    );
    requiredCallEvidence.push({
      name: spec.name,
      requiredTargets: spec.targets,
      missing,
      calls,
      matched,
    });
  }

  const artFrm = loaded.get('art_frm');
  const artMyd = loaded.get('art_myd');
  const artTable = readArtTable(artFrm, artMyd);
  const artCensus = computeArtCensus(artTable, artMyd, zoned, elf);
  const artSchemaChecks = [
    ['art.frm.header', artFrm.length >= 0x1000 && artFrm[0] === 0xfe && artFrm[1] === 0x01 && artTable.frmVersion === 9 && artTable.mysqlVersionId === 50015],
    ['art.frm.geometry', artTable.ioSize === 4096 && artTable.recordLength === 624 && artTable.columns.length === 162],
    ['art.myd.stride', artMyd.length === artTable.physicalRowCount * artTable.recordLength && artTable.physicalRowCount === 3889],
    ['art.columns.contiguous', artTable.columns[0].dataOffset === 1 && artTable.columns[artTable.columns.length - 1].dataOffset + artTable.columns[artTable.columns.length - 1].recordWidth === 624],
    ['art.relevant-offsets', artTable.columns.find((column) => column.name === 'ArtID')?.dataOffset === 1 && artTable.columns.find((column) => column.name === 'effect1')?.dataOffset === 30 && artTable.columns.find((column) => column.name === 'effect4_radius')?.dataOffset === 84 && artTable.columns.find((column) => column.name === 'style')?.dataOffset === 603],
  ];
  for (const [id, pass] of artSchemaChecks) {
    collector.add('art.schema', id, `${id} matches Art.frm/MYD physical geometry`, pass, {
      recordLength: artTable.recordLength,
      physicalRowCount: artTable.physicalRowCount,
      columnCount: artTable.columns.length,
    });
  }
  const censusChecks = [
    ['census.rows', artCensus.physicalRowCount === 3889 && artCensus.stateCounts.fd === 2155 && artCensus.stateCounts.ff === 1734],
    ['census.art-ids', artCensus.uniqueArtIdCountIncludingZero === 3889 && artCensus.uniqueNonzeroArtIdCount === 3888 && artCensus.zeroArtId.rowIndex === 984 && artCensus.zeroArtId.rawState === 'fd' && artCensus.zeroArtId.style === 0],
    ['census.styles', isDeepStrictEqual(artCensus.styleCounts, { 0: 99, 1: 3055, 2: 595, 4: 10, 5: 130 })],
    ['census.effects', artCensus.nonzeroEffectSlotCount === 6045 && artCensus.uniqueEffectCount === 111 && artCensus.effectMinimum === 1 && artCensus.effectMaximum === 156],
    ['census.direct-missing', isDeepStrictEqual(artCensus.directMissingInArt, [30, 71])],
    ['census.zero-effect-min', isDeepStrictEqual(artCensus.zeroEffectNonzeroMin, [
      { artId: 6261, mins: [-25, 0, 0, 0] },
      { artId: 6262, mins: [-20, 0, 0, 0] },
      { artId: 6263, mins: [-25, 0, 0, 0] },
    ])],
    ['census.zero-effect-rows', artCensus.zeroEffectRows.length === 212 && sha256(JSON.stringify(artCensus.zeroEffectRows)) === '5ebe31c606cae9fa05332eac667b0547205d9fd0d9029d9b881039ed56fd1cd3'],
    ['census.recognized-passive', artCensus.recognizedPassiveRowCount === 109 && artCensus.recognizedPassiveHasZeroEffectId === false && artCensus.recognizedPassiveHasZeroArtId === false],
    ['census.default-passive-effects-present', isDeepStrictEqual(artCensus.defaultPassiveCounts, { 145: 10, 149: 5, 150: 1, 151: 10, 153: 10, 154: 10 })],
    ['census.style5-unrecognized', artCensus.styleFiveNonzeroUnrecognized.length === 11 && isDeepStrictEqual(artCensus.styleFiveNonzeroUnrecognized.map((entry) => entry.artId), [3270, 2701, 2702, 2703, 2704, 2705, 2706, 2707, 2708, 2709, 2710]) && isDeepStrictEqual(artCensus.styleFiveAllZero, [6261, 6262, 6263, 6264, 6265, 6266, 6267, 6268, 6269, 6270])],
  ];
  for (const [id, pass] of censusChecks) {
    collector.add('art.census', id, `${id} matches canonical full-table count`, pass, { id });
  }
  for (const subset of artCensus.subsets) {
    const matched =
      subset.actualRows === subset.expectedRows
      && isDeepStrictEqual(subset.actualStateCounts, subset.stateCounts)
      && subset.actualArtIdListSha256 === subset.artIdListSha256;
    collector.add(
      'art.subset',
      `subset.${subset.id}`,
      `${subset.id} row count, state split and physical-order ArtID list SHA-256 match`,
      matched,
      {
        rows: subset.actualRows,
        stateCounts: subset.actualStateCounts,
        sha256: subset.actualArtIdListSha256,
      },
    );
  }
  const artSamples = modelArtSamples(artTable, artMyd);
  for (const sample of artSamples) {
    collector.add(
      'art.sample',
      `sample.${sample.expected.artId}`,
      `Art ${sample.expected.artId} row index, effect slots, style/vs/buff and raw 624-byte SHA-256 match`,
      sample.matched,
      sample.observed,
    );
  }

  const accessorEvidence = ACCESSOR_SPECS.map((spec) => {
    const span = spans.find((entry) => entry.name === spec.name);
    return { ...spec, spanSha256: span?.sha256 ?? null };
  });
  const typeMappingEvidence = {
    resistValue: { 1: 0x60, 2: 0x64, 3: 0x68, 4: 0x6c, 5: 0x70 },
    resistMod: { 1: 0xbe0, 2: 0xbe8, 3: 0xbe4, 4: 0xbec, 5: 0xbf0 },
  };
  const models = runSkillEffectResourceNumericStaticModels();
  for (const golden of models.resistanceGoldens) {
    collector.add(
      'model.numeric',
      `numeric.resistance.${golden.id}`,
      `resistance golden ${golden.id} yields success=${golden.expectedSuccess} and failure=${golden.expectedFailure}`,
      golden.matched,
      {
        successResult: golden.success.result,
        failureResult: golden.failure.result,
        successOutFlag: golden.success.outFlag,
        failureOutFlag: golden.failure.outFlag,
      },
    );
  }
  for (const golden of models.gateCases) {
    collector.add(
      'model.numeric',
      `numeric.gate.${golden.gate}.${golden.roll}`,
      `roll gate ${golden.gate}+5 >= ${golden.roll} equals ${golden.expected}`,
      golden.matched,
      { success: golden.success, outFlag: golden.outFlag },
    );
  }
  for (const golden of models.directFormulaGoldens) {
    collector.add(
      'model.numeric',
      `numeric.formula.${golden.id}`,
      `helper golden ${golden.id} matches ${JSON.stringify(golden.expected)}`,
      golden.matched,
      { actual: golden.actual, expected: golden.expected },
    );
  }
  for (const golden of models.accessorGoldens) {
    collector.add(
      'model.numeric',
      `numeric.accessor.${golden.id}`,
      `accessor golden ${golden.id} matches byte-offset model`,
      golden.matched,
      { actual: golden.actual, expected: golden.expected },
    );
  }
  collector.add(
    'model.behavior',
    'behavior.mana-burn',
    'mana burn clamps resource, halves hate abs(trunc), and base-4 mode1 records hostile memory',
    models.behaviorFixtures.burnMana.update.currentAfter === 64
      && models.behaviorFixtures.burnMana.update.notified === false
      && models.behaviorFixtures.burnMana.hate === 200
      && models.behaviorFixtures.burnMana.hostileMemory === true,
    models.behaviorFixtures.burnMana,
  );
  collector.add(
    'model.behavior',
    'behavior.stamina-burn',
    'stamina burn clamps player resource, notifies for base2, and formats hate half as 25',
    models.behaviorFixtures.burnStaminaPlayer.update.currentAfter === 0
      && models.behaviorFixtures.burnStaminaPlayer.update.notified === true
      && models.behaviorFixtures.burnStaminaPlayer.hate === 25
      && models.behaviorFixtures.burnStaminaPlayer.hostileMemory === false,
    models.behaviorFixtures.burnStaminaPlayer,
  );
  collector.add(
    'model.behavior',
    'behavior.hpdrain',
    'hpdrain requires resistance<0, truncates f32 0.01 leech, caps self heal, and leaves outFlag unread',
    models.behaviorFixtures.hpdrain.gate.negativeContinues === true
      && models.behaviorFixtures.hpdrain.gate.zeroStops === false
      && models.behaviorFixtures.hpdrain.leech === 99
      && models.behaviorFixtures.hpdrain.selfHeal === 1000
      && models.behaviorFixtures.hpdrain.resistanceOutFlagRead === false,
    models.behaviorFixtures.hpdrain,
  );
  collector.add(
    'model.behavior',
    'behavior.healdmg-event',
    'healdmg/proc healers propagate resistance flag into event word selection {0x10,0x07}',
    isDeepStrictEqual(models.behaviorFixtures.eventBranchContract.eventWords, [0x10, 0x07])
      && models.behaviorFixtures.eventBranchContract.healdmgUsesOutFlagToSelectEventWord === true,
    models.behaviorFixtures.eventBranchContract,
  );
  const p = models.passiveFixtures;
  const pe = models.passiveModelExpectations;
  collector.add(
    'model.passive',
    'passive.slot-address',
    'passive slot 29 AoS addresses from actor base 0x1000: k=0 record=0x2230/effect=0x2234/amount=0x223c; k=3 effect=0x223a/amount=0x2248',
    isDeepStrictEqual(p.slotAddresses, pe.slotAddresses)
      && isDeepStrictEqual(p.slotAddressesEffect3, pe.slotAddressesEffect3)
      && p.slotAddresses.effect === p.slotAddresses.record + 4
      && p.slotAddresses.amount === p.slotAddresses.record + 0xc
      && p.slotAddressesEffect3.effect === p.slotAddressesEffect3.record + 0xa
      && p.slotAddressesEffect3.amount === p.slotAddressesEffect3.record + 0x18,
    {
      effectIndex0: p.slotAddresses,
      effectIndex3: p.slotAddressesEffect3,
    },
  );
  collector.add(
    'model.passive',
    'passive.attribute-map',
    'all 10 attribute raw/derived offset pairs are unique and passive/depassive clamps derived to 0..255',
    PASSIVE_ATTRIBUTE_MAP.length === 10
      && new Set(PASSIVE_ATTRIBUTE_MAP.map((entry) => entry.rawOffset)).size === 10
      && new Set(PASSIVE_ATTRIBUTE_MAP.map((entry) => entry.derivedOffset)).size === 10
      && p.attributePassiveHighClamp.rawAfter === pe.attributePassiveHighClamp.rawAfter
      && p.attributePassiveHighClamp.derivedAfter === pe.attributePassiveHighClamp.derivedAfter
      && p.attributeDepassiveLowClamp.rawAfter === pe.attributeDepassiveLowClamp.rawAfter
      && p.attributeDepassiveLowClamp.derivedAfter === pe.attributeDepassiveLowClamp.derivedAfter,
    {
      map: PASSIVE_ATTRIBUTE_MAP,
      passive: p.attributePassiveHighClamp,
      depassive: p.attributeDepassiveLowClamp,
    },
  );
  collector.add(
    'model.passive',
    'passive.hp-chain',
    'passive HP adds raw+0xb7c, always calls cmaxhp, and calls dirty HP only for base2 with nonzero flag',
    p.passiveHpPlayerNotify.rawAfter === pe.passiveHpPlayerNotify.rawAfter
      && isDeepStrictEqual(p.passiveHpPlayerNotify.calls, pe.passiveHpPlayerNotify.calls)
      && p.passiveHpPlayerNotify.effectIndex === 0
      && p.passiveHpPlayerNotify.passiveSlot === 4
      && p.passiveHpPlayerNotify.amountOffset === 0xf1c
      && p.passiveHpNonPlayer.rawAfter === pe.passiveHpNonPlayer.rawAfter
      && isDeepStrictEqual(p.passiveHpNonPlayer.calls, pe.passiveHpNonPlayer.calls)
      && p.passiveHpNonPlayer.effectIndex === 1
      && p.passiveHpNonPlayer.passiveSlot === 5
      && p.passiveHpNonPlayer.amountOffset === 0xf40
      && p.passiveHpDeadGuard.applied === false,
    {
      player: p.passiveHpPlayerNotify,
      nonPlayer: p.passiveHpNonPlayer,
      dead: p.passiveHpDeadGuard,
    },
  );
  collector.add(
    'model.passive',
    'depassive.hp-chain',
    'depassive HP subtracts amount, clamps raw+0xb7c at zero, then calls cmaxhp and dirty HP unconditionally',
    p.depassiveHpClamp.rawAfter === pe.depassiveHpClamp.rawAfter
      && isDeepStrictEqual(p.depassiveHpClamp.calls, pe.depassiveHpClamp.calls),
    p.depassiveHpClamp,
  );
  collector.add(
    'model.passive',
    'passive.strength-chain',
    'STR accumulation clamps derived 0..255 and gates the three downstream calls on base2 plus nonzero flag',
    p.passiveStrengthPlayerNotify.rawAfter === pe.passiveStrengthPlayerNotify.rawAfter
      && p.passiveStrengthPlayerNotify.derivedAfter === pe.passiveStrengthPlayerNotify.derivedAfter
      && isDeepStrictEqual(p.passiveStrengthPlayerNotify.calls, pe.passiveStrengthPlayerNotify.calls)
      && isDeepStrictEqual(p.passiveStrengthNonPlayer.calls, pe.passiveStrengthNonPlayer.calls),
    {
      player: p.passiveStrengthPlayerNotify,
      nonPlayer: p.passiveStrengthNonPlayer,
    },
  );
  collector.add(
    'model.passive',
    'passive.resource-offset-table',
    'resource offsets cover HP/MP/SP, regen, hate, absorb, attack rate and both critical-probability accumulators',
    PASSIVE_RESOURCE_OFFSETS.hp === 0xb7c
      && PASSIVE_RESOURCE_OFFSETS.mana === 0xb80
      && PASSIVE_RESOURCE_OFFSETS.stamina === 0xb84
      && PASSIVE_RESOURCE_OFFSETS.regenHp === 0xb88
      && PASSIVE_RESOURCE_OFFSETS.regenMp === 0xb8c
      && PASSIVE_RESOURCE_OFFSETS.regenSp === 0xb90
      && PASSIVE_RESOURCE_OFFSETS.adjustHate === 0xe78
      && PASSIVE_RESOURCE_OFFSETS.physicalAbsorb === 0xbf4
      && PASSIVE_RESOURCE_OFFSETS.adjustAttackRate === 0xbdc
      && PASSIVE_RESOURCE_OFFSETS.meleeCriticalProb === 0xe80
      && PASSIVE_RESOURCE_OFFSETS.artCriticalProb === 0xe88,
    PASSIVE_RESOURCE_OFFSETS,
  );

  const areaCounts = {};
  for (const assertion of collector.assertions) {
    areaCounts[assertion.area] = (areaCounts[assertion.area] ?? 0) + 1;
  }
  const modelAssertions = ['model.numeric', 'model.behavior', 'model.passive']
    .reduce((sum, area) => sum + (areaCounts[area] ?? 0), 0);
  const staticAssertions = collector.assertions.length - modelAssertions;
  const failedAssertionIds = collector.assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id);
  const verification = {
    assertionsCount: collector.assertions.length,
    staticAssertions,
    modelAssertions,
    passedAssertions: collector.assertions.length - failedAssertionIds.length,
    failedAssertions: failedAssertionIds.length,
    failedAssertionIds,
    uniqueAssertionIds: collector.ids.size,
    areas: areaCounts,
    assertions: collector.assertions,
  };
  return {
    status: failedAssertionIds.length === 0
      ? 'static-and-model-verified'
      : 'verification-failed',
    staticOnly: true,
    runtimeClaim: false,
    inputs: {
      count: INPUT_SPECS.length,
      exactIdentities: INPUT_SPECS.map((spec) => ({
        id: spec.id,
        role: spec.role,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      })),
    },
    frozenSummaries,
    staticEvidence: {
      elf: {
        header: elf.header,
        programHeaders: elf.programHeaders,
        sections: elf.sections.map((section) => ({
          name: section.name,
          type: section.type,
          address: intHex(section.address),
          offset: section.offset,
          size: section.size,
          entrySize: section.entrySize,
          sha256: section.sha256,
        })),
        symbolCount: elf.symbolCount,
        functionSymbolCount: elf.functionSymbols.length,
        distinctFunctionAddressCount: elf.distinctFunctionAddresses.length,
      },
      spans,
      constants,
      anchors: {
        defaults: defaultAnchors,
        wrapperPrefixes,
        accessors: accessorAnchors,
      },
      accessors: accessorEvidence,
      typeMapping: typeMappingEvidence,
      dispatch: Object.fromEntries(
        DISPATCH_TABLE_SPECS.map((spec) => {
          const table = dispatchEvidence[spec.id];
          return [
            spec.id,
            {
              ...spec,
              rawBytes: table.rawBytes,
              actualRawSha256: table.actualRawSha256,
              defaultCountActual: table.defaultCountActual,
              nonDefaultCountActual: table.nonDefaultCountActual,
              uniqueTargetCountActual: table.uniqueTargetCountActual,
              uniqueHandlerCountActual: table.uniqueHandlerCountActual,
              uniqueSymbolCountActual: table.uniqueSymbolCountActual,
              unresolvedCount: table.unresolvedCount,
              defaultEffects: table.defaultEffects,
              defaultBytesHex: table.defaultBytesHex,
              rows: table.rows.map((row) => ({
                effect: row.effect,
                entry: row.entry,
                isDefault: row.isDefault,
                target: row.target,
                targetName: row.targetName,
                targetSize: row.targetSize ?? null,
                targetSha256: row.targetSha256 ?? null,
                callSite: row.callSite,
                callOffset: row.callOffset,
                callBytesHex: row.callBytesHex ?? null,
                resolved: row.resolved,
              })),
            },
          ];
        }),
      ),
      passiveE99: {
        comparison: e99PassiveComparison,
        slotGeometry: e99Slots,
      },
      callGraph: {
        wrapperCallers: wrapperCallerEvidence,
        requiredFunctionCalls: requiredCallEvidence,
        byFunction: callsByFunction,
      },
      art: {
        schema: {
          frmVersion: artTable.frmVersion,
          mysqlVersionId: artTable.mysqlVersionId,
          ioSize: artTable.ioSize,
          recordLength: artTable.recordLength,
          columnCount: artTable.columns.length,
          physicalRowCount: artTable.physicalRowCount,
          relevantColumns: artCensus.relevantColumns,
        },
        census: artCensus,
        samples: artSamples,
      },
    },
    modelEvidence: models,
    verification,
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

export function assertAllAssertionsPassed(assertions) {
  if (!Array.isArray(assertions)) {
    throw new TypeError('assertions必须是数组');
  }
  const failed = assertions.filter((entry) => entry?.pass !== true);
  if (failed.length > 0) {
    throw new Error(
      `assertion gate failed: ${failed.map((entry) => entry.id ?? 'unknown').join(', ')}`,
    );
  }
}

function buildSchemaDocument(evidence) {
  return {
    schema: SCHEMA_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    boundary: {
      staticOnly: true,
      runtimeClaim: false,
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
    },
    documentSchemas: {
      schema: SCHEMA_DOCUMENT_SCHEMA,
      contract: CONTRACT_DOCUMENT_SCHEMA,
      evidence: EVIDENCE_DOCUMENT_SCHEMA,
      residuals: RESIDUALS_DOCUMENT_SCHEMA,
      manifest: MANIFEST_DOCUMENT_SCHEMA,
    },
    inventoryContract: {
      frozenInputs: INPUT_SPECS.length,
      functionSpans: FUNCTION_SPECS.length,
      numericConstants: CONSTANT_SPECS.length,
      tableAccessors: ACCESSOR_SPECS.length,
      dispatchTables: DISPATCH_TABLE_SPECS.length,
      dispatchEntries: DISPATCH_TABLE_SPECS.reduce((sum, row) => sum + row.entries, 0),
      nonDefaultHandlers: DISPATCH_TABLE_SPECS.reduce((sum, row) => sum + row.nonDefaultCount, 0),
      defaultEntries: DISPATCH_TABLE_SPECS.reduce((sum, row) => sum + row.defaultCount, 0),
      artRows: 3889,
      corrections: CORRECTIONS.length,
      residuals: RESIDUALS.length,
      assertions: evidence.verification.assertionsCount,
    },
    assertionContract: {
      areas: evidence.verification.areas,
      assertionsCount: evidence.verification.assertionsCount,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
    },
    residualContract: {
      ids: RESIDUALS.map((entry) => entry.id),
      expectedCount: RESIDUALS.length,
      allStatus: 'open',
      closingResidualsAllowed: false,
    },
    artifactContract: {
      exactFiles: [...ARTIFACT_NAMES],
      contentFiles: [...CONTENT_ARTIFACT_NAMES],
      manifestFile: 'manifest.json',
      manifestSelfExcluded: true,
      manifestPinsContentFilesOnly: true,
      canonicalJson: {
        keyOrder: 'recursive-ascending',
        indent: 2,
        trailingLf: true,
      },
      directoryPolicy: {
        exactSet: true,
        rejectsMissingEntries: true,
        rejectsExtraEntries: true,
        rejectsDirectoriesAndNonRegularEntries: true,
        rejectsSymlinksAndJunctions: true,
      },
    },
  };
}

function buildContractDocument() {
  return {
    schema: CONTRACT_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      included: [
        'Art.frm/MYD 162 列、624 B 行宽、3889 物理行全表与五类子集统计',
        '五张 effect 分派表 514 项、196 个非默认 handler 与 318 个 leave/ret 默认尾',
        'calc_general_*、固定值、抗性骰、DD 抗性计数和标准仇恨纯数值模型',
        'healdmg/manaburn/staminaburn/hpdrain 代表行为与资源方向',
        '被动/反被动 21 handler、30 槽 AoS、属性及 HP/MP/SP 资源偏移',
      ],
      routes: {
        primary: ROUTE_PROPOSALS.map((entry) => entry.route),
        relatedOnly: [...RELATED_ROUTES],
      },
      reusedPriorClosures: {
        E99: 'Art/Passive 21 个 handler、30 槽布局与 Art 现场已冻结 1547/1547',
        E109: '状态刷新 handler 证据冻结 1064/1064',
        E120: '武器/技能伤害访问器与表几何冻结 308/308',
        E125: 'spawn_battle_cast/BadCast 前置门冻结 183/183',
        E128: 'HP/死亡/MP/SP 资源更新与 dirty 路径冻结 275/275',
      },
      notClaimed: [
        '原版二进制执行或运行态观测',
        '联网、抓包、DB/客户端消费或 Web 集成',
        '非代表 handler、RNG 流或全部下游通知链',
        '任何路线升级或 1:1 等价声明',
      ],
    },
    artContract: {
      encoding: 'physical-row-order; activeStates=[0xfd,0xff]',
      geometry: {
        recordLength: 624,
        physicalRows: 3889,
        columns: 162,
        stateCounts: { fd: 2155, ff: 1734 },
      },
      subsetHashFormula: 'sha256(JSON.stringify(rows.map(row => row.ArtID)))',
      keyColumns: {
        ArtID: { offset: 1, width: 4, signed: true },
        effectSlots: {
          effect1: { offset: 30, min: 34, max: 38, radius: 42, radiusWidth: 2 },
          effect2: { offset: 44, min: 48, max: 52, radius: 56, radiusWidth: 2 },
          effect3: { offset: 58, min: 62, max: 66, radius: 70, radiusWidth: 2 },
          effect4: { offset: 72, min: 76, max: 80, radius: 84, radiusWidth: 2 },
        },
        vs_resist: { offset: 111, width: 1 },
        buff_id: { offset: 113, width: 4, signed: true },
        style: { offset: 603, width: 1 },
      },
      anomalies: {
        directHandlerWithoutArtRow: [30, 71],
        zeroEffectNonzeroMin: [
          { artId: 6261, effect1Min: -25 },
          { artId: 6262, effect1Min: -20 },
          { artId: 6263, effect1Min: -25 },
        ],
        allTableZeroEffectRows: {
          count: 212,
          sha256OfArtIdList: '5ebe31c606cae9fa05332eac667b0547205d9fd0d9029d9b881039ed56fd1cd3',
        },
        styleFiveZeroEffectRows: [6261, 6262, 6263, 6264, 6265, 6266, 6267, 6268, 6269, 6270],
        directOnlyDefaults: [145, 149, 150, 151, 153, 154],
        recognizedPassiveEffects: [129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 146, 147, 148, 152, 155],
        styleFiveNonzeroUnrecognized: [3270, 2701, 2702, 2703, 2704, 2705, 2706, 2707, 2708, 2709, 2710],
      },
    },
    dispatchContract: {
      defaultSemantics: 'c9 c3 leave/ret no-op tail; not an STT_FUNC handler',
      nonDefaultResolver: 'first E8 rel32 inside 160 B stub window whose target is an STT_FUNC symbol',
      totals: { tables: 5, entries: 514, nonDefault: 196, defaults: 318 },
      wrappers: DISPATCH_TABLE_SPECS.map((spec) => ({
        id: spec.id,
        wrapper: spec.wrapperName,
        wrapperPrefix: spec.wrapperPrefix,
        tableAddress: spec.tableAddress,
        firstEffect: spec.firstEffect,
        entries: spec.entries,
        defaultAddress: spec.defaultAddress,
        nonDefaultCount: spec.nonDefaultCount,
        rawSha256: spec.rawSha256,
      })),
      wrapperCallers: WRAPPER_CALLER_SPECS,
      e99PassiveParity: '21 canonical targets must match E99 effect/symbol/entry/size/SHA-256 exactly',
    },
    numericContract: {
      resistanceGate: 'success = signed32(signed32[caster+0xe88] + 5) >= roll',
      resistanceStores: [
        'T = f32(imul32(amount,D) * f32(0.02) * B)',
        'Rmod==0: q=f32(T*f32(0.01)); otherwise q=f32(T/(f32(Rmod)+100))',
        'if success: q=f32(q*(signed32[caster+0xe84]+100)*f64(0.01))',
        'factor=(f32[caster+0xbbc]+100)/f32(100)',
        'result=trunc(q*factor*f32[victim+0xbf8])',
      ],
      accessors: ACCESSOR_SPECS,
      typeMapping: {
        get_spawn_resistvalue: { 1: 'victim+0x60', 2: 'victim+0x64', 3: 'victim+0x68', 4: 'victim+0x6c', 5: 'victim+0x70' },
        get_spawn_resist_mod: { 1: 'victim+0xbe0', 2: 'victim+0xbe8', 3: 'victim+0xbe4', 4: 'victim+0xbec', 5: 'victim+0xbf0' },
      },
      helpers: [
        'common amount: object+0xac else get_spawn_skill(caster, art+0x14); clamp negative to 0',
        'expected row: trunc((10*amount + caster+0x3c + 1) * f32(0.5))',
        'interpolation: signed32(imul32(amount-u16[art+0x18], max-min) + min)',
        'dotpoint: trunc(T*f32(0.01)*I*f32(0.01)*S*f32(0.01)) with ordered x87 product',
        'hitpoint: trunc(T*f32(0.01)*S*f32(0.01))',
        'general-random: trunc(trunc(imul32(I,S)*f32(0.01)*D*f32(0.02))*f32(victim+0xbf8))',
        'nonrandom: trunc(imul32(I,S)*f32(0.01))',
        'resist-dice roll: trunc(imul32(amount,D)*f32(0.02))',
        'dd-counter resist: trunc(table*artMin*f64(0.01))',
        'standard hate: pow(f64[caster+0x3c],1.5)*f64(0.4)',
      ],
    },
    behaviorContract: {
      direct: {
        healdmg: 'calls hitpoint + resistance, passes outFlag, selects event word from {0x10,0x07}, then damage/hate/kill tails',
        manaburn: 'general-random -> spawn_mana_update(victim, signed amount, 1) -> abs(trunc(standardHate*0.5)); mode1 base4/0x18 adds hostile memory',
        staminaburn: 'general-random -> spawn_stamina_update(victim, signed amount, 1) -> abs(trunc(standardHate*0.5)); mode1 base4/0x18 adds hostile memory',
        hpdrain: 'requires returned resistance < 0; leech=trunc((skillBonus*reference)*f32(0.01)); general_hp_damage(caster,caster,-leech) then cap caster<=maxHP; outFlag is passed but unread',
      },
      passive: {
        slotLayout: 'actor+0xe90+n*0x20 (n=0..29): ArtID +0, effect u16 +4+2*k, amount i32 +0xc+4*k (k=0..3)',
        handlerInput: 'stack ABI [ebp+0x10]=effect index k (0..3), [ebp+0x14]=passive slot n (0..29); Art+0x104 holds 4*u16 effect ids and Art+0x11c holds 4*i32 amounts',
        attributes: PASSIVE_ATTRIBUTE_MAP,
        resources: PASSIVE_RESOURCE_OFFSETS,
        hpHandler: 'guard actor/art, effect index k=0..3, passive slot n=0..29, dead0x200, amount!=0; write slot effect139+amount; rawHP += amount; always spawn_adjust_cmaxhp; base2+notify adds spawn_set_dirty_hp',
        depassiveHp: 'null/dead0x200/amount0 abort; rawHP -= amount clamp>=0; unconditional spawn_adjust_cmaxhp then spawn_set_dirty_hp',
        strengthHandler: 'rawSTR+0x74 += amount; derived+0x4c=clamp(raw,0,255); base2+notify calls adjust_damage(1), change_modspeed(1), update_basicstat(1); else first two(0), no basicstat',
      },
    },
    corrections: jsonValue(CORRECTIONS),
    routeStatusProposals: jsonValue(ROUTE_PROPOSALS),
    relatedRoutesUnchanged: [...RELATED_ROUTES],
    implementationRequirements: [
      'Art 表按物理行序同时读取 0xfd 与 0xff；任何子集 ArtID 列表哈希不得排序。',
      '抗性公式必须分开建模 Rmod==0 分支、roll 成功门、+0xe84 成功缩放和 +0xe88 门槛。',
      '保留 T 与 success 前后 q 的 f32 存回及最终 x87 顺序截断，不把乘法代数合并。',
      'calc_general_random 必须两次截断；dotpoint/hitpoint 必须保留三个/两个 f32(0.01) 的求值顺序。',
      '表访问器按实际字节公式实现，并保留 skill_bonus 的 40 B 步幅和 dd_counter 的 +4 头偏移。',
      '分派默认项实现为空操作；仅非默认项按 STT_FUNC 目标映射，不能给默认项臆造 handler。',
      'manaburn/staminaburn 通过带符号 Art amount 更新 MP/SP，并计算 abs(trunc(hate*0.5))。',
      'hpdrain 仅在 resistance<0 继续；保留未读 outFlag 为显式残余，不据此推导隐藏状态。',
      '被动 HP/STR 与反被动 HP 的通知旗标和调用顺序按已验证分支实现，不引入 fallback 脏标记。',
      '任何运行态接线前先补齐 E153-R01..R12；不得升级路线或宣称 1:1。',
    ],
    residualIds: RESIDUALS.map((entry) => entry.id),
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildResidualsDocument() {
  const residuals = jsonValue(RESIDUALS);
  return {
    schema: RESIDUALS_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: 'all-open',
    staticOnly: true,
    runtimeClaim: false,
    counts: {
      total: residuals.length,
      open: residuals.filter((entry) => entry.status === 'open').length,
      closed: residuals.filter((entry) => entry.status !== 'open').length,
    },
    allOpen: residuals.every((entry) => entry.status === 'open'),
    openIds: residuals.map((entry) => entry.id),
    residuals,
    boundary:
      'E153-R01..R12 全部保持 open；静态字节、分派解析和确定性模型不关闭运行态、RNG、非代表 handler、通知链或 Web 接线残余。',
  };
}

function buildEvidenceDocument(evidence) {
  return {
    schema: EVIDENCE_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: evidence.status,
    staticOnly: true,
    runtimeClaim: false,
    inputs: evidence.inputs,
    frozenSummaries: evidence.frozenSummaries,
    staticEvidence: evidence.staticEvidence,
    modelEvidence: evidence.modelEvidence,
    verification: evidence.verification,
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E153 artifact, assertion and residual schema',
    'contract.json': 'frozen E153 Art/dispatch/numeric/resource contract and corrections',
    'evidence.json': 'canonical ELF, Art census, dispatch, call graph, model and assertion evidence',
    'residuals.json': 'canonical E153-R01..R12 all-open residual register',
  };
  const dispatch = evidence.staticEvidence.dispatch;
  return {
    schema: MANIFEST_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE,
    script: filePin(fs.readFileSync(scriptPath)),
    selfExcluded: 'manifest.json',
    expectedFiles: [...ARTIFACT_NAMES],
    inputs: {
      count: INPUT_SPECS.length,
      exactIdentities: INPUT_SPECS.map((spec) => ({
        id: spec.id,
        role: spec.role,
        logicalPath: spec.logicalPath,
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      })),
    },
    evidenceSummary: {
      assertionsTotal: evidence.verification.assertionsCount,
      assertionsPassed: evidence.verification.passedAssertions,
      assertionsFailed: evidence.verification.failedAssertions,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      functionSpans: FUNCTION_SPECS.length,
      constants: CONSTANT_SPECS.length,
      accessors: ACCESSOR_SPECS.length,
      dispatchEntries: Object.values(dispatch).reduce((sum, table) => sum + table.rows.length, 0),
      nonDefaultHandlers: Object.values(dispatch).reduce((sum, table) => sum + table.nonDefaultCountActual, 0),
      defaultEntries: Object.values(dispatch).reduce((sum, table) => sum + table.defaultCountActual, 0),
      artRows: evidence.staticEvidence.art.census.physicalRowCount,
      corrections: CORRECTIONS.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
    },
    outputs: Object.fromEntries(
      CONTENT_ARTIFACT_NAMES.map((name) => [
        name,
        {
          path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
          role: roles[name],
          ...filePin(files.get(name)),
        },
      ]),
    ),
    deliverables: {
      script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
      test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
      report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: FIXED_TIMESTAMP,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      exactSet: [...ARTIFACT_NAMES],
      manifestIncludesSelfHash: false,
      manifestsOnlyContentFiles: true,
      evidenceExcludesManifestHash: true,
      sameRunDoubleWrite: true,
      readbackPasses: 2,
      liveByteReadback: true,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function createBundle(evidence = verifySkillEffectResourceNumericStaticEvidence()) {
  assertAllAssertionsPassed(evidence.verification.assertions);
  const schemaDocument = buildSchemaDocument(evidence);
  const contractDocument = buildContractDocument();
  const evidenceDocument = buildEvidenceDocument(evidence);
  const residualsDocument = buildResidualsDocument();
  const documents = {
    'schema.json': schemaDocument,
    'contract.json': contractDocument,
    'evidence.json': evidenceDocument,
    'residuals.json': residualsDocument,
  };
  const files = new Map(
    Object.entries(documents).map(([name, document]) => [
      name,
      Buffer.from(stableJson(document), 'utf8'),
    ]),
  );
  const manifest = buildManifest(evidence, files);
  files.set('manifest.json', Buffer.from(stableJson(manifest), 'utf8'));
  const ordered = new Map(
    ARTIFACT_NAMES.map((name) => {
      const buffer = files.get(name);
      if (!buffer) throw new Error(`E153 bundle missing ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    evidence,
    schemaDocument,
    contractDocument,
    evidenceDocument,
    residualsDocument,
    manifest,
    files: ordered,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

export function assertBundleInvariants(bundle) {
  const { manifest, files, evidence } = bundle;
  if (
    manifest?.schema !== MANIFEST_DOCUMENT_SCHEMA
    || manifest?.schemaVersion !== 1
    || manifest?.workItem !== WORK_ITEM
    || manifest?.issue !== ISSUE
    || manifest?.round !== ROUND_INDEX
    || manifest?.date !== ROUND_DATE
    || manifest?.generatedAt !== FIXED_TIMESTAMP
    || manifest?.status !== STATUS
    || manifest?.staticOnly !== true
    || manifest?.runtimeClaim !== false
  ) {
    throw new Error('E153 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E153 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E153 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E153 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) throw new Error(`E153 bundle invalid buffer ${name}`);
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    if (stableJson(parsed) !== raw) {
      throw new Error(`${name} is not recursive canonical JSON with trailing LF`);
    }
  }
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const entry = manifest.outputs[name];
    const pin = filePin(files.get(name));
    if (
      entry.path !== `${OUTPUT_DIRECTORY_RELATIVE}/${name}`
      || entry.bytes !== pin.bytes
      || entry.lines !== pin.lines
      || entry.sha256 !== pin.sha256
    ) {
      throw new Error(`E153 manifest pin mismatch for ${name}`);
    }
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds !== evidence.verification.assertionsCount
  ) {
    throw new Error('E153 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E153 residuals must all stay open');
  }
  const manifestHash = sha256(files.get('manifest.json'));
  for (const name of CONTENT_ARTIFACT_NAMES) {
    if (files.get(name).includes(manifestHash)) {
      throw new Error(`manifest hash leaked into ${name}`);
    }
  }
}

function writeBundle(outputDirectory, bundle) {
  const before = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  if (before.directoryError && before.exists) throw new Error(before.directoryError);
  if (before.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${before.nonRegularEntries.map((entry) => entry.name).join(', ')}`,
    );
  }
  if (before.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${before.unexpectedEntries.join(', ')}`,
    );
  }
  if (!before.exists) fs.mkdirSync(outputDirectory, { recursive: true });
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
}

function readback(outputDirectory, bundle) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const pins = {};
  for (const name of ARTIFACT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    pins[name] = filePin(actual);
  }
  return { shape, pins };
}

function publicResult(readbackResult, evidence) {
  return {
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'verified',
    evidenceStatus: evidence.status,
    exactFileCount: ARTIFACT_NAMES.length,
    exactFiles: [...ARTIFACT_NAMES],
    filePins: readbackResult.pins,
    manifest: {
      schema: MANIFEST_DOCUMENT_SCHEMA,
      round: ROUND_INDEX,
      generatedAt: FIXED_TIMESTAMP,
      outputs: CONTENT_ARTIFACT_NAMES.length,
    },
    verification: {
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      assertions: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.verification.areas,
    },
  };
}

export function verifySkillEffectResourceNumericStaticOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifySkillEffectResourceNumericStaticEvidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeSkillEffectResourceNumericStaticArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifySkillEffectResourceNumericStaticEvidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifySkillEffectResourceNumericStaticEvidence();
  const secondBundle = createBundle(secondEvidence);
  for (const name of ARTIFACT_NAMES) {
    if (!firstBundle.files.get(name).equals(secondBundle.files.get(name))) {
      throw new Error(`double-write drift before second write: ${name}`);
    }
  }
  writeBundle(outputDirectory, secondBundle);
  const secondReadback = readback(outputDirectory, secondBundle);
  if (!isDeepStrictEqual(firstReadback.pins, secondReadback.pins)) {
    throw new Error('double-write readback pins changed');
  }
  return {
    mode: 'write',
    ...publicResult(secondReadback, secondEvidence),
    status: 'written-double-write-readback-verified',
    evidenceStatus: secondEvidence.status,
    outputDirectory,
    doubleWriteStable: true,
    readbackPasses: 2,
  };
}

export function parseCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--help', '--verify', '--write']);
  const seen = new Set();
  for (const argument of argv) {
    if (!allowed.has(argument)) {
      throw new Error(`unknown or positional argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--help') && seen.size !== 1) {
    throw new Error('--help cannot be combined with other arguments');
  }
  if (seen.has('--verify') && seen.has('--write')) {
    throw new Error('--verify cannot be combined with --write');
  }
  if (seen.has('--help')) {
    return { mode: 'help', noArg: false, verify: false, write: false, help: true };
  }
  if (seen.has('--write')) {
    return { mode: 'write', noArg: false, verify: false, write: true, help: false };
  }
  return {
    mode: 'verify',
    noArg: seen.size === 0,
    verify: true,
    write: false,
    help: false,
  };
}

function helpText() {
  return [
    `Usage: node ${SCRIPT_RELATIVE} [--verify|--write|--help]`,
    '',
    '  --verify       verify frozen inputs, deterministic models, and exact five-file output',
    '  --write        double-write the exact five-file E153 set and byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const result = options.write
      ? writeSkillEffectResourceNumericStaticArtifacts({ outputDirectory })
      : verifySkillEffectResourceNumericStaticOutputArtifacts({ outputDirectory });
    const output = {
      ...result,
      mode: options.mode,
      exitCode: 0,
      noArg: options.noArg,
    };
    stdout(stableJson(output, 0));
    return output;
  } catch (error) {
    const message = error?.message ?? String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

function isDirectExecution() {
  const entryPath = process.argv[1];
  if (!entryPath) return false;
  try {
    const modulePath = fs.realpathSync.native(scriptPath);
    const resolvedEntryPath = fs.realpathSync.native(path.resolve(entryPath));
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
