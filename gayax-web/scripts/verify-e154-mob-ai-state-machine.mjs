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

export const WORK_ITEM = 'E154';
export const ISSUE = 131;
export const ROUND_INDEX = 127;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e154-mob-ai-state-machine';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e154-mob-ai-state-machine.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e154-mob-ai-state-machine.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-127-RR-11-E154-怪物索敌仇恨LinkMob逃跑与施法模式状态机残余静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e154-mob-ai-state-machine',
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
  'gayax-e154-mob-ai-state-machine-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e154-mob-ai-state-machine-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e154-mob-ai-state-machine-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e154-mob-ai-state-machine-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e154-mob-ai-state-machine-manifest-v1';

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
    id: 'e104_script',
    role: 'frozen-e104-verifier',
    logicalPath:
      'gayax-web/scripts/verify-mob-ranges-navigation-contract.mjs',
    bytes: 86_256,
    lines: 1_783,
    sha256:
      '4f4d7e28f44fd3d1b5abb2c83cf1a019f4fff5a47408063ee2bf4946b3692f1f',
  }),
  Object.freeze({
    id: 'e104_evidence',
    role: 'frozen-e104-mob-range-evidence',
    logicalPath:
      'gayax-web/output/reverse-e104-mob-ranges-navigation/evidence.json',
    bytes: 172_523,
    lines: 7_055,
    sha256:
      '4029bb3fdff0fbcfaf2d511fc2ad12352fb982fddffe3dbeb44b2bb6d4a114ee',
  }),
  Object.freeze({
    id: 'e104_report',
    role: 'frozen-e104-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-54-RR-11-U07-U05-E104-怪物索敌攻击范围寻路与水域合同逆向.md',
    bytes: 25_630,
    lines: 295,
    sha256:
      'cb335e5b9b06f55766f66a672c7c0cea16a5fe131c16cfe90d857c375b03e870',
  }),
  Object.freeze({
    id: 'e125_script',
    role: 'frozen-e125-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e125-spawn-battle-cast-static.mjs',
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
    role: 'frozen-e128-damage-evidence',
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
  Object.freeze({
    id: 'e151_script',
    role: 'frozen-e151-verifier',
    logicalPath:
      'gayax-web/scripts/verify-e151-client-combat-feedback.mjs',
    bytes: 210_878,
    lines: 6_806,
    sha256:
      '901da555857b25f23b542d2d09a0ca4fbd54db9a84de660c8c8b705e0b30b768',
  }),
  Object.freeze({
    id: 'e151_evidence',
    role: 'frozen-e151-combat-feedback-evidence',
    logicalPath:
      'gayax-web/output/reverse-e151-client-combat-feedback/evidence.json',
    bytes: 131_157,
    lines: 4_326,
    sha256:
      'd7bc30c9428b3c87a5dc0d23e4e98ebafa5c4d78702c32c41a804aa646a07508',
  }),
  Object.freeze({
    id: 'e151_report',
    role: 'frozen-e151-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-124-RR-06-RR-07-RR-16-E151-客户端战斗反馈八类下行帧解包消费静态闭环.md',
    bytes: 15_657,
    lines: 178,
    sha256:
      'ccd75286a64ce7cec2750d31b4f3383c92a5562f354b0cb4df350c3ebfa400c9',
  }),
  Object.freeze({
    id: 'e39_report',
    role: 'frozen-e39-mob-ai-compatibility',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-16-13-E39精确MobAI兼容接入.md',
    bytes: 12_745,
    lines: 120,
    sha256:
      'db0ddca55d97ceb5ba1df366ea3f544e114f478285b3efdb4d9d87b59dc914a7',
  }),
]);

const INPUT_BY_ID = Object.freeze(
  Object.fromEntries(INPUT_SPECS.map((spec) => [spec.id, spec])),
);

export const FUNCTION_SPECS = Object.freeze([
  ['heartbeat', '080632b0', 419, 420, '9890d98523ecbc27c76997b7914bafc0c1fea168b8ab9e687d5fdd461d16a481'],
  ['perform_violence', '080bbb9c', 66, 68, '1bd2566f3c8f8bcadc3223539e788ba2aa722dd0acf8b99c95dd328dc483706c'],
  ['perform_cast', '080a3a74', 23, 24, '2412b331329264ad485ace2433849d5967cf232541f1d1faeef10ea954ea27bb'],
  ['battle_body', '080bafa8', 2813, 2816, '537dcab0fc8453bc6a05da161a7c6959d087ccc531e923934587528254dd095a'],
  ['update_spawn_position_chase', '080bf948', 262, 264, 'a4065cfa8688809d749ec6c26e8c00a7bf51092ba2e9017a7ac32870db17910b'],
  ['chase_enemy', '080bffd4', 828, 828, 'bdea725cf81369388716be9b14851e91df39c430f22988eaa1561d2fdbc9d260'],
  ['stop_chase_enemy', '080c04f0', 255, 256, '8f1ecaa7be41df3fca14f168660833f319df9e98da0886489ea20cab3c6e6883'],
  ['perform_chase', '080c08e4', 642, 648, '6735f25dc26bd47fdd951e534ba15333af493a35ec5b0ae17bef414438a36c43'],
  ['generate_flee_goal', '080c0f28', 1013, 1016, '200d0dd444a985bce7837b60d82835dd49634c5cdfc16a6c74b5008f90506fb1'],
  ['update_spawn_position_flee', '080c1320', 474, 476, '2b9bb1d14e3fcd11dc8f6c6f6141ac9c99dc66db7f98b0bd30d5b8d7acd2b02c'],
  ['flee_to_point', '080c14fc', 478, 480, 'f0798d341734977de75347a33d7700aae4da1e8c8c955b8e66ff315e957b1d36'],
  ['flee_enemy', '080c16dc', 369, 372, '6b6cec3d83bca13e3fa6dac86b56ed9f145a2d12eaab9592a3ec3d2a42d59b54'],
  ['flee_spawn_able_to_say', '080c1850', 119, 120, 'caf59a9c6de35c51b2b7752b541af657e3c7d5e88e06fbd27f24810695f3348a'],
  ['stop_flee_enemy', '080c18c8', 275, 276, '5585f59770f0eea6a96830a2596ec46ad0c4c9b86ea8569aac00455a2ab693e9'],
  ['perform_flee', '080c1b38', 674, 680, '6696718ad0a4754bdef04ecc0757db2f175e6cc7a6d47bfe4d248fa4744e2b09'],
  ['is_hp_wimpy', '080c1ef8', 448, 448, '3a392b91f7e8ed6ee7074e9da3f0cf6b42912d3aa813e6aa8da05a5cc697a02a'],
  ['find_max_hate_hv', '0809477c', 581, 584, 'a7b4e45e33e4206cbdb4c5a280bbe0f90c8e62dfbed2e149f0a07b63c672085f'],
  ['npc_select_vs_battle_target', '080949c4', 125, 128, '8b6ab57ab53719cfb18f4f3372222c0a2e043d6e8c069ed472ced4344727bfe5'],
  ['npc_memory_spawn_hostile_action', '08094b84', 709, 712, 'e4bbbda1dd249da263df04caaa62760eaf55304c57729b44ca64a0ec0eda28ab'],
  ['idlenpc_participate_in_battle', '08094fbc', 322, 328, '1c3ab4384b61d3ad34994e611dd63b6ffc9b95e6133d04e5563bd468217d1107'],
  ['npc_do_something_as_professional', '08092ecc', 616, 616, '1e5b29b075169d0c25f2fb80c127d3c3274c8d0e3f690d890511a7e61296086c'],
  ['npc_change_target', '080e7270', 159, 160, 'c2b3b0f2e68aafe28e36029524f3b1573334c6730e704fc88fe95ef7aba6e736'],
  ['npc_request_action', '08112a34', 175, 176, '8a99fba6c4c384e9240f8abc4c5398646c4e3a340e2f0eb5abd91348e23f417d'],
  ['npc_shout_yell', '08112b8c', 758, 760, '66bf94983bb1d452c70fbe92e09c1ec8c1ca41fd073f514c85d588526aed1ba0'],
  ['npc_shout_help', '08112e84', 754, 756, '90e31e47eccd8c6aabf7ea6af4df045cd385af59dc8da8fd78308edea5ec2892'],
  ['do_event_help', '081132e8', 766, 768, 'a014a7b6b03db56f05303d7e18e245c7b121757d77707c2377924d9d380da4ff'],
  ['get_linkmob_idx', '081174d4', 52, 52, '63d604649cb1fc746d93d73ebf1ccd24187c0cd953d6f4ef54cb52fffe24f9a4'],
  ['ask_help_linkmob_fellow', '0811766c', 339, 340, 'f613bddb1c5282a45fecca027a07ba218750b8c010f355c45ef464a2d9f04cee'],
  ['battlenpc_heal_cast_spawn', '08125960', 390, 392, '59cae24222115f9bfe2e0026741f94053c5c114b9070c3dc3f28bea8618ca2f6'],
  ['chasenpc_interrupt_cast_spawn', '081254d8', 520, 520, 'b0bbb0477c136fbdc9992ff130c7db1681f18ffafc672524860c9325d89640bd'],
  ['chasenpc_resort_attack_magic', '081256e0', 135, 136, 'da7a9ac9d2a66e3db9463d64ea373eefdd786395ecd1b811eaa5321fbdb15de3'],
  ['chasenpc_attack_cast', '08125768', 502, 504, '529f3c2d36e59a9801da2fe475a9c67a7409866e082aa9abcb9a7df8ef2e4945'],
  ['chasenpc_meleetype_casting_probability', '08125ae8', 127, 128, '6620da0ed67933fbf3e8a44f50296cca95fd06b1de4a26e74465c9e7c29a076e'],
  ['chasenpc_castertype_casting_probability', '08125b68', 459, 460, 'c1d5e839312db58e9cecc41414ab2fd13da3bf228d0e2e4c45a717f0c3985c36'],
  ['fleenpc_escape_cast', '081265dc', 522, 524, '046203e9aa2222346adcf754d30d9726b6173ce9d7b54f4d841a52c1853c7780'],
  ['get_npc_do_something_chase', '08126574', 103, 104, 'a7fe0e3b917875c959949ead3503ba726e7367c986c91ce5a9b5221a17e9bdd5'],
  ['get_npc_do_something_flee', '08126cdc', 103, 108, 'e4fc766744f1fd8679a4074951fb7f12d5a4afa8cb9f9f9867b37887df905310'],
  ['mobclass_dummy_pattern_chase', '08125d34', 63, 64, '65c0975dff3843ba1876921fb07f68b039b4612d74fb8b57ddeeb918f524554f'],
  ['mobclass_knight_pattern_chase', '08125d98', 276, 276, '65c1ef2d383c6fa797f0c486a93dd4ec3b4d019f5901b856086c427ea517ead8'],
  ['mobclass_templar_pattern_chase', '08125eac', 414, 416, '5ab5d1eb385082004c8c1b9de4031c3b5fe29be7d52311b0efa30648a56b5646'],
  ['mobclass_wizard_pattern_chase', '0812607c', 270, 272, '89b9f17052bcc9d1c8ce32807f6991e41b81a13947fdd635e555cd3162346c15'],
  ['mobclass_mystick_pattern_chase', '081261a4', 276, 276, 'dda88928a01507638727022085e1d2e894d15831c209d4b41b098d6d39fff42c'],
  ['mobclass_slaughter_pattern_chase', '081262d0', 276, 276, 'e49c53ba45a28ec566dcd96ae4069de6cb998cce46faebd7d35d55113d9aa41f'],
  ['mobclass_basedummy_pattern_chase', '081263e4', 400, 400, 'efb0c8fecd501a1f937b7e1115fd2c5e1a2ef2dde758fa23472edaafaa8a626e'],
  ['mobclass_dummy_pattern_flee', '081267e8', 63, 64, '4239f20065749a651be9d4b6770a2f38898044e1c64db486090bb93ad8d8adb2'],
  ['mobclass_knight_pattern_flee', '0812684c', 134, 136, '21f73c7de92de36b4d8650c822272d88e7b16cacb5d494a1ecf68d20681b90d6'],
  ['mobclass_templar_pattern_flee', '081268d4', 254, 256, '2a6a459756380926dd342e8ae963a34975376d39cb8e7d64b3be77f4eaa28f17'],
  ['mobclass_wizard_pattern_flee', '08126a04', 134, 136, '3f2b2755a16204eafb47f5269a575add80e3ae2c647269f9fdbeda9284b26faa'],
  ['mobclass_mystick_pattern_flee', '08126aa4', 134, 136, '042d7e50ad5c710c4c4e1d8834a040c63290874a053b211d0d758279cf12fb9e'],
  ['mobclass_slaughter_pattern_flee', '08126b44', 134, 136, '3a1a196bf93fc53d31c09a5d886dff5a3cec683c75e85df1642aa3d0abb0dfe9'],
  ['mobclass_basedummy_pattern_flee', '08126bcc', 271, 272, '04cf737f0c19400c1b4a6245dd94fd461c8659c604a168dc43c039d39f13f338'],
  ['idlenpc_heal_cast', '08124a28', 942, 944, 'e9efc81fb432d9ed8d4b05f1147d16843d99940c99662dc60e6c8d01fa72f32d'],
  ['get_spawn_distance', '080a6084', 131, 132, '26f6fecb3f7d56178c9bf0f58d33ccc20bf0b7bd2f3e66928c9fb333a03e8803'],
  ['get_attackable_distance', '0808f8f4', 233, 236, '01f0f13e8caf6e63598ef3f9807aa914660b5ceca735a0d0b57b59f8e0bd8f14'],
  ['number', '08064f94', 105, 108, '508861cc927a79a691878267997ac740a2a5a1291b68924004b8df2b2a7d31b4'],
  ['number1_100', '08123630', 73, 76, '7fdf6f290459cc1d3c3cba9824dbc85ef2fd942ad38d7f0ed05dd1a589d96757'],
  ['is_spawn_casting', '080a1088', 84, 84, '991633db91e1af749cd32af41d0f643603a27a2d2c7c6aede91a3e2f87b8bfdd'],
  ['path_clean', '08126ddc', 44, 44, 'cdb8d0dd8c0d40f9b3965334b5e3e2eb45e71784b776e5dea93a2b29787cb5b5'],
  ['spawnfaction_vs_spawnfaction', '080c3bfc', 635, 636, '2bf0907e4450eb77d166d1aa4e3afd21e81b68dfcbd17c39783697b4b5952271'],
  ['get_consider', '080c5d74', 207, 208, 'c2fc8b7ff59a7c5df43f2ae316188b96d8eab3dea10d9831f4d1a2e171a7ec8a'],
  ['find_hate', '080937c4', 83, 84, 'a76d92b29aec10c335008bcd931161150d48a433a56ea254083e37fe84b1fc62'],
].map(([name, address, stSize, span, sha256]) =>
  Object.freeze({ name, address, stSize, span, sha256 }),
));

export const CONSTANT_SPECS = Object.freeze([
  ['flee_patrol_reuse', '081510e0', 'f32', 'd6c6b040', 5.5242719650268555],
  ['flee_goal_z_bias', '081510e8', 'f64', '0000000000001240', 4.5],
  ['flee_speed_scale', '081510f4', 'f32', '0000fa43', 500],
  ['flee_speed_divisor', '081510f8', 'f32', '0000c842', 100],
  ['flee_path_skip', '081510fc', 'f32', 'd6c6b040', 5.5242719650268555],
  ['wimpy_scale', '081511c4', 'f32', '0000c842', 100],
  ['wimpy_bias', '081511c8', 'f64', '000000000000e03f', 0.5],
  ['hate_met_scale', '0814d404', 'f32', '0000c03f', 1.5],
  ['hate_met_base', '0814d408', 'f32', '0000c842', 100],
  ['number_denominator', '081462c8', 'f64', '000000000000e041', 2147483648],
  ['help_percent_scale', '08160538', 'f32', '0000c842', 100],
  ['caster_raw_scale', '08162e28', 'f32', 'cdcc4c3f', 0.800000011920929],
  ['caster_divisor', '08162e2c', 'f32', '0000c842', 100],
  ['caster_floor_multiplier', '08162e30', 'f32', '9a99993f', 1.2000000476837158],
  ['templar_chase_percent_scale', '08162e34', 'f32', '0000c842', 100],
  ['basedummy_chase_percent_scale', '08162e38', 'f32', '0000c842', 100],
  ['templar_flee_percent_scale', '08162e88', 'f32', '0000c842', 100],
  ['basedummy_flee_percent_scale', '08162e8c', 'f32', '0000c842', 100],
].map(([id, address, type, bytesHex, value]) =>
  Object.freeze({ id, address, type, bytesHex, value }),
));

