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

export const WORK_ITEM = 'E152';
export const ISSUE = 126;
export const ROUND_INDEX = 129;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const ROUTE = 'RR-03+RR-05+RR-11+RR-16';
export const STATUS = 'static-evidence-closed-runtime-open';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e152-movement-speed-animation-input';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e152-movement-speed-animation-input.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/rf-e152-movement-speed-animation-input.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-129-RR-03-RR-05-RR-11-RR-16-E152-移动速度修正链动画步频与Space最终输入生产者静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e152-movement-speed-animation-input',
);
export const REPORT_FILE = path.join(repoRoot, ...REPORT_RELATIVE.split('/'));

export const ARTIFACT_NAMES = Object.freeze([
  'source-identity.json',
  'speed-contract-and-fixtures.json',
  'animation-rate-boundary.json',
  'space-input-state-machine.json',
  'protocol-send-boundary.json',
  'call-graph-and-cadence.json',
  'residual-acceptance-matrix.json',
  'evidence.json',
  'manifest.json',
]);
export const CONTENT_ARTIFACT_NAMES = Object.freeze(
  ARTIFACT_NAMES.filter((name) => name !== 'manifest.json'),
);
export const MANIFEST_NAME = 'manifest.json';
export const SCHEMA_ID = 'gayax-e152-movement-speed-animation-input-v1';
export const DOCUMENT_SCHEMAS = Object.freeze({
  sourceIdentity: `${SCHEMA_ID}-source-identity`,
  speedContract: `${SCHEMA_ID}-speed-contract-and-fixtures`,
  animationRate: `${SCHEMA_ID}-animation-rate-boundary`,
  spaceInput: `${SCHEMA_ID}-space-input-state-machine`,
  protocolSend: `${SCHEMA_ID}-protocol-send-boundary`,
  callGraph: `${SCHEMA_ID}-call-graph-and-cadence`,
  residuals: `${SCHEMA_ID}-residual-acceptance-matrix`,
  evidence: `${SCHEMA_ID}-evidence`,
  manifest: `${SCHEMA_ID}-manifest`,
});

export function defaultServerRoot() {
  const override = process.env.GAYAX_E152_SERVER_ROOT;
  if (override && override.trim()) return path.resolve(override.trim());
  return path.join(
    process.env.TEMP || process.env.TMP || '/tmp',
    'gayax-re',
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
  );
}

export function defaultOutputDirectory() {
  const override = process.env.GAYAX_E152_OUTPUT_DIR;
  return override && override.trim()
    ? path.resolve(override.trim())
    : OUTPUT_DIRECTORY;
}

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
    external: false,
  }),
  Object.freeze({
    id: 'zoned',
    role: 'canonical-zone-server-elf32',
    logicalPath: 'server/home/game/newworld/zoned/zoned',
    bytes: 3_380_823,
    lines: 10_243,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    binary: true,
    external: true,
    serverBasename: 'zoned',
  }),
  Object.freeze({
    id: 'hp_run_speed',
    role: 'canonical-zone-hp-run-speed-table',
    logicalPath: 'server/home/game/newworld/zoned/hp_run_speed.txt',
    bytes: 1_052,
    lines: 101,
    sha256:
      '6aa1208e5ff81d5863f1e8daf26f3da02105b690350dc1907178b78596336b03',
    binary: false,
    external: true,
    serverBasename: 'hp_run_speed.txt',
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
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e95_mainchain',
    role: 'frozen-e95-mainchain-contracts',
    logicalPath:
      'gayax-web/output/reverse-e95-protocol-downlink/mainchain-contracts.json',
    bytes: 75_140,
    lines: 2_387,
    sha256:
      '79acc79aa86b8c642ff89fe1bc4331de2d182bf7997aa8db8310fdb8e0a70f23',
    binary: false,
    external: false,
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
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e97_evidence',
    role: 'frozen-e97-evidence',
    logicalPath:
      'gayax-web/output/reverse-e97-active-zone-recovery/evidence.json',
    bytes: 166_638,
    lines: 5_354,
    sha256:
      '653a73f1aacd499f52b48f02876932a79df88e0e745135f13bd0bb5f694b6bf3',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e97_report',
    role: 'frozen-e97-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-46-RR-06-U08-E97-active-zone恢复与交接契约.md',
    bytes: 24_881,
    lines: 314,
    sha256:
      '42e2c9c3bf5e50da6a432c3209a54b475e68a8ea4314df11ef63d3631ee9f59c',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e102_evidence',
    role: 'frozen-e102-input-evidence',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/evidence.json',
    bytes: 198_695,
    lines: 6_890,
    sha256:
      '0025e678acde5665d4056d4956726c86d635e4d6d07ea7b7ca558864514c92dd',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e102_contract',
    role: 'frozen-e102-input-shortcuts-contract',
    logicalPath:
      'gayax-web/output/reverse-e102-input-shortcuts/input-shortcuts-contract.json',
    bytes: 70_469,
    lines: 3_334,
    sha256:
      'acff5abe09a3191fa036cb15dc4c5abec1a382bf75dcb3a714f0184a4c042107',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e102_report',
    role: 'frozen-e102-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-53-RR-03-E102-输入系统快捷键与Space生产者合同逆向.md',
    bytes: 29_729,
    lines: 470,
    sha256:
      'ea1a1f445940eca92aad656934b3d7b84b30ded54f7692b27da56897dcbb0b52',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e110_ring_contract',
    role: 'frozen-e110-ring-contract',
    logicalPath:
      'gayax-web/output/reverse-e110-zone-reconnect/ring-contract.json',
    bytes: 45_933,
    lines: 1_674,
    sha256:
      '99c7ed6a3d05e09cf388d4d8ff678f1206014eb8354c4c485e7e042b1aae5dcd',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e110_report',
    role: 'frozen-e110-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-60-RR-06-U08-U09-E110-zone-reconnect-ring-tinfo-ui-contract.md',
    bytes: 24_521,
    lines: 294,
    sha256:
      '9ebdfdad1871a163bd8987fb4b7b30977ffb9b5abd869adbe12023ad0ebcbbe4',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e117_evidence',
    role: 'frozen-e117-combat-runtime-evidence',
    logicalPath:
      'gayax-web/output/reverse-e117-combat-protocol-runtime/evidence.json',
    bytes: 132_472,
    lines: 4_780,
    sha256:
      '3a9e62a4920fbaa030fe79e2cb33b308508c90c05bec7b0ac74c6d51e7f9c7c0',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e117_contract',
    role: 'frozen-e117-combat-runtime-contract',
    logicalPath:
      'gayax-web/output/reverse-e117-combat-protocol-runtime/contract.json',
    bytes: 31_116,
    lines: 744,
    sha256:
      '6e9f21ed4d73f115ce993e92583b445aa9d780c680621ca6f003ad8f987c7b06',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e117_report',
    role: 'frozen-e117-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-65-RR-11-RR-16-E117-协议状态机战斗AI仇恨范围与掉落运行态.md',
    bytes: 25_616,
    lines: 376,
    sha256:
      'e345d7b7d6907e0c98d6c2b4b299a9cac45e3cae49d4652bcf49ea10191b0994',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e130_evidence',
    role: 'frozen-e130-input-hotkeys-evidence',
    logicalPath:
      'gayax-web/output/reverse-e130-input-hotkeys/evidence.json',
    bytes: 378_854,
    lines: 11_792,
    sha256:
      '0bb69849b942a4d4ce064bcc4c34940f83035f2db60adf3ada7129ddc7c2cf48',
    binary: false,
    external: false,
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
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e148_evidence',
    role: 'frozen-e148-transform-evidence',
    logicalPath:
      'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/evidence.json',
    bytes: 535_913,
    lines: 14_366,
    sha256:
      '083751febd5d6d7301cbbc1ba4b54137866201c74dd3a3d4bb24131a04089ffa',
    binary: false,
    external: false,
  }),
  Object.freeze({
    id: 'e148_report',
    role: 'frozen-e148-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-112-RR-06-RR-07-RR-02-E148-六映射区原版场景变换高程与桥结构语义静态闭环.md',
    bytes: 40_877,
    lines: 373,
    sha256:
      '35cef030566c4a629d6d5a77b6bf2b920364ae542a151a2775e82d6b23540e5b',
    binary: false,
    external: false,
  }),
]);

export const SERVER_FUNCTION_SPANS = Object.freeze([
  ['get_speedmod_by_itemsweight', 0x0808733c, 120, 'a13717f012ed1d6d928357c3d14f909c5e8ca0b5d2604e52d44aa33e65e72c9e', 'pc-weight-penalty'],
  ['DoPlayerItemsWeight', 0x0809850c, 141, 'b8acc8eb32ac0d07bb2444278431eb8d01fb2af1c7a708b35c6d9a2687de004d', 'weight-frame-enqueue'],
  ['get_timecode', 0x080650e4, 108, '8e270f8ef6b38ac7d7f27dc56622a8623154693f1215b8dd6aca0b29de92bf8a', 'ten-millisecond-cadence'],
  ['send_PlayerItemsWeight', 0x0809859c, 95, 'e8bf51ad3021adbfca019b7f94f5f00734cbd1c662fcb7d5ce221aaf70ee8ae3', 'weight-frame-wrapper'],
  ['dec_player_items_weight', 0x080876ec, 311, '121b13160eb5ef87e4c58cb2f1f2a83062e2c42ee3ce7903988beb3cd1596fcb', 'weight-decrement-chain'],
  ['update_local_spawn_position', 0x080a6550, 870, '5cc851b68f8db5d7b47ac607d0fa10943c11f3dfd7c3ba4b7c903f7fda99d011', 'local-movement-step'],
  ['make_spawn_npc', 0x08089e24, 1316, '282191ecec44f9a8378ce0975f00f39d27254cc4e9a953e470bd7f46724d9e8f', 'initial-spawn-speed'],
  ['perform_localspawn', 0x08092c04, 710, 'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76', 'localspawn-position-entry'],
  ['inc_dec_player_items_weight', 0x08087824, 127, 'efa4f7d77a950b7cf4f111841be1926f17d454635fed0dd6e63b4cb467304ec6', 'weight-delta-dispatch'],
  ['make_spawn_npc_announce', 0x0808b9bc, 397, '46710d1448bfc49d5ab65cbe4e6c4e4eca5280c3bbc7ce265b19a99e6a82cb04', 'announce-speed-rewrite'],
  ['spawn_change_modspeed', 0x080c20b8, 731, 'd75629b20b0f69d14d980c029eb1357e47eb9f88f88d530b1ffc7316d16e5e24', 'speed-recompute-and-broadcast'],
  ['do_direct_effect_summonpet', 0x080ee3f4, 170, 'f9c1f1f1b1d98cbdb4cc456724d33c19afa1ca94855129e4e021a96d761d31bb', 'summonpet-effect-entry'],
  ['get_hp_run_speed_table_value', 0x08121324, 65, '8138f29c03bf953ed298093f7b7514c8385845d8deed49c5fa16e39d24148af3', 'hp-table-index-read'],
  ['calc_items_weight_by_slottypeno', 0x080873b4, 821, 'ff2e67ea6d840ae6a295f035e0752375276177266e78a6644df54749357858f1', 'slot-weight-calculation'],
  ['calculateMove', 0x080abeb0, 2431, '70403b5a602b069e9b8a95f504d8830d2f63f967ded3a8e37996d1450beb892b', 'movement-vector-calculation'],
  ['DoChangeSpawnSpeed', 0x080b7f04, 141, '5a4d86eeee63e305205771d32a459c3eeefeb042d658592d81411ebb20a5f4e3', 'spawn-speed-frame-enqueue'],
  ['inc_player_items_weight', 0x080871a8, 403, '481fa6a38e9022ca9de574cc06be912cfd304a748bc6e2c41657cf2664d86b1b', 'weight-increment-chain'],
  ['summon_pet', 0x0812cc48, 1077, '21fbe1d5348637537d7d06bc279e5adcb7ea75989ff3a7439b1befe857229a17', 'summon-pet-speed-order'],
  ['do_trade', 0x080f0fd0, 478, '3dafc3c573ae2ed8161fb53060bd495dda57d160a84fa97cae5a767f0329790f', 'trade-weight-recompute'],
  ['spawn_cal_pure_vithp_table', 0x0808e40c, 188, '0e7d626018991cf17998a44eddced5bb62fee58a534395e3a0c21362a4255a81', 'pure-hp-table-composition'],
  ['DoUpEmote', 0x080db5b4, 550, 'af30faea954fcf0fb79947d0748fe70c4b80cc28131cdd9b4f3babdab7c74529', 'emote-entry'],
  ['DoEmote', 0x080ded40, 141, 'f7742c5786ca2e06d146fba0e6aaca7cf40ce8fe64084b27471c1b61d2ed62d5', 'emote-frame-enqueue'],
  ['get_spawn_class_constant', 0x0808e23c, 464, '4311a76572c554d526a7408abe3ef1383d2f71b6d7ca987aec0af9668c7e6fc5', 'vithp-class-gate'],
  ['get_hp_table_value', 0x081210b0, 69, '25e3c104fe82a764ccbb1f30e6c27994e3f7ca6c2a685c54ca002eaff8328334', 'vithp-hp-table-read'],
  ['get_stats_bonus_table_value', 0x08120d34, 69, 'ea8bf447ba7ff706533c91b92c89e419122b4dff42c221f1173b3a081b68c293', 'vithp-stat-bonus-read'],
  ['get_slot_pointer', 0x08096608, 683, '6cbd06e6430c86fb68a1e4bfa78d55b995b82a1b465638044d54778968dcfd86', 'inventory-slot-lookup'],
  ['find_itembase', 0x08096550, 183, '90fe3c95ed7ebf6884b5c91b007157f6498d99559fdef5b61ca2607ba091a8ba', 'item-definition-lookup'],
  ['find_session_spawnpointer', 0x08077668, 114, '11000c6cfaa69e9824467fcba3153df7a37d626175b54d0199dd4347bef23ad1', 'broadcast-session-lookup'],
  ['send_MsgNoArg', 0x080df534, 43, '0c0c5ee4181cf915b471f782654bf633bf0acb45d035733c9221111df485745d', 'threshold-warning-send'],
  ['is_forbid_map_position', 0x080fb7b4, 51, '6cf24b63e82023750dab202e55731817228fed0b98afd939ef6f750dfe0d5260', 'movement-target-forbid-check'],
  ['perform_hint_and_syncs', 0x080b5680, 1245, '401d36406af299384cfc4f2f1a312c9a1c343914ec9c41c433f41aa2ca1e4783', 'movement-hint-sync'],
  ['commit_addto_queue', 0x08067a68, 250, 'deb1fc0abfc7932de37a19a48156126a920db89d9eb8c9280b30873262957d49', 'server-commit-queue'],
].map(([symbol, address, size, sha256, role]) =>
  Object.freeze({ symbol, address, size, sha256, role }),
));

export const CLIENT_FUNCTION_SPANS = Object.freeze([
  ['spawn_update_parser', 0x004466b0, 2062, 600, 'fe40d4d37bd45d192f7044836831981fc38802396b865793756dba0bbe81fdaa', 'spawn+0x56 speed default/write, 20x coordinate scaling, and model initialization entry'],
  ['keymap_constructor', 0x005020f0, 62, 18, 'bc4229f2442734998ce763de23e0a497bf5495b4079b44cd1798e1bde4199ee0', 'copies 47 source rows to runtime and forces rows 34/40'],
  ['keymap_keydown_resolver', 0x00502150, 126, 54, 'ce488b861a67b9085c45fbd9d0d0364f06cad355f4d1b0914a96f1960f7cad30', 'first-match keydown action resolver'],
  ['keymap_keyup_resolver', 0x005021d0, 126, 44, 'f80bbadd7af0c3313829344b6747bfd5fbe008d527785860b7e8f13acfecc6c6', 'first-match keyup resolver with 0x4000 release filter'],
  ['modifier_mask_decode', 0x0041aa70, 51, 18, 'f2290f8ba93bd247ec48b4c817b8f04836179a0b004f1f88f850a9f732344564', 'ctrl/alt/win/shift/caps mask'],
  ['mapped_key_state_set', 0x0041aaf0, 37, 14, '30129bdbb525f75645c25018ba3ce2ef0aa598e6754ab3a8b800c52c0293a43d', 'sets mapped key bit except 0x14 and 0x5f'],
  ['mapped_key_state_clear', 0x0041ab20, 43, 17, '762bbaf829f3548e708cdde4ef7cf9a4602b50feb347082ce7899dd359b48f7f', 'clears mapped key bit except 0x14 and 0x5f'],
  ['space_dispatch_case', 0x00480f5c, 38, 13, 'd77ae36dfb27ef7efffe65cd64fbdab49e92ee57cdd5dbb0d47d4262e30c84ff', 'action 0x200b dispatch into 0x485710'],
  ['space_jump_handler', 0x00485710, 140, 47, '3857608b4bc2fe9f1b342d858f34f86e0ec0252b4482e9fc73a641cac3df7f85', 'pressed/selected/flag gates then jump init and builder'],
  ['jump_initializer', 0x00404230, 381, 111, '2a44afe751c4ac9cc205d058ffe08f465fe1af51db80b20b2221aeeba6eed57a', 'shared local/emote jump initialization gate'],
  ['jump_emote_frame_builder', 0x00450480, 124, 32, 'aae0c33c0238d73581faeaed8a898d35346abb9dd8017c267c947501daa35856', 'builds 12-byte opcode 0x801d frame'],
  ['socket_immediate_send', 0x0049d7e0, 160, 66, 'e5cbd502addbc13b66b4b92d4a456d1507cb5834b5d4bbd725cc4227eed90546', 'masks and sends, enqueues only on WSAEWOULDBLOCK'],
  ['socket_queue_drain', 0x0049d880, 192, 73, '3785a887496aae33e1c0f29fdddeea918f69050491a39fbf0c13b5b25927ba4b', 'drains queued retry frames while writable'],
  ['socket_receive_parser', 0x0049daa0, 864, 268, 'ebabe2f60ebc6c87e2cb4b999d86a16b3363dc6e43ee699f9dba05fb5e185725', 'receive framing and queue trigger'],
  ['socket_ring_enqueue', 0x0049e250, 124, 53, 'db60a5262d60f3b9c0cd924ae710e5a8ecf6a994058cd3f876c379de3dcacd02', '12-byte node allocation, capacity 0x2710, FIFO append'],
  ['socket_ring_pop', 0x0049e2d0, 51, 25, '191f4457438c4fc499286605d06125b4ac6fd6cf73b1ba608f1ec8800a17ccbb', 'FIFO head pop and count decrement'],
  ['socket_ring_destroy', 0x0049e310, 58, 24, '73f92a6a9e2207ab0125e1810b167535bc01812e80b5496f2867b1974022f7a2', 'destroys queued ring nodes'],
  ['animation_model_init', 0x0040a0d0, 1668, 502, 'c878e1aacda5e84fb028fa17a4b1607268d50493e329b1e622877d3780dce10c', 'model allocation and scale-word field write'],
  ['animation_model_raise_offset', 0x0040d0c0, 607, 176, '49e865fc43b3dab055e631b454de1ff8d6948e9a313d0db7b70fe93ab4ac48dd', 'adds model+0x1118 to spawn+0x14 vertical offset'],
  ['animation_local_transform', 0x005b7c90, 335, 106, '29b082b86572dac8ed10d879021b5278086497d4828ac0a42fc93225ea707727', 'composes local root scale into transform'],
  ['animation_hierarchical_transform', 0x005a4da0, 1570, 448, '2138fcf3ca291b4acc01d298f2262401e9453fca2c8637810d2fb89374e8dd10', 'hierarchical transform traversal, no KF tempo consumer'],
].map(([id, address, size, instructionCount, sha256, role]) =>
  Object.freeze({ id, address, size, instructionCount, sha256, role }),
));

export const SERVER_ANCHORS = Object.freeze([
  ['hp_get_clamp_hi', 0x0812133c, '837d08647e07c74508640000'],
  ['hp_get_shift', 0x08121349, '8b450c89c0d1e00345086bc0048d50f8'],
  ['hp_table_global', 0x08121359, 'b800853b088b040289c05dc3'],
  ['spawn_type_pc', 0x080c20e4, '8b4508668b400425feff00006683f80274168b4508668b400425'],
  ['spawn_type_npc', 0x080c216c, '8b4508668b400425feff00006683f804741e8b4508668b400425feff00006683f818740cb8000000'],
  ['spawn_old_clamp', 0x080c21e7, '8b45088b80500b00008945dc837ddc00790bc745dc00000000eb12'],
  ['spawn_hp_call', 0x080c2214, '83ec08ff75e4ff7508e8eac1fcff83'],
  ['spawn_hp_complement', 0x080c2228, '8b45088b90a80000008b45e029d050db042458db45e0def9d90590121508dec9d97dcc8b45ccc6'],
  ['spawn_hp_class', 0x080c2289, '8b4508668b400425feff00006683f8187509c745d401000000eb0f8b4508668b400466d1f89848'],
  ['spawn_raw_store', 0x080c22ca, '8b45f08b55d801c28b45088b80980b00008d04100345ec8945f48b'],
  ['spawn_broadcast_gate', 0x080c22f0, '8b4508668b400425feff00006683f80274168b4508668b4004'],
  ['spawn_compare', 0x080c2340, '8b45dc3b45f47508b800000000eb429083ec'],
  ['spawn_send_frame', 0x080c2367, '8b4508668b00668945c08b45f4668945c283ec088d45b8508b45d0ff30e87b5bff'],
  ['weight_str_compare', 0x08087347, '8b45088b40148945fc8b55fc8b4508db40'],
  ['weight_formula', 0x08087378, '8b55fc8b4508db404cd982d0b90000dee18b4508db404cdef9d905e4c31408dec9d97df88b55f8c645f90cd96df88955f8db5d'],
  ['vithp_class', 0x0808e43c, '8b4508668b400425feff00006683f818750ac745ec01000000eb0b908b45088b4030488945ec'],
  ['vithp_formula', 0x0808e48c, '8b45f40faf45f050db042458d90514ce1408def9db45fcd90514ce1408def9dec9d97de88b45e8c645e90cd96de88945e8db5df8d96de88b45f8c9'],
  ['slot_empty', 0x080873eb, '8b45e466833800752483ec04ff7510ff750c6800c41408e805d8fdff83c410d90548c414'],
  ['slot_contents_gate', 0x08087490, '837d0c030f85260200008b45f080782602'],
  ['slot_discount', 0x080876c0, '8b45f00fb6908d000000b86400000029d050db042458d84df4d9054cc41408dec9d845f8'],
  ['move_gates', 0x080a6562, '837d080075088b45f4e9440300008b4508668b400425feff00006683f802742e8b4508668b400425feff00006683f804741c8b4508668b400425feff00006683f81a740a8b45f4e90603000089f68b45088b80540b000083e00185c075088b45f4e9ec0200008b45088b8074010000250000020085c0740a8b45f4e9d202000089f68b45088b807401000083e04f85c075088b45f4e9b80200008b450883b8500b0000007f088b45f4'],
  ['move_delta', 0x080a6610, '0fb7152c983e088b45080fb7804001000029c289d08945f0837df00079098d45f0810060ea0000'],
  ['move_call', 0x080a66b8, 'db45ecd905f0ed1408def9d95dc483ec0c6a01db45f0d905f0ed1408def98d6424fcd91c248b4508ffb074010000ff75c48d45d850e8be57000083c420'],
  ['move_divide20', 0x080a66f8, '8b4508d945d8d905f4ed1408def9d98054010000dec1d95dc88b4508d945dcd905f4ed1408def9d98058010000dec1d9'],
  ['changespeed_anchors', 0x080b7f5a, '66c740048cb38b45fc66c7400608008b45fc66c7400858008b55fc66a12c983e086689420a83ec0c68c0d63f08e8dcfafaff'],
  ['itemsweight_memcpy', 0x0809854b, '6a10ff750c8b45fc83c00450e8f4cbfcff83c4108b45fc66'],
  ['itemsweight_anchors', 0x0809855f, '8b45fc66c740048cb38b45fc66c740060c008b45fc66c74008b7008b55fc66a12c983e086689420a83ec0c68c0d63f08e8d4f4fc'],
  ['doemote_anchors', 0x080ded93, '8b45fc66c740048cb38b45fc66c740060c008b45fc66c7400891008b55fc66a12c983e086689420a83ec0c68c0d63f08e8a08cf8ff83c410c9c38d7600'],
  ['commit_null', 0x08067a73, '837d0800751b83ec0c6824671408e886d1ffff83c410b8ffffffffe9'],
  ['commit_ring_limit', 0x08067ad9, 'ff4004817804ef4902007f0b8b45088b40048945f4eb'],
  ['timecode_sec_mod', 0x08065101, '8b55f0c745ec5802000089d099f77dec89d0c1e00201d08d14850000000001d08d1c85'],
  ['timecode_usec_div', 0x08065128, '8b4df4c745ecad8bdb688b45ecf7e9c1fa0c89c8c1f81f29c289d08d04180fb7c089c08b5dfcc9c3'],
].map(([id, address, hex]) =>
  Object.freeze({ id, address, size: hex.length / 2, hex }),
));

export const CLIENT_ANCHORS = Object.freeze([
  ['spawn_speed_default_100', 0x00446911, '668b5656663bd3668b46088b6f107505ba64000000'],
  ['spawn_speed_write_0xfc', 0x00446933, '66899428fc000000'],
  ['spawn_coordinate_scale_20', 0x00446783, 'd80d40ea6600'],
  ['keymap_source_rows_6_7', 0x00803350, '000000005600000000000000410000000000000046000000000000004600000000000000200000000000000020000000000000005a0000000000000020000000'],
  ['keymap_runtime_pre_rows_6_7', 0x00803960, '000000000000000028200000070000004a756d700000000000000000000000000000000000000000000000000b2000000800000052756e0000000000000000000000000000000000'],
  ['socket_vtable', 0x0066f438, 'd0d24900e0d74900a0da4900a0e14900'],
  ['send_optional_wait', 0x0049d7ec, '8a474584c075076a64'],
  ['send_xor_limit', 0x0049d808, '3d000200007d0c8a4c3850300c30403b'],
  ['send_import_call', 0x0049d81b, '8b57286a00535652ff152ce6660083f8ff75'],
  ['send_wouldblock', 0x0049d82e, 'ff1508e666003d3327000075'],
  ['send_retry_enqueue', 0x0049d849, '33c085db7e133d000200007d0c8a4c3850300c30403bc37ced53568d4f14e8e4090000c6876808000001'],
  ['retry_alloc_before_capacity', 0x0049e252, '6a0c8bf9e815770f008bf08b470883c4043d10270000'],
  ['handler_pressed', 0x00485710, '8b44240885c05356578b'],
  ['handler_selected', 0x0048571d, '8b86e4000000668b98569c00006685db74'],
  ['handler_local_flags', 0x0048573f, '8bc2c1e0052bc28d0440c1e0048b8408f0000000a9803a0000753ca80175'],
  ['handler_target_flags', 0x0048575e, '663bfb74228bd381e2ffff00008bc2c1e0052bc28d0440c1e004f78408f400000000000100751152'],
  ['handler_jump_init_call', 0x00485785, '52e8a5eaf7ff6a'],
  ['handler_builder_call', 0x0048578b, '6a006a018bcee8eaacfcff'],
  ['jump_init_range', 0x00404235, '85db5556578be90f8e6401000081fb401f00000f'],
  ['jump_init_type_gate', 0x00404272, '668b46086685c00f95c184c90f8422010000663d05000f8418010000663d06000f840e010000663d07000f8404010000663d08000f'],
  ['jump_init_state_flag', 0x00404398, '8a86a00500000c048886a0'],
  ['builder_magic_transport', 0x00450486, '8b461485c066c74424048cb374158b881cff0000e8d1500400'],
  ['builder_timecode', 0x00450494, '8b881cff0000e8d1500400e8e854140066'],
  ['builder_header_target', 0x004504a9, '8b86e400000066c7442406080066c74424081d80668b08668b80569c0000663bc866894c240c7405668944240c668b44'],
  ['builder_send', 0x004504db, '8b4e04668944240e8b89b03700008b116a0c8d44240850'],
  ['animation_scale_read', 0x0040a479, '668b8efc000000894c2434db4424'],
  ['animation_scale_write', 0x0040a49f, 'd94424348b97fc020000d9e1d95a5cd9442434d88f18110000d99f'],
  ['animation_raise_offset', 0x0040d15b, '8d4e0c89118b47048941048b57088b86a8050000895108d98018110000d84614d95e'],
  ['hierarchy_alignment_table', 0x005a53c2, '8bff964e5a0061515a004b525a00964e5a004b525a00'],
].map(([id, address, hex]) =>
  Object.freeze({ id, address, size: hex.length / 2, hex }),
));

