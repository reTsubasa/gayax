#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const projectRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(projectRoot, '..');

export const WORK_ITEM = 'E151';
export const ISSUE = 125;
export const ROUND_INDEX = 124;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e151-client-combat-feedback';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e151-client-combat-feedback.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e151-client-combat-feedback.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-124-RR-06-RR-07-RR-16-E151-客户端战斗反馈八类下行帧解包消费静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e151-client-combat-feedback',
);
export const REPORT_FILE = path.join(repoRoot, ...REPORT_RELATIVE.split('/'));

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

export const INPUT_SPECS = Object.freeze([
  Object.freeze({
    id: 'client',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    binary: true,
  }),
  Object.freeze({
    id: 'e86_evidence',
    role: 'frozen-e86-frame-evidence',
    logicalPath: 'gayax-web/output/reverse-e86-framing/evidence.json',
    bytes: 85_393,
    lines: 3_276,
    sha256:
      '818a3abfd694ee5a436f602f0a15b04e31ce7516fba3ae93fcea823d0657af38',
  }),
  Object.freeze({
    id: 'e86_report',
    role: 'frozen-e86-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-34-RR-16-U06-E86-协议外层framing快照与错误码逆向.md',
    bytes: 21_125,
    lines: 339,
    sha256:
      '5def41b99ad10086fb35c4390fb2aa23f5b428ce6e2a9606d38f597b2febb2c7',
  }),
  Object.freeze({
    id: 'e95_registry',
    role: 'frozen-e95-downlink-registry',
    logicalPath:
      'gayax-web/output/reverse-e95-protocol-downlink/downlink-registry.json',
    bytes: 1_433_288,
    lines: 50_802,
    sha256:
      '2c7401090afc39d2526dfe16b6bf8584bdb8a67004e0860fbbcb4ef963f4d313',
  }),
  Object.freeze({
    id: 'e95_report',
    role: 'frozen-e95-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-43-RR-16-U02-U05-U06-E95-三进程下行构造器294-handler静态矩阵与剩余主链合同.md',
    bytes: 45_000,
    lines: 465,
    sha256:
      '1444f16006b5968d2c82d303c8d3d5bb9b0d2a887f277d70f591bab8af6e64d6',
  }),
  Object.freeze({
    id: 'e100_evidence',
    role: 'frozen-e100-appearance-evidence',
    logicalPath:
      'gayax-web/output/reverse-e100-appearance-state/evidence.json',
    bytes: 220_577,
    lines: 7_748,
    sha256:
      '213823076801142a66a60b31f7732180aa815dfa957c49e6492fd992c38fcbbd',
  }),
  Object.freeze({
    id: 'e100_report',
    role: 'frozen-e100-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-49-RR-16-U04-RR-12-U07-外观通知与重连状态合同逆向.md',
    bytes: 23_701,
    lines: 276,
    sha256:
      'c359bcb9e547170df837854eb19044f82d627188d56696fee9a3a2575001b4aa',
  }),
  Object.freeze({
    id: 'e118_evidence',
    role: 'frozen-e118-handler-evidence',
    logicalPath:
      'gayax-web/output/reverse-e118-protocol-handlers/evidence.json',
    bytes: 644_931,
    lines: 21_529,
    sha256:
      'e8998dbcde89158dcac2f79cef6ee6586b17eb95f561498e71e9b6a3aae050ae',
  }),
  Object.freeze({
    id: 'e118_script',
    role: 'frozen-e118-verifier',
    logicalPath: 'gayax-web/scripts/verify-e118-protocol-handlers.mjs',
    bytes: 244_049,
    lines: 7_522,
    sha256:
      '05715ca08d075de18fa11b6a8e82aabe6af88c2f652beef2c2235ac96234dc7b',
  }),
  Object.freeze({
    id: 'e118_report',
    role: 'frozen-e118-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-70-RR-16-E118-协议高频handler状态机与ABI静态闭环.md',
    bytes: 23_751,
    lines: 362,
    sha256:
      '11feeeea77af19e94309e12d1b9327c549bbde8efab33a73ac4ba6547692fe4e',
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
    id: 'e128_evidence',
    role: 'frozen-e128-damage-death-evidence',
    logicalPath:
      'gayax-web/output/reverse-e128-damage-hp-death-resource-static/evidence.json',
    bytes: 338_828,
    lines: 10_518,
    sha256:
      'a45064c870c9f2d693d45b5e5b9445c69fab2857198b49b2ea34b53cf92ae58e',
  }),
  Object.freeze({
    id: 'e128_script',
    role: 'frozen-e128-verifier-and-frame-fixtures',
    logicalPath:
      'gayax-web/scripts/verify-e128-damage-hp-death-resource-static.mjs',
    bytes: 213_994,
    lines: 6_269,
    sha256:
      'e43adf7b8116c0826d9b4363a167021759a9f3bd8b8da97983c4c3b270d5e4f7',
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
    id: 'e130_evidence',
    role: 'frozen-e130-dispatch-evidence',
    logicalPath:
      'gayax-web/output/reverse-e130-input-hotkeys/evidence.json',
    bytes: 378_854,
    lines: 11_792,
    sha256:
      '0bb69849b942a4d4ce064bcc4c34940f83035f2db60adf3ada7129ddc7c2cf48',
  }),
  Object.freeze({
    id: 'e130_script',
    role: 'frozen-e130-verifier',
    logicalPath: 'gayax-web/scripts/verify-e130-input-hotkeys.mjs',
    bytes: 263_701,
    lines: 7_576,
    sha256:
      'd235ddfac6c4df70707a7fb27028c785337cd04b1b267b8f52a2c0f0a8f92d20',
  }),
  Object.freeze({
    id: 'e130_report',
    role: 'frozen-e130-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-85-RR-06-RR-07-RR-16-E130-客户端输入映射技能快捷键与协议派发静态合同.md',
    bytes: 30_351,
    lines: 264,
    sha256:
      'dfbdef497c0163561b69707a2585e522548aa0b18cab81231ec47550c0ada667',
  }),
  Object.freeze({
    id: 'e150_report',
    role: 'frozen-e150-history-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-122-E150-E145历史源码观察fixture与漂移诊断.md',
    bytes: 18_035,
    lines: 199,
    sha256:
      '96dad3d7982fdc77b5c4c263f7bf8f4d44f1e7d45181c198bad92cef87eb3c29',
  }),
]);

const INPUT_BY_ID = Object.freeze(
  Object.fromEntries(INPUT_SPECS.map((spec) => [spec.id, spec])),
);

export const CLIENT_SECTION_SPECS = Object.freeze([
  Object.freeze({
    name: '.text',
    virtualSize: 0x26c962,
    virtualAddress: 0x1000,
    rawSize: 0x26d000,
    rawOffset: 0x1000,
    sha256:
      '20329a5dc5f17011d95a4ad85d8aebcc904eedc89989a193f3b009a6d3b16826',
  }),
  Object.freeze({
    name: '.rdata',
    virtualSize: 0x180e82,
    virtualAddress: 0x26e000,
    rawSize: 0x181000,
    rawOffset: 0x26e000,
    sha256:
      '0631f9fb9d752e781997bcb2fac2f956b12116c6f9be485134cf585d959ead73',
  }),
  Object.freeze({
    name: '.data',
    virtualSize: 0xd4914,
    virtualAddress: 0x3ef000,
    rawSize: 0x26000,
    rawOffset: 0x3ef000,
    sha256:
      '9792b183f6f7832a2a751033a5c081750f51cf0cc1fa8664887981bd90dee0cd',
  }),
  Object.freeze({
    name: '.data1',
    virtualSize: 0x920,
    virtualAddress: 0x4c4000,
    rawSize: 0x1000,
    rawOffset: 0x415000,
    sha256:
      '2f7b968454b20b9ed084a3116562c086fc9c6c784950558f345a1fd84d68ced6',
  }),
  Object.freeze({
    name: '.rsrc',
    virtualSize: 0xcf78,
    virtualAddress: 0x4c5000,
    rawSize: 0xd000,
    rawOffset: 0x416000,
    sha256:
      '960a1e7517e024b16179ad8ce49fa8f59e72ad080f2df13919a2d6be94ba9ac2',
  }),
]);

export const FUNCTION_SPAN_SPECS = Object.freeze([
  ['dispatch_entry_45c340', 0x45c340, 64, '3024d8cfa6d3b21ce2753abeb49c49a88fe12f426047e8166bc0999095299e4f'],
  ['dispatch_45c380', 0x45c380, 15600, 'fa827ff92d7844de7d94a263f03c7b3710c2e23bdd3f6191870ac9aa245b48dc'],
  ['action_record_dispatch_480c60', 0x480c60, 13232, '708a7fed372f9f96c20df1d7c43fd853337b5037f3d4bd6acff5b7ba85a2496a'],
  ['dispatch_default_45fa32', 0x45fa32, 13, 'a14fe899c9990a3bb2e973553fb6269db9b5c2bd7a787e8db6b284ce95fe677c'],
  ['damage_notify_472f50', 0x472f50, 88, 'c5be1f1cee5510ddd58b607c03448d77380c027e7d0b265a406ac67b2ed94896'],
  ['hp_update_460650', 0x460650, 666, '1832cb346652cba3b6bbf5ac0354bb648e8b77c04300af0b36740b087aee6d01'],
  ['mp_update_4608f0', 0x4608f0, 385, '7de2f479ba2fc94111106db55ebf4391df3b4ac9e21cd1aa2f65bd61f3402e5f'],
  ['sp_update_460a80', 0x460a80, 385, '4e2acbc9aaf4cfc76bf3952b5e391f713d69cb359ba1d785e62ed0adb67cf27b'],
  ['kill_corpse_460100', 0x460100, 1319, 'cf0f5f1fad8c8aa760db34d33b7ef7015f51c446dcddb7cf311b5dbc54e409d7'],
  ['player_killed_460d50', 0x460d50, 304, 'e686abd9588bcb2b351bc086956e8b546fbd105d2abad8c5df9ce9b2b3e7631f'],
  ['badcast_44abe0', 0x44abe0, 689, 'dbb101e4ec91b0d2a3ed0e53fd7c9368301b148ff0d70aa5aed1db5a56b66b30'],
  ['damage_feedback_513190', 0x513190, 190, '241ed640b4df6b989572c4e5c9d6d8ff5cb415f46b1b17b334a32f6211862fec'],
  ['feedback_slot_4e74a0', 0x4e74a0, 28, '06428db93f81dc7517aa52ecb91ce70bbb4754ed331ef09eafd32afa25a8b008'],
  ['hp_bar_4ec770', 0x4ec770, 154, '93e2e637dc52652a754e6f180321043730ea651047d2de4d61b69e5fdd79aefd'],
  ['mp_bar_4ec810', 0x4ec810, 154, '16cc0605018c2b1f368c27fdc3318db4b50548d608992494895349aaabfc3465'],
  ['sp_bar_4ec8b0', 0x4ec8b0, 154, '911e01f28106e9bb2e6ab9dc3fc1553e86203756a7096dec9f587a7de29bef13'],
  ['hp_text_5137f0', 0x5137f0, 68, 'ad566d9b4a9ee621217064db095309d9214fa11ee0293ec715cd3829ac7def37'],
  ['mp_text_513860', 0x513860, 68, 'd385d72e85949f9b07e67587404599d6a17e5fe29933f0b6937950631768fd84'],
  ['sp_text_5138b0', 0x5138b0, 68, 'e19dd0fa442105e7cb4b6495db0ab932529745d929b83abb6a7806bd090a6920'],
  ['target_bar_4f1cb0', 0x4f1cb0, 150, 'c0816282592301ff8f3cf1c03a8e9e74a56dd9b3c3750f1617cfe56f1167c87a'],
  ['party_hp_51cfe0', 0x51cfe0, 44, 'b48a6e413fbfc2fbc80921eff13b0ac98b5a6f005b4b748e8c86dd04d62d527f'],
  ['party_mp_51d010', 0x51d010, 35, 'c5fe438a7aaab3aeba15328c0594e200b82461c0d917dd3db14ae42b27a86a99'],
  ['party_sp_51d040', 0x51d040, 35, '496ad3de72d3c175116254ad87d9bd8cbfd2bd5c096e0084603336aef4d45506'],
  ['party_commit_51ced0', 0x51ced0, 11, '2ef8099ce07903a92b2cac14be02c77597b998d5a8b31ae0d83bcc30d3a37506'],
  ['hp_aux_4ecbb0', 0x4ecbb0, 219, '6c9fdc91e7df102dd05f579365c8b6d4a15fa78b200d5558ae55ef3654d17d11'],
  ['mp_aux_4ecc90', 0x4ecc90, 219, '692662eab4e5c76f5ea64e8d0a739c21bfaebf261344494bc5886b5b6324a6da'],
  ['sp_aux_4ecd70', 0x4ecd70, 219, '1095f50c60cecdab4839fd945ee9e74c12a12a68a80df6903ed8ca4d2dc118ad'],
  ['kill_slots_40fa80', 0x40fa80, 49, 'a758b04a5d89ab39945978d43804ce80c09c6533b8ea87d76215a2618bdb48d9'],
  ['kill_cleanup_405460', 0x405460, 408, 'bcd1f6c35e364ca9a3947ad1748dc691f8c438647182e37e508561c4cc1e25b9'],
  ['corpse_mutate_40e830', 0x40e830, 310, '754e23e3ebd73d137aff785194b604b99f01e1b9cd36c5ff545839c1b6d6cb52'],
  ['target_clear_4f1e00', 0x4f1e00, 246, 'f2c28fc4d6fec107131e2edae64b3b483cb92ee55e4d756e7179b85916068685'],
  ['hud_clear_5105c0', 0x5105c0, 117, 'cd1d658086e737cec3b1c2a9ddcd785820b7c63ed8a76b0ea26585cff4bd9383'],
  ['hud_clear_4dae20', 0x4dae20, 84, '571b91336000e2c759fd4261be86bdee843a6bac8076ea2dc65f72746b43f4e5'],
  ['event_4fa150', 0x4fa150, 159, 'e10db0701beed3425d25fba5ac47076f1924433498e96652287950fc1e04b451'],
  ['msg_4fbbf0', 0x4fbbf0, 60, 'debb8a17f9f5763e1eb29a39ffa0494dfe5a6d7884dc5ac8fcf46237ba3d1bc2'],
  ['message_54e1c0', 0x54e1c0, 109, 'ba5558d31a796e4c39ce93253409528e94da62fd3affc1760b63cfc4bd7ea296'],
  ['child_519d40', 0x519d40, 157, '794ebe9b6639366ca17443755799415d3ae976e3b9a04b1a450bac50977c7a0b'],
  ['group_enqueue_4ad3f0', 0x4ad3f0, 62, 'ce3343054941a8c538448cae2c092ff377ac6271fe6c7317975e08b17f19430a'],
  ['spawn_exists_403050', 0x403050, 66, 'ab4fb6dd3a890eb6362accd9055a32744cd8aa2e136b9103deab85ea57b2e069'],
  ['kind_map_411cf0', 0x411cf0, 78, 'b49d8d6c15df746318a8e9afedf103b37c46ff6709864ccdb5782887a811227a'],
  ['group_find_406cb0', 0x406cb0, 34, '0276efb0c295cba636089f847413c7f832ede29ad7609cda3484cbf934cb6a7a'],
  ['player_dead_ui_533510', 0x533510, 26, '609ac6df7d04fd11f2c1c1e23be1e19aef72075f83f7f151f7d5550be111a381'],
  ['death_state_4031f0', 0x4031f0, 529, '74bee174485cadb7316efd09d418031806190c638e71c1dd7a005a2bd33d5d38'],
  ['group_state_4ad830', 0x4ad830, 412, 'b73ea33464bc47ec715a0322b40311569b4ad4f8083ee3eb3c673ef73a213aba'],
  ['group_reset_4acb30', 0x4acb30, 100, 'a80c93ccb553cb6190ee365286ef98e671e793896cd2fc85c6c71f4cbf70e63c'],
  ['spawn_reset_409f20', 0x409f20, 95, '9d243ad166604f009a20255510a23c942585350a0efc8ef294bc9f9490e0833a'],
  ['conn_flag_49da90', 0x49da90, 4, '4e291090f46b0840c5c023d9e4012dbcad1f16e2de0de219861d538e932bb0d4'],
  ['conn_close_49da00', 0x49da00, 129, 'cce52dfb74643a3d8b085aacea452abe496e7223ffab32c98caef9432f2737be'],
  ['conn_open_49d4f0', 0x49d4f0, 371, 'b075fd1cb5a1176cfe0e47ad4d2f37f3256e5da85cfba2c12f389b6bc060bebe'],
  ['conn_ok_49e160', 0x49e160, 8, '0313bfd0cef5226e9622da4eb89d7f2953dbe8898785549f15943417f539bac8'],
  ['slot_clear_430490', 0x430490, 68, '6b21088d637ad7e8473ef264424512d45f06a40b487f20bed934e11eb38d235b'],
  ['cast_slot_clear_40f9d0', 0x40f9d0, 59, 'a4aea949de8b36eec8144452202f595f7a59ce7898c7507b5ac9b223a5b7441c'],
  ['art_cleanup_4038a0', 0x4038a0, 262, '9ce4866ba4bfbb965eea9e2a51e7a181cf52c9428cf96c22c31da291e87bf42b'],
  ['message_gate_5023b0', 0x5023b0, 469, '63cd1b4d5560895ddce1eb6040c4eec77fd7c62f2fc14539da1404d54d79cd11'],
  ['hud_spell_clear_4f9040', 0x4f9040, 133, '253989f3cfd600ae8290b102da4646ace0cc5649506093ec9d308f5418e1b4e4'],
  ['feedback_init_536bd0', 0x536bd0, 165, 'a674d5c774edc4a0757ff66c491fd2fd470fcf28ba7f5615f0504c02f149f64b'],
  ['skill_lookup_4fac70', 0x4fac70, 108, 'fa970fe47e906a6bf7d0ac82df1a179193e42db1fc5e372d4cd8491d0fdc8394'],
  ['cast_match_4303f0', 0x4303f0, 151, '9237bdd6f624a3c38e9efee224402fd4101880ff377c64ae8bb7b917a2664115'],
  ['message_text_4fb610', 0x4fb610, 31, '945b28ed93a1dc1cb97b9103c78e452d8b25d0f6e492a1d5e17826b2572e79da'],
  ['message_args_4fb670', 0x4fb670, 36, 'eba299abc1b99bb0b633609b75dbf19a8b82de84abd18954d386e7ad357de846'],
].map(([id, address, size, sha256]) =>
  Object.freeze({ id, address, size, sha256 }),
));

export const TABLE_SPECS = Object.freeze([
  Object.freeze({
    id: 'early_targets',
    address: 0x45fa40,
    size: 56,
    kind: 'jump-targets',
    entries: 14,
    sha256:
      '0263188b2a7a90f99d4399739f67901c93d4ea4141a99e5eed7fbc46a3f2061a',
  }),
  Object.freeze({
    id: 'early_tags',
    address: 0x45fa78,
    size: 27,
    kind: 'class-tags',
    entries: 27,
    sha256:
      '6b32178a4ae4c5d2be65095eb38e0860d8bccda088451731a860180a9d583633',
  }),
  Object.freeze({
    id: 'low_targets',
    address: 0x45fa94,
    size: 508,
    kind: 'jump-targets',
    entries: 127,
    sha256:
      '83786775cd7df5ba88d09d569cf56487853d2d644e99c419d5987b975a42ce6b',
  }),
  Object.freeze({
    id: 'low_tags',
    address: 0x45fc90,
    size: 197,
    kind: 'class-tags',
    entries: 197,
    sha256:
      'bb709764d4a6f0bf3bd83e84372fb66bb2ba28fe364b889a4e67887f2a294be4',
  }),
  Object.freeze({
    id: 'high_targets',
    address: 0x45fd7c,
    size: 532,
    kind: 'jump-targets',
    entries: 133,
    sha256:
      'f8507c7a1187827bb7f0ca6865d859c3fcd2bdd8f8512c9dd5f4ee11e0739f93',
  }),
  Object.freeze({
    id: 'high_tags',
    address: 0x45ff90,
    size: 211,
    kind: 'class-tags',
    entries: 211,
    sha256:
      '0ca393f01c8de479b53b181bf066c188bb6e0e1bea911b0e1d203d4c47a4521f',
  }),
  Object.freeze({
    id: 'kind_jump_411d40',
    address: 0x411d40,
    size: 52,
    kind: 'kind-map-jump-targets',
    entries: 13,
    sha256:
      '715c60d357705927829a14505ba74d3ce2afcf62f4fd0a9e92e39cd4cecd502a',
  }),
]);

export const BYTE_ANCHOR_SPECS = Object.freeze([
  ['wrapper_012f', 0x45f40d, 'e83e3b0100'],
  ['wrapper_0054', 0x45c61f, 'e85c440000'],
  ['wrapper_0011_005a', 0x45c765, 'e896390000'],
  ['wrapper_004d', 0x45ccd1, 'e87a400000'],
  ['wrapper_000f', 0x45c3de, 'e86d420000'],
  ['wrapper_0010', 0x45c48e, 'e85d440000'],
  ['wrapper_000d', 0x45c472, 'e869e7feff'],
  ['dispatch_entry_call', 0x45c371, 'e80a000000'],
  ['early_dispatch_head', 0x45c3b9, '83c0fc83f81a0f87'],
  ['early_tag_load', 0x45c3c7, '8a9078fa4500'],
  ['early_jump', 0x45c3cd, 'ff249540fa4500'],
  ['special_23', 0x45c3ad, '0f8fd9010000'],
  ['low_dispatch_guard', 0x45c58c, '3df10000000f8f'],
  ['low_dispatch_head', 0x45c59d, '83c0d43dc40000000f87'],
  ['low_tag_load', 0x45c5ad, '8a8890fc4500'],
  ['low_jump', 0x45c5b3, 'ff248d94fa4500'],
  ['high_special_guard', 0x45e603, '3d6ca000000f8f'],
  ['high_special_a06c', 0x45e60e, '0f84a0130000'],
  ['high_dispatch_head', 0x45e614, '050effffff3dd20000000f87'],
  ['high_tag_load', 0x45e62d, '8a9090ff4500'],
  ['high_jump', 0x45e633, 'ff24957cfd4500'],
  ['event_case_2f00_45c371', 0x45c371, 'e80a000000'],
  ['dispatch_target_badcast', 0x45c472, 'e869e7feff'],
  ['dispatch_target_hp', 0x45c3de, 'e86d420000'],
  ['dispatch_target_mp', 0x45c48e, 'e85d440000'],
  ['dispatch_target_sp', 0x45c61f, 'e85c440000'],
  ['dispatch_target_kill_corpse', 0x45c765, 'e896390000'],
  ['dispatch_target_player_killed', 0x45ccd1, 'e87a400000'],
  ['dispatch_target_damage', 0x45f40d, 'e83e3b0100'],
  ['action_record_dispatch_call', 0x482cda, 'e8a196fdff'],
  ['damage_feedback_call', 0x472f9e, 'e8ed010a00'],
  ['damage_store_54', 0x472f76, '894a54'],
  ['damage_store_58', 0x472f79, '894258'],
  ['damage_feedback_slot', 0x51319b, '6a05e8fe42fdff'],
  ['damage_format_four', 0x5131f3, '6838538000'],
  ['damage_format_two', 0x51321f, '6830538000'],
  ['hp_current_store', 0x4606d6, '8b570c895054'],
  ['hp_max_store', 0x4606e2, '8b4f1089484c'],
  ['hp_bar_call', 0x460711, 'e85ac00800'],
  ['hp_text_call', 0x460738, 'e8b3300b00'],
  ['hp_spawn_current_store', 0x460756, '89841198010000'],
  ['hp_spawn_max_store', 0x460776, '8984119c010000'],
  ['hp_target_kind_call', 0x46079e, 'e84d15fbff'],
  ['hp_target_percent_guard', 0x4607cb, '83f807720583f8097648'],
  ['hp_target_zero_max', 0x4607fe, 'b8640000008bc8'],
  ['hp_target_bar_call', 0x46083a, 'e871140900'],
  ['hp_party_call', 0x4608a0, 'e83bc70b00'],
  ['mp_current_store', 0x460958, '668b530a66895058'],
  ['mp_max_store', 0x460966, '668b4b0c66894850'],
  ['mp_bar_call', 0x46099d, 'e86ebe0800'],
  ['mp_text_call', 0x4609c5, 'e8962e0b00'],
  ['mp_party_call', 0x460a2c, 'e8dfc50b00'],
  ['sp_current_store', 0x460ae8, '668b530a6689505a'],
  ['sp_max_store', 0x460af6, '668b4b0c66894852'],
  ['sp_bar_call', 0x460b2d, 'e87ebd0800'],
  ['sp_text_call', 0x460b55, 'e8562d0b00'],
  ['sp_party_call', 0x460bbc, 'e87fc40b00'],
  ['kill_opcode_dispatch', 0x460568, '66837b045a'],
  ['kill_corpse_mutate_call', 0x4605f8, 'e833e2faff'],
  ['kill_flag_set', 0x46061a, '810800020000'],
  ['player_dead_ui_call', 0x460d6e, 'e89d270d00'],
  ['player_killed_copy32', 0x460d7c, '8d7014b9080000008d7c2418f3a5'],
  ['player_killed_token_load', 0x460d8c, '668b7034'],
  ['player_killed_connect_always', 0x460e58, 'e893c60300'],
  ['badcast_prologue_log', 0x44abf1, 'e8aae51b00'],
  ['badcast_skill_lookup_call', 0x44ac09, 'e862000b00'],
  ['badcast_self_skill_copy_guard', 0x44ac2e, '6683bc24e601000000'],
  ['badcast_self_duration_slot', 0x44ac43, '8b8ac4010000'],
  ['badcast_hud_spell_clear_call', 0x44ac56, 'e875bf0e00'],
  ['badcast_hud_spell_store', 0x44ac6b, '8b8aac000000'],
  ['badcast_indirect_isbadreadptr', 0x44ac76, 'e8c5e30a00'],
  ['badcast_spawn_type_guard', 0x44acd7, '668b7f086685ff0f95c084c00f849b010000'],
  ['badcast_cause_guard', 0x44ad11, '33c0668b460e663d1a000f83'],
  ['badcast_distance_compare', 0x44add0, 'd81d3cea6600dfe0f6c401'],
  ['badcast_distance_message_call', 0x44adf1, 'e8ba750b00'],
  ['badcast_cause8_guard', 0x44ae08, '66837e0e08745b'],
  ['badcast_cast_cleanup_call', 0x44ae36, 'e8954bfcff'],
  ['badcast_art_cleanup_call', 0x44ae45, 'e8568afbff'],
  ['badcast_spawn_field34_clear', 0x44ae60, 'c744113400000000'],
  ['corpse_mutate_name_copy', 0x40e8be, '66837e0801578b7c241c0f95c183c103'],
  ['corpse_mutate_copy24', 0x40e8da, '6a188d565a5752ff15d0e26600'],
  ['corpse_mutate_art_call', 0x40e90f, 'ff15d4e16600'],
  ['corpse_mutate_state', 0x40e942, 'c686a005000003'],
  ['corpse_mutate_flags', 0x40e94f, 'c786f000000002020000'],
  ['kill_status_cleanup_call', 0x4054f3, 'e8c8a50000'],
  ['kill_status_art_classes', 0x405507, '83f8670f84e000000083f8690f84d700000083f86a0f84ce000000'],
  ['kill_status_group_pulse', 0x405538, 'c7820c1100000000803f'],
  ['conn_close_clear', 0x49da13, '33c0885e44885e45895e4cb9800000008d7e50f3ab'],
  ['conn_open_write', 0x49d4fe, '898650020000898e54020000'],
].map(([id, address, bytes]) => Object.freeze({ id, address, bytes })));