export const BYTE_ANCHORS = Object.freeze([
  ['perform_flee.outer_state_nonzero', '080c1c19', '83b8b8010000007506e9a3010000'],
  ['perform_flee.template_bit1_gate', '080c1ca8', '8b45f88b80b801000083e00285c0753c'],
  ['perform_chase.state_zero_gate', '080c09b5', '83b8b8010000007406e991'],
  ['is_hp_wimpy.null_target_no_clear', '080c1f78', '8b450883782400750bb800000000'],
  ['is_hp_wimpy.threshold_math', '080c1fe4', 'db45f88b45f4db80a82e0000d905c4111508def9dec9dd05c8111508dec1'],
  ['is_hp_wimpy.trunc_fcw', '080c2002', 'd97df08b4df0c645f10cd96df0894df0db5decd96df08b45ec'],
  ['is_hp_wimpy.set_bit0', '080c2046', '83ca018990b8010000'],
  ['is_hp_wimpy.clear_bit0_target_weaker', '080c2060', '83e2fe8990b8010000'],
  ['is_hp_wimpy.clear_bit0_above_threshold', '080c2078', '83e2fe8990b8010000'],
  ['is_hp_wimpy.path_clean_gate', '080c2092', '8b807001000083e01085c0740e83ec0cff7508'],
  ['find_max_hate.mode_compare', '08094978', '83b8500b0000007f1b'],
  ['find_max_hate.distance_baseline_not_updated', '08094981', 'db45ecd945e8d9c9dae9dfe0'],
  ['find_max_hate.high_branch_strict', '0809499c', '8b45fc8b55f08b400c3b420c7e06'],
  ['linkmob.c14_suppression_write', '08117786', '66c780140c00000100'],
  ['linkmob.eight_slot_bound', '081176c4', '8b45f883c0083945fc'],
  ['event_help.mode5_start_slot', '081135a6', '837830057507c745dc01000000'],
  ['event_help.trunc_percent_fcw', '0811358d', 'd97dd88b45d8c645d90cd96dd88945d8db5de0d96dd8'],
  ['event_help.hp_band_26_29', '081135b3', '837de0197e06837de01d7e11'],
  ['event_help.hp_band_56_59', '081135bf', '837de0377e1f837de03b7e05'],
  ['event_help.helper_target_call_args', '081135d0', '83ec04ff75dcff75fcff75f8e87f230100'],
  ['templar_chase.trunc_percent_fcw', '08125fc2', 'd97dec8b45ecc645ed0cd96dec8945ecdb5df4d96dec'],
  ['templar_chase.hp_band_21_29', '08125fd8', '837df4147e12837df41d7f0c'],
  ['templar_chase.hp_band_51_59', '08125ff0', '837df4327e12837df43b7f0c'],
  ['basedummy_chase.hp_band_21_29', '08126517', '837df0147e1c837df01d7f16'],
  ['templar_flee.hp_band_11_19', '08126978', '837df80a7e12837df8137f0c'],
  ['basedummy_flee.hp_band_11_19', '08126c92', '837df40a7e19837df4137f13'],
  ['number1_100.cursor_mod1000', '08123658', '8b15a880160842c745f8e803000089d099f77df8'],
  ['melee_probability.strict_roll_compare', '08125b49', 'e8e2daffff8945f08b45f03b45fc7d07'],
  ['caster_probability.auto_success', '08125c5d', '83b8500b0000007f22'],
  ['caster_probability.threshold_6', '08125d08', 'c745fc06000000'],
  ['caster_probability.strict_roll_compare', '08125d15', 'e816d9ffff8945e08b45e03b45fc7d07'],
  ['interrupt.loop_2_slots', '0812550c', '8b451083c0023945f4'],
  ['attack.loop_6_slots', '08125784', '8b451083c0063945f8'],
  ['escape.loop_2_slots', '081265f8', '8b451083c0023945f8'],
  ['heal.loop_2_slots', '081259a4', '837df8017e06'],
  ['attack.resort_write_slot11', '08125757', '8b45f08982b8040000'],
  ['interrupt.swap_only_first_slot', '0812564f', '8b45f43b4510756a'],
].map(([id, address, bytesHex]) =>
  Object.freeze({ id, address, bytesHex }),
));

function edge(source, site, target, targetName) {
  return Object.freeze({ source, site, target, targetName });
}

export const DIRECT_CALL_EDGES = Object.freeze([
  edge('heartbeat', '08063302', '080c1b38', 'perform_flee'),
  edge('heartbeat', '08063310', '080c08e4', 'perform_chase'),
  edge('heartbeat', '0806333f', '080a3a74', 'perform_cast'),
  edge('heartbeat', '0806337c', '080bbb9c', 'perform_violence'),
  edge('perform_violence', '080bbbad', '080bafa8', 'battle_body'),
  edge('perform_cast', '080a3a7f', '080a3004', 'cast_body'),
  edge('perform_cast', '080a3a84', '080a5e34', 'clean_cast_list'),

  edge('perform_flee', '080c1c2e', '080a1088', 'is_spawn_casting'),
  edge('perform_flee', '080c1c79', '080a68b8', 'update_remote_spawn_position'),
  edge('perform_flee', '080c1ccf', '08126cdc', 'get_npc_do_something_flee'),
  edge('perform_flee', '080c1d2e', '080a1088', 'is_spawn_casting'),
  edge('perform_flee', '080c1d48', '080c16dc', 'flee_enemy'),
  edge('perform_flee', '080c1d7c', '080a1088', 'is_spawn_casting'),
  edge('perform_flee', '080c1d96', '080c16dc', 'flee_enemy'),
  edge('perform_flee', '080c1daa', '080a1088', 'is_spawn_casting'),
  edge('perform_flee', '080c1dc2', '080c1320', 'update_spawn_position_flee'),

  edge('perform_chase', '080c09ca', '080a1088', 'is_spawn_casting'),
  edge('perform_chase', '080c0a70', '080a68b8', 'update_remote_spawn_position'),
  edge('perform_chase', '080c0ab1', '08126574', 'get_npc_do_something_chase'),
  edge('perform_chase', '080c0adf', '080a6084', 'get_spawn_distance'),
  edge('perform_chase', '080c0af3', '0808f8f4', 'get_attackable_distance'),
  edge('perform_chase', '080c0b12', '080a1088', 'is_spawn_casting'),
  edge('perform_chase', '080c0b28', '080bffd4', 'chase_enemy'),
  edge('perform_chase', '080c0b36', '080a1088', 'is_spawn_casting'),
  edge('perform_chase', '080c0b4c', '080bf948', 'update_spawn_position_chase'),

  edge('battle_body', '080bb0fe', '080a1088', 'is_spawn_casting'),
  edge('battle_body', '080bb1a7', '080949c4', 'npc_select_vs_battle_target'),
  edge('battle_body', '080bb211', '08064f94', 'number'),
  edge('battle_body', '080bb775', '080c55d0', 'do_spawn_vs_spawn_hostile'),
  edge('battle_body', '080bb87e', '0808f8f4', 'get_attackable_distance'),
  edge('battle_body', '080bb892', '080a6084', 'get_spawn_distance'),

  edge('is_hp_wimpy', '080c1fd6', '0808e40c', 'spawn_cal_pure_vithp_table'),
  edge('is_hp_wimpy', '080c20a5', '08126ddc', 'path_clean'),
  edge('npc_select_vs_battle_target', '080949fe', '0809477c', 'find_max_hate_hv'),
  edge('npc_select_vs_battle_target', '08094a30', '080e7270', 'npc_change_target'),

  edge('npc_request_action', '08112aa6', '081174d4', 'get_linkmob_idx'),
  edge('npc_request_action', '08112ac5', '0811766c', 'ask_help_linkmob_fellow'),
  edge('npc_request_action', '08112ad9', '08112e84', 'npc_shout_help'),
  edge('ask_help_linkmob_fellow', '08117718', '08088454', 'find_spawn'),
  edge('ask_help_linkmob_fellow', '08117746', '08094b84', 'npc_memory_spawn_hostile_action'),
  edge('ask_help_linkmob_fellow', '08117767', '080e7270', 'npc_change_target'),
  edge('ask_help_linkmob_fellow', '08117775', '08094fbc', 'idlenpc_participate_in_battle'),
  edge('ask_help_linkmob_fellow', '081177a1', '08092ecc', 'npc_do_something_as_professional'),
  edge('npc_shout_help', '08112f89', '080f8bd4', 'get_neighbor_spawn_list'),
  edge('npc_shout_help', '081130a0', '080c57b8', 'do_spawn_vs_spawn_friendly'),
  edge('npc_shout_help', '081130c0', '080a6084', 'get_spawn_distance'),
  edge('npc_shout_help', '08113122', '08112754', 'make_eventmsg'),
  edge('npc_shout_help', '08113142', '08112818', 'send_eventmsg'),
  edge('do_event_help', '08113302', '08088454', 'find_spawn'),
  edge('do_event_help', '08113316', '08088454', 'find_spawn'),
  edge('do_event_help', '08113331', '08088454', 'find_spawn'),
  edge('do_event_help', '08113441', '080c3bfc', 'spawnfaction_vs_spawnfaction'),
  edge('do_event_help', '08113455', '080c3bfc', 'spawnfaction_vs_spawnfaction'),
  edge('do_event_help', '081134a3', '080c5d74', 'get_consider'),
  edge('do_event_help', '081134c6', '08094b84', 'npc_memory_spawn_hostile_action'),
  edge('do_event_help', '081134d7', '080e7270', 'npc_change_target'),
  edge('do_event_help', '081134e5', '08094fbc', 'idlenpc_participate_in_battle'),
  edge('do_event_help', '0811350f', '08092ecc', 'npc_do_something_as_professional'),
  edge('do_event_help', '08113526', '080937c4', 'find_hate'),
  edge('do_event_help', '0811355e', '080a1088', 'is_spawn_casting'),
  edge('do_event_help', '081135dc', '08125960', 'battlenpc_heal_cast_spawn'),

  edge('flee_enemy', '080c172b', '080c0f28', 'generate_flee_goal'),
  edge('flee_enemy', '080c173d', '08126e08', 'get_path'),
  edge('flee_enemy', '080c17cf', '080a6274', 'get_spawn_point_2D_distance'),
  edge('flee_enemy', '080c1802', '080a81b0', 'get_zPos_on_path'),
  edge('flee_enemy', '080c1835', '080c14fc', 'flee_to_point'),
  edge('flee_enemy', '080c1843', '080c1850', 'flee_spawn_able_to_say'),

  edge('mobclass_dummy_pattern_chase', '08125d69', '08112e84', 'npc_shout_help'),
  edge('mobclass_knight_pattern_chase', '08125ddb', '08112e84', 'npc_shout_help'),
  edge('mobclass_knight_pattern_chase', '08125e5d', '081254d8', 'chasenpc_interrupt_cast_spawn'),
  edge('mobclass_knight_pattern_chase', '08125e79', '08125ae8', 'chasenpc_meleetype_casting_probability'),
  edge('mobclass_knight_pattern_chase', '08125e9d', '08125768', 'chasenpc_attack_cast'),
  edge('mobclass_templar_pattern_chase', '08125eef', '08112e84', 'npc_shout_help'),
  edge('mobclass_templar_pattern_chase', '08125f6d', '081254d8', 'chasenpc_interrupt_cast_spawn'),
  edge('mobclass_templar_pattern_chase', '08125f87', '08125b68', 'chasenpc_castertype_casting_probability'),
  edge('mobclass_templar_pattern_chase', '08126021', '08125960', 'battlenpc_heal_cast_spawn'),
  edge('mobclass_templar_pattern_chase', '0812603d', '08125768', 'chasenpc_attack_cast'),
  edge('mobclass_wizard_pattern_chase', '081260bf', '08112e84', 'npc_shout_help'),
  edge('mobclass_wizard_pattern_chase', '08126141', '081254d8', 'chasenpc_interrupt_cast_spawn'),
  edge('mobclass_wizard_pattern_chase', '08126157', '08125b68', 'chasenpc_castertype_casting_probability'),
  edge('mobclass_wizard_pattern_chase', '0812617b', '08125768', 'chasenpc_attack_cast'),
  edge('mobclass_mystick_pattern_chase', '081261e7', '08112e84', 'npc_shout_help'),
  edge('mobclass_mystick_pattern_chase', '08126269', '081254d8', 'chasenpc_interrupt_cast_spawn'),
  edge('mobclass_mystick_pattern_chase', '08126285', '08125b68', 'chasenpc_castertype_casting_probability'),
  edge('mobclass_mystick_pattern_chase', '081262a9', '08125768', 'chasenpc_attack_cast'),
  edge('mobclass_slaughter_pattern_chase', '08126313', '08112e84', 'npc_shout_help'),
  edge('mobclass_slaughter_pattern_chase', '08126395', '081254d8', 'chasenpc_interrupt_cast_spawn'),
  edge('mobclass_slaughter_pattern_chase', '081263b1', '08125ae8', 'chasenpc_meleetype_casting_probability'),
  edge('mobclass_slaughter_pattern_chase', '081263d5', '08125768', 'chasenpc_attack_cast'),
  edge('mobclass_basedummy_pattern_chase', '0812643e', '08112e84', 'npc_shout_help'),
  edge('mobclass_basedummy_pattern_chase', '081264c8', '081254d8', 'chasenpc_interrupt_cast_spawn'),
  edge('mobclass_basedummy_pattern_chase', '0812652e', '08125960', 'battlenpc_heal_cast_spawn'),
  edge('mobclass_basedummy_pattern_chase', '08126548', '08125b68', 'chasenpc_castertype_casting_probability'),
  edge('mobclass_basedummy_pattern_chase', '0812656a', '08125768', 'chasenpc_attack_cast'),

  edge('mobclass_dummy_pattern_flee', '0812681d', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_knight_pattern_flee', '08126888', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_knight_pattern_flee', '081268c3', '081265dc', 'fleenpc_escape_cast'),
  edge('mobclass_templar_pattern_flee', '08126910', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_templar_pattern_flee', '081269a9', '08125960', 'battlenpc_heal_cast_spawn'),
  edge('mobclass_templar_pattern_flee', '081269c5', '081265dc', 'fleenpc_escape_cast'),
  edge('mobclass_wizard_pattern_flee', '08126a40', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_wizard_pattern_flee', '08126a7b', '081265dc', 'fleenpc_escape_cast'),
  edge('mobclass_mystick_pattern_flee', '08126ae0', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_mystick_pattern_flee', '08126b1b', '081265dc', 'fleenpc_escape_cast'),
  edge('mobclass_slaughter_pattern_flee', '08126b80', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_slaughter_pattern_flee', '08126bbb', '081265dc', 'fleenpc_escape_cast'),
  edge('mobclass_basedummy_pattern_flee', '08126c1e', '08112b8c', 'npc_shout_yell'),
  edge('mobclass_basedummy_pattern_flee', '08126ca6', '08124a28', 'idlenpc_heal_cast'),
  edge('mobclass_basedummy_pattern_flee', '08126cce', '081265dc', 'fleenpc_escape_cast'),

  edge('chasenpc_interrupt_cast_spawn', '08125561', '080a1a18', 'get_cast_cost'),
  edge('chasenpc_interrupt_cast_spawn', '08125595', '080a1a18', 'get_cast_cost'),
  edge('chasenpc_interrupt_cast_spawn', '081255d6', '08117954', 'find_recast'),
  edge('chasenpc_interrupt_cast_spawn', '081255f5', '080c55d0', 'do_spawn_vs_spawn_hostile'),
  edge('chasenpc_interrupt_cast_spawn', '08125614', '080a2bd4', 'cast_body_check_distance'),
  edge('chasenpc_interrupt_cast_spawn', '08125641', '08124800', 'npc_say_the_magic_words'),
  edge('chasenpc_attack_cast', '08125808', '080a1a18', 'get_cast_cost'),
  edge('chasenpc_attack_cast', '0812583d', '080a1a18', 'get_cast_cost'),
  edge('chasenpc_attack_cast', '0812587e', '08117954', 'find_recast'),
  edge('chasenpc_attack_cast', '081258c1', '08124704', 'is_stack_buff'),
  edge('chasenpc_attack_cast', '081258e0', '080a2bd4', 'cast_body_check_distance'),
  edge('chasenpc_attack_cast', '08125902', '080c55d0', 'do_spawn_vs_spawn_hostile'),
  edge('chasenpc_attack_cast', '08125920', '08124800', 'npc_say_the_magic_words'),
  edge('chasenpc_attack_cast', '08125937', '081256e0', 'chasenpc_resort_attack_magic'),
  edge('battlenpc_heal_cast_spawn', '081259f5', '080a1a18', 'get_cast_cost'),
  edge('battlenpc_heal_cast_spawn', '08125a29', '080a1a18', 'get_cast_cost'),
  edge('battlenpc_heal_cast_spawn', '08125a6a', '08117954', 'find_recast'),
  edge('battlenpc_heal_cast_spawn', '08125a99', '080c57b8', 'do_spawn_vs_spawn_friendly'),
  edge('battlenpc_heal_cast_spawn', '08125ab8', '08124800', 'npc_say_the_magic_words'),
  edge('fleenpc_escape_cast', '08126674', '080a1a18', 'get_cast_cost'),
  edge('fleenpc_escape_cast', '081266a9', '080a1a18', 'get_cast_cost'),
  edge('fleenpc_escape_cast', '081266ea', '08117954', 'find_recast'),
  edge('fleenpc_escape_cast', '0812672d', '08124704', 'is_stack_buff'),
  edge('fleenpc_escape_cast', '0812674c', '080a2bd4', 'cast_body_check_distance'),
  edge('fleenpc_escape_cast', '08126777', '080c55d0', 'do_spawn_vs_spawn_hostile'),
  edge('fleenpc_escape_cast', '0812679a', '080c57b8', 'do_spawn_vs_spawn_friendly'),
  edge('fleenpc_escape_cast', '081267b8', '08124800', 'npc_say_the_magic_words'),
  edge('chasenpc_meleetype_casting_probability', '08125b03', '080a6084', 'get_spawn_distance'),
  edge('chasenpc_meleetype_casting_probability', '08125b17', '0808f8f4', 'get_attackable_distance'),
  edge('chasenpc_meleetype_casting_probability', '08125b49', '08123630', 'number1_100'),
  edge('chasenpc_castertype_casting_probability', '08125c3b', '080a6084', 'get_spawn_distance'),
  edge('chasenpc_castertype_casting_probability', '08125c4f', '0808f8f4', 'get_attackable_distance'),
  edge('chasenpc_castertype_casting_probability', '08125d15', '08123630', 'number1_100'),
]);

const PATTERN_NAMES = Object.freeze({
  1: 'dummy',
  2: 'knight',
  3: 'knight',
  4: 'knight',
  5: 'templar',
  6: 'wizard',
  7: 'wizard',
  8: 'wizard',
  9: 'wizard',
  10: 'wizard',
  11: 'mystick',
  12: 'mystick',
  13: 'mystick',
  14: 'slaughter',
  15: 'slaughter',
  16: 'slaughter',
  17: 'basedummy',
});

const CHASE_LANDINGS = Object.freeze({
  dummy: '08125d34',
  knight: '08125d98',
  templar: '08125eac',
  wizard: '0812607c',
  mystick: '081261a4',
  slaughter: '081262d0',
  basedummy: '081263e4',
});

const FLEE_LANDINGS = Object.freeze({
  dummy: '081267e8',
  knight: '0812684c',
  templar: '081268d4',
  wizard: '08126a04',
  mystick: '08126aa4',
  slaughter: '08126b44',
  basedummy: '08126bcc',
});

const DISPATCH_LANDING_SLOTS = Object.freeze({
  chase: Object.freeze([
    '08126594', '0812659c', '081265a4', '081265a4', '081265a4',
    '081265ac', '081265b4', '081265b4', '081265b4', '081265b4',
    '081265b4', '081265bc', '081265bc', '081265bc', '081265c4',
    '081265c4', '081265c4', '081265cc',
  ]),
  flee: Object.freeze([
    '08126cfc', '08126d04', '08126d0c', '08126d0c', '08126d0c',
    '08126d14', '08126d1c', '08126d1c', '08126d1c', '08126d1c',
    '08126d1c', '08126d24', '08126d24', '08126d24', '08126d2c',
    '08126d2c', '08126d2c', '08126d34',
  ]),
});

export const DISPATCH_SPECS = Object.freeze([
  Object.freeze({
    phase: 'chase',
    functionName: 'get_npc_do_something_chase',
    tableAddress: '08162e40',
    targetMap: CHASE_LANDINGS,
    landingSlots: DISPATCH_LANDING_SLOTS.chase,
  }),
  Object.freeze({
    phase: 'flee',
    functionName: 'get_npc_do_something_flee',
    tableAddress: '08162e90',
    targetMap: FLEE_LANDINGS,
    landingSlots: DISPATCH_LANDING_SLOTS.flee,
  }),
]);

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E154-R01',
    grade: 'A/B',
    status: 'open',
    area: 'live-tick-ordering-and-heartbeat-conditions',
    detail:
      'heartbeat 对 perform_flee/perform_chase/perform_cast/perform_violence 的直接调用次序已固定，perform_violence→battle_body 也已锚定；真实运行时的循环异常、条件分支执行计数、跨 tick 可观察时序尚未采集。',
  }),
  Object.freeze({
    id: 'E154-R02',
    grade: 'A',
    status: 'open',
    area: 'rng-state-and-sequence',
    detail:
      'number()/number1_100() 的分母、截断 CW、游标取模与比较边界已闭合，但 libc random() 状态、1000 项表内容、并发调用顺序与原版实测序列未恢复。',
  }),
  Object.freeze({
    id: 'E154-R03',
    grade: 'B',
    status: 'open',
    area: 'linkmob-live-membership-and-event-queue',
    detail:
      '8 槽结构、过滤、c14 写回与 professional 调用条件已闭合；运行时 LinkMob 成员装载、find_spawn 有效性、事件队列延迟与并发修改未观测。',
  }),
  Object.freeze({
    id: 'E154-R04',
    grade: 'B',
    status: 'open',
    area: 'shout-help-cross-tick-delivery',
    detail:
      '邻域容量 150、最多 8 个事件、事件 type=2/delay=10 与 trunc(distance) 门已固定；make_eventmsg 失败语义、跨 tick 队列顺序和丢失/合并未执行。',
  }),
  Object.freeze({
    id: 'E154-R05',
    grade: 'A/B',
    status: 'open',
    area: 'runtime-state-flag-producers',
    detail:
      'spawn+0x1b8、spawn+0x170、spawn+0xb54、spawn+0xb4d、spawn+0x174 的读取点与当前过滤已固定；这些状态位的完整写入者、帧间生命周期与客户端表现仍开放。',
  }),
  Object.freeze({
    id: 'E154-R06',
    grade: 'B',
    status: 'open',
    area: 'flee-path-rail-and-client-sync',
    detail:
      'generate_flee_goal 的巡逻/编组/随机候选主分支、flee_enemy 路径推进、flee_to_point 速度公式已静态映射；update_spawn_position_flee、flee_spawn_able_to_say、随机 rail 节点与真实移动同步未运行观测。',
  }),
  Object.freeze({
    id: 'E154-R07',
    grade: 'B',
    status: 'open',
    area: 'magic-words-heal-and-service-side-effects',
    detail:
      'npc_say_the_magic_words、idlenpc_heal_cast、battle 技能效果与 announce_Close* 服务关闭副作用只闭合到调用点和参数，未执行真实技能结果、资源扣除与客户端公告。',
  }),
  Object.freeze({
    id: 'E154-R08',
    grade: 'A/B',
    status: 'open',
    area: 'x87-fpu-precision-nan-overflow',
    detail:
      '已锚定各强制转换前的 0x0c00 截断控制字、f32/f64 常量及代表值；NaN/unordered、近整数、溢出、栈异常与原始 80-bit 舍入未做穷举或原二进制定量重放。',
  }),
  Object.freeze({
    id: 'E154-R09',
    grade: 'C',
    status: 'open',
    area: 'web-alignment-and-product-wiring',
    detail:
      '本轮不修改产品代码。已记录的 Web 对齐项仍需正向任务逐项接线与差分：外层 flee 门、find_max 距离基线截断、LinkMob c14/professional、do_event_help 早退与目标归属、各模式槽位和 strict roll 语义。',
  }),
  Object.freeze({
    id: 'E154-R10',
    grade: 'C',
    status: 'open',
    area: 'live-runtime-equivalence-claim',
    detail:
      '任何静态字节、调用边与确定性模型均不构成运行时、联网、原版 1:1 或生产等价声明；必须以原版转发/抓包与双端回放闭合。',
  }),
]);