export const EXPECTED_SERVER_CALL_EDGES = Object.freeze([
  ['send_PlayerItemsWeight', 0x080985f1, 'DoPlayerItemsWeight'],
  ['dec_player_items_weight', 0x08087786, 'send_PlayerItemsWeight'],
  ['dec_player_items_weight', 0x0808780c, 'spawn_change_modspeed'],
  ['inc_player_items_weight', 0x08087262, 'send_PlayerItemsWeight'],
  ['inc_player_items_weight', 0x08087302, 'send_MsgNoArg'],
  ['inc_player_items_weight', 0x08087324, 'spawn_change_modspeed'],
  ['inc_dec_player_items_weight', 0x08087857, 'inc_player_items_weight'],
  ['inc_dec_player_items_weight', 0x0808788f, 'dec_player_items_weight'],
  ['spawn_change_modspeed', 0x080c215c, 'get_speedmod_by_itemsweight'],
  ['spawn_change_modspeed', 0x080c221d, 'spawn_cal_pure_vithp_table'],
  ['spawn_change_modspeed', 0x080c22bc, 'get_hp_run_speed_table_value'],
  ['spawn_change_modspeed', 0x080c2356, 'find_session_spawnpointer'],
  ['spawn_change_modspeed', 0x080c2384, 'DoChangeSpawnSpeed'],
  ['make_spawn_npc_announce', 0x0808b9d6, 'make_spawn_npc'],
  ['make_spawn_npc_announce', 0x0808bb2c, 'spawn_change_modspeed'],
  ['summon_pet', 0x0812cccc, 'make_spawn_npc'],
  ['summon_pet', 0x0812d036, 'spawn_change_modspeed'],
  ['do_trade', 0x080f112c, 'send_PlayerItemsWeight'],
  ['do_trade', 0x080f113c, 'spawn_change_modspeed'],
  ['do_trade', 0x080f1172, 'send_PlayerItemsWeight'],
  ['do_trade', 0x080f1182, 'spawn_change_modspeed'],
  ['do_direct_effect_summonpet', 0x080ee494, 'summon_pet'],
  ['update_local_spawn_position', 0x080a66ed, 'calculateMove'],
  ['perform_localspawn', 0x08092d02, 'update_local_spawn_position'],
  ['spawn_cal_pure_vithp_table', 0x0808e41f, 'get_spawn_class_constant'],
  ['spawn_cal_pure_vithp_table', 0x0808e46e, 'get_hp_table_value'],
  ['spawn_cal_pure_vithp_table', 0x0808e481, 'get_stats_bonus_table_value'],
  ['calc_items_weight_by_slottypeno', 0x080873e0, 'get_slot_pointer'],
  ['calc_items_weight_by_slottypeno', 0x08087453, 'find_itembase'],
  ['DoPlayerItemsWeight', 0x0809858f, 'commit_addto_queue'],
  ['DoChangeSpawnSpeed', 0x080b7f87, 'commit_addto_queue'],
  ['DoEmote', 0x080dedc3, 'commit_addto_queue'],
  ['DoUpEmote', 0x080db7a7, 'DoEmote'],
].map(([callerSymbol, callsite, targetSymbol]) =>
  Object.freeze({ callerSymbol, callsite, targetSymbol }),
));

export const EXPECTED_CLIENT_CALL_EDGES = Object.freeze([
  ['spawn_update_parser', 0x00446b38, 0x0040a0d0],
  ['space_dispatch_case', 0x00480f6e, 0x00485710],
  ['space_jump_handler', 0x00485786, 0x00404230],
  ['space_jump_handler', 0x00485791, 0x00450480],
  ['jump_initializer', 0x00404305, 0x004acf60],
  ['jump_initializer', 0x00404358, 0x00406e30],
  ['jump_initializer', 0x00404368, 0x00406e30],
  ['jump_initializer', 0x0040438a, 0x00595986],
  ['jump_emote_frame_builder', 0x0045049a, 0x00495570],
  ['jump_emote_frame_builder', 0x0045049f, 0x0059598c],
  ['socket_immediate_send', 0x0049d867, 0x0049e250],
  ['socket_queue_drain', 0x0049d923, 0x0049e2d0],
  ['socket_ring_enqueue', 0x0049e256, 0x00595970],
  ['socket_ring_enqueue', 0x0049e27c, 0x00595970],
  ['socket_ring_pop', 0x0049e2e9, 0x00595980],
  ['socket_ring_pop', 0x0049e2ef, 0x00595980],
  ['socket_ring_destroy', 0x0049e324, 0x00595980],
].map(([callerId, callsite, target]) =>
  Object.freeze({ callerId, callsite, target }),
));

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E152-R01',
    status: 'open',
    route: 'RR-05',
    title: '完整 KF 播放速率、相位与 tempo 公式未执行',
    whyOpen: '静态字节只闭合模型缩放/变换字段写入，未执行关键帧采样、混叠或动画时钟，不能把 model+0x1118 或 root+0x5c 命名为动画播放速率。',
    acceptance: '以原版客户端逐帧观测 KF 读取、clock 累加、帧选择和视觉姿态，并与 Web 播放器逐步对齐。',
  }),
  Object.freeze({
    id: 'E152-R02',
    status: 'open',
    route: 'RR-03',
    title: '运行态键重复、焦点与 IME 时序未观测',
    whyOpen: '已闭合 WM_KEYDOWN/WM_KEYUP 解析与 Space 状态机，但未执行真实窗口焦点切换、键盘重复、IME 拦截或消息队列时序。',
    acceptance: '在焦点切换、长按、IME 开启与失焦恢复场景抓取真实消息序并对照状态位。',
  }),
  Object.freeze({
    id: 'E152-R03',
    status: 'open',
    route: 'RR-11+RR-16',
    title: '实时客户端/服务端投递、抓包与饱和/重连时序未观测',
    whyOpen: '帧格式与服务端 commit queue、客户端 socket retry ring 为静态边界；未抓取在线流量或执行队列饱和、断线重连。',
    acceptance: '在授权环境抓取 0x0058/0x00b7/0x801d 的线序与延迟，注入可恢复阻塞并记录两端队列水位。',
  }),
  Object.freeze({
    id: 'E152-R04',
    status: 'open',
    route: 'RR-03+RR-11',
    title: 'calculateMove 完整转向、加速、坡度与后退分支未闭合',
    whyOpen: '已固定调用点、20.0 除法和前向校准 0.1*effectiveSpeed*dtSeconds；完整 2,431 字节函数的多分支动态行为未执行。',
    acceptance: '对前向/后退、转向、速度边界、禁行位置与坡度场景采集原版位移轨迹，并逐分支对照模型。',
  }),
  Object.freeze({
    id: 'E152-R05',
    status: 'open',
    route: 'RR-11',
    title: 'spawn_cal_pure_vithp_table 的 max-HP、buff 与装备运行态语义未闭合',
    whyOpen: '纯函数公式与表读取已静态闭合，但 spawn+0x30、spawn+0x3c、装备和临时加成在运行态的写入来源未全部执行验证。',
    acceptance: '构造装备变化、buff/debuff、最大 HP 变更及高类型编号样本，实测纯 HP 百分比与表修正。',
  }),
  Object.freeze({
    id: 'E152-R06',
    status: 'open',
    route: 'RR-11',
    title: 'fixed/statue 与 summon_pet 重写顺序的运行态触发未闭合',
    whyOpen: '静态可见 make_spawn_npc -10000 初值与 make_spawn_npc_announce 无条件重算，及 summon_pet 先重算后改类型 0x18 的顺序风险；具体触发与外部 modifier 写入时序仍未观测。',
    acceptance: '对位置类型 {0,3} 与召唤宠创建/刷新流程采集每阶段 spawn+0xb50、type 与 modifier，验证是否擦除修正。',
  }),
  Object.freeze({
    id: 'E152-R07',
    status: 'open',
    route: 'RR-03+RR-11',
    title: '重量增减阈值告警不对称与装备减重运行流未闭合',
    whyOpen: '增量分支显式发送 0x84/0x85，减量分支无对应告警；同时尚未执行实际装备交换、堆叠和负重降低路径来确认运行态后果。',
    acceptance: '以阈值穿越、临界 2*STR 与减量脚本对照原版告警、重算次数及装备栏变化。',
  }),
  Object.freeze({
    id: 'E152-R08',
    status: 'open',
    route: 'RR-11+RR-16',
    title: '服务端 commit_addto_queue 与客户端发送环的外部生命周期未闭合',
    whyOpen: '两者最大容量/环绕与提交入口已固定，但会话对象生命周期、队列分配失败、运行态提交节拍和真正 socket 写出时刻未观测。',
    acceptance: '记录逐帧入队/出队、指针生命周期与 WSAEWOULDBLOCK 重试，对照 0x249ef 服务端边界和 0x2710 客户端容量。',
  }),
  Object.freeze({
    id: 'E152-R09',
    status: 'open',
    route: 'RR-03+RR-05',
    title: 'Web 产品、浏览器与视觉 1:1 验收未进行',
    whyOpen: '本轮为静态逆向证据闭环，未修改或启动 Web 产品，也不声称移动速度、步频或 Space 动画与原版 1:1。',
    acceptance: '基于本静态合同实现原版定位后的 Web 接入，并完成浏览器、视觉与网络端到端验收。',
  }),
  Object.freeze({
    id: 'E152-R10',
    status: 'open',
    route: 'RR-03+RR-11',
    title: '多人预测/回滚与非 US 键盘布局未闭合',
    whyOpen: 'Space 跳跃输入和位置同步均为单机静态模型边界，未验证多人预测、校正、丢包回滚、不同扫描码或输入法布局。',
    acceptance: '在多客户端高延迟/丢包环境与非 US 布局设备上对照位移、跳跃拒绝和纠正序列。',
  }),
]);

export const ACCEPTANCE_MATRIX = Object.freeze(
  RESIDUALS.map((residual) =>
    Object.freeze({
      id: residual.id,
      route: residual.route,
      status: residual.status,
      staticContractClosed: true,
      runtimeAcceptanceOpen: true,
      failureAssertion:
        `若未能逐项观测并对照 ${residual.title}，验收保持失败并不得关闭 ${residual.id}。`,
      acceptance: residual.acceptance,
    }),
  ),
);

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
    '只读核验冻结客户端 PE32、zoned ELF32、hp_run_speed.txt 与 17 个冻结依赖，并仅运行 Node 确定性静态模型/夹具；未执行原版二进制，未联网/SSH/DB/VM/GUI/服务，未抓包/注入/写产品，未修改共享台账或 Git。',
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

function resolveExternalServerFile(spec, serverRoot) {
  const base = path.resolve(serverRoot);
  const basename = spec.serverBasename;
  const candidates = [
    path.join(base, basename),
    path.join(base, 'home', 'game', 'newworld', 'zoned', basename),
    path.join(base, 'server', 'home', 'game', 'newworld', 'zoned', basename),
  ];
  const chosen = candidates.find((candidate) => fs.existsSync(candidate))
    ?? candidates[0];
  if (!pathContains(base, chosen)) {
    throw new Error(`E152 ${spec.id} escapes server root: ${serverRoot}`);
  }
  const stat = fs.lstatSync(chosen);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(
      `E152 ${spec.id} is not a regular non-link file: ${chosen}`,
    );
  }
  const real = fs.realpathSync.native(chosen);
  const realBase = fs.realpathSync.native(base);
  if (!pathContains(realBase, real)) {
    throw new Error(`E152 ${spec.id} resolves outside server root: ${chosen}`);
  }
  return chosen;
}