export const DIRECT_CALL_SPAN_IDS = Object.freeze([
  'damage_notify_472f50',
  'hp_update_460650',
  'mp_update_4608f0',
  'sp_update_460a80',
  'kill_corpse_460100',
  'player_killed_460d50',
  'badcast_44abe0',
  'damage_feedback_513190',
]);

export const DIRECT_CALL_SPECS = Object.freeze({
  damage_notify_472f50: Object.freeze({
    '513190': [0x472f9e],
  }),
  hp_update_460650: Object.freeze({
    '4ec770': [0x460711],
    '5137f0': [0x460738],
    '411cf0': [0x46079e],
    '4f1cb0': [0x46083a],
    '51cfe0': [0x4608a0],
    '51ced0': [0x4608d9],
  }),
  mp_update_4608f0: Object.freeze({
    '4ec810': [0x46099d],
    '513860': [0x4609c5],
    '51d010': [0x460a2c],
    '51ced0': [0x460a65],
  }),
  sp_update_460a80: Object.freeze({
    '4ec8b0': [0x460b2d],
    '5138b0': [0x460b55],
    '51d040': [0x460bbc],
    '51ced0': [0x460bf5],
  }),
  kill_corpse_460100: Object.freeze({
    '40fa80': [0x460166],
    '4f1e00': [0x4601ae],
    '5105c0': [0x4601cf],
    '4dae20': [0x460219],
    '4f1cb0': [0x460239],
    '406cb0': [0x460343],
    '4ad830': [0x46037d],
    '4fa150': [0x4603dd],
    '4fbbf0': [0x4603e7],
    '54e1c0': [0x460418],
    '519d40': [0x460433],
    '403050': [0x4604be],
    '411cf0': [0x46051b],
    '405460': [0x460563],
    '4ad3f0': [0x4605bb],
    '40e830': [0x4605f8],
  }),
  player_killed_460d50: Object.freeze({
    '533510': [0x460d6e],
    '4031f0': [0x460da3],
    '4ad830': [0x460de9],
    '4acb30': [0x460e0e],
    '409f20': [0x460e16],
    '49da90': [0x460e24],
    '49da00': [0x460e36],
    '49d4f0': [0x460e58],
    '49e160': [0x460e71],
  }),
  badcast_44abe0: Object.freeze({
    '6091a0': [0x44abf1, 0x44ad35, 0x44ae00, 0x44ae14, 0x44ae6f, 0x44ae7c],
    '4fac70': [0x44ac09],
    '536bd0': [0x44ac56],
    '4f9040': [0x44ac76],
    '4fb610': [0x44ad2c],
    '5023b0': [0x44ad69, 0x44adf1],
    '40f9d0': [0x44ae36],
    '4038a0': [0x44ae45],
  }),
  damage_feedback_513190: Object.freeze({
    '4e74a0': [0x51319d],
  }),
});

export const FRAME_SPECS = Object.freeze([
  Object.freeze({
    opcode: 0x012f,
    key: 'damage',
    name: 'NotifySpawnDamage',
    declaredLength: 0x0c,
    wireLength: 16,
    payloadLength: 8,
    handler: '472f50',
    dispatchRange: 'high',
  }),
  Object.freeze({
    opcode: 0x000f,
    key: 'hp',
    name: 'UpdateSpawnHp',
    declaredLength: 0x10,
    wireLength: 20,
    payloadLength: 12,
    handler: '460650',
    dispatchRange: 'early',
  }),
  Object.freeze({
    opcode: 0x0010,
    key: 'mp',
    name: 'UpdateSpawnMana',
    declaredLength: 0x0a,
    wireLength: 14,
    payloadLength: 6,
    handler: '4608f0',
    dispatchRange: 'early',
  }),
  Object.freeze({
    opcode: 0x0054,
    key: 'sp',
    name: 'UpdateSpawnStamina',
    declaredLength: 0x0a,
    wireLength: 14,
    payloadLength: 6,
    handler: '460a80',
    dispatchRange: 'low',
  }),
  Object.freeze({
    opcode: 0x0011,
    key: 'kill',
    name: 'KillSpawn',
    declaredLength: 0x10,
    wireLength: 20,
    payloadLength: 12,
    handler: '460100',
    dispatchRange: 'early',
  }),
  Object.freeze({
    opcode: 0x005a,
    key: 'corpse',
    name: 'ZoneSpawnToCorpse',
    declaredLength: 0x1e,
    wireLength: 34,
    payloadLength: 26,
    handler: '460100',
    dispatchRange: 'low',
  }),
  Object.freeze({
    opcode: 0x004d,
    key: 'playerKilled',
    name: 'PlayerKilled',
    declaredLength: 0x34,
    wireLength: 56,
    payloadLength: 48,
    handler: '460d50',
    dispatchRange: 'low',
  }),
  Object.freeze({
    opcode: 0x000d,
    key: 'badCast',
    name: 'BadCast',
    declaredLength: 0x0e,
    wireLength: 18,
    payloadLength: 10,
    handler: '44abe0',
    dispatchRange: 'early',
  }),
]);

export const ROUND_MAP = Object.freeze({
  damage: Object.freeze({ range: 'high', first: 0xf2, last: 0x1c4 }),
  hp: Object.freeze({ range: 'early', first: 0x0004, last: 0x001e }),
  mp: Object.freeze({ range: 'early', first: 0x0004, last: 0x001e }),
  sp: Object.freeze({ range: 'low', first: 0x002c, last: 0x00f0 }),
  kill: Object.freeze({ range: 'early', first: 0x0004, last: 0x001e }),
  corpse: Object.freeze({ range: 'low', first: 0x002c, last: 0x00f0 }),
  playerKilled: Object.freeze({ range: 'low', first: 0x002c, last: 0x00f0 }),
  badCast: Object.freeze({ range: 'early', first: 0x0004, last: 0x001e }),
});

export const SPECIAL_DISPATCH_SPECS = Object.freeze([
  Object.freeze({ opcode: 0x0023, target: 0x45c548 }),
  Object.freeze({ opcode: 0x00f1, target: 0x45e5e7 }),
  Object.freeze({ opcode: 0xa06c, target: 0x45f9b4 }),
]);
export const DEFAULT_DISPATCH_TARGET = 0x45fa32;

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E151-R01',
    grade: 'A/B',
    status: 'open',
    area: 'wire-to-record-bridge-and-transport',
    detail:
      '公共 wire 解析与 0x45c380.. 分派/八类消费已静态闭合，但原始入站队列到 0x482cba 0x1c record 的生产桥接、socket/队列并发、加密握手与真实投递仍开放；本轮模型从 E86 公共 wire 直接起算。',
  }),
  Object.freeze({
    id: 'E151-R02',
    grade: 'B',
    status: 'open',
    area: 'hud-class-pixels-font-animation-audio-callbacks',
    detail:
      'HUD 控件真实类名、像素坐标、字体、颜色、动画、音效、z-order 与 UI 回调运行态后果均未观测；本轮仅固定槽号、对象偏移、vtable 调用点与参数次序。',
  }),
  Object.freeze({
    id: 'E151-R03',
    grade: 'A/B',
    status: 'open',
    area: 'x87-numeric-boundaries',
    detail:
      'BadCast 3D 距离的 x87 FCOMP/FNSTSW 仅测 C0，NaN/unordered 进入分支；HP 目标比例使用 current×36 与 signed idiv，高 bit/溢出/近整数边界，以及 132.0f/131.0f metric 的真实 FPU 状态与渲染表达未动态验证。',
  }),
  Object.freeze({
    id: 'E151-R04',
    grade: 'A',
    status: 'open',
    area: 'dynamic-skill-message-and-vsprintf-stack',
    detail:
      '动态技能记录、错误文案、过滤器对象与 [0x839f14] BSS 内容未取得；5023b0 仅传三参却从后续栈槽读取 vsprintf 变参，真实格式串/参数残留与内存安全后果未执行。',
  }),
  Object.freeze({
    id: 'E151-R05',
    grade: 'B',
    status: 'open',
    area: 'invalid-pointer-unchecked-null-and-faults',
    detail:
      'IsBadReadPtr、519d40 及其他未完整判空/越界路径只按静态模型分支；非法指针、异常表、崩溃、局部损坏与客户端恢复行为未在隔离环境执行。',
  }),
  Object.freeze({
    id: 'E151-R06',
    grade: 'B',
    status: 'open',
    area: 'reconnect-dns-window-respawn-downstream',
    detail:
      '0x004d 的 32B 拷贝、u16 token、组清理、spawn 1..8000 重置与强制 49d4f0 已锚定，但域名解析/重连成功窗口、全部 spawn 清空后的立即重建、复活与 UI 后续未观测。',
  }),
  Object.freeze({
    id: 'E151-R07',
    grade: 'C',
    status: 'open',
    area: 'web-integration-runtime-and-production-equivalence',
    detail:
      'Web 端未接入任何 E151 模型；本轮不修改产品代码，也不支持 runtime/live/online/production-equivalence 或原版 1:1 声明。',
  }),
  Object.freeze({
    id: 'E151-R08',
    grade: 'A',
    status: 'open',
    area: 'unconsumed-wire-fields-and-corpse-string-bounds',
    detail:
      'Kill wire 的 argument3/transformed attacker kind/padding/attackerId 未被 460100 消费；corpse name 从 wire+0xa 读首字节后最多拷 24B 的字符串终止/越界与高 bit 负值格式化仍依赖实际输入。',
  }),
  Object.freeze({
    id: 'E151-R09',
    grade: 'B',
    status: 'open',
    area: 'live-party-hud-localization-state',
    detail:
      'self+9c74/9e78/9c78 的 8 槽 party 映射、HUD target/party/SP fields 与消息模式 [0x83b99c]+0xa4 的实机对象图未采样；模型只用显式合成状态固定分支。',
  }),
  Object.freeze({
    id: 'E151-R10',
    grade: 'B',
    status: 'open',
    area: 'kill-status-art-and-badcast-cleanup-downstream',
    detail:
      '405460 的 art/group 分支、4038a0 的 0x71..0xca jump-table cleanup、4303f0 十槽匹配后的 430520 与 42f990/40dd90 下游状态只闭合到静态调用与字段写入，实际动画/资源释放副作用未观测。',
  }),
]);

export const FINDINGS = Object.freeze([
  Object.freeze({
    id: 'E151-F01',
    title: '公共 wire 头与三段分派',
    statement:
      '八类帧共享 magic=0xb38c、declared u16、opcode u16、timecode u16、payload@+8 与 wireLen=declared+4；early/low/high 分别覆盖 0x0004..0x001e、0x002c..0x00f0、0x00f2..0x01c4，另有 0x23/0xf1/0xa06c 三个直达 special 与 0x45fa32 默认尾。',
  }),
  Object.freeze({
    id: 'E151-F02',
    title: '伤害反馈双区间排序',
    statement:
      '0x012f 将 payload 两对 u16 送入 HUD+0x110 反馈控件；+54/+58 对始终覆盖，+4c/+50 对仅对非零参数覆盖；两对都非零时以无符号比较排序并输出 min(+54,+58)-max, min(+4c,+50)-max。',
  }),
  Object.freeze({
    id: 'E151-F03',
    title: 'HP/MP/SP 双层消费',
    statement:
      '0x000f/0x0010/0x0054 拒绝 1..8000 外 ID、spawn 类型 0 与坏指针；self 写 +54/+4c、+58/+50、+5a/+52 并更新 self bar/text，HP 对所有有效 victim 写 spawn +198/+19c，target 计算整数比例，party 命中才提交。',
  }),
  Object.freeze({
    id: 'E151-F04',
    title: 'HP 目标百分比与 kind 映射',
    statement:
      '411cf0 仅在 raw kind 0x64..0x6e/0x70 映射为 8，0x6f 保留；当前目标映射 kind=8 且 spawn+e4∈{7,8,9} 时取 -1，否则 max=0 取 100，非零按 current*36/max 做 signed idiv。',
  }),
  Object.freeze({
    id: 'E151-F05',
    title: 'Kill/Corpse 共享 handler',
    statement:
      '0x0011 与 0x005a 共用 0x460100；先清 cast slots、目标/自身死亡 UI，再执行 raw kind/type8/kind∈{1,3,4}/f0&0x200 门控，最后 405460、可选 corpse group enqueue 与 40e830，并置 spawn+f0|=0x200。',
  }),
  Object.freeze({
    id: 'E151-F06',
    title: '死亡 UI 与前目标清理',
    statement:
      'victim 命中当前目标时清 self+4、target bar、HUD dc/118/15c 与 4f1cb0(0,100)；self 死亡通过五重门触发 4fa150(0x78,0x14,0,500,0,0)，并始终调 4fbbf0(0x343)，随后按 HUD 句柄触发 54e1c0 与 519d40(1)。',
  }),
  Object.freeze({
    id: 'E151-F07',
    title: 'PlayerKilled 精确载荷与强制重连',
    statement:
      '0x004d 从 wire+0x14 复制 32B 到局部并读 wire+0x34 u16；依次触发死亡 UI、group 3 槽处理、4acb30 全组重置、409f20 spawn 1..8000 清空，再依 conn+44 决定是否 49da00，最后无论 flag 都调 49d4f0，成功再 49e160。',
  }),
  Object.freeze({
    id: 'E151-F08',
    title: 'BadCast 先技能解析后守卫',
    statement:
      '0x000d 先查技能；命中后且 SpawnId==localPlayer 时，在任何 spawn 校验前可触发 536bd0(100) 与 4f9040(SpellId)；随后才执行 IsBadReadPtr(0xb70)、ID 1..8000、spawn 指针与 raw kind 排除。',
  }),
  Object.freeze({
    id: 'E151-F09',
    title: 'BadCast Cause 与距离消息',
    statement:
      'Cause<0x1a 生成 errorID=0x94+Cause；self 直接调用 5023b0(SpawnId,TargetId,errorID)，非 self 仅 Cause=4 且 3D 距离 <2000.0f（或 unordered）发送 0x98；Cause>=0x1a 仅 strange log；Cause=8 跳过 cleanup，其余均调 40f9d0/4038a0 并清 spawn+34。',
  }),
  Object.freeze({
    id: 'E151-F10',
    title: 'Cast cleanup 与 art cleanup',
    statement:
      '40f9d0 委托 4303f0 扫描 10 槽 stride 0x48，优先三元组 (SpellId,TimeId,1)，失败回退 (SpellId,1,TimeId)；4038a0 复核 spawn/type/5b0 并按 art class jump table 清理，调用方仍无条件清 spawn+34。',
  }),
  Object.freeze({
    id: 'E151-F11',
    title: '消息模式过滤与栈风险',
    statement:
      '5023b0 的过滤模式 0 全放行、1 仅自身、2 自身或 party 8 槽、3 仅允许首参为 0 并降级 mode=0；4fb670 取错误文本索引、4fb610 取格式串，但 handler 的 vsprintf 变参来自未提供的后续栈槽。',
  }),
  Object.freeze({
    id: 'E151-F12',
    title: '严格静态闭环边界',
    statement:
      '本轮仅读取冻结输入与 canonical PE，动态模型和黄金夹具均在 Node 中确定性运行；产物固定 staticOnly=true/runtimeClaim=false、B-partial，并保留 R01..R10 全部 open 残余。',
  }),
]);

export const CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E151-C01',
    topic: 'high dispatch 上界',
    detail:
      'high 分支为 opcode-0xf2 后比较 <=0xd2，覆盖 0xf2..0x1c4（211 项）；不是 0xf2..0x1c2。',
  }),
  Object.freeze({
    id: 'E151-C02',
    topic: 'BadCast 6091a0 调用次数',
    detail:
      '0x44abe0 内直接 CALL 0x6091a0 共 6 处：44abf1/44ad35/44ae00/44ae14/44ae6f/44ae7c；44ae00 属 Cause>=0x1a strange log，不能漏掉。',
  }),
  Object.freeze({
    id: 'E151-C03',
    topic: 'BadCast 技能副本字段偏移',
    detail:
      '44ac2e 对局部 0xb70 技能副本读取 [esp+0x1e6]，相对 lea [esp+0x14] 的基址是 +0x1d2，不是 +0x1d6。',
  }),
  Object.freeze({
    id: 'E151-C04',
    topic: '伤害两对参数次序',
    detail:
      '472f50 先把 wire+c/+e 写 +54/+58，再把 wire+8/+a 传 513190；四值格式次序固定为先 min/max(+54,+58)，后 min/max(+4c,+50)。',
  }),
  Object.freeze({
    id: 'E151-C05',
    topic: '伤害零参数不清零',
    detail:
      '513190 只在参数非零时写 +4c/+50；+54/+58 总是用本帧 wire+c/+e 覆盖，所以两段模式还受前态低对影响。',
  }),
  Object.freeze({
    id: 'E151-C06',
    topic: 'HP/MP/SP 写回不对称',
    detail:
      'HP 无论 self/peer 都写 spawn+198/+19c；MP/SP 只写 self +58/+50/+5a/+52、bar/text 与命中 party，不写 peer spawn 资源字段。',
  }),
  Object.freeze({
    id: 'E151-C07',
    topic: '0x6f 不映射为 8',
    detail:
      '411cf0 将 0x64..0x6e 与 0x70 映射成 8，0x6f 保留 0x6f；4607a3 的 e4∈{7,8,9} 特判检查的是映射结果 EAX==8，因此上述映射到 8 的 raw kind 同样进入该分支。',
  }),
  Object.freeze({
    id: 'E151-C08',
    topic: 'Kill wire 字段未被消费',
    detail:
      '460100 只读 victimId、opcode 与 corpse name@wire+a；E128 builder 写入的 transformed kind/padding/attackerId 不在该客户端 handler 读取集合内。',
  }),
  Object.freeze({
    id: 'E151-C09',
    topic: 'corpse name 不是 payload@+0',
    detail:
      'corpse 分支以 wire+0xa（payload+2）作为 40e830 name 指针；不是 wire+8。',
  }),
  Object.freeze({
    id: 'E151-C10',
    topic: 'Cause=8 跳过 cleanup',
    detail:
      'Cause=8 走 44ae6a 日志后直接返回，不调用 40f9d0/4038a0，也不清 spawn+34；Cause>=0x1a 只跳过消息，走普通 cleanup。',
  }),
  Object.freeze({
    id: 'E151-C11',
    topic: 'BadCast 距离比较与 NaN',
    detail:
      '距离阈值是 2000.0f；x87 FCOMP+FNSTSW 后仅 test C0，所以 <2000 或 unordered 进入消息，=2000/>2000 不进入。',
  }),
  Object.freeze({
    id: 'E151-C12',
    topic: 'PlayerKilled 始终重连调用',
    detail:
      'conn+44 只决定是否先 49da00 关闭；之后无论 flag 都为 49d4f0(hostConfig,0x468,0)，成功再 49e160。',
  }),
  Object.freeze({
    id: 'E151-C13',
    topic: '消息模式 3 的首参语义',
    detail:
      '5023b0 mode=3 在首参非零时直接丢弃；首参为 0 时把 mode 归一为 0 并放行，并非“丢弃非零 TargetId”的宽泛表述。',
  }),
  Object.freeze({
    id: 'E151-C14',
    topic: 'direct E8 扫描不能裸扫整段',
    detail:
      '46d... 等数据/立即数可含 0xe8；本轮对 8 个 handler span 做线性 ModRM/立即数指令解码并核验 exact boundary 与 0 无效指令，再收集 rel32 CALL。',
  }),
  Object.freeze({
    id: 'E151-C15',
    topic: 'HP 目标比例乘数',
    detail:
      '4607fe..46081b 的最大值非零路径对 current 执行两次 ×3、一次 ×4，即 current×36，再 cdq/idiv max；不是 ×100，max=0 仍返回 100。',
  }),
  Object.freeze({
    id: 'E151-C16',
    topic: '死亡状态最终 f0 值',
    detail:
      '40e830 成功路径直接覆盖 spawn+f0 为 0x202，随后 46061a 再 OR 0x200，因此最终值固定为 0x202；既有低 bit 不会被保留。',
  }),
]);

export const ACCEPTANCE_TARGETS = Object.freeze([
  '核验 20 个冻结输入逐字节身份、前序摘要及 staticOnly/runtimeClaim 边界。',
  '核验 PE32/i386 头、五 section 原尺寸/哈希、entry point 与 image base。',
  '核验全部 60 个 span、7 个表、89 个 byte anchors 与 8 个 dispatch 映射。',
  '对 8 个 handler span 完整线性解码并精确匹配所有 direct CALL 集合及间接调用。',
  '回放公共帧头、declared+4、截断/尾随/魔数/未知 opcode 负例与 8 个 E128 builder 帧。',
  '回放伤害反馈两对排序、零参数持久与四值/两值格式。',
  '回放 HP/MP/SP self/peer/target/party/ID/type 边界与 HP kind/percent 语义。',
  '回放 kill/corpse k/type8/kind/0x200/target/self-death/corpse-name/group 分支。',
  '回放 player-killed 32B+u16 偏移、group/spawn reset 与 flag-dependent 关闭/强制重连。',
  '回放 BadCast 查找顺序、self 早动作、Cause/errorID/distance/NaN、cleanup/fallback 与消息过滤，并完成严格五文件双写回读。',
]);

export const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  'Web 解析只接受 magic=0xb38c 且 buffer 长度严格等于 declared+4 的已解析八类帧，保留 timecode 与 raw payload。',
  '不得将普通 header 解析写成 0x1c record 生产桥接闭环；该桥接维持 E151-R01。',
  '伤害反馈先无条件更新高对 +54/+58，再仅以非零参数更新低对 +4c/+50；四值时固定高对在前。',
  '每对内部按无符号次序排序；格式化值保留 signed32 含义，不能以普通 JS Number 重排高 bit 输入。',
  'HP 的 current/max 为 u32，MP/SP 为 u16；拒绝 ID 0 与 >8000、spawn 类型 0 或坏指针。',
  'HP self 与 peer 均写 spawn 资源表；MP/SP 不得错误写 peer spawn 资源，party 未命中不得 commit。',
  '411cf0 保留 0x6f 特例；mapped kind=8 且 spawn+e4={7,8,9} 取 -1；HP 比例固定 current×36/max，保留 max=0=>100 与 signed idiv 边界告警。',
  'kill/corpse 先完成 target 与 death UI 分支，再执行 kind/type8/f0&0x200 门控；重复包仍可能重放 UI 但不得重复 corpse mutate。',
  'corpse name 必须从 wire+0xa 读取并向 40e830 传递；不得读取未消费的 transformed kind/attackerId 作为客户端结果。',
  'Cause=8 跳过 cleanup；Cause>=0x1a 仅跳过消息但仍走 cleanup；清 spawn+34 不作为可绕过的可选步骤。',
  '40f9d0 匹配顺序固定为先 (SpellId,TimeId,1)，再 fallback (SpellId,1,TimeId)，10 槽 stride 0x48。',
  'PlayerKilled 精确使用 wire+0x14..0x33 与 wire+0x34 u16；关闭 flag 不阻止后续 49d4f0，重连失败不得伪报成功。',
  'BadCast self 提前动作发生在 IsBadReadPtr/ID/type 守卫之前；重实现需在保留顺序的同时补足 Web 安全边界。',
  'BadCast 距离使用 3D 欧氏距离 2000.0f；模型显式保留 NaN/unordered 进入分支，不把比较改写成普通 !(d<2000)。',
  '消息过滤保留 mode 0/1/2/3 行为与 party 8 槽；不得把未观测 BSS 文本或 vsprintf 栈参数硬编码为原版文案。',
  '产物必须保持 B-partial、staticOnly=true、runtimeClaim=false；不修改产品、共享台账、既有证据或 Git，不宣称 Web/runtime 等价。',
]);