export const CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E154-C01',
    topic: 'perform_flee 双层门',
    detail:
      '外层总门要求 type∈{2,4,0x18}、b54&2、spawn+0x170 满足 0x200=0/0x10!=0/0x1000=0/0x2000=0、stateFlags(+0x1b8)!=0 且未施法；template 才要求 type∈{4,0x18}、stateFlags bit1=0、target 非空且 handler 非空。现有 performFleeTemplateAllowed 只等价于 template 的位条件，不能替代外层门。',
  }),
  Object.freeze({
    id: 'E154-C02',
    topic: 'flee 外层与 chase 并发边界',
    detail:
      'perform_flee 外层只要求 stateFlags!=0，而 template 额外禁止 bit1；perform_chase 要求 stateFlags==0。因此 stateFlags=2 时 flee 外层仍可跑但 template 跳过，chase 也被跳过。',
  }),
  Object.freeze({
    id: 'E154-C03',
    topic: 'is_hp_wimpy target 空不清理',
    detail:
      'type=4/0x18 但 target(+0x24) 为空时立即返回 0，不读取 np、不计算阈值，也不清除旧 bit0；只有完整计算后才会清 bit0。',
  }),
  Object.freeze({
    id: 'E154-C04',
    topic: 'Ghidra ROUND 的 FPU 截断语义',
    detail:
      'is_hp_wimpy、do_event_help 与各 class heal 段在 FISTP 前把 FCW 高字节置 0x0c（0x0c00 = 向零截断）再恢复。故实际是 trunc(x+0.5) 或 trunc(100*hp/maxHp)，不是泛化的四舍五入；find_max_hate 距离基线同样向零截断。',
  }),
  Object.freeze({
    id: 'E154-C05',
    topic: 'do_event_help 目标与槽位归属',
    detail:
      'do_event_help 的 iVar2 是原求援者、iVar3 是 helper、iVar4 是 attacker；HP 段读取的是求援者 iVar2。治疗调用参数为 (helper=iVar3,target=iVar2,startSlot=(helper+0x30==5))；startSlot 不由 HP 段决定。',
  }),
  Object.freeze({
    id: 'E154-C06',
    topic: 'do_event_help engaged/早退语义',
    detail:
      '已 engaged helper 跳过 consider/初始仇恨/换目标/入战，但仍执行 find_hate 与后续治疗门，所以 engaged 且无既有 hate 不会补记仇恨或治疗；未 engaged 且 consider>2 则整个 handler 提前返回，连既有 hate 也不检查。',
  }),
  Object.freeze({
    id: 'E154-C07',
    topic: 'LinkMob c14 与 professional',
    detail:
      '每个有效成员先做 npc_memory_spawn_hostile_action；仅未 engaged 者尝试换目标与 participate。participate 成功后写 u16 member+0xc14=1；若 member+6!=0 才调用 npc_do_something_as_professional(member,2)。现有 JS 的 helpSuppressionCount 不是该字段模型。',
  }),
  Object.freeze({
    id: 'E154-C08',
    topic: '普通求援上限与距离',
    detail:
      'npc_shout_help 最多生成 8 个事件、邻域最多 150 候选、事件 type=2/delay=10；距离门为 trunc(get_spawn_distance) <= npcbase+0x114，等号接受。',
  }),
  Object.freeze({
    id: 'E154-C09',
    topic: '施法概率 strict roll 与自动分支',
    detail:
      '近战/远程概率调用 number1_100 后仅在 roll < threshold 时成功（roll==threshold 失败）；threshold=0 不抽 RNG；远程 b50<=0 且 distance>=attackable 直接成功且不抽 RNG。desired<=90 时回落到 108。',
  }),
  Object.freeze({
    id: 'E154-C10',
    topic: '打断使用闭区间 RNG',
    detail:
      '中断条件为 number(0,255) <= self+0x5c，等号成功；number 的 FPU 转换同样向零截断。该比较与 attack/heal/escape 的 number1_100 strict < 不同。',
  }),
  Object.freeze({
    id: 'E154-C11',
    topic: '槽位重排与扫描范围',
    detail:
      'interrupt 只扫 14..15，且仅首槽 14 成功时与 15 交换；attack 扫 6..11，成功后将命中槽滑至 11；escape 扫 12..13 不重排；heal 从参数 startSlot 扫到 1（start0→0/1，start1→1）且不重排。',
  }),
  Object.freeze({
    id: 'E154-C12',
    topic: 'find_max 距离模式与 Web 差异',
    detail:
      'b50>=1 取 hateNode+0x0c 最大值且严格 >（平票保留先出现者）；b50<1 先以 trunc(distance) 写 local_18，后续严格 < local_18 才替换，且替换后不刷新 local_18。当前 Web 使用 Math.round 且强过滤 alive，均需后续按证据对齐。',
  }),
  Object.freeze({
    id: 'E154-C13',
    topic: '每轮目标刷新与空选行为',
    detail:
      'battle_body 对非施法 NPC type4/0x18 每轮调用 npc_select_vs_battle_target 并写 battle node+4；若 find_max 返回空，select 返回 0 但不调用 npc_change_target，因此 battle node 变空而 spawn+0x24 可能保留旧值。',
  }),
  Object.freeze({
    id: 'E154-C14',
    topic: '同 tick 静态调用次序',
    detail:
      'heartbeat 直接次序为 perform_flee(0x08063302)→perform_chase(0x08063310)→perform_cast(0x0806333f)→perform_violence(0x0806337c)，而 perform_violence 再调用 battle_body(0x080bbbad)；目标刷新位于本轮追击/逃跑之后，下一 tick 才见其结果。',
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  liveRuntimeObserved: false,
  productionEquivalentClaimed: false,
  productCodeModified: false,
  sharedIndexesModified: false,
  databaseModified: false,
  gitModifiedByScript: false,
  networkUsed: false,
  servicesStarted: false,
  sourceBinaryExecuted: false,
  note:
    '仅新增 E154 verifier、测试、五份确定性 JSON 与本轮报告；只读分析本地 canonical ELF 与冻结前序证据，不修改 Web 产品源码、共享路线图/记分卡/版本/DB 或 Git。',
});

const ELF_BASE = 0x08048000;
const WS = Object.freeze(/\s/);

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
    return Object.is(left, right) || Math.abs(left - right) <= Number.EPSILON * Math.max(1, Math.abs(left), Math.abs(right)) * 4;
  }
  return isDeepStrictEqual(left, right);
}

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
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
  const distinctAddresses = [...new Set(functionSymbols.map((entry) => entry.address))]
    .sort((left, right) => left - right);
  const nextAddressByAddress = new Map(
    distinctAddresses.map((address, index) => [
      address,
      distinctAddresses[index + 1] ?? null,
    ]),
  );
  return {
    header,
    programHeaders,
    sectionHeaders,
    sections,
    functionSymbols,
    distinctFunctionAddresses: distinctAddresses,
    nextAddressByAddress,
    symbolCount,
  };
}

function requireObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label}必须是对象`);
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

function requireInteger(value, label) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label}必须是安全整数`);
  }
  return value;
}