export function resolveInputFile(spec, { serverRoot = defaultServerRoot() } = {}) {
  return spec.external
    ? resolveExternalServerFile(spec, serverRoot)
    : resolveRepositoryFile(spec.logicalPath, `E152 ${spec.id}`);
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
        && rva < candidate.virtualAddress + candidate.rawSize,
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
    } else if ([0x70, 0x71, 0x72, 0x73].includes(opcode2)) {
      takeModRm(1);
      mnemonic = 'mmx-shift';
    } else if (opcode2 === 0xba) {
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
  } else if ([0x04, 0x0c, 0x14, 0x1c, 0x24, 0x2c, 0x34, 0x3c].includes(opcode)) {
    cursor += 1;
    mnemonic = 'alu-acc8';
  } else if ([0x05, 0x0d, 0x15, 0x1d, 0x25, 0x2d, 0x35, 0x3d].includes(opcode)) {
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
  } else if ([0xf1, 0xf4, 0xf5, 0xf8, 0xf9, 0xfa, 0xfb, 0xfc, 0xfd].includes(opcode)) {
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

function decodeByteSpan(bytes, address) {
  let cursor = 0;
  const instructions = [];
  let invalidCount = 0;
  while (cursor < bytes.length) {
    const instruction = decodeX86Instruction(bytes, cursor);
    if (instruction.length <= 0) {
      throw new Error(`zero-length instruction at ${hex(address + cursor)}`);
    }
    if (!instruction.valid) invalidCount += 1;
    if (instruction.directTarget !== null) {
      instruction.directTarget = (address + instruction.directTarget) >>> 0;
    }
    instruction.address = (address + cursor) >>> 0;
    instructions.push(instruction);
    cursor += instruction.length;
    if (cursor > bytes.length) {
      throw new Error(`instruction crosses span boundary at ${hex(address)}`);
    }
  }
  return {
    address,
    size: bytes.length,
    exactBoundary: cursor === bytes.length,
    invalidCount,
    instructionCount: instructions.length,
    instructions,
  };
}

export function decodeBinarySpan(binary, address, size) {
  return decodeByteSpan(binary.readVirtual(address, size), address);
}

export function parseServerElf(buffer, assertFn = () => {}) {
  assertFn(buffer.length >= 52, 'server ELF header size');
  assertFn(buffer.subarray(0, 4).toString('hex') === '7f454c46', 'server ELF magic');
  assertFn(buffer.readUInt8(4) === 1, 'server ELF32');
  assertFn(buffer.readUInt8(5) === 1, 'server ELF little-endian');
  assertFn(buffer.readUInt16LE(16) === 2, 'server ET_EXEC');
  assertFn(buffer.readUInt16LE(18) === 3, 'server EM_386');
  const header = {
    magic: buffer.subarray(0, 4).toString('hex'),
    elfClass: buffer.readUInt8(4),
    endianness: buffer.readUInt8(5),
    type: buffer.readUInt16LE(16),
    machine: buffer.readUInt16LE(18),
    entry: buffer.readUInt32LE(24),
    programHeaderOffset: buffer.readUInt32LE(28),
    sectionHeaderOffset: buffer.readUInt32LE(32),
    flags: buffer.readUInt32LE(36),
    headerSize: buffer.readUInt16LE(40),
    programHeaderEntrySize: buffer.readUInt16LE(42),
    programHeaderCount: buffer.readUInt16LE(44),
    sectionHeaderEntrySize: buffer.readUInt16LE(46),
    sectionHeaderCount: buffer.readUInt16LE(48),
    sectionNameStringIndex: buffer.readUInt16LE(50),
  };
  const programHeaders = [];
  for (let index = 0; index < header.programHeaderCount; index += 1) {
    const offset =
      header.programHeaderOffset + index * header.programHeaderEntrySize;
    programHeaders.push({
      index,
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
  const rawSections = [];
  for (let index = 0; index < header.sectionHeaderCount; index += 1) {
    const offset =
      header.sectionHeaderOffset + index * header.sectionHeaderEntrySize;
    rawSections.push({
      index,
      nameOffset: buffer.readUInt32LE(offset),
      type: buffer.readUInt32LE(offset + 4),
      flags: buffer.readUInt32LE(offset + 8),
      address: buffer.readUInt32LE(offset + 12),
      offset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      info: buffer.readUInt32LE(offset + 28),
      addressAlign: buffer.readUInt32LE(offset + 32),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const sectionStringTable = rawSections[header.sectionNameStringIndex];
  const readCString = (table, offset) => {
    const start = table.offset + offset;
    let end = start;
    while (end < table.offset + table.size && buffer[end] !== 0) end += 1;
    return buffer.subarray(start, end).toString('latin1');
  };
  const sections = rawSections.map((section) => ({
    ...section,
    name: readCString(sectionStringTable, section.nameOffset),
  }));

  function virtualToFileOffset(address) {
    const section = sections.find(
      (candidate) =>
        candidate.type !== 8
        && address >= candidate.address
        && address < candidate.address + candidate.size,
    );
    return section ? section.offset + address - section.address : -1;
  }

  function readVirtual(address, size) {
    const offset = virtualToFileOffset(address);
    if (offset < 0 || offset + size > buffer.length) {
      throw new Error(
        `server virtual range out of bounds: ${hex(address)} + ${size}`,
      );
    }
    const section = sections.find(
      (candidate) =>
        candidate.type !== 8
        && address >= candidate.address
        && address < candidate.address + candidate.size,
    );
    if (address + size > section.address + section.size) {
      throw new Error(`server virtual range crosses section: ${hex(address)}`);
    }
    return buffer.subarray(offset, offset + size);
  }

  const symbols = [];
  const symbolTable = sections.find((section) => section.name === '.symtab');
  if (symbolTable) {
    const stringTable = sections[symbolTable.link];
    for (
      let offset = symbolTable.offset;
      offset < symbolTable.offset + symbolTable.size;
      offset += symbolTable.entrySize
    ) {
      const name = readCString(stringTable, buffer.readUInt32LE(offset));
      const info = buffer.readUInt8(offset + 12);
      const sectionIndex = buffer.readUInt16LE(offset + 14);
      symbols.push({
        name,
        value: buffer.readUInt32LE(offset + 4),
        size: buffer.readUInt32LE(offset + 8),
        info,
        binding: info >> 4,
        type: info & 0xf,
        other: buffer.readUInt8(offset + 13),
        sectionIndex,
        sectionName: sections[sectionIndex]?.name ?? '',
      });
    }
  }
  const definedFunctions = symbols.filter(
    (symbol) => symbol.type === 2 && symbol.sectionIndex !== 0,
  );
  const nonZeroFunctions = definedFunctions.filter((symbol) => symbol.size > 0);
  const uniqueFunctions = [
    ...new Map(
      nonZeroFunctions.map((symbol) => [
        `${symbol.sectionIndex}:${symbol.value}:${symbol.size}`,
        symbol,
      ]),
    ).values(),
  ];
  let instructionCount = 0;
  let invalidCount = 0;
  let directCallCount = 0;
  const directTargets = new Set();
  let boundaryFailures = 0;
  for (const symbol of uniqueFunctions) {
    const decoded = decodeByteSpan(
      readVirtual(symbol.value, symbol.size),
      symbol.value,
    );
    instructionCount += decoded.instructionCount;
    invalidCount += decoded.invalidCount;
    if (!decoded.exactBoundary) boundaryFailures += 1;
    for (const instruction of decoded.instructions) {
      if (instruction.controlFlow === 'direct-call') {
        directCallCount += 1;
        directTargets.add(instruction.directTarget);
      }
    }
  }
  const aliasGroups = Object.values(
    nonZeroFunctions.reduce((groups, symbol) => {
      const key = `${symbol.sectionIndex}:${symbol.value}:${symbol.size}`;
      (groups[key] ??= []).push(symbol);
      return groups;
    }, {}),
  ).filter((group) => group.length > 1);
  const functionCensus = {
    definedFunctions: definedFunctions.length,
    textFunctions: definedFunctions.filter((symbol) => symbol.sectionName === '.text').length,
    initFunctions: definedFunctions.filter((symbol) => symbol.sectionName === '.init').length,
    finiFunctions: definedFunctions.filter((symbol) => symbol.sectionName === '.fini').length,
    nonzeroFunctions: nonZeroFunctions.length,
    uniqueFunctionSpans: uniqueFunctions.length,
    duplicateAliases: aliasGroups.map((group) => ({
      names: group.map((symbol) => symbol.name).sort(),
      address: hex(group[0].value),
      size: group[0].size,
      sha256: sha256(readVirtual(group[0].value, group[0].size)),
      section: group[0].sectionName,
    })),
    instructionCount,
    invalidInstructionCount: invalidCount,
    exactBoundaryFailures: boundaryFailures,
    directCalls: directCallCount,
    uniqueDirectTargets: directTargets.size,
    uniqueDirectTargetHex: [...directTargets]
      .sort((left, right) => left - right)
      .map((target) => hex(target)),
  };

  const symbolMap = new Map();
  for (const symbol of symbols) {
    if (symbol.type === 2 && !symbolMap.has(symbol.name)) {
      symbolMap.set(symbol.name, symbol);
    }
  }
  const addressSymbolMap = new Map();
  for (const symbol of symbols) {
    if (!addressSymbolMap.has(symbol.value)) {
      addressSymbolMap.set(symbol.value, symbol.name);
    }
  }

  function readSymbolBytes(name) {
    const symbol = symbolMap.get(name);
    if (!symbol) throw new Error(`server symbol not found: ${name}`);
    return readVirtual(symbol.value, symbol.size);
  }

  return {
    buffer,
    header,
    programHeaders,
    segments: programHeaders.filter((entry) => entry.type === 1),
    sections,
    symbols,
    symbolMap,
    addressSymbolMap,
    definedFunctions,
    functionCensus,
    virtualToFileOffset,
    readVirtual,
    readSymbolBytes,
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

export function parseKeymapSource(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length !== 47 * 32) {
    throw new Error('keymap source must be a 1504-byte Buffer');
  }
  return Array.from({ length: 47 }, (_, index) => {
    const offset = index * 32;
    return {
      index,
      modifier: buffer.readUInt32LE(offset),
      key: buffer.readUInt32LE(offset + 4),
    };
  });
}

export function parseKeymapRuntime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length !== 78 * 36) {
    throw new Error('keymap runtime must be a 2808-byte Buffer');
  }
  return Array.from({ length: 78 }, (_, index) => {
    const offset = index * 36;
    const rawName = buffer.subarray(offset + 16, offset + 36);
    const terminator = rawName.indexOf(0);
    return {
      index,
      modifier: buffer.readUInt32LE(offset),
      key: buffer.readUInt32LE(offset + 4),
      action: buffer.readUInt32LE(offset + 8),
      actionHex: hex(buffer.readUInt32LE(offset + 8), 4),
      id: buffer.readUInt32LE(offset + 12),
      name: (terminator < 0
        ? rawName
        : rawName.subarray(0, terminator)
      ).toString('latin1'),
      recordHex: buffer.subarray(offset, offset + 36).toString('hex'),
    };
  });
}

export function buildKeymapPostConstructor(sourceBuffer, runtimePreBuffer) {
  const source = Buffer.from(sourceBuffer);
  const runtime = Buffer.from(runtimePreBuffer);
  parseKeymapSource(source);
  parseKeymapRuntime(runtime);
  for (let index = 0; index < 47; index += 1) {
    const sourceOffset = index * 32;
    const runtimeOffset = index * 36;
    runtime.writeUInt32LE(
      source.readUInt32LE(sourceOffset + 4),
      runtimeOffset + 4,
    );
    runtime.writeUInt32LE(
      source.readUInt32LE(sourceOffset),
      runtimeOffset,
    );
  }
  runtime.writeUInt32LE(0xf000, 34 * 36);
  runtime.writeUInt32LE(0xf000, 40 * 36);
  return runtime;
}

function keymapRows(map) {
  return Buffer.isBuffer(map) ? parseKeymapRuntime(map) : map;
}

export function resolveKeydownAction(inputOrMap, keyArg, modifierArg) {
  const input =
    inputOrMap && typeof inputOrMap === 'object'
      && !Array.isArray(inputOrMap)
      && !Buffer.isBuffer(inputOrMap)
      ? inputOrMap
      : { map: inputOrMap, key: keyArg, modifier: modifierArg };
  const rows = keymapRows(input.map);
  const key = Number(input.key) >>> 0;
  const modifier = Number(input.modifier ?? 0) >>> 0;
  for (const row of rows) {
    if (row.key !== key) continue;
    if (row.modifier === 0xf000) return row;
    if (row.modifier === 0) {
      if ((modifier & 0xf) === 0) return row;
      continue;
    }
    if (modifier !== 0 && (modifier & row.modifier) !== 0) return row;
  }
  return null;
}

export function resolveKeyupAction(inputOrMap, keyArg, modifierArg) {
  const resolved = resolveKeydownAction(inputOrMap, keyArg, modifierArg);
  return resolved && (resolved.action & 0xf000) === 0x4000 ? resolved : null;
}

export function applyMappedKeyState(stateBuffer, key, pressed) {
  if (!Buffer.isBuffer(stateBuffer) || stateBuffer.length !== 16) {
    throw new Error('mapped key state must be a 16-byte Buffer');
  }
  const normalizedKey = Number(key) & 0xff;
  if (normalizedKey === 0x14 || normalizedKey === 0x5f) {
    return { skipped: true, byteIndex: null, mask: 0 };
  }
  const byteIndex = normalizedKey >> 3;
  const mask = 1 << (normalizedKey & 7);
  if (pressed) stateBuffer[byteIndex] |= mask;
  else stateBuffer[byteIndex] &= ~mask;
  return { skipped: false, byteIndex, mask };
}

export function buildSpawnSpeedFrame({
  spawnId,
  speed,
  timecode = 0x1234,
}) {
  const wire = Buffer.alloc(12);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(8, 2);
  wire.writeUInt16LE(0x0058, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(spawnId & 0xffff, 8);
  wire.writeUInt16LE(
    Math.max(0, Math.min(255, Math.trunc(speed))) & 0xffff,
    10,
  );
  return wire;
}

export function buildPlayerItemsWeightFrame({
  weight,
  state,
  padding = [0, 0, 0],
  timecode = 0x1234,
}) {
  if (!Array.isArray(padding) || padding.length !== 3) {
    throw new Error('player-items-weight padding must contain three bytes');
  }
  const wire = Buffer.alloc(16);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(12, 2);
  wire.writeUInt16LE(0x00b7, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeFloatLE(weight, 8);
  wire.writeUInt8(state & 0xff, 12);
  for (let index = 0; index < 3; index += 1) {
    wire.writeUInt8(padding[index] & 0xff, 13 + index);
  }
  return wire;
}

export function buildJumpEmoteFrame({
  localId,
  selfId,
  selectedId,
  requestType = 1,
  timecode = 0x1234,
}) {
  const local = localId ?? selfId;
  if (local === undefined || selectedId === undefined || selectedId === null) {
    throw new Error('jump frame requires local and selected IDs');
  }
  const wire = Buffer.alloc(12);
  wire.writeUInt16LE(0xb38c, 0);
  wire.writeUInt16LE(8, 2);
  wire.writeUInt16LE(0x801d, 4);
  wire.writeUInt16LE(timecode & 0xffff, 6);
  wire.writeUInt16LE(
    Number(local) === Number(selectedId)
      ? Number(local) & 0xffff
      : Number(selectedId) & 0xffff,
    8,
  );
  wire.writeUInt16LE(requestType & 0xffff, 10);
  return wire;
}

export function parseCommonFrame(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    throw new Error('frame must be a Buffer of at least 8 bytes');
  }
  const magic = buffer.readUInt16LE(0);
  const declaredLength = buffer.readUInt16LE(2);
  const wireLength = declaredLength + 4;
  if (magic !== 0xb38c) {
    throw new Error(`frame magic mismatch: ${hex(magic, 4)}`);
  }
  if (buffer.length !== wireLength) {
    throw new Error(
      `frame wire length mismatch: actual=${buffer.length} declared+4=${wireLength}`,
    );
  }
  return {
    magic: hex(magic, 4),
    declaredLength,
    wireLength,
    opcode: buffer.readUInt16LE(4),
    opcodeHex: hex(buffer.readUInt16LE(4), 4),
    timecode: buffer.readUInt16LE(6),
    payload: buffer.subarray(8),
    payloadHex: buffer.subarray(8).toString('hex'),
  };
}

export function modelHpSpeedTable(text) {
  const lines = String(text).replace(/\r\n?/gu, '\n').trimEnd().split('\n');
  if (lines[0] !== 'hp\tPC_run_speed\tNPC_run_speed') {
    throw new Error('hp_run_speed header mismatch');
  }
  const rows = lines.slice(1).map((line) => {
    const [hpPercent, pc, npc] = line.split('\t').map(Number);
    return { hpPercent, pc, npc };
  });
  if (
    rows.length !== 100
    || rows.some((row, index) =>
      row.hpPercent !== index + 1
      || !Number.isInteger(row.pc)
      || !Number.isInteger(row.npc)
    )
  ) {
    throw new Error('hp_run_speed rows must be ordered 1..100');
  }
  const runs = [];
  for (const row of rows) {
    const previous = runs[runs.length - 1];
    if (
      previous
      && previous.pc === row.pc
      && previous.npc === row.npc
    ) {
      previous.end = row.hpPercent;
    } else {
      runs.push({
        start: row.hpPercent,
        end: row.hpPercent,
        pc: row.pc,
        npc: row.npc,
      });
    }
  }
  const flattened = rows.flatMap((row) => [row.pc, row.npc]);
  return { rows, runs, flattened, capacityDwords: 200 };
}

export function computeHpSpeedInput({
  hpPercent,
  classIndex,
  table,
  capacityDwords = 200,
}) {
  const rawClass = Number(classIndex) | 0;
  const clampedClass = Math.max(0, Math.min(100, rawClass));
  const rawHpPercent = Number(hpPercent) | 0;
  const shifted = ((rawHpPercent >>> 0) << 1) >>> 0;
  const index = (shifted + clampedClass - 2) | 0;
  const inBounds = index >= 0 && index < capacityDwords;
  const flat = Array.isArray(table)
    ? table
    : table?.flattened;
  if (inBounds && flat && index >= flat.length) {
    throw new Error('hp speed table shorter than declared capacity');
  }
  return {
    rawClass,
    clampedClass,
    rawHpPercent,
    index,
    capacityDwords,
    inBounds,
    value: inBounds && flat ? flat[index] : null,
    fault: inBounds ? null : 'out-of-bounds-hp-run-speed-table',
  };
}

export function computeWeightPenalty({ strength, weight }) {
  const strengthValue = Number(strength);
  const weightValue = Number(weight);
  if (!Number.isFinite(strengthValue) || strengthValue <= 0) {
    return {
      belowStrength: false,
      penalty: null,
      fault: 'non-positive-or-non-finite-strength',
    };
  }
  if (!Number.isFinite(weightValue)) {
    return {
      belowStrength: false,
      penalty: null,
      fault: 'non-finite-weight',
    };
  }
  if (weightValue < strengthValue) {
    return { belowStrength: true, penalty: 0, fault: null };
  }
  const rawPenalty = Math.trunc(
    (-100 * (weightValue - strengthValue)) / strengthValue,
  );
  return {
    belowStrength: false,
    penalty: rawPenalty === 0 ? 0 : rawPenalty,
    fault: null,
  };
}

export function resolveSlotContentTable(slotTypeNo) {
  if (slotTypeNo === 3) {
    return {
      slotTypeNo,
      contentIdTableOffset: 0x742,
      contentIdSlotStrideBytes: 20,
    };
  }
  if (slotTypeNo === 6) {
    return {
      slotTypeNo,
      contentIdTableOffset: 0x5c6,
      contentIdSlotStrideBytes: 20,
    };
  }
  return {
    slotTypeNo,
    contentIdTableOffset: 0x68a,
    contentIdSlotStrideBytes: 20,
  };
}

export function resolveSlotWeightLookupPlan(slotTypeNo) {
  const normalizedType = Number(slotTypeNo);
  return {
    slotTypeNo: normalizedType,
    ownRecordLookup:
      normalizedType === 3 || normalizedType === 4
        ? 'get_slot_pointer'
        : 'context-tables',
    ...resolveSlotContentTable(normalizedType),
  };
}

export function computeSlotWeight({
  occupied,
  slotTypeNo,
  ownCount,
  ownDefinition,
  contentItems = [],
}) {
  if (!occupied) {
    return {
      occupied: false,
      value: -1.0,
      ownWeight: 0,
      contentsWeight: 0,
      discountedContents: 0,
      table: resolveSlotContentTable(slotTypeNo),
      lookupPlan: resolveSlotWeightLookupPlan(slotTypeNo),
    };
  }
  const count = Number(ownCount) & 0xffff;
  const ownUnitWeight = Number(ownDefinition.weightAt34 ?? 0);
  const ownWeight = count * ownUnitWeight;
  let contentsWeight = 0;
  let scannedContents = 0;
  if (ownDefinition.contentModeAt26 === 2) {
    scannedContents = Number(ownDefinition.contentCountAt8c ?? 0) & 0xff;
    for (let index = 0; index < scannedContents; index += 1) {
      const content = contentItems[index];
      if (!content || !content.present) continue;
      contentsWeight +=
        (Number(content.count ?? 0) & 0xffff)
        * Number(content.weightAt34 ?? 0);
    }
  }
  const discountByte = Number(ownDefinition.discountAt8d ?? 0) & 0xff;
  const factor = Math.fround(
    Math.fround(100 - discountByte) * Math.fround(0.01),
  );
  const discountedContents = Math.fround(contentsWeight * factor);
  return {
    occupied: true,
    value: Math.fround(ownWeight + discountedContents),
    ownWeight,
    contentsWeight,
    discountedContents,
    discountByte,
    discountFactor: factor,
    scannedContents,
    table: resolveSlotContentTable(slotTypeNo),
    lookupPlan: resolveSlotWeightLookupPlan(slotTypeNo),
  };
}

export function resolvePureVithpClassIndex({ normalizedType, spawn30 }) {
  const type = Number(normalizedType) & 0xfffe;
  return type === 0x18 ? 1 : (Number(spawn30) | 0) - 1;
}

export function modelSpawnCalPureVithpTable({
  classConstant,
  hpTableValue,
  statsBonusValue,
  normalizedType = 4,
  spawn30 = 4,
}) {
  const rawClassConstant = Number(classConstant);
  const classConstantValue = rawClassConstant | 0;
  const hpValue = Number(hpTableValue) | 0;
  const statsValue = Number(statsBonusValue) | 0;
  const hpClassIndex = resolvePureVithpClassIndex({
    normalizedType,
    spawn30,
  });
  const exactProduct = hpValue * statsValue;
  const productInteger = Math.imul(hpValue, statsValue);
  const productWrapped = exactProduct !== productInteger;
  if (classConstantValue === 0) {
    return {
      value: 0,
      classGate: false,
      formulaCalled: false,
      classConstant: 0,
      hpTableValue: hpValue,
      statsBonusValue: statsValue,
      hpClassIndex,
      exactProduct,
      productInteger,
      productWrapped,
      rawValue: 0,
      truncation: 'signed32-toward-zero',
    };
  }
  const rawValue = (
    (classConstantValue / 100)
    * (productInteger / 100)
  );
  const truncated = Math.trunc(rawValue);
  const value = truncated === 0 ? 0 : truncated | 0;
  return {
    value,
    classGate: true,
    formulaCalled: true,
    classConstant: classConstantValue,
    hpTableValue: hpValue,
    statsBonusValue: statsValue,
    hpClassIndex,
    exactProduct,
    productInteger,
    productWrapped,
    rawValue,
    truncation: 'signed32-toward-zero',
  };
}

function clampInteger(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, Math.trunc(Number(value))));
}

export function deriveSpawnHpPercent({ currentHp, maxPureHp }) {
  const current = Number(currentHp);
  const maximum = Number(maxPureHp);
  if (!Number.isFinite(current) || !Number.isFinite(maximum) || maximum <= 0) {
    throw new Error('deriveSpawnHpPercent requires finite HP and positive maxPureHp');
  }
  const percentageShortfall = ((maximum - current) * 100) / maximum;
  const truncValue = Math.trunc(percentageShortfall);
  const deficitPercent = truncValue === 0 ? 0 : truncValue;
  const rawHpPercent = 100 - deficitPercent;
  const hpPercent = clampInteger(rawHpPercent, 1, 100);
  return {
    currentHp: current,
    maxPureHp: maximum,
    percentageShortfall,
    deficitPercent,
    rawHpPercent,
    hpPercent,
    clampedLow: rawHpPercent < 1,
    clampedHigh: rawHpPercent > 100,
  };
}

export function resolveModspeedHpClassIndex(normalizedType) {
  const type = Number(normalizedType) & 0xfffe;
  return type === 0x18 ? 1 : (type >> 1) - 1;
}

export function modelSpawnChangeModspeed({
  spawnType,
  spawnId = 1,
  contextPresent = true,
  context = {},
  speedMod = 0,
  weightPenalty = 0,
  hpPercent,
  currentHp,
  maxPureHp,
  oldRaw = 0,
  sendParam = 1,
  sessionPresent = true,
  hpTable,
  hpRunSpeedValue,
  hpClassIndex,
  timecode = 0x1234,
}) {
  const normalizedType = Number(spawnType) & 0xfffe;
  const pc = normalizedType === 2 || normalizedType === 0x16;
  const npc = normalizedType === 4 || normalizedType === 0x18;
  if (!pc && !npc) {
    return {
      outcome: 'unsupported-type',
      normalizedType,
      writeOccurred: false,
      returnValue: 0,
      broadcast: false,
    };
  }
  if (!contextPresent) {
    return {
      outcome: 'null-context',
      normalizedType,
      writeOccurred: false,
      returnValue: 0,
      broadcast: false,
    };
  }
  const baseSpeed = pc
    ? Number(context.pcBase ?? 0)
    : Number(context.npcBase ?? 0);
  const stateByte = pc
    ? Number(context.pcState ?? 0) & 0xff
    : Number(context.npcState ?? 0) & 0xff;
  const appliedWeightPenalty = pc ? Number(weightPenalty) : 0;
  let hpDerivation;
  if (hpPercent !== undefined) {
    const rawHpPercent = Math.trunc(Number(hpPercent));
    hpDerivation = {
      source: 'explicit-hp-percent',
      currentHp: null,
      maxPureHp: null,
      percentageShortfall: 100 - rawHpPercent,
      deficitPercent: 100 - rawHpPercent,
      rawHpPercent,
      hpPercent: clampInteger(rawHpPercent, 1, 100),
      clampedLow: rawHpPercent < 1,
      clampedHigh: rawHpPercent > 100,
    };
  } else if (currentHp !== undefined || maxPureHp !== undefined) {
    if (currentHp === undefined || maxPureHp === undefined) {
      throw new Error(
        'modelSpawnChangeModspeed requires both currentHp and maxPureHp',
      );
    }
    hpDerivation = {
      source: 'max-pure-hp-and-current-hp',
      ...deriveSpawnHpPercent({ currentHp, maxPureHp }),
    };
  } else {
    hpDerivation = {
      source: 'default-full-hp',
      currentHp: null,
      maxPureHp: null,
      percentageShortfall: 0,
      deficitPercent: 0,
      rawHpPercent: 100,
      hpPercent: 100,
      clampedLow: false,
      clampedHigh: false,
    };
  }
  const effectiveHpPercent = hpDerivation.hpPercent;
  const derivedHpClass =
    hpClassIndex ?? resolveModspeedHpClassIndex(normalizedType);
  const hpLookup = modelHpLookup({
    hpPercent: effectiveHpPercent,
    classIndex: derivedHpClass,
    hpRunSpeedValue,
    hpTable,
  });
  if (!hpLookup.inBounds) {
    return {
      outcome: 'hp-table-out-of-bounds',
      normalizedType,
      pc,
      baseSpeed,
      stateByte,
      weightPenalty: appliedWeightPenalty,
      hpDerivation,
      hpPercent: effectiveHpPercent,
      hpClassIndex: derivedHpClass,
      hpLookup,
      oldRaw,
      rawAfter: null,
      clampedAfter: null,
      writeOccurred: false,
      returnValue: 1,
      broadcast: false,
    };
  }
  const rawAfter =
    Number(speedMod)
    + baseSpeed
    + appliedWeightPenalty
    + (hpLookup.value - 100);
  const oldClamped = clampInteger(oldRaw, 0, 255);
  const clampedAfter = clampInteger(rawAfter, 0, 255);
  let broadcast = false;
  let outcome;
  let returnValue;
  if (!pc) {
    outcome = 'npc-recomputed';
    returnValue = 1;
  } else if (!sendParam) {
    outcome = 'pc-send-disabled';
    returnValue = 1;
  } else if (clampedAfter === oldClamped) {
    outcome = 'pc-no-broadcast-equal';
    returnValue = 0;
  } else if (!sessionPresent) {
    outcome = 'pc-session-missing';
    returnValue = 1;
  } else {
    outcome = 'pc-broadcast';
    broadcast = true;
    returnValue = 1;
  }
  return {
    outcome,
    normalizedType,
    pc,
    baseSpeed,
    stateByte,
    speedMod: Number(speedMod),
    weightPenalty: appliedWeightPenalty,
    hpDerivation,
    hpPercent: effectiveHpPercent,
    hpClassIndex: derivedHpClass,
    hpLookup,
    oldRaw: Number(oldRaw),
    oldClamped,
    rawAfter,
    rawStoredBeforeBroadcast: rawAfter,
    clampedAfter,
    writeOccurred: true,
    returnValue,
    broadcast,
    frame: broadcast
      ? buildSpawnSpeedFrame({
        spawnId,
        speed: clampedAfter,
        timecode,
      })
      : null,
  };
}

function modelHpLookup({
  hpPercent,
  classIndex,
  hpRunSpeedValue,
  hpTable,
}) {
  if (hpRunSpeedValue !== undefined) {
    const computed = computeHpSpeedInput({
      hpPercent,
      classIndex,
      table: Array.from({ length: 200 }, () => null),
    });
    return {
      ...computed,
      source: 'injected-hp-run-speed-value',
      value: computed.inBounds ? Number(hpRunSpeedValue) : null,
    };
  }
  if (!hpTable) {
    throw new Error('modelSpawnChangeModspeed requires hpTable or hpRunSpeedValue');
  }
  return computeHpSpeedInput({ hpPercent, classIndex, table: hpTable });
}

export function modelWeightThresholdState({ weight, strength }) {
  const weightValue = Number(weight);
  const strengthValue = Number(strength);
  if (strengthValue <= 0 || !Number.isFinite(strengthValue) || !Number.isFinite(weightValue)) {
    return { state: null, fault: 'invalid-strength-or-weight' };
  }
  if (weightValue < strengthValue) return { state: 0, fault: null };
  if (weightValue < 2 * strengthValue) return { state: 1, fault: null };
  return { state: 2, fault: null };
}

export function modelWeightThresholdChange({
  direction,
  oldWeight,
  delta,
  strength,
  warnTargetPresent = true,
}) {
  if (direction !== 'inc' && direction !== 'dec') {
    throw new Error('weight threshold direction must be inc or dec');
  }
  const newWeight = Number(oldWeight) + Number(delta);
  const oldState = modelWeightThresholdState({
    weight: oldWeight,
    strength,
  });
  const newState = modelWeightThresholdState({
    weight: newWeight,
    strength,
  });
  const warnings = [];
  if (
    direction === 'inc'
    && warnTargetPresent
    && oldState.state !== null
    && newState.state !== null
    && oldState.state < newState.state
  ) {
    warnings.push(newState.state === 1 ? 0x84 : 0x85);
  }
  const recompute =
    oldState.state !== newState.state || oldState.state === 1;
  const sequence = ['send_PlayerItemsWeight'];
  for (const warning of warnings) sequence.push(`warning:${hex(warning, 2)}`);
  if (recompute) sequence.push('spawn_change_modspeed');
  return {
    direction,
    oldWeight: Number(oldWeight),
    newWeight,
    oldState: oldState.state,
    newState: newState.state,
    warnings,
    recompute,
    warningPathPresent: direction === 'inc',
    frameEnqueue: {
      function: 'send_PlayerItemsWeight',
      beforeThresholdDecision: true,
      always: true,
    },
    sequence,
  };
}

export function modelFixedStatueRewrite({
  mobRunSpeed,
  positionTypeRaw,
  announce = true,
  announceBaseSpeed = mobRunSpeed,
  speedModifier = 0,
  weightPenalty = 0,
  hpDelta = 0,
}) {
  const subtractInitial =
    positionTypeRaw === 0 || positionTypeRaw === 3 ? 0x2710 : 0;
  const initialRaw = Number(mobRunSpeed) - subtractInitial;
  const postAnnounceRaw = announce
    ? Number(announceBaseSpeed)
      + Number(speedModifier)
      + Number(weightPenalty)
      + Number(hpDelta)
    : initialRaw;
  return {
    mobRunSpeed: Number(mobRunSpeed),
    positionTypeRaw,
    subtractInitial,
    initialRaw,
    announce,
    postAnnounceRaw,
    announceCallsModspeed: announce,
    announceSendParam: 0,
    initialTableWriteOffset: 'spawn+0xb50',
    announceRecomputeOffset: 'spawn+0xb50',
    subtractionErasedByAnnounce:
      announce && subtractInitial !== 0,
  };
}

export function modelClientSpawnUpdate({
  payloadSpeed,
  payloadX = 0,
  payloadY = 0,
  payloadZ = 0,
}) {
  const rawSpeed = Number(payloadSpeed) & 0xffff;
  const speedStored = rawSpeed === 0 ? 100 : rawSpeed;
  const scale = Math.fround(20);
  const scaleCoordinate = (value) => Math.fround(Math.fround(value) * scale);
  return {
    rawSpeedWord: rawSpeed,
    defaultApplied: rawSpeed === 0,
    fieldWrites: {
      'spawn+0xfc': speedStored,
    },
    coordinateScale: scale,
    coordinates: {
      'entity+0x0c': scaleCoordinate(Number(payloadX)),
      'entity+0x10': scaleCoordinate(Number(payloadY)),
      'entity+0x14': scaleCoordinate(Number(payloadZ)),
    },
    coordinateWriteOrder: ['entity+0x0c', 'entity+0x10', 'entity+0x14'],
  };
}

export function modelSpaceInputState({
  map,
  events,
  initialStateHex = '0'.repeat(32),
}) {
  const state = Buffer.from(initialStateHex, 'hex');
  if (state.length !== 16) {
    throw new Error('initial mapped key state must decode to 16 bytes');
  }
  const outcomes = [];
  for (const event of events) {
    const pressed = event.type === 'keydown';
    if (!pressed && event.type !== 'keyup') {
      throw new Error(`unsupported key event type: ${event.type}`);
    }
    const stateUpdate = applyMappedKeyState(state, event.key, pressed);
    const resolved = pressed
      ? resolveKeydownAction({
        map,
        key: event.key,
        modifier: event.modifier ?? 0,
      })
      : resolveKeyupAction({
        map,
        key: event.key,
        modifier: event.modifier ?? 0,
      });
    outcomes.push({
      type: event.type,
      key: Number(event.key),
      modifier: Number(event.modifier ?? 0),
      stateUpdate,
      action: resolved?.action ?? 0,
      actionHex: resolved ? resolved.actionHex : '0x0000',
      id: resolved?.id ?? null,
      name: resolved?.name ?? null,
    });
  }
  return {
    stateHex: state.toString('hex'),
    outcomes,
  };
}

export function modelJumpFrameAndSendBoundary({
  pressed = 1,
  selectedId,
  localId,
  localFlags = 0,
  targetFlags = 0,
  slot = {},
  transportPresent = true,
  timecode = 0x1234,
  requestType = 1,
}) {
  const gates = {
    pressed: Number(pressed) !== 0,
    selectedNonzero: Number(selectedId) !== 0 && selectedId !== undefined,
    localFlagsAllowed: false,
    targetAllowed: false,
    targetLookupRequired: false,
    targetLookupSkipped: false,
    jumpInitAllowed: false,
  };
  if (!gates.pressed) {
    return { outcome: 'rejected-not-pressed', gates, frame: null };
  }
  if (!gates.selectedNonzero) {
    return { outcome: 'rejected-no-selected-id', gates, frame: null };
  }
  gates.localFlagsAllowed =
    (Number(localFlags) & 0x3a80) === 0
    && (Number(localFlags) & 1) === 0;
  if (!gates.localFlagsAllowed) {
    return { outcome: 'rejected-local-flags', gates, frame: null };
  }
  const sameLocalAndSelected =
    Number(localId) === Number(selectedId);
  gates.targetLookupRequired = !sameLocalAndSelected;
  gates.targetLookupSkipped = sameLocalAndSelected;
  gates.targetAllowed =
    sameLocalAndSelected
    || (Number(targetFlags) & 0x10000) === 0;
  if (!gates.targetAllowed) {
    return { outcome: 'rejected-target-flag', gates, frame: null };
  }
  const normalizedSlot = {
    cleared: slot.cleared ?? true,
    type: slot.type ?? 2,
    plus5b0: slot.plus5b0 ?? 1,
    f0: slot.f0 ?? 0,
    plus5a0: slot.plus5a0 ?? 0,
  };
  gates.jumpInitAllowed =
    Number(selectedId) >= 1
    && Number(selectedId) <= 8000
    && normalizedSlot.cleared
    && normalizedSlot.type !== 0
    && ![5, 6, 7, 8].includes(normalizedSlot.type)
    && normalizedSlot.plus5b0 !== 0
    && (normalizedSlot.f0 & 0x40) === 0;
  if (!gates.jumpInitAllowed) {
    return { outcome: 'rejected-jump-init', gates, frame: null };
  }
  const slotAfter = {
    ...normalizedSlot,
    plus5a0After: normalizedSlot.plus5a0 | 4,
  };
  const targetUsed = Number(selectedId) & 0xffff;
  const frame = transportPresent
    ? buildJumpEmoteFrame({
      localId,
      selectedId,
      requestType,
      timecode,
    })
    : null;
  return {
    outcome: transportPresent
      ? 'built-and-sent'
      : 'built-and-sent-with-uninitialized-timecode',
    gates,
    slotAfter,
    targetUsed,
    timecodeDefined: Boolean(transportPresent),
    timecode: transportPresent ? Number(timecode) & 0xffff : null,
    frame,
    frameHex: frame ? frame.toString('hex') : null,
    frameShape: {
      allocatedBytes: 12,
      initializedFields: [
        'magic@0',
        'declaredLength@2',
        'opcode@4',
        'selected@8',
        'requestType@10',
      ],
      uninitializedRanges:
        transportPresent ? [] : [{ offset: 6, bytes: 2, field: 'timecode' }],
    },
    sendCall: {
      vtableOffset: 4,
      byteLength: 12,
      uninitializedTimecodeBytes: !transportPresent,
    },
  };
}

export function modelAnimationSpeedWrite({
  scaleWord,
  modelPresent = true,
  modelRootPresent = true,
  model1118Before = 1,
  modelRoot5cBefore = null,
  spawn14YBefore = 0,
}) {
  const normalizedScaleWord = Number(scaleWord) & 0xffff;
  const scale = Math.fround(
    Math.fround(normalizedScaleWord) * Math.fround(0.01),
  );
  const zeroScaleSkipped = scale === 0;
  const applied = modelPresent && modelRootPresent && !zeroScaleSkipped;
  const root5cAfter = applied
    ? Math.abs(scale)
    : modelRoot5cBefore === null
      ? null
      : Math.fround(modelRoot5cBefore);
  const model1118After = applied
    ? Math.fround(Math.fround(model1118Before) * scale)
    : Math.fround(model1118Before);
  const spawn14YAfter = Math.fround(
    Math.fround(spawn14YBefore) + model1118After,
  );
  return {
    scaleWord: normalizedScaleWord,
    scale,
    modelPresent,
    modelRootPresent,
    applied,
    zeroScaleSkipped,
    writes: applied
      ? {
        'modelRoot+0x5c': root5cAfter,
        'model+0x1118': model1118After,
      }
      : {},
    modelRoot5cBefore,
    modelRoot5cAfter: root5cAfter,
    model1118Before: Math.fround(model1118Before),
    model1118After,
    spawn14YOffset: model1118After,
    spawn14YBefore: Math.fround(spawn14YBefore),
    spawn14YAfter,
  };
}

export function modelSocketSendBoundary({
  payload,
  mask,
  waitFlag45 = 0,
  sendResult = -1,
  wsaError = 0x2733,
  queued = false,
  queueCount = 0,
  capacity = 0x2710,
}) {
  const plain = Buffer.from(payload);
  const masked = Buffer.from(plain);
  const key = Buffer.from(mask);
  if (key.length === 0) {
    throw new Error('socket send mask must not be empty');
  }
  const xorCount = Math.min(masked.length, 0x200);
  for (let index = 0; index < xorCount; index += 1) {
    masked[index] ^= key[index % key.length];
  }
  const normalizedWaitFlag = Number(waitFlag45) !== 0;
  const sleepCount = normalizedWaitFlag ? 0 : 1;
  const wouldBlock = sendResult === -1 && wsaError === 0x2733;
  if (wouldBlock) {
    const retryPlain = Buffer.from(masked);
    for (let index = 0; index < xorCount; index += 1) {
      retryPlain[index] ^= key[index % key.length];
    }
    const fullBefore = Number(queueCount) >= Number(capacity);
    const enqueued =
      Boolean(queued) && Number(capacity) > 0 && !fullBefore;
    return {
      sendBufferHex: masked.toString('hex'),
      retryPlainHex: retryPlain.toString('hex'),
      restoredBufferHex: retryPlain.toString('hex'),
      restoredPrefixBytes: xorCount,
      bufferRestored: true,
      sleepCount: sleepCount + (normalizedWaitFlag ? 0 : 1),
      sleepMs: 100,
      waitFlag45: normalizedWaitFlag ? 1 : 0,
      wouldBlock,
      enqueued,
      fullBefore,
      flag868: enqueued ? 1 : 0,
      queueCountBefore: Number(queueCount),
      queueCountAfter: Number(queueCount) + (enqueued ? 1 : 0),
      queuedCapacity: capacity,
      returnValue: 0,
    };
  }
  return {
    sendBufferHex: masked.toString('hex'),
    retryPlainHex: null,
    restoredBufferHex: null,
    restoredPrefixBytes: 0,
    bufferRestored: false,
    sleepCount,
    sleepMs: 100,
    waitFlag45: normalizedWaitFlag ? 1 : 0,
    wouldBlock: false,
    enqueued: false,
    fullBefore: Number(queueCount) >= Number(capacity),
    flag868: 0,
    queueCountBefore: Number(queueCount),
    queueCountAfter: Number(queueCount),
    queuedCapacity: capacity,
    returnValue: 0,
  };
}

export function modelServerCommitQueue({
  queuePresent = true,
  index,
  writeIndex,
  readIndex = 0,
  full = 0,
}) {
  const beforeWriteIndex = Number(writeIndex ?? index ?? 0) >>> 0;
  const beforeReadIndex = Number(readIndex) >>> 0;
  const beforeFull = Number(full) !== 0;
  if (!queuePresent) {
    return {
      returnValue: -1,
      index: beforeWriteIndex,
      writeIndex: beforeWriteIndex,
      readIndex: beforeReadIndex,
      full: beforeFull ? 1 : 0,
      nullLog: true,
    };
  }
  const incremented = beforeWriteIndex + 1;
  const wrapped = incremented > 0x249ef;
  const nextWriteIndex = wrapped ? 0 : incremented;
  let nextReadIndex = beforeReadIndex;
  let nextFull = beforeFull ? 1 : 0;
  if (beforeFull) {
    nextReadIndex = nextWriteIndex;
  } else if (nextWriteIndex === beforeReadIndex) {
    nextFull = 1;
  }
  return {
    returnValue: 0,
    index: nextWriteIndex,
    writeIndex: nextWriteIndex,
    readIndex: nextReadIndex,
    full: nextFull,
    wrapped,
    fullReached: !beforeFull && nextFull === 1,
    droppedOldest: beforeFull,
    capacitySlots: 0x249f0,
    before: {
      writeIndex: beforeWriteIndex,
      readIndex: beforeReadIndex,
      full: beforeFull ? 1 : 0,
    },
    after: {
      writeIndex: nextWriteIndex,
      readIndex: nextReadIndex,
      full: nextFull,
    },
    nullLog: false,
  };
}

export function modelHierarchySelector(rawSelectorWord) {
  const selector = ((Number(rawSelectorWord) & 0xffff) >> 10) & 7;
  const table = {
    0: 0x005a4e96,
    1: 0x005a5161,
    2: 0x005a524b,
    3: 0x005a4e96,
    4: 0x005a524b,
  };
  return {
    rawSelectorWord: Number(rawSelectorWord) & 0xffff,
    selector,
    target: table[selector] ?? 0x005a508f,
    inJumpTable: Object.hasOwn(table, selector),
  };
}

export const EXPECTED_PE_SECTIONS = Object.freeze([
  { name: '.text', virtualSize: 2541922, virtualAddress: 4096, rawSize: 2543616, rawOffset: 4096 },
  { name: '.rdata', virtualSize: 1576578, virtualAddress: 2547712, rawSize: 1576960, rawOffset: 2547712 },
  { name: '.data', virtualSize: 870676, virtualAddress: 4124672, rawSize: 155648, rawOffset: 4124672 },
  { name: '.data1', virtualSize: 2336, virtualAddress: 4997120, rawSize: 4096, rawOffset: 4280320 },
  { name: '.rsrc', virtualSize: 53112, virtualAddress: 5001216, rawSize: 53248, rawOffset: 4284416 },
]);

export const EXPECTED_SERVER_SECTION_NAMES = Object.freeze([
  '',
  '.interp',
  '.note.ABI-tag',
  '.hash',
  '.dynsym',
  '.dynstr',
  '.gnu.version',
  '.gnu.version_r',
  '.rel.dyn',
  '.rel.plt',
  '.init',
  '.plt',
  '.text',
  '.fini',
  '.rodata',
  '.data',
  '.eh_frame',
  '.dynamic',
  '.ctors',
  '.dtors',
  '.got',
  '.bss',
  '.stab',
  '.stabstr',
  '.comment',
  '.note',
  '.shstrtab',
  '.symtab',
  '.strtab',
]);

export const CORRECTIONS = Object.freeze([
  Object.freeze({
    id: 'E152-C01',
    source: 'E130 disassembler operand-width label',
    correction: '0x0812134e bytes d1 e0 are 32-bit shl eax,1, not shl al,1.',
  }),
  Object.freeze({
    id: 'E152-C02',
    source: 'E117 span boundary',
    correction: 'spawn_change_modspeed is 731 bytes at 0x080c20b8 (E117 had 713); exact SHA-256 is d75629b20b0f69d14d980c029eb1357e47eb9f88f88d530b1ffc7316d16e5e24.',
  }),
  Object.freeze({
    id: 'E152-C03',
    source: 'E117 span boundary',
    correction: 'make_spawn_npc is 1316 bytes at 0x08089e24 (E117 had 1314); exact SHA-256 is 282191ecec44f9a8378ce0975f00f39d27254cc4e9a953e470bd7f46724d9e8f.',
  }),
  Object.freeze({
    id: 'E152-C04',
    source: 'E117 span boundary',
    correction: 'make_spawn_npc_announce is 397 bytes at 0x0808b9bc (E117 had 392); exact SHA-256 is 46710d1448bfc49d5ab65cbe4e6c4e4eca5280c3bbc7ce265b19a99e6a82cb04.',
  }),
  Object.freeze({
    id: 'E152-C05',
    source: 'E102 span boundary',
    correction: 'jump initializer 0x00404230 is 381 bytes and 111 instructions; E102 omitted the final byte of ret 4.',
  }),
  Object.freeze({
    id: 'E152-C06',
    source: 'E102 span boundary',
    correction: 'mapped key-state set at 0x0041aaf0 is 37 bytes/14 instructions; clear at 0x0041ab20 is 43 bytes/17 instructions. A 41-byte clear prefix cuts through the ret imm16 bytes and is not an exact function span.',
  }),
  Object.freeze({
    id: 'E152-C07',
    source: 'DoPlayerItemsWeight payload ordering',
    correction: 'The 8-byte payload is float32 weight at wire+8..+11, u8 state at wire+12, and three padding bytes at wire+13..+15; it is not byte-state-first.',
  }),
  Object.freeze({
    id: 'E152-C08',
    source: 'spawn_change_modspeed write/broadcast order',
    correction: 'The function stores the unclamped raw sum to spawn+0xb50 before deciding whether to broadcast; clamping is only used for the 0x0058 payload and change comparison.',
  }),
  Object.freeze({
    id: 'E152-C09',
    source: 'socket retry queue trigger',
    correction: '0x0049d7e0 enqueues the XOR-restored plaintext retry frame only when send returns -1 and WSAGetLastError is 0x2733 (WSAEWOULDBLOCK); ordinary success and other errors do not enqueue.',
  }),
  Object.freeze({
    id: 'E152-C10',
    source: 'hierarchical transform span',
    correction: '0x005a4da0..0x005a53c2 is a 1570-byte/448-instruction exact span. Earlier 851/852-byte hashes covered only a prefix, and the early ret 4 belongs to one switch branch.',
  }),
  Object.freeze({
    id: 'E152-C11',
    source: 'animation cadence claim boundary',
    correction: 'Static reads of word[spawn+0xfc] into root+0x5c and model+0x1118 prove scale/transform field writes only; they do not prove either field is KF playback tempo.',
  }),
  Object.freeze({
    id: 'E152-C12',
    source: 'fixed/statue speed ordering',
    correction: 'make_spawn_npc subtracts 0x2710 for raw position types {0,3}, but make_spawn_npc_announce later invokes spawn_change_modspeed(spawn,0), which can overwrite the initial value with the recomputed raw sum.',
  }),
  Object.freeze({
    id: 'E152-C13',
    source: 'slot-weight table offsets',
    correction: 'The slot-type-3 content-ID branch reads context+0x742 with 20-byte slot stride; type 6 reads context+0x5c6 and other types read context+0x68a.',
  }),
  Object.freeze({
    id: 'E152-C14',
    source: 'spawn_cal_pure_vithp_table arithmetic',
    correction: '0x0808e48c..0x0808e4c2 divides classConstant and imul32(hpTableValue,statsBonusValue) by 100 separately, multiplies them, and FISTPs with control word 0x0c00; the return is a truncated signed integer, not an additive float expression.',
  }),
  Object.freeze({
    id: 'E152-C15',
    source: 'spawn HP percentage complement',
    correction: '0x080c2228 computes maxPureHp-currentHp before dividing by maxPureHp; deficitPercent is positive when current HP is below pure max HP, and hpPercent is clamp(100-deficitPercent,1,100).',
  }),
  Object.freeze({
    id: 'E152-C16',
    source: 'server commit queue full behavior',
    correction: 'commit_addto_queue advances writeIndex and advances readIndex to match it only when the queue was already full; a non-full queue sets full when the new writeIndex catches readIndex.',
  }),
]);

export const STATIC_FACTS = Object.freeze({
  speed: Object.freeze({
    hpTableAddress: '0x083b8500',
    hpTableCapacityDwords: 200,
    hpTableIndexFormula: '2*hpPercent+clampedClass-2',
    hpClassClamp: [0, 100],
    hpPercentClamp: null,
    hpFileRuns: Object.freeze([
      Object.freeze({ start: 1, end: 10, pc: 50, npc: 30 }),
      Object.freeze({ start: 11, end: 20, pc: 70, npc: 50 }),
      Object.freeze({ start: 21, end: 30, pc: 84, npc: 70 }),
      Object.freeze({ start: 31, end: 40, pc: 100, npc: 83 }),
      Object.freeze({ start: 41, end: 100, pc: 100, npc: 100 }),
    ]),
    pcNormalizedTypes: [2, 0x16],
    npcNormalizedTypes: [4, 0x18],
    pcBaseField: 's16[context+0xf3c0]',
    pcStateField: 'u8[context+0x98]',
    npcBaseField: 's16[context+0x3c]',
    npcStateField: 'u8[context+0x3f]',
    rawModSpeedStore: 'spawn+0xb50',
    rawSum:
      'speedMod(spawn+0xb98)+base+pcWeightPenalty+(hpRunSpeedTableValue-100)',
    rawStoreOrder: 'store-unclamped-raw-before-broadcast',
    clampedModSpeedStore: 'broadcast/compare only; clamp 0..255',
    broadcastGate:
      'PC normalized type && sendParam!=0 && clampedNew!=oldClamped && session lookup non-null',
    hpPercentDerivation:
      'maxPureHp=spawn_cal_pure_vithp_table(spawn,stateByte); currentHp=spawn+0xa8; deficit=trunc(100*(maxPureHp-currentHp)/maxPureHp); clamp(100-deficit,1,100)',
    pcHpClassIndex:
      'normalized type 0x18=>1, otherwise (normalized type>>1)-1',
    pureVitHpTableFormula:
      'classConstant==0 ? 0 : trunc((classConstant/100.0)*(imul32(hpTableValue,statsBonusValue)/100.0))',
    pureVitHpResultType: 'signed32-toward-zero',
    pureVitHpClassIndex:
      'normalized type 0x18=>1, otherwise dword[spawn+0x30]-1',
    weightPenalty:
      'weight<STR ? 0 : trunc(-100*(weight-STR)/STR)',
    weightThresholdStates:
      'weight<STR=>0; STR<=weight<2*STR=>1; weight>=2*STR=>2',
    thresholdWarnings: {
      increment: { 0x84: 'oldState<newState and newState==1', 0x85: 'oldState<newState and newState==2' },
      decrement: [],
    },
    thresholdRecompute: 'oldState!=newState || oldState==1',
    slotWeight: Object.freeze({
      emptyValue: -1.0,
      ownRecordLookup: 'slot types 3/4 use get_slot_pointer; other paths use context tables',
      contentIdTables: Object.freeze({
        type3: 'context+0x742',
        type6: 'context+0x5c6',
        others: 'context+0x68a',
      }),
      contentIdSlotStrideBytes: 20,
      contentScanGate: 'dword[definition+0x26]==2',
      contentCountField: 'u8[definition+0x8c]',
      discountFactor: 'float32((100-u8[definition+0x8d])*0.01f)',
    }),
    movementForwardCalibration:
      '0.1*clampedEffectiveSpeed*dtSeconds before full calculateMove branch semantics',
    movementTimeUnits: 'global u16 0x083e982c delta modulo 60000, 10 ms per unit',
  }),
  space: Object.freeze({
    sourceTable: '0x00803290 (47x32 bytes, modifier dword+key dword in first 8 bytes)',
    runtimeTable: '0x00803888 (78x36 bytes)',
    constructorCopy: 'rows 0..46 first 8 bytes; force modifier 0xf000 at rows 34 and 40',
    modifierBits: { ctrl: 1, alt: 2, win: 4, shift: 8, caps: 16 },
    firstMatchRule:
      'key equal; modifier==0xf000 wildcard; modifier==0 requires (mask&0xf)==0; otherwise mask!=0 && (mask&modifier)!=0',
    keyupReleaseFilter: '(action & 0xf000)==0x4000',
    skippedMappedStateKeys: [0x14, 0x5f],
    sourceRow6: { index: 6, modifier: 0, key: 0x56, action: 0x2028, id: 7, name: 'Jump' },
    sourceRow7: { index: 7, modifier: 0, key: 0x20, action: 0x200b, id: 8, name: 'Run' },
    dispatchedSpaceAction: '0x200b -> 0x00480f5c -> 0x00485710',
    jumpGate:
      'pressed!=0; selectedId!=0; local flags reject 0x3a80 or 0x1; localId==selectedId skips target flag lookup, otherwise target flags reject 0x10000',
    jumpInitGate:
      'id 1..8000; cleared 0x5d0 slot; type nonzero not {5,6,7,8}; +0x5b0 nonzero; byte +0xf0 &0x40==0',
    jumpFrame:
      '0xb38c, declared 8/wire 12, opcode 0x801d, conditional timecode, +8 selectedId, +10 requestType 1',
  }),
  protocol: Object.freeze({
    commonHeader: {
      magic: '0xb38c',
      headerBytes: 8,
      wireLengthRule: 'declaredLength+4',
    },
    serverChangeSpawnSpeed: {
      function: 'DoChangeSpawnSpeed @ 0x080b7f04',
      opcode: '0x0058',
      declaredLength: 8,
      wireLength: 12,
      payload: 'u16 spawnId @ wire+8; u16 clampedSpeed @ wire+10',
      timecode: 'overwritten from global low u16 [0x083e982c]',
      commit: 'commit_addto_queue @ 0x08067a68',
    },
    serverPlayerItemsWeight: {
      function: 'DoPlayerItemsWeight @ 0x0809850c',
      opcode: '0x00b7',
      declaredLength: 12,
      wireLength: 16,
      payload: 'float32 weight @ wire+8..+11; u8 state @ wire+12; 3 padding bytes @ wire+13..+15',
      timecode: 'overwritten from global low u16 [0x083e982c]',
      commit: 'commit_addto_queue @ 0x08067a68',
    },
    jumpFrame: {
      builder: '0x00450480',
      opcode: '0x801d',
      declaredLength: 8,
      wireLength: 12,
      timecode: 'only read when transport pointer [this+0x14]!=0',
      payload: 'u16 selectedId (same as localId or cross-target) @ wire+8; u16 requestType=1 @ wire+10',
      socketCall: '[this+4]->+0x37b0->vtable+4',
    },
    socketSend: {
      vtable: '0x0066f438',
      entries: ['0x0049d2d0', '0x0049d7e0', '0x0049daa0', '0x0049e1a0'],
      immediateSend: '0x0049d7e0',
      drain: '0x0049d880',
      receiveParse: '0x0049daa0',
      xorLimit: 512,
      wouldBlockError: '0x2733/WSAEWOULDBLOCK',
      ringCapacity: '0x2710',
      ringNodeBytes: 12,
    },
    serverQueue: {
      commit: '0x08067a68',
      distinctFromClientSocketRing: true,
      nullReturn: -1,
      maxIndexBoundary: '0x249ef + 1 wraps to 0',
      fullBehavior:
        'non-full queue sets full when writeIndex==readIndex; already-full queue advances readIndex to new writeIndex and remains full',
    },
    timecode:
      '(trunc(tv_usec/10000) + signedC_remainder(tv_sec,600)*100) low u16; 10 ms units',
  }),
  animation: Object.freeze({
    modelInit: '0x0040a0d0 reads u16[spawn+0xfc], scale=float32(word)*0.01f, skips zero scales, writes fabs(scale) to root+0x5c and multiplies model+0x1118',
    modelRaise: '0x0040d0c0 adds model+0x1118 to spawn+0x14',
    localTransform: '0x005b7c90 consumes root+0x5c as local scale',
    hierarchyTransform: '0x005a4da0 exact 1570 bytes/448 instructions; selector=(word[this+0x14]>>10)&7',
    hierarchyJumpTable: [
      '0x005a4e96',
      '0x005a5161',
      '0x005a524b',
      '0x005a4e96',
      '0x005a524b',
    ],
    hierarchyDefault: '0x005a508f',
    kfTempoConsumerFound: false,
    playbackRateProven: false,
  }),
});

export const EXACT_PACKET_HEX = Object.freeze({
  changeSpawnSpeed: '8cb308005800341202006400',
  playerItemsWeight: '8cb30c00b70034120000f742020a0b0c',
  jumpCrossTarget: '8cb308001d80341203000100',
  jumpSelf: '8cb308001d80341202000100',
});

function modelFixtureMap() {
  return {};
}

export function verifySourceStaticEvidence(
  recorder,
  { serverRoot = defaultServerRoot() } = {},
) {
  const dependencies = [];
  for (const spec of INPUT_SPECS) {
    const filePath = resolveInputFile(spec, { serverRoot });
    const buffer = fs.readFileSync(filePath);
    const actual = filePin(buffer);
    dependencies.push({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
      binary: spec.binary,
      ...actual,
    });
    recorder.equal(
      'identity.input',
      `input.${spec.id}`,
      `${spec.id} matches frozen bytes/lines/SHA-256 pin`,
      actual,
      {
        bytes: spec.bytes,
        lines: spec.lines,
        sha256: spec.sha256,
      },
    );
  }

  const inputBuffers = new Map(
    INPUT_SPECS.map((spec) => [
      spec.id,
      fs.readFileSync(resolveInputFile(spec, { serverRoot })),
    ]),
  );
  const clientBuffer = inputBuffers.get('client');
  const serverBuffer = inputBuffers.get('zoned');
  const hpBuffer = inputBuffers.get('hp_run_speed');
  const client = parseClientPe(clientBuffer, (condition, message) => {
    if (!condition) throw new Error(`E152 ${message}`);
  });
  const server = parseServerElf(serverBuffer, (condition, message) => {
    if (!condition) throw new Error(`E152 ${message}`);
  });

  recorder.equal(
    'client.pe',
    'client.pe.identity',
    'client is PE32 i386 at image base 0x00400000 with five sections',
    {
      machine: client.machine,
      optionalMagic: client.optionalMagic,
      imageBase: hex(client.imageBase),
      entryPoint: hex(client.entryPoint),
      entryPointRva: hex(client.entryPointRva),
      sectionCount: client.sectionCount,
    },
    {
      machine: 0x014c,
      optionalMagic: 0x10b,
      imageBase: '0x00400000',
      entryPoint: '0x00595bd0',
      entryPointRva: '0x00195bd0',
      sectionCount: 5,
    },
  );
  const clientSections = client.sections.map((section, index) => {
    const expected = EXPECTED_PE_SECTIONS[index];
    recorder.equal(
      'client.pe',
      `client.section.${section.name}`,
      `client section ${section.name} has frozen layout`,
      section,
      expected,
    );
    return {
      ...section,
      rawSha256: sha256(
        clientBuffer.subarray(
          section.rawOffset,
          section.rawOffset + section.rawSize,
        ),
      ),
    };
  });
  const clientConstants = {
    speedNormalization: {
      address: '0x0066e900',
      hex: client.readVirtual(0x0066e900, 4).toString('hex'),
      float32: client.readVirtual(0x0066e900, 4).readFloatLE(0),
    },
    coordinateScale: {
      address: '0x0066ea40',
      hex: client.readVirtual(0x0066ea40, 4).toString('hex'),
      float32: client.readVirtual(0x0066ea40, 4).readFloatLE(0),
    },
  };
  recorder.equal(
    'fact.animation',
    'client.constant.speed_scale_0_01',
    'client speed normalization constant is float32 0.01f at 0x0066e900',
    clientConstants.speedNormalization,
    {
      address: '0x0066e900',
      hex: '0ad7233c',
      float32: 0.009999999776482582,
    },
  );
  recorder.equal(
    'fact.speed',
    'client.constant.coordinate_scale_20',
    'client spawn-update coordinate scale is float32 20.0f at 0x0066ea40',
    clientConstants.coordinateScale,
    {
      address: '0x0066ea40',
      hex: '0000a041',
      float32: 20,
    },
  );

  const keymapSourceAddress = 0x00803290;
  const keymapRuntimeAddress = 0x00803888;
  const keymapSourceBuffer = client.readVirtual(keymapSourceAddress, 1504);
  const keymapRuntimePreBuffer = client.readVirtual(keymapRuntimeAddress, 2808);
  const keymapRuntimePostBuffer = buildKeymapPostConstructor(
    keymapSourceBuffer,
    keymapRuntimePreBuffer,
  );
  const keymapSourceRows = parseKeymapSource(keymapSourceBuffer);
  const keymapPreRows = parseKeymapRuntime(keymapRuntimePreBuffer);
  const keymapPostRows = parseKeymapRuntime(keymapRuntimePostBuffer);
  const keymapSourceIdentity = {
    address: hex(keymapSourceAddress),
    bytes: keymapSourceBuffer.length,
    sha256: sha256(keymapSourceBuffer),
    rows: keymapSourceRows,
  };
  const keymapRuntimePreIdentity = {
    address: hex(keymapRuntimeAddress),
    bytes: keymapRuntimePreBuffer.length,
    sha256: sha256(keymapRuntimePreBuffer),
  };
  const keymapRuntimePostIdentity = {
    constructorAddress: '0x005020f0',
    forcedWildcardRows: [34, 40],
    forcedModifier: '0x0000f000',
    sha256: sha256(keymapRuntimePostBuffer),
  };
  recorder.equal(
    'client.keymap',
    'keymap.source.identity',
    'keymap source table has frozen 47x32 identity',
    {
      bytes: keymapSourceIdentity.bytes,
      sha256: keymapSourceIdentity.sha256,
    },
    {
      bytes: 1504,
      sha256: '576ae5348967228f4bc66abcb906d7805c19b9d5261e847eca0a56cfc23c5c36',
    },
  );
  recorder.equal(
    'client.keymap',
    'keymap.runtime.pre',
    'runtime keymap pre-constructor image has frozen hash',
    {
      bytes: keymapRuntimePreBuffer.length,
      sha256: keymapRuntimePreIdentity.sha256,
    },
    {
      bytes: 2808,
      sha256: '37cb0653d81e9dafd453f903e23eb4f2760c7cd4dce55b76ed966d387328e02e',
    },
  );
  recorder.equal(
    'client.keymap',
    'keymap.runtime.post',
    'constructor post-state matches exact runtime hash',
    keymapRuntimePostIdentity.sha256,
    '45b06de3486825f3b7b3bc043ba834274219f3504477fdc3dfaae91d8b050081',
  );
  recorder.equal(
    'client.keymap',
    'keymap.rows.forced',
    'constructor forces rows 34 and 40 to wildcard 0xf000',
    [keymapPostRows[34].modifier, keymapPostRows[40].modifier],
    [0xf000, 0xf000],
  );
  recorder.equal(
    'client.keymap',
    'keymap.row.6.jump',
    'runtime row 6 is V/Jump action 0x2028',
    {
      key: keymapPostRows[6].key,
      modifier: keymapPostRows[6].modifier,
      action: keymapPostRows[6].action,
      id: keymapPostRows[6].id,
      name: keymapPostRows[6].name,
    },
    { key: 0x56, modifier: 0, action: 0x2028, id: 7, name: 'Jump' },
  );
  recorder.equal(
    'client.keymap',
    'keymap.row.7.run',
    'runtime row 7 is Space/Run action 0x200b',
    {
      key: keymapPostRows[7].key,
      modifier: keymapPostRows[7].modifier,
      action: keymapPostRows[7].action,
      id: keymapPostRows[7].id,
      name: keymapPostRows[7].name,
    },
    { key: 0x20, modifier: 0, action: 0x200b, id: 8, name: 'Run' },
  );
  recorder.equal(
    'client.keymap',
    'keymap.pre.rows.6.7',
    'pre-constructor rows 6 and 7 are unbound prior to constructor writes',
    [
      {
        key: keymapPreRows[6].key,
        action: keymapPreRows[6].action,
        name: keymapPreRows[6].name,
      },
      {
        key: keymapPreRows[7].key,
        action: keymapPreRows[7].action,
        name: keymapPreRows[7].name,
      },
    ],
    [
      { key: 0, action: 0x2028, name: 'Jump' },
      { key: 0, action: 0x200b, name: 'Run' },
    ],
  );

  const vtableBuffer = client.readVirtual(0x0066f438, 16);
  const vtableEntries = [0, 1, 2, 3].map((index) =>
    hex(vtableBuffer.readUInt32LE(index * 4)),
  );
  recorder.equal(
    'client.protocol',
    'socket.vtable',
    'socket vtable holds the four verified send/receive functions',
    vtableEntries,
    ['0x0049d2d0', '0x0049d7e0', '0x0049daa0', '0x0049e1a0'],
  );

  recorder.equal(
    'server.elf',
    'elf.header',
    'zoned header is frozen ELF32 i386 ET_EXEC with 6 program and 29 section headers',
    {
      magic: server.header.magic,
      elfClass: server.header.elfClass,
      endianness: server.header.endianness,
      type: server.header.type,
      machine: server.header.machine,
      entry: hex(server.header.entry),
      programHeaderCount: server.header.programHeaderCount,
      sectionHeaderCount: server.header.sectionHeaderCount,
      sectionNameStringIndex: server.header.sectionNameStringIndex,
    },
    {
      magic: '7f454c46',
      elfClass: 1,
      endianness: 1,
      type: 2,
      machine: 3,
      entry: '0x0804a250',
      programHeaderCount: 6,
      sectionHeaderCount: 29,
      sectionNameStringIndex: 26,
    },
  );
  recorder.equal(
    'server.elf',
    'elf.program_headers',
    'ELF program headers match six frozen descriptor identities',
    server.programHeaders.map((entry) => ({
      index: entry.index,
      type: entry.type,
      fileOffset: entry.fileOffset,
      virtualAddress: hex(entry.virtualAddress),
      fileSize: entry.fileSize,
      memorySize: entry.memorySize,
      flags: entry.flags,
      alignment: entry.alignment,
    })),
    [
      { index: 0, type: 6, fileOffset: 52, virtualAddress: '0x08048034', fileSize: 192, memorySize: 192, flags: 5, alignment: 4 },
      { index: 1, type: 3, fileOffset: 244, virtualAddress: '0x080480f4', fileSize: 19, memorySize: 19, flags: 4, alignment: 1 },
      { index: 2, type: 1, fileOffset: 0, virtualAddress: '0x08048000', fileSize: 1172706, memorySize: 1172706, flags: 5, alignment: 4096 },
      { index: 3, type: 1, fileOffset: 1175552, virtualAddress: '0x08167000', fileSize: 78272, memorySize: 398884032, flags: 6, alignment: 4096 },
      { index: 4, type: 2, fileOffset: 1253028, virtualAddress: '0x08179ea4', fileSize: 224, memorySize: 224, flags: 6, alignment: 4 },
      { index: 5, type: 4, fileOffset: 264, virtualAddress: '0x08048108', fileSize: 32, memorySize: 32, flags: 4, alignment: 4 },
    ],
  );
  recorder.equal(
    'server.elf',
    'elf.sections.names',
    'all 29 ELF section names remain in exact order',
    server.sections.map((section) => section.name),
    [...EXPECTED_SERVER_SECTION_NAMES],
  );
  recorder.equal(
    'server.elf',
    'elf.segments',
    'ELF contains exactly two PT_LOAD segments',
    server.segments.map((segment) => segment.index),
    [2, 3],
  );
  const serverSections = server.sections.map((section) => {
    const hasBytes = section.type !== 8 && section.size > 0;
    return {
      index: section.index,
      name: section.name,
      type: section.type,
      flags: section.flags,
      address: hex(section.address),
      offset: section.offset,
      size: section.size,
      link: section.link,
      info: section.info,
      alignment: section.addressAlign,
      entrySize: section.entrySize,
      fileSha256: hasBytes
        ? sha256(serverBuffer.subarray(section.offset, section.offset + section.size))
        : null,
    };
  });
  const dataSection = server.sections.find((section) => section.name === '.data');
  const bssSection = server.sections.find((section) => section.name === '.bss');
  const hpTableAddress = 0x083b8500;
  const hpTableBytes = 200 * 4;
  const hpTableLayout = {
    address: hex(hpTableAddress),
    capacityDwords: 200,
    capacityBytes: hpTableBytes,
    dataSection: {
      address: hex(dataSection.address),
      end: hex((dataSection.address + dataSection.size) >>> 0),
    },
    bssSection: {
      address: hex(bssSection.address),
      end: hex((bssSection.address + bssSection.size) >>> 0),
      type: bssSection.type,
    },
    containedInData:
      hpTableAddress >= dataSection.address
      && hpTableAddress + hpTableBytes <= dataSection.address + dataSection.size,
    containedInBss:
      hpTableAddress >= bssSection.address
      && hpTableAddress + hpTableBytes <= bssSection.address + bssSection.size,
    elfFileOffset: server.virtualToFileOffset(hpTableAddress),
    runtimeInitializedFromFileTable: true,
    getterGlobalOperandHex: 'b800853b088b040289c05dc3',
  };
  recorder.equal(
    'server.elf',
    'elf.hp_table_bss_layout',
    'runtime HP speed table 0x083b8500 occupies 800 zero-initialized .bss bytes and has no ELF file backing',
    hpTableLayout,
    {
      address: '0x083b8500',
      capacityDwords: 200,
      capacityBytes: 800,
      dataSection: {
        address: '0x08167000',
        end: '0x08179ea0',
      },
      bssSection: {
        address: '0x0817a1c0',
        end: '0x1fdcecc0',
        type: 8,
      },
      containedInData: false,
      containedInBss: true,
      elfFileOffset: -1,
      runtimeInitializedFromFileTable: true,
      getterGlobalOperandHex: 'b800853b088b040289c05dc3',
    },
  );

  const expectedCensus = {
    definedFunctions: 2992,
    textFunctions: 2990,
    initFunctions: 1,
    finiFunctions: 1,
    nonzeroFunctions: 2982,
    uniqueFunctionSpans: 2981,
    instructionCount: 301086,
    invalidInstructionCount: 0,
    exactBoundaryFailures: 0,
    directCalls: 19012,
    uniqueDirectTargets: 2725,
  };
  const actualCensus = Object.fromEntries(
    Object.keys(expectedCensus).map((key) => [
      key,
      server.functionCensus[key],
    ]),
  );
  recorder.equal(
    'server.elf',
    'elf.function_census',
    'unique nonzero defined-function spans decode to 301086 valid instructions and 19012 direct calls',
    actualCensus,
    expectedCensus,
  );
  recorder.equal(
    'server.elf',
    'elf.function_alias',
    'the sole duplicate span is fstat/__fstat at 0x0813f544',
    server.functionCensus.duplicateAliases,
    [
      {
        names: ['__fstat', 'fstat'],
        address: '0x0813f544',
        size: 39,
        sha256:
          'dc9ae3286740e99449085aa963252bf1987c257e1ee9a34072d50c3e0f8a8b02',
        section: '.text',
      },
    ],
  );
  recorder.equal(
    'server.elf',
    'elf.unique_target_summary',
    'direct call target census pins the unique sorted target set',
    sha256(server.functionCensus.uniqueDirectTargetHex.join('\n')),
    '0a66d3a5bd8c74b0e371804658db685f020f0b063e75cac89c06294f483e18cb',
  );

  const serverSpans = [];
  for (const spec of SERVER_FUNCTION_SPANS) {
    const symbol = server.symbolMap.get(spec.symbol);
    const bytes = symbol ? server.readSymbolBytes(spec.symbol) : Buffer.alloc(0);
    const decoded = symbol
      ? decodeByteSpan(bytes, symbol.value)
      : { instructionCount: 0, invalidCount: 1, exactBoundary: false };
    const actual = {
      symbol: spec.symbol,
      address: symbol ? hex(symbol.value) : null,
      size: symbol?.size ?? null,
      sha256: sha256(bytes),
      invalidCount: decoded.invalidCount,
      exactBoundary: decoded.exactBoundary,
    };
    recorder.equal(
      'binary.span.server',
      `span.server.${spec.symbol}`,
      `${spec.symbol} matches exact ELF symbol boundary and hash`,
      actual,
      {
        symbol: spec.symbol,
        address: hex(spec.address),
        size: spec.size,
        sha256: spec.sha256,
        invalidCount: 0,
        exactBoundary: true,
      },
    );
    serverSpans.push({
      ...spec,
      address: hex(spec.address),
      instructionCount: decoded.instructionCount,
      invalidCount: decoded.invalidCount,
      exactBoundary: decoded.exactBoundary,
    });
  }

  const clientSpans = [];
  for (const spec of CLIENT_FUNCTION_SPANS) {
    const bytes = client.readVirtual(spec.address, spec.size);
    const decoded = decodeByteSpan(bytes, spec.address);
    const actual = {
      address: hex(spec.address),
      size: spec.size,
      sha256: sha256(bytes),
      instructionCount: decoded.instructionCount,
      invalidCount: decoded.invalidCount,
      exactBoundary: decoded.exactBoundary,
    };
    recorder.equal(
      'binary.span.client',
      `span.client.${spec.id}`,
      `${spec.id} matches exact client span and decode count`,
      actual,
      {
        address: hex(spec.address),
        size: spec.size,
        sha256: spec.sha256,
        instructionCount: spec.instructionCount,
        invalidCount: 0,
        exactBoundary: true,
      },
    );
    clientSpans.push({
      id: spec.id,
      role: spec.role,
      address: hex(spec.address),
      size: spec.size,
      instructionCount: decoded.instructionCount,
      invalidCount: decoded.invalidCount,
      exactBoundary: decoded.exactBoundary,
      sha256: sha256(bytes),
      directCalls: decoded.instructions
        .filter((instruction) => instruction.controlFlow === 'direct-call')
        .map((instruction) => ({
          callsite: hex(instruction.address),
          target: hex(instruction.directTarget),
        })),
    });
  }
  recorder.equal(
    'binary.span',
    'span.census',
    'exact binary span census contains 32 server functions and 21 client functions',
    {
      server: serverSpans.length,
      client: clientSpans.length,
      clientSpawnUpdate:
        clientSpans.find((span) => span.id === 'spawn_update_parser') ?? null,
    },
    {
      server: 32,
      client: 21,
      clientSpawnUpdate: {
        id: 'spawn_update_parser',
        role: 'spawn+0x56 speed default/write, 20x coordinate scaling, and model initialization entry',
        address: '0x004466b0',
        size: 2062,
        instructionCount: 600,
        invalidCount: 0,
        exactBoundary: true,
        sha256: 'fe40d4d37bd45d192f7044836831981fc38802396b865793756dba0bbe81fdaa',
        directCalls: [
          { callsite: '0x0044674b', target: '0x00408a00' },
          { callsite: '0x00446a24', target: '0x00410750' },
          { callsite: '0x00446a40', target: '0x004a3610' },
          { callsite: '0x00446a76', target: '0x00513900' },
          { callsite: '0x00446b38', target: '0x0040a0d0' },
          { callsite: '0x00446b53', target: '0x00516730' },
          { callsite: '0x00446bd9', target: '0x004ad830' },
          { callsite: '0x00446c34', target: '0x005c1da0' },
          { callsite: '0x00446c50', target: '0x005b84a0' },
          { callsite: '0x00446c58', target: '0x005b87c0' },
          { callsite: '0x00446c75', target: '0x005b82a0' },
          { callsite: '0x00446cad', target: '0x00411ea0' },
          { callsite: '0x00446d08', target: '0x00403d90' },
          { callsite: '0x00446d41', target: '0x004031f0' },
          { callsite: '0x00446d48', target: '0x00450340' },
          { callsite: '0x00446e9c', target: '0x004107c0' },
          { callsite: '0x00446eaf', target: '0x0040e440' },
        ],
      },
    },
  );

  const clientAnchorEvidence = [];
  for (const anchor of CLIENT_ANCHORS) {
    const actual = client.readVirtual(anchor.address, anchor.size).toString('hex');
    recorder.equal(
      'binary.anchor.client',
      `anchor.client.${anchor.id}`,
      `client anchor ${anchor.id} matches exact bytes`,
      actual,
      anchor.hex,
    );
    clientAnchorEvidence.push({
      id: anchor.id,
      address: hex(anchor.address),
      size: anchor.size,
      hex: actual,
    });
  }
  const serverAnchorEvidence = [];
  for (const anchor of SERVER_ANCHORS) {
    const actual = server.readVirtual(anchor.address, anchor.size).toString('hex');
    recorder.equal(
      'binary.anchor.server',
      `anchor.server.${anchor.id}`,
      `server anchor ${anchor.id} matches exact bytes`,
      actual,
      anchor.hex,
    );
    serverAnchorEvidence.push({
      id: anchor.id,
      address: hex(anchor.address),
      size: anchor.size,
      hex: actual,
    });
  }

  const serverCallEdges = [];
  for (const edge of EXPECTED_SERVER_CALL_EDGES) {
    const symbol = server.symbolMap.get(edge.callerSymbol);
    const decoded = decodeByteSpan(
      server.readSymbolBytes(edge.callerSymbol),
      symbol.value,
    );
    const actual = decoded.instructions
      .filter((instruction) => instruction.controlFlow === 'direct-call')
      .map((instruction) => ({
        callsite: hex(instruction.address),
        target: hex(instruction.directTarget),
        targetSymbol:
          server.addressSymbolMap.get(instruction.directTarget) ?? null,
      }));
    const expectedTarget = hex(server.symbolMap.get(edge.targetSymbol).value);
    const match = actual.find(
      (candidate) =>
        candidate.callsite === hex(edge.callsite)
        && candidate.target === expectedTarget
        && candidate.targetSymbol === edge.targetSymbol,
    );
    recorder.truthy(
      'binary.calls.server',
      `call.server.${edge.callerSymbol}.${hex(edge.callsite)}`,
      `${edge.callerSymbol} calls ${edge.targetSymbol} at ${hex(edge.callsite)}`,
      match,
      { actual, expected: { ...edge, target: expectedTarget } },
    );
    serverCallEdges.push({
      callerSymbol: edge.callerSymbol,
      callsite: hex(edge.callsite),
      target: expectedTarget,
      targetSymbol: edge.targetSymbol,
      matched: Boolean(match),
    });
  }

  const clientCallEdges = [];
  for (const edge of EXPECTED_CLIENT_CALL_EDGES) {
    const spec = CLIENT_FUNCTION_SPANS.find((entry) => entry.id === edge.callerId);
    const decoded = decodeByteSpan(
      client.readVirtual(spec.address, spec.size),
      spec.address,
    );
    const actual = decoded.instructions
      .filter((instruction) => instruction.controlFlow === 'direct-call')
      .map((instruction) => ({
        callsite: hex(instruction.address),
        target: hex(instruction.directTarget),
      }));
    const match = actual.find(
      (candidate) =>
        candidate.callsite === hex(edge.callsite)
        && candidate.target === hex(edge.target),
    );
    recorder.truthy(
      'binary.calls.client',
      `call.client.${edge.callerId}.${hex(edge.callsite)}`,
      `${edge.callerId} directly calls ${hex(edge.target)} at ${hex(edge.callsite)}`,
      match,
      { actual, expected: { ...edge, callsite: hex(edge.callsite), target: hex(edge.target) } },
    );
    clientCallEdges.push({
      callerId: edge.callerId,
      callsite: hex(edge.callsite),
      target: hex(edge.target),
      matched: Boolean(match),
    });
  }

  const hpRunSpeed = modelHpSpeedTable(hpBuffer.toString('utf8'));
  recorder.equal(
    'fact.speed',
    'hp_table.rows',
    'hp_run_speed.txt parses into 100 ordered rows',
    hpRunSpeed.rows.length,
    100,
  );
  recorder.equal(
    'fact.speed',
    'hp_table.runs',
    'hp_run_speed.txt PC/NPC values reduce to the five verified ranges',
    hpRunSpeed.runs,
    [
      { start: 1, end: 10, pc: 50, npc: 30 },
      { start: 11, end: 20, pc: 70, npc: 50 },
      { start: 21, end: 30, pc: 84, npc: 70 },
      { start: 31, end: 40, pc: 100, npc: 83 },
      { start: 41, end: 100, pc: 100, npc: 100 },
    ],
  );
  recorder.equal(
    'fact.speed',
    'hp_table.capacity',
    'global hp speed table capacity is 200 dwords',
    hpRunSpeed.capacityDwords,
    200,
  );
  recorder.equal(
    'fact.speed',
    'hp_table.address',
    'hp table global address is 0x083b8500',
    STATIC_FACTS.speed.hpTableAddress,
    '0x083b8500',
  );

  const hierarchyTableBuffer = client.readVirtual(0x005a53c4, 20);
  const hierarchyJumpTable = Array.from({ length: 5 }, (_, index) =>
    hex(hierarchyTableBuffer.readUInt32LE(index * 4)),
  );
  recorder.equal(
    'fact.animation',
    'animation.hierarchy.table',
    'hierarchical transform jump table has the five verified branch targets',
    hierarchyJumpTable,
    STATIC_FACTS.animation.hierarchyJumpTable,
  );
  recorder.equal(
    'fact.animation',
    'animation.hierarchy.alignment',
    'two-byte alignment precedes the jump table at 0x005a53c2',
    client.readVirtual(0x005a53c2, 2).toString('hex'),
    '8bff',
  );

  recorder.equal(
    'fact.protocol',
    'protocol.timecode.formula',
    'timecode is derived from trunc(tv_usec/10000) plus signed remainder (tv_sec%600)*100 as low u16',
    computeServerTimecode({ seconds: 123, microseconds: 123456 }),
    {
      secondsModulo600: 123,
      usecTicks: 12,
      raw: 12312,
      lowU16: 0x3018,
    },
  );

  recorder.equal(
    'boundary.readonly',
    'boundary.readonly',
    'E152 keeps the read-only static/model boundary',
    READONLY_BOUNDARY,
    {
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
      note: READONLY_BOUNDARY.note,
    },
  );

  return {
    dependencies,
    client: {
      logicalPath: INPUT_SPECS[0].logicalPath,
      pin: filePin(clientBuffer),
      pe: {
        peOffset: client.peOffset,
        machine: client.machine,
        sectionCount: client.sectionCount,
        optionalMagic: client.optionalMagic,
        entryPoint: hex(client.entryPoint),
        entryPointRva: hex(client.entryPointRva),
        imageBase: hex(client.imageBase),
        sections: clientSections,
      },
      keymap: {
        source: keymapSourceIdentity,
        runtimePre: keymapRuntimePreIdentity,
        runtimePost: keymapRuntimePostIdentity,
        postRows: keymapPostRows,
        preRows: keymapPreRows,
      },
      socketVtable: {
        address: '0x0066f438',
        hex: vtableBuffer.toString('hex'),
        entries: vtableEntries,
      },
      constants: clientConstants,
    },
    server: {
      logicalPath: INPUT_SPECS[1].logicalPath,
      pin: filePin(serverBuffer),
      elf: {
        header: {
          ...server.header,
          entry: hex(server.header.entry),
        },
        programHeaders: server.programHeaders,
        segments: server.segments,
        sections: serverSections,
        hpTableLayout,
      },
      functionCensus: server.functionCensus,
    },
    hpRunSpeed: {
      logicalPath: INPUT_SPECS[2].logicalPath,
      pin: filePin(hpBuffer),
      model: hpRunSpeed,
    },
    spans: {
      server: serverSpans,
      client: clientSpans,
    },
    anchors: {
      client: clientAnchorEvidence,
      server: serverAnchorEvidence,
    },
    calls: {
      server: serverCallEdges,
      client: clientCallEdges,
    },
    facts: STATIC_FACTS,
    corrections: CORRECTIONS,
  };
}

export function computeServerTimecode({ seconds, microseconds }) {
  const secondsModulo600 = Math.trunc(Number(seconds)) % 600;
  const usecTicks = Math.trunc(Number(microseconds) / 10000);
  const raw = usecTicks + secondsModulo600 * 100;
  return {
    secondsModulo600,
    usecTicks,
    raw,
    lowU16: Number(raw) & 0xffff,
  };
}

function loadModelFixtureInputs({ staticEvidence, serverRoot }) {
  if (staticEvidence?.client?.keymap?.postRows && staticEvidence?.hpRunSpeed?.model) {
    return {
      postRows: staticEvidence.client.keymap.postRows,
      hpModel: staticEvidence.hpRunSpeed.model,
    };
  }
  const clientBuffer = fs.readFileSync(
    resolveInputFile(INPUT_SPECS[0], { serverRoot }),
  );
  const hpBuffer = fs.readFileSync(
    resolveInputFile(INPUT_SPECS[2], { serverRoot }),
  );
  const client = parseClientPe(clientBuffer);
  const post = buildKeymapPostConstructor(
    client.readVirtual(0x00803290, 1504),
    client.readVirtual(0x00803888, 2808),
  );
  return {
    postRows: parseKeymapRuntime(post),
    hpModel: modelHpSpeedTable(hpBuffer.toString('utf8')),
  };
}

export function verifyE152Models(
  recorder,
  { staticEvidence = null, serverRoot = defaultServerRoot() } = {},
) {
  const { postRows, hpModel } = loadModelFixtureInputs({
    staticEvidence,
    serverRoot,
  });

  const spawnUpdateDefault = modelClientSpawnUpdate({
    payloadSpeed: 0,
    payloadX: 1.5,
    payloadY: -2.25,
    payloadZ: 10,
  });
  recorder.equal(
    'model.spawnUpdate',
    'model.spawn_update.default_speed_and_20x_coordinates',
    'zero payload speed writes 100 to spawn+0xfc and coordinates scale by 20.0f',
    spawnUpdateDefault,
    {
      rawSpeedWord: 0,
      defaultApplied: true,
      fieldWrites: { 'spawn+0xfc': 100 },
      coordinateScale: 20,
      coordinates: {
        'entity+0x0c': 30,
        'entity+0x10': -45,
        'entity+0x14': 200,
      },
      coordinateWriteOrder: [
        'entity+0x0c',
        'entity+0x10',
        'entity+0x14',
      ],
    },
  );
  const spawnUpdateExplicit = modelClientSpawnUpdate({
    payloadSpeed: 120,
    payloadX: -0.5,
    payloadY: 0.25,
    payloadZ: 0,
  });
  recorder.equal(
    'model.spawnUpdate',
    'model.spawn_update.explicit_speed_passthrough',
    'nonzero u16 payload speed is stored unchanged while coordinates retain the 20x transform',
    spawnUpdateExplicit,
    {
      rawSpeedWord: 120,
      defaultApplied: false,
      fieldWrites: { 'spawn+0xfc': 120 },
      coordinateScale: 20,
      coordinates: {
        'entity+0x0c': -10,
        'entity+0x10': 5,
        'entity+0x14': 0,
      },
      coordinateWriteOrder: [
        'entity+0x0c',
        'entity+0x10',
        'entity+0x14',
      ],
    },
  );

  const rowSummary = (row) => ({
    index: row.index,
    modifier: row.modifier,
    key: row.key,
    action: row.action,
    actionHex: row.actionHex,
    id: row.id,
    name: row.name,
  });
  const spaceRow = resolveKeydownAction({
    map: postRows,
    key: 0x20,
    modifier: 0,
  });
  const horizontalRow = resolveKeydownAction({
    map: postRows,
    key: 0x56,
    modifier: 0,
  });
  const spaceWithMeta = resolveKeydownAction({
    map: postRows,
    key: 0x20,
    modifier: 1,
  });
  const wildcardRows = [
    resolveKeydownAction({ map: postRows, key: 72, modifier: 2 }),
    resolveKeydownAction({ map: postRows, key: 74, modifier: 4 }),
  ].map(rowSummary);
  const releaseRows = [
    resolveKeyupAction({ map: postRows, key: 87, modifier: 0 }),
    resolveKeyupAction({ map: postRows, key: 0x20, modifier: 0 }),
  ];
  recorder.equal(
    'model.keymap',
    'model.keymap.static_rows_and_modifiers',
    'first-match keydown resolves V and Space; width modifiers block Space; forced rows are wildcards',
    {
      sourceRow6: rowSummary(horizontalRow),
      sourceRow7: rowSummary(spaceRow),
      spaceWithMeta,
      wildcardRows,
      release: {
        forward: rowSummary(releaseRows[0]),
        space: releaseRows[1],
      },
    },
    {
      sourceRow6: {
        index: 6,
        modifier: 0,
        key: 0x56,
        action: 0x2028,
        actionHex: '0x2028',
        id: 7,
        name: 'Jump',
      },
      sourceRow7: {
        index: 7,
        modifier: 0,
        key: 0x20,
        action: 0x200b,
        actionHex: '0x200b',
        id: 8,
        name: 'Run',
      },
      spaceWithMeta: null,
      wildcardRows: [
        {
          index: 34,
          modifier: 0xf000,
          key: 72,
          action: 0x3007,
          actionHex: '0x3007',
          id: 35,
          name: 'Sell',
        },
        {
          index: 40,
          modifier: 0xf000,
          key: 74,
          action: 0x3015,
          actionHex: '0x3015',
          id: 41,
          name: 'Screenshot',
        },
      ],
      release: {
        forward: {
          index: 0,
          modifier: 0,
          key: 87,
          action: 0x4004,
          actionHex: '0x4004',
          id: 1,
          name: 'Forward',
        },
        space: null,
      },
    },
  );

  const state = Buffer.alloc(16);
  const stateSet = applyMappedKeyState(state, 0x20, true);
  const stateAfterSet = state.toString('hex');
  const stateClear = applyMappedKeyState(state, 0x20, false);
  const stateAfterClear = state.toString('hex');
  const skippedState = [
    applyMappedKeyState(state, 0x14, true),
    applyMappedKeyState(state, 0x5f, true),
  ];
  recorder.equal(
    'model.keymap',
    'model.keymap.mapped_state_set_clear_skip',
    'mapped key state sets and clears the Space bit while skipping 0x14 and 0x5f',
    {
      stateSet,
      stateAfterSet,
      stateClear,
      stateAfterClear,
      skippedState,
      stateAfterSkip: state.toString('hex'),
    },
    {
      stateSet: { skipped: false, byteIndex: 4, mask: 1 },
      stateAfterSet: '00000000010000000000000000000000',
      stateClear: { skipped: false, byteIndex: 4, mask: 1 },
      stateAfterClear: '00000000000000000000000000000000',
      skippedState: [
        { skipped: true, byteIndex: null, mask: 0 },
        { skipped: true, byteIndex: null, mask: 0 },
      ],
      stateAfterSkip: '00000000000000000000000000000000',
    },
  );
  const spaceStateSequence = modelSpaceInputState({
    map: postRows,
    events: [
      { type: 'keydown', key: 0x20, modifier: 0 },
      { type: 'keydown', key: 87, modifier: 1 },
      { type: 'keyup', key: 87, modifier: 0 },
      { type: 'keydown', key: 0x14, modifier: 0 },
      { type: 'keydown', key: 0x5f, modifier: 0 },
    ],
  });
  recorder.equal(
    'model.keymap',
    'model.keymap.space_input_sequence',
    'Space keydown resolves 0x200b on first match and releases clear the mapped state bit',
    {
      stateHex: spaceStateSequence.stateHex,
      actions: spaceStateSequence.outcomes.map((entry) => entry.actionHex),
      names: spaceStateSequence.outcomes.map((entry) => entry.name),
      stateUpdates: spaceStateSequence.outcomes.map((entry) => entry.stateUpdate),
    },
    {
      stateHex: '00000000010000000000000000000000',
      actions: ['0x200b', '0x0000', '0x4004', '0x0000', '0x0000'],
      names: ['Run', null, 'Forward', null, null],
      stateUpdates: [
        { skipped: false, byteIndex: 4, mask: 1 },
        { skipped: false, byteIndex: 10, mask: 128 },
        { skipped: false, byteIndex: 10, mask: 128 },
        { skipped: true, byteIndex: null, mask: 0 },
        { skipped: true, byteIndex: null, mask: 0 },
      ],
    },
  );

  const validSlot = {
    cleared: true,
    type: 2,
    plus5b0: 1,
    f0: 0,
    plus5a0: 1,
  };
  const jumpSame = modelJumpFrameAndSendBoundary({
    pressed: 1,
    localId: 2,
    selectedId: 2,
    localFlags: 0,
    targetFlags: 0x10000,
    slot: validSlot,
    transportPresent: true,
    timecode: 0x1234,
    requestType: 1,
  });
  const jumpCross = modelJumpFrameAndSendBoundary({
    pressed: 1,
    localId: 2,
    selectedId: 3,
    localFlags: 0,
    targetFlags: 0,
    slot: validSlot,
    transportPresent: true,
    timecode: 0x1234,
    requestType: 1,
  });
  const jumpUninitialized = modelJumpFrameAndSendBoundary({
    pressed: 1,
    localId: 2,
    selectedId: 3,
    localFlags: 0,
    targetFlags: 0,
    slot: validSlot,
    transportPresent: false,
    timecode: 0x1234,
    requestType: 1,
  });
  recorder.equal(
    'model.space',
    'model.space.jump_builder_and_target_skips',
    'same local/selected skips target flag lookup; cross-target requires clear 0x10000; frame targets selectedId',
    {
      same: {
        outcome: jumpSame.outcome,
        gates: jumpSame.gates,
        targetUsed: jumpSame.targetUsed,
        frameHex: jumpSame.frameHex,
        slotAfter: jumpSame.slotAfter,
      },
      cross: {
        outcome: jumpCross.outcome,
        gates: jumpCross.gates,
        targetUsed: jumpCross.targetUsed,
        frameHex: jumpCross.frameHex,
        slotAfter: jumpCross.slotAfter,
      },
    },
    {
      same: {
        outcome: 'built-and-sent',
        gates: {
          pressed: true,
          selectedNonzero: true,
          localFlagsAllowed: true,
          targetAllowed: true,
          targetLookupRequired: false,
          targetLookupSkipped: true,
          jumpInitAllowed: true,
        },
        targetUsed: 2,
        frameHex: EXACT_PACKET_HEX.jumpSelf,
        slotAfter: {
          cleared: true,
          type: 2,
          plus5b0: 1,
          f0: 0,
          plus5a0: 1,
          plus5a0After: 5,
        },
      },
      cross: {
        outcome: 'built-and-sent',
        gates: {
          pressed: true,
          selectedNonzero: true,
          localFlagsAllowed: true,
          targetAllowed: true,
          targetLookupRequired: true,
          targetLookupSkipped: false,
          jumpInitAllowed: true,
        },
        targetUsed: 3,
        frameHex: EXACT_PACKET_HEX.jumpCrossTarget,
        slotAfter: {
          cleared: true,
          type: 2,
          plus5b0: 1,
          f0: 0,
          plus5a0: 1,
          plus5a0After: 5,
        },
      },
    },
  );
  recorder.equal(
    'model.space',
    'model.space.uninitialized_timecode_boundary',
    'missing transport leaves builder timecode bytes uninitialized instead of fabricating a frame timecode',
    {
      outcome: jumpUninitialized.outcome,
      timecodeDefined: jumpUninitialized.timecodeDefined,
      timecode: jumpUninitialized.timecode,
      frame: jumpUninitialized.frame,
      frameHex: jumpUninitialized.frameHex,
      frameShape: jumpUninitialized.frameShape,
      sendCall: jumpUninitialized.sendCall,
    },
    {
      outcome: 'built-and-sent-with-uninitialized-timecode',
      timecodeDefined: false,
      timecode: null,
      frame: null,
      frameHex: null,
      frameShape: {
        allocatedBytes: 12,
        initializedFields: [
          'magic@0',
          'declaredLength@2',
          'opcode@4',
          'selected@8',
          'requestType@10',
        ],
        uninitializedRanges: [
          { offset: 6, bytes: 2, field: 'timecode' },
        ],
      },
      sendCall: {
        vtableOffset: 4,
        byteLength: 12,
        uninitializedTimecodeBytes: true,
      },
    },
  );

  const earlyRejects = [
    modelJumpFrameAndSendBoundary({
      pressed: 0,
      localId: 2,
      selectedId: 3,
      slot: validSlot,
    }),
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 0,
      slot: validSlot,
    }),
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 3,
      localFlags: 0,
      targetFlags: 0x10000,
      slot: validSlot,
    }),
  ];
  const localFlagRejects = [0x0080, 0x0200, 0x0800, 0x1000, 0x2000, 0x0001]
    .map((localFlags) => modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 3,
      localFlags,
      targetFlags: 0,
      slot: validSlot,
    }).outcome);
  const jumpInitRejects = [
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 1,
      selectedId: 8001,
      slot: validSlot,
    }),
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 2,
      slot: { ...validSlot, cleared: false },
    }),
    ...[0, 5, 6, 7, 8].map((type) => modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 2,
      slot: { ...validSlot, type },
    })),
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 2,
      slot: { ...validSlot, plus5b0: 0 },
    }),
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 2,
      slot: { ...validSlot, f0: 0x40 },
    }),
  ].map((entry) => entry.outcome);
  recorder.equal(
    'model.space',
    'model.space.handler_and_jump_init_rejects',
    'pressed, selected, local flags, target flags and every jump-init guard reject deterministically',
    {
      earlyRejects: earlyRejects.map((entry) => entry.outcome),
      localFlagRejects,
      jumpInitRejects,
    },
    {
      earlyRejects: [
        'rejected-not-pressed',
        'rejected-no-selected-id',
        'rejected-target-flag',
      ],
      localFlagRejects: Array(6).fill('rejected-local-flags'),
      jumpInitRejects: Array(9).fill('rejected-jump-init'),
    },
  );

  const hpLookupFixtures = [
    computeHpSpeedInput({
      hpPercent: 5,
      classIndex: 0,
      table: hpModel,
    }),
    computeHpSpeedInput({
      hpPercent: 5,
      classIndex: 1,
      table: hpModel,
    }),
    computeHpSpeedInput({
      hpPercent: 1,
      classIndex: -20,
      table: hpModel,
    }),
    computeHpSpeedInput({
      hpPercent: 1,
      classIndex: 150,
      table: hpModel,
    }),
    computeHpSpeedInput({
      hpPercent: 0,
      classIndex: 10,
      table: hpModel,
    }),
    computeHpSpeedInput({
      hpPercent: 100,
      classIndex: 10,
      table: hpModel,
    }),
  ];
  recorder.equal(
    'model.hp',
    'model.hp.table_index_clamp_and_oob',
    'HP table clamps class 0..100 but not HP percent, exposing index 208 for HP 100/class 10',
    hpLookupFixtures.map((entry) => ({
      rawClass: entry.rawClass,
      clampedClass: entry.clampedClass,
      rawHpPercent: entry.rawHpPercent,
      index: entry.index,
      inBounds: entry.inBounds,
      value: entry.value,
      fault: entry.fault,
    })),
    [
      { rawClass: 0, clampedClass: 0, rawHpPercent: 5, index: 8, inBounds: true, value: 50, fault: null },
      { rawClass: 1, clampedClass: 1, rawHpPercent: 5, index: 9, inBounds: true, value: 30, fault: null },
      { rawClass: -20, clampedClass: 0, rawHpPercent: 1, index: 0, inBounds: true, value: 50, fault: null },
      { rawClass: 150, clampedClass: 100, rawHpPercent: 1, index: 100, inBounds: true, value: 100, fault: null },
      { rawClass: 10, clampedClass: 10, rawHpPercent: 0, index: 8, inBounds: true, value: 50, fault: null },
      { rawClass: 10, clampedClass: 10, rawHpPercent: 100, index: 208, inBounds: false, value: null, fault: 'out-of-bounds-hp-run-speed-table' },
    ],
  );
  const weightPenaltyFixtures = [
    [9, 10],
    [10, 10],
    [15, 10],
    [20, 10],
    [21, 10],
    [10, 0],
  ].map(([weight, strength]) => computeWeightPenalty({ strength, weight }));
  recorder.equal(
    'model.speed',
    'model.speed.weight_penalty_truncation',
    'weight penalty is zero below/at strength and truncates negative percent toward zero',
    weightPenaltyFixtures,
    [
      { belowStrength: true, penalty: 0, fault: null },
      { belowStrength: false, penalty: 0, fault: null },
      { belowStrength: false, penalty: -50, fault: null },
      { belowStrength: false, penalty: -100, fault: null },
      { belowStrength: false, penalty: -110, fault: null },
      { belowStrength: false, penalty: null, fault: 'non-positive-or-non-finite-strength' },
    ],
  );
  const pureVithpFixtures = [
    modelSpawnCalPureVithpTable({
      classConstant: 0,
      hpTableValue: 100,
      statsBonusValue: 10,
    }),
    modelSpawnCalPureVithpTable({
      classConstant: 10000,
      hpTableValue: 100,
      statsBonusValue: 10,
    }),
    modelSpawnCalPureVithpTable({
      classConstant: 12345,
      hpTableValue: 7,
      statsBonusValue: 11,
      normalizedType: 0x18,
      spawn30: 9,
    }),
    modelSpawnCalPureVithpTable({
      classConstant: 10000,
      hpTableValue: 0x40000000,
      statsBonusValue: 4,
      normalizedType: 2,
      spawn30: 9,
    }),
  ];
  recorder.equal(
    'model.hp',
    'model.hp.pure_vithp_class_gate_product_and_truncation',
    'pure VitHP applies class index, class gate, 32-bit product wrap and x87/FISTP integer truncation',
    pureVithpFixtures.map((entry) => ({
      value: entry.value,
      classGate: entry.classGate,
      formulaCalled: entry.formulaCalled,
      hpClassIndex: entry.hpClassIndex,
      exactProduct: entry.exactProduct,
      productInteger: entry.productInteger,
      productWrapped: entry.productWrapped,
      truncation: entry.truncation,
    })),
    [
      { value: 0, classGate: false, formulaCalled: false, hpClassIndex: 3, exactProduct: 1000, productInteger: 1000, productWrapped: false, truncation: 'signed32-toward-zero' },
      { value: 1000, classGate: true, formulaCalled: true, hpClassIndex: 3, exactProduct: 1000, productInteger: 1000, productWrapped: false, truncation: 'signed32-toward-zero' },
      { value: 95, classGate: true, formulaCalled: true, hpClassIndex: 1, exactProduct: 77, productInteger: 77, productWrapped: false, truncation: 'signed32-toward-zero' },
      { value: 0, classGate: true, formulaCalled: true, hpClassIndex: 8, exactProduct: 4294967296, productInteger: 0, productWrapped: true, truncation: 'signed32-toward-zero' },
    ],
  );
  const hpDerivationFixtures = [
    deriveSpawnHpPercent({ currentHp: 100, maxPureHp: 100 }),
    deriveSpawnHpPercent({ currentHp: 50, maxPureHp: 200 }),
    deriveSpawnHpPercent({ currentHp: 299, maxPureHp: 300 }),
    deriveSpawnHpPercent({ currentHp: 310, maxPureHp: 300 }),
    deriveSpawnHpPercent({ currentHp: 0, maxPureHp: 100 }),
    deriveSpawnHpPercent({ currentHp: 400, maxPureHp: 100 }),
  ];
  recorder.equal(
    'model.speed',
    'model.speed.hp_percent_shortfall_truncation_and_clamps',
    'current HP below pure max yields truncated positive shortfall; negative shortfall truncates toward zero; HP clamps 1..100',
    hpDerivationFixtures.map((entry) => ({
      deficitPercent: entry.deficitPercent,
      rawHpPercent: entry.rawHpPercent,
      hpPercent: entry.hpPercent,
      clampedLow: entry.clampedLow,
      clampedHigh: entry.clampedHigh,
    })),
    [
      { deficitPercent: 0, rawHpPercent: 100, hpPercent: 100, clampedLow: false, clampedHigh: false },
      { deficitPercent: 75, rawHpPercent: 25, hpPercent: 25, clampedLow: false, clampedHigh: false },
      { deficitPercent: 0, rawHpPercent: 100, hpPercent: 100, clampedLow: false, clampedHigh: false },
      { deficitPercent: -3, rawHpPercent: 103, hpPercent: 100, clampedLow: false, clampedHigh: true },
      { deficitPercent: 100, rawHpPercent: 0, hpPercent: 1, clampedLow: true, clampedHigh: false },
      { deficitPercent: -300, rawHpPercent: 400, hpPercent: 100, clampedLow: false, clampedHigh: true },
    ],
  );

  const pcBroadcast = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 7 },
    speedMod: 20,
    weightPenalty: -50,
    hpPercent: 5,
    oldRaw: 0,
    hpTable: hpModel,
  });
  const pcType16 = modelSpawnChangeModspeed({
    spawnType: 0x16,
    spawnId: 2,
    context: { pcBase: 100, pcState: 3 },
    hpPercent: 5,
    oldRaw: 0,
    hpTable: hpModel,
  });
  const derivedPc = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 0 },
    currentHp: 10,
    maxPureHp: 200,
    oldRaw: 0,
    hpTable: hpModel,
  });
  const defaultFullHp = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 0 },
    oldRaw: 0,
    hpTable: hpModel,
  });
  recorder.equal(
    'model.speed',
    'model.speed.pc_additive_rewrite_and_broadcast',
    'PC modspeed stores raw additive sum, clamps only the broadcast copy, and broadcasts 0x0058 on change',
    {
      broadcast: {
        outcome: pcBroadcast.outcome,
        baseSpeed: pcBroadcast.baseSpeed,
        stateByte: pcBroadcast.stateByte,
        weightPenalty: pcBroadcast.weightPenalty,
        hpPercent: pcBroadcast.hpPercent,
        hpClassIndex: pcBroadcast.hpClassIndex,
        rawAfter: pcBroadcast.rawAfter,
        rawStoredBeforeBroadcast: pcBroadcast.rawStoredBeforeBroadcast,
        clampedAfter: pcBroadcast.clampedAfter,
        writeOccurred: pcBroadcast.writeOccurred,
        returnValue: pcBroadcast.returnValue,
        broadcast: pcBroadcast.broadcast,
        frameHex: pcBroadcast.frame.toString('hex'),
      },
      type16: {
        normalizedType: pcType16.normalizedType,
        hpClassIndex: pcType16.hpClassIndex,
        index: pcType16.hpLookup.index,
        tableValue: pcType16.hpLookup.value,
        rawAfter: pcType16.rawAfter,
      },
      derived: {
        outcome: derivedPc.outcome,
        hpPercent: derivedPc.hpPercent,
        rawAfter: derivedPc.rawAfter,
        hpDerivation: derivedPc.hpDerivation,
      },
      defaultFullHp: {
        hpPercent: defaultFullHp.hpPercent,
        hpDerivation: defaultFullHp.hpDerivation,
        rawAfter: defaultFullHp.rawAfter,
      },
    },
    {
      broadcast: {
        outcome: 'pc-broadcast',
        baseSpeed: 100,
        stateByte: 7,
        weightPenalty: -50,
        hpPercent: 5,
        hpClassIndex: 0,
        rawAfter: 20,
        rawStoredBeforeBroadcast: 20,
        clampedAfter: 20,
        writeOccurred: true,
        returnValue: 1,
        broadcast: true,
        frameHex: '8cb308005800341202001400',
      },
      type16: {
        normalizedType: 0x16,
        hpClassIndex: 10,
        index: 18,
        tableValue: 50,
        rawAfter: 50,
      },
      derived: {
        outcome: 'pc-broadcast',
        hpPercent: 5,
        rawAfter: 50,
        hpDerivation: {
          source: 'max-pure-hp-and-current-hp',
          currentHp: 10,
          maxPureHp: 200,
          percentageShortfall: 95,
          deficitPercent: 95,
          rawHpPercent: 5,
          hpPercent: 5,
          clampedLow: false,
          clampedHigh: false,
        },
      },
      defaultFullHp: {
        hpPercent: 100,
        hpDerivation: {
          source: 'default-full-hp',
          currentHp: null,
          maxPureHp: null,
          percentageShortfall: 0,
          deficitPercent: 0,
          rawHpPercent: 100,
          hpPercent: 100,
          clampedLow: false,
          clampedHigh: false,
        },
        rawAfter: 100,
      },
    },
  );

  const rawHigh = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100 },
    speedMod: 200,
    hpPercent: 100,
    oldRaw: 0,
    hpTable: hpModel,
  });
  const rawLow = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100 },
    speedMod: -120,
    hpPercent: 100,
    oldRaw: 10,
    hpTable: hpModel,
  });
  const sendDisabled = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 7 },
    speedMod: 20,
    weightPenalty: -50,
    hpPercent: 5,
    sendParam: 0,
    oldRaw: 0,
    hpTable: hpModel,
  });
  const equalSuppressed = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 7 },
    speedMod: 20,
    weightPenalty: -50,
    hpPercent: 5,
    oldRaw: 20,
    hpTable: hpModel,
  });
  const sessionMissing = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 7 },
    speedMod: 20,
    weightPenalty: -50,
    hpPercent: 5,
    sessionPresent: false,
    oldRaw: 0,
    hpTable: hpModel,
  });
  recorder.equal(
    'model.speed',
    'model.speed.raw_clamp_and_broadcast_gates',
    'raw sum stores >255 and <0 before broadcast gates, and send-disabled/equal/session-missing paths stay bounded',
    {
      rawHigh: {
        outcome: rawHigh.outcome,
        rawAfter: rawHigh.rawAfter,
        rawStoredBeforeBroadcast: rawHigh.rawStoredBeforeBroadcast,
        clampedAfter: rawHigh.clampedAfter,
        frameHex: rawHigh.frame.toString('hex'),
      },
      rawLow: {
        outcome: rawLow.outcome,
        rawAfter: rawLow.rawAfter,
        rawStoredBeforeBroadcast: rawLow.rawStoredBeforeBroadcast,
        clampedAfter: rawLow.clampedAfter,
        frameHex: rawLow.frame.toString('hex'),
      },
      sendDisabled: {
        outcome: sendDisabled.outcome,
        rawStoredBeforeBroadcast: sendDisabled.rawStoredBeforeBroadcast,
        clampedAfter: sendDisabled.clampedAfter,
        returnValue: sendDisabled.returnValue,
        broadcast: sendDisabled.broadcast,
        frame: sendDisabled.frame,
      },
      equalSuppressed: {
        outcome: equalSuppressed.outcome,
        writeOccurred: equalSuppressed.writeOccurred,
        returnValue: equalSuppressed.returnValue,
        broadcast: equalSuppressed.broadcast,
        frame: equalSuppressed.frame,
      },
      sessionMissing: {
        outcome: sessionMissing.outcome,
        writeOccurred: sessionMissing.writeOccurred,
        returnValue: sessionMissing.returnValue,
        broadcast: sessionMissing.broadcast,
        frame: sessionMissing.frame,
      },
    },
    {
      rawHigh: {
        outcome: 'pc-broadcast',
        rawAfter: 300,
        rawStoredBeforeBroadcast: 300,
        clampedAfter: 255,
        frameHex: '8cb30800580034120200ff00',
      },
      rawLow: {
        outcome: 'pc-broadcast',
        rawAfter: -20,
        rawStoredBeforeBroadcast: -20,
        clampedAfter: 0,
        frameHex: '8cb308005800341202000000',
      },
      sendDisabled: {
        outcome: 'pc-send-disabled',
        rawStoredBeforeBroadcast: 20,
        clampedAfter: 20,
        returnValue: 1,
        broadcast: false,
        frame: null,
      },
      equalSuppressed: {
        outcome: 'pc-no-broadcast-equal',
        writeOccurred: true,
        returnValue: 0,
        broadcast: false,
        frame: null,
      },
      sessionMissing: {
        outcome: 'pc-session-missing',
        writeOccurred: true,
        returnValue: 1,
        broadcast: false,
        frame: null,
      },
    },
  );
  const npcRewrite = modelSpawnChangeModspeed({
    spawnType: 0x18,
    spawnId: 9,
    context: { npcBase: 70, npcState: 9 },
    speedMod: 10,
    weightPenalty: -50,
    hpPercent: 100,
    oldRaw: 0,
    hpTable: hpModel,
  });
  const unsupportedType = modelSpawnChangeModspeed({
    spawnType: 6,
    hpTable: hpModel,
  });
  const nullContext = modelSpawnChangeModspeed({
    spawnType: 2,
    contextPresent: false,
    hpTable: hpModel,
  });
  const hpOutOfBounds = modelSpawnChangeModspeed({
    spawnType: 0x16,
    context: { pcBase: 100 },
    hpPercent: 100,
    oldRaw: 0,
    hpTable: hpModel,
  });
  recorder.equal(
    'model.speed',
    'model.speed.npc_unsupported_null_and_oob_paths',
    'NPC ignores weight and never broadcasts; unsupported/null context return zero; HP class 10/full HP faults at index 208',
    {
      npcRewrite: {
        outcome: npcRewrite.outcome,
        pc: npcRewrite.pc,
        baseSpeed: npcRewrite.baseSpeed,
        stateByte: npcRewrite.stateByte,
        weightPenalty: npcRewrite.weightPenalty,
        hpClassIndex: npcRewrite.hpClassIndex,
        rawStoredBeforeBroadcast: npcRewrite.rawStoredBeforeBroadcast,
        clampedAfter: npcRewrite.clampedAfter,
        writeOccurred: npcRewrite.writeOccurred,
        broadcast: npcRewrite.broadcast,
        returnValue: npcRewrite.returnValue,
      },
      unsupportedType: {
        outcome: unsupportedType.outcome,
        writeOccurred: unsupportedType.writeOccurred,
        returnValue: unsupportedType.returnValue,
        broadcast: unsupportedType.broadcast,
      },
      nullContext: {
        outcome: nullContext.outcome,
        writeOccurred: nullContext.writeOccurred,
        returnValue: nullContext.returnValue,
        broadcast: nullContext.broadcast,
      },
      hpOutOfBounds: {
        outcome: hpOutOfBounds.outcome,
        hpPercent: hpOutOfBounds.hpPercent,
        hpClassIndex: hpOutOfBounds.hpClassIndex,
        index: hpOutOfBounds.hpLookup.index,
        writeOccurred: hpOutOfBounds.writeOccurred,
        returnValue: hpOutOfBounds.returnValue,
        broadcast: hpOutOfBounds.broadcast,
        rawAfter: hpOutOfBounds.rawAfter,
      },
    },
    {
      npcRewrite: {
        outcome: 'npc-recomputed',
        pc: false,
        baseSpeed: 70,
        stateByte: 9,
        weightPenalty: 0,
        hpClassIndex: 1,
        rawStoredBeforeBroadcast: 80,
        clampedAfter: 80,
        writeOccurred: true,
        broadcast: false,
        returnValue: 1,
      },
      unsupportedType: {
        outcome: 'unsupported-type',
        writeOccurred: false,
        returnValue: 0,
        broadcast: false,
      },
      nullContext: {
        outcome: 'null-context',
        writeOccurred: false,
        returnValue: 0,
        broadcast: false,
      },
      hpOutOfBounds: {
        outcome: 'hp-table-out-of-bounds',
        hpPercent: 100,
        hpClassIndex: 10,
        index: 208,
        writeOccurred: false,
        returnValue: 1,
        broadcast: false,
        rawAfter: null,
      },
    },
  );

  const animationUnit = modelAnimationSpeedWrite({
    scaleWord: 100,
    model1118Before: 1,
    modelRoot5cBefore: -9,
    spawn14YBefore: 2,
  });
  const animationZero = modelAnimationSpeedWrite({
    scaleWord: 0,
    model1118Before: 1,
    modelRoot5cBefore: -9,
    spawn14YBefore: 2,
  });
  const animationRounded = modelAnimationSpeedWrite({
    scaleWord: 333,
    model1118Before: 1.1,
    modelRoot5cBefore: -9,
    spawn14YBefore: 0.25,
  });
  const animationMissingPointers = [
    modelAnimationSpeedWrite({
      scaleWord: 100,
      modelPresent: false,
      model1118Before: 1,
      modelRoot5cBefore: -9,
      spawn14YBefore: 2,
    }),
    modelAnimationSpeedWrite({
      scaleWord: 100,
      modelRootPresent: false,
      model1118Before: 1,
      modelRoot5cBefore: -9,
      spawn14YBefore: 2,
    }),
  ].map((entry) => ({
    applied: entry.applied,
    writes: entry.writes,
    modelRoot5cAfter: entry.modelRoot5cAfter,
    model1118After: entry.model1118After,
  }));
  recorder.equal(
    'model.animation',
    'model.animation.scale_zero_float32_roots_and_raise',
    'animation writes fabs(scale) to root+0x5c, multiplies model+0x1118, skips zero scales/missing pointers, and raises spawn+0x14',
    {
      unit: {
        scale: animationUnit.scale,
        applied: animationUnit.applied,
        zeroScaleSkipped: animationUnit.zeroScaleSkipped,
        writes: animationUnit.writes,
        spawn14YBefore: animationUnit.spawn14YBefore,
        spawn14YAfter: animationUnit.spawn14YAfter,
      },
      zero: {
        scale: animationZero.scale,
        applied: animationZero.applied,
        zeroScaleSkipped: animationZero.zeroScaleSkipped,
        writes: animationZero.writes,
        modelRoot5cAfter: animationZero.modelRoot5cAfter,
        model1118After: animationZero.model1118After,
        spawn14YBefore: animationZero.spawn14YBefore,
        spawn14YAfter: animationZero.spawn14YAfter,
      },
      rounded: {
        scale: animationRounded.scale,
        writes: animationRounded.writes,
        model1118Before: animationRounded.model1118Before,
        model1118After: animationRounded.model1118After,
        spawn14YBefore: animationRounded.spawn14YBefore,
        spawn14YAfter: animationRounded.spawn14YAfter,
      },
      missingPointers: animationMissingPointers,
    },
    {
      unit: {
        scale: 1,
        applied: true,
        zeroScaleSkipped: false,
        writes: {
          'modelRoot+0x5c': 1,
          'model+0x1118': 1,
        },
        spawn14YBefore: 2,
        spawn14YAfter: 3,
      },
      zero: {
        scale: 0,
        applied: false,
        zeroScaleSkipped: true,
        writes: {},
        modelRoot5cAfter: -9,
        model1118After: 1,
        spawn14YBefore: 2,
        spawn14YAfter: 3,
      },
      rounded: {
        scale: 3.3299999237060547,
        writes: {
          'modelRoot+0x5c': 3.3299999237060547,
          'model+0x1118': 3.6630001068115234,
        },
        model1118Before: 1.100000023841858,
        model1118After: 3.6630001068115234,
        spawn14YBefore: 0.25,
        spawn14YAfter: 3.9130001068115234,
      },
      missingPointers: [
        {
          applied: false,
          writes: {},
          modelRoot5cAfter: -9,
          model1118After: 1,
        },
        {
          applied: false,
          writes: {},
          modelRoot5cAfter: -9,
          model1118After: 1,
        },
      ],
    },
  );
  const hierarchyFixtures = Array.from({ length: 8 }, (_, selector) =>
    modelHierarchySelector(selector << 10),
  );
  recorder.equal(
    'model.animation',
    'model.animation.hierarchy_selector_table',
    'hierarchy selector masks bits 10..12 and maps selectors 0..4 while 5..7 use the default target',
    hierarchyFixtures,
    [
      { rawSelectorWord: 0, selector: 0, target: 0x005a4e96, inJumpTable: true },
      { rawSelectorWord: 0x0400, selector: 1, target: 0x005a5161, inJumpTable: true },
      { rawSelectorWord: 0x0800, selector: 2, target: 0x005a524b, inJumpTable: true },
      { rawSelectorWord: 0x0c00, selector: 3, target: 0x005a4e96, inJumpTable: true },
      { rawSelectorWord: 0x1000, selector: 4, target: 0x005a524b, inJumpTable: true },
      { rawSelectorWord: 0x1400, selector: 5, target: 0x005a508f, inJumpTable: false },
      { rawSelectorWord: 0x1800, selector: 6, target: 0x005a508f, inJumpTable: false },
      { rawSelectorWord: 0x1c00, selector: 7, target: 0x005a508f, inJumpTable: false },
    ],
  );

  const thresholdStates = [
    modelWeightThresholdState({ weight: 9, strength: 10 }),
    modelWeightThresholdState({ weight: 10, strength: 10 }),
    modelWeightThresholdState({ weight: 19, strength: 10 }),
    modelWeightThresholdState({ weight: 20, strength: 10 }),
    modelWeightThresholdState({ weight: 1, strength: 0 }),
  ];
  recorder.equal(
    'model.weight',
    'model.weight.threshold_boundaries',
    'weight thresholds split at STR and 2*STR and reject non-positive strength',
    thresholdStates,
    [
      { state: 0, fault: null },
      { state: 1, fault: null },
      { state: 1, fault: null },
      { state: 2, fault: null },
      { state: null, fault: 'invalid-strength-or-weight' },
    ],
  );
  const thresholdChanges = [
    modelWeightThresholdChange({ direction: 'inc', oldWeight: 9, delta: 1, strength: 10 }),
    modelWeightThresholdChange({ direction: 'inc', oldWeight: 5, delta: 20, strength: 10 }),
    modelWeightThresholdChange({ direction: 'inc', oldWeight: 15, delta: 2, strength: 10 }),
    modelWeightThresholdChange({ direction: 'inc', oldWeight: 25, delta: 1, strength: 10 }),
    modelWeightThresholdChange({
      direction: 'inc',
      oldWeight: 9,
      delta: 1,
      strength: 10,
      warnTargetPresent: false,
    }),
    modelWeightThresholdChange({ direction: 'dec', oldWeight: 25, delta: -10, strength: 10 }),
    modelWeightThresholdChange({ direction: 'dec', oldWeight: 15, delta: -2, strength: 10 }),
    modelWeightThresholdChange({ direction: 'dec', oldWeight: 25, delta: -2, strength: 10 }),
    modelWeightThresholdChange({ direction: 'dec', oldWeight: 5, delta: -1, strength: 10 }),
  ].map((entry) => ({
    oldState: entry.oldState,
    newState: entry.newState,
    warnings: entry.warnings,
    recompute: entry.recompute,
    sequence: entry.sequence,
    frameBeforeThresholdDecision: entry.frameEnqueue.beforeThresholdDecision,
  }));
  recorder.equal(
    'model.weight',
    'model.weight.warning_recompute_and_frame_order',
    'weight frame is always enqueued first; only increment crossing sends 0x84/0x85; recompute stays asymmetric',
    thresholdChanges,
    [
      { oldState: 0, newState: 1, warnings: [0x84], recompute: true, sequence: ['send_PlayerItemsWeight', 'warning:0x84', 'spawn_change_modspeed'], frameBeforeThresholdDecision: true },
      { oldState: 0, newState: 2, warnings: [0x85], recompute: true, sequence: ['send_PlayerItemsWeight', 'warning:0x85', 'spawn_change_modspeed'], frameBeforeThresholdDecision: true },
      { oldState: 1, newState: 1, warnings: [], recompute: true, sequence: ['send_PlayerItemsWeight', 'spawn_change_modspeed'], frameBeforeThresholdDecision: true },
      { oldState: 2, newState: 2, warnings: [], recompute: false, sequence: ['send_PlayerItemsWeight'], frameBeforeThresholdDecision: true },
      { oldState: 0, newState: 1, warnings: [], recompute: true, sequence: ['send_PlayerItemsWeight', 'spawn_change_modspeed'], frameBeforeThresholdDecision: true },
      { oldState: 2, newState: 1, warnings: [], recompute: true, sequence: ['send_PlayerItemsWeight', 'spawn_change_modspeed'], frameBeforeThresholdDecision: true },
      { oldState: 1, newState: 1, warnings: [], recompute: true, sequence: ['send_PlayerItemsWeight', 'spawn_change_modspeed'], frameBeforeThresholdDecision: true },
      { oldState: 2, newState: 2, warnings: [], recompute: false, sequence: ['send_PlayerItemsWeight'], frameBeforeThresholdDecision: true },
      { oldState: 0, newState: 0, warnings: [], recompute: false, sequence: ['send_PlayerItemsWeight'], frameBeforeThresholdDecision: true },
    ],
  );

  const slotPlanFixtures = [3, 4, 5, 6, 8].map((slotTypeNo) =>
    resolveSlotWeightLookupPlan(slotTypeNo),
  );
  recorder.equal(
    'model.weight',
    'model.weight.slot_lookup_plans',
    'slot types 3/4 use get_slot_pointer while content-ID tables map 3->0x742, 6->0x5c6, others->0x68a at 20-byte stride',
    slotPlanFixtures,
    [
      { slotTypeNo: 3, ownRecordLookup: 'get_slot_pointer', contentIdTableOffset: 0x742, contentIdSlotStrideBytes: 20 },
      { slotTypeNo: 4, ownRecordLookup: 'get_slot_pointer', contentIdTableOffset: 0x68a, contentIdSlotStrideBytes: 20 },
      { slotTypeNo: 5, ownRecordLookup: 'context-tables', contentIdTableOffset: 0x68a, contentIdSlotStrideBytes: 20 },
      { slotTypeNo: 6, ownRecordLookup: 'context-tables', contentIdTableOffset: 0x5c6, contentIdSlotStrideBytes: 20 },
      { slotTypeNo: 8, ownRecordLookup: 'context-tables', contentIdTableOffset: 0x68a, contentIdSlotStrideBytes: 20 },
    ],
  );
  const emptySlot = computeSlotWeight({
    occupied: false,
    slotTypeNo: 3,
  });
  const filledSlot = computeSlotWeight({
    occupied: true,
    slotTypeNo: 3,
    ownCount: 10,
    ownDefinition: {
      weightAt34: 5,
      contentModeAt26: 2,
      contentCountAt8c: 2,
      discountAt8d: 40,
    },
    contentItems: [
      { present: true, count: 2, weightAt34: 3 },
      { present: true, count: 1, weightAt34: 8 },
      { present: true, count: 99, weightAt34: 99 },
    ],
  });
  const noContentMode = computeSlotWeight({
    occupied: true,
    slotTypeNo: 6,
    ownCount: 2,
    ownDefinition: {
      weightAt34: 7,
      contentModeAt26: 1,
      contentCountAt8c: 2,
      discountAt8d: 0,
    },
    contentItems: [
      { present: true, count: 5, weightAt34: 5 },
    ],
  });
  recorder.equal(
    'model.weight',
    'model.weight.slot_weight_empty_contents_discount',
    'empty slot returns -1; content scan honors mode/count byte and applies float32 discount factor to contents only',
    {
      emptySlot,
      filledSlot,
      noContentMode,
    },
    {
      emptySlot: {
        occupied: false,
        value: -1,
        ownWeight: 0,
        contentsWeight: 0,
        discountedContents: 0,
        table: { slotTypeNo: 3, contentIdTableOffset: 0x742, contentIdSlotStrideBytes: 20 },
        lookupPlan: { slotTypeNo: 3, ownRecordLookup: 'get_slot_pointer', contentIdTableOffset: 0x742, contentIdSlotStrideBytes: 20 },
      },
      filledSlot: {
        occupied: true,
        value: 58.400001525878906,
        ownWeight: 50,
        contentsWeight: 14,
        discountedContents: 8.399999618530273,
        discountByte: 40,
        discountFactor: 0.5999999642372131,
        scannedContents: 2,
        table: { slotTypeNo: 3, contentIdTableOffset: 0x742, contentIdSlotStrideBytes: 20 },
        lookupPlan: { slotTypeNo: 3, ownRecordLookup: 'get_slot_pointer', contentIdTableOffset: 0x742, contentIdSlotStrideBytes: 20 },
      },
      noContentMode: {
        occupied: true,
        value: 14,
        ownWeight: 14,
        contentsWeight: 0,
        discountedContents: 0,
        discountByte: 0,
        discountFactor: 1,
        scannedContents: 0,
        table: { slotTypeNo: 6, contentIdTableOffset: 0x5c6, contentIdSlotStrideBytes: 20 },
        lookupPlan: { slotTypeNo: 6, ownRecordLookup: 'context-tables', contentIdTableOffset: 0x5c6, contentIdSlotStrideBytes: 20 },
      },
    },
  );

  const fixedNoAnnounce = modelFixedStatueRewrite({
    mobRunSpeed: 120,
    positionTypeRaw: 0,
    announce: false,
  });
  const fixedAnnounce = modelFixedStatueRewrite({
    mobRunSpeed: 120,
    positionTypeRaw: 0,
    announce: true,
    announceBaseSpeed: 120,
    speedModifier: 15,
    weightPenalty: -50,
    hpDelta: -10,
  });
  const statueAnnounce = modelFixedStatueRewrite({
    mobRunSpeed: 80,
    positionTypeRaw: 3,
    announce: true,
    announceBaseSpeed: 80,
    speedModifier: 5,
  });
  const nonFixedAnnounce = modelFixedStatueRewrite({
    mobRunSpeed: 100,
    positionTypeRaw: 1,
    announce: true,
  });
  recorder.equal(
    'model.rewrite',
    'model.rewrite.fixed_statue_initial_and_announce',
    'fixed/statue initial -10000 write is erased by unconditional announce recompute; non-fixed and no-announce paths retain calibrations',
    {
      fixedNoAnnounce,
      fixedAnnounce,
      statueAnnounce,
      nonFixedAnnounce,
    },
    {
      fixedNoAnnounce: {
        mobRunSpeed: 120,
        positionTypeRaw: 0,
        subtractInitial: 10000,
        initialRaw: -9880,
        announce: false,
        postAnnounceRaw: -9880,
        announceCallsModspeed: false,
        announceSendParam: 0,
        initialTableWriteOffset: 'spawn+0xb50',
        announceRecomputeOffset: 'spawn+0xb50',
        subtractionErasedByAnnounce: false,
      },
      fixedAnnounce: {
        mobRunSpeed: 120,
        positionTypeRaw: 0,
        subtractInitial: 10000,
        initialRaw: -9880,
        announce: true,
        postAnnounceRaw: 75,
        announceCallsModspeed: true,
        announceSendParam: 0,
        initialTableWriteOffset: 'spawn+0xb50',
        announceRecomputeOffset: 'spawn+0xb50',
        subtractionErasedByAnnounce: true,
      },
      statueAnnounce: {
        mobRunSpeed: 80,
        positionTypeRaw: 3,
        subtractInitial: 10000,
        initialRaw: -9920,
        announce: true,
        postAnnounceRaw: 85,
        announceCallsModspeed: true,
        announceSendParam: 0,
        initialTableWriteOffset: 'spawn+0xb50',
        announceRecomputeOffset: 'spawn+0xb50',
        subtractionErasedByAnnounce: true,
      },
      nonFixedAnnounce: {
        mobRunSpeed: 100,
        positionTypeRaw: 1,
        subtractInitial: 0,
        initialRaw: 100,
        announce: true,
        postAnnounceRaw: 100,
        announceCallsModspeed: true,
        announceSendParam: 0,
        initialTableWriteOffset: 'spawn+0xb50',
        announceRecomputeOffset: 'spawn+0xb50',
        subtractionErasedByAnnounce: false,
      },
    },
  );

  const speedWire = buildSpawnSpeedFrame({
    spawnId: 2,
    speed: 100,
    timecode: 0x1234,
  });
  const weightWire = buildPlayerItemsWeightFrame({
    weight: 123.5,
    state: 2,
    padding: [10, 11, 12],
    timecode: 0x1234,
  });
  const jumpCrossWire = buildJumpEmoteFrame({
    localId: 2,
    selectedId: 3,
    requestType: 1,
    timecode: 0x1234,
  });
  const jumpSelfWire = buildJumpEmoteFrame({
    localId: 2,
    selectedId: 2,
    requestType: 1,
    timecode: 0x1234,
  });
  const parsedWires = {
    speed: parseCommonFrame(speedWire),
    weight: parseCommonFrame(weightWire),
    jumpCross: parseCommonFrame(jumpCrossWire),
    jumpSelf: parseCommonFrame(jumpSelfWire),
  };
  recorder.equal(
    'model.protocol',
    'model.protocol.exact_0058_00b7_801d_fixtures',
    '0x0058, 0x00b7 and 0x801d wire fixtures match exact bytes, headers, payload ordering and selected self/cross target',
    {
      hex: {
        changeSpawnSpeed: speedWire.toString('hex'),
        playerItemsWeight: weightWire.toString('hex'),
        jumpCrossTarget: jumpCrossWire.toString('hex'),
        jumpSelf: jumpSelfWire.toString('hex'),
      },
      parsed: Object.fromEntries(
        Object.entries(parsedWires).map(([key, value]) => [
          key,
          {
            magic: value.magic,
            declaredLength: value.declaredLength,
            wireLength: value.wireLength,
            opcode: value.opcodeHex,
            timecode: value.timecode,
            payloadHex: value.payloadHex,
          },
        ]),
      ),
    },
    {
      hex: EXACT_PACKET_HEX,
      parsed: {
        speed: {
          magic: '0xb38c',
          declaredLength: 8,
          wireLength: 12,
          opcode: '0x0058',
          timecode: 0x1234,
          payloadHex: '02006400',
        },
        weight: {
          magic: '0xb38c',
          declaredLength: 12,
          wireLength: 16,
          opcode: '0x00b7',
          timecode: 0x1234,
          payloadHex: '0000f742020a0b0c',
        },
        jumpCross: {
          magic: '0xb38c',
          declaredLength: 8,
          wireLength: 12,
          opcode: '0x801d',
          timecode: 0x1234,
          payloadHex: '03000100',
        },
        jumpSelf: {
          magic: '0xb38c',
          declaredLength: 8,
          wireLength: 12,
          opcode: '0x801d',
          timecode: 0x1234,
          payloadHex: '02000100',
        },
      },
    },
  );

  const timecodeFixtures = [
    { seconds: 0, microseconds: 0 },
    { seconds: 600, microseconds: 0 },
    { seconds: 601, microseconds: 10000 },
    { seconds: 12, microseconds: 9999 },
    { seconds: 12, microseconds: 19999 },
    { seconds: 12, microseconds: 20000 },
    { seconds: 12345678, microseconds: 987654321 },
    { seconds: -1, microseconds: 120000 },
  ].map((input) => ({
    input,
    output: computeServerTimecode(input),
  }));
  recorder.equal(
    'model.protocol',
    'model.protocol.timecode_boundaries',
    'timecode rolls at 600 seconds and 10 ms while preserving signed remainder and low-u16 wrap',
    timecodeFixtures,
    [
      { input: { seconds: 0, microseconds: 0 }, output: { secondsModulo600: 0, usecTicks: 0, raw: 0, lowU16: 0 } },
      { input: { seconds: 600, microseconds: 0 }, output: { secondsModulo600: 0, usecTicks: 0, raw: 0, lowU16: 0 } },
      { input: { seconds: 601, microseconds: 10000 }, output: { secondsModulo600: 1, usecTicks: 1, raw: 101, lowU16: 101 } },
      { input: { seconds: 12, microseconds: 9999 }, output: { secondsModulo600: 12, usecTicks: 0, raw: 1200, lowU16: 1200 } },
      { input: { seconds: 12, microseconds: 19999 }, output: { secondsModulo600: 12, usecTicks: 1, raw: 1201, lowU16: 1201 } },
      { input: { seconds: 12, microseconds: 20000 }, output: { secondsModulo600: 12, usecTicks: 2, raw: 1202, lowU16: 1202 } },
      { input: { seconds: 12345678, microseconds: 987654321 }, output: { secondsModulo600: 78, usecTicks: 98765, raw: 106565, lowU16: 41029 } },
      { input: { seconds: -1, microseconds: 120000 }, output: { secondsModulo600: -1, usecTicks: 12, raw: -88, lowU16: 65448 } },
    ],
  );

  const socketPlain = Buffer.from(
    Array.from({ length: 516 }, (_, index) => (index * 7 + 1) & 0xff),
  );
  const socketMask = Buffer.from([0xaa, 0x55, 0x13]);
  const socketSuccess = modelSocketSendBoundary({
    payload: socketPlain,
    mask: socketMask,
    waitFlag45: 0,
    sendResult: 12,
    wsaError: 0,
    queued: true,
    queueCount: 0,
    capacity: 0x2710,
  });
  const socketOtherError = modelSocketSendBoundary({
    payload: socketPlain.subarray(0, 16),
    mask: socketMask,
    waitFlag45: 1,
    sendResult: -1,
    wsaError: 0x2734,
    queued: true,
  });
  const socketWouldBlock = modelSocketSendBoundary({
    payload: socketPlain.subarray(0, 16),
    mask: socketMask,
    waitFlag45: 0,
    sendResult: -1,
    wsaError: 0x2733,
    queued: true,
    queueCount: 0,
    capacity: 0x2710,
  });
  const socketWouldBlockWaitBypass = modelSocketSendBoundary({
    payload: socketPlain.subarray(0, 16),
    mask: socketMask,
    waitFlag45: 1,
    sendResult: -1,
    wsaError: 0x2733,
    queued: true,
    queueCount: 0,
    capacity: 0x2710,
  });
  const socketFull = modelSocketSendBoundary({
    payload: socketPlain.subarray(0, 16),
    mask: socketMask,
    waitFlag45: 0,
    sendResult: -1,
    wsaError: 0x2733,
    queued: true,
    queueCount: 0x2710,
    capacity: 0x2710,
  });
  recorder.equal(
    'model.protocol',
    'model.protocol.socket_xor_limit_and_wouldblock_enqueue',
    'socket XOR caps at 512 bytes, restores retry plaintext, and enqueues only on WSAEWOULDBLOCK with ring space',
    {
      success: {
        prefixHex: socketSuccess.sendBufferHex.slice(0, 12),
        byte512Hex: socketSuccess.sendBufferHex.slice(1024, 1026),
        sleepCount: socketSuccess.sleepCount,
        wouldBlock: socketSuccess.wouldBlock,
        enqueued: socketSuccess.enqueued,
        flag868: socketSuccess.flag868,
        bufferRestored: socketSuccess.bufferRestored,
      },
      otherError: {
        sleepCount: socketOtherError.sleepCount,
        wouldBlock: socketOtherError.wouldBlock,
        enqueued: socketOtherError.enqueued,
        flag868: socketOtherError.flag868,
        bufferRestored: socketOtherError.bufferRestored,
      },
      wouldBlock: {
        retryPlainHex: socketWouldBlock.restoredBufferHex,
        sleepCount: socketWouldBlock.sleepCount,
        wouldBlock: socketWouldBlock.wouldBlock,
        enqueued: socketWouldBlock.enqueued,
        flag868: socketWouldBlock.flag868,
        queueCountAfter: socketWouldBlock.queueCountAfter,
      },
      waitBypass: {
        sleepCount: socketWouldBlockWaitBypass.sleepCount,
        enqueued: socketWouldBlockWaitBypass.enqueued,
        flag868: socketWouldBlockWaitBypass.flag868,
      },
      full: {
        sleepCount: socketFull.sleepCount,
        fullBefore: socketFull.fullBefore,
        enqueued: socketFull.enqueued,
        flag868: socketFull.flag868,
        queueCountAfter: socketFull.queueCountAfter,
        retryPlainHex: socketFull.restoredBufferHex,
      },
    },
    {
      success: {
        prefixHex: 'ab5d1cbc4837',
        byte512Hex: '01',
        sleepCount: 1,
        wouldBlock: false,
        enqueued: false,
        flag868: 0,
        bufferRestored: false,
      },
      otherError: {
        sleepCount: 0,
        wouldBlock: false,
        enqueued: false,
        flag868: 0,
        bufferRestored: false,
      },
      wouldBlock: {
        retryPlainHex: socketPlain.subarray(0, 16).toString('hex'),
        sleepCount: 2,
        wouldBlock: true,
        enqueued: true,
        flag868: 1,
        queueCountAfter: 1,
      },
      waitBypass: {
        sleepCount: 0,
        enqueued: true,
        flag868: 1,
      },
      full: {
        sleepCount: 2,
        fullBefore: true,
        enqueued: false,
        flag868: 0,
        queueCountAfter: 0x2710,
        retryPlainHex: socketPlain.subarray(0, 16).toString('hex'),
      },
    },
  );

  const queueNull = modelServerCommitQueue({ queuePresent: false });
  const queueAdvance = modelServerCommitQueue({
    writeIndex: 2,
    readIndex: 0,
    full: 0,
  });
  const queueReachRead = modelServerCommitQueue({
    writeIndex: 0,
    readIndex: 1,
    full: 0,
  });
  const queueWasFull = modelServerCommitQueue({
    writeIndex: 4,
    readIndex: 4,
    full: 1,
  });
  const queueWrap = modelServerCommitQueue({
    writeIndex: 0x249ef,
    readIndex: 2,
    full: 0,
  });
  const queueWrapToRead = modelServerCommitQueue({
    writeIndex: 0x249ef,
    readIndex: 0,
    full: 0,
  });
  const queueFullWrap = modelServerCommitQueue({
    writeIndex: 0x249ef,
    readIndex: 123,
    full: 1,
  });
  recorder.equal(
    'model.protocol',
    'model.protocol.server_queue_wrap_full_and_read_advance',
    'commit_addto_queue models null failure, wrap at 0x249ef, readIndex catch-up on full, and full transition on reaching readIndex',
    {
      null: queueNull,
      advance: {
        writeIndex: queueAdvance.writeIndex,
        readIndex: queueAdvance.readIndex,
        full: queueAdvance.full,
        wrapped: queueAdvance.wrapped,
        fullReached: queueAdvance.fullReached,
      },
      reachRead: {
        writeIndex: queueReachRead.writeIndex,
        readIndex: queueReachRead.readIndex,
        full: queueReachRead.full,
        fullReached: queueReachRead.fullReached,
      },
      wasFull: {
        before: queueWasFull.before,
        after: queueWasFull.after,
        droppedOldest: queueWasFull.droppedOldest,
      },
      wrap: {
        writeIndex: queueWrap.writeIndex,
        readIndex: queueWrap.readIndex,
        full: queueWrap.full,
        wrapped: queueWrap.wrapped,
        fullReached: queueWrap.fullReached,
      },
      wrapToRead: {
        writeIndex: queueWrapToRead.writeIndex,
        readIndex: queueWrapToRead.readIndex,
        full: queueWrapToRead.full,
        wrapped: queueWrapToRead.wrapped,
        fullReached: queueWrapToRead.fullReached,
      },
      fullWrap: {
        before: queueFullWrap.before,
        after: queueFullWrap.after,
        wrapped: queueFullWrap.wrapped,
        droppedOldest: queueFullWrap.droppedOldest,
      },
    },
    {
      null: {
        returnValue: -1,
        index: 0,
        writeIndex: 0,
        readIndex: 0,
        full: 0,
        nullLog: true,
      },
      advance: {
        writeIndex: 3,
        readIndex: 0,
        full: 0,
        wrapped: false,
        fullReached: false,
      },
      reachRead: {
        writeIndex: 1,
        readIndex: 1,
        full: 1,
        fullReached: true,
      },
      wasFull: {
        before: { writeIndex: 4, readIndex: 4, full: 1 },
        after: { writeIndex: 5, readIndex: 5, full: 1 },
        droppedOldest: true,
      },
      wrap: {
        writeIndex: 0,
        readIndex: 2,
        full: 0,
        wrapped: true,
        fullReached: false,
      },
      wrapToRead: {
        writeIndex: 0,
        readIndex: 0,
        full: 1,
        wrapped: true,
        fullReached: true,
      },
      fullWrap: {
        before: { writeIndex: 0x249ef, readIndex: 123, full: 1 },
        after: { writeIndex: 0, readIndex: 0, full: 1 },
        wrapped: true,
        droppedOldest: true,
      },
    },
  );

  return {
    clientSpawnUpdateFixtures: [spawnUpdateDefault, spawnUpdateExplicit],
    keymapFixtures: {
      sourceRow6: rowSummary(horizontalRow),
      sourceRow7: rowSummary(spaceRow),
      wildcardRows,
      spaceInputSequence: spaceStateSequence,
      releaseForward: rowSummary(releaseRows[0]),
    },
    spaceFixtures: {
      jumpSame: {
        outcome: jumpSame.outcome,
        gates: jumpSame.gates,
        frameHex: jumpSame.frameHex,
        targetUsed: jumpSame.targetUsed,
        slotAfter: jumpSame.slotAfter,
      },
      jumpCross: {
        outcome: jumpCross.outcome,
        gates: jumpCross.gates,
        frameHex: jumpCross.frameHex,
        targetUsed: jumpCross.targetUsed,
        slotAfter: jumpCross.slotAfter,
      },
      jumpUninitialized: {
        outcome: jumpUninitialized.outcome,
        frame: jumpUninitialized.frame,
        frameHex: jumpUninitialized.frameHex,
        timecodeDefined: jumpUninitialized.timecodeDefined,
        frameShape: jumpUninitialized.frameShape,
        sendCall: jumpUninitialized.sendCall,
      },
      earlyRejectOutcomes: earlyRejects.map((entry) => entry.outcome),
      localFlagRejectOutcomes: localFlagRejects,
      jumpInitRejectOutcomes: jumpInitRejects,
    },
    hpFixtures: {
      hpLookup: hpLookupFixtures,
      pureVithp: pureVithpFixtures,
      hpDerivation: hpDerivationFixtures,
    },
    speedFixtures: {
      weightPenalty: weightPenaltyFixtures,
      pcBroadcast: {
        outcome: pcBroadcast.outcome,
        hpPercent: pcBroadcast.hpPercent,
        hpClassIndex: pcBroadcast.hpClassIndex,
        rawStoredBeforeBroadcast: pcBroadcast.rawStoredBeforeBroadcast,
        clampedAfter: pcBroadcast.clampedAfter,
        frameHex: pcBroadcast.frame.toString('hex'),
      },
      pcType16: {
        normalizedType: pcType16.normalizedType,
        hpLookup: pcType16.hpLookup,
        rawAfter: pcType16.rawAfter,
      },
      derivedPc: {
        hpDerivation: derivedPc.hpDerivation,
        rawAfter: derivedPc.rawAfter,
      },
      defaultFullHp: {
        hpDerivation: defaultFullHp.hpDerivation,
        rawAfter: defaultFullHp.rawAfter,
      },
      rawHigh: {
        rawStoredBeforeBroadcast: rawHigh.rawStoredBeforeBroadcast,
        clampedAfter: rawHigh.clampedAfter,
        frameHex: rawHigh.frame.toString('hex'),
      },
      rawLow: {
        rawStoredBeforeBroadcast: rawLow.rawStoredBeforeBroadcast,
        clampedAfter: rawLow.clampedAfter,
        frameHex: rawLow.frame.toString('hex'),
      },
      broadcastSuppression: {
        sendDisabled: sendDisabled.outcome,
        equal: equalSuppressed.outcome,
        sessionMissing: sessionMissing.outcome,
      },
      npcRewrite: {
        outcome: npcRewrite.outcome,
        weightPenalty: npcRewrite.weightPenalty,
        rawStoredBeforeBroadcast: npcRewrite.rawStoredBeforeBroadcast,
        broadcast: npcRewrite.broadcast,
        returnValue: npcRewrite.returnValue,
      },
      hpOutOfBounds: {
        outcome: hpOutOfBounds.outcome,
        index: hpOutOfBounds.hpLookup.index,
        writeOccurred: hpOutOfBounds.writeOccurred,
        broadcast: hpOutOfBounds.broadcast,
      },
    },
    animationFixtures: {
      unit: animationUnit,
      zero: animationZero,
      rounded: animationRounded,
      missingPointers: animationMissingPointers,
      hierarchy: hierarchyFixtures,
      kfTempoConsumerFound: false,
      playbackRateProven: false,
    },
    weightFixtures: {
      thresholdStates,
      thresholdChanges,
      slotPlans: slotPlanFixtures,
      emptySlot,
      filledSlot,
      noContentMode,
    },
    rewriteFixtures: {
      fixedNoAnnounce,
      fixedAnnounce,
      statueAnnounce,
      nonFixedAnnounce,
    },
    protocolFixtures: {
      exactHex: EXACT_PACKET_HEX,
      frames: Object.fromEntries(
        Object.entries(parsedWires).map(([key, value]) => [
          key,
          {
            magic: value.magic,
            declaredLength: value.declaredLength,
            wireLength: value.wireLength,
            opcode: value.opcodeHex,
            timecode: value.timecode,
            payloadHex: value.payloadHex,
          },
        ]),
      ),
      timecode: timecodeFixtures,
      socket: {
        success: socketSuccess,
        otherError: socketOtherError,
        wouldBlock: socketWouldBlock,
        waitBypass: socketWouldBlockWaitBypass,
        full: socketFull,
      },
      queue: {
        null: queueNull,
        advance: queueAdvance,
        reachRead: queueReachRead,
        wasFull: queueWasFull,
        wrap: queueWrap,
        wrapToRead: queueWrapToRead,
        fullWrap: queueFullWrap,
      },
    },
  };
}