export const ROUTE_PROPOSALS = Object.freeze([
  Object.freeze({
    routeId: 'RR-06',
    unitIds: null,
    currentStatus: STATUS,
    proposedStatus: STATUS,
    reason:
      '战斗状态/反馈消费链已有 8 类 opcode 的字节级分支与模型；真实 HUD/party/技能数据、输入时序与下游效果仍开放。',
  }),
  Object.freeze({
    routeId: 'RR-07',
    unitIds: null,
    currentStatus: STATUS,
    proposedStatus: STATUS,
    reason:
      '伤害/HP/MP/SP 与标记 cleanup 已锚定到 HUD/spawn 字段；资源表现、动画/音效、字体像素与实际场景后果未观测。',
  }),
  Object.freeze({
    routeId: 'RR-16',
    unitIds: null,
    currentStatus: STATUS,
    proposedStatus: STATUS,
    reason:
      '八类公共 wire 帧、dispatch/handler 与有限残留字段已闭合；原始 0x1c record 生产桥、投递、动态消息表与在线抓包仍 blocked。',
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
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
  syntheticModelExecution: true,
  productCodeModified: false,
  sharedRoutesModified: false,
  sharedScorecardModified: false,
  originalAssetsModified: false,
  gitMutated: false,
  githubMutated: false,
  note:
    '只读核验 canonical client PE32 与 20 个冻结依赖，并仅运行 Node 确定性静态模型/黄金夹具；未执行原版二进制，未联网/SSH/DB/VM/GUI/服务，未抓包/注入/写产品，未修改共享台账或 Git。',
});

export const COMMON_FRAME = Object.freeze({
  magic: 0xb38c,
  headerBytes: 8,
  magicOffset: 0,
  declaredLengthOffset: 2,
  opcodeOffset: 4,
  timecodeOffset: 6,
  payloadOffset: 8,
  wireLengthRule: 'declaredLength+4',
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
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

function filePin(buffer) {
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function pathContains(parent, child) {
  const relative = path.relative(parent, child);
  return (
    relative === ''
    || (!relative.startsWith('..') && !path.isAbsolute(relative))
  );
}

function resolveRepositoryFile(relativePath, label) {
  const absolute = path.resolve(repoRoot, ...relativePath.split('/'));
  if (!pathContains(repoRoot, absolute)) {
    throw new Error(`${label} escapes repository root: ${relativePath}`);
  }
  const stat = fs.lstatSync(absolute);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`${label} is not a regular non-link file: ${relativePath}`);
  }
  const real = fs.realpathSync.native(absolute);
  const realRoot = fs.realpathSync.native(repoRoot);
  if (!pathContains(realRoot, real)) {
    throw new Error(`${label} resolves outside repository root: ${relativePath}`);
  }
  return absolute;
}

export function parseClientPe(buffer, assertFn = () => {}) {
  assertFn(buffer.length >= 0x40, 'client size');
  assertFn(buffer.readUInt16LE(0) === 0x5a4d, 'client MZ header');
  const peOffset = buffer.readUInt32LE(0x3c);
  assertFn(
    buffer.subarray(peOffset, peOffset + 4).toString('latin1') === 'PE\0\0',
    'client PE signature',
  );
  const coffOffset = peOffset + 4;
  const machine = buffer.readUInt16LE(coffOffset);
  const sectionCount = buffer.readUInt16LE(coffOffset + 2);
  const optionalHeaderSize = buffer.readUInt16LE(coffOffset + 16);
  const optionalOffset = coffOffset + 20;
  const optionalMagic = buffer.readUInt16LE(optionalOffset);
  const entryPointRva = buffer.readUInt32LE(optionalOffset + 16);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  assertFn(machine === 0x014c, 'client i386 machine');
  assertFn(optionalMagic === 0x10b, 'client PE32 optional magic');
  assertFn(imageBase === 0x00400000, 'client image base');
  assertFn(sectionCount === 5, 'client section count');
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = optionalOffset + optionalHeaderSize + index * 40;
    sections.push({
      name: buffer
        .subarray(offset, offset + 8)
        .toString('latin1')
        .replace(/\0+$/, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  function virtualToFileOffset(address) {
    const rva = (address >>> 0) - imageBase;
    const section = sections.find(
      (candidate) =>
        rva >= candidate.virtualAddress
        && rva
          < candidate.virtualAddress
            + Math.max(candidate.virtualSize, candidate.rawSize),
    );
    return section
      ? section.rawOffset + rva - section.virtualAddress
      : -1;
  }
  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    if (offset < 0 || offset + size > buffer.length) {
      throw new Error(
        `client virtual range out of bounds: ${hex(address)} + ${size}`,
      );
    }
    return buffer.subarray(offset, offset + size);
  }
  return {
    buffer,
    peOffset,
    machine,
    sectionCount,
    optionalMagic,
    entryPointRva,
    entryPoint: (imageBase + entryPointRva) >>> 0,
    imageBase,
    sections,
    virtualToFileOffset,
    readVirtual,
  };
}

function signed8(value) {
  return value & 0x80 ? value - 0x100 : value;
}

function signed32(value) {
  return value | 0;
}

function parseModRmLength(buffer, start) {
  let cursor = start;
  const modrmByte = buffer[cursor];
  cursor += 1;
  const mod = modrmByte >> 6;
  const regField = (modrmByte >> 3) & 7;
  const rmField = modrmByte & 7;
  if (mod === 3) {
    return { cursor, modrmByte, mod, regField, rmField };
  }
  if (rmField === 4) {
    const sib = buffer[cursor];
    cursor += 1;
    const sibBase = sib & 7;
    if (mod === 0 && sibBase === 5) cursor += 4;
  } else if (mod === 0 && rmField === 5) {
    cursor += 4;
  }
  if (mod === 1) cursor += 1;
  else if (mod === 2) cursor += 4;
  return { cursor, modrmByte, mod, regField, rmField };
}

export function decodeX86Instruction(buffer, position) {
  const start = position;
  let cursor = position;
  let operandSize = 4;
  let addressSize = 4;
  while (true) {
    const byte = buffer[cursor];
    if (byte === 0x66) {
      operandSize = 2;
      cursor += 1;
    } else if (byte === 0x67) {
      addressSize = 2;
      cursor += 1;
    } else if (
      byte === 0xf2
      || byte === 0xf3
      || byte === 0xf0
      || [0x26, 0x2e, 0x36, 0x3e, 0x64, 0x65].includes(byte)
    ) {
      cursor += 1;
    } else {
      break;
    }
  }
  const opcode = buffer[cursor];
  cursor += 1;
  let opcode2 = null;
  let mnemonic = '';
  let controlFlow = null;
  let directTarget = null;
  let modrm = null;
  let valid = true;

  const takeModRm = (immediateSize = 0) => {
    modrm = parseModRmLength(buffer, cursor);
    cursor = modrm.cursor + immediateSize;
    return modrm;
  };
  const takeRelative = (size, name, flow) => {
    const relative =
      size === 1 ? signed8(buffer[cursor]) : buffer.readInt32LE(cursor);
    cursor += size;
    directTarget = ((start + (cursor - start) + relative) >>> 0);
    mnemonic = name;
    controlFlow = flow;
  };

  if (opcode === 0x0f) {
    opcode2 = buffer[cursor];
    cursor += 1;
    if (opcode2 >= 0x80 && opcode2 <= 0x8f) {
      takeRelative(4, 'jcc32', 'conditional');
    } else if (
      [0x05, 0x06, 0x08, 0x09, 0x0b, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x77, 0xaa]
        .includes(opcode2)
      || opcode2 === 0xa2
    ) {
      mnemonic = 'system';
    } else if (
      [0x70, 0x71, 0x72, 0x73].includes(opcode2)
    ) {
      takeModRm(1);
      mnemonic = 'mmx-shift';
    } else if ([0xba].includes(opcode2)) {
      takeModRm(1);
      mnemonic = 'bt-group';
    } else if ([0xc2, 0xc4, 0xc5, 0xc6].includes(opcode2)) {
      takeModRm([0xc2, 0xc6].includes(opcode2) ? 1 : 0);
      mnemonic = 'sse';
    } else {
      takeModRm(0);
      mnemonic = 'two-byte';
    }
  } else if (opcode <= 0x3f && (opcode & 7) < 4) {
    takeModRm(0);
    mnemonic = 'alu';
  } else if (
    [0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)
  ) {
    cursor += 1;
    mnemonic = 'alu-acc8';
  } else if (
    [0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)
  ) {
    cursor += operandSize;
    mnemonic = 'alu-acc';
  } else if (opcode >= 0x40 && opcode <= 0x5f) {
    mnemonic = opcode < 0x50 ? 'inc-dec' : 'push-pop';
  } else if (opcode === 0x60 || opcode === 0x61) {
    mnemonic = opcode === 0x60 ? 'pushad' : 'popad';
  } else if (opcode === 0x62 || opcode === 0x63) {
    takeModRm(0);
    mnemonic = 'bound-or-arpl';
  } else if (opcode === 0x68) {
    cursor += operandSize;
    mnemonic = 'push';
  } else if (opcode === 0x69 || opcode === 0x6b) {
    takeModRm(opcode === 0x69 ? operandSize : 1);
    mnemonic = 'imul';
  } else if (opcode === 0x6a) {
    cursor += 1;
    mnemonic = 'push';
  } else if (opcode >= 0x70 && opcode <= 0x7f) {
    takeRelative(1, 'jcc8', 'conditional');
  } else if (opcode === 0x80) {
    takeModRm(1);
    mnemonic = 'group1';
  } else if (opcode === 0x81) {
    takeModRm(operandSize);
    mnemonic = 'group1';
  } else if (opcode === 0x83) {
    takeModRm(1);
    mnemonic = 'group1';
  } else if (opcode >= 0x84 && opcode <= 0x8f) {
    takeModRm(0);
    mnemonic = opcode === 0x8d ? 'lea' : 'mov-test-xchg';
  } else if (opcode >= 0x90 && opcode <= 0x9f) {
    mnemonic = 'misc';
  } else if (opcode >= 0xa0 && opcode <= 0xa3) {
    cursor += addressSize;
    mnemonic = 'mov-absolute';
  } else if (
    (opcode >= 0xa4 && opcode <= 0xa7)
    || (opcode >= 0xaa && opcode <= 0xaf)
  ) {
    mnemonic = 'string';
  } else if (opcode === 0xa8) {
    cursor += 1;
    mnemonic = 'test-acc8';
  } else if (opcode === 0xa9) {
    cursor += operandSize;
    mnemonic = 'test-acc';
  } else if (opcode >= 0xb0 && opcode <= 0xb7) {
    cursor += 1;
    mnemonic = 'mov-reg8';
  } else if (opcode >= 0xb8 && opcode <= 0xbf) {
    cursor += operandSize;
    mnemonic = 'mov-reg';
  } else if (opcode === 0xc0 || opcode === 0xc1) {
    takeModRm(1);
    mnemonic = 'shift-imm';
  } else if (opcode === 0xc2 || opcode === 0xca) {
    cursor += 2;
    mnemonic = 'ret';
    controlFlow = 'return';
  } else if (opcode === 0xc3 || opcode === 0xcb) {
    mnemonic = 'ret';
    controlFlow = 'return';
  } else if (opcode === 0xc4 || opcode === 0xc5) {
    takeModRm(0);
    mnemonic = 'les-lds';
  } else if (opcode === 0xc6) {
    takeModRm(1);
    mnemonic = 'mov-imm';
  } else if (opcode === 0xc7) {
    takeModRm(operandSize);
    mnemonic = 'mov-imm';
  } else if (opcode === 0xc8) {
    cursor += 3;
    mnemonic = 'enter';
  } else if (opcode === 0xc9) {
    mnemonic = 'leave';
  } else if (opcode === 0xcc) {
    mnemonic = 'int3';
  } else if (opcode === 0xcd) {
    cursor += 1;
    mnemonic = 'int';
  } else if (opcode === 0xce || opcode === 0xcf) {
    mnemonic = 'interrupt';
    controlFlow = 'return';
  } else if (opcode >= 0xd0 && opcode <= 0xd3) {
    takeModRm(0);
    mnemonic = 'shift';
  } else if (opcode === 0xd4 || opcode === 0xd5) {
    cursor += 1;
    mnemonic = 'bcd';
  } else if (opcode === 0xd6 || opcode === 0xd7) {
    mnemonic = 'misc';
  } else if (opcode >= 0xd8 && opcode <= 0xdf) {
    takeModRm(0);
    mnemonic = 'x87';
  } else if (opcode >= 0xe0 && opcode <= 0xe3) {
    takeRelative(1, 'loop-jcxz', 'conditional');
  } else if (opcode >= 0xe4 && opcode <= 0xe7) {
    cursor += 1;
    mnemonic = 'port-io';
  } else if (opcode === 0xe8) {
    const relative = buffer.readInt32LE(cursor);
    cursor += 4;
    directTarget = ((start + (cursor - start) + relative) >>> 0);
    mnemonic = 'call';
    controlFlow = 'direct-call';
  } else if (opcode === 0xe9) {
    takeRelative(4, 'jmp32', 'unconditional');
  } else if (opcode === 0xea) {
    cursor += 6;
    mnemonic = 'jmp-far';
    controlFlow = 'unconditional';
  } else if (opcode === 0xeb) {
    takeRelative(1, 'jmp8', 'unconditional');
  } else if (opcode >= 0xec && opcode <= 0xef) {
    mnemonic = 'port-io';
  } else if (
    [0xf1, 0xf4, 0xf5, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd].includes(opcode)
  ) {
    mnemonic = 'flag-or-halt';
  } else if (opcode === 0xf6 || opcode === 0xf7) {
    const immediateSize = opcode === 0xf6 ? 1 : operandSize;
    const parsed = parseModRmLength(buffer, cursor);
    cursor = parsed.cursor;
    if (parsed.regField <= 1) cursor += immediateSize;
    modrm = parsed;
    mnemonic = 'unary-group';
  } else if (opcode === 0xfe || opcode === 0xff) {
    takeModRm(0);
    mnemonic =
      opcode === 0xfe
        ? 'inc-dec8'
        : [2, 3].includes(modrm.regField)
          ? 'indirect-call'
          : modrm.regField === 4
            ? 'indirect-jump'
            : 'group5';
    if ([2, 3].includes(modrm.regField)) controlFlow = 'indirect-call';
    else if (modrm.regField === 4) controlFlow = 'indirect-jump';
  } else {
    valid = false;
    mnemonic = 'undefined';
  }

  const length = cursor - start;
  return {
    start,
    length,
    opcode,
    opcode2,
    mnemonic,
    controlFlow,
    directTarget,
    modrm,
    operandSize,
    addressSize,
    valid,
  };
}

export function decodeBinarySpan(pe, address, size) {
  const fileOffset = pe.virtualToFileOffset(address);
  if (fileOffset < 0) {
    throw new Error(`unmapped client span: ${hex(address)}`);
  }
  let cursor = fileOffset;
  const end = fileOffset + size;
  const instructions = [];
  let invalidCount = 0;
  while (cursor < end) {
    if (cursor + 1 > pe.buffer.length) {
      throw new Error(`client span exceeds file: ${hex(address)}`);
    }
    const instruction = decodeX86Instruction(pe.buffer, cursor);
    if (instruction.length <= 0) {
      throw new Error(`zero-length instruction at ${hex(address + cursor - fileOffset)}`);
    }
    if (!instruction.valid) invalidCount += 1;
    instruction.address = (pe.imageBase + cursor) >>> 0;
    if (instruction.directTarget !== null) {
      instruction.directTarget = (pe.imageBase + instruction.directTarget) >>> 0;
    }
    instructions.push(instruction);
    cursor += instruction.length;
  }
  return {
    address,
    size,
    exactBoundary: cursor === end,
    invalidCount,
    instructionCount: instructions.length,
    instructions,
  };
}

export function decodeCallTargets(pe, span) {
  const decoded = decodeBinarySpan(pe, span.address, span.size);
  const direct = [];
  const indirect = [];
  for (const instruction of decoded.instructions) {
    if (instruction.controlFlow === 'direct-call') {
      direct.push({
        caller: hex(instruction.address),
        target: hex(instruction.directTarget),
      });
    } else if (instruction.controlFlow === 'indirect-call') {
      indirect.push({
        caller: hex(instruction.address),
        bytes: pe
          .readVirtual(instruction.address, instruction.length)
          .toString('hex'),
      });
    }
  }
  return { decoded, direct, indirect };
}

export function parseCombatFrame(buffer, { strict = true } = {}) {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('frame must be a Buffer');
  }
  if (buffer.length < COMMON_FRAME.headerBytes) {
    throw new Error('frame shorter than 8-byte common header');
  }
  const magic = buffer.readUInt16LE(0);
  const declaredLength = buffer.readUInt16LE(2);
  const opcode = buffer.readUInt16LE(4);
  const timecode = buffer.readUInt16LE(6);
  const wireLength = declaredLength + 4;
  const spec = FRAME_SPECS.find((entry) => entry.opcode === opcode);
  if (magic !== COMMON_FRAME.magic) {
    throw new Error(`frame magic mismatch: ${hex(magic, 4)}`);
  }
  if (!spec) {
    throw new Error(`unsupported combat-feedback opcode: ${hex(opcode, 4)}`);
  }
  if (strict && buffer.length !== wireLength) {
    throw new Error(
      `frame wire length mismatch: actual=${buffer.length} declared+4=${wireLength}`,
    );
  }
  if (strict && wireLength !== spec.wireLength) {
    throw new Error(
      `frame declared length mismatch for ${spec.key}: expected=${spec.wireLength} actual=${wireLength}`,
    );
  }
  return {
    magic: hex(magic, 4),
    declaredLength,
    wireLength,
    opcode,
    opcodeHex: hex(opcode, 4),
    timecode,
    spec: spec.key,
    name: spec.name,
    payload: buffer.subarray(COMMON_FRAME.payloadOffset),
    payloadHex: buffer
      .subarray(COMMON_FRAME.payloadOffset)
      .toString('hex'),
  };
}

export function createRecorder() {
  const assertions = [];
  const ids = new Set();
  const record = (area, id, statement, passed, details = null) => {
    if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
    ids.add(id);
    assertions.push({
      area,
      id,
      statement,
      passed: Boolean(passed),
      ...(details === null ? {} : { details }),
    });
  };
  const equal = (area, id, statement, actual, expected) => {
    const pass = isDeepStrictEqual(actual, expected);
    record(area, id, statement, pass, pass ? null : { actual, expected });
    return pass;
  };
  const truthy = (area, id, statement, actual, details = null) => {
    const pass = Boolean(actual);
    record(area, id, statement, pass, pass ? null : details ?? { actual });
    return pass;
  };
  const summary = () => ({
    total: assertions.length,
    passed: assertions.filter((entry) => entry.passed).length,
    failed: assertions.filter((entry) => !entry.passed).length,
    uniqueIds: ids.size,
    failedIds: assertions
      .filter((entry) => !entry.passed)
      .map((entry) => entry.id),
  });
  return { assertions, record, equal, truthy, summary };
}

export function buildDamageFrame(fields, timecode = 0x1234) {
  if (!Array.isArray(fields) || fields.length !== 4) {
    throw new Error('damage fields must contain four u16 values');
  }
  const wire = Buffer.alloc(16);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x0c, 2);
  wire.writeUInt16LE(0x012f, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  fields.forEach((value, index) => {
    wire.writeUInt16LE(value & 0xffff, 8 + index * 2);
  });
  return wire;
}

export function buildHpFrame(
  {
    spawnId,
    current,
    max,
    padding = 0,
    timecode = 0x1234,
  },
) {
  const wire = Buffer.alloc(20);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x10, 2);
  wire.writeUInt16LE(0x000f, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(spawnId & 0xffff, 8);
  wire.writeUInt16LE(padding & 0xffff, 10);
  wire.writeUInt32LE(current >>> 0, 12);
  wire.writeUInt32LE(max >>> 0, 16);
  return wire;
}

export function buildPackedResourceFrame(
  {
    opcode,
    spawnId,
    current,
    max,
    timecode = 0x1234,
  },
) {
  if (![0x0010, 0x0054].includes(opcode)) {
    throw new Error('packed resource opcode must be 0x0010 or 0x0054');
  }
  const wire = Buffer.alloc(14);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x0a, 2);
  wire.writeUInt16LE(opcode, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(spawnId & 0xffff, 8);
  wire.writeUInt16LE(current & 0xffff, 10);
  wire.writeUInt16LE(max & 0xffff, 12);
  return wire;
}

export function buildKillFrame(
  {
    victimId,
    argument3,
    transformedAttackerKind,
    padding = 0,
    attackerId,
    timecode = 0x1234,
  },
) {
  const wire = Buffer.alloc(20);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x10, 2);
  wire.writeUInt16LE(0x0011, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(victimId & 0xffff, 8);
  wire.writeUInt16LE(argument3 & 0xffff, 10);
  wire.writeInt16LE(transformedAttackerKind, 12);
  wire.writeUInt16LE(padding & 0xffff, 14);
  wire.writeUInt32LE(attackerId >>> 0, 16);
  return wire;
}

export function transformedAttackerKind(rawKind) {
  const signed16 = (rawKind & 0xffff) << 16 >> 16;
  return signed16 >> 1;
}

export function buildCorpseFrame(payload26, timecode = 0x1234) {
  if (!Buffer.isBuffer(payload26) || payload26.length !== 26) {
    throw new Error('corpse payload must be a 26-byte Buffer');
  }
  const wire = Buffer.alloc(34, 0xaa);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x1e, 2);
  wire.writeUInt16LE(0x005a, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  payload26.copy(wire, 8);
  return wire;
}

export function buildPlayerKilledFrame(payload48, timecode = 0x1234) {
  if (!Buffer.isBuffer(payload48) || payload48.length !== 48) {
    throw new Error('player-killed payload must be a 48-byte Buffer');
  }
  const wire = Buffer.alloc(56, 0xaa);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x34, 2);
  wire.writeUInt16LE(0x004d, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  payload48.copy(wire, COMMON_FRAME.payloadOffset);
  return wire;
}

export function buildBadCastFrame(payload10, timecode = 0x1234) {
  if (!Buffer.isBuffer(payload10) || payload10.length !== 10) {
    throw new Error('bad-cast payload must be a 10-byte Buffer');
  }
  const wire = Buffer.alloc(18, 0xaa);
  wire.writeUInt16LE(COMMON_FRAME.magic, 0);
  wire.writeUInt16LE(0x0e, 2);
  wire.writeUInt16LE(0x000d, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  payload10.copy(wire, 8);
  return wire;
}

export function mapSpawnRawKind(rawKind) {
  const normalized = rawKind & 0xffff;
  if (
    normalized >= 0x64
    && normalized <= 0x70
    && normalized !== 0x6f
  ) {
    return 8;
  }
  return normalized;
}

export function classifyBadCastDistance(distance) {
  return Number.isNaN(distance) || distance < 2000;
}

export function modelDamageFeedback(input) {
  const {
    fields,
    previousLow = [0, 0],
    hudPresent = true,
    feedbackWidgetPresent = true,
    feedbackSlotPresent = true,
  } = input;
  if (!Array.isArray(fields) || fields.length !== 4) {
    throw new Error('damage model fields must have length 4');
  }
  const trace = [];
  const lowPairBefore = [previousLow[0] >>> 0, previousLow[1] >>> 0];
  if (!hudPresent || !feedbackWidgetPresent) {
    return {
      updated: false,
      trace: ['hud-or-widget-missing'],
      lowPairBefore,
      lowPairAfter: lowPairBefore,
      highPair: null,
      formatted: null,
    };
  }
  if (!feedbackSlotPresent) {
    return {
      updated: false,
      trace: ['store-high-54-58', 'feedback-slot-5-missing'],
      lowPairBefore,
      lowPairAfter: lowPairBefore,
      highPair: [fields[2] & 0xffff, fields[3] & 0xffff],
      formatted: null,
      faultResidual: 'dereference-of-null-feedback-slot-unexecuted',
    };
  }
  trace.push('store-high-54-58', 'lookup-feedback-slot-5');
  const highPair = [fields[2] & 0xffff, fields[3] & 0xffff];
  const lowInput = [fields[0] & 0xffff, fields[1] & 0xffff];
  const lowPairAfter = [
    lowInput[0] === 0 ? lowPairBefore[0] : lowInput[0] >>> 0,
    lowInput[1] === 0 ? lowPairBefore[1] : lowInput[1] >>> 0,
  ];
  trace.push(
    lowInput[0] === 0 ? 'keep-low-4c' : 'store-low-4c',
    lowInput[1] === 0 ? 'keep-low-50' : 'store-low-50',
  );
  const sortUnsignedPair = (pair) => {
    const left = pair[0] >>> 0;
    const right = pair[1] >>> 0;
    return left <= right ? [left, right] : [right, left];
  };
  const formatPair = (pair) => `${pair[0] | 0}-${pair[1] | 0}`;
  const sortedHigh = sortUnsignedPair(highPair);
  const sortedLow = sortUnsignedPair(lowPairAfter);
  const fourValueMode = highPair[0] !== 0 && highPair[1] !== 0;
  const formatted = fourValueMode
    ? `${formatPair(sortedHigh)}, ${formatPair(sortedLow)}`
    : formatPair(sortedLow);
  trace.push(
    fourValueMode ? 'format-four' : 'format-two',
    'vtable-set-text',
    'vtable-commit',
  );
  return {
    updated: true,
    trace,
    highPair,
    lowPairBefore,
    lowPairAfter,
    sortedHigh,
    sortedLow,
    fourValueMode,
    formatted,
    metrics: {
      slotMethod: 5,
      formatFourStringAddress: '0x805338',
      formatTwoStringAddress: '0x805330',
      textVtable: 0x0c,
      commitVtable: 0x64,
    },
  };
}

export function computeHpTargetPercent({
  rawKind,
  subkind,
  current,
  max,
}) {
  const mappedKind = mapSpawnRawKind(rawKind);
  if (
    mappedKind === 8
    && [7, 8, 9].includes(subkind >>> 0)
  ) {
    return -1;
  }
  const denominator = max | 0;
  if ((max >>> 0) === 0) return 100;
  const numerator = Math.imul(current | 0, 36) | 0;
  if (denominator === -1 && numerator === -2147483648) {
    return {
      fault: 'idiv-overflow',
      mappedKind,
      rawNumerator: numerator,
      denominator,
    };
  }
  return Math.trunc(numerator / denominator);
}

function resourceShape(resource) {
  if (resource === 'hp') {
    return {
      selfCurrent: 0x54,
      selfMax: 0x4c,
      barHelper: '4ec770',
      textHelper: '5137f0',
      partyHelper: '51cfe0',
      auxHelper: '4ecbb0',
      uiSlot: 0x14,
      metric: 132,
      barFlags: {
        ec: 0x1a,
        f0: 0x0c,
        f8: 7,
      },
    };
  }
  if (resource === 'mp') {
    return {
      selfCurrent: 0x58,
      selfMax: 0x50,
      barHelper: '4ec810',
      textHelper: '513860',
      partyHelper: '51d010',
      auxHelper: '4ecc90',
      uiSlot: 0x15,
      metric: 132,
      barFlags: {
        fc: 0x1a,
        '100': 0x18,
        '108': 6,
      },
    };
  }
  if (resource === 'sp') {
    return {
      selfCurrent: 0x5a,
      selfMax: 0x52,
      barHelper: '4ec8b0',
      textHelper: '5138b0',
      partyHelper: '51d040',
      auxHelper: '4ecd70',
      uiSlot: 0x16,
      metric: 131,
      barFlags: {
        '10c': 0x1a,
        '110': 0x20,
        '118': 6,
      },
    };
  }
  throw new Error(`unsupported resource: ${resource}`);
}

export function modelResourceUpdate(input) {
  const {
    resource,
    payload,
    selfId,
    targetId,
    spawn = {},
    self = {},
    hud = {},
  } = input;
  const shape = resourceShape(resource);
  const current = resource === 'hp' ? payload.current >>> 0 : payload.current & 0xffff;
  const max = resource === 'hp' ? payload.max >>> 0 : payload.max & 0xffff;
  const spawnId = payload.spawnId & 0xffff;
  const trace = [`dispatch-${shape.barHelper}`];
  if (spawnId < 1 || spawnId > 8000) {
    return {
      outcome: 'invalid-id',
      trace: ['invalid-id'],
      invalidSpawnLogged: resource === 'hp',
      logText:
        resource === 'hp'
          ? `Invalid SpawnID(${spawnId}) at OpUpdateSpawnHp`
          : null,
      writes: {},
      commands: [],
    };
  }
  if (spawn.badPointer || spawn.rawKind === 0 || spawn.rawKind === undefined) {
    return {
      outcome: 'invalid-spawn',
      trace: ['spawn-guard'],
      writes: {},
      commands: [],
    };
  }
  trace.push('spawn-guard-pass');
  const writes = {};
  const commands = [];
  const selfSpawnMatch = spawnId === selfId;
  if (selfSpawnMatch) {
    writes.self = {
      [`+0x${shape.selfCurrent.toString(16)}`]: current,
      [`+0x${shape.selfMax.toString(16)}`]: max,
    };
    trace.push(`self-write-${shape.helperName ?? resource}`);
    if (hud.barPresent) {
      commands.push({
        helper: shape.barHelper,
        current,
        max,
        flags: shape.barFlags,
        metricHelper: shape.auxHelper,
      });
    }
    if (hud.textPresent) {
      commands.push({
        helper: shape.textHelper,
        slot: shape.uiSlot,
        args: [0, max],
        format: '%i',
        vtable: [0x0c, 0x64],
      });
    }
  }
  if (resource === 'hp') {
    writes.spawn = {
      '+0x198': current,
      '+0x19c': max,
    };
    trace.push('spawn-write-198-19c');
  } else {
    writes.spawn = {
      '+0x198': 'unchanged',
      '+0x19c': 'unchanged',
    };
  }
  let targetPercent = null;
  if (resource === 'hp' && spawnId === targetId) {
    const value = computeHpTargetPercent({
      rawKind: spawn.rawKind,
      subkind: spawn.subkind ?? 0,
      current,
      max,
    });
    targetPercent = value;
    trace.push('target-percent');
    if (hud.targetBarPresent) {
      commands.push({
        helper: '4f1cb0',
        percent: value,
        secondaryArg: 0,
        flags: {
          a0: max === 0 ? 'unchanged' : max,
          '9c': value,
          '140': 8,
          '144': 3,
          '148': value === -1 ? 0x83 : 'x87-metric',
          '14c': 7,
        },
      });
    }
  }
  let partyMatch = null;
  if (self.partyActive) {
    const ids = Array.isArray(self.partyIds)
      ? self.partyIds.slice(0, 8)
      : [];
    const index = ids.findIndex((id) => (id & 0xffff) === spawnId);
    if (index >= 0) {
      partyMatch = {
        index,
        partyId:
          (Array.isArray(self.partyRecordIds)
            ? self.partyRecordIds[index]
            : index) & 0xffff,
      };
      trace.push('party-hit', 'party-write', 'party-commit');
      if (hud.partyWidgetPresent) {
        const partyWrites =
          resource === 'hp'
            ? {
                '+0xc8': self.partyOldMax ?? max,
                '+0x50': current,
                '+0x54': max,
              }
            : resource === 'mp'
              ? { '+0x58': max, '+0x5c': current }
              : { '+0x60': max, '+0x64': current };
        commands.push({
          helper: shape.partyHelper,
          partyId: partyMatch.partyId,
          current,
          max,
          fields: partyWrites,
        });
      }
      if (hud.partyCommitWidgetPresent) {
        commands.push({
          commitPath: 'hud+15c->+48',
          commitHelper: '51ced0',
          partyWidget: 'hud+118',
        });
      }
    } else {
      trace.push('party-miss');
    }
  }
  return {
    outcome: 'processed',
    trace,
    spawnId,
    current,
    max,
    selfSpawnMatch,
    writes,
    commands,
    targetPercent,
    partyMatch,
  };
}

export function modelDeathFeedback(input) {
  const {
    opcode,
    payload,
    selfId,
    targetId,
    self = {},
    spawn = {},
    hud = {},
    general = {},
    actor = {},
  } = input;
  const victimId = payload.victimId & 0xffff;
  const trace = [];
  if (victimId < 1 || victimId > 8000) {
    return { outcome: 'invalid-id', trace: ['invalid-id'] };
  }
  if (!spawn.present || spawn.badPointer || spawn.rawKind === 0) {
    return { outcome: 'invalid-spawn', trace: ['spawn-guard'] };
  }
  trace.push('clear-cast-slots-40fa80');
  const victimIsTarget = victimId === targetId;
  const victimIsSelf = victimId === selfId;
  let targetClear = null;
  if (victimIsTarget) {
    trace.push('clear-current-target');
    targetClear = {
      selfTargetCleared: true,
      targetBar: ['4f1e00', 0, 1, 0xff],
      hudTargetClear: ['5105c0', 0, 0],
      targetWidgetClear: true,
      deathWidgetClear: ['4dae20', 0],
      targetPercentReset: ['4f1cb0', 0, 100],
    };
  }
  const secondaryTarget = self.secondaryTargetId ?? 0;
  let secondaryTargetCleanup = null;
  if (
    secondaryTarget !== 0
    && (spawn.secondaryTargetF4 ?? 0) & 0x80
  ) {
    const timerMode =
      general.ctx32a
        ? 'clear32a-set328'
        : (general.ctx324 ?? 0) > 0
          ? 'refresh324'
          : 'none';
    trace.push('secondary-target-f4-flag-cleanup');
    secondaryTargetCleanup = {
      client39c: 0,
      spawnF4: 0,
      spawn5a0Or: 1,
      timerMode,
    };
  }
  let selfDeath = null;
  if (victimIsSelf) {
    const groupSlotIndex = Array.isArray(actor.groupSlots)
      ? actor.groupSlots.findIndex((slot) => slot && slot.head === 2)
      : -1;
    let groupDispatch = null;
    if (actor.groupPresent && groupSlotIndex >= 0) {
      const lookupIndex =
        actor.lookupResult === undefined ? groupSlotIndex : actor.lookupResult;
      if (lookupIndex >= 0) {
        groupDispatch = {
          entryIndex: lookupIndex,
          setEntryPlus10: 1,
          groupCall: '4ad830',
        };
      }
    }
    const deathUiGates = {
      hudDeathWidgetAndState:
        Boolean(hud.present)
        && Boolean(hud.deathWidgetPresent)
        && (hud.widgetByte5d ?? 0xff) < 0x0f,
      controllerGate:
        general.controllerPresent === false
        || general.controllerHasD4 === true,
      selfByte5d: (self.byte5d ?? 0xff) < 0x0c,
      hudEventWidget: Boolean(hud.eventWidget234Present),
    };
    const deathEventTriggered =
      deathUiGates.hudDeathWidgetAndState
      && deathUiGates.controllerGate
      && deathUiGates.selfByte5d
      && deathUiGates.hudEventWidget;
    selfDeath = {
      groupDispatch,
      deathUiGates,
      deathEventTriggered,
      deathEventArgs: deathEventTriggered
        ? [0x78, 0x14, 0, 0x1f4, 0, 0]
        : null,
      hudMessage343: ['4fbbf0', 0x343],
      hud190Call:
        Boolean(hud.present && hud.widget190Present) ? '54e1c0' : null,
      hud11cCall:
        Boolean(hud.present && hud.widget11cPresent)
          ? ['519d40', 1]
          : null,
    };
    trace.push('self-death-sequence');
  }
  const rawKind = spawn.rawKind & 0xffff;
  if ([5, 6, 7, 8].includes(rawKind)) {
    const allowedType8 =
      rawKind === 8 && [1, 2, 5, 6, 10, 12].includes(spawn.subkind);
    if (!allowedType8) {
      trace.push('type8-or-excluded-kind-reject');
      return {
        outcome: 'rejected-kind',
        trace,
        victimIsTarget,
        victimIsSelf,
        targetClear,
        secondaryTargetCleanup,
        selfDeath,
        castSlotsCleared: true,
        mutationSkipped: true,
        f0After: spawn.f0 ?? 0,
      };
    }
    trace.push('type8-allowed');
  }
  const mappedKind = mapSpawnRawKind(rawKind);
  if ([1, 3, 4].includes(mappedKind)) {
    trace.push('mapped-kind-1-3-4-skip');
    return {
      outcome: 'skipped-corpsename-and-flag',
      trace,
      victimIsTarget,
      victimIsSelf,
      targetClear,
      secondaryTargetCleanup,
      selfDeath,
      castSlotsCleared: true,
      mappedKind,
      mutationSkipped: true,
      f0After: spawn.f0 ?? 0,
    };
  }
  const initialFlag = (spawn.f0 ?? 0) >>> 0;
  const alreadyMarked = Boolean(initialFlag & 0x200);
  if (alreadyMarked) {
    trace.push('f0-200-idempotent-skip');
    return {
      outcome: 'processed-already-stale',
      trace,
      victimIsTarget,
      victimIsSelf,
      targetClear,
      secondaryTargetCleanup,
      selfDeath,
      castSlotsCleared: true,
      mappedKind,
      staleSkip: true,
      mutationSkipped: true,
      f0After: initialFlag,
    };
  }
  trace.push('status-cleanup-405460');
  const artEarly = [0x67, 0x69, 0x6a].includes(spawn.artKind);
  const corpseMode = opcode === 0x005a;
  const nameBytes = corpseMode
    ? payload.corpseNameBytes
    : Buffer.alloc(24, 0);
  const nameFirstByte = corpseMode
    ? (nameBytes?.[0] ?? 0)
    : (spawn.storedNameFirstByte ?? 0);
  const nameCopied = nameFirstByte !== 0;
  let corpseGroupCall = null;
  if (corpseMode && spawn.value5b0Present && actor.groupPresent) {
    corpseGroupCall = {
      helper: '4ad3f0',
      args: [
        'group',
        'spawn+5b0',
        spawn.ea ?? 0,
        0x12,
        1,
        actor.ctxDc ?? 1,
        0,
        0,
        0,
      ],
    };
  }
  const newKind = (spawn.rawKind === 1) ? 3 : 4;
  const corpseEligible = spawn.value5a8Present !== false;
  if (!corpseEligible) {
    const f0After = initialFlag | 0x200;
    trace.push('mutate-40e830-early-return-5a8-zero', 'set-f0-200');
    return {
      outcome: 'processed-mutation-skipped',
      trace,
      victimIsTarget,
      victimIsSelf,
      targetClear,
      secondaryTargetCleanup,
      selfDeath,
      castSlotsCleared: true,
      mappedKind,
      rawKind,
      corpseMode,
      statusCleanupCalled: true,
      mutationSkipped: true,
      mutationSkipReason: 'spawn+0x5a8-zero',
      f0Before: initialFlag,
      f0After,
    };
  }
  const mutated = {
    oldKind: spawn.rawKind,
    newKind,
    nameSource: corpseMode ? 'wire+0xa' : 'spawn+0x5a',
    nameCopied,
    copiedNameBytes: nameCopied ? 24 : 0,
    fields: {
      '+0x5a': nameCopied ? 'copied-24-bytes' : 'unchanged-or-supplied-pointer',
      '+0x72': nameCopied ? 0 : 'unchanged',
      '+0x8c': nameCopied ? 'wide-17' : 'unchanged',
      '+0xae': nameCopied ? 0 : 'unchanged',
      '+0xde': nameCopied ? 0 : 'unchanged',
      '+0x5a0': 3,
      '+0xf4': 0,
      '+0xf0': 0x202,
      '+0x18c': 0,
    },
  };
  const f0After = 0x202;
  trace.push(
    'art-status',
    corpseMode ? 'corpse-group-optional' : 'kill-name-from-spawn',
    'mutate-40e830',
    'set-f0-200',
  );
  return {
    outcome: corpseMode ? 'corpse-processed' : 'kill-processed',
    trace,
    victimIsTarget,
    victimIsSelf,
    targetClear,
    secondaryTargetCleanup,
    selfDeath,
    castSlotsCleared: true,
    mappedKind,
    rawKind,
    corpseMode,
    storedNameSource: corpseMode ? 'wire+0xa' : 'spawn+0x5a',
    corpseGroupCall,
    statusCleanupCalled: true,
    statusCleanupEarlyArtReturn: artEarly,
    mutation: mutated,
    f0Before: initialFlag,
    f0After,
    corpseNameIgnoredWireFields:
      corpseMode
        ? ['argument3', 'transformedAttackerKind', 'padding', 'attackerId']
        : ['argument3', 'transformedAttackerKind', 'padding', 'attackerId'],
  };
}

export function modelPlayerKilled(input) {
  const {
    payload48,
    hud = {},
    selfId = 1,
    group = {},
    conn = {},
    connectResult = true,
  } = input;
  if (!Buffer.isBuffer(payload48) || payload48.length !== 48) {
    throw new Error('player-killed model requires a 48-byte payload Buffer');
  }
  const copied32 = payload48.subarray(12, 44);
  const token = payload48.readUInt16LE(44);
  const activeGroupSlots = group.present && Array.isArray(group.slots)
    ? group.slots
        .slice(0, 3)
        .map((slot, index) => ({ slot, index }))
        .filter(
          ({ slot }) =>
            slot && slot.plus10 === 1 && (slot.plus0 ?? 0) !== 0,
        )
        .map(({ index }) => index)
    : [];
  const closeCalled = Boolean(conn.flag44);
  const connectCalled = true;
  const connectSucceeded = connectCalled && Boolean(connectResult);
  const deathUiActive = Boolean(hud.present) && Boolean(hud.ecPresent);
  const trace = [
    deathUiActive ? 'death-ui-533510' : 'death-ui-skip',
    'copy-32-wire+14..+33',
    'read-u16-wire+34',
    'death-state-4031f0',
    ...activeGroupSlots.map(
      (index) => `group-pre-actions-${index}`,
    ),
    group.present ? 'reset-group-4acb30' : 'reset-group-skip',
    'reset-spawns-1..8000',
    closeCalled ? 'conn-close-49da00' : 'conn-close-skip',
    'conn-open-49d4f0-always',
    connectSucceeded ? 'conn-ok-49e160' : 'conn-ok-skip',
  ];
  return {
    trace,
    deathUiCall: deathUiActive ? '533510' : null,
    copied32Hex: copied32.toString('hex'),
    reconnectToken: token,
    reconnectTokenStoredAsDword: token,
    ignoredPayloadPrefixHex: payload48.subarray(0, 12).toString('hex'),
    ignoredPayloadSuffixHex: payload48.subarray(46, 48).toString('hex'),
    activeGroupSlotIndices: activeGroupSlots,
    groupPreActions: activeGroupSlots.map((index) => ({
      slotIndex: index,
      helper: '4ad830',
    })),
    groupReset: Boolean(group.present),
    groupResetDetail: {
      records: { base: 0x128, stride: 0x1c, count: 32 },
      tailClear: 0x4fc,
      entries: { base: 0x4a8, stride: 0x1c, count: 3 },
      groupPlus4: '0x5fc230(group)',
      groupPlus8: 0,
    },
    spawnReset: {
      range: [1, 8000],
      callsClearForTypeNonzero: true,
      clearsTypeAndDecrementsCount: true,
      clearsCountAndTailFields: true,
    },
    connFlag: Boolean(conn.flag44),
    closeCalled,
    closeClears: closeCalled
      ? ['+44', '+45', '+4c', '512-byte-+50', 'two-queues', 'socket-table-20']
      : [],
    connectCalled,
    connectArgs: {
      hostConfigOffset: 0x37ac,
      commandWord: 0x468,
      selector: 0,
      forcedAfterClose: true,
    },
    connectResult: Boolean(connectResult),
    connectSucceeded,
    connOkCalled: connectSucceeded,
    connOkHelper: connectSucceeded ? '49e160' : null,
    selfId,
    deathStateCallArgs: {
      helper: '4031f0',
      spawnBase: 'ctx+0x10',
      localPlayerId: selfId,
    },
  };
}

export function matchCastSlot({
  slots,
  spellId,
  timeId,
}) {
  const normalized = Array.from({ length: 10 }, (_, index) => {
    const slot = Array.isArray(slots) ? slots[index] : null;
    return slot ?? null;
  });
  let primaryIndex = -1;
  for (let index = 0; index < normalized.length; index += 1) {
    const slot = normalized[index];
    if (
      slot
      && slot.plus60 === spellId
      && slot.plus64 === timeId
      && slot.plus68 === 1
    ) {
      primaryIndex = index;
      break;
    }
  }
  if (primaryIndex >= 0) {
    return {
      matchedIndex: primaryIndex,
      mode: 'primary',
      primaryIndex,
      fallbackIndex: -1,
      clearHelper: '430520',
      clearIndex: primaryIndex,
    };
  }
  let fallbackIndex = -1;
  for (let index = 0; index < normalized.length; index += 1) {
    const slot = normalized[index];
    if (
      slot
      && slot.plus60 === spellId
      && slot.plus64 === 1
      && slot.plus68 === timeId
    ) {
      fallbackIndex = index;
      break;
    }
  }
  return {
    matchedIndex: fallbackIndex,
    mode: fallbackIndex >= 0 ? 'fallback' : 'miss',
    primaryIndex: -1,
    fallbackIndex,
    clearHelper: fallbackIndex >= 0 ? '430520' : null,
    clearIndex: fallbackIndex >= 0 ? fallbackIndex : null,
  };
}

export function modelMessageGate(input) {
  const {
    mode = 0,
    firstId,
    secondId,
    localId,
    partyIds = [],
    errorId,
  } = input;
  const partyWindow = Array.isArray(partyIds) ? partyIds.slice(0, 8) : [];
  const firstParty = partyWindow.some((id) => (id & 0xffff) === (firstId & 0xffff));
  const secondParty = partyWindow.some((id) => (id & 0xffff) === (secondId & 0xffff));
  let selectorCalled = false;
  let selectorFlag = 0;
  let normalizedMode = mode;
  let passed = false;
  let reason = '';
  if ((firstId >>> 0) === 0) {
    if (normalizedMode === 3) normalizedMode = 0;
    selectorCalled = true;
    selectorFlag = (localId & 0xffff) === (secondId & 0xffff) ? 1 : 0;
    passed = true;
    reason = 'zero-first-id-normalized-and-allowed';
  } else if (mode === 3) {
    passed = false;
    reason = 'mode3-nonzero-first-id-suppressed';
  } else if (
    (localId & 0xffff) === (firstId & 0xffff)
    || (localId & 0xffff) === (secondId & 0xffff)
  ) {
    selectorCalled = true;
    selectorFlag = (localId & 0xffff) === (secondId & 0xffff) ? 1 : 0;
    passed = true;
    reason = 'direct-self-or-target-match';
  } else {
    if (firstParty || secondParty) {
      selectorCalled = true;
      selectorFlag = secondParty ? 1 : 0;
    }
    if (mode === 0) {
      passed = true;
      reason = 'mode0-all';
    } else if (mode === 1) {
      passed = false;
      reason = 'mode1-nondirect-suppressed';
    } else if (mode === 2) {
      passed = firstParty || secondParty;
      reason = passed ? 'mode2-party-allowed' : 'mode2-nondirect-suppressed';
    } else {
      passed = false;
      reason = `unsupported-mode-${mode}-suppressed`;
    }
  }
  const selectorIndex = selectorCalled
    ? errorId * 33 + selectorFlag
    : null;
  return {
    mode,
    normalizedMode,
    firstParty,
    secondParty,
    selectorCalled,
    selectorFlag,
    selectorIndex,
    selectorSlotOffset:
      selectorIndex === null ? null : 4 + selectorIndex * 4,
    formatIndex: errorId * 33,
    formatSlotOffset: 0x0c + errorId * 0x108,
    passed,
    messagePresented: passed,
    reason,
    vsprintfArgs: {
      suppliedFormalArgs: 3,
      varargBase: 'unobserved-caller-stack-slots',
      runtimeTextClaim: false,
    },
  };
}

export function modelBadCast(input) {
  const {
    payload,
    skillLookupFound = true,
    localSkillField1d2 = 1,
    hud = {},
    selfId,
    spawn = {},
    badReadLocalSkillCopy = false,
    positions = {
      player: [0, 0, 0],
      victim: [0, 0, 0],
    },
    message = {},
    castSlots = [],
  } = input;
  const trace = ['log-badcast-entry'];
  if (!skillLookupFound) {
    trace.push('skill-lookup-miss', 'log-null-end');
    return {
      outcome: 'skill-miss',
      trace,
      selfEarlyActions: null,
      messageAttempt: null,
      cleanup: null,
      endLog: true,
    };
  }
  trace.push('skill-lookup-hit');
  let selfEarlyActions = null;
  if ((payload.spawnId & 0xffff) === (selfId & 0xffff)) {
    const timerCondition =
      Boolean(localSkillField1d2)
      && Boolean(hud.present)
      && Boolean(hud.widget1c4Present);
    const spellClearCondition =
      Boolean(hud.present) && Boolean(hud.widgetAcPresent);
    selfEarlyActions = {
      timerCall: timerCondition
        ? {
            helper: '536bd0',
            globalControl: '0x814bc8',
            arg1: 1,
            arg2: 0,
            duration: 100,
            feedbackSlotMethod: 2,
          }
        : null,
      hudSpellClearCall: spellClearCondition
        ? {
            helper: '4f9040',
            spellId: payload.spellId & 0xffff,
            filter: 'hud+ac entry+4 == SpellId',
            stride: 0x0c,
            refreshHelpers: ['51fbe0', '5218a0'],
          }
        : null,
    };
    trace.push('self-early-actions');
  }
  if (badReadLocalSkillCopy) {
    trace.push('skill-copy-isbadreadptr', 'log-unreadable-end');
    return {
      outcome: 'skill-copy-unreadable',
      trace,
      selfEarlyActions,
      messageAttempt: null,
      cleanup: null,
      endLog: true,
    };
  }
  trace.push('skill-copy-readable');
  const spawnId = payload.spawnId & 0xffff;
  if (spawnId < 1 || spawnId > 8000) {
    trace.push('invalid-spawn-id');
    return {
      outcome: 'invalid-spawn-id',
      trace,
      selfEarlyActions,
      messageAttempt: null,
      cleanup: null,
      endLog: false,
    };
  }
  if (
    !spawn.present
    || spawn.badPointer
    || [0, 5, 6, 7, 8].includes(spawn.rawKind)
  ) {
    trace.push('spawn-guard-return');
    return {
      outcome: 'invalid-spawn',
      trace,
      selfEarlyActions,
      messageAttempt: null,
      cleanup: null,
      endLog: false,
    };
  }
  trace.push('spawn-guard-pass');
  const cause = payload.cause & 0xffff;
  let messageAttempt = null;
  let strangeLog = false;
  let errorId = null;
  if (cause < 0x1a) {
    errorId = 0x94 + cause;
    trace.push('format-text-4fb610');
    const selfSpawn = spawnId === (selfId & 0xffff);
    let attempts = false;
    let branch = 'none';
    let distance = null;
    if (selfSpawn) {
      attempts = true;
      branch = 'self';
    } else if (cause === 4) {
      const player = positions.player;
      const victim = positions.victim;
      const dx = Math.fround(Math.fround(victim[0]) - Math.fround(player[0]));
      const dy = Math.fround(Math.fround(victim[1]) - Math.fround(player[1]));
      const dz = Math.fround(Math.fround(victim[2]) - Math.fround(player[2]));
      const squared = Math.fround(
        Math.fround(Math.fround(dx * dx) + Math.fround(dy * dy))
        + Math.fround(dz * dz),
      );
      distance = Math.fround(Math.sqrt(squared));
      if (classifyBadCastDistance(distance)) {
        attempts = true;
        branch = 'cause4-distance-2000';
        errorId = 0x98;
      }
    }
    if (attempts) {
      const gate = modelMessageGate({
        ...message,
        firstId: spawnId,
        secondId: payload.targetId & 0xffff,
        errorId,
      });
      messageAttempt = {
        errorId,
        branch,
        distance,
        distanceFormula: 'x87-3d-euclidean-fcomp-c0-only',
        messageGate: gate,
        formatCall: ['4fb610', errorId],
      };
      trace.push(
        attempts ? 'message-attempt-5023b0' : 'message-skipped',
        gate.passed ? 'message-passed' : 'message-filtered',
      );
    } else {
      trace.push('message-not-attempted');
    }
  } else {
    strangeLog = true;
    trace.push('strange-cause-log-44ae00');
  }
  if (cause === 8) {
    trace.push('cause8-abnormal-log', 'skip-cleanup', 'end-log');
    return {
      outcome: 'cause8-cleanup-skipped',
      trace,
      selfEarlyActions,
      messageAttempt,
      errorId,
      strangeLog,
      cleanup: {
        skipped: true,
        castSlot: null,
        artCleanupCalled: false,
        spawnField34Cleared: false,
      },
      endLog: true,
    };
  }
  trace.push('cleanup-log', 'cast-slot-cleanup-40f9d0');
  const castSlot = matchCastSlot({
    slots: castSlots,
    spellId: payload.spellId & 0xffff,
    timeId: payload.timeId & 0xffff,
  });
  trace.push('art-cleanup-4038a0', 'clear-spawn-field34', 'end-log');
  return {
    outcome: 'cleanup-processed',
    trace,
    selfEarlyActions,
    messageAttempt,
    errorId,
    strangeLog,
    cleanup: {
      skipped: false,
      castSlot,
      castHelper: '40f9d0',
      castMatchHelper: '4303f0',
      castClearHelper: castSlot.clearHelper,
      artCleanupCalled: true,
      artCleanupHelper: '4038a0',
      artKind: spawn.artKind ?? null,
      artValue5b0Present: Boolean(spawn.value5b0Present),
      artSpawn5a0Flag4: Boolean((spawn.f0 ?? 0) & 4),
      artCleanupEvent: ['420730', 0x13, 0],
      artFollowups: ['40cc00', '407170', '403f20'],
      spawnField34Cleared: true,
    },
    endLog: true,
  };
}

function decodePayloadFields(payload10) {
  return {
    spawnId: payload10.readUInt16LE(0),
    spellId: payload10.readUInt16LE(2),
    timeId: payload10.readUInt16LE(4),
    cause: payload10.readUInt16LE(6),
    targetId: payload10.readUInt16LE(8),
  };
}

export function decodeResourcePayload(resource, payload) {
  if (resource === 'hp') {
    return {
      spawnId: payload.readUInt16LE(0),
      padding: payload.readUInt16LE(2),
      current: payload.readUInt32LE(4),
      max: payload.readUInt32LE(8),
    };
  }
  return {
    spawnId: payload.readUInt16LE(0),
    current: payload.readUInt16LE(2),
    max: payload.readUInt16LE(4),
  };
}

export function decodeKillPayload(payload12) {
  return {
    victimId: payload12.readUInt16LE(0),
    argument3: payload12.readUInt16LE(2),
    transformedAttackerKind: payload12.readInt16LE(4),
    padding: payload12.readUInt16LE(6),
    attackerId: payload12.readUInt32LE(8),
  };
}

export function decodeCorpsePayload(payload26) {
  return {
    victimId: payload26.readUInt16LE(0),
    byte0: payload26[0],
    corpseNameBytes: Buffer.from(payload26.subarray(2, 26)),
    corpseNameHex: payload26.subarray(2, 26).toString('hex'),
  };
}

export function buildPacketFixtureSet() {
  const timecode = 0x1234;
  const corpsePayload = Buffer.from(
    '000102030405060708090a0b0c0d0e0f10111213141516171819',
    'hex',
  );
  const playerPayload = Buffer.alloc(48, 0xaa);
  const badCastPayload = Buffer.from('0102030405060708090a', 'hex');
  const frames = {
    damage: buildDamageFrame([0x0002, 0x0003, 0x0004, 0x0005], timecode),
    hp: buildHpFrame({
      spawnId: 0x0102,
      current: 0x11223344,
      max: 0x55667788,
      timecode,
    }),
    mp: buildPackedResourceFrame({
      opcode: 0x0010,
      spawnId: 0x0102,
      current: 0x1234,
      max: 0x5678,
      timecode,
    }),
    sp: buildPackedResourceFrame({
      opcode: 0x0054,
      spawnId: 0x0102,
      current: 0x1234,
      max: 0x5678,
      timecode,
    }),
    kill: buildKillFrame({
      victimId: 0x0102,
      argument3: 0x3344,
      transformedAttackerKind: transformedAttackerKind(0x0004),
      attackerId: 0x55667788,
      timecode,
    }),
    killNegativeKind: buildKillFrame({
      victimId: 0x0102,
      argument3: 0x3344,
      transformedAttackerKind: transformedAttackerKind(0xfffe),
      attackerId: 0x55667788,
      timecode,
    }),
    corpse: buildCorpseFrame(corpsePayload, timecode),
    playerKilled: buildPlayerKilledFrame(playerPayload, timecode),
    badCast: buildBadCastFrame(badCastPayload, timecode),
  };
  return {
    timecode,
    corpsePayload,
    playerPayload,
    badCastPayload,
    badCastFields: decodePayloadFields(badCastPayload),
    frames,
  };
}

function parseHexAddress(value) {
  return Number.parseInt(value.replace(/^0x/i, ''), 16) >>> 0;
}

function readU32Table(pe, address, count) {
  return Array.from({ length: count }, (_, index) =>
    pe.readVirtual(address + index * 4, 4).readUInt32LE(0),
  );
}

function readU8Table(pe, address, count) {
  return [...pe.readVirtual(address, count)];
}

function readDirectRel32(pe, address) {
  const bytes = pe.readVirtual(address, 5);
  if (bytes[0] !== 0xe8) {
    throw new Error(`expected rel32 CALL at ${hex(address)}`);
  }
  const displacement = bytes.readInt32LE(1);
  return (address + 5 + displacement) >>> 0;
}

function resolveDispatch(pe, opcode) {
  const earlyTargets = readU32Table(pe, 0x45fa40, 14);
  const earlyTags = readU8Table(pe, 0x45fa78, 27);
  const lowTargets = readU32Table(pe, 0x45fa94, 127);
  const lowTags = readU8Table(pe, 0x45fc90, 197);
  const highTargets = readU32Table(pe, 0x45fd7c, 133);
  const highTags = readU8Table(pe, 0x45ff90, 211);
  if (opcode >= 0x0004 && opcode <= 0x001e) {
    const index = opcode - 0x0004;
    const tag = earlyTags[index];
    return {
      range: 'early',
      index,
      tag,
      target: earlyTargets[tag],
      tableIndexValid: tag < earlyTargets.length,
    };
  }
  if (opcode >= 0x002c && opcode <= 0x00f0) {
    const index = opcode - 0x002c;
    const tag = lowTags[index];
    return {
      range: 'low',
      index,
      tag,
      target: lowTargets[tag],
      tableIndexValid: tag < lowTargets.length,
    };
  }
  if (opcode >= 0x00f2 && opcode <= 0x01c4) {
    const index = opcode - 0x00f2;
    const tag = highTags[index];
    return {
      range: 'high',
      index,
      tag,
      target: highTargets[tag],
      tableIndexValid: tag < highTargets.length,
    };
  }
  const special = SPECIAL_DISPATCH_SPECS.find(
    (entry) => entry.opcode === opcode,
  );
  return {
    range: special ? 'special' : 'default',
    index: null,
    tag: null,
    target: special ? special.target : DEFAULT_DISPATCH_TARGET,
    tableIndexValid: true,
  };
}

const DISPATCH_MAPPING_SPECS = Object.freeze([
  Object.freeze({
    opcode: 0x000d,
    key: 'badCast',
    range: 'early',
    target: 0x45c468,
    callSite: 0x45c472,
    handler: 0x44abe0,
  }),
  Object.freeze({
    opcode: 0x000f,
    key: 'hp',
    range: 'early',
    target: 0x45c3d4,
    callSite: 0x45c3de,
    handler: 0x460650,
  }),
  Object.freeze({
    opcode: 0x0010,
    key: 'mp',
    range: 'early',
    target: 0x45c484,
    callSite: 0x45c48e,
    handler: 0x4608f0,
  }),
  Object.freeze({
    opcode: 0x0011,
    key: 'kill',
    range: 'early',
    target: 0x45c75b,
    callSite: 0x45c765,
    handler: 0x460100,
  }),
  Object.freeze({
    opcode: 0x004d,
    key: 'playerKilled',
    range: 'low',
    target: 0x45ccc7,
    callSite: 0x45ccd1,
    handler: 0x460d50,
  }),
  Object.freeze({
    opcode: 0x0054,
    key: 'sp',
    range: 'low',
    target: 0x45c615,
    callSite: 0x45c61f,
    handler: 0x460a80,
  }),
  Object.freeze({
    opcode: 0x005a,
    key: 'corpse',
    range: 'low',
    target: 0x45c75b,
    callSite: 0x45c765,
    handler: 0x460100,
  }),
  Object.freeze({
    opcode: 0x012f,
    key: 'damage',
    range: 'high',
    target: 0x45f403,
    callSite: 0x45f40d,
    handler: 0x472f50,
  }),
]);

const INDIRECT_CALL_SPECS = Object.freeze({
  damage_notify_472f50: Object.freeze([]),
  hp_update_460650: Object.freeze([
    ['0x0046068c', 'ff15e0e16600'],
    ['0x004606b2', 'ff15d4e26600'],
    ['0x004608c0', 'ff5264'],
  ]),
  mp_update_4608f0: Object.freeze([
    ['0x0046092c', 'ff15e0e16600'],
    ['0x00460a4c', 'ff5064'],
  ]),
  sp_update_460a80: Object.freeze([
    ['0x00460abc', 'ff15e0e16600'],
    ['0x00460bdc', 'ff5064'],
  ]),
  kill_corpse_460100: Object.freeze([
    ['0x0046013d', 'ff15e0e16600'],
    ['0x004601f3', 'ff90c0000000'],
    ['0x004602e4', 'ff1528e16600'],
    ['0x00460482', 'ff15e0e16600'],
  ]),
  player_killed_460d50: Object.freeze([]),
  badcast_44abe0: Object.freeze([
    ['0x0044ac8b', 'ffd5'],
    ['0x0044accd', 'ffd5'],
  ]),
  damage_feedback_513190: Object.freeze([
    ['0x005131f9', 'ff15d4e26600'],
    ['0x00513225', 'ff15d4e26600'],
    ['0x00513238', 'ff520c'],
    ['0x00513242', 'ff5264'],
  ]),
});

export const EXACT_PACKET_HEX = Object.freeze({
  damage: '8cb30c002f0134120200030004000500',
  hp: '8cb310000f003412020100004433221188776655',
  mp: '8cb30a0010003412020134127856',
  sp: '8cb30a0054003412020134127856',
  kill: '8cb3100011003412020144330200000088776655',
  killNegativeKind: '8cb310001100341202014433ffff000088776655',
  corpse:
    '8cb31e005a003412000102030405060708090a0b0c0d0e0f10111213141516171819',
  playerKilled:
    '8cb334004d003412aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  badCast: '8cb30e000d0034120102030405060708090a',
});

function verifyFrozenInputs(recorder) {
  const buffers = new Map();
  const evidence = [];
  for (const spec of INPUT_SPECS) {
    const absolute = resolveRepositoryFile(spec.logicalPath, spec.id);
    const buffer = fs.readFileSync(absolute);
    buffers.set(spec.id, buffer);
    const pin = filePin(buffer);
    const matched =
      pin.bytes === spec.bytes
      && pin.lines === spec.lines
      && pin.sha256 === spec.sha256;
    recorder.truthy(
      'dependency',
      `dependency.${spec.id}`,
      `${spec.logicalPath} bytes/lines/SHA-256 match the frozen identity`,
      matched,
      { actual: pin, expected: spec },
    );
    evidence.push({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      ...pin,
      matched,
    });
  }
  recorder.equal(
    'dependency',
    'dependency.census',
    'all 20 frozen dependencies match exact bytes, lines and SHA-256',
    evidence.every((entry) => entry.matched),
    true,
  );
  return { buffers, evidence };
}

function parseFrozenJson(buffers, id) {
  return JSON.parse(buffers.get(id).toString('utf8'));
}

function verifyFrozenSummaries(recorder, buffers) {
  const e86 = parseFrozenJson(buffers, 'e86_evidence');
  const e95 = parseFrozenJson(buffers, 'e95_registry');
  const e100 = parseFrozenJson(buffers, 'e100_evidence');
  const e118 = parseFrozenJson(buffers, 'e118_evidence');
  const e125 = parseFrozenJson(buffers, 'e125_evidence');
  const e128 = parseFrozenJson(buffers, 'e128_evidence');
  const e130 = parseFrozenJson(buffers, 'e130_evidence');
  const e150Text = buffers.get('e150_report').toString('utf8');
  const e86FramingFinding =
    e86.findings.some((entry) => entry.statement.includes('0xB38C'))
    && e86.findings.some((entry) => entry.statement.includes('length+4'));
  recorder.equal(
    'frozen.summary',
    'frozen.e86',
    'E86 preserves 506/506 framing assertions and magic/length+4 finding',
    {
      evidenceId: e86.round.evidenceId,
      evidenceIndex: e86.round.index,
      total: e86.assertionSummary.total,
      passed: e86.assertionSummary.passed,
      failed: e86.assertionSummary.failed,
      framingFinding: e86FramingFinding,
    },
    {
      evidenceId: 'E86',
      evidenceIndex: 34,
      total: 506,
      passed: 506,
      failed: 0,
      framingFinding: true,
    },
  );
  recorder.equal(
    'frozen.summary',
    'frozen.e95',
    'E95 registry preserves 423 unique constructors and 399 referenced/24 unreferenced',
    {
      totalConstructors: e95.summary.totalConstructors,
      globallyUniqueOpcodes: e95.summary.globallyUniqueOpcodes,
      referencedConstructors: e95.summary.referencedConstructors,
      unreferencedConstructors: e95.summary.unreferencedConstructors,
    },
    {
      totalConstructors: 423,
      globallyUniqueOpcodes: 423,
      referencedConstructors: 399,
      unreferencedConstructors: 24,
    },
  );
  recorder.equal(
    'frozen.summary',
    'frozen.e100',
    'E100 preserves 1031/1031 appearance assertions',
    {
      evidenceId: e100.evidenceId,
      total: e100.summary.total,
      passed: e100.summary.passed,
      failed: e100.summary.failed,
    },
    { evidenceId: 'E100', total: 1031, passed: 1031, failed: 0 },
  );
  recorder.equal(
    'frozen.summary',
    'frozen.e118',
    'E118 preserves 637/637 handler assertions and five handler rows',
    {
      assertions: e118.summary.assertionCount,
      passed: e118.summary.passedAssertions,
      failed: e118.summary.failedAssertions,
      handlers: e118.summary.handlerCount,
    },
    { assertions: 637, passed: 637, failed: [], handlers: 5 },
  );
  recorder.equal(
    'frozen.summary',
    'frozen.e125',
    'E125 preserves 183/183 cast assertions and 25 function spans',
    {
      assertions: e125.summary.assertionCount,
      passed: e125.summary.passedAssertions,
      failed: e125.summary.failedAssertionCount,
      spans: e125.summary.functionSpans,
    },
    { assertions: 183, passed: 183, failed: 0, spans: 25 },
  );
  recorder.equal(
    'frozen.summary',
    'frozen.e128',
    'E128 preserves 275/275 combat assertions and eight packet frame records',
    {
      assertions: e128.summary.assertionCount,
      passed: e128.summary.passedAssertions,
      failed: e128.summary.failedAssertionCount,
      packetFrames: e128.summary.packetFrames,
    },
    { assertions: 275, passed: 275, failed: 0, packetFrames: 8 },
  );
  recorder.equal(
    'frozen.summary',
    'frozen.e130',
    'E130 preserves 228/228 input/dispatch assertions',
    {
      assertions: e130.summary.assertionCount,
      passed: e130.summary.passedAssertions,
      failed: e130.summary.failedAssertionCount,
    },
    { assertions: 228, passed: 228, failed: 0 },
  );
  recorder.truthy(
    'frozen.summary',
    'frozen.e150_report',
    'E150 report preserves its 87/87 historical readback declaration',
    e150Text.includes('E150') && e150Text.includes('`87/87`'),
    { hasE150: e150Text.includes('E150'), has87: e150Text.includes('`87/87`') },
  );
  return { e86, e95, e100, e118, e125, e128, e130, e150Text };
}

export function verifyClientStaticEvidence(recorder) {
  const frozen = verifyFrozenInputs(recorder);
  const summaries = verifyFrozenSummaries(recorder, frozen.buffers);
  const clientBuffer = frozen.buffers.get('client');
  const pe = parseClientPe(clientBuffer, (condition, message) => {
    if (!condition) throw new Error(`client PE invariant failed: ${message}`);
  });
  recorder.equal(
    'binary.client',
    'pe.identity',
    'client is PE32/i386 at image base 0x00400000 with entry RVA 0x00195bd0 (VA 0x00595bd0) and five sections',
    {
      mz: clientBuffer.readUInt16LE(0) === 0x5a4d,
      machine: pe.machine,
      optionalMagic: pe.optionalMagic,
      imageBase: hex(pe.imageBase),
      entryPoint: hex(pe.entryPoint),
      sectionCount: pe.sectionCount,
    },
    {
      mz: true,
      machine: 0x014c,
      optionalMagic: 0x10b,
      imageBase: '0x00400000',
      entryPoint: '0x00595bd0',
      sectionCount: 5,
    },
  );
  const sectionEvidence = CLIENT_SECTION_SPECS.map((spec) => {
    const actual = pe.sections.find((section) => section.name === spec.name);
    const actualSha = actual
      ? sha256(clientBuffer.subarray(actual.rawOffset, actual.rawOffset + actual.rawSize))
      : null;
    const matched = Boolean(
      actual
      && actual.virtualSize === spec.virtualSize
      && actual.virtualAddress === spec.virtualAddress
      && actual.rawSize === spec.rawSize
      && actual.rawOffset === spec.rawOffset
      && actualSha === spec.sha256,
    );
    recorder.truthy(
      'binary.section',
      `pe.section.${spec.name.slice(1)}`,
      `${spec.name} virtual/raw bounds and raw SHA-256 match`,
      matched,
      { actual: { ...actual, sha256: actualSha }, expected: spec },
    );
    return {
      name: actual?.name,
      virtualSize: actual?.virtualSize,
      virtualAddress: hex(actual?.virtualAddress ?? 0),
      rawSize: actual?.rawSize,
      rawOffset: hex(actual?.rawOffset ?? 0),
      sha256: actualSha,
      matched,
    };
  });
  recorder.equal(
    'binary.section',
    'pe.section_census',
    'ordered PE section names and total count match exactly',
    pe.sections.map((section) => section.name),
    CLIENT_SECTION_SPECS.map((spec) => spec.name),
  );
  const spanEvidence = FUNCTION_SPAN_SPECS.map((spec) => {
    const rawOffset = pe.virtualToFileOffset(spec.address);
    const bytes = pe.readVirtual(spec.address, spec.size);
    const actualSha = sha256(bytes);
    const matched = rawOffset >= 0 && actualSha === spec.sha256;
    recorder.truthy(
      'binary.span',
      `span.${spec.id}`,
      `${spec.id} @${hex(spec.address)}/${spec.size}B SHA-256 matches`,
      matched,
      { actualSha, expectedSha: spec.sha256, rawOffset },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      size: spec.size,
      rawOffset,
      sha256: actualSha,
      matched,
    };
  });
  recorder.equal(
    'binary.span',
    'span.census',
    `all ${FUNCTION_SPAN_SPECS.length} exact spans match`,
    spanEvidence.filter((entry) => entry.matched).length,
    FUNCTION_SPAN_SPECS.length,
  );
  const tableEvidence = TABLE_SPECS.map((spec) => {
    const bytes = pe.readVirtual(spec.address, spec.size);
    const actualSha = sha256(bytes);
    const matched = actualSha === spec.sha256;
    recorder.truthy(
      'binary.table',
      `table.${spec.id}`,
      `${spec.id} @${hex(spec.address)}/${spec.size}B SHA-256 matches`,
      matched,
      { actualSha, expectedSha: spec.sha256 },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      size: spec.size,
      kind: spec.kind,
      entries: spec.entries,
      sha256: actualSha,
      matched,
    };
  });
  recorder.equal(
    'binary.table',
    'table.census',
    `all ${TABLE_SPECS.length} dispatch/kind tables match`,
    tableEvidence.filter((entry) => entry.matched).length,
    TABLE_SPECS.length,
  );
  const earlyTargets = readU32Table(pe, 0x45fa40, 14);
  const earlyTags = readU8Table(pe, 0x45fa78, 27);
  const lowTargets = readU32Table(pe, 0x45fa94, 127);
  const lowTags = readU8Table(pe, 0x45fc90, 197);
  const highTargets = readU32Table(pe, 0x45fd7c, 133);
  const highTags = readU8Table(pe, 0x45ff90, 211);
  recorder.equal(
    'binary.dispatch',
    'dispatch.range_bounds',
    'early/low/high tag counts align exactly with 27/197/211 opcode windows',
    {
      early: {
        count: earlyTags.length,
        first: '0x0004',
        last: hex(0x0004 + earlyTags.length - 1, 4),
      },
      low: {
        count: lowTags.length,
        first: '0x002c',
        last: hex(0x002c + lowTags.length - 1, 4),
      },
      high: {
        count: highTags.length,
        first: '0x00f2',
        last: hex(0x00f2 + highTags.length - 1, 4),
      },
      targetCounts: [
        earlyTargets.length,
        lowTargets.length,
        highTargets.length,
      ],
    },
    {
      early: { count: 27, first: '0x0004', last: '0x001e' },
      low: { count: 197, first: '0x002c', last: '0x00f0' },
      high: { count: 211, first: '0x00f2', last: '0x01c4' },
      targetCounts: [14, 127, 133],
    },
  );
  const dispatchEvidence = DISPATCH_MAPPING_SPECS.map((spec) => {
    const resolved = resolveDispatch(pe, spec.opcode);
    let callTarget = null;
    try {
      callTarget = readDirectRel32(pe, spec.callSite);
    } catch {
      callTarget = null;
    }
    const matched =
      resolved.range === spec.range
      && resolved.tableIndexValid
      && resolved.target === spec.target
      && callTarget === spec.handler;
    recorder.truthy(
      'binary.dispatch',
      `dispatch.${spec.key}`,
      `${hex(spec.opcode, 4)} resolves via ${spec.range} table to ${hex(spec.target)}, then ${hex(spec.callSite)} -> ${hex(spec.handler)}`,
      matched,
      { resolved, callTarget: hex(callTarget ?? 0), spec },
    );
    return {
      opcode: hex(spec.opcode, 4),
      key: spec.key,
      range: resolved.range,
      tagIndex: resolved.index,
      tag: resolved.tag,
      target: hex(resolved.target),
      callSite: hex(spec.callSite),
      handler: hex(spec.handler),
      matched,
    };
  });
  const specialEvidence = SPECIAL_DISPATCH_SPECS.map((spec) => {
    const resolved = resolveDispatch(pe, spec.opcode);
    const matched =
      resolved.range === 'special' && resolved.target === spec.target;
    recorder.truthy(
      'binary.dispatch',
      `dispatch.special.${spec.opcode.toString(16)}`,
      `special opcode ${hex(spec.opcode, 4)} routes to ${hex(spec.target)}`,
      matched,
      { resolved, expected: spec },
    );
    return {
      opcode: hex(spec.opcode, 4),
      target: hex(resolved.target),
      matched,
    };
  });
  const defaultResolved = resolveDispatch(pe, 0x0003);
  recorder.truthy(
    'binary.dispatch',
    'dispatch.default',
    'unlisted/out-of-range opcodes converge on 0x45fa32 default tail',
    defaultResolved.range === 'default'
      && defaultResolved.target === DEFAULT_DISPATCH_TARGET,
    { defaultResolved },
  );
  const eventDispatchTarget = readDirectRel32(pe, 0x47d506);
  const actionRecordDispatchTarget = readDirectRel32(pe, 0x482cda);
  recorder.equal(
    'binary.dispatch',
    'dispatch.event_action_bridge',
    'event call 47d506 -> 480c60 and action-record call 482cda -> 45c380 are byte-exact',
    {
      eventCallTarget: hex(eventDispatchTarget),
      actionRecordCallTarget: hex(actionRecordDispatchTarget),
    },
    {
      eventCallTarget: '0x00480c60',
      actionRecordCallTarget: '0x0045c380',
    },
  );
  const kindTargets = readU32Table(pe, 0x411d40, 13);
  const kindMapEvidence = Array.from({ length: 13 }, (_, index) => {
    const rawKind = 0x64 + index;
    const expectedMapped = rawKind === 0x6f ? 0x6f : 8;
    const target = kindTargets[index];
    const mapped = target === 0x411d36 ? 8 : target === 0x411d3b ? rawKind : null;
    const matched = mapped === expectedMapped && mapSpawnRawKind(rawKind) === expectedMapped;
    recorder.truthy(
      'binary.kind_map',
      `kind_map.${rawKind.toString(16)}`,
      `raw kind ${hex(rawKind, 4)} maps to ${hex(expectedMapped, 4)}`,
      matched,
      { target: hex(target), mapped, expectedMapped },
    );
    return { rawKind: hex(rawKind, 4), target: hex(target), mapped, matched };
  });
  const anchorEvidence = BYTE_ANCHOR_SPECS.map((spec) => {
    const expected = Buffer.from(spec.bytes, 'hex');
    const actual = pe.readVirtual(spec.address, expected.length);
    const actualHex = actual.toString('hex');
    const matched = actualHex === spec.bytes;
    recorder.truthy(
      'binary.anchor',
      `anchor.${spec.id}`,
      `${spec.id} @${hex(spec.address)} matches ${spec.bytes}`,
      matched,
      { actualHex, expectedHex: spec.bytes },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      bytes: actualHex,
      matched,
    };
  });
  recorder.equal(
    'binary.anchor',
    'anchor.census',
    `all ${BYTE_ANCHOR_SPECS.length} raw byte anchors match`,
    anchorEvidence.filter((entry) => entry.matched).length,
    BYTE_ANCHOR_SPECS.length,
  );
  const directCallEvidence = DIRECT_CALL_SPAN_IDS.map((spanId) => {
    const span = FUNCTION_SPAN_SPECS.find((entry) => entry.id === spanId);
    const decoded = decodeCallTargets(pe, span);
    recorder.truthy(
      'binary.decode',
      `decode.span.${spanId}`,
      `${spanId} decodes linearly to an exact boundary with zero invalid instructions`,
      decoded.decoded.exactBoundary
        && decoded.decoded.invalidCount === 0
        && decoded.decoded.instructionCount > 0,
      {
        exactBoundary: decoded.decoded.exactBoundary,
        invalidCount: decoded.decoded.invalidCount,
        instructionCount: decoded.decoded.instructionCount,
      },
    );
    const actualGrouped = {};
    for (const call of decoded.direct) {
      const key = (parseHexAddress(call.target) & 0xffffff)
        .toString(16)
        .padStart(6, '0');
      actualGrouped[key] ??= [];
      actualGrouped[key].push(call.caller);
    }
    const expectedSpec = DIRECT_CALL_SPECS[spanId];
    const expectedGrouped = Object.fromEntries(
      Object.entries(expectedSpec).map(([target, callers]) => [
        target,
        callers.map((caller) => hex(caller)),
      ]),
    );
    const directMatched = isDeepStrictEqual(actualGrouped, expectedGrouped);
    recorder.truthy(
      'binary.calls',
      `calls.direct.${spanId}`,
      `${spanId} exact decoded direct rel32 CALL set matches (${decoded.direct.length} edges)`,
      directMatched,
      { actualGrouped, expectedGrouped },
    );
    const expectedIndirect = INDIRECT_CALL_SPECS[spanId].map(
      ([caller, bytes]) => ({ caller, bytes }),
    );
    const indirectMatched = isDeepStrictEqual(
      decoded.indirect,
      expectedIndirect,
    );
    recorder.truthy(
      'binary.calls',
      `calls.indirect.${spanId}`,
      `${spanId} exact decoded indirect CALL set matches (${decoded.indirect.length} edges)`,
      indirectMatched,
      { actual: decoded.indirect, expected: expectedIndirect },
    );
    return {
      spanId,
      instructionCount: decoded.decoded.instructionCount,
      exactBoundary: decoded.decoded.exactBoundary,
      invalidCount: decoded.decoded.invalidCount,
      directCount: decoded.direct.length,
      directCalls: decoded.direct,
      indirectCount: decoded.indirect.length,
      indirectCalls: decoded.indirect,
      matched: directMatched && indirectMatched,
    };
  });
  const directCallEdges = directCallEvidence.reduce(
    (total, entry) => total + entry.directCount,
    0,
  );
  const indirectCallEdges = directCallEvidence.reduce(
    (total, entry) => total + entry.indirectCount,
    0,
  );
  recorder.equal(
    'binary.calls',
    'calls.census',
    'all decoded direct and indirect handler CALL edges match exactly',
    {
      spans: directCallEvidence.length,
      directEdges: directCallEdges,
      indirectEdges: indirectCallEdges,
      allMatched: directCallEvidence.every((entry) => entry.matched),
    },
    {
      spans: 8,
      directEdges: 55,
      indirectEdges: 17,
      allMatched: true,
    },
  );
  const packetSet = buildPacketFixtureSet();
  const packetEvidence = [];
  for (const [key, expectedHex] of Object.entries(EXACT_PACKET_HEX)) {
    const frame = packetSet.frames[key];
    const actualHex = frame.toString('hex');
    recorder.equal(
      'packet.fixture',
      `packet.fixture.${key}`,
      `${key} fixture reproduces exact E128-compatible wire bytes`,
      actualHex,
      expectedHex,
    );
    const parsed = parseCombatFrame(frame);
    recorder.equal(
      'packet.fixture',
      `packet.parse.${key}`,
      `${key} parses with magic/timecode/declared+4/spec identity`,
      {
        magic: parsed.magic,
        wireLength: parsed.wireLength,
        declaredLength: parsed.declaredLength,
        opcode: parsed.opcodeHex,
        timecode: parsed.timecode,
        spec: parsed.spec,
        payloadLength: parsed.payload.length,
      },
      {
        magic: '0xb38c',
        wireLength: frame.length,
        declaredLength: frame.readUInt16LE(2),
        opcode: hex(frame.readUInt16LE(4), 4),
        timecode: 0x1234,
        spec:
          key === 'killNegativeKind'
            ? 'kill'
            : key,
        payloadLength: frame.length - 8,
      },
    );
    packetEvidence.push({
      key,
      hex: actualHex,
      bytes: frame.length,
      opcode: hex(frame.readUInt16LE(4), 4),
      declaredLength: frame.readUInt16LE(2),
      payloadBytes: frame.length - 8,
      matched: actualHex === expectedHex,
    });
  }
  recorder.equal(
    'packet.fixture',
    'packet.kill.arithmetic_shift',
    'kill builder right-shifts signed raw kind and maps 0xfffe to -1',
    {
      kind0004: packetSet.frames.kill.readInt16LE(12),
      kindfffe: packetSet.frames.killNegativeKind.readInt16LE(12),
    },
    { kind0004: 2, kindfffe: -1 },
  );
  const e128Frames = summaries.e128.binaryEvidence.packetFrames;
  const e128KeyByFrameKey = Object.freeze({
    damage: 'notifyDamage',
    hp: 'updateHp',
    mp: 'updateMana',
    sp: 'updateStamina',
    kill: 'killSpawn',
    corpse: 'spawnToCorpse',
    playerKilled: 'playerKilled',
    badCast: 'badCast',
  });
  const expectedE128ByKey = new Map(
    FRAME_SPECS.map((spec) => [e128KeyByFrameKey[spec.key], spec]),
  );
  const e128PacketEvidence = e128Frames.map((entry) => {
    const spec = expectedE128ByKey.get(entry.id);
    const matched = Boolean(
      spec
      && entry.function === `Do${spec.name}`
      && entry.declaredLength === spec.declaredLength
      && entry.opcode === spec.opcode
      && entry.wireLength === spec.wireLength
      && entry.payloadBytes === spec.payloadLength
      && entry.magic === '0xb38c'
      && entry.headerBytes === 8
      && entry.matched === true,
    );
    recorder.truthy(
      'frozen.summary',
      `packet.e128.${entry.id}`,
      `E128 packetFrames ${entry.id} agrees with E151 frame/opcode lengths`,
      matched,
      { entry, spec },
    );
    return { ...entry, e151Matched: matched };
  });
  const e128ScriptText = frozen.buffers.get('e128_script').toString('utf8');
  const e128DirectFixtureLiteralsPresent = [
    EXACT_PACKET_HEX.damage,
    EXACT_PACKET_HEX.hp,
    EXACT_PACKET_HEX.mp,
    EXACT_PACKET_HEX.sp,
    EXACT_PACKET_HEX.kill,
    EXACT_PACKET_HEX.badCast,
  ].every((literal) => e128ScriptText.includes(literal));
  const e128CorpseFixturePresent =
    e128ScriptText.includes('8cb31e005a003412')
    && e128ScriptText.includes(
      '000102030405060708090a0b0c0d0e0f10111213141516171819',
    );
  const e128PlayerKilledFixturePresent =
    e128ScriptText.includes('8cb334004d003412')
    && e128ScriptText.includes("'aa'.repeat(48)");
  const e128FixtureLiteralsPresent =
    e128DirectFixtureLiteralsPresent
    && e128CorpseFixturePresent
    && e128PlayerKilledFixturePresent;
  recorder.truthy(
    'frozen.summary',
    'packet.e128.literals',
    'E128 frozen verifier contains all eight exact wire fixtures or their exact header/payload expressions',
    e128FixtureLiteralsPresent,
    { e128FixtureLiteralsPresent },
  );
  return {
    dependencies: frozen.evidence,
    frozenSummaries: {
      e86: {
        round: summaries.e86.round,
        assertions: summaries.e86.assertionSummary,
      },
      e95: summaries.e95.summary,
      e100: {
        evidenceId: summaries.e100.evidenceId,
        summary: summaries.e100.summary,
      },
      e118: summaries.e118.summary,
      e125: summaries.e125.summary,
      e128: summaries.e128.summary,
      e130: summaries.e130.summary,
      e150Report: {
        logicalPath: INPUT_BY_ID.e150_report.logicalPath,
        declares87: summaries.e150Text.includes('`87/87`'),
      },
    },
    pe: {
      imageBase: hex(pe.imageBase),
      entryPoint: hex(pe.entryPoint),
      entryPointRva: hex(pe.entryPointRva),
      peOffset: hex(pe.peOffset),
      machine: hex(pe.machine, 4),
      optionalMagic: hex(pe.optionalMagic, 4),
      sectionCount: pe.sectionCount,
      sections: sectionEvidence,
    },
    spans: spanEvidence,
    tables: tableEvidence,
    dispatch: {
      ranges: {
        early: { first: '0x0004', last: '0x001e', tags: 27, targets: 14 },
        low: { first: '0x002c', last: '0x00f0', tags: 197, targets: 127 },
        high: { first: '0x00f2', last: '0x01c4', tags: 211, targets: 133 },
      },
      special: specialEvidence,
      defaultTarget: hex(DEFAULT_DISPATCH_TARGET),
      mappings: dispatchEvidence,
      eventActionBridge: {
        eventDispatchCallSite: '0x47d506',
        eventDispatchTarget: hex(eventDispatchTarget),
        actionRecordCallSite: '0x482cda',
        actionRecordTarget: hex(actionRecordDispatchTarget),
      },
      kindMap: kindMapEvidence,
    },
    anchors: anchorEvidence,
    calls: {
      spans: directCallEvidence,
      directEdges: directCallEdges,
      indirectEdges: indirectCallEdges,
    },
    packets: {
      frames: packetEvidence,
      e128PacketFrames: e128PacketEvidence,
      e128FixtureLiteralsPresent,
    },
    client: pe,
    buffers: frozen.buffers,
  };
}

function verifyExpectedError(recorder, area, id, statement, action, expected) {
  let actual = null;
  try {
    action();
  } catch (error) {
    actual = error?.message ?? String(error);
  }
  recorder.equal(area, id, statement, actual, expected);
}

export function verifyCombatFeedbackModels(recorder) {
  const packetSet = buildPacketFixtureSet();
  const parsed = Object.fromEntries(
    Object.entries(packetSet.frames).map(([key, frame]) => [
      key,
      parseCombatFrame(frame),
    ]),
  );
  recorder.equal(
    'model.frame',
    'model.frame.parse_all',
    'all eight wire frames parse with the common header and exact payload length',
    Object.fromEntries(
      Object.entries(parsed).map(([key, entry]) => [
        key,
        {
          spec: entry.spec,
          opcode: entry.opcodeHex,
          declaredLength: entry.declaredLength,
          wireLength: entry.wireLength,
          payloadLength: entry.payload.length,
          timecode: entry.timecode,
        },
      ]),
    ),
    {
      damage: {
        spec: 'damage',
        opcode: '0x012f',
        declaredLength: 0x0c,
        wireLength: 16,
        payloadLength: 8,
        timecode: 0x1234,
      },
      hp: {
        spec: 'hp',
        opcode: '0x000f',
        declaredLength: 0x10,
        wireLength: 20,
        payloadLength: 12,
        timecode: 0x1234,
      },
      mp: {
        spec: 'mp',
        opcode: '0x0010',
        declaredLength: 0x0a,
        wireLength: 14,
        payloadLength: 6,
        timecode: 0x1234,
      },
      sp: {
        spec: 'sp',
        opcode: '0x0054',
        declaredLength: 0x0a,
        wireLength: 14,
        payloadLength: 6,
        timecode: 0x1234,
      },
      kill: {
        spec: 'kill',
        opcode: '0x0011',
        declaredLength: 0x10,
        wireLength: 20,
        payloadLength: 12,
        timecode: 0x1234,
      },
      killNegativeKind: {
        spec: 'kill',
        opcode: '0x0011',
        declaredLength: 0x10,
        wireLength: 20,
        payloadLength: 12,
        timecode: 0x1234,
      },
      corpse: {
        spec: 'corpse',
        opcode: '0x005a',
        declaredLength: 0x1e,
        wireLength: 34,
        payloadLength: 26,
        timecode: 0x1234,
      },
      playerKilled: {
        spec: 'playerKilled',
        opcode: '0x004d',
        declaredLength: 0x34,
        wireLength: 56,
        payloadLength: 48,
        timecode: 0x1234,
      },
      badCast: {
        spec: 'badCast',
        opcode: '0x000d',
        declaredLength: 0x0e,
        wireLength: 18,
        payloadLength: 10,
        timecode: 0x1234,
      },
    },
  );
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_non_buffer',
    'parser rejects non-Buffer input',
    () => parseCombatFrame('not-a-buffer'),
    'frame must be a Buffer',
  );
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_short_header',
    'parser rejects a frame shorter than the 8-byte header',
    () => parseCombatFrame(Buffer.alloc(7)),
    'frame shorter than 8-byte common header',
  );
  const badMagic = Buffer.from(packetSet.frames.damage);
  badMagic.writeUInt16LE(0x0000, 0);
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_magic',
    'parser rejects a non-0xb38c magic',
    () => parseCombatFrame(badMagic),
    'frame magic mismatch: 0x0000',
  );
  const badOpcode = Buffer.from(packetSet.frames.damage);
  badOpcode.writeUInt16LE(0x0001, 4);
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_unknown_opcode',
    'parser rejects an opcode outside the eight combat-feedback frames',
    () => parseCombatFrame(badOpcode),
    'unsupported combat-feedback opcode: 0x0001',
  );
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_truncated',
    'parser rejects a frame shorter than declaredLength+4',
    () => parseCombatFrame(packetSet.frames.damage.subarray(0, 15)),
    'frame wire length mismatch: actual=15 declared+4=16',
  );
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_trailing',
    'strict parser rejects trailing bytes after declaredLength+4',
    () => parseCombatFrame(
      Buffer.concat([packetSet.frames.damage, Buffer.from([0x00])]),
    ),
    'frame wire length mismatch: actual=17 declared+4=16',
  );
  const wrongDeclared = Buffer.from(packetSet.frames.damage);
  wrongDeclared.writeUInt16LE(0x0d, 2);
  verifyExpectedError(
    recorder,
    'model.frame',
    'model.frame.reject_declared_mismatch',
    'parser rejects a declared length that disagrees with actual bytes',
    () => parseCombatFrame(wrongDeclared),
    'frame wire length mismatch: actual=16 declared+4=17',
  );
  const trailingNonStrict = parseCombatFrame(
    Buffer.concat([packetSet.frames.damage, Buffer.from([0x7f])]),
    { strict: false },
  );
  recorder.equal(
    'model.frame',
    'model.frame.nonstrict_preserves_declared',
    'non-strict parse still reports declared wire length and remaining payload',
    {
      wireLength: trailingNonStrict.wireLength,
      payloadLength: trailingNonStrict.payload.length,
    },
    { wireLength: 16, payloadLength: 9 },
  );
  recorder.equal(
    'model.frame',
    'model.frame.kill_signed_shift',
    'kill fixture preserves signed arithmetic shift and negative transformed attacker kind',
    {
      positive: parsed.kill.payload.readInt16LE(4),
      negative: parsed.killNegativeKind.payload.readInt16LE(4),
    },
    { positive: 2, negative: -1 },
  );
  recorder.equal(
    'model.frame',
    'model.frame.player_payload_offsets',
    'player-killed wire has 48 payload bytes and the builder keeps all 0xaa bytes after the header',
    {
      wireLength: parsed.playerKilled.wireLength,
      payloadLength: parsed.playerKilled.payload.length,
      allAa: parsed.playerKilled.payload.every((byte) => byte === 0xaa),
    },
    { wireLength: 56, payloadLength: 48, allAa: true },
  );

  const damageZero = modelDamageFeedback({
    fields: [0, 0, 0, 0],
    previousLow: [0xffffffff, 0x80000000],
  });
  recorder.equal(
    'model.damage',
    'model.damage.zero_keeps_low',
    'zero wire low pair preserves previous +4c/+50 and formats unsigned-sorted signed32 values',
    {
      updated: damageZero.updated,
      highPair: damageZero.highPair,
      lowPairAfter: damageZero.lowPairAfter,
      sortedLow: damageZero.sortedLow,
      fourValueMode: damageZero.fourValueMode,
      formatted: damageZero.formatted,
    },
    {
      updated: true,
      highPair: [0, 0],
      lowPairAfter: [0xffffffff, 0x80000000],
      sortedLow: [0x80000000, 0xffffffff],
      fourValueMode: false,
      formatted: '-2147483648--1',
    },
  );
  const damagePartial = modelDamageFeedback({
    fields: [7, 0, 0x0001, 0x8000],
    previousLow: [0xffffffff, 0x12345678],
  });
  recorder.equal(
    'model.damage',
    'model.damage.partial_low_four_mode',
    'nonzero low entries overwrite only their own field and both nonzero high entries select four-value mode',
    {
      lowPairAfter: damagePartial.lowPairAfter,
      sortedHigh: damagePartial.sortedHigh,
      sortedLow: damagePartial.sortedLow,
      fourValueMode: damagePartial.fourValueMode,
      formatted: damagePartial.formatted,
    },
    {
      lowPairAfter: [7, 0x12345678],
      sortedHigh: [0x0001, 0x8000],
      sortedLow: [7, 0x12345678],
      fourValueMode: true,
      formatted: '1-32768, 7-305419896',
    },
  );
  const damageHighUnsigned = modelDamageFeedback({
    fields: [10, 20, 0xffff, 0x0001],
  });
  recorder.equal(
    'model.damage',
    'model.damage.high_unsigned_sort',
    'u16 high pair sorts by unsigned order and formats high pair before low pair',
    {
      sortedHigh: damageHighUnsigned.sortedHigh,
      sortedLow: damageHighUnsigned.sortedLow,
      formatted: damageHighUnsigned.formatted,
    },
    {
      sortedHigh: [1, 65535],
      sortedLow: [10, 20],
      formatted: '1-65535, 10-20',
    },
  );
  const damageTwoMode = modelDamageFeedback({
    fields: [10, 20, 0, 5],
  });
  recorder.equal(
    'model.damage',
    'model.damage.two_mode_requires_both_high',
    'one zero high entry still stores high pair but formats only the low pair',
    {
      highPair: damageTwoMode.highPair,
      fourValueMode: damageTwoMode.fourValueMode,
      formatted: damageTwoMode.formatted,
      formatAddress: damageTwoMode.metrics.formatTwoStringAddress,
    },
    {
      highPair: [0, 5],
      fourValueMode: false,
      formatted: '10-20',
      formatAddress: '0x805330',
    },
  );
  recorder.equal(
    'model.damage',
    'model.damage.missing_containers',
    'missing HUD/widget/slot short-circuits with distinct outputs and no low-pair commit',
    {
      noHud: modelDamageFeedback({
        fields: [1, 2, 3, 4],
        hudPresent: false,
      }),
      noWidget: modelDamageFeedback({
        fields: [1, 2, 3, 4],
        feedbackWidgetPresent: false,
      }),
      noSlot: modelDamageFeedback({
        fields: [1, 2, 3, 4],
        feedbackSlotPresent: false,
      }),
    },
    {
      noHud: {
        updated: false,
        trace: ['hud-or-widget-missing'],
        lowPairBefore: [0, 0],
        lowPairAfter: [0, 0],
        highPair: null,
        formatted: null,
      },
      noWidget: {
        updated: false,
        trace: ['hud-or-widget-missing'],
        lowPairBefore: [0, 0],
        lowPairAfter: [0, 0],
        highPair: null,
        formatted: null,
      },
      noSlot: {
        updated: false,
        trace: ['store-high-54-58', 'feedback-slot-5-missing'],
        lowPairBefore: [0, 0],
        lowPairAfter: [0, 0],
        highPair: [3, 4],
        formatted: null,
        faultResidual: 'dereference-of-null-feedback-slot-unexecuted',
      },
    },
  );

  const invalidResourceIds = {};
  const invalidResourceSpawns = {};
  for (const resource of ['hp', 'mp', 'sp']) {
    invalidResourceIds[resource] = modelResourceUpdate({
      resource,
      payload:
        resource === 'hp'
          ? { spawnId: 0, padding: 0, current: 1, max: 2 }
          : { spawnId: 0, current: 1, max: 2 },
      selfId: 1,
      targetId: 1,
      spawn: { rawKind: 2 },
    });
    invalidResourceSpawns[resource] = {
      missing: modelResourceUpdate({
        resource,
        payload:
          resource === 'hp'
            ? { spawnId: 1, padding: 0, current: 1, max: 2 }
            : { spawnId: 1, current: 1, max: 2 },
        selfId: 1,
        targetId: 1,
        spawn: {},
      }).outcome,
      zeroKind: modelResourceUpdate({
        resource,
        payload:
          resource === 'hp'
            ? { spawnId: 1, padding: 0, current: 1, max: 2 }
            : { spawnId: 1, current: 1, max: 2 },
        selfId: 1,
        targetId: 1,
        spawn: { rawKind: 0 },
      }).outcome,
      badPointer: modelResourceUpdate({
        resource,
        payload:
          resource === 'hp'
            ? { spawnId: 1, padding: 0, current: 1, max: 2 }
            : { spawnId: 1, current: 1, max: 2 },
        selfId: 1,
        targetId: 1,
        spawn: { rawKind: 2, badPointer: true },
      }).outcome,
    };
  }
  recorder.equal(
    'model.resource',
    'model.resource.invalid_id',
    'HP/MP/SP reject ID 0; only HP emits its invalid-spawn log format',
    {
      outcomes: Object.fromEntries(
        Object.entries(invalidResourceIds).map(([key, value]) => [
          key,
          value.outcome,
        ]),
      ),
      hpLogged: invalidResourceIds.hp.invalidSpawnLogged,
      hpLogText: invalidResourceIds.hp.logText,
      mpLogged: invalidResourceIds.mp.invalidSpawnLogged,
      spLogged: invalidResourceIds.sp.invalidSpawnLogged,
    },
    {
      outcomes: { hp: 'invalid-id', mp: 'invalid-id', sp: 'invalid-id' },
      hpLogged: true,
      hpLogText: 'Invalid SpawnID(0) at OpUpdateSpawnHp',
      mpLogged: false,
      spLogged: false,
    },
  );
  recorder.equal(
    'model.resource',
    'model.resource.invalid_spawn',
    'HP/MP/SP reject missing, type-zero, and bad-pointer spawn state',
    invalidResourceSpawns,
    {
      hp: {
        missing: 'invalid-spawn',
        zeroKind: 'invalid-spawn',
        badPointer: 'invalid-spawn',
      },
      mp: {
        missing: 'invalid-spawn',
        zeroKind: 'invalid-spawn',
        badPointer: 'invalid-spawn',
      },
      sp: {
        missing: 'invalid-spawn',
        zeroKind: 'invalid-spawn',
        badPointer: 'invalid-spawn',
      },
    },
  );
  const hpSelf = modelResourceUpdate({
    resource: 'hp',
    payload: { spawnId: 7, padding: 0, current: 70, max: 100 },
    selfId: 7,
    targetId: 0,
    spawn: { present: true, rawKind: 2 },
    self: {},
    hud: { barPresent: true, textPresent: true },
  });
  recorder.equal(
    'model.resource',
    'model.resource.hp_self',
    'HP self writes +54/+4c and spawn+198/+19c, then updates bar and text widgets',
    {
      outcome: hpSelf.outcome,
      selfSpawnMatch: hpSelf.selfSpawnMatch,
      writes: hpSelf.writes,
      commands: hpSelf.commands,
      trace: hpSelf.trace,
    },
    {
      outcome: 'processed',
      selfSpawnMatch: true,
      writes: {
        self: { '+0x54': 70, '+0x4c': 100 },
        spawn: { '+0x198': 70, '+0x19c': 100 },
      },
      commands: [
        {
          helper: '4ec770',
          current: 70,
          max: 100,
          flags: { ec: 0x1a, f0: 0x0c, f8: 7 },
          metricHelper: '4ecbb0',
        },
        {
          helper: '5137f0',
          slot: 0x14,
          args: [0, 100],
          format: '%i',
          vtable: [0x0c, 0x64],
        },
      ],
      trace: [
        'dispatch-4ec770',
        'spawn-guard-pass',
        'self-write-hp',
        'spawn-write-198-19c',
      ],
    },
  );
  const hpPeer = modelResourceUpdate({
    resource: 'hp',
    payload: { spawnId: 8, padding: 0, current: 80, max: 120 },
    selfId: 7,
    targetId: 0,
    spawn: { present: true, rawKind: 2 },
    self: {},
    hud: { barPresent: true, textPresent: true },
  });
  recorder.equal(
    'model.resource',
    'model.resource.hp_peer',
    'HP peer never writes self fields/widgets but always writes spawn resource fields',
    {
      selfSpawnMatch: hpPeer.selfSpawnMatch,
      writes: hpPeer.writes,
      commands: hpPeer.commands,
      targetPercent: hpPeer.targetPercent,
    },
    {
      selfSpawnMatch: false,
      writes: {
        spawn: { '+0x198': 80, '+0x19c': 120 },
      },
      commands: [],
      targetPercent: null,
    },
  );
  const mapEvidence = Array.from({ length: 13 }, (_, index) =>
    mapSpawnRawKind(0x64 + index));
  recorder.equal(
    'model.resource',
    'model.resource.kind_map_all',
    '411cf0 mapping maps 0x64..0x6e and 0x70 to 8 while preserving 0x6f and other values',
    {
      table: mapEvidence,
      raw8: mapSpawnRawKind(8),
      raw0x71: mapSpawnRawKind(0x71),
    },
    {
      table: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 0x6f, 8],
      raw8: 8,
      raw0x71: 0x71,
    },
  );
  recorder.equal(
    'model.resource',
    'model.resource.hp_target_ratio',
    'HP target ratio uses current*36 signed idiv, special -1, max=0 fallback, and signed truncation',
    {
      mappedSpecial: computeHpTargetPercent({
        rawKind: 0x64,
        subkind: 7,
        current: 25,
        max: 100,
      }),
      rawEightSpecial: computeHpTargetPercent({
        rawKind: 8,
        subkind: 8,
        current: 25,
        max: 100,
      }),
      rawEightNormal: computeHpTargetPercent({
        rawKind: 8,
        subkind: 6,
        current: 25,
        max: 100,
      }),
      unmapped6f: computeHpTargetPercent({
        rawKind: 0x6f,
        subkind: 7,
        current: 25,
        max: 100,
      }),
      zeroMax: computeHpTargetPercent({
        rawKind: 2,
        subkind: 0,
        current: 0,
        max: 0,
      }),
      fractional: computeHpTargetPercent({
        rawKind: 2,
        subkind: 0,
        current: 1,
        max: 2,
      }),
      negativeCurrent: computeHpTargetPercent({
        rawKind: 2,
        subkind: 0,
        current: 0xffffffff,
        max: 2,
      }),
    },
    {
      mappedSpecial: -1,
      rawEightSpecial: -1,
      rawEightNormal: 9,
      unmapped6f: 9,
      zeroMax: 100,
      fractional: 18,
      negativeCurrent: -18,
    },
  );
  recorder.equal(
    'model.resource',
    'model.resource.hp_target_overflow',
    'signed idiv INT_MIN/-1 overflow is surfaced instead of silently returning a number',
    computeHpTargetPercent({
      rawKind: 2,
      subkind: 0,
      current: 0x20000000,
      max: 0xffffffff,
    }),
    {
      fault: 'idiv-overflow',
      mappedKind: 2,
      rawNumerator: -2147483648,
      denominator: -1,
    },
  );
  const hpPartyIds = [9, 10, 11, 12, 13, 14, 15, 16];
  const hpPartyRecordIds = [109, 110, 111, 112, 113, 114, 115, 116];
  const hpPartyHit = modelResourceUpdate({
    resource: 'hp',
    payload: { spawnId: 16, padding: 0, current: 40, max: 80 },
    selfId: 1,
    targetId: 0,
    spawn: { present: true, rawKind: 2 },
    self: {
      partyActive: true,
      partyIds: hpPartyIds,
      partyRecordIds: hpPartyRecordIds,
      partyOldMax: 77,
    },
    hud: {
      partyWidgetPresent: true,
      partyCommitWidgetPresent: true,
    },
  });
  const hpPartyMiss = modelResourceUpdate({
    resource: 'hp',
    payload: { spawnId: 99, padding: 0, current: 40, max: 80 },
    selfId: 1,
    targetId: 0,
    spawn: { present: true, rawKind: 2 },
    self: {
      partyActive: true,
      partyIds: [...hpPartyIds, 99],
      partyRecordIds: [...hpPartyRecordIds, 199],
      partyOldMax: 77,
    },
    hud: {
      partyWidgetPresent: true,
      partyCommitWidgetPresent: true,
    },
  });
  recorder.equal(
    'model.resource',
    'model.resource.hp_party',
    'party lookup scans exactly eight slots, commits only on hit, and preserves old max at +c8',
    {
      hit: {
        partyMatch: hpPartyHit.partyMatch,
        commands: hpPartyHit.commands,
        traceTail: hpPartyHit.trace.slice(-3),
      },
      miss: {
        partyMatch: hpPartyMiss.partyMatch,
        commands: hpPartyMiss.commands,
        traceTail: hpPartyMiss.trace.slice(-1),
      },
    },
    {
      hit: {
        partyMatch: { index: 7, partyId: 116 },
        commands: [
          {
            helper: '51cfe0',
            partyId: 116,
            current: 40,
            max: 80,
            fields: { '+0xc8': 77, '+0x50': 40, '+0x54': 80 },
          },
          {
            commitPath: 'hud+15c->+48',
            commitHelper: '51ced0',
            partyWidget: 'hud+118',
          },
        ],
        traceTail: ['party-hit', 'party-write', 'party-commit'],
      },
      miss: {
        partyMatch: null,
        commands: [],
        traceTail: ['party-miss'],
      },
    },
  );
  const mpSelf = modelResourceUpdate({
    resource: 'mp',
    payload: { spawnId: 7, current: 30, max: 60 },
    selfId: 7,
    targetId: 7,
    spawn: { present: true, rawKind: 2 },
    self: {},
    hud: { barPresent: true, textPresent: true },
  });
  const spParty = modelResourceUpdate({
    resource: 'sp',
    payload: { spawnId: 10, current: 20, max: 50 },
    selfId: 1,
    targetId: 10,
    spawn: { present: true, rawKind: 2 },
    self: {
      partyActive: true,
      partyIds: hpPartyIds,
      partyRecordIds: hpPartyRecordIds,
    },
    hud: {
      partyWidgetPresent: true,
      partyCommitWidgetPresent: true,
    },
  });
  recorder.equal(
    'model.resource',
    'model.resource.mp_sp_asymmetry',
    'MP/SP write only self/party fields and never write peer spawn+198/+19c or HP target ratio',
    {
      mp: {
        writes: mpSelf.writes,
        commands: mpSelf.commands,
        targetPercent: mpSelf.targetPercent,
      },
      sp: {
        writes: spParty.writes,
        commands: spParty.commands,
        targetPercent: spParty.targetPercent,
      },
    },
    {
      mp: {
        writes: {
          self: { '+0x58': 30, '+0x50': 60 },
          spawn: { '+0x198': 'unchanged', '+0x19c': 'unchanged' },
        },
        commands: [
          {
            helper: '4ec810',
            current: 30,
            max: 60,
            flags: { fc: 0x1a, '100': 0x18, '108': 6 },
            metricHelper: '4ecc90',
          },
          {
            helper: '513860',
            slot: 0x15,
            args: [0, 60],
            format: '%i',
            vtable: [0x0c, 0x64],
          },
        ],
        targetPercent: null,
      },
      sp: {
        writes: {
          spawn: { '+0x198': 'unchanged', '+0x19c': 'unchanged' },
        },
        commands: [
          {
            helper: '51d040',
            partyId: 110,
            current: 20,
            max: 50,
            fields: { '+0x60': 50, '+0x64': 20 },
          },
          {
            commitPath: 'hud+15c->+48',
            commitHelper: '51ced0',
            partyWidget: 'hud+118',
          },
        ],
        targetPercent: null,
      },
    },
  );

  const deathBaseSpawn = {
    present: true,
    rawKind: 2,
    subkind: 0,
    f0: 0,
    artKind: 0x67,
    value5a8Present: true,
    storedNameFirstByte: 0x41,
    value5b0Present: false,
    secondaryTargetF4: 0,
  };
  const deathBasePayload = { victimId: 2, corpseNameBytes: Buffer.alloc(24, 0) };
  const invalidDeathIds = [0, 8001].map((victimId) =>
    modelDeathFeedback({
      opcode: 0x0011,
      payload: { victimId },
      selfId: 1,
      targetId: 0,
      spawn: deathBaseSpawn,
    }).outcome);
  const invalidDeathSpawns = [
    { ...deathBaseSpawn, present: false },
    { ...deathBaseSpawn, badPointer: true },
    { ...deathBaseSpawn, rawKind: 0 },
  ].map((spawn) =>
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathBasePayload,
      selfId: 1,
      targetId: 0,
      spawn,
    }).outcome);
  recorder.equal(
    'model.death',
    'model.death.id_and_spawn_guards',
    'kill/corpse reject out-of-range IDs and missing/type-zero/bad spawn state',
    { invalidDeathIds, invalidDeathSpawns },
    {
      invalidDeathIds: ['invalid-id', 'invalid-id'],
      invalidDeathSpawns: [
        'invalid-spawn',
        'invalid-spawn',
        'invalid-spawn',
      ],
    },
  );
  const rejectedKinds = [5, 6, 7, 8].map((rawKind) =>
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathBasePayload,
      selfId: 1,
      targetId: 0,
      spawn: { ...deathBaseSpawn, rawKind, subkind: rawKind === 8 ? 7 : 0 },
    }).outcome);
  const allowedType8 = [1, 2, 5, 6, 10, 12].map((subkind) =>
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathBasePayload,
      selfId: 1,
      targetId: 0,
      spawn: { ...deathBaseSpawn, rawKind: 8, subkind },
    }).outcome);
  recorder.equal(
    'model.death',
    'model.death.kind_and_type8_gates',
    'raw kinds 5/6/7 reject, raw kind 8 allows only subtype set {1,2,5,6,10,12}',
    { rejectedKinds, allowedType8 },
    {
      rejectedKinds: [
        'rejected-kind',
        'rejected-kind',
        'rejected-kind',
        'rejected-kind',
      ],
      allowedType8: [
        'kill-processed',
        'kill-processed',
        'kill-processed',
        'kill-processed',
        'kill-processed',
        'kill-processed',
      ],
    },
  );
  const mappedSkips = [1, 3, 4].map((rawKind) =>
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathBasePayload,
      selfId: 1,
      targetId: 0,
      spawn: { ...deathBaseSpawn, rawKind },
    }).outcome);
  const mappedClass8 = modelDeathFeedback({
    opcode: 0x0011,
    payload: deathBasePayload,
    selfId: 1,
    targetId: 0,
    spawn: { ...deathBaseSpawn, rawKind: 0x64 },
  });
  const staleDeath = modelDeathFeedback({
    opcode: 0x0011,
    payload: deathBasePayload,
    selfId: 1,
    targetId: 0,
    spawn: { ...deathBaseSpawn, f0: 0x201 },
  });
  recorder.equal(
    'model.death',
    'model.death.mapped_kind_and_stale_flag',
    'mapped kinds 1/3/4 skip mutation and f0&0x200 skips duplicate corpse mutation',
    {
      mappedSkips,
      mappedClass8: {
        outcome: mappedClass8.outcome,
        mappedKind: mappedClass8.mappedKind,
      },
      stale: {
        outcome: staleDeath.outcome,
        staleSkip: staleDeath.staleSkip,
        f0After: staleDeath.f0After,
        mutationSkipped: staleDeath.mutationSkipped,
      },
    },
    {
      mappedSkips: [
        'skipped-corpsename-and-flag',
        'skipped-corpsename-and-flag',
        'skipped-corpsename-and-flag',
      ],
      mappedClass8: { outcome: 'kill-processed', mappedKind: 8 },
      stale: {
        outcome: 'processed-already-stale',
        staleSkip: true,
        f0After: 0x201,
        mutationSkipped: true,
      },
    },
  );
  const killMutation = modelDeathFeedback({
    opcode: 0x0011,
    payload: decodeKillPayload(packetSet.frames.kill.subarray(8)),
    selfId: 1,
    targetId: 0,
    spawn: deathBaseSpawn,
  });
  const killNoName = modelDeathFeedback({
    opcode: 0x0011,
    payload: deathBasePayload,
    selfId: 1,
    targetId: 0,
    spawn: { ...deathBaseSpawn, storedNameFirstByte: 0 },
  });
  const corpsePayload = decodeCorpsePayload(
    packetSet.frames.corpse.subarray(8),
  );
  const corpsePayloadNamed = {
    ...corpsePayload,
    corpseNameBytes: Buffer.from('415243', 'hex'),
  };
  const corpseMutation = modelDeathFeedback({
    opcode: 0x005a,
    payload: corpsePayloadNamed,
    selfId: 99,
    targetId: 0,
    spawn: {
      ...deathBaseSpawn,
      value5b0Present: true,
      ea: 0x1122,
    },
    actor: {
      groupPresent: true,
      ctxDc: 0x33445566,
    },
  });
  recorder.equal(
    'model.death',
    'model.death.kill_and_corpse_mutation',
    'kill/corpse select spawn+5a vs wire+0xa, copy 24 bytes, emit corpse group args, and set final f0=0x202',
    {
      kill: {
        outcome: killMutation.outcome,
        storedNameSource: killMutation.storedNameSource,
        nameCopied: killMutation.mutation?.nameCopied,
        copiedNameBytes: killMutation.mutation?.copiedNameBytes,
        newKind: killMutation.mutation?.newKind,
        f0After: killMutation.f0After,
        fields: killMutation.mutation?.fields,
        ignored: killMutation.corpseNameIgnoredWireFields,
      },
      killNoName: {
        nameCopied: killNoName.mutation?.nameCopied,
        copiedNameBytes: killNoName.mutation?.copiedNameBytes,
        nameField: killNoName.mutation?.fields['+0x5a'],
      },
      corpse: {
        outcome: corpseMutation.outcome,
        storedNameSource: corpseMutation.storedNameSource,
        nameCopied: corpseMutation.mutation?.nameCopied,
        corpseGroupCall: corpseMutation.corpseGroupCall,
        f0After: corpseMutation.f0After,
      },
    },
    {
      kill: {
        outcome: 'kill-processed',
        storedNameSource: 'spawn+0x5a',
        nameCopied: true,
        copiedNameBytes: 24,
        newKind: 4,
        f0After: 0x202,
        fields: {
          '+0x5a': 'copied-24-bytes',
          '+0x72': 0,
          '+0x8c': 'wide-17',
          '+0xae': 0,
          '+0xde': 0,
          '+0x5a0': 3,
          '+0xf4': 0,
          '+0xf0': 0x202,
          '+0x18c': 0,
        },
        ignored: [
          'argument3',
          'transformedAttackerKind',
          'padding',
          'attackerId',
        ],
      },
      killNoName: {
        nameCopied: false,
        copiedNameBytes: 0,
        nameField: 'unchanged-or-supplied-pointer',
      },
      corpse: {
        outcome: 'corpse-processed',
        storedNameSource: 'wire+0xa',
        nameCopied: true,
        corpseGroupCall: {
          helper: '4ad3f0',
          args: [
            'group',
            'spawn+5b0',
            0x1122,
            0x12,
            1,
            0x33445566,
            0,
            0,
            0,
          ],
        },
        f0After: 0x202,
      },
    },
  );
  const corpseEarlyReturn = modelDeathFeedback({
    opcode: 0x005a,
    payload: corpsePayloadNamed,
    selfId: 99,
    targetId: 0,
    spawn: {
      ...deathBaseSpawn,
      value5a8Present: false,
      f0: 1,
    },
  });
  recorder.equal(
    'model.death',
    'model.death.corpse_5a8_early_return',
    '40e830 early-returns when spawn+5a8 is zero while outer handler still applies f0|0x200',
    {
      outcome: corpseEarlyReturn.outcome,
      statusCleanupCalled: corpseEarlyReturn.statusCleanupCalled,
      mutationSkipped: corpseEarlyReturn.mutationSkipped,
      mutationSkipReason: corpseEarlyReturn.mutationSkipReason,
      f0After: corpseEarlyReturn.f0After,
    },
    {
      outcome: 'processed-mutation-skipped',
      statusCleanupCalled: true,
      mutationSkipped: true,
      mutationSkipReason: 'spawn+0x5a8-zero',
      f0After: 0x201,
    },
  );
  const targetAndSelfDeath = modelDeathFeedback({
    opcode: 0x0011,
    payload: { victimId: 1 },
    selfId: 1,
    targetId: 1,
    spawn: { ...deathBaseSpawn, secondaryTargetF4: 0x80 },
    self: {
      byte5d: 0x0b,
      secondaryTargetId: 5,
    },
    hud: {
      present: true,
      deathWidgetPresent: true,
      widgetByte5d: 0x0e,
      eventWidget234Present: true,
      widget190Present: true,
      widget11cPresent: true,
    },
    general: {
      controllerPresent: true,
      controllerHasD4: true,
      ctx32a: true,
      ctx324: 2,
    },
    actor: {
      groupPresent: true,
      groupSlots: [null, { head: 2 }, null],
      lookupResult: 1,
    },
  });
  recorder.equal(
    'model.death',
    'model.death.target_and_self_death_ui',
    'victim matching both target and self executes target cleanup, secondary cleanup, group dispatch, and five-gate death UI',
    {
      victimIsTarget: targetAndSelfDeath.victimIsTarget,
      victimIsSelf: targetAndSelfDeath.victimIsSelf,
      targetClear: targetAndSelfDeath.targetClear,
      secondaryTargetCleanup: targetAndSelfDeath.secondaryTargetCleanup,
      selfDeath: targetAndSelfDeath.selfDeath,
      outcome: targetAndSelfDeath.outcome,
    },
    {
      victimIsTarget: true,
      victimIsSelf: true,
      targetClear: {
        selfTargetCleared: true,
        targetBar: ['4f1e00', 0, 1, 0xff],
        hudTargetClear: ['5105c0', 0, 0],
        targetWidgetClear: true,
        deathWidgetClear: ['4dae20', 0],
        targetPercentReset: ['4f1cb0', 0, 100],
      },
      secondaryTargetCleanup: {
        client39c: 0,
        spawnF4: 0,
        spawn5a0Or: 1,
        timerMode: 'clear32a-set328',
      },
      selfDeath: {
        groupDispatch: {
          entryIndex: 1,
          setEntryPlus10: 1,
          groupCall: '4ad830',
        },
        deathUiGates: {
          hudDeathWidgetAndState: true,
          controllerGate: true,
          selfByte5d: true,
          hudEventWidget: true,
        },
        deathEventTriggered: true,
        deathEventArgs: [0x78, 0x14, 0, 0x1f4, 0, 0],
        hudMessage343: ['4fbbf0', 0x343],
        hud190Call: '54e1c0',
        hud11cCall: ['519d40', 1],
      },
      outcome: 'kill-processed',
    },
  );
  const noHudSelfDeath = modelDeathFeedback({
    opcode: 0x0011,
    payload: { victimId: 1 },
    selfId: 1,
    targetId: 0,
    spawn: deathBaseSpawn,
    self: { byte5d: 0 },
    hud: {
      present: false,
      deathWidgetPresent: true,
      widgetByte5d: 0,
      eventWidget234Present: true,
    },
    general: { controllerPresent: false },
  });
  const controllerGateFail = modelDeathFeedback({
    opcode: 0x0011,
    payload: { victimId: 1 },
    selfId: 1,
    targetId: 0,
    spawn: deathBaseSpawn,
    self: { byte5d: 0 },
    hud: {
      present: true,
      deathWidgetPresent: true,
      widgetByte5d: 0,
      eventWidget234Present: true,
    },
    general: { controllerPresent: true, controllerHasD4: false },
  });
  recorder.equal(
    'model.death',
    'model.death.self_death_gates',
    '5a6 self-death event requires HUD presence and all four inner predicates while 4fbbf0 remains unconditional',
    {
      noHudGates: noHudSelfDeath.selfDeath.deathUiGates,
      noHudTriggered: noHudSelfDeath.selfDeath.deathEventTriggered,
      noHudMessage: noHudSelfDeath.selfDeath.hudMessage343,
      controllerGates: controllerGateFail.selfDeath.deathUiGates,
      controllerTriggered: controllerGateFail.selfDeath.deathEventTriggered,
      controllerMessage: controllerGateFail.selfDeath.hudMessage343,
    },
    {
      noHudGates: {
        hudDeathWidgetAndState: false,
        controllerGate: true,
        selfByte5d: true,
        hudEventWidget: true,
      },
      noHudTriggered: false,
      noHudMessage: ['4fbbf0', 0x343],
      controllerGates: {
        hudDeathWidgetAndState: true,
        controllerGate: false,
        selfByte5d: true,
        hudEventWidget: true,
      },
      controllerTriggered: false,
      controllerMessage: ['4fbbf0', 0x343],
    },
  );
  const artEarlyFlags = [0x67, 0x68, 0x69, 0x6a].map((artKind) =>
    modelDeathFeedback({
      opcode: 0x0011,
      payload: deathBasePayload,
      selfId: 1,
      targetId: 0,
      spawn: { ...deathBaseSpawn, artKind },
    }).statusCleanupEarlyArtReturn);
  recorder.equal(
    'model.death',
    'model.death.art_early_classes',
    '405460 art-class 0x67/0x69/0x6a branch is represented distinctly from 0x68',
    artEarlyFlags,
    [true, false, true, true],
  );

  const playerPayload = Buffer.alloc(48);
  for (let index = 0; index < playerPayload.length; index += 1) {
    playerPayload[index] = (0x10 + index) & 0xff;
  }
  playerPayload.writeUInt16LE(0xbeef, 44);
  playerPayload.writeUInt16LE(0xdead, 46);
  const playerResult = modelPlayerKilled({
    payload48: playerPayload,
    selfId: 0x1234,
    hud: { present: true, ecPresent: true },
    group: {
      present: true,
      slots: [
        { plus0: 1, plus10: 1 },
        { plus0: 5, plus10: 1 },
        { plus0: 7, plus10: 1 },
        { plus0: 9, plus10: 1 },
      ],
    },
    conn: { flag44: true },
    connectResult: true,
  });
  recorder.equal(
    'model.playerKilled',
    'model.playerKilled.offsets_and_routes',
    'PlayerKilled copies wire+14..+33, reads u16 wire+34, ignores prefix/suffix, and caps group pre-actions at three slots',
    {
      copied32Hex: playerResult.copied32Hex,
      token: playerResult.reconnectToken,
      prefix: playerResult.ignoredPayloadPrefixHex,
      suffix: playerResult.ignoredPayloadSuffixHex,
      active: playerResult.activeGroupSlotIndices,
      actions: playerResult.groupPreActions,
      deathUi: playerResult.deathUiCall,
      close: playerResult.closeCalled,
      connect: playerResult.connectCalled,
      succeeded: playerResult.connectSucceeded,
      connOk: playerResult.connOkCalled,
      spawnReset: playerResult.spawnReset,
    },
    {
      copied32Hex: playerPayload.subarray(12, 44).toString('hex'),
      token: 0xbeef,
      prefix: playerPayload.subarray(0, 12).toString('hex'),
      suffix: playerPayload.subarray(46, 48).toString('hex'),
      active: [0, 1, 2],
      actions: [
        { slotIndex: 0, helper: '4ad830' },
        { slotIndex: 1, helper: '4ad830' },
        { slotIndex: 2, helper: '4ad830' },
      ],
      deathUi: '533510',
      close: true,
      connect: true,
      succeeded: true,
      connOk: true,
      spawnReset: {
        range: [1, 8000],
        callsClearForTypeNonzero: true,
        clearsTypeAndDecrementsCount: true,
        clearsCountAndTailFields: true,
      },
    },
  );
  const playerFailed = modelPlayerKilled({
    payload48: playerPayload,
    hud: { present: false, ecPresent: true },
    group: {
      present: false,
      slots: [{ plus0: 1, plus10: 1 }],
    },
    conn: { flag44: false },
    connectResult: false,
  });
  recorder.equal(
    'model.playerKilled',
    'model.playerKilled.flag_and_failure_paths',
    'HUD presence gates death UI, absent group skips pre-actions/reset, close flag skips 49da00, and failed connect skips 49e160',
    {
      deathUi: playerFailed.deathUiCall,
      active: playerFailed.activeGroupSlotIndices,
      groupReset: playerFailed.groupReset,
      close: playerFailed.closeCalled,
      connect: playerFailed.connectCalled,
      succeeded: playerFailed.connectSucceeded,
      connOk: playerFailed.connOkCalled,
      connOkHelper: playerFailed.connOkHelper,
      connectArgs: playerFailed.connectArgs,
    },
    {
      deathUi: null,
      active: [],
      groupReset: false,
      close: false,
      connect: true,
      succeeded: false,
      connOk: false,
      connOkHelper: null,
      connectArgs: {
        hostConfigOffset: 0x37ac,
        commandWord: 0x468,
        selector: 0,
        forcedAfterClose: true,
      },
    },
  );

  const badCastBasePayload = {
    spawnId: 5,
    spellId: 0x0304,
    timeId: 0x0506,
    cause: 7,
    targetId: 0x090a,
  };
  const badCastBaseSpawn = {
    present: true,
    rawKind: 2,
    artKind: 0x71,
    value5b0Present: true,
    f0: 0,
  };
  const primarySlots = Array.from({ length: 10 }, () => null);
  primarySlots[3] = { plus60: 0x0304, plus64: 0x0506, plus68: 1 };
  const badCastBase = modelBadCast({
    payload: badCastBasePayload,
    selfId: 1,
    spawn: badCastBaseSpawn,
    message: { mode: 0, localId: 1, partyIds: [] },
    castSlots: primarySlots,
  });
  recorder.equal(
    'model.badCast',
    'model.badCast.cleanup_and_primary_match',
    'BadCast non-self non-Cause4 builds errorID 0x94+Cause, skips message, matches primary cast slot, calls both cleanups, and clears spawn+34',
    {
      outcome: badCastBase.outcome,
      selfEarlyActions: badCastBase.selfEarlyActions,
      messageAttempt: badCastBase.messageAttempt,
      errorId: badCastBase.errorId,
      strangeLog: badCastBase.strangeLog,
      cleanup: badCastBase.cleanup,
      endLog: badCastBase.endLog,
    },
    {
      outcome: 'cleanup-processed',
      selfEarlyActions: null,
      messageAttempt: null,
      errorId: 0x9b,
      strangeLog: false,
      cleanup: {
        skipped: false,
        castSlot: {
          matchedIndex: 3,
          mode: 'primary',
          primaryIndex: 3,
          fallbackIndex: -1,
          clearHelper: '430520',
          clearIndex: 3,
        },
        castHelper: '40f9d0',
        castMatchHelper: '4303f0',
        castClearHelper: '430520',
        artCleanupCalled: true,
        artCleanupHelper: '4038a0',
        artKind: 0x71,
        artValue5b0Present: true,
        artSpawn5a0Flag4: false,
        artCleanupEvent: ['420730', 0x13, 0],
        artFollowups: ['40cc00', '407170', '403f20'],
        spawnField34Cleared: true,
      },
      endLog: true,
    },
  );
  const badCastSkillMiss = modelBadCast({
    payload: badCastBasePayload,
    skillLookupFound: false,
    selfId: 5,
    spawn: badCastBaseSpawn,
    castSlots: primarySlots,
  });
  const badCastUnreadable = modelBadCast({
    payload: badCastBasePayload,
    badReadLocalSkillCopy: true,
    selfId: 1,
    spawn: badCastBaseSpawn,
    castSlots: primarySlots,
  });
  recorder.equal(
    'model.badCast',
    'model.badCast.lookup_and_copy_guards',
    'skill lookup miss ends immediately, and unreadable 0xb70 skill copy ends before spawn validation',
    {
      miss: {
        outcome: badCastSkillMiss.outcome,
        trace: badCastSkillMiss.trace,
        cleanup: badCastSkillMiss.cleanup,
        endLog: badCastSkillMiss.endLog,
      },
      unreadable: {
        outcome: badCastUnreadable.outcome,
        trace: badCastUnreadable.trace,
        cleanup: badCastUnreadable.cleanup,
        endLog: badCastUnreadable.endLog,
      },
    },
    {
      miss: {
        outcome: 'skill-miss',
        trace: ['log-badcast-entry', 'skill-lookup-miss', 'log-null-end'],
        cleanup: null,
        endLog: true,
      },
      unreadable: {
        outcome: 'skill-copy-unreadable',
        trace: [
          'log-badcast-entry',
          'skill-lookup-hit',
          'skill-copy-isbadreadptr',
          'log-unreadable-end',
        ],
        cleanup: null,
        endLog: true,
      },
    },
  );
  const selfEarlyActions = modelBadCast({
    payload: { ...badCastBasePayload, spawnId: 5 },
    badReadLocalSkillCopy: true,
    localSkillField1d2: 1,
    hud: { present: true, widget1c4Present: true, widgetAcPresent: true },
    selfId: 5,
    spawn: { present: false },
    castSlots: primarySlots,
  });
  const nonselfUnreadable = modelBadCast({
    payload: badCastBasePayload,
    badReadLocalSkillCopy: true,
    localSkillField1d2: 1,
    hud: { present: true, widget1c4Present: true, widgetAcPresent: true },
    selfId: 1,
    spawn: { present: false },
    castSlots: primarySlots,
  });
  recorder.equal(
    'model.badCast',
    'model.badCast.self_early_actions',
    'self skill hit performs duration and HUD spell cleanup before unreadable or spawn guards, while non-self does not',
    {
      selfOutcome: selfEarlyActions.outcome,
      selfActions: selfEarlyActions.selfEarlyActions,
      nonselfActions: nonselfUnreadable.selfEarlyActions,
    },
    {
      selfOutcome: 'skill-copy-unreadable',
      selfActions: {
        timerCall: {
          helper: '536bd0',
          globalControl: '0x814bc8',
          arg1: 1,
          arg2: 0,
          duration: 100,
          feedbackSlotMethod: 2,
        },
        hudSpellClearCall: {
          helper: '4f9040',
          spellId: 0x0304,
          filter: 'hud+ac entry+4 == SpellId',
          stride: 0x0c,
          refreshHelpers: ['51fbe0', '5218a0'],
        },
      },
      nonselfActions: null,
    },
  );
  const invalidBadCastIds = [0, 8001].map((spawnId) =>
    modelBadCast({
      payload: { ...badCastBasePayload, spawnId },
      selfId: 1,
      spawn: badCastBaseSpawn,
    }).outcome);
  const invalidBadCastSpawns = [
    { present: false },
    { ...badCastBaseSpawn, badPointer: true },
    ...([0, 5, 6, 7, 8].map((rawKind) => ({
      ...badCastBaseSpawn,
      rawKind,
    }))),
  ].map((spawn) =>
    modelBadCast({
      payload: badCastBasePayload,
      selfId: 1,
      spawn,
    }).outcome);
  recorder.equal(
    'model.badCast',
    'model.badCast.id_and_spawn_guards',
    'BadCast rejects ID 0/8001 and missing/bad/type-zero/excluded kinds 5,6,7,8',
    { invalidBadCastIds, invalidBadCastSpawns },
    {
      invalidBadCastIds: ['invalid-spawn-id', 'invalid-spawn-id'],
      invalidBadCastSpawns: Array(7).fill('invalid-spawn'),
    },
  );
  const badCastSelfMessage = modelBadCast({
    payload: {
      ...badCastBasePayload,
      spawnId: 1,
      cause: 0,
      targetId: 9,
    },
    selfId: 1,
    spawn: badCastBaseSpawn,
    message: { mode: 0, localId: 1, partyIds: [] },
    castSlots: primarySlots,
  });
  const badCastStrange = modelBadCast({
    payload: { ...badCastBasePayload, cause: 0x1a },
    selfId: 1,
    spawn: badCastBaseSpawn,
    castSlots: primarySlots,
  });
  const badCastCause8 = modelBadCast({
    payload: { ...badCastBasePayload, spawnId: 1, cause: 8 },
    selfId: 1,
    spawn: badCastBaseSpawn,
    message: { mode: 0, localId: 1, partyIds: [] },
    castSlots: primarySlots,
  });
  recorder.equal(
    'model.badCast',
    'model.badCast.cause_branches',
    'self Cause<0x1a sends message, Cause>=0x1a only logs strange, and Cause=8 skips cleanup while still allowing prior message',
    {
      selfMessage: {
        errorId: badCastSelfMessage.errorId,
        message: badCastSelfMessage.messageAttempt,
        outcome: badCastSelfMessage.outcome,
      },
      strange: {
        errorId: badCastStrange.errorId,
        strangeLog: badCastStrange.strangeLog,
        message: badCastStrange.messageAttempt,
        cleanupSkipped: badCastStrange.cleanup?.skipped,
      },
      cause8: {
        errorId: badCastCause8.errorId,
        strangeLog: badCastCause8.strangeLog,
        messageErrorId: badCastCause8.messageAttempt?.errorId,
        messagePassed: badCastCause8.messageAttempt?.messageGate?.passed,
        cleanup: badCastCause8.cleanup,
        outcome: badCastCause8.outcome,
      },
    },
    {
      selfMessage: {
        errorId: 0x94,
        message: {
          errorId: 0x94,
          branch: 'self',
          distance: null,
          distanceFormula: 'x87-3d-euclidean-fcomp-c0-only',
          messageGate: {
            mode: 0,
            normalizedMode: 0,
            firstParty: false,
            secondParty: false,
            selectorCalled: true,
            selectorFlag: 0,
            selectorIndex: 0x94 * 33,
            selectorSlotOffset: 4 + 0x94 * 33 * 4,
            formatIndex: 0x94 * 33,
            formatSlotOffset: 0x0c + 0x94 * 0x108,
            passed: true,
            messagePresented: true,
            reason: 'direct-self-or-target-match',
            vsprintfArgs: {
              suppliedFormalArgs: 3,
              varargBase: 'unobserved-caller-stack-slots',
              runtimeTextClaim: false,
            },
          },
          formatCall: ['4fb610', 0x94],
        },
        outcome: 'cleanup-processed',
      },
      strange: {
        errorId: null,
        strangeLog: true,
        message: null,
        cleanupSkipped: false,
      },
      cause8: {
        errorId: 0x9c,
        strangeLog: false,
        messageErrorId: 0x9c,
        messagePassed: true,
        cleanup: {
          skipped: true,
          castSlot: null,
          artCleanupCalled: false,
          spawnField34Cleared: false,
        },
        outcome: 'cause8-cleanup-skipped',
      },
    },
  );
  const distanceCases = [
    { label: 'near3d', victim: [3, 4, 12], player: [0, 0, 0] },
    { label: 'threshold', victim: [2000, 0, 0], player: [0, 0, 0] },
    { label: 'far', victim: [2000.5, 0, 0], player: [0, 0, 0] },
    { label: 'nan', victim: [NaN, 0, 0], player: [0, 0, 0] },
  ];
  const distanceResults = Object.fromEntries(
    distanceCases.map(({ label, victim, player }) => {
      const result = modelBadCast({
        payload: { ...badCastBasePayload, cause: 4 },
        selfId: 1,
        spawn: badCastBaseSpawn,
        positions: { player, victim },
        message: { mode: 0, localId: 1, partyIds: [] },
      });
      return [
        label,
        result.messageAttempt
          ? {
              errorId: result.messageAttempt.errorId,
              branch: result.messageAttempt.branch,
              distance: Number.isNaN(result.messageAttempt.distance)
                ? 'NaN'
                : result.messageAttempt.distance,
              passed: result.messageAttempt.messageGate.passed,
            }
          : null,
      ];
    }),
  );
  recorder.equal(
    'model.badCast',
    'model.badCast.distance_2000',
    'non-self Cause=4 sends error 0x98 for 3D distance <2000.0 or NaN/unordered, not at/above 2000.0',
    distanceResults,
    {
      near3d: {
        errorId: 0x98,
        branch: 'cause4-distance-2000',
        distance: 13,
        passed: true,
      },
      threshold: null,
      far: null,
      nan: {
        errorId: 0x98,
        branch: 'cause4-distance-2000',
        distance: 'NaN',
        passed: true,
      },
    },
  );
  const fallbackSlots = Array.from({ length: 10 }, () => null);
  fallbackSlots[7] = { plus60: 0x0304, plus64: 1, plus68: 0x0506 };
  const fallbackResult = matchCastSlot({
    slots: fallbackSlots,
    spellId: 0x0304,
    timeId: 0x0506,
  });
  const missSlots = Array.from({ length: 10 }, () => null);
  missSlots[10] = { plus60: 0x0304, plus64: 0x0506, plus68: 1 };
  const castMiss = matchCastSlot({
    slots: missSlots,
    spellId: 0x0304,
    timeId: 0x0506,
  });
  recorder.equal(
    'model.badCast',
    'model.badCast.cast_slot_search',
    '4303f0 scans ten slots, prefers primary triple, then fallback triple, and ignores an eleventh entry',
    {
      primary: badCastBase.cleanup.castSlot,
      fallback: fallbackResult,
      miss: castMiss,
    },
    {
      primary: {
        matchedIndex: 3,
        mode: 'primary',
        primaryIndex: 3,
        fallbackIndex: -1,
        clearHelper: '430520',
        clearIndex: 3,
      },
      fallback: {
        matchedIndex: 7,
        mode: 'fallback',
        primaryIndex: -1,
        fallbackIndex: 7,
        clearHelper: '430520',
        clearIndex: 7,
      },
      miss: {
        matchedIndex: -1,
        mode: 'miss',
        primaryIndex: -1,
        fallbackIndex: -1,
        clearHelper: null,
        clearIndex: null,
      },
    },
  );
  const messageModes = {
    mode0: modelMessageGate({
      mode: 0,
      firstId: 10,
      secondId: 20,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    mode1Self: modelMessageGate({
      mode: 1,
      firstId: 1,
      secondId: 20,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    mode1Target: modelMessageGate({
      mode: 1,
      firstId: 10,
      secondId: 1,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    mode1Miss: modelMessageGate({
      mode: 1,
      firstId: 10,
      secondId: 20,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    mode2FirstParty: modelMessageGate({
      mode: 2,
      firstId: 9,
      secondId: 20,
      localId: 1,
      partyIds: hpPartyIds,
      errorId: 5,
    }),
    mode2SecondParty: modelMessageGate({
      mode: 2,
      firstId: 10,
      secondId: 16,
      localId: 1,
      partyIds: hpPartyIds,
      errorId: 5,
    }),
    mode2NinthDoesNotCount: modelMessageGate({
      mode: 2,
      firstId: 98,
      secondId: 99,
      localId: 1,
      partyIds: [...hpPartyIds, 99],
      errorId: 5,
    }),
    mode3FirstZeroNormalizes: modelMessageGate({
      mode: 3,
      firstId: 0,
      secondId: 1,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    mode3SelfNonzeroSuppressed: modelMessageGate({
      mode: 3,
      firstId: 1,
      secondId: 1,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    firstZeroMode1: modelMessageGate({
      mode: 1,
      firstId: 0,
      secondId: 20,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
    unsupportedMode: modelMessageGate({
      mode: 4,
      firstId: 10,
      secondId: 20,
      localId: 1,
      partyIds: [],
      errorId: 5,
    }),
  };
  const messageProjection = Object.fromEntries(
    Object.entries(messageModes).map(([key, entry]) => [
      key,
      {
        mode: entry.mode,
        normalizedMode: entry.normalizedMode,
        selectorCalled: entry.selectorCalled,
        selectorFlag: entry.selectorFlag,
        selectorIndex: entry.selectorIndex,
        selectorSlotOffset: entry.selectorSlotOffset,
        formatIndex: entry.formatIndex,
        formatSlotOffset: entry.formatSlotOffset,
        passed: entry.passed,
        reason: entry.reason,
      },
    ]),
  );
  recorder.equal(
    'model.badCast',
    'model.badCast.message_modes',
    '5023b0 modes 0/1/2/3, firstId=0 normalization, self/target direct hits, and eight-slot party window match binary semantics',
    messageProjection,
    {
      mode0: {
        mode: 0,
        normalizedMode: 0,
        selectorCalled: false,
        selectorFlag: 0,
        selectorIndex: null,
        selectorSlotOffset: null,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'mode0-all',
      },
      mode1Self: {
        mode: 1,
        normalizedMode: 1,
        selectorCalled: true,
        selectorFlag: 0,
        selectorIndex: 165,
        selectorSlotOffset: 664,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'direct-self-or-target-match',
      },
      mode1Target: {
        mode: 1,
        normalizedMode: 1,
        selectorCalled: true,
        selectorFlag: 1,
        selectorIndex: 166,
        selectorSlotOffset: 668,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'direct-self-or-target-match',
      },
      mode1Miss: {
        mode: 1,
        normalizedMode: 1,
        selectorCalled: false,
        selectorFlag: 0,
        selectorIndex: null,
        selectorSlotOffset: null,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: false,
        reason: 'mode1-nondirect-suppressed',
      },
      mode2FirstParty: {
        mode: 2,
        normalizedMode: 2,
        selectorCalled: true,
        selectorFlag: 0,
        selectorIndex: 165,
        selectorSlotOffset: 664,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'mode2-party-allowed',
      },
      mode2SecondParty: {
        mode: 2,
        normalizedMode: 2,
        selectorCalled: true,
        selectorFlag: 1,
        selectorIndex: 166,
        selectorSlotOffset: 668,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'mode2-party-allowed',
      },
      mode2NinthDoesNotCount: {
        mode: 2,
        normalizedMode: 2,
        selectorCalled: false,
        selectorFlag: 0,
        selectorIndex: null,
        selectorSlotOffset: null,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: false,
        reason: 'mode2-nondirect-suppressed',
      },
      mode3FirstZeroNormalizes: {
        mode: 3,
        normalizedMode: 0,
        selectorCalled: true,
        selectorFlag: 1,
        selectorIndex: 166,
        selectorSlotOffset: 668,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'zero-first-id-normalized-and-allowed',
      },
      mode3SelfNonzeroSuppressed: {
        mode: 3,
        normalizedMode: 3,
        selectorCalled: false,
        selectorFlag: 0,
        selectorIndex: null,
        selectorSlotOffset: null,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: false,
        reason: 'mode3-nonzero-first-id-suppressed',
      },
      firstZeroMode1: {
        mode: 1,
        normalizedMode: 1,
        selectorCalled: true,
        selectorFlag: 0,
        selectorIndex: 165,
        selectorSlotOffset: 664,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: true,
        reason: 'zero-first-id-normalized-and-allowed',
      },
      unsupportedMode: {
        mode: 4,
        normalizedMode: 4,
        selectorCalled: false,
        selectorFlag: 0,
        selectorIndex: null,
        selectorSlotOffset: null,
        formatIndex: 165,
        formatSlotOffset: 0x534,
        passed: false,
        reason: 'unsupported-mode-4-suppressed',
      },
    },
  );

  return {
    packetFixtureCount: 8,
    parsedFrameKeys: Object.keys(parsed).sort(),
    damageChecked: 7,
    resourceChecked: 7,
    deathChecked: 10,
    playerKilledChecked: 2,
    badCastChecked: 8,
    distanceChecked: distanceCases.length,
    messageModeChecked: Object.keys(messageModes).length,
  };
}

const MANIFEST_NAME = 'manifest.json';
const SCHEMA_DOCUMENT_SCHEMA =
  'gayax-e151-client-combat-feedback-schema-v1';
const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e151-client-combat-feedback-contract-v1';
const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e151-client-combat-feedback-evidence-v1';
const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e151-client-combat-feedback-residuals-v1';
const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e151-client-combat-feedback-manifest-v1';

const EXPECTED_STATIC_ASSERTIONS = 275;
const EXPECTED_MODEL_ASSERTIONS = 43;
const EXPECTED_TOTAL_ASSERTIONS = 318;

function hasNoSelfHashFields(value) {
  return !Object.hasOwn(value, 'manifestSha256')
    && !Object.hasOwn(value, 'selfSha256')
    && !Object.hasOwn(value, 'manifestHash');
}

function assertSame(actual, expected, label) {
  if (!isDeepStrictEqual(actual, expected)) {
    const format = (value) => {
      const text = JSON.stringify(value);
      return text.length > 700 ? `${text.slice(0, 700)}…` : text;
    };
    throw new Error(
      `${label} mismatch: actual=${format(actual)} `
        + `expected=${format(expected)}`,
    );
  }
  return actual;
}

function expectedDirectoriesFor(files) {
  const directories = new Set();
  for (const file of files) {
    let current = path.posix.dirname(file);
    while (current && current !== '.') {
      directories.add(current);
      current = path.posix.dirname(current);
    }
  }
  return [...directories].sort();
}

function inspectExactDirectory(directory, expectedFiles, { label }) {
  let rootStat;
  try {
    rootStat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: `${label} directory is missing: ${directory}`,
        entries: [],
        files: [],
        directories: [],
        unexpectedEntries: [],
        missingExpectedEntries: [...expectedFiles].sort(),
        nonRegularEntries: [],
        expectedEntries: [...expectedFiles].sort(),
      };
    }
    throw error;
  }
  if (rootStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: `${label} directory is a symlink-or-junction: ${directory}`,
      entries: [],
      files: [],
      directories: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
      expectedEntries: [...expectedFiles].sort(),
    };
  }
  if (!rootStat.isDirectory()) {
    return {
      exists: true,
      directoryError: `${label} path is not a directory: ${directory}`,
      entries: [],
      files: [],
      directories: [],
      unexpectedEntries: [],
      missingExpectedEntries: [...expectedFiles].sort(),
      nonRegularEntries: [],
      expectedEntries: [...expectedFiles].sort(),
    };
  }

  const expectedSet = new Set(expectedFiles);
  const expectedDirectories = new Set(expectedDirectoriesFor(expectedFiles));
  const allEntries = [];
  const files = [];
  const directories = [];
  const unexpected = new Set();
  const nonRegular = new Map();

  function walk(absoluteDirectory, relativePrefix) {
    const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      const relativePath = relativePrefix
        ? `${relativePrefix}/${entry.name}`
        : entry.name;
      const absolutePath = path.join(absoluteDirectory, entry.name);
      const stat = fs.lstatSync(absolutePath);
      allEntries.push(relativePath);
      if (stat.isSymbolicLink()) {
        nonRegular.set(relativePath, {
          name: relativePath,
          symbolicLink: true,
          symlinkOrJunction: true,
          directory: false,
          regularFile: false,
        });
        if (
          !expectedSet.has(relativePath)
          && !expectedDirectories.has(relativePath)
        ) {
          unexpected.add(relativePath);
        }
        continue;
      }
      if (stat.isDirectory()) {
        directories.push(relativePath);
        if (!expectedDirectories.has(relativePath)) unexpected.add(relativePath);
        walk(absolutePath, relativePath);
        continue;
      }
      if (stat.isFile()) {
        files.push(relativePath);
        if (!expectedSet.has(relativePath)) unexpected.add(relativePath);
        continue;
      }
      nonRegular.set(relativePath, {
        name: relativePath,
        symbolicLink: false,
        directory: false,
        regularFile: false,
      });
      if (!expectedSet.has(relativePath)) unexpected.add(relativePath);
    }
  }

  walk(directory, '');

  for (const expected of expectedFiles) {
    if (files.includes(expected)) continue;
    if (nonRegular.has(expected)) continue;
    const target = path.join(directory, ...expected.split('/'));
    try {
      const stat = fs.lstatSync(target);
      nonRegular.set(expected, {
        name: expected,
        symbolicLink: stat.isSymbolicLink(),
        directory: stat.isDirectory(),
        regularFile: stat.isFile(),
      });
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  const missingExpectedEntries = expectedFiles
    .filter((name) => !files.includes(name))
    .sort();
  const actualEntries = [...allEntries].sort();
  const expectedEntries = [
    ...expectedFiles,
    ...expectedDirectories,
  ].sort();

  return {
    exists: true,
    directoryError: null,
    entries: actualEntries,
    files: files.sort(),
    directories: directories.sort(),
    unexpectedEntries: [...unexpected].sort(),
    missingExpectedEntries,
    nonRegularEntries: [...nonRegular.values()]
      .sort((left, right) => left.name.localeCompare(right.name)),
    expectedEntries,
  };
}

function assertExactDirectoryShape(shape, { label }) {
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular ${label} entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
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
  if (!isDeepStrictEqual(shape.entries, shape.expectedEntries)) {
    throw new Error(
      `expected exact ${label} entries: ${shape.expectedEntries.join(', ')}`,
    );
  }
}

function assertManifestSelfExclusion(manifest, files = null) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('E151 manifest must be an object');
  }
  if (
    manifest.selfExcluded !== MANIFEST_NAME
    || !hasNoSelfHashFields(manifest)
  ) {
    throw new Error('E151 manifest self-exclusion metadata mismatch');
  }
  assertSame(
    manifest.expectedFiles,
    [...ARTIFACT_NAMES],
    'E151 manifest expectedFiles',
  );
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E151 manifest output keys',
  );
  if (Object.hasOwn(manifest.outputs ?? {}, MANIFEST_NAME)) {
    throw new Error('E151 manifest outputs must exclude manifest.json');
  }
  if (files) {
    const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
    for (const name of CONTENT_ARTIFACT_NAMES) {
      const value = files.get(name);
      const text = Buffer.isBuffer(value)
        ? value.toString('utf8')
        : String(value ?? '');
      if (text.includes(manifestHash)) {
        throw new Error(`${name} embeds the E151 manifest hash`);
      }
    }
  }
}

function assertionAreaCounts(assertions) {
  const areas = {};
  for (const assertion of assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(areas).sort(([left], [right]) => left.localeCompare(right)),
  );
}

export function verifyCombatFeedbackEvidence() {
  const recorder = createRecorder();
  const staticEvidence = verifyClientStaticEvidence(recorder);
  const staticSummary = recorder.summary();
  if (
    staticSummary.total !== EXPECTED_STATIC_ASSERTIONS
    || staticSummary.passed !== EXPECTED_STATIC_ASSERTIONS
    || staticSummary.failed !== 0
    || staticSummary.uniqueIds !== EXPECTED_STATIC_ASSERTIONS
  ) {
    throw new Error(
      `E151 static assertion census mismatch: ${JSON.stringify(staticSummary)}`,
    );
  }
  const modelEvidence = verifyCombatFeedbackModels(recorder);
  const summary = recorder.summary();
  if (
    summary.total !== EXPECTED_TOTAL_ASSERTIONS
    || summary.passed !== EXPECTED_TOTAL_ASSERTIONS
    || summary.failed !== 0
    || summary.uniqueIds !== EXPECTED_TOTAL_ASSERTIONS
    || summary.total - staticSummary.total !== EXPECTED_MODEL_ASSERTIONS
  ) {
    throw new Error(
      `E151 total assertion census mismatch: ${JSON.stringify(summary)}`,
    );
  }
  const assertions = jsonValue(recorder.assertions);
  const areas = assertionAreaCounts(assertions);
  return {
    mode: 'verify',
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'static-and-model-verified',
    staticOnly: true,
    runtimeClaim: false,
    staticEvidence,
    modelEvidence,
    assertions,
    areas,
    verification: {
      staticAssertions: staticSummary.total,
      modelAssertions: summary.total - staticSummary.total,
      assertionsCount: summary.total,
      passedAssertions: summary.passed,
      failedAssertions: summary.failed,
      uniqueAssertionIds: summary.uniqueIds,
      areas,
      assertions,
    },
  };
}

function readScriptIdentity() {
  const buffer = fs.readFileSync(scriptPath);
  return {
    path: SCRIPT_RELATIVE,
    ...filePin(buffer),
  };
}

function buildSchemaDocument(evidence) {
  const frameClasses = FRAME_SPECS.length;
  const wireFixtures = evidence.staticEvidence.packets.frames.length;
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
    artifactContract: {
      exactFiles: [...ARTIFACT_NAMES],
      contentFiles: [...CONTENT_ARTIFACT_NAMES],
      manifestFile: MANIFEST_NAME,
      manifestSelfExcluded: true,
      manifestPinsContentFilesOnly: true,
      canonicalJson: {
        keyOrder: 'recursive-ascending',
        indent: 2,
        trailingLf: true,
      },
      directoryPolicy: {
        exactSet: true,
        rejectsExtraEntries: true,
        rejectsMissingEntries: true,
        rejectsDirectoriesAndNonRegularEntries: true,
        rejectsSymlinksAndJunctions: true,
      },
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
      functionSpans: evidence.staticEvidence.spans.length,
      dispatchTables: evidence.staticEvidence.tables.length,
      byteAnchors: evidence.staticEvidence.anchors.length,
      dispatchMappings: evidence.staticEvidence.dispatch.mappings.length,
      directCalls: evidence.staticEvidence.calls.directEdges,
      indirectCalls: evidence.staticEvidence.calls.indirectEdges,
      frameClasses,
      wireFixtures,
      residuals: RESIDUALS.length,
    },
    assertionContract: {
      expectedStaticAssertions: EXPECTED_STATIC_ASSERTIONS,
      expectedModelAssertions: EXPECTED_MODEL_ASSERTIONS,
      expectedTotalAssertions: EXPECTED_TOTAL_ASSERTIONS,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.areas,
    },
    residualContract: {
      expectedCount: RESIDUALS.length,
      ids: RESIDUALS.map((entry) => entry.id),
      allStatus: 'open',
      closingResidualsAllowed: false,
    },
    boundary: {
      staticOnly: true,
      runtimeClaim: false,
      liveRuntimeObserved: false,
      productionEquivalentClaimed: false,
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
    frozenInputs: INPUT_SPECS.map((spec) => ({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
      binary: spec.binary === true,
    })),
    frameContract: {
      commonFrame: jsonValue(COMMON_FRAME),
      frames: jsonValue(FRAME_SPECS),
      dispatchRanges: jsonValue(ROUND_MAP),
      exactPacketHex: jsonValue(EXACT_PACKET_HEX),
    },
    dispatchContract: {
      specialOpcodes: SPECIAL_DISPATCH_SPECS.map((spec) => ({
        opcode: hex(spec.opcode, 4),
        target: hex(spec.target),
      })),
      defaultTarget: hex(DEFAULT_DISPATCH_TARGET),
      mappings: DISPATCH_MAPPING_SPECS.map((spec) => ({
        key: spec.key,
        opcode: hex(spec.opcode, 4),
        range: spec.range,
        target: hex(spec.target),
        callSite: hex(spec.callSite),
        handler: hex(spec.handler),
      })),
    },
    findings: jsonValue(FINDINGS),
    corrections: jsonValue(CORRECTIONS),
    acceptanceTargets: jsonValue(ACCEPTANCE_TARGETS),
    implementationRequirements: jsonValue(IMPLEMENTATION_REQUIREMENTS),
    routeProposals: jsonValue(ROUTE_PROPOSALS),
    residualPolicy: {
      count: RESIDUALS.length,
      openIds: RESIDUALS.map((entry) => entry.id),
      keepAllOpen: true,
    },
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
    deliverables: {
      script: {
        logicalPath: SCRIPT_RELATIVE,
        outputSetMember: false,
      },
      test: {
        logicalPath: TEST_RELATIVE,
        outputSetMember: false,
      },
      report: {
        logicalPath: REPORT_RELATIVE,
        outputSetMember: false,
      },
    },
  };
}

function buildEvidenceDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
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
    expectedAssertionCount: EXPECTED_TOTAL_ASSERTIONS,
    dependencies: jsonValue(staticEvidence.dependencies),
    frozenSummaries: jsonValue(staticEvidence.frozenSummaries),
    pe: jsonValue(staticEvidence.pe),
    binaryEvidence: {
      spans: jsonValue(staticEvidence.spans),
      tables: jsonValue(staticEvidence.tables),
      dispatch: jsonValue(staticEvidence.dispatch),
      anchors: jsonValue(staticEvidence.anchors),
      calls: jsonValue(staticEvidence.calls),
      packets: jsonValue(staticEvidence.packets),
    },
    modelEvidence: jsonValue(modelEvidence),
    verification: {
      staticAssertions: evidence.verification.staticAssertions,
      modelAssertions: evidence.verification.modelAssertions,
      assertionsCount: evidence.verification.assertionsCount,
      passedAssertions: evidence.verification.passedAssertions,
      failedAssertions: evidence.verification.failedAssertions,
      uniqueAssertionIds: evidence.verification.uniqueAssertionIds,
      areas: evidence.verification.areas,
      assertions: evidence.verification.assertions,
    },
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
    openIds: residuals
      .filter((entry) => entry.status === 'open')
      .map((entry) => entry.id),
    residuals,
    boundary:
      'E151-R01..R10 全部保持 open；静态字节闭环与 Node 确定性模型不关闭任何传输、动态数据、原版执行、HUD/资源副作用或 Web 接入残余。',
  };
}

function createCombatFeedbackBundle(evidence = verifyCombatFeedbackEvidence()) {
  const schemaDocument = buildSchemaDocument(evidence);
  const contractDocument = buildContractDocument();
  const evidenceDocument = buildEvidenceDocument(evidence);
  const residualsDocument = buildResidualsDocument();
  const contentDocuments = {
    'schema.json': schemaDocument,
    'contract.json': contractDocument,
    'evidence.json': evidenceDocument,
    'residuals.json': residualsDocument,
  };
  const contentBuffers = new Map(
    Object.entries(contentDocuments).map(([name, document]) => [
      name,
      Buffer.from(stableJson(document), 'utf8'),
    ]),
  );
  const roles = {
    'schema.json': 'canonical E151 artifact, assertion and residual schema',
    'contract.json': 'frozen E151 wire, dispatch, model and read-only contract',
    'evidence.json':
      'canonical static binary, packet, model and 318-assertion evidence document',
    'residuals.json': 'canonical E151-R01..R10 all-open residual register',
  };
  const manifest = {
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
    script: readScriptIdentity(),
    selfExcluded: MANIFEST_NAME,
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
      spans: evidence.staticEvidence.spans.length,
      tables: evidence.staticEvidence.tables.length,
      anchors: evidence.staticEvidence.anchors.length,
      dispatchMappings: evidence.staticEvidence.dispatch.mappings.length,
      directCalls: evidence.staticEvidence.calls.directEdges,
      indirectCalls: evidence.staticEvidence.calls.indirectEdges,
      frameClasses: FRAME_SPECS.length,
      wireFixtures: evidence.staticEvidence.packets.frames.length,
      residualsTotal: RESIDUALS.length,
      residualsOpen: RESIDUALS.filter((entry) => entry.status === 'open').length,
    },
    outputs: Object.fromEntries(
      CONTENT_ARTIFACT_NAMES.map((name) => [
        name,
        {
          path: `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
          role: roles[name],
          ...filePin(contentBuffers.get(name)),
        },
      ]),
    ),
    deliverables: {
      script: {
        logicalPath: SCRIPT_RELATIVE,
        outputSetMember: false,
      },
      test: {
        logicalPath: TEST_RELATIVE,
        outputSetMember: false,
      },
      report: {
        logicalPath: REPORT_RELATIVE,
        outputSetMember: false,
      },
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
  const files = new Map([
    ...contentBuffers.entries(),
    [MANIFEST_NAME, Buffer.from(stableJson(manifest), 'utf8')],
  ]);
  const orderedFiles = new Map(
    ARTIFACT_NAMES.map((name) => {
      const buffer = files.get(name);
      if (!buffer) throw new Error(`E151 bundle missing output: ${name}`);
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
    files: orderedFiles,
  };
  assertCombatFeedbackBundleInvariants(bundle);
  return bundle;
}

export function assertCombatFeedbackBundleInvariants(bundle) {
  const { manifest, files, evidence } = bundle;
  if (
    manifest?.schema !== MANIFEST_DOCUMENT_SCHEMA
    || manifest.schemaVersion !== 1
    || manifest.workItem !== WORK_ITEM
    || manifest.issue !== ISSUE
    || manifest.round !== ROUND_INDEX
    || manifest.date !== ROUND_DATE
    || manifest.generatedAt !== FIXED_TIMESTAMP
    || manifest.status !== STATUS
    || manifest.staticOnly !== true
    || manifest.runtimeClaim !== false
  ) {
    throw new Error('E151 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E151 bundle exact file set',
  );
  assertManifestSelfExclusion(manifest, files);
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E151 bundle buffer invalid: ${name}`);
    }
    const raw = buffer.toString('utf8');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`${name} is not valid JSON: ${error.message}`);
    }
    if (stableJson(parsed) !== raw) {
      throw new Error(`${name} is not canonical sorted JSON`);
    }
  }
  if (
    evidence.verification.assertionsCount !== EXPECTED_TOTAL_ASSERTIONS
    || evidence.verification.passedAssertions !== EXPECTED_TOTAL_ASSERTIONS
    || evidence.verification.failedAssertions !== 0
    || evidence.verification.uniqueAssertionIds !== EXPECTED_TOTAL_ASSERTIONS
    || evidence.verification.staticAssertions !== EXPECTED_STATIC_ASSERTIONS
    || evidence.verification.modelAssertions !== EXPECTED_MODEL_ASSERTIONS
  ) {
    throw new Error('E151 verification assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || bundle.residualsDocument.counts.closed !== 0
  ) {
    throw new Error('E151 residual closure invariant mismatch');
  }
  for (const [name, entry] of Object.entries(manifest.outputs)) {
    const pin = filePin(files.get(name));
    if (
      entry.bytes !== pin.bytes
      || entry.lines !== pin.lines
      || entry.sha256 !== pin.sha256
      || entry.path !== `${OUTPUT_DIRECTORY_RELATIVE}/${name}`
    ) {
      throw new Error(`E151 manifest output pin mismatch: ${name}`);
    }
  }
  const schema = bundle.schemaDocument;
  const contract = bundle.contractDocument;
  const evidenceDocument = bundle.evidenceDocument;
  const residuals = bundle.residualsDocument;
  if (
    schema.schema !== SCHEMA_DOCUMENT_SCHEMA
    || contract.schema !== CONTRACT_DOCUMENT_SCHEMA
    || evidenceDocument.schema !== EVIDENCE_DOCUMENT_SCHEMA
    || residuals.schema !== RESIDUALS_DOCUMENT_SCHEMA
    || manifest.schema !== MANIFEST_DOCUMENT_SCHEMA
  ) {
    throw new Error('E151 artifact schema identity mismatch');
  }
  if (
    evidenceDocument.verification.assertionsCount
      !== evidence.verification.assertionsCount
    || !isDeepStrictEqual(
      evidenceDocument.verification.assertions,
      evidence.verification.assertions,
    )
    || !isDeepStrictEqual(
      residuals.residuals,
      jsonValue(RESIDUALS),
    )
  ) {
    throw new Error('E151 artifact evidence projection mismatch');
  }
  return bundle;
}

function assertWritableOutputShape(shape) {
  if (!shape.exists) return;
  if (shape.directoryError) throw new Error(shape.directoryError);
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(
      `unexpected output entries: ${shape.unexpectedEntries.join(', ')}`,
    );
  }
}

function writeBundleToDirectory(outputDirectory, bundle) {
  const before = inspectExactDirectory(
    outputDirectory,
    ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertWritableOutputShape(before);
  if (!before.exists) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
  const after = inspectExactDirectory(
    outputDirectory,
    ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(after, { label: 'output' });
  return after;
}

function readbackBundle(outputDirectory, bundle) {
  const shape = inspectExactDirectory(
    outputDirectory,
    ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(shape, { label: 'output' });
  const pins = {};
  const actualBuffers = new Map();
  for (const name of ARTIFACT_NAMES) {
    const actual = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!actual.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(actual)}/${actual.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    actualBuffers.set(name, actual);
    pins[name] = filePin(actual);
  }
  const manifest = JSON.parse(
    actualBuffers.get(MANIFEST_NAME).toString('utf8'),
  );
  assertManifestSelfExclusion(manifest, actualBuffers);
  return {
    inspected: shape,
    actualBuffers,
    filePins: pins,
    manifest,
  };
}

function bundlePublicResult(readback, evidence) {
  return {
    workItem: WORK_ITEM,
    issue: ISSUE,
    status: 'verified',
    evidenceStatus: evidence.status,
    exactFileCount: ARTIFACT_NAMES.length,
    exactFiles: [...ARTIFACT_NAMES],
    filePins: readback.filePins,
    manifest: readback.manifest,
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

export function verifyCombatFeedbackOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectExactDirectory(
    outputDirectory,
    ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(shape, { label: 'output' });
  const firstPassEvidence = verifyCombatFeedbackEvidence();
  const firstPassBundle = createCombatFeedbackBundle(firstPassEvidence);
  readbackBundle(outputDirectory, firstPassBundle);
  const evidence = verifyCombatFeedbackEvidence();
  const bundle = createCombatFeedbackBundle(evidence);
  const readback = readbackBundle(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...bundlePublicResult(readback, evidence),
    outputDirectory,
  };
}

export function writeCombatFeedbackArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyCombatFeedbackEvidence();
  const firstBundle = createCombatFeedbackBundle(firstEvidence);
  writeBundleToDirectory(outputDirectory, firstBundle);
  const firstReadback = readbackBundle(outputDirectory, firstBundle);

  const secondEvidence = verifyCombatFeedbackEvidence();
  const secondBundle = createCombatFeedbackBundle(secondEvidence);
  for (const name of ARTIFACT_NAMES) {
    if (!firstBundle.files.get(name).equals(secondBundle.files.get(name))) {
      throw new Error(`double-write bundle drift before second write: ${name}`);
    }
  }
  writeBundleToDirectory(outputDirectory, secondBundle);
  const secondReadback = readbackBundle(outputDirectory, secondBundle);
  const doubleWriteStable = isDeepStrictEqual(
    firstReadback.filePins,
    secondReadback.filePins,
  );
  if (!doubleWriteStable) {
    throw new Error('double-write stable pin check failed');
  }
  return {
    mode: 'write',
    ...bundlePublicResult(secondReadback, secondEvidence),
    status: 'written-double-write-readback-verified',
    outputDirectory,
    doubleWriteStable,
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
    return {
      mode: 'help',
      noArg: false,
      verify: false,
      write: false,
      help: true,
    };
  }
  if (seen.has('--write')) {
    return {
      mode: 'write',
      noArg: false,
      verify: false,
      write: true,
      help: false,
    };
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
    '  --verify       verify frozen inputs, 318 static/model assertions, and exact five-file output',
    '  --write        double-write the exact five-file E151 set, then byte-read back both passes',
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
      ? writeCombatFeedbackArtifacts({ outputDirectory })
      : verifyCombatFeedbackOutputArtifacts({ outputDirectory });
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