function requireNonNegative(value, label) {
  const numeric = requireFinite(value, label);
  if (numeric < 0) throw new RangeError(`${label}不能为负数`);
  return numeric;
}

function baseType(type) {
  return requireInteger(type, 'type') & 0xfffe;
}

function trunc(value) {
  return Math.trunc(requireFinite(value, '数值'));
}

function normalizePercent(value) {
  const numeric = requireFinite(value, 'hpPercent');
  if (numeric < 0 || numeric > 100) {
    throw new RangeError('hpPercent 必须在 0..100');
  }
  return numeric;
}

export function hpPercent(hp, maxHp) {
  const current = requireFinite(hp, 'hp');
  const maximum = requireFinite(maxHp, 'maxHp');
  if (maximum <= 0) throw new RangeError('maxHp 必须大于 0');
  return Math.trunc((current / maximum) * 100);
}

export function wimpyThreshold(rate, pureVitHp) {
  const rateValue = requireFinite(rate, 'wimpyRate');
  const vitValue = requireFinite(pureVitHp, 'pureVitHp');
  return Math.trunc((rateValue / 100) * vitValue + 0.5);
}

export function modelIsHpWimpy({
  type,
  target = null,
  selfHp,
  targetHp,
  pureVitHp,
  rate,
  stateFlags = 0,
  spawn170Flags = 0,
  spawnNull = false,
} = {}) {
  const flags = requireInteger(stateFlags, 'stateFlags');
  if (
    spawnNull
    || target === null
    || target === undefined
    || ![4, 0x18].includes(baseType(type))
  ) {
    return {
      applicable: !spawnNull && [4, 0x18].includes(baseType(type)),
      threshold: null,
      belowThreshold: null,
      previousStateFlags: flags,
      stateFlags: flags,
      changed: false,
      pathClean: false,
      returned: 0,
    };
  }
  const self = requireFinite(selfHp, 'selfHp');
  const enemy = requireFinite(targetHp, 'targetHp');
  const threshold = wimpyThreshold(rate, pureVitHp);
  const belowThreshold = self < threshold;
  let nextFlags = flags;
  if (!belowThreshold) {
    nextFlags &= ~1;
  } else if (enemy < self) {
    nextFlags &= ~1;
  } else {
    nextFlags |= 1;
  }
  const changed = nextFlags !== flags;
  return {
    applicable: true,
    threshold,
    belowThreshold,
    previousStateFlags: flags,
    stateFlags: nextFlags,
    changed,
    pathClean: changed && (requireInteger(spawn170Flags, 'spawn170Flags') & 0x10) !== 0,
    returned: nextFlags,
  };
}

export function performFleeOuterAllowed({
  type,
  b54 = 0,
  spawn170 = 0,
  stateFlags = 0,
  casting = false,
} = {}) {
  const typeValue = baseType(type);
  const conditions = {
    type: [2, 4, 0x18].includes(typeValue),
    b54Bit1: (requireInteger(b54, 'b54') & 2) !== 0,
    spawn170NoBlock: (requireInteger(spawn170, 'spawn170') & 0x200) === 0,
    spawn170InBattle: (spawn170 & 0x10) !== 0,
    spawn170NoCast: (spawn170 & 0x1000) === 0,
    spawn170NoDead: (spawn170 & 0x2000) === 0,
    stateFlagsNonZero: requireInteger(stateFlags, 'stateFlags') !== 0,
    notCasting: casting !== true,
  };
  return {
    allowed: Object.values(conditions).every(Boolean),
    conditions,
  };
}

export function performFleeTemplateAllowed({
  type,
  stateFlags,
  targetPresent = true,
  handlerPresent = true,
} = {}) {
  const flags = requireInteger(stateFlags, 'stateFlags');
  const conditions = {
    type: [4, 0x18].includes(baseType(type)),
    bit1Clear: (flags & 2) === 0,
    targetPresent: targetPresent === true,
    handlerPresent: handlerPresent === true,
  };
  return {
    allowed: Object.values(conditions).every(Boolean),
    conditions,
  };
}

export function performChaseAllowed({
  spawnType,
  b54 = 0,
  spawn170 = 0,
  stateFlags = 0,
  casting = false,
  target = null,
} = {}) {
  const targetValue = requireObject(target ?? { present: false }, 'target');
  const targetType = targetValue.present === false
    ? -1
    : baseType(targetValue.type);
  const targetFlags = requireInteger(targetValue.spawn170 ?? 0, 'target.spawn170');
  const conditions = {
    targetPresent: targetValue.present !== false,
    targetType: [2, 4, 0x18].includes(targetType),
    targetNoBlock: (targetFlags & 0x200) === 0,
    spawnType: [4, 0x18].includes(baseType(spawnType)),
    b54Bit1: (requireInteger(b54, 'b54') & 2) !== 0,
    spawn170NoBlock: (requireInteger(spawn170, 'spawn170') & 0x200) === 0,
    spawn170InBattle: (spawn170 & 0x10) !== 0,
    spawn170NoCast: (spawn170 & 0x1000) === 0,
    spawn170NoDead: (spawn170 & 0x2000) === 0,
    stateFlagsZero: requireInteger(stateFlags, 'stateFlags') === 0,
    notCasting: casting !== true,
  };
  return {
    allowed: Object.values(conditions).every(Boolean),
    conditions,
  };
}

function validateRoll(roll, min, max) {
  const value = requireInteger(roll, 'roll');
  if (value < min || value > max) {
    throw new RangeError(`roll 必须在 ${min}..${max}`);
  }
  return value;
}

export function meleeCastingChance({
  distance,
  attackable,
  roll,
} = {}) {
  const dist = requireNonNegative(distance, 'distance');
  const attack = requireNonNegative(attackable, 'attackable');
  const threshold = dist <= attack ? 50 : 0;
  if (threshold === 0) {
    return { threshold, draws: 0, triggered: false, roll: null };
  }
  const rollValue = validateRoll(roll, 1, 100);
  return {
    threshold,
    draws: 1,
    triggered: rollValue < threshold,
    roll: rollValue,
  };
}

export function casterCastingChance({
  met,
  rawChase,
  b50,
  distance,
  attackable,
  roll,
} = {}) {
  const metValue = requireFinite(met, 'met');
  const rawChaseValue = requireFinite(rawChase, 'rawChase');
  if (rawChaseValue === 0) {
    return {
      earlyReturn: 'zero-rawChase',
      desired: 0,
      threshold: 0,
      autoSuccess: false,
      draws: 0,
      triggered: false,
      roll: null,
    };
  }
  if (rawChaseValue < 0) throw new RangeError('rawChase必须非负');
  const dist = requireNonNegative(distance, 'distance');
  const attack = requireNonNegative(attackable, 'attackable');
  const movement = requireFinite(b50, 'b50');
  let desired = ((metValue * 3 + 100) * 0.8 * rawChaseValue) / 100;
  if (desired <= 90) desired = 108;
  if (movement <= 0 && dist >= attack) {
    return {
      earlyReturn: null,
      desired,
      threshold: 0,
      autoSuccess: true,
      draws: 0,
      triggered: true,
      roll: null,
    };
  }
  let threshold = 0;
  if (dist > 90 && dist < desired) threshold = 50;
  if (dist <= 90 && attack <= dist) threshold = 10;
  if (dist <= attack) threshold = 6;
  if (threshold === 0) {
    return {
      earlyReturn: null,
      desired,
      threshold,
      autoSuccess: false,
      draws: 0,
      triggered: false,
      roll: null,
    };
  }
  const rollValue = validateRoll(roll, 1, 100);
  return {
    earlyReturn: null,
    desired,
    threshold,
    autoSuccess: false,
    draws: 1,
    triggered: rollValue < threshold,
    roll: rollValue,
  };
}

export function interruptRollSuccess({ met, roll } = {}) {
  const metValue = requireInteger(met, 'met');
  const rollValue = validateRoll(roll, 0, 255);
  return {
    draws: 1,
    success: rollValue <= metValue,
    roll: rollValue,
    met: metValue,
  };
}

function requireSlots(slots) {
  if (!Array.isArray(slots) || slots.length !== 16) {
    throw new RangeError('slots 必须包含 16 个槽位');
  }
  return structuredClone(slots);
}

export function rotateAttackMagicSlots({ slots, startSlot = 6 } = {}) {
  const next = requireSlots(slots);
  const start = requireInteger(startSlot, 'startSlot');
  if (start < 6 || start > 11) {
    throw new RangeError('startSlot 必须在 6..11');
  }
  const selected = next[start];
  for (let slot = start; slot < 11; slot += 1) next[slot] = next[slot + 1];
  next[11] = selected;
  return {
    slots: next,
    movedFrom: start,
    movedTo: 11,
    changed: start !== 11,
    selected,
  };
}

export function resolveInterruptSlots({ slots, shouldCast } = {}) {
  const next = requireSlots(slots);
  if (typeof shouldCast !== 'function') {
    throw new TypeError('shouldCast必须是函数');
  }
  for (let slot = 14; slot <= 15; slot += 1) {
    if (next[slot] !== null && next[slot] !== undefined && shouldCast(next[slot], slot)) {
      let swapped = false;
      if (slot === 14) {
        [next[14], next[15]] = [next[15], next[14]];
        swapped = true;
      }
      return { selectedSlot: slot, swapped, slots: next };
    }
  }
  return { selectedSlot: null, swapped: false, slots: next };
}

export function findHealSlot({ slots, startSlot = 0, shouldCast } = {}) {
  const next = requireSlots(slots);
  const start = requireInteger(startSlot, 'startSlot');
  if (start < 0 || start > 1) throw new RangeError('startSlot 必须在 0..1');
  if (typeof shouldCast !== 'function') throw new TypeError('shouldCast必须是函数');
  for (let slot = start; slot < 2; slot += 1) {
    if (next[slot] !== null && next[slot] !== undefined && shouldCast(next[slot], slot)) {
      return { selectedSlot: slot, slots: next };
    }
  }
  return { selectedSlot: null, slots: next };
}

export function scanEscapeSlots({ slots, shouldCast } = {}) {
  const next = requireSlots(slots);
  if (typeof shouldCast !== 'function') throw new TypeError('shouldCast必须是函数');
  for (let slot = 12; slot <= 13; slot += 1) {
    if (next[slot] !== null && next[slot] !== undefined && shouldCast(next[slot], slot)) {
      return { selectedSlot: slot, slots: next };
    }
  }
  return { selectedSlot: null, slots: next };
}

export function doEventHelpHealAllowed(percent) {
  const value = normalizePercent(percent);
  return (value >= 26 && value <= 29) || (value >= 56 && value <= 59);
}

export function doEventHelpHealStartSlot(helperOffset30) {
  return requireInteger(helperOffset30, 'helperOffset30') === 5 ? 1 : 0;
}

export function templarChaseHealStartSlot(percent) {
  const value = normalizePercent(percent);
  if (value >= 21 && value <= 29) return 0;
  if (value >= 51 && value <= 59) return 1;
  return null;
}

export function templarFleeHealAllowed(percent) {
  const value = normalizePercent(percent);
  return value >= 11 && value <= 19;
}

export function basedummyChaseHealAllowed(percent) {
  const value = normalizePercent(percent);
  return value >= 21 && value <= 29;
}

export function basedummyFleeHealAllowed(percent) {
  const value = normalizePercent(percent);
  return value >= 11 && value <= 19;
}

export function dispatchMobPattern(phase, mode) {
  if (phase !== 'chase' && phase !== 'flee') {
    throw new RangeError('phase必须为 chase 或 flee');
  }
  const numeric = requireInteger(mode, 'mode');
  if (numeric <= 0 || numeric > 17) return null;
  const kind = PATTERN_NAMES[numeric];
  return {
    phase,
    mode: numeric,
    kind,
    target: phase === 'chase' ? CHASE_LANDINGS[kind] : FLEE_LANDINGS[kind],
    functionName: `mobclass_${kind}_pattern_${phase}`,
  };
}

export function routeRequestAction({
  source = null,
  target = null,
  linkMobIndex = -1,
} = {}) {
  if (
    source === null
    || target === null
    || ![4, 0x18].includes(baseType(source.type))
    || (requireInteger(source.spawn170 ?? 0, 'source.spawn170') & 0x200) !== 0
    || (requireInteger(target.spawn170 ?? 0, 'target.spawn170') & 0x200) !== 0
  ) {
    return { route: 'none' };
  }
  return {
    route: linkMobIndex === -1 ? 'shout-help' : 'linkmob',
    linkMobIndex,
  };
}

export function planLinkMobHelp({
  sourceId,
  attackerId,
  groupIndex = 0,
  groupCount = 1,
  slots = [],
} = {}) {
  const source = requireInteger(sourceId, 'sourceId');
  const attacker = requireInteger(attackerId, 'attackerId');
  const index = requireInteger(groupIndex, 'groupIndex');
  const count = requireInteger(groupCount, 'groupCount');
  if (index < 0 || count <= 0 || index >= count) {
    throw new RangeError('groupIndex 必须在 0..groupCount-1');
  }
  const slotMembers = slots.slice(0, 8);
  while (slotMembers.length < 8) slotMembers.push(null);
  const actions = slotMembers.map((manifest, slot) => {
    if (manifest === null || manifest === undefined) {
      return { slot, memberId: null, action: 'skip-missing' };
    }
    const member = requireObject(manifest, `slots[${slot}]`);
    const id = requireInteger(member.id, `slots[${slot}].id`);
    if (id === 0) return { slot, memberId: id, action: 'skip-zero' };
    if (id === source) return { slot, memberId: id, action: 'skip-self' };
    if (id === attacker) return { slot, memberId: id, action: 'skip-attacker' };
    if (member.present === false) {
      return { slot, memberId: id, action: 'skip-missing' };
    }
    const engaged = (requireInteger(member.spawn170 ?? 0, `slots[${slot}].spawn170`) & 0x10) !== 0;
    const record = {
      slot,
      memberId: id,
      action: engaged ? 'record-hate-only' : 'record-hate-and-participate',
      memoryHostileAction: true,
      targetChange: false,
      participateAttempted: false,
      participateSucceeded: false,
      c14Written: null,
      professionalCalled: false,
    };
    if (!engaged) {
      record.targetChange = true;
      record.participateAttempted = true;
      record.participateSucceeded = member.participateResult === true;
      if (record.participateSucceeded) {
        record.c14Written = 1;
        record.professionalCalled = requireInteger(
          member.offset6 ?? 0,
          `slots[${slot}].offset6`,
        ) !== 0;
      }
    }
    return record;
  });
  return {
    groupIndex: index,
    slotLimit: 8,
    overflowCount: Math.max(0, slots.length - 8),
    eligibleCount: actions.filter((entry) =>
      entry.memoryHostileAction === true,
    ).length,
    actions,
  };
}

export function planShoutHelp({
  source = null,
  target = null,
  helpRange = 0,
  candidates = [],
} = {}) {
  if (
    source === null
    || target === null
    || ![4, 0x18].includes(baseType(source.type))
    || baseType(target.type) !== 2
    || (requireInteger(source.spawn170 ?? 0, 'source.spawn170') & 0x200) !== 0
    || (requireInteger(target.spawn170 ?? 0, 'target.spawn170') & 0x200) !== 0
  ) {
    return { events: [], scanned: 0 };
  }
  const range = requireInteger(helpRange, 'helpRange');
  if (range < 0 || range > 0xffff || range === 0) {
    return { events: [], scanned: 0 };
  }
  const sourceId = requireInteger(source.id, 'source.id');
  const targetId = requireInteger(target.id, 'target.id');
  const limited = candidates.slice(0, 150);
  const events = [];
  let scanned = 0;
  for (const candidate of limited) {
    if (events.length >= 8) break;
    scanned += 1;
    if (candidate === null || candidate === undefined) continue;
    if (requireInteger(candidate.id, 'candidate.id') === sourceId) continue;
    if (![4, 0x18].includes(baseType(candidate.type))) continue;
    const flags = requireInteger(candidate.spawn170 ?? 0, 'candidate.spawn170');
    if ((flags & (0x200 | 0x2000 | 0x1000 | 0x10)) !== 0) continue;
    if (candidate.friendly !== true) continue;
    if (trunc(requireNonNegative(candidate.distance, 'candidate.distance')) > range) continue;
    if (candidate.makeEventCreated === false) continue;
    events.push({
      type: 2,
      delay: 10,
      requesterId: sourceId,
      helperId: candidate.id,
      targetId,
    });
  }
  return { events, scanned, neighborCapacity: 150, eventLimit: 8 };
}