const EXPECTED_STATIC_ASSERTIONS = 217;
const EXPECTED_MODEL_ASSERTIONS = 26;
const EXPECTED_TOTAL_ASSERTIONS = 243;

function assertionAreaCounts(assertions) {
  const areas = {};
  for (const assertion of assertions) {
    areas[assertion.area] = (areas[assertion.area] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(areas).sort(([left], [right]) => left.localeCompare(right)),
  );
}

export function verifyE152Evidence({
  serverRoot = defaultServerRoot(),
} = {}) {
  const recorder = createRecorder();
  const staticEvidence = verifySourceStaticEvidence(recorder, { serverRoot });
  const staticSummary = recorder.summary();
  if (
    staticSummary.total !== EXPECTED_STATIC_ASSERTIONS
    || staticSummary.passed !== EXPECTED_STATIC_ASSERTIONS
    || staticSummary.failed !== 0
    || staticSummary.uniqueIds !== EXPECTED_STATIC_ASSERTIONS
  ) {
    throw new Error(
      `E152 static assertion census mismatch: ${JSON.stringify(staticSummary)}`,
    );
  }
  const modelEvidence = verifyE152Models(recorder, {
    staticEvidence,
    serverRoot,
  });
  const summary = recorder.summary();
  if (
    summary.total !== EXPECTED_TOTAL_ASSERTIONS
    || summary.passed !== EXPECTED_TOTAL_ASSERTIONS
    || summary.failed !== 0
    || summary.uniqueIds !== EXPECTED_TOTAL_ASSERTIONS
    || summary.total - staticSummary.total !== EXPECTED_MODEL_ASSERTIONS
  ) {
    throw new Error(
      `E152 total assertion census mismatch: ${JSON.stringify(summary)}`,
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

const SPEED_SERVER_SPAN_SYMBOLS = Object.freeze([
  'get_speedmod_by_itemsweight',
  'DoPlayerItemsWeight',
  'send_PlayerItemsWeight',
  'dec_player_items_weight',
  'update_local_spawn_position',
  'make_spawn_npc',
  'perform_localspawn',
  'inc_dec_player_items_weight',
  'make_spawn_npc_announce',
  'spawn_change_modspeed',
  'get_hp_run_speed_table_value',
  'calc_items_weight_by_slottypeno',
  'calculateMove',
  'DoChangeSpawnSpeed',
  'inc_player_items_weight',
  'summon_pet',
  'do_trade',
  'spawn_cal_pure_vithp_table',
  'get_spawn_class_constant',
  'get_hp_table_value',
  'get_stats_bonus_table_value',
  'get_slot_pointer',
  'find_itembase',
  'find_session_spawnpointer',
  'send_MsgNoArg',
  'is_forbid_map_position',
  'perform_hint_and_syncs',
  'commit_addto_queue',
]);

const ANIMATION_CLIENT_SPAN_IDS = Object.freeze([
  'spawn_update_parser',
  'animation_model_init',
  'animation_model_raise_offset',
  'animation_local_transform',
  'animation_hierarchical_transform',
]);

const INPUT_CLIENT_SPAN_IDS = Object.freeze([
  'keymap_constructor',
  'keymap_keydown_resolver',
  'keymap_keyup_resolver',
  'modifier_mask_decode',
  'mapped_key_state_set',
  'mapped_key_state_clear',
  'space_dispatch_case',
  'space_jump_handler',
  'jump_initializer',
  'jump_emote_frame_builder',
]);

const PROTOCOL_CLIENT_SPAN_IDS = Object.freeze([
  'jump_emote_frame_builder',
  'socket_immediate_send',
  'socket_queue_drain',
  'socket_receive_parser',
  'socket_ring_enqueue',
  'socket_ring_pop',
  'socket_ring_destroy',
]);

const REWRITE_SERVER_SPAN_SYMBOLS = Object.freeze([
  'make_spawn_npc',
  'make_spawn_npc_announce',
  'spawn_change_modspeed',
  'summon_pet',
  'do_direct_effect_summonpet',
]);

const SERVER_ANCHOR_SETS = Object.freeze({
  speed: Object.freeze([
    'hp_get_clamp_hi',
    'hp_get_shift',
    'hp_table_global',
    'spawn_type_pc',
    'spawn_type_npc',
    'spawn_old_clamp',
    'spawn_hp_call',
    'spawn_hp_complement',
    'spawn_hp_class',
    'spawn_raw_store',
    'spawn_broadcast_gate',
    'spawn_compare',
    'spawn_send_frame',
    'weight_str_compare',
    'weight_formula',
    'vithp_class',
    'vithp_formula',
    'slot_empty',
    'slot_contents_gate',
    'slot_discount',
    'move_gates',
    'move_delta',
    'move_call',
    'move_divide20',
    'changespeed_anchors',
    'itemsweight_memcpy',
    'itemsweight_anchors',
    'doemote_anchors',
  ]),
  protocol: Object.freeze([
    'changespeed_anchors',
    'itemsweight_memcpy',
    'itemsweight_anchors',
    'commit_null',
    'commit_ring_limit',
    'timecode_sec_mod',
    'timecode_usec_div',
  ]),
});

const CLIENT_ANCHOR_SETS = Object.freeze({
  update: Object.freeze([
    'spawn_speed_default_100',
    'spawn_speed_write_0xfc',
    'spawn_coordinate_scale_20',
  ]),
  animation: Object.freeze([
    'animation_scale_read',
    'animation_scale_write',
    'animation_raise_offset',
    'hierarchy_alignment_table',
  ]),
  input: Object.freeze([
    'keymap_source_rows_6_7',
    'keymap_runtime_pre_rows_6_7',
    'handler_pressed',
    'handler_selected',
    'handler_local_flags',
    'handler_target_flags',
    'handler_jump_init_call',
    'handler_builder_call',
    'jump_init_range',
    'jump_init_type_gate',
    'jump_init_state_flag',
    'builder_magic_transport',
    'builder_timecode',
    'builder_header_target',
    'builder_send',
  ]),
  protocol: Object.freeze([
    'socket_vtable',
    'send_optional_wait',
    'send_xor_limit',
    'send_import_call',
    'send_wouldblock',
    'send_retry_enqueue',
    'retry_alloc_before_capacity',
    'builder_magic_transport',
    'builder_timecode',
    'builder_header_target',
    'builder_send',
  ]),
});

function selectedServerSpans(staticEvidence, symbols) {
  return staticEvidence.spans.server.filter((entry) =>
    symbols.includes(entry.symbol),
  );
}

function selectedClientSpans(staticEvidence, ids) {
  return staticEvidence.spans.client.filter((entry) =>
    ids.includes(entry.id),
  );
}

function selectedAnchors(anchors, ids) {
  return anchors.filter((entry) => ids.includes(entry.id));
}

function selectedCalls(calls, allowedCallers) {
  return calls.filter((entry) =>
    allowedCallers.includes(entry.callerId ?? entry.callerSymbol),
  );
}

function buildSourceIdentityDocument(evidence) {
  const { staticEvidence } = evidence;
  return {
    schema: DOCUMENT_SCHEMAS.sourceIdentity,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    dependencies: jsonValue(staticEvidence.dependencies),
    client: jsonValue(staticEvidence.client),
    server: jsonValue(staticEvidence.server),
    hpRunSpeed: {
      logicalPath: staticEvidence.hpRunSpeed.logicalPath,
      pin: jsonValue(staticEvidence.hpRunSpeed.pin),
      model: jsonValue(staticEvidence.hpRunSpeed.model),
    },
    spans: jsonValue(staticEvidence.spans),
    anchors: jsonValue(staticEvidence.anchors),
    calls: jsonValue(staticEvidence.calls),
    facts: jsonValue(staticEvidence.facts),
    corrections: jsonValue(staticEvidence.corrections),
    readonlyBoundary: jsonValue(READONLY_BOUNDARY),
  };
}

function buildSpeedContractDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
  return {
    schema: DOCUMENT_SCHEMAS.speedContract,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    facts: jsonValue(staticEvidence.facts.speed),
    hpRunSpeed: {
      logicalPath: staticEvidence.hpRunSpeed.logicalPath,
      pin: jsonValue(staticEvidence.hpRunSpeed.pin),
      model: jsonValue(staticEvidence.hpRunSpeed.model),
      runtimeLayout: jsonValue(staticEvidence.server.elf.hpTableLayout),
    },
    clientSpawnUpdate: {
      span: jsonValue(
        staticEvidence.spans.client.find(
          (entry) => entry.id === 'spawn_update_parser',
        ),
      ),
      constants: jsonValue(staticEvidence.client.constants),
      anchors: selectedAnchors(
        staticEvidence.anchors.client,
        CLIENT_ANCHOR_SETS.update,
      ),
      fixtures: jsonValue(modelEvidence.clientSpawnUpdateFixtures),
    },
    serverSpans: selectedServerSpans(
      staticEvidence,
      SPEED_SERVER_SPAN_SYMBOLS,
    ),
    serverAnchors: selectedAnchors(
      staticEvidence.anchors.server,
      SERVER_ANCHOR_SETS.speed,
    ),
    pureVitHp: {
      classIndex: staticEvidence.facts.speed.pureVitHpClassIndex,
      formula: staticEvidence.facts.speed.pureVitHpTableFormula,
      resultType: staticEvidence.facts.speed.pureVitHpResultType,
      fixtures: jsonValue(modelEvidence.hpFixtures.pureVithp),
    },
    hpFixtures: jsonValue(modelEvidence.hpFixtures),
    speedFixtures: jsonValue(modelEvidence.speedFixtures),
    weightFixtures: jsonValue(modelEvidence.weightFixtures),
    rewriteFixtures: jsonValue(modelEvidence.rewriteFixtures),
    openResiduals: ['E152-R04', 'E152-R05', 'E152-R06', 'E152-R07'],
    boundary:
      '静态公式/顺序与 Node 确定性夹具已闭合；装备/buff 运行态来源、完整 calculateMove 分支与实机速度轨迹仍保持 open。',
  };
}

function buildAnimationRateDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
  return {
    schema: DOCUMENT_SCHEMAS.animationRate,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    facts: jsonValue(staticEvidence.facts.animation),
    clientConstants: jsonValue(staticEvidence.client.constants),
    spans: selectedClientSpans(
      staticEvidence,
      ANIMATION_CLIENT_SPAN_IDS,
    ),
    anchors: selectedAnchors(
      staticEvidence.anchors.client,
      CLIENT_ANCHOR_SETS.animation,
    ),
    fixtures: jsonValue(modelEvidence.animationFixtures),
    boundary: {
      fieldWritesClosed: [
        'u16[spawn+0xfc] -> scale=float32(word)*0.01f',
        'modelRoot+0x5c=fabs(scale) when scale!=0',
        'model+0x1118=scale*old(model+0x1118) when scale!=0',
        'spawn+0x14 += model+0x1118 at raise offset',
        'hierarchy selector=(word[this+0x14]>>10)&7',
      ],
      playbackRateProven: false,
      kfTempoConsumerFound: false,
      residual: 'E152-R01',
      caveat:
        '这些字段只能表述为模型/变换缩放与垂直偏移输入，不能称作已证明的 KF 播放速率或 tempo。',
    },
  };
}

function buildSpaceInputDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
  const inputCallers = INPUT_CLIENT_SPAN_IDS;
  return {
    schema: DOCUMENT_SCHEMAS.spaceInput,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    facts: jsonValue(staticEvidence.facts.space),
    keymap: {
      source: {
        address: staticEvidence.client.keymap.source.address,
        bytes: staticEvidence.client.keymap.source.bytes,
        sha256: staticEvidence.client.keymap.source.sha256,
        rows: jsonValue(staticEvidence.client.keymap.source.rows),
      },
      runtimePre: jsonValue(staticEvidence.client.keymap.runtimePre),
      runtimePost: jsonValue(staticEvidence.client.keymap.runtimePost),
      preRows: jsonValue(staticEvidence.client.keymap.preRows),
      postRows: jsonValue(staticEvidence.client.keymap.postRows),
    },
    spans: selectedClientSpans(staticEvidence, INPUT_CLIENT_SPAN_IDS),
    anchors: selectedAnchors(
      staticEvidence.anchors.client,
      CLIENT_ANCHOR_SETS.input,
    ),
    calls: selectedCalls(staticEvidence.calls.client, inputCallers),
    fixtures: {
      keymap: jsonValue(modelEvidence.keymapFixtures),
      space: jsonValue(modelEvidence.spaceFixtures),
    },
    exactJumpFrameHex: EXACT_PACKET_HEX,
    boundary:
      '键表构造、首匹配、mapped state、Space 0x200b 到 0x00485710、目标选择和跳跃初化门控静态闭合；真实焦点、IME、重复键与消息队列时序保持 E152-R02 open。',
  };
}

function buildProtocolSendDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
  const serverSymbols = [
    'DoChangeSpawnSpeed',
    'DoPlayerItemsWeight',
    'DoEmote',
    'DoUpEmote',
    'send_PlayerItemsWeight',
    'commit_addto_queue',
    'find_session_spawnpointer',
    'make_spawn_npc_announce',
    'spawn_change_modspeed',
    'spawn_cal_pure_vithp_table',
    'get_hp_run_speed_table_value',
    'get_timecode',
  ];
  return {
    schema: DOCUMENT_SCHEMAS.protocolSend,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    facts: jsonValue(staticEvidence.facts.protocol),
    exactPacketHex: EXACT_PACKET_HEX,
    serverSpans: selectedServerSpans(staticEvidence, serverSymbols),
    clientSpans: selectedClientSpans(
      staticEvidence,
      PROTOCOL_CLIENT_SPAN_IDS,
    ),
    serverAnchors: selectedAnchors(
      staticEvidence.anchors.server,
      SERVER_ANCHOR_SETS.protocol,
    ),
    clientAnchors: selectedAnchors(
      staticEvidence.anchors.client,
      CLIENT_ANCHOR_SETS.protocol,
    ),
    calls: {
      server: selectedCalls(staticEvidence.calls.server, serverSymbols),
      client: selectedCalls(
        staticEvidence.calls.client,
        PROTOCOL_CLIENT_SPAN_IDS,
      ),
    },
    fixtures: jsonValue(modelEvidence.protocolFixtures),
    boundary:
      '0x0058/0x00b7/0x801d 的静态构造、512B XOR、WSAEWOULDBLOCK-only enqueue 与服务端队列环绕/满态已建模；在线抓包与饱和/重连时序保持 E152-R03/R08 open。',
  };
}

function buildCallGraphAndCadenceDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
  const rewriteCallerIds = [
    ...REWRITE_SERVER_SPAN_SYMBOLS,
    'spawn_change_modspeed',
    'spawn_cal_pure_vithp_table',
    'commit_addto_queue',
  ];
  return {
    schema: DOCUMENT_SCHEMAS.callGraph,
    schemaVersion: 1,
    workItem: WORK_ITEM,
    issue: ISSUE,
    round: ROUND_INDEX,
    date: ROUND_DATE,
    generatedAt: FIXED_TIMESTAMP,
    status: STATUS,
    staticOnly: true,
    runtimeClaim: false,
    spans: {
      server: jsonValue(staticEvidence.spans.server),
      client: jsonValue(staticEvidence.spans.client),
    },
    calls: {
      server: jsonValue(staticEvidence.calls.server),
      client: jsonValue(staticEvidence.calls.client),
    },
    rewriteOrder: {
      spans: selectedServerSpans(
        staticEvidence,
        REWRITE_SERVER_SPAN_SYMBOLS,
      ),
      fixtures: jsonValue(modelEvidence.rewriteFixtures),
      finding:
        'make_spawn_npc 对 fixed/statue 的 -0x2710 初值会被 make_spawn_npc_announce 的 spawn_change_modspeed(spawn,0) 重算擦除；运行态触发顺序保持 open。',
    },
    cadence: {
      movementTimeUnits: staticEvidence.facts.speed.movementTimeUnits,
      movementForwardCalibration:
        staticEvidence.facts.speed.movementForwardCalibration,
      timecode: staticEvidence.facts.protocol.timecode,
      timecodeFixtures: jsonValue(
        modelEvidence.protocolFixtures.timecode,
      ),
      serverQueue: staticEvidence.facts.protocol.serverQueue,
      serverQueueFixtures: jsonValue(
        modelEvidence.protocolFixtures.queue,
      ),
      clientSocketFixtures: jsonValue(
        modelEvidence.protocolFixtures.socket,
      ),
      rewriteCallCount:
        staticEvidence.calls.server.filter((entry) =>
          rewriteCallerIds.includes(entry.callerSymbol),
        ).length,
    },
    residualIds: ['E152-R03', 'E152-R04', 'E152-R06', 'E152-R08'],
  };
}