export function modelDoEventHelp({
  requester = null,
  helper = null,
  attacker = null,
  factionRequesterHelper = 0,
  factionAttackerHelper = 0,
  hateBefore = false,
  casting = false,
} = {}) {
  const result = {
    applicable: false,
    earlyReturn: null,
    initialBlockSkipped: false,
    c14Written: null,
    professionalCalled: false,
    hateChecked: false,
    healRequested: false,
    percent: null,
    healStartSlot: null,
    healTargetId: null,
  };
  if (requester === null || helper === null || attacker === null) return result;
  if (
    ![4, 0x18].includes(baseType(requester.type))
    || ![4, 0x18].includes(baseType(helper.type))
    || (requireInteger(requester.spawn170 ?? 0, 'requester.spawn170') & 0x200) !== 0
    || (requireInteger(helper.spawn170 ?? 0, 'helper.spawn170') & 0x200) !== 0
    || (requireInteger(attacker.spawn170 ?? 0, 'attacker.spawn170') & 0x200) !== 0
    || (requireInteger(helper.spawn170 ?? 0, 'helper.spawn170') & 0x1000) !== 0
    || (requireInteger(helper.spawn170 ?? 0, 'helper.spawn170') & 0x2000) !== 0
    || helper.npPresent === false
  ) {
    return result;
  }
  if (!(
    requireFinite(factionRequesterHelper, 'factionRequesterHelper') > 8999
    && requireFinite(factionAttackerHelper, 'factionAttackerHelper')
      < requireFinite(factionRequesterHelper, 'factionRequesterHelper')
  )) {
    return result;
  }
  result.applicable = true;
  const helperFlags = requireInteger(helper.spawn170 ?? 0, 'helper.spawn170');
  const engaged = (helperFlags & 0x10) !== 0;
  let hatePresent = hateBefore === true;
  if (!engaged) {
    if (requireFinite(helper.consider ?? 0, 'helper.consider') > 2) {
      result.earlyReturn = 'consider-gt-2';
      return result;
    }
    result.professionalCalled = false;
    if (helper.participateResult === true) {
      result.c14Written = 1;
      result.professionalCalled = requireInteger(helper.offset6 ?? 0, 'helper.offset6') !== 0;
    }
    hatePresent = true;
  } else {
    result.initialBlockSkipped = true;
  }
  result.hateChecked = true;
  const slotsPresent =
    (helper.slot0Present === true) || (helper.slot1Present === true);
  if (!hatePresent || !slotsPresent || casting === true) return result;
  const percent = hpPercent(requester.hp, requester.maxHp);
  result.percent = percent;
  if (!doEventHelpHealAllowed(percent)) return result;
  result.healRequested = true;
  result.healStartSlot = doEventHelpHealStartSlot(helper.offset30 ?? 0);
  result.healTargetId = requireInteger(requester.id, 'requester.id');
  return result;
}

export function modelFindMaxHateTarget({
  b50 = 0,
  met = 0,
  rawAggro = 0,
  rawChase = 0,
  candidates = [],
} = {}) {
  const threshold = requireFinite(b50, 'b50');
  const metValue = requireFinite(met, 'met');
  const aggroRaw = requireFinite(rawAggro, 'rawAggro');
  const chaseRaw = requireFinite(rawChase, 'rawChase');
  const scaledAggro = ((100 + 1.5 * metValue) * aggroRaw) / 100;
  const scaledChase = ((100 + 1.5 * metValue) * chaseRaw) / 100;
  const mode = threshold >= 1 ? 'hate' : 'distance';
  let selected = null;
  let selectedIndex = -1;
  let distanceBaseline = null;
  let eligibleCount = 0;
  candidates.forEach((rawCandidate, index) => {
    const candidate = requireObject(rawCandidate, `candidates[${index}]`);
    const distance = requireNonNegative(candidate.distance, `candidates[${index}].distance`);
    const flags = requireInteger(candidate.flags ?? 0, `candidates[${index}].flags`);
    if ((flags & 0x2000) !== 0 || candidate.hostile === false) return;
    if (distance > scaledChase) return;
    if (
      distance > scaledAggro
      && requireInteger(candidate.nodeField2 ?? 0, `candidates[${index}].nodeField2`) === 0
    ) {
      return;
    }
    eligibleCount += 1;
    if (mode === 'hate') {
      const value = requireInteger(candidate.nodeField3 ?? 0, `candidates[${index}].nodeField3`);
      if (selected === null || value > selected.nodeField3) {
        selected = { ...candidate, nodeField3: value };
        selectedIndex = index;
      }
      return;
    }
    if (selected === null) {
      distanceBaseline = Math.trunc(distance);
      selected = { ...candidate };
      selectedIndex = index;
      return;
    }
    if (distance < distanceBaseline) {
      selected = { ...candidate };
      selectedIndex = index;
    }
  });
  return {
    mode,
    scaledAggro,
    scaledChase,
    selectedId: selected?.id ?? null,
    selectedIndex,
    distanceBaseline,
    eligibleCount,
    baselineNotRefreshedDefect: mode === 'distance',
  };
}

export function modelSelectBattleTarget({
  selectedId = null,
  currentTargetId = 0,
} = {}) {
  if (selectedId === null || selectedId === undefined) {
    return {
      battleNodeTarget: 0,
      changeTargetCalled: false,
      spawnTargetId: requireInteger(currentTargetId, 'currentTargetId'),
    };
  }
  const selected = requireInteger(selectedId, 'selectedId');
  const current = requireInteger(currentTargetId, 'currentTargetId');
  return {
    battleNodeTarget: selected,
    changeTargetCalled: selected !== current,
    spawnTargetId: selected,
  };
}

export function modelFleeGoalPatrolBranch({ hasPatrol, distance = 0 } = {}) {
  if (hasPatrol !== true) return { branch: 'non-patrol' };
  return {
    branch:
      requireNonNegative(distance, 'distance') <= 5.5242719650268555
        ? 'second-nearest-patrol'
        : 'current-goal',
  };
}

export function modelFleeEnemyPathAdvance({
  pathIndex,
  pathCount,
  pathDistances = [],
} = {}) {
  let index = requireInteger(pathIndex, 'pathIndex');
  const count = requireInteger(pathCount, 'pathCount');
  if (index < 0 || count < 0) throw new RangeError('path index/count不能为负');
  if (!Array.isArray(pathDistances) || pathDistances.length !== count) {
    throw new RangeError('pathDistances长度必须等于pathCount');
  }
  const distances = pathDistances.map((distance, position) =>
    requireNonNegative(distance, `pathDistances[${position}]`),
  );
  if (count > 0 && index > count - 1) {
    throw new RangeError('pathIndex必须小于pathCount');
  }
  let advanced = 0;
  while (index < count - 1 && distances[index] < 5.5242719650268555) {
    index += 1;
    advanced += 1;
  }
  return {
    pathIndex: index,
    advanced,
    atLastNode: count > 0 && index >= count - 1,
  };
}

export function fleePointSpeed({ b50, type1c4 = 0 } = {}) {
  const movement = requireFinite(b50, 'b50');
  const mode = requireInteger(type1c4, 'type1c4');
  let speed = 0;
  if (mode !== 0 && mode !== 3) {
    if (movement < 0) speed = 0;
    else if (movement < 256) speed = movement;
    else speed = 255;
  }
  return {
    speed,
    linear: (500 * speed) / 100,
    movingFlags: 1,
  };
}

export function runMobAiStateMachineModels() {
  const wimpy = {
    nullTargetPreservesBit0: modelIsHpWimpy({
      type: 4,
      target: null,
      selfHp: 1,
      targetHp: 100,
      pureVitHp: 100,
      rate: 100,
      stateFlags: 1,
    }),
    thresholdTrunc: wimpyThreshold(33, 100),
    belowThreshold: modelIsHpWimpy({
      type: 4,
      target: { id: 9 },
      selfHp: 49,
      targetHp: 50,
      pureVitHp: 99,
      rate: 50,
      stateFlags: 0,
      spawn170Flags: 0x10,
    }),
    equalityAboveThreshold: modelIsHpWimpy({
      type: 4,
      target: { id: 9 },
      selfHp: 50,
      targetHp: 50,
      pureVitHp: 99,
      rate: 50,
      stateFlags: 1,
      spawn170Flags: 0x10,
    }),
    weakerTargetClears: modelIsHpWimpy({
      type: 0x18,
      target: { id: 9 },
      selfHp: 40,
      targetHp: 39,
      pureVitHp: 100,
      rate: 50,
      stateFlags: 1,
      spawn170Flags: 0x10,
    }),
    equalTargetSetsAndCleansPath: modelIsHpWimpy({
      type: 0x18,
      target: { id: 9 },
      selfHp: 40,
      targetHp: 40,
      pureVitHp: 100,
      rate: 50,
      stateFlags: 0,
      spawn170Flags: 0x10,
    }),
    notEngagedDoesNotCleanPath: modelIsHpWimpy({
      type: 4,
      target: { id: 9 },
      selfHp: 40,
      targetHp: 40,
      pureVitHp: 100,
      rate: 50,
      stateFlags: 0,
      spawn170Flags: 0,
    }),
    wrongType: modelIsHpWimpy({
      type: 0x16,
      target: { id: 9 },
      selfHp: 1,
      targetHp: 100,
      pureVitHp: 100,
      rate: 100,
      stateFlags: 1,
    }),
  };
  const fleeGates = {
    state2OuterOnly: {
      outer: performFleeOuterAllowed({
        type: 4,
        b54: 2,
        spawn170: 0x10,
        stateFlags: 2,
      }),
      template: performFleeTemplateAllowed({
        type: 4,
        stateFlags: 2,
        targetPresent: true,
        handlerPresent: true,
      }),
    },
    state1Both: {
      outer: performFleeOuterAllowed({
        type: 4,
        b54: 2,
        spawn170: 0x10,
        stateFlags: 1,
      }),
      template: performFleeTemplateAllowed({
        type: 4,
        stateFlags: 1,
        targetPresent: true,
        handlerPresent: true,
      }),
    },
    state0OuterBlocks: {
      outer: performFleeOuterAllowed({
        type: 4,
        b54: 2,
        spawn170: 0x10,
        stateFlags: 0,
      }),
      template: performFleeTemplateAllowed({
        type: 4,
        stateFlags: 0,
        targetPresent: true,
        handlerPresent: true,
      }),
    },
    pcOuterOnly: {
      outer: performFleeOuterAllowed({
        type: 2,
        b54: 2,
        spawn170: 0x10,
        stateFlags: 1,
      }),
      template: performFleeTemplateAllowed({
        type: 2,
        stateFlags: 1,
        targetPresent: true,
        handlerPresent: true,
      }),
    },
  };
  const chaseGates = {
    state0Eligible: performChaseAllowed({
      spawnType: 4,
      b54: 2,
      spawn170: 0x10,
      stateFlags: 0,
      target: { present: true, type: 2, spawn170: 0 },
    }),
    state2Blocked: performChaseAllowed({
      spawnType: 4,
      b54: 2,
      spawn170: 0x10,
      stateFlags: 2,
      target: { present: true, type: 2, spawn170: 0 },
    }),
    castingBlocked: performChaseAllowed({
      spawnType: 4,
      b54: 2,
      spawn170: 0x10,
      stateFlags: 0,
      casting: true,
      target: { present: true, type: 2, spawn170: 0 },
    }),
  };
  const probability = {
    meleeInRange: meleeCastingChance({ distance: 10, attackable: 10, roll: 49 }),
    meleeEqualityFails: meleeCastingChance({ distance: 10, attackable: 10, roll: 50 }),
    meleeOutOfRangeNoDraw: meleeCastingChance({ distance: 11, attackable: 10, roll: 1 }),
    casterAutoSuccessNoDraw: casterCastingChance({
      met: 0,
      rawChase: 100,
      b50: 0,
      distance: 100,
      attackable: 100,
      roll: 1,
    }),
    casterDesiredFloorReset: casterCastingChance({
      met: 0,
      rawChase: 100,
      b50: 1,
      distance: 100,
      attackable: 50,
      roll: 49,
    }),
    casterEqualityFails: casterCastingChance({
      met: 0,
      rawChase: 100,
      b50: 1,
      distance: 100,
      attackable: 50,
      roll: 50,
    }),
    casterMidRangeTen: casterCastingChance({
      met: 0,
      rawChase: 100,
      b50: 1,
      distance: 89,
      attackable: 80,
      roll: 9,
    }),
    casterCloseOverridesToSix: casterCastingChance({
      met: 0,
      rawChase: 100,
      b50: 1,
      distance: 90,
      attackable: 90,
      roll: 5,
    }),
    casterOutOfThresholdNoDraw: casterCastingChance({
      met: 0,
      rawChase: 100,
      b50: 1,
      distance: 108,
      attackable: 50,
      roll: 1,
    }),
    casterZeroChaseEarly: casterCastingChance({
      met: 0,
      rawChase: 0,
      b50: 1,
      distance: 10,
      attackable: 20,
      roll: 1,
    }),
    interruptBoundarySuccess: interruptRollSuccess({ met: 100, roll: 100 }),
    interruptBoundaryFail: interruptRollSuccess({ met: 100, roll: 101 }),
  };
  const baseSlots = Array.from({ length: 16 }, (_, index) => `s${index}`);
  const slots = {
    attackFromSix: rotateAttackMagicSlots({ slots: baseSlots, startSlot: 6 }),
    attackFromEleven: rotateAttackMagicSlots({ slots: baseSlots, startSlot: 11 }),
    interruptFirstSwaps: resolveInterruptSlots({
      slots: baseSlots,
      shouldCast: (_art, slot) => slot === 14,
    }),
    interruptSecondNoSwap: resolveInterruptSlots({
      slots: baseSlots,
      shouldCast: (_art, slot) => slot === 15,
    }),
    healStartZeroChecksBoth: findHealSlot({
      slots: baseSlots,
      startSlot: 0,
      shouldCast: (_art, slot) => slot === 1,
    }),
    healStartOneSkipsZero: findHealSlot({
      slots: baseSlots,
      startSlot: 1,
      shouldCast: (_art, slot) => slot === 0,
    }),
    escapeScansTwelveThenThirteen: scanEscapeSlots({
      slots: baseSlots,
      shouldCast: (_art, slot) => slot === 13,
    }),
  };
  const healBands = {
    hpPercent33And67: [hpPercent(1, 3), hpPercent(2, 3)],
    eventHelp: [25, 26, 29, 30, 55, 56, 59, 60].map((percent) => ({
      percent,
      allowed: doEventHelpHealAllowed(percent),
    })),
    eventHelpStartSlot: [0, 5].map((offset) => ({
      helperOffset30: offset,
      startSlot: doEventHelpHealStartSlot(offset),
    })),
    templarChase: [20, 21, 29, 30, 50, 51, 59, 60].map((percent) => ({
      percent,
      startSlot: templarChaseHealStartSlot(percent),
    })),
    templarFlee: [10, 11, 19, 20].map((percent) => ({
      percent,
      allowed: templarFleeHealAllowed(percent),
    })),
    basedummyChase: [20, 21, 29, 30].map((percent) => ({
      percent,
      allowed: basedummyChaseHealAllowed(percent),
    })),
    basedummyFlee: [10, 11, 19, 20].map((percent) => ({
      percent,
      allowed: basedummyFleeHealAllowed(percent),
    })),
  };
  const linkMob = planLinkMobHelp({
    sourceId: 10,
    attackerId: 90,
    groupIndex: 0,
    groupCount: 1,
    slots: [
      { id: 0, present: true, participateResult: true },
      { id: 10, present: true, participateResult: true },
      { id: 11, present: true, spawn170: 0, participateResult: true, offset6: 1 },
      { id: 12, present: true, spawn170: 0x10, participateResult: true, offset6: 1 },
      { id: 13, present: true, spawn170: 0, participateResult: false, offset6: 1 },
      { id: 14, present: false, participateResult: true },
      { id: 90, present: true, participateResult: true },
      { id: 15, present: true, spawn170: 0, participateResult: true, offset6: 0 },
    ],
  });
  const eventHelp = {
    requesterHpDrivesTargetAndMode5Slot: modelDoEventHelp({
      requester: { id: 1, type: 4, spawn170: 0, hp: 26, maxHp: 100 },
      helper: {
        id: 2,
        type: 4,
        spawn170: 0,
        npPresent: true,
        consider: 1,
        participateResult: true,
        offset6: 1,
        offset30: 5,
        slot0Present: true,
        slot1Present: true,
      },
      attacker: { id: 90, type: 2, spawn170: 0 },
      factionRequesterHelper: 9000,
      factionAttackerHelper: 8999,
    }),
    engagedWithExistingHateHeals: modelDoEventHelp({
      requester: { id: 1, type: 4, spawn170: 0, hp: 56, maxHp: 100 },
      helper: {
        id: 2,
        type: 4,
        spawn170: 0x10,
        npPresent: true,
        consider: 99,
        slot0Present: false,
        slot1Present: true,
        offset30: 0,
        offset6: 1,
      },
      attacker: { id: 90, type: 2, spawn170: 0 },
      factionRequesterHelper: 9000,
      factionAttackerHelper: 8999,
      hateBefore: true,
    }),
    engagedWithoutHateDoesNotHeal: modelDoEventHelp({
      requester: { id: 1, type: 4, spawn170: 0, hp: 56, maxHp: 100 },
      helper: {
        id: 2,
        type: 4,
        spawn170: 0x10,
        npPresent: true,
        slot0Present: true,
        slot1Present: true,
        offset30: 0,
        offset6: 1,
      },
      attacker: { id: 90, type: 2, spawn170: 0 },
      factionRequesterHelper: 9000,
      factionAttackerHelper: 8999,
      hateBefore: false,
    }),
    considerGtTwoEarlyReturnsEvenWithHate: modelDoEventHelp({
      requester: { id: 1, type: 4, spawn170: 0, hp: 26, maxHp: 100 },
      helper: {
        id: 2,
        type: 4,
        spawn170: 0,
        npPresent: true,
        consider: 3,
        participateResult: true,
        slot0Present: true,
        slot1Present: true,
        offset30: 5,
        offset6: 1,
      },
      attacker: { id: 90, type: 2, spawn170: 0 },
      factionRequesterHelper: 9000,
      factionAttackerHelper: 8999,
      hateBefore: true,
    }),
    helperCastingBlocksHeal: modelDoEventHelp({
      requester: { id: 1, type: 4, spawn170: 0, hp: 26, maxHp: 100 },
      helper: {
        id: 2,
        type: 4,
        spawn170: 0,
        npPresent: true,
        consider: 1,
        participateResult: true,
        slot0Present: true,
        slot1Present: true,
        offset30: 5,
        offset6: 1,
      },
      attacker: { id: 90, type: 2, spawn170: 0 },
      factionRequesterHelper: 9000,
      factionAttackerHelper: 8999,
      casting: true,
    }),
  };
  const hate = {
    nearestTruncatedBaselineBug: modelFindMaxHateTarget({
      b50: 0,
      met: 0,
      rawAggro: 200,
      rawChase: 200,
      candidates: [
        { id: 1, distance: 10.9, hostile: true, flags: 0 },
        { id: 2, distance: 10.1, hostile: true, flags: 0 },
        { id: 3, distance: 9.9, hostile: true, flags: 0 },
      ],
    }),
    highHateStrictTieKeepsEarlier: modelFindMaxHateTarget({
      b50: 1,
      met: 0,
      rawAggro: 200,
      rawChase: 200,
      candidates: [
        { id: 1, distance: 10, hostile: true, flags: 0, nodeField3: 100 },
        { id: 2, distance: 5, hostile: true, flags: 0, nodeField3: 100 },
        { id: 3, distance: 7, hostile: true, flags: 0, nodeField3: 101 },
      ],
    }),
    filteredFlagsAndHostility: modelFindMaxHateTarget({
      b50: 1,
      met: 0,
      rawAggro: 200,
      rawChase: 200,
      candidates: [
        { id: 1, distance: 1, hostile: true, flags: 0x2000, nodeField3: 999 },
        { id: 2, distance: 2, hostile: false, flags: 0, nodeField3: 998 },
        { id: 3, distance: 3, hostile: true, flags: 0, nodeField3: 10 },
      ],
    }),
    emptySelectionPreservesOldSpawnTarget: {
      find: modelFindMaxHateTarget({
        b50: 1,
        rawAggro: 100,
        rawChase: 100,
        candidates: [],
      }),
      select: modelSelectBattleTarget({ selectedId: null, currentTargetId: 77 }),
    },
  };
  const shoutHelp = planShoutHelp({
    source: { id: 10, type: 4, spawn170: 0 },
    target: { id: 90, type: 2, spawn170: 0 },
    helpRange: 100,
    candidates: [
      { id: 11, type: 4, spawn170: 0, friendly: true, distance: 100.9 },
      { id: 12, type: 4, spawn170: 0, friendly: true, distance: 100.1 },
      { id: 13, type: 4, spawn170: 0x10, friendly: true, distance: 1 },
      { id: 14, type: 0x18, spawn170: 0, friendly: true, distance: 1 },
      { id: 15, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 16, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 17, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 18, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 19, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 20, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 21, type: 4, spawn170: 0, friendly: true, distance: 1 },
      { id: 22, type: 4, spawn170: 0, friendly: true, distance: 1 },
    ],
  });
  const dispatch = {
    chase: Array.from({ length: 18 }, (_, mode) => dispatchMobPattern('chase', mode)),
    flee: Array.from({ length: 18 }, (_, mode) => dispatchMobPattern('flee', mode)),
    routeLinkMob: routeRequestAction({
      source: { type: 4, spawn170: 0 },
      target: { type: 2, spawn170: 0 },
      linkMobIndex: 2,
    }),
    routeShoutHelp: routeRequestAction({
      source: { type: 4, spawn170: 0 },
      target: { type: 2, spawn170: 0 },
      linkMobIndex: -1,
    }),
    routeBlocked: routeRequestAction({
      source: { type: 4, spawn170: 0x200 },
      target: { type: 2, spawn170: 0 },
      linkMobIndex: -1,
    }),
  };
  const fleeMovement = {
    patrolThresholdEqual: modelFleeGoalPatrolBranch({ hasPatrol: true, distance: 5.5242719650268555 }),
    patrolAboveThreshold: modelFleeGoalPatrolBranch({ hasPatrol: true, distance: 5.524272 }),
    pathAdvancesBelowThreshold: modelFleeEnemyPathAdvance({
      pathIndex: 0,
      pathCount: 3,
      pathDistances: [5.5, 6, 4],
    }),
    pathAtEqualityDoesNotAdvance: modelFleeEnemyPathAdvance({
      pathIndex: 0,
      pathCount: 3,
      pathDistances: [5.5242719650268555, 1, 1],
    }),
    pathAdvancesThroughMultipleNodes: modelFleeEnemyPathAdvance({
      pathIndex: 0,
      pathCount: 3,
      pathDistances: [1, 5.5, 0],
    }),
    speedClamp: [-1, 100, 256].map((b50) => fleePointSpeed({ b50, type1c4: 1 })),
    speedBlockedByType: [0, 3].map((type1c4) => fleePointSpeed({ b50: 100, type1c4 })),
  };
  return {
    wimpy,
    fleeGates,
    chaseGates,
    probability,
    slots,
    healBands,
    linkMob,
    eventHelp,
    hate,
    shoutHelp,
    dispatch,
    fleeMovement,
  };
}

function expectationsForModels(models) {
  const expected = [
    ['model.wimpy.nullTargetPreservesBit0', models.wimpy.nullTargetPreservesBit0.stateFlags === 1 && models.wimpy.nullTargetPreservesBit0.threshold === null],
    ['model.wimpy.thresholdTrunc', models.wimpy.thresholdTrunc === 33],
    ['model.wimpy.belowThreshold', models.wimpy.belowThreshold.stateFlags === 1 && models.wimpy.belowThreshold.pathClean === true],
    ['model.wimpy.equalityAboveThreshold', models.wimpy.equalityAboveThreshold.stateFlags === 0 && models.wimpy.equalityAboveThreshold.pathClean === true],
    ['model.wimpy.weakerTargetClears', models.wimpy.weakerTargetClears.stateFlags === 0 && models.wimpy.weakerTargetClears.pathClean === true],
    ['model.wimpy.equalTargetSetsAndCleansPath', models.wimpy.equalTargetSetsAndCleansPath.stateFlags === 1 && models.wimpy.equalTargetSetsAndCleansPath.pathClean === true],
    ['model.wimpy.notEngagedDoesNotCleanPath', models.wimpy.notEngagedDoesNotCleanPath.pathClean === false],
    ['model.wimpy.wrongType', models.wimpy.wrongType.threshold === null && models.wimpy.wrongType.stateFlags === 1],
    ['model.flee.state2OuterOnly', models.fleeGates.state2OuterOnly.outer.allowed === true && models.fleeGates.state2OuterOnly.template.allowed === false],
    ['model.flee.state1Both', models.fleeGates.state1Both.outer.allowed === true && models.fleeGates.state1Both.template.allowed === true],
    ['model.flee.state0OuterBlocks', models.fleeGates.state0OuterBlocks.outer.allowed === false && models.fleeGates.state0OuterBlocks.template.allowed === true],
    ['model.flee.pcOuterOnly', models.fleeGates.pcOuterOnly.outer.allowed === true && models.fleeGates.pcOuterOnly.template.allowed === false],
    ['model.chase.state0Eligible', models.chaseGates.state0Eligible.allowed === true],
    ['model.chase.state2Blocked', models.chaseGates.state2Blocked.allowed === false],
    ['model.chase.castingBlocked', models.chaseGates.castingBlocked.allowed === false],
    ['model.probability.meleeInRange', models.probability.meleeInRange.threshold === 50 && models.probability.meleeInRange.triggered === true],
    ['model.probability.meleeEqualityFails', models.probability.meleeEqualityFails.triggered === false],
    ['model.probability.meleeOutOfRangeNoDraw', models.probability.meleeOutOfRangeNoDraw.draws === 0 && models.probability.meleeOutOfRangeNoDraw.threshold === 0],
    ['model.probability.casterAutoSuccessNoDraw', models.probability.casterAutoSuccessNoDraw.autoSuccess === true && models.probability.casterAutoSuccessNoDraw.draws === 0],
    ['model.probability.casterDesiredFloorReset', models.probability.casterDesiredFloorReset.desired === 108 && models.probability.casterDesiredFloorReset.threshold === 50 && models.probability.casterDesiredFloorReset.triggered === true],
    ['model.probability.casterEqualityFails', models.probability.casterEqualityFails.triggered === false],
    ['model.probability.casterMidRangeTen', models.probability.casterMidRangeTen.threshold === 10 && models.probability.casterMidRangeTen.triggered === true],
    ['model.probability.casterCloseOverridesToSix', models.probability.casterCloseOverridesToSix.threshold === 6 && models.probability.casterCloseOverridesToSix.triggered === true],
    ['model.probability.casterOutOfThresholdNoDraw', models.probability.casterOutOfThresholdNoDraw.threshold === 0 && models.probability.casterOutOfThresholdNoDraw.draws === 0],
    ['model.probability.casterZeroChaseEarly', models.probability.casterZeroChaseEarly.earlyReturn === 'zero-rawChase' && models.probability.casterZeroChaseEarly.draws === 0],
    ['model.probability.interruptBoundary', models.probability.interruptBoundarySuccess.success === true && models.probability.interruptBoundaryFail.success === false],
    ['model.slots.attackFromSix', models.slots.attackFromSix.slots[6] === 's7' && models.slots.attackFromSix.slots[11] === 's6' && models.slots.attackFromSix.changed === true],
    ['model.slots.attackFromEleven', models.slots.attackFromEleven.changed === false && models.slots.attackFromEleven.slots[11] === 's11'],
    ['model.slots.interruptSwap', models.slots.interruptFirstSwaps.swapped === true && models.slots.interruptFirstSwaps.slots[14] === 's15' && models.slots.interruptFirstSwaps.slots[15] === 's14'],
    ['model.slots.interruptSecondNoSwap', models.slots.interruptSecondNoSwap.swapped === false && models.slots.interruptSecondNoSwap.selectedSlot === 15],
    ['model.slots.healScans', models.slots.healStartZeroChecksBoth.selectedSlot === 1 && models.slots.healStartOneSkipsZero.selectedSlot === null],
    ['model.slots.escape', models.slots.escapeScansTwelveThenThirteen.selectedSlot === 13],
    ['model.heal.hpPercent', models.healBands.hpPercent33And67[0] === 33 && models.healBands.hpPercent33And67[1] === 66],
    ['model.heal.eventHelpBands', isDeepStrictEqual(models.healBands.eventHelp.map((entry) => entry.allowed), [false, true, true, false, false, true, true, false])],
    ['model.heal.eventHelpMode5StartSlot', isDeepStrictEqual(models.healBands.eventHelpStartSlot, [{ helperOffset30: 0, startSlot: 0 }, { helperOffset30: 5, startSlot: 1 }])],
    ['model.heal.templarChaseBands', isDeepStrictEqual(models.healBands.templarChase.map((entry) => entry.startSlot), [null, 0, 0, null, null, 1, 1, null])],
    ['model.heal.templarFleeBands', isDeepStrictEqual(models.healBands.templarFlee.map((entry) => entry.allowed), [false, true, true, false])],
    ['model.heal.basedummyChaseBands', isDeepStrictEqual(models.healBands.basedummyChase.map((entry) => entry.allowed), [false, true, true, false])],
    ['model.heal.basedummyFleeBands', isDeepStrictEqual(models.healBands.basedummyFlee.map((entry) => entry.allowed), [false, true, true, false])],
    ['model.linkmob.filters', models.linkMob.actions.map((entry) => entry.action).join(',') === 'skip-zero,skip-self,record-hate-and-participate,record-hate-only,record-hate-and-participate,skip-missing,skip-attacker,record-hate-and-participate' && models.linkMob.eligibleCount === 4],
    ['model.linkmob.participateFailureNoC14', models.linkMob.actions[4].participateSucceeded === false && models.linkMob.actions[4].c14Written === null && models.linkMob.actions[4].professionalCalled === false],
    ['model.linkmob.offset6ProfessionalGate', models.linkMob.actions[2].c14Written === 1 && models.linkMob.actions[2].professionalCalled === true && models.linkMob.actions[7].c14Written === 1 && models.linkMob.actions[7].professionalCalled === false],
    ['model.eventHelp.requesterTargetMode5', models.eventHelp.requesterHpDrivesTargetAndMode5Slot.healRequested === true && models.eventHelp.requesterHpDrivesTargetAndMode5Slot.percent === 26 && models.eventHelp.requesterHpDrivesTargetAndMode5Slot.healStartSlot === 1 && models.eventHelp.requesterHpDrivesTargetAndMode5Slot.healTargetId === 1 && models.eventHelp.requesterHpDrivesTargetAndMode5Slot.c14Written === 1 && models.eventHelp.requesterHpDrivesTargetAndMode5Slot.professionalCalled === true],
    ['model.eventHelp.engagedWithHate', models.eventHelp.engagedWithExistingHateHeals.initialBlockSkipped === true && models.eventHelp.engagedWithExistingHateHeals.healRequested === true && models.eventHelp.engagedWithExistingHateHeals.hateChecked === true],
    ['model.eventHelp.engagedWithoutHate', models.eventHelp.engagedWithoutHateDoesNotHeal.healRequested === false && models.eventHelp.engagedWithoutHateDoesNotHeal.hateChecked === true],
    ['model.eventHelp.considerEarlyReturn', models.eventHelp.considerGtTwoEarlyReturnsEvenWithHate.earlyReturn === 'consider-gt-2' && models.eventHelp.considerGtTwoEarlyReturnsEvenWithHate.hateChecked === false && models.eventHelp.considerGtTwoEarlyReturnsEvenWithHate.healRequested === false],
    ['model.eventHelp.castingBlocksHeal', models.eventHelp.helperCastingBlocksHeal.healRequested === false && models.eventHelp.helperCastingBlocksHeal.hateChecked === true],
    ['model.hate.nearestTruncatedBaselineBug', models.hate.nearestTruncatedBaselineBug.selectedId === 3 && models.hate.nearestTruncatedBaselineBug.distanceBaseline === 10],
    ['model.hate.highHateStrictTie', models.hate.highHateStrictTieKeepsEarlier.selectedId === 3],
    ['model.hate.filters', models.hate.filteredFlagsAndHostility.selectedId === 3 && models.hate.filteredFlagsAndHostility.eligibleCount === 1],
    ['model.hate.emptySelection', models.hate.emptySelectionPreservesOldSpawnTarget.find.selectedId === null && models.hate.emptySelectionPreservesOldSpawnTarget.select.changeTargetCalled === false && models.hate.emptySelectionPreservesOldSpawnTarget.select.spawnTargetId === 77],
    ['model.shout.capAndDistance', models.shoutHelp.events.length === 8 && models.shoutHelp.events[0].helperId === 11 && models.shoutHelp.events[1].helperId === 12 && models.shoutHelp.events.every((entry) => entry.type === 2 && entry.delay === 10)],
    ['model.dispatch.chase', isDeepStrictEqual(models.dispatch.chase.map((entry) => entry?.kind ?? null), [null, 'dummy', 'knight', 'knight', 'knight', 'templar', 'wizard', 'wizard', 'wizard', 'wizard', 'wizard', 'mystick', 'mystick', 'mystick', 'slaughter', 'slaughter', 'slaughter', 'basedummy'])],
    ['model.dispatch.flee', isDeepStrictEqual(models.dispatch.flee.map((entry) => entry?.kind ?? null), [null, 'dummy', 'knight', 'knight', 'knight', 'templar', 'wizard', 'wizard', 'wizard', 'wizard', 'wizard', 'mystick', 'mystick', 'mystick', 'slaughter', 'slaughter', 'slaughter', 'basedummy'])],
    ['model.dispatch.routing', models.dispatch.routeLinkMob.route === 'linkmob' && models.dispatch.routeShoutHelp.route === 'shout-help' && models.dispatch.routeBlocked.route === 'none'],
    ['model.fleeMovement.patrolBoundary', models.fleeMovement.patrolThresholdEqual.branch === 'second-nearest-patrol' && models.fleeMovement.patrolAboveThreshold.branch === 'current-goal'],
    ['model.fleeMovement.pathBoundary', models.fleeMovement.pathAdvancesBelowThreshold.pathIndex === 1 && models.fleeMovement.pathAtEqualityDoesNotAdvance.pathIndex === 0 && models.fleeMovement.pathAdvancesThroughMultipleNodes.pathIndex === 2],
    ['model.fleeMovement.speed', isDeepStrictEqual(models.fleeMovement.speedClamp.map((entry) => entry.linear), [0, 500, 1275]) && models.fleeMovement.speedBlockedByType.every((entry) => entry.linear === 0)],
  ];
  return expected;
}