function buildResidualAcceptanceDocument() {
  const residuals = jsonValue(RESIDUALS);
  const acceptance = jsonValue(ACCEPTANCE_MATRIX);
  return {
    schema: DOCUMENT_SCHEMAS.residuals,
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
    acceptanceMatrix: acceptance,
    boundary:
      'E152-R01..R10 全部保持 open；静态字节/模型闭环不关闭 KF 播放率、输入运行态、在线发送、完整 calculateMove、纯 VitHp 运行态、重写时序、重量告警运行流、队列生命周期、Web 验收或多端预测残余。',
  };
}

function buildEvidenceDocument(evidence) {
  const { staticEvidence, modelEvidence } = evidence;
  return {
    schema: DOCUMENT_SCHEMAS.evidence,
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
    client: jsonValue(staticEvidence.client),
    server: jsonValue(staticEvidence.server),
    hpRunSpeed: jsonValue(staticEvidence.hpRunSpeed),
    binaryEvidence: {
      spans: jsonValue(staticEvidence.spans),
      anchors: jsonValue(staticEvidence.anchors),
      calls: jsonValue(staticEvidence.calls),
    },
    facts: jsonValue(staticEvidence.facts),
    corrections: jsonValue(staticEvidence.corrections),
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

function createE152Bundle(evidence = verifyE152Evidence()) {
  const contentDocuments = {
    'source-identity.json': buildSourceIdentityDocument(evidence),
    'speed-contract-and-fixtures.json': buildSpeedContractDocument(evidence),
    'animation-rate-boundary.json': buildAnimationRateDocument(evidence),
    'space-input-state-machine.json': buildSpaceInputDocument(evidence),
    'protocol-send-boundary.json': buildProtocolSendDocument(evidence),
    'call-graph-and-cadence.json':
      buildCallGraphAndCadenceDocument(evidence),
    'residual-acceptance-matrix.json':
      buildResidualAcceptanceDocument(),
    'evidence.json': buildEvidenceDocument(evidence),
  };
  const contentBuffers = new Map(
    Object.entries(contentDocuments).map(([name, document]) => [
      name,
      Buffer.from(stableJson(document), 'utf8'),
    ]),
  );
  const roles = {
    'source-identity.json':
      'canonical E152 source pins, PE/ELF identity, keymap, spans, anchors and calls',
    'speed-contract-and-fixtures.json':
      'canonical E152 HP-run-speed, weight, pure-VitHP, rewrite and speed fixtures',
    'animation-rate-boundary.json':
      'canonical E152 speed normalization, transform scale writes, hierarchy selector and playback-rate boundary',
    'space-input-state-machine.json':
      'canonical E152 keymap, mapped key state, Space handler gates and uninitialized-timecode boundary',
    'protocol-send-boundary.json':
      'canonical E152 0x0058/0x00b7/0x801d wires, XOR/WouldBlock socket boundary, queue and timecode cadence',
    'call-graph-and-cadence.json':
      'canonical E152 server/client spans, direct-call graph, rewrite order and cadence fixtures',
    'residual-acceptance-matrix.json':
      'canonical E152-R01..R10 all-open residual and acceptance matrix',
    'evidence.json':
      'canonical E152 binary, model, 243-assertion and verification evidence',
  };
  const staticEvidence = evidence.staticEvidence;
  const manifest = {
    schema: DOCUMENT_SCHEMAS.manifest,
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
      inputs: INPUT_SPECS.length,
      spans: staticEvidence.spans.server.length
        + staticEvidence.spans.client.length,
      serverSpans: staticEvidence.spans.server.length,
      clientSpans: staticEvidence.spans.client.length,
      anchors: staticEvidence.anchors.server.length
        + staticEvidence.anchors.client.length,
      serverAnchors: staticEvidence.anchors.server.length,
      clientAnchors: staticEvidence.anchors.client.length,
      serverCalls: staticEvidence.calls.server.length,
      clientCalls: staticEvidence.calls.client.length,
      directCalls: staticEvidence.calls.server.length
        + staticEvidence.calls.client.length,
      exactPacketFixtures:
        Object.keys(evidence.modelEvidence.protocolFixtures.exactHex).length,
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
      if (!buffer) throw new Error(`E152 bundle missing output: ${name}`);
      return [name, buffer];
    }),
  );
  const bundle = {
    evidence,
    sourceIdentityDocument: contentDocuments['source-identity.json'],
    speedContractDocument: contentDocuments['speed-contract-and-fixtures.json'],
    animationRateDocument: contentDocuments['animation-rate-boundary.json'],
    spaceInputDocument: contentDocuments['space-input-state-machine.json'],
    protocolSendDocument: contentDocuments['protocol-send-boundary.json'],
    callGraphDocument: contentDocuments['call-graph-and-cadence.json'],
    residualsDocument: contentDocuments['residual-acceptance-matrix.json'],
    evidenceDocument: contentDocuments['evidence.json'],
    manifest,
    files: orderedFiles,
  };
  assertE152BundleInvariants(bundle);
  return bundle;
}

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