function readInput(spec) {
  const absolute = spec.absolutePath
    ?? path.resolve(repoRoot, ...spec.logicalPath.split('/'));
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

function expectedCallBytes(site, target) {
  const call = Buffer.alloc(5);
  call[0] = 0xe8;
  call.writeInt32LE((target - (site + 5)) | 0, 1);
  return call;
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

export function verifyMobAiStateMachineEvidence() {
  const collector = createAssertionCollector();
  const loaded = new Map();
  for (const spec of INPUT_SPECS) {
    const result = readInput(spec);
    const pass = result.exists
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
    'all frozen dependency identities are present and exact',
    collector.assertions.every((entry) => entry.pass),
    { count: INPUT_SPECS.length },
  );

  const frozenSummaries = {
    e104: JSON.parse(loaded.get('e104_evidence').toString('utf8')).summary,
    e125: JSON.parse(loaded.get('e125_evidence').toString('utf8')).summary,
    e128: JSON.parse(loaded.get('e128_evidence').toString('utf8')).summary,
    e151: JSON.parse(loaded.get('e151_evidence').toString('utf8')).verification,
  };
  const frozenChecks = [
    ['e104', frozenSummaries.e104.total === 1015 && frozenSummaries.e104.passed === 1015 && frozenSummaries.e104.failed === 0],
    ['e125', frozenSummaries.e125.assertionCount === 183 && frozenSummaries.e125.passedAssertions === 183 && frozenSummaries.e125.failedAssertionCount === 0],
    ['e128', frozenSummaries.e128.assertionCount === 275 && frozenSummaries.e128.passedAssertions === 275 && frozenSummaries.e128.failedAssertionCount === 0],
    ['e151', frozenSummaries.e151.assertionsCount === 318 && frozenSummaries.e151.passedAssertions === 318 && frozenSummaries.e151.failedAssertions === 0],
  ];
  for (const [id, pass] of frozenChecks) {
    collector.add(
      'frozen.summary',
      `frozen.${id}`,
      `frozen ${id} assertion summary remains intact`,
      pass,
      id === 'e104'
        ? { total: frozenSummaries.e104.total, passed: frozenSummaries.e104.passed, failed: frozenSummaries.e104.failed }
        : id === 'e125'
          ? { total: frozenSummaries.e125.assertionCount, passed: frozenSummaries.e125.passedAssertions }
          : id === 'e128'
            ? { total: frozenSummaries.e128.assertionCount, passed: frozenSummaries.e128.passedAssertions }
            : { total: frozenSummaries.e151.assertionsCount, passed: frozenSummaries.e151.passedAssertions },
    );
  }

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
  const execLoad = elf.programHeaders.find((entry) =>
    entry.type === 1 && entry.offset === 0 && entry.virtualAddress === 0x08048000,
  );
  const dataLoad = elf.programHeaders.find((entry) =>
    entry.type === 1 && entry.offset === 0x11f000 && entry.virtualAddress === 0x08167000,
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
  const spans = [];
  for (const spec of FUNCTION_SPECS) {
    const expectedAddress = hexToInt(spec.address);
    const symbolMatches = elf.functionSymbols.filter((entry) =>
      entry.name === spec.name && entry.address === expectedAddress,
    );
    const symbol = symbolMatches[0] ?? null;
    const nextAddress = elf.nextAddressByAddress.get(expectedAddress) ?? null;
    const span = nextAddress === null ? null : nextAddress - expectedAddress;
    const offset = expectedAddress - ELF_BASE;
    const actualHash = zoned.subarray(offset, offset + (span ?? 0));
    const actualSha = span === null ? null : sha256(actualHash);
    const pass = Boolean(
      symbol
      && symbol.stSize === spec.stSize
      && span === spec.span
      && actualSha === spec.sha256
    );
    collector.add(
      'elf.span',
      `span.${spec.name}`,
      `${spec.name} @${spec.address}/${spec.span}B symbol size and SHA-256 match`,
      pass,
      {
        address: spec.address,
        stSize: symbol?.stSize ?? null,
        span,
        sha256: actualSha,
      },
    );
    spans.push({
      name: spec.name,
      address: spec.address,
      stSize: symbol?.stSize ?? null,
      span,
      sha256: actualSha,
      matched: pass,
    });
  }
  collector.add(
    'elf.span',
    'span.census',
    `all ${FUNCTION_SPECS.length} function spans match exact symbol/next-symbol geometry and bytes`,
    spans.every((entry) => entry.matched),
    { count: spans.length },
  );

  const constants = [];
  for (const spec of CONSTANT_SPECS) {
    const address = hexToInt(spec.address);
    const width = spec.type === 'f64' ? 8 : 4;
    const actualBytes = zoned.subarray(address - ELF_BASE, address - ELF_BASE + width);
    const actualValue = typedConstantValue(actualBytes, 0, spec.type);
    const pass = actualBytes.toString('hex') === spec.bytesHex
      && sameValue(actualValue, spec.value);
    collector.add(
      'elf.constant',
      `constant.${spec.id}`,
      `${spec.id} @0x${spec.address} raw bytes and ${spec.type} value match`,
      pass,
      { bytesHex: actualBytes.toString('hex'), value: actualValue },
    );
    constants.push({
      ...spec,
      actualBytesHex: actualBytes.toString('hex'),
      actualValue,
      matched: pass,
    });
  }

  const anchors = [];
  for (const spec of BYTE_ANCHORS) {
    const address = hexToInt(spec.address);
    const offset = address - ELF_BASE;
    const expected = Buffer.from(spec.bytesHex, 'hex');
    const actual = zoned.subarray(offset, offset + expected.length);
    const pass = actual.equals(expected);
    collector.add(
      'elf.anchor',
      `anchor.${spec.id}`,
      `${spec.id} @${spec.address} exact bytes match`,
      pass,
      { bytesHex: actual.toString('hex') },
    );
    anchors.push({
      ...spec,
      actualBytesHex: actual.toString('hex'),
      matched: pass,
    });
  }
  collector.add(
    'elf.anchor',
    'anchor.census',
    `all ${BYTE_ANCHORS.length} byte anchors match exactly`,
    anchors.every((entry) => entry.matched),
    { count: anchors.length },
  );

  const calls = [];
  const callSites = new Set();
  for (const spec of DIRECT_CALL_EDGES) {
    const site = hexToInt(spec.site);
    const target = hexToInt(spec.target);
    const expected = expectedCallBytes(site, target);
    const actual = zoned.subarray(site - ELF_BASE, site - ELF_BASE + 5);
    const resolved = actual[0] === 0xe8
      ? (site + 5 + actual.readInt32LE(1)) >>> 0
      : null;
    const pass = actual.equals(expected) && resolved === target;
    const id = `${spec.source}@${spec.site}->${spec.targetName}`;
    collector.add(
      'elf.call',
      `call.${id}`,
      `${spec.source} calls ${spec.targetName} by exact rel32 at 0x${spec.site}`,
      pass,
      {
        expectedBytes: expected.toString('hex'),
        actualBytes: actual.toString('hex'),
        resolved: resolved === null ? null : intHex(resolved),
      },
    );
    callSites.add(spec.site);
    calls.push({
      id,
      source: spec.source,
      site: spec.site,
      target: spec.target,
      targetName: spec.targetName,
      expectedBytes: expected.toString('hex'),
      actualBytes: actual.toString('hex'),
      resolved: resolved === null ? null : intHex(resolved),
      matched: pass,
    });
  }
  collector.add(
    'elf.call',
    'call.unique-sites',
    'all direct call edges use unique call sites',
    callSites.size === DIRECT_CALL_EDGES.length,
    { edges: DIRECT_CALL_EDGES.length, uniqueSites: callSites.size },
  );
  collector.add(
    'elf.call',
    'call.census',
    `all ${DIRECT_CALL_EDGES.length} direct rel32 call edges match`,
    calls.every((entry) => entry.matched),
    { count: calls.length },
  );

  const dispatch = {};
  for (const spec of DISPATCH_SPECS) {
    const tableAddress = hexToInt(spec.tableAddress);
    const rows = [];
    for (let mode = 0; mode <= 17; mode += 1) {
      const expectedLanding = spec.landingSlots[mode];
      const landingAddress = hexToInt(expectedLanding);
      const tableEntry = zoned.readUInt32LE(
        tableAddress - ELF_BASE + mode * 4,
      );
      const targetHex = mode === 0
        ? '00000000'
        : spec.targetMap[PATTERN_NAMES[mode]];
      const landingBytes = zoned.subarray(
        landingAddress - ELF_BASE,
        landingAddress - ELF_BASE + 5,
      );
      const expectedLandingBytes = Buffer.concat([
        Buffer.from([0xb8]),
        Buffer.from(targetHex, 'hex').reverse(),
      ]);
      const pass = tableEntry === landingAddress
        && landingBytes.equals(expectedLandingBytes);
      collector.add(
        'elf.dispatch',
        `dispatch.${spec.phase}.${mode}`,
        `${spec.phase} mode ${mode} table→landing→target matches`,
        pass,
        {
          tableEntry: intHex(tableEntry),
          landingAddress: expectedLanding,
          landingBytes: landingBytes.toString('hex'),
          target: mode === 0 ? null : `0x${targetHex}`,
        },
      );
      rows.push({
        mode,
        kind: PATTERN_NAMES[mode] ?? null,
        tableEntry: intHex(tableEntry),
        landingAddress: expectedLanding,
        landingBytes: landingBytes.toString('hex'),
        target: mode === 0 ? null : `0x${targetHex}`,
        matched: pass,
      });
    }
    dispatch[spec.phase] = {
      functionName: spec.functionName,
      tableAddress: `0x${spec.tableAddress}`,
      rows,
    };
  }

  const models = runMobAiStateMachineModels();
  const modelExpectations = expectationsForModels(models);
  for (const [id, pass] of modelExpectations) {
    const area = id.split('.')[1];
    collector.add(
      `model.${area}`,
      id,
      `${id} deterministic fixture matches canonical branch expectations`,
      pass,
      pass,
    );
  }

  const areas = {};
  for (const assertion of collector.assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
  }
  const sortedAreas = Object.fromEntries(
    Object.entries(areas).sort(([left], [right]) => left.localeCompare(right)),
  );
  const failedAssertionIds = collector.assertions
    .filter((entry) => !entry.pass)
    .map((entry) => entry.id);
  const staticAssertions = collector.assertions.filter((entry) =>
    !entry.area.startsWith('model.'),
  ).length;
  const modelAssertions = collector.assertions.length - staticAssertions;

  return {
    schema: EVIDENCE_DOCUMENT_SCHEMA,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: failedAssertionIds.length === 0
      ? 'static-and-model-verified'
      : 'failed',
    staticOnly: true,
    runtimeClaim: false,
    inputs: INPUT_SPECS.map((spec) => ({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    })),
    frozenSummaries: jsonValue(frozenSummaries),
    staticEvidence: {
      elf: {
        header: elf.header,
        programHeaders: elf.programHeaders,
        sections: sectionSpecs.map((spec) =>
          spansAndSections(elf.sections, spec),
        ),
        functionSymbolCount: elf.functionSymbols.length,
        allSymbolCount: elf.symbolCount,
      },
      spans,
      constants,
      anchors,
      calls,
      dispatch,
    },
    modelEvidence: jsonValue(models),
    verification: {
      assertionsCount: collector.assertions.length,
      passedAssertions: collector.assertions.length - failedAssertionIds.length,
      failedAssertions: failedAssertionIds.length,
      failedAssertionIds,
      uniqueAssertionIds: collector.ids.size,
      staticAssertions,
      modelAssertions,
      areas: sortedAreas,
      assertions: collector.assertions,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function spansAndSections(sections, spec) {
  const actual = sections.find((section) => section.name === spec.name);
  return {
    name: spec.name,
    type: actual.type,
    address: actual.address,
    offset: actual.offset,
    size: actual.size,
    entrySize: actual.entrySize,
    sha256: actual.sha256,
  };
}

export function assertAllAssertionsPassed(assertions) {
  if (!Array.isArray(assertions)) throw new TypeError('assertions必须是数组');
  const failed = assertions.filter((entry) => entry.pass !== true);
  if (failed.length > 0) {
    throw new Error(
      `assertion gate failed: ${failed.map((entry) => entry.id).join(', ')}`,
    );
  }
  return true;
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
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
      runtimeClaim: false,
      staticOnly: true,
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
      floatAndDoubleConstants: CONSTANT_SPECS.length,
      byteAnchors: BYTE_ANCHORS.length,
      directCallEdges: DIRECT_CALL_EDGES.length,
      dispatchPhases: DISPATCH_SPECS.length,
      dispatchMappings: DISPATCH_SPECS.length * 18,
      modelFixtures: evidence.verification.modelAssertions,
      residuals: RESIDUALS.length,
      corrections: CORRECTIONS.length,
    },
    assertionContract: {
      areas: evidence.verification.areas,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      assertionsCount: evidence.verification.assertionsCount,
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
        'perform_flee / is_hp_wimpy / generate_flee_goal / flee_enemy / flee_to_point 的残余编排与门',
        'perform_chase 与 7 类 chase/flee pattern 的分派、概率、槽位、HP 段和回调顺序',
        'battle_body → npc_select_vs_battle_target → find_max_hate_hv 的每轮刷新与边界',
        'npc_request_action → LinkMob 8 槽 / npc_shout_help 普通求援',
        'do_event_help 的求援者/helper/attacker 归属、faction/consider/engaged 分支与治疗目标',
        'cast interrupt/attack/heal/escape 的槽位扫描、前置门与成功判定',
      ],
      reusedPriorClosures: {
        E104: 'hat ranges/attackable distance/hate formulas/pathfinding/water/lifecycle 1015/1015',
        E125: 'spawn_battle_cast/BadCast damage-resource preconditions 183/183',
        E128: 'damage HP/death/resource consumption 275/275',
        E151: 'client eight combat feedback wire consumers 318/318',
        E39: 'exact MobAI compatibility baseline report',
      },
      notClaimed: [
        'live runtime trace or heartbeat execution counts',
        'real RNG state/1000-row table sequence',
        'end-to-end skill effects, HUD or audio side effects',
        'Web product integration or 1:1 parity completion',
      ],
    },
    schedule: {
      heartbeatDirectOrder: [
        { call: 'perform_flee', site: '0x08063302', target: '0x080c1b38' },
        { call: 'perform_chase', site: '0x08063310', target: '0x080c08e4' },
        { call: 'perform_cast', site: '0x0806333f', target: '0x080a3a74' },
        { call: 'perform_violence', site: '0x0806337c', target: '0x080bbb9c' },
      ],
      targetRefreshPath: [
        'perform_violence @0x080bbb9c calls battle_body @0x080bbbad',
        'battle_body calls npc_select_vs_battle_target per non-casting NPC type 4/0x18 and writes battle node+4',
        'same-tick perform_flee/perform_chase execute before perform_violence; refreshed target is visible to later ticks',
      ],
    },
    flee: {
      performFlee: {
        entry: '0x080c1b38',
        outerGate:
          'spawn!=0; type&0xfffe∈{2,4,0x18}; b54&2; spawn+0x170: 0x200=0,0x10!=0,0x1000=0,0x2000=0; stateFlags(+0x1b8)!=0; !is_spawn_casting',
        templateGate:
          'type&0xfffe∈{4,0x18}; stateFlags bit1=0; battle target nonnull; mode handler nonnull',
        executionOrder: [
          'optional update_remote_spawn_position when b50>0 and type1c4 not in {0,3}',
          'template callback',
          'tick%5 route strategy',
          'update_spawn_position_flee when target nonnull and not casting',
        ],
        tickMod5:
          'if target==0 || pathIndex<pathCount || casting: flee_enemy(self,target,0) only when target!=0, b4d==2, (b174&0x7f)==0, !casting; else flee_enemy(self,target,1)',
      },
      isHpWimpy: {
        entry: '0x080c1ef8',
        gate:
          'nonnull spawn, type 4/0x18, target(+0x24) nonnull, np nonnull; if target null returns 0 without clearing old bit0',
        formula:
          'threshold = trunc((rate(+0x2ea8)/100.0f) * pureVitHp(spawn,npbyte+0x3f) + 0.5); actual FISTP CW=0x0c00 toward zero',
        stateWrite:
          'if selfHp<threshold and targetHp>=selfHp set bit0 else clear bit0; clear path only when flags changed and spawn+0x170&0x10',
      },
      generateGoal: {
        entry: '0x080c0f28',
        patrolBranch:
          'type4 with patrol: distance<=f32 5.524271965 -> second-nearest patrol node; else copy current spawn goal (x,y,z)',
        masterBranch:
          'type0x18: locate linked owner via spawn+0x0c; owner+0x18 must equal self id; radius=10 around owner+0x154',
        storedGoalBranch:
          'type4 with spawn+0x928==1: copy stored f64 x/y and z+4.5',
        groupOrRandomBranch:
          'otherwise choose spawngroup center/radius or closest edge; if no edge, up to 10 random offsets, map/water Z, forbid check and 3D distance > current enemy distance; else random rail node',
      },
      fleeEnemy: {
        entry: '0x080c16dc',
        goalRefresh:
          'param3!=0 -> generate_flee_goal + get_path; get_path success stores goal to spawn+0x1cc..+0x1d4 for type4',
        pathAdvance:
          'state b4d==2: while pathIndex<pathCount-1 and 2D distance<f32 5.524271965 advance; zPos_on_path then flee_to_point',
        tail: 'flee_spawn_able_to_say always called for type 4/0x18',
      },
      fleeToPoint: {
        entry: '0x080c14fc',
        speed:
          'type4/0x18; direction pos; speed=clamp(b50,0,255) unless type1c4∈{0,3} then 0; float +0x168/+0x16c=500*speed/100; flags+0x174 low7:=1; moving/dirty sync',
      },
    },
    chase: {
      performChase: {
        entry: '0x080c08e4',
        outerGate:
          'spawnType∈{4,0x18}; b54&2; spawn170 0x200=0,0x10!=0,0x1000=0,0x2000=0; stateFlags==0; !casting; target nonnull type∈{2,4,0x18}; target170 0x200=0',
        order: [
          'optional update_remote_spawn_position when b50>0 and type1c4 not in {0,3}',
          'get_npc_do_something_chase(mode) callback when handler exists',
          'distance=get_spawn_distance, attackable=get_attackable_distance',
          'if attackable<=distance and !casting -> chase_enemy',
          'recompute is_spawn_casting; if not casting -> update_spawn_position_chase',
        ],
      },
      patternTemplate: {
        commonShout:
          'when spawn+0xc14==0 and tick%5==0: chase calls npc_shout_help, flee calls npc_shout_yell',
        commonGate:
          'not casting and spawn+0x170&0x8000==0; class body then runs',
        interrupt:
          'target casting and *(target+0xe60)+0x28!=0; number(0,255)<=self+0x5c; first slot scan 0xe..0xf',
        meleeClasses: ['knight 2..4', 'slaughter 14..16'],
        casterClasses: ['templar 5', 'wizard 6..10', 'mystick 11..13', 'basedummy 17'],
        meleeThreshold: 'distance<=attackable -> 50 else 0; number1_100 drawn only if threshold!=0; success roll<threshold',
        casterThreshold:
          'desired=((met*3+100)*0.8f*rawChase)/100; if desired<=90 -> 108; auto success if b50<=0 && distance>=attackable; else threshold order: 50 if dist>90 && dist<desired; 10 if dist<=90 && attackable<=dist; 6 if dist<=attackable; draw only if threshold!=0; success roll<threshold',
        healWindows: {
          templarChase: '21..29->start0; 51..59->start1; if heal fails -> attack',
          templarFlee: '11..19->start0; if heal fails -> escape(12)',
          basedummyChase: 'slot0 nonempty and 21..29->heal(self,start0); if fail -> caster probability/attack',
          basedummyFlee: 'slot0 nonempty and 11..19->idlenpc_heal_cast(self,0); if fail and slot12 nonempty -> escape(12)',
        },
      },
      slotSemantics: {
        interrupt:
          'scan 14,15; first valid returns 1; swap 14/15 only when slot14 was the hit',
        attack:
          'scan 6..11; first valid rotates start..10 left and writes selected pointer to spawn+0x4b8 (slot11)',
        escape:
          'scan 12,13; first valid returns 1; no reorder',
        heal:
          'scan startSlot..1 (two slots); first valid returns 1; no reorder',
      },
      castPreconditions: {
        interrupt:
          'MP cost -> SP cost -> recast -> hostile -> distance (reject 5/0x11) -> magic words; no stack-buff check',
        attack:
          'MP cost -> SP cost -> recast -> stack-buff (only stackbuff && id!=0) -> distance -> hostile -> magic words -> resort slot11',
        escape:
          'MP cost -> SP cost -> recast -> stack-buff -> distance -> arts target selector (1 hostile/4 friendly, other skip) -> magic words',
        heal:
          'MP cost -> SP cost -> recast -> (selector+0x20!=1 || caster==target) -> friendly -> magic words; no distance or stack-buff check',
      },
    },
    hateRefresh: {
      battleBody: {
        entry: '0x080bafa8',
        gate:
          'type masked∈{2,4,0x18,0x16}; spawn+0x170 bit0x10 set; bits 0x200/0x2000/0x1000 clear; !casting; bit0x8000 clear; bit0 clear',
        order:
          'for type4/0x18: local_1c=spawn+0x14; npc_select_vs_battle_target; battle node+4=result; optional say block; fight validation/attack logic',
      },
      findMaxHate: {
        entry: '0x0809477c',
        scale: 'scaledAggro=(100+1.5*met)*rawAggro(+0x38)/100; scaledChase=(100+1.5*met)*rawChase(+0xf0)/100',
        filter: 'target+0x170&0x2000==0, do_spawn_vs_spawn_hostile; chase/aggro distance and nodeField2 eligibility',
        modes: {
          nearest: 'b50<1: baseline=trunc(firstDistance) at local_18; later distance<baseline replaces; baseline never refreshed',
          highest: 'b50>=1: nodeField3(+0x0c) strict >; tie keeps earlier candidate',
        },
      },
      select: {
        entry: '0x080949c4',
        result:
          'find_max null -> returns 0 without npc_change_target; else if selected id != spawn+0x24 call npc_change_target; return selected id',
      },
    },
    help: {
      requestAction: {
        entry: '0x08112a34',
        gate:
          'source/target nonnull, source type4/0x18, source+target +0x170&0x200 clear',
        route:
          'get_linkmob_idx==-1 -> npc_shout_help; else ask_help_linkmob_fellow',
      },
      linkMob: {
        entry: '0x0811766c',
        slots:
          'fixed 8 entries at linkmob_spawn[groupIndex*8..+8); groupIndex must be 0..nSpawnGroupLinkMob-1',
        perMember:
          'skip zero/self/attacker/missing spawn; npc_memory_spawn_hostile_action first; if !(member170&0x10): npc_change_target, participate, on success member+0xc14 u16=1 and if member+6!=0 npc_do_something_as_professional(member,2)',
        count: 'local count increments for every member passing initial skip filter, even engaged',
      },
      shoutHelp: {
        entry: '0x08112e84',
        filters:
          'source type4/0x18, target type2, source/target 0x200 clear, np/npcbase nonnull, helpRange=u16(npcbase+0x114)>0',
        scan:
          'get_neighbor_spawn_list radius helpRange capacity 150; skip self/null/type not4/0x18/flags 0x200|0x2000|0x1000|0x10/friendly false; trunc(distance)<=helpRange',
        event: 'type=2, delay=10, max 8 events',
      },
      eventHelp: {
        entry: '0x081132e8',
        roles:
          'param1[0]=requester, param1[1]=helper, param1[4]>>16=attacker; requester/helper type4/0x18; 0x200 clear for all; helper 0x1000/0x2000 clear; helper np nonnull',
        faction:
          'spawnfaction_vs_spawnfaction(requester,helper)>8999 and spawnfaction_vs_spawnfaction(attacker,helper)<that value',
        nonEngaged:
          'consider(helper+0x3c,attacker+0x3c)>2 -> early return whole handler; else memory hostile, change target, participate; success writes helper+0xc14=1 and if helper+6!=0 professional(helper,2)',
        engaged:
          'skip consider/initial memory/target/participate; still find_hate and heal gate',
        heal:
          'find_hate(helper list,attacker) && (helper np slot0 or slot1 nonnull) && !casting; percent=trunc(100*requesterHp/requesterMaxHp); band 26..29 or 56..59; startSlot=(helper+0x30==5); call battlenpc_heal_cast_spawn(helper,requester,startSlot)',
      },
    },
    rng: {
      number: {
        entry: '0x08064f94',
        semantics:
          'swap if max<min; trunc((double)random()*count/2147483648.0 + min); inclusive integer range; CW=0x0c00 truncation',
      },
      number1_100: {
        entry: '0x08123630',
        semantics:
          'table[ran_idx_0]; ran_idx_0=(ran_idx_0+1)%1000; actual table sequence remains open',
      },
      comparisons: {
        interrupt: 'number(0,255) <= self+0x5c (inclusive)',
        meleeAndCaster: 'number1_100() < threshold (strict)',
      },
    },
    corrections: jsonValue(CORRECTIONS),
    implementationRequirements: [
      '将 perform_flee 外层总门与 template 门拆开实现，保留 stateFlags!=0 与 bit1=0 的不对称语义。',
      '以 trunc(x+0.5) / trunc(100*hp/maxHp) 建模 is_hp_wimpy、do_event_help 和三类 class heal，不把 Ghidra ROUND 当作任意 half-away 舍入。',
      '保持 is_hp_wimpy target==null 时不清旧 bit0，并在 flags 变化且 spawn+0x170&0x10 时清路径。',
      'battle_body 每轮对非施法 NPC 刷新 battle node+4；实现 find_max 距离基线不更新缺陷与 b50>=1 严格最大 hate。',
      'LinkMob 使用固定 8 槽与 u16 member+0xc14=1；participate 成功且 member+6!=0 才调用 professional(2)。',
      '普通求援裁剪为 150 邻域/8 事件/type2/delay10 且使用 trunc(distance)<=helpRange。',
      'do_event_help 必须按 requester/helper/attacker 三角色实现；engaged 跳过初始块但仍检查既有 hate，consider>2 则整 handler 早退。',
      'heal 的 startSlot 在 do_event_help 由 helper+0x30==5 决定；templar/basedummy 各自按静态 HP 段决定。',
      'cast 概率实现 threshold=0 不抽 RNG、自动成功不抽 RNG、strict roll<threshold；interrupt 使用公开闭区间 <=。',
      '槽位重排仅按 interrupt 交换14/15、attack 滑至11、escape/heal 不重排的已验证语义实现。',
      '先补运行时轨迹与真实 RNG/队列证据，再进行产品接线；不得以静态模型宣称 1:1 运行态完成。',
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
    openIds: residuals.filter((entry) => entry.status === 'open').map((entry) => entry.id),
    residuals,
    boundary:
      'E154-R01..R10 全部保持 open；静态字节、调用边与确定性模型不关闭任何原版运行态、真实 RNG、动态成员、技能/客户端副作用或 Web 接线残余。',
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
    verification: {
      assertionsCount: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      failedAssertionIds: evidence.verification.failedAssertionIds,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      areas: evidence.verification.areas,
      assertions: evidence.verification.assertions,
    },
    readonlyBoundary: evidence.readonlyBoundary,
  };
}

function buildManifest(evidence, files) {
  const roles = {
    'schema.json': 'canonical E154 artifact, assertion and residual schema',
    'contract.json': 'frozen E154 static contract, corrections and implementation requirements',
    'evidence.json': 'canonical ELF, call, dispatch, model and assertion evidence',
    'residuals.json': 'canonical E154-R01..R10 all-open residual register',
  };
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
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      functionSpans: evidence.staticEvidence.spans.length,
      constants: evidence.staticEvidence.constants.length,
      byteAnchors: evidence.staticEvidence.anchors.length,
      directCallEdges: evidence.staticEvidence.calls.length,
      dispatchMappings: evidence.staticEvidence.dispatch.chase.rows.length
        + evidence.staticEvidence.dispatch.flee.rows.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
      corrections: CORRECTIONS.length,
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

function createBundle(evidence = verifyMobAiStateMachineEvidence()) {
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
      if (!buffer) throw new Error(`E154 bundle missing ${name}`);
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
    throw new Error('E154 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E154 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E154 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E154 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) throw new Error(`E154 bundle invalid buffer ${name}`);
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
      throw new Error(`E154 manifest pin mismatch for ${name}`);
    }
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds !== evidence.verification.assertionsCount
  ) {
    throw new Error('E154 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E154 residuals must all stay open');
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

export function verifyMobAiStateMachineOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyMobAiStateMachineEvidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeMobAiStateMachineArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyMobAiStateMachineEvidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyMobAiStateMachineEvidence();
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
    '  --write        double-write the exact five-file E154 set and byte-read back both passes',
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
      ? writeMobAiStateMachineArtifacts({ outputDirectory })
      : verifyMobAiStateMachineOutputArtifacts({ outputDirectory });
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