function assertManifestSelfExclusion(manifest, files = null) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('E152 manifest must be an object');
  }
  if (
    manifest.selfExcluded !== MANIFEST_NAME
    || !hasNoSelfHashFields(manifest)
  ) {
    throw new Error('E152 manifest self-exclusion metadata mismatch');
  }
  assertSame(
    manifest.expectedFiles,
    [...ARTIFACT_NAMES],
    'E152 manifest expectedFiles',
  );
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E152 manifest output keys',
  );
  if (Object.hasOwn(manifest.outputs ?? {}, MANIFEST_NAME)) {
    throw new Error('E152 manifest outputs must exclude manifest.json');
  }
  if (files) {
    const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
    for (const name of CONTENT_ARTIFACT_NAMES) {
      const value = files.get(name);
      const text = Buffer.isBuffer(value)
        ? value.toString('utf8')
        : String(value ?? '');
      if (text.includes(manifestHash)) {
        throw new Error(`${name} embeds the E152 manifest hash`);
      }
    }
  }
}

export function assertE152BundleInvariants(bundle) {
  const { manifest, files, evidence } = bundle;
  if (
    manifest?.schema !== DOCUMENT_SCHEMAS.manifest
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
    throw new Error('E152 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E152 bundle exact file set',
  );
  assertManifestSelfExclusion(manifest, files);
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E152 bundle buffer invalid: ${name}`);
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
    throw new Error('E152 verification assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || bundle.residualsDocument.counts.closed !== 0
  ) {
    throw new Error('E152 residual closure invariant mismatch');
  }
  if (
    bundle.sourceIdentityDocument.schema
      !== DOCUMENT_SCHEMAS.sourceIdentity
    || bundle.speedContractDocument.schema
      !== DOCUMENT_SCHEMAS.speedContract
    || bundle.animationRateDocument.schema
      !== DOCUMENT_SCHEMAS.animationRate
    || bundle.spaceInputDocument.schema
      !== DOCUMENT_SCHEMAS.spaceInput
    || bundle.protocolSendDocument.schema
      !== DOCUMENT_SCHEMAS.protocolSend
    || bundle.callGraphDocument.schema
      !== DOCUMENT_SCHEMAS.callGraph
    || bundle.residualsDocument.schema
      !== DOCUMENT_SCHEMAS.residuals
    || bundle.evidenceDocument.schema
      !== DOCUMENT_SCHEMAS.evidence
    || manifest.schema !== DOCUMENT_SCHEMAS.manifest
  ) {
    throw new Error('E152 artifact schema identity mismatch');
  }
  for (const [name, entry] of Object.entries(manifest.outputs)) {
    const pin = filePin(files.get(name));
    if (
      entry.bytes !== pin.bytes
      || entry.lines !== pin.lines
      || entry.sha256 !== pin.sha256
      || entry.path !== `${OUTPUT_DIRECTORY_RELATIVE}/${name}`
    ) {
      throw new Error(`E152 manifest output pin mismatch: ${name}`);
    }
  }
  if (
    bundle.evidenceDocument.verification.assertionsCount
      !== evidence.verification.assertionsCount
    || !isDeepStrictEqual(
      bundle.evidenceDocument.verification.assertions,
      evidence.verification.assertions,
    )
    || !isDeepStrictEqual(
      bundle.residualsDocument.residuals,
      jsonValue(RESIDUALS),
    )
    || !isDeepStrictEqual(
      bundle.residualsDocument.acceptanceMatrix,
      jsonValue(ACCEPTANCE_MATRIX),
    )
  ) {
    throw new Error('E152 artifact evidence projection mismatch');
  }
  assertSame(
    manifest.inputs.exactIdentities,
    INPUT_SPECS.map((spec) => ({
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    })),
    'E152 manifest input identities',
  );
  return bundle;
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

export function verifyE152OutputArtifacts({
  outputDirectory = defaultOutputDirectory(),
  serverRoot = defaultServerRoot(),
} = {}) {
  const shape = inspectExactDirectory(
    outputDirectory,
    ARTIFACT_NAMES,
    { label: 'output' },
  );
  assertExactDirectoryShape(shape, { label: 'output' });
  const firstPassEvidence = verifyE152Evidence({ serverRoot });
  const firstPassBundle = createE152Bundle(firstPassEvidence);
  readbackBundle(outputDirectory, firstPassBundle);
  const evidence = verifyE152Evidence({ serverRoot });
  const bundle = createE152Bundle(evidence);
  const readback = readbackBundle(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...bundlePublicResult(readback, evidence),
    outputDirectory,
  };
}

export function writeE152Artifacts({
  outputDirectory = defaultOutputDirectory(),
  serverRoot = defaultServerRoot(),
} = {}) {
  const firstEvidence = verifyE152Evidence({ serverRoot });
  const firstBundle = createE152Bundle(firstEvidence);
  writeBundleToDirectory(outputDirectory, firstBundle);
  const firstReadback = readbackBundle(outputDirectory, firstBundle);

  const secondEvidence = verifyE152Evidence({ serverRoot });
  const secondBundle = createE152Bundle(secondEvidence);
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
    '  --verify       verify frozen inputs, 243 static/model assertions, and exact nine-file output',
    '  --write        double-write the exact nine-file E152 set, then byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
    'Environment overrides: GAYAX_E152_OUTPUT_DIR, GAYAX_E152_SERVER_ROOT.',
    '',
  ].join('\n');
}

export async function runCli(
  argv = [],
  {
    outputDirectory = defaultOutputDirectory(),
    serverRoot = defaultServerRoot(),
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
      ? writeE152Artifacts({ outputDirectory, serverRoot })
      : verifyE152OutputArtifacts({ outputDirectory, serverRoot });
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
