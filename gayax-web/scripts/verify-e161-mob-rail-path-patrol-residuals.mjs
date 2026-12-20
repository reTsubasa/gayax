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

export const WORK_ITEM = 'E161';
export const ISSUE = '#146';
export const ROUND_INDEX = 137;
export const ROUND_DATE = '2026-12-19';
export const FIXED_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const STATUS = 'B-partial';

export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e161-mob-rail-path-patrol-residuals';
export const SCRIPT_RELATIVE =
  'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs';
export const TEST_RELATIVE =
  'gayax-web/test/e161-mob-rail-path-patrol-residuals.test.js';
export const REPORT_RELATIVE =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-137-RR-11-E161-怪物rail寻路越界清理与巡逻重生所有权静态闭环.md';

export const OUTPUT_DIRECTORY = path.join(
  projectRoot,
  'output',
  'reverse-e161-mob-rail-path-patrol-residuals',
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
  'gayax-e161-mob-rail-path-patrol-residuals-schema-v1';
export const CONTRACT_DOCUMENT_SCHEMA =
  'gayax-e161-mob-rail-path-patrol-residuals-contract-v1';
export const EVIDENCE_DOCUMENT_SCHEMA =
  'gayax-e161-mob-rail-path-patrol-residuals-evidence-v1';
export const RESIDUALS_DOCUMENT_SCHEMA =
  'gayax-e161-mob-rail-path-patrol-residuals-residuals-v1';
export const MANIFEST_DOCUMENT_SCHEMA =
  'gayax-e161-mob-rail-path-patrol-residuals-manifest-v1';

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
    id: 'e104_contract',
    role: 'frozen-e104-mob-range-contract',
    logicalPath:
      'gayax-web/output/reverse-e104-mob-ranges-navigation/contract.json',
    bytes: 11_382,
    lines: 284,
    sha256:
      'c916d221456d1946e7f3719e1f088e70bc9a1764ca6ee7f62f515cacac3cdae0',
  }),
  Object.freeze({
    id: 'e104_residuals',
    role: 'frozen-e104-mob-range-residuals',
    logicalPath:
      'gayax-web/output/reverse-e104-mob-ranges-navigation/residuals.json',
    bytes: 3_903,
    lines: 72,
    sha256:
      '6d510f23d96562b0f85970b10b684becf0cbacc214ebfb44acf86983fb83cb34',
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
    id: 'e154_script',
    role: 'frozen-e154-verifier',
    logicalPath: 'gayax-web/scripts/verify-e154-mob-ai-state-machine.mjs',
    bytes: 146_761,
    lines: 3_649,
    sha256:
      'dd865c3da344f65d666f4986b7dfc34b8269b79a6c1b153e61b7c33a097c9641',
  }),
  Object.freeze({
    id: 'e154_report',
    role: 'frozen-e154-report',
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-127-RR-11-E154-怪物索敌仇恨LinkMob逃跑与施法模式状态机残余静态闭环.md',
    bytes: 22_604,
    lines: 230,
    sha256:
      'bffd2e72c0781c4e48e73f54f1e05ebe054610053d0a3a7fad7085c1cd091daf',
  }),
  Object.freeze({
    id: 'e110_script',
    role: 'frozen-e110-verifier',
    logicalPath: 'gayax-web/scripts/verify-zone-reconnect-ring-contract.mjs',
    bytes: 125_426,
    lines: 2_971,
    sha256:
      '91e334758374fc2e682971c32859614e5dd1e141ec210297a48e2d8970428a54',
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
  }),
  Object.freeze({
    id: 'patrol_nodes',
    role: 'canonical-patrol-node-archive',
    logicalPath: 'gayax-web/imports/gayax-patrol-nodes.json',
    bytes: 340_605,
    lines: 16_614,
    sha256:
      '5d169385b358a570737026154224a99116ecb56d8d9b698f3aa09c3f7f117efc',
  }),
]);

export const FUNCTION_SPECS = Object.freeze([
  Object.freeze({
    name: 'perform_pathfinding',
    address: 0x08127790,
    size: 96,
    spanSize: 100,
    spanSha256:
      '2db594f0d66c89af30c4ce86983574d65ac881897eb0e9dfc8c5602bb2f77126',
  }),
  Object.freeze({
    name: 'get_path',
    address: 0x08126e08,
    size: 876,
    spanSize: 876,
    spanSha256:
      '4594baa6410d3622c020a0ff3bf67cc2e8b2caaffe5a187c053398340dea3b01',
  }),
  Object.freeze({
    name: 'path_singlequeue_function',
    address: 0x08127174,
    size: 482,
    spanSize: 484,
    spanSha256:
      '828685e7cd7389e24478240269afdb89a85b79c241a869bfc91b3211231c89b3',
  }),
  Object.freeze({
    name: 'path_thread_function',
    address: 0x08127358,
    size: 518,
    spanSize: 520,
    spanSha256:
      '02cb867e432b1f4b9e1d813086f6bd9c71989bc2040823fb74643413620a5db9',
  }),
  Object.freeze({
    name: 'get_path_on_rail',
    address: 0x080a8e74,
    size: 850,
    spanSize: 852,
    spanSha256:
      'bfaafc3ed04a19d0d63331b408a0b873cdbc00a2bd73f74f1fd181d73b1b77aa',
  }),
  Object.freeze({
    name: 'optimize_spawn_path',
    address: 0x080a8c74,
    size: 509,
    spanSize: 512,
    spanSha256:
      'fc5a77a6be8c181d254fc6ef706c917e65847b39bc7a7f08aab8e0d86baf5822',
  }),
  Object.freeze({
    name: 'get_path_on_tmap',
    address: 0x080fc08c,
    size: 1250,
    spanSize: 1252,
    spanSha256:
      '75b9edebd6be5200e13c31cd4906038bae1b60585e0eeb17edd6e0924a9da848',
  }),
  Object.freeze({
    name: 'path_kill_spawn',
    address: 0x08126d48,
    size: 146,
    spanSize: 148,
    spanSha256:
      '1a628ef8bc445c629ba2cc7ac08df1537f03f922b370d0972403d7946559f1e4',
  }),
  Object.freeze({
    name: 'spawn_get_new_goal_point',
    address: 0x080a7674,
    size: 151,
    spanSize: 152,
    spanSha256:
      'f59ec09473ffd9f9be8114c84d43e42de9090e967a6336426b5b680ce433bd3b',
  }),
  Object.freeze({
    name: 'get_next_patrol_node',
    address: 0x080afd50,
    size: 251,
    spanSize: 252,
    spanSha256:
      '0511d89c29660546ac6a176db5d71edb590b2ff67278f1463075fc6873bcd814',
  }),
  Object.freeze({
    name: 'get_prev_patrol_node',
    address: 0x080afc54,
    size: 251,
    spanSize: 252,
    spanSha256:
      'b880a8772a52d413aa0bb2524ae6409748b4a30c75a7f9edcaa8d46fd4eb018c',
  }),
  Object.freeze({
    name: 'get_prev_patrol_wait',
    address: 0x080af8e0,
    size: 235,
    spanSize: 236,
    spanSha256:
      '16d72a767a6222e7fb080543a9a03a0b5da4542b417a9515bd9abf3dcf977399',
  }),
  Object.freeze({
    name: 'get_patrol_path_len',
    address: 0x080af9cc,
    size: 56,
    spanSize: 56,
    spanSha256:
      '4a40003674569f655a96eff106c6200fcf00b2541085ced8e1a69161d4090ad8',
  }),
  Object.freeze({
    name: 'make_spawngroup_respawn',
    address: 0x0808dbb8,
    size: 163,
    spanSize: 164,
    spanSha256:
      '7e3b5ccd6b96fae8344ebb466c3ae52c88786a922414ae7a845a2f7d9f6b9337',
  }),
  Object.freeze({
    name: 'tick_spawngroup_repop_check',
    address: 0x08061db4,
    size: 302,
    spanSize: 304,
    spanSha256:
      'e9a5776c1cc66929b31a928089d5a38d6e10520d79bcea35e337d06fe8f5c3b9',
  }),
  Object.freeze({
    name: 'get_closest_point',
    address: 0x080a96b8,
    size: 435,
    spanSize: 436,
    spanSha256:
      'fde98b9419f037ca159e177458fcad9ac379c792775a33cac2739e07870275ef',
  }),
  Object.freeze({
    name: 'get_closest_edge',
    address: 0x080a986c,
    size: 502,
    spanSize: 504,
    spanSha256:
      'a9da5038dbd327b61f9f76a5162e3be4ee53e332de88804c1dc6576f624e4c63',
  }),
  Object.freeze({
    name: 'init_path_finding',
    address: 0x080aa838,
    size: 40,
    spanSize: 40,
    spanSha256:
      'c39725bcf678c50bb40f06612ffdbca3a8e9b5d5b3810161ae1d884401491efe',
  }),
  Object.freeze({
    name: 'term_path_finding',
    address: 0x080aa860,
    size: 163,
    spanSize: 164,
    spanSha256:
      'e371aa113e3c181b39250771eea7701fd8818fd2d77f14fa2dc421b70859290c',
  }),
  Object.freeze({
    name: 'add_temp_node',
    address: 0x080a91c8,
    size: 599,
    spanSize: 600,
    spanSha256:
      'db84afc0a2575eae6a1e475f9cfde047dfbc86ba8de84852237b9703aeadccdf',
  }),
  Object.freeze({
    name: 'find_path',
    address: 0x080aa904,
    size: 197,
    spanSize: 200,
    spanSha256:
      '481d45e205dd32c46598e6c7c312f46ac1b0f49e60377b424e68681f253b1036',
  }),
  Object.freeze({
    name: 'addto_path_queue',
    address: 0x0812768c,
    size: 239,
    spanSize: 240,
    spanSha256:
      '410280d5ac6faddf462e80daf033d35d5de6d93c52068595d24b660e06509ffe',
  }),
  Object.freeze({
    name: 'delfrom_path_queue',
    address: 0x081275b4,
    size: 215,
    spanSize: 216,
    spanSha256:
      '1dda30922535ebecca3c8e59643547fbf755a27c3b40280809c4d42ed3bbcc76',
  }),
  Object.freeze({
    name: 'count_path_queue',
    address: 0x0812777c,
    size: 17,
    spanSize: 20,
    spanSha256:
      'db42ee3606981717e6bd0cb17fe81b6fc4fb789a9eac12379d1bd9013d112b19',
  }),
  Object.freeze({
    name: 'has_patrol_path',
    address: 0x080afa04,
    size: 31,
    spanSize: 32,
    spanSha256:
      '1d028bbaa3718e0cc712f16aa93870534acb9d0bf1377669118c356da2a4f9e6',
  }),
  Object.freeze({
    name: 'get_spawn_distance_pos2',
    address: 0x080a74b4,
    size: 57,
    spanSize: 60,
    spanSha256:
      'f038a4cf224355ad91c75e7cf0eeba3a3e537fb8486d004d38517bba5e16dcf4',
  }),
  Object.freeze({
    name: 'read_spawngroup_table',
    address: 0x08056d4c,
    size: 1502,
    spanSize: 1504,
    spanSha256:
      '69ce6e4148944f0dcc66c42987aee891b241e917d83bbf541d14c922e7144b1a',
  }),
  Object.freeze({
    name: 'interpret_and_execute_eventeffect',
    address: 0x080639ec,
    size: 1147,
    spanSize: 1148,
    spanSha256:
      '35db559b755afc4c139e5465c0b9fb8a32492b2d88c3d591adc763ddf929e32c',
  }),
  Object.freeze({
    name: 'tick_update',
    address: 0x08062868,
    size: 1350,
    spanSize: 1352,
    spanSha256:
      'ba298e285166ce3a0975123ad7af21952e37b440cceb7fcc0d04190e4773e02c',
  }),
  Object.freeze({
    name: 'heartbeat',
    address: 0x080632b0,
    size: 419,
    spanSize: 420,
    spanSha256:
      '9890d98523ecbc27c76997b7914bafc0c1fea168b8ab9e687d5fdd461d16a481',
  }),
  Object.freeze({
    name: 'init_path_queue',
    address: 0x08127560,
    size: 36,
    spanSize: 36,
    spanSha256:
      '8aa55ccff29c91843f1a87626ff7182ddfe3cbae437df02815954b87154daf96',
  }),
  Object.freeze({
    name: 'is_path_queue_empty',
    address: 0x08127584,
    size: 47,
    spanSize: 48,
    spanSha256:
      '717f67bdcf41b327597ebc3bdd526732c7d31443d55eefb56bd76317ebc1a8a7',
  }),
  Object.freeze({
    name: 'update_spawn_position_idle',
    address: 0x080a77b8,
    size: 939,
    spanSize: 940,
    spanSha256:
      '28b62547991fea55a45e1463a67b1ea6cf2fcaa2c1c7dbb93bf942e4dcdfd49d',
  }),
  Object.freeze({
    name: 'is_valid_eventeffect_type',
    address: 0x08063954,
    size: 151,
    spanSize: 152,
    spanSha256:
      '5524b8bbf99c81cb2ef7a45cff8fe0d651b3d8751646825f768bf67cbd3b946e',
  }),
  Object.freeze({
    name: 'free_all_objects',
    address: 0x08063594,
    size: 940,
    spanSize: 940,
    spanSha256:
      '5f8776027a8dbe1327b2be235d12a654c81fcab3db45319c977f8f1725e01f66',
  }),
]);

export const CONSTANT_SPECS = Object.freeze([
  Object.freeze({
    id: 'patrol_wait_distance_prev',
    address: 0x0814fc80,
    type: 'f32',
    bytesHex: '0024f441',
    value: 30.517578125,
  }),
  Object.freeze({
    id: 'patrol_arrival_distance',
    address: 0x0814ee7c,
    type: 'f32',
    bytesHex: '0024f441',
    value: 30.517578125,
  }),
  Object.freeze({
    id: 'cached_path_reuse_distance',
    address: 0x08162fa4,
    type: 'f32',
    bytesHex: '00006143',
    value: 225,
  }),
  Object.freeze({
    id: 'closest_edge_cutoff',
    address: 0x0814ef00,
    type: 'f32',
    bytesHex: '00006143',
    value: 225,
  }),
  Object.freeze({
    id: 'tmap_coordinate_scale',
    address: 0x08159d30,
    type: 'f32',
    bytesHex: '00007a40',
    value: 3.90625,
  }),
]);

export const SECTION_SPECS = Object.freeze([
  ['text', '.text', 1, 0x0804a250, 8784, 1_004_384, '37b1797a06fb8c1fb2583896cbb94b30ad6b8efe806d1dd0d3130111e38b2e2f'],
  ['rodata', '.rodata', 1, 0x0813f5e0, 1_013_216, 159_490, 'b8f1acfe535d605288380728e2659b4a8d6f2af6f8fd902b2f855a0db03c1ca7'],
  ['data', '.data', 1, 0x08167000, 1_175_552, 77_472, '76137eb6ffe1dd7b13c6788040d32239533cfbf4eeecbde71139010e674f80cd'],
  ['dynamic', '.dynamic', 6, 0x08179ea4, 1_253_028, 224, 'd54f760d55ded12e4ec970f5f157ed03ed6929630dd2869c5421ab7432dccd2b'],
  ['dynsym', '.dynsym', 11, 0x08048588, 1416, 2352, '5ebe1a50dd99a05c9d4ad68beee534954d412ab8cef290c814b073f25e65b214'],
  ['dynstr', '.dynstr', 3, 0x08048eb8, 3768, 1258, '0c2205fd8d0fdb733a467d3b7f878bf62398c71ab227402924e39013c0141850'],
  ['symtab', '.symtab', 2, 0, 3_247_312, 61_792, '069571b229df377700c34335316db2f0cf966cd39041be04a120c5d79600f66c'],
  ['strtab', '.strtab', 3, 0, 3_309_104, 71_719, 'd4834d9f393994565710adbd71d179bd62a9825a17e6e6bf192f7ee006119891'],
  ['got', '.got', 1, 0x08179f94, 1_253_268, 556, 'd8b0bcc4909db94db40aaba1b80b9768172de46278e57f70e50573fdd13c0d10'],
  ['plt', '.plt', 1, 0x080499e0, 6624, 2160, '27e1bf46ddd419127e6a753ca333ffa47a2636ef8a8dd8980f9362a9713625bc'],
].map(([id, name, type, address, offset, size, sha256]) =>
  Object.freeze({ id, name, type, address, offset, size, sha256 }),
));

export const BYTE_ANCHORS = Object.freeze([
  ['get_path_on_rail.offset_b48_zero', '080a8e85', '66c780480b00000000'],
  ['get_path_on_rail.shortcut_node0_single', '080a8f21', '66c780460b00000100'],
  ['get_path_on_rail.edge_match_three_nodes', '080a8fed', '66c780460b00000300'],
  ['get_path_on_rail.find_path_fallback_single', '080a907d', '66c780460b00000100'],
  ['get_path_on_rail.find_path_start_clear', '080a909b', '66c780460b00000000'],
  ['get_path_on_rail.find_path_bound_199', '080a90a7', '6681b8460b0000c700'],
  ['get_path_on_rail.find_path_node_index_inc', '080a914d', '66ff80460b0000'],
  ['get_path_on_rail.find_path_node_index_store_inc', '080a9198', '66ff83460b0000'],
  ['optimize_spawn_path.return_if_single', '080a8c84', '6683b8460b000001'],
  ['optimize_spawn_path.return_if_above_199', '080a8c91', '6681b8460b0000c700'],
  ['optimize_spawn_path.collapse_to_two', '080a8e33', '66c780460b00000200'],
  ['optimize_spawn_path.collapse_to_one', '080a8e57', '66c780460b00000100'],
  ['get_path_on_tmap.b48_zero', '080fc09e', '66c780480b00000000'],
  ['get_path_on_tmap.boundary_failure_single', '080fc26d', '66c780460b00000100'],
  ['get_path_on_tmap.direct_path_single', '080fc2f1', '66c780460b00000100'],
  ['get_path_on_tmap.no_path_clear', '080fc35d', '66c782460b00000000'],
  ['get_path_on_tmap.failure_clear', '080fc3eb', '66c780460b00000000'],
  ['get_path_on_tmap.path_index_inc', '080fc40f', '66ff80460b0000'],
  ['get_path_on_tmap.path_index_bound_200', '080fc543', '6681b8460b0000c800'],
  ['get_path_on_tmap.path_index_limit_write', '080fc551', '66c780460b0000c800'],
  ['get_path.throttle_buffer_mark', '0812701a', 'c6804d0b000001'],
  ['get_path.queue_full_mark', '0812707b', 'c6804d0b000002'],
  ['get_path.queue_limit_4999', '08127029', '817db887130000'],
  ['path_singlequeue.local_limit_49', '08127188', '66837df231'],
  ['path_singlequeue.queue_drain_limit_4000', '08127194', '3da00f0000'],
  ['path_singlequeue.solved_mark', '0812725f', 'c6804d0b000002'],
  ['path_thread.global_stop_gate', '08127364', '833d7873160800'],
  ['path_thread.usleep_100ms', '08127385', '68a0860100'],
  ['path_thread.mutex_lock_mu_f_path', '0812744d', '68c063db1f'],
  ['path_thread.solved_mark', '0812745d', 'c6804d0b000002'],
  ['path_thread.mutex_unlock_mu_f_path', '08127467', '68c063db1f'],
  ['path_queue.init_struct_size', '0812756e', '68b0860100'],
  ['path_queue.init_struct_base', '08127575', '680064db1f'],
  ['path_queue.add_mutex_ptr', '0812769a', '68d863db1f'],
  ['path_queue.del_mutex_ptr', '081275c2', '68d863db1f'],
  ['path_queue.count_global', '08127784', 'a10c64db1f'],
  ['spawn_goal.patrol_direction_flag', '080a76a8', '80b84c0b000000'],
  ['patrol_next.index_inc', '080afd5f', '66ff804a0b0000'],
  ['patrol_next.forward_flag', '080afd9e', 'c6804c0b000001'],
  ['patrol_prev.index_dec', '080afc63', '66ff884a0b0000'],
  ['patrol_prev.backward_flag', '080afca2', 'c6804c0b000000'],
  ['patrol_wait.index_load', '080af92f', '0fb7804a0b0000'],
  ['spawngroup.reader_stride_offset_zero', '08057300', 'c744103c00000000'],
  ['spawngroup.repop_skip_if_active2c', '08061dec', '6683'],
  ['spawngroup.repop_skip_if_block3c', '08061e2e', '83783c00'],
  ['spawngroup.repop_interval_compare', '08061e22', '3b5028'],
  ['eventeffect.type12_compare', '08063d93', '6683380c'],
  ['eventeffect.type12_set_group3c', '08063ddc', 'c7403c01000000'],
  ['eventeffect.type13_compare', '08063def', '6683380d'],
  ['eventeffect.type13_clear_group3c', '08063e38', 'c7403c00000000'],
  ['eventeffect.clear_event_memory', '08063e52', 'e881130000'],
  ['queue.free_objects_destroy_queue_mutex', '08063921', '68d863db1f'],
  ['queue.free_objects_destroy_path_mutex', '08063931', '68c063db1f'],
].map(([id, address, bytesHex]) =>
  Object.freeze({ id, address, bytesHex }),
));

function callEdge(source, site, target, targetName) {
  return Object.freeze({ source, site, target, targetName });
}

export const DIRECT_CALL_EDGES = Object.freeze([
  callEdge('heartbeat', '080632e6', '08127790', 'perform_pathfinding'),
  callEdge('heartbeat', '080632f4', '0809218c', 'perform_idlenpc'),
  callEdge('heartbeat', '080633ba', '08062868', 'tick_update'),
  callEdge('game_loop', '0805f8f4', '080632b0', 'heartbeat'),
  callEdge('old_game_loop', '0805fc77', '080632b0', 'heartbeat'),
  callEdge('old_game_loop', '0806038c', '080632b0', 'heartbeat'),

  callEdge('perform_pathfinding', '0812779b', '0812777c', 'count_path_queue'),
  callEdge('perform_pathfinding', '081277a6', '080650e4', 'get_timecode'),
  callEdge('perform_pathfinding', '081277b1', '08127174', 'path_singlequeue_function'),
  callEdge('perform_pathfinding', '081277b6', '080650e4', 'get_timecode'),
  callEdge('perform_idlenpc', '080924f2', '080a77b8', 'update_spawn_position_idle'),
  callEdge('update_spawn_position_idle', '080a786c', '080af8e0', 'get_prev_patrol_wait'),
  callEdge('update_spawn_position_idle', '080a7934', '080a74b4', 'get_spawn_distance_pos2'),
  callEdge('update_spawn_position_idle', '080a79df', '080afa04', 'has_patrol_path'),
  callEdge('update_spawn_position_idle', '080a7a41', '080a7674', 'spawn_get_new_goal_point'),
  callEdge('update_spawn_position_idle', '080a7ada', '080a74f0', 'begin_walk_to_goal_new'),
  callEdge('get_prev_patrol_wait', '080af91c', '08064f94', 'number'),
  callEdge('get_prev_patrol_wait', '080af986', '080a74b4', 'get_spawn_distance_pos2'),

  callEdge('get_path', '08126e15', '080650e4', 'get_timecode'),
  callEdge('get_path', '08126ea8', '08049f90', 'sqrt@@GLIBC_2.0'),
  callEdge('get_path', '08127021', '0812777c', 'count_path_queue'),
  callEdge('get_path', '08127055', '0812768c', 'addto_path_queue'),
  callEdge('get_path', '0812706d', '080a8e74', 'get_path_on_rail'),
  callEdge('get_path', '08127082', '080650e4', 'get_timecode'),
  callEdge('get_path', '081270fe', '08063940', 'get_current_pulse'),
  callEdge('begin_walk_to_goal_new', '080a7572', '08126e08', 'get_path'),
  callEdge('begin_walk_to_goal', '080a7c52', '08126e08', 'get_path'),
  callEdge('chase_enemy', '080c0240', '08126e08', 'get_path'),
  callEdge('flee_enemy', '080c173d', '08126e08', 'get_path'),

  callEdge('path_singlequeue_function', '0812718f', '0812777c', 'count_path_queue'),
  callEdge('path_singlequeue_function', '081271a0', '081275b4', 'delfrom_path_queue'),
  callEdge('path_singlequeue_function', '081271bc', '08088454', 'find_spawn'),
  callEdge('path_singlequeue_function', '08127230', '080650e4', 'get_timecode'),
  callEdge('path_singlequeue_function', '0812724b', '080a8e74', 'get_path_on_rail'),
  callEdge('path_singlequeue_function', '08127266', '080650e4', 'get_timecode'),
  callEdge('path_singlequeue_function', '081272df', '08063940', 'get_current_pulse'),
  callEdge('path_thread_function', '08127374', '081275b4', 'delfrom_path_queue'),
  callEdge('path_thread_function', '0812738a', '08049a10', 'usleep@@GLIBC_2.0'),
  callEdge('path_thread_function', '0812739c', '08088454', 'find_spawn'),
  callEdge('path_thread_function', '08127424', '080650e4', 'get_timecode'),
  callEdge('path_thread_function', '0812743f', '080a8e74', 'get_path_on_rail'),
  callEdge('path_thread_function', '08127452', '08049dd0', 'pthread_mutex_lock@@GLIBC_2.0'),
  callEdge('path_thread_function', '0812746c', '0804a180', 'pthread_mutex_unlock@@GLIBC_2.0'),
  callEdge('path_thread_function', '08127474', '080650e4', 'get_timecode'),
  callEdge('path_thread_function', '081274f0', '08063940', 'get_current_pulse'),

  callEdge('get_path_on_rail', '080a8e8e', '080aa838', 'init_path_finding'),
  callEdge('get_path_on_rail', '080a8ec6', '080a986c', 'get_closest_edge'),
  callEdge('get_path_on_rail', '080a8ef4', '080fc08c', 'get_path_on_tmap'),
  callEdge('get_path_on_rail', '080a8f2a', '080aa860', 'term_path_finding'),
  callEdge('get_path_on_rail', '080a8f4a', '080a986c', 'get_closest_edge'),
  callEdge('get_path_on_rail', '080a8f66', '080fc08c', 'get_path_on_tmap'),
  callEdge('get_path_on_rail', '080a8ff6', '080aa860', 'term_path_finding'),
  callEdge('get_path_on_rail', '080a9001', '080a8c74', 'optimize_spawn_path'),
  callEdge('get_path_on_rail', '080a9021', '080a91c8', 'add_temp_node'),
  callEdge('get_path_on_rail', '080a903b', '080a91c8', 'add_temp_node'),
  callEdge('get_path_on_rail', '080a9051', '080aa904', 'find_path'),
  callEdge('get_path_on_rail', '080a9086', '080aa860', 'term_path_finding'),
  callEdge('get_path_on_rail', '080a919f', '080aa860', 'term_path_finding'),
  callEdge('get_path_on_rail', '080a91aa', '080a8c74', 'optimize_spawn_path'),
  callEdge('optimize_spawn_path', '080a8d50', '080a96b8', 'get_closest_point'),

  callEdge('get_path_on_tmap', '080fc0a7', '080fc570', 'ti_init_path_finding'),
  callEdge('get_path_on_tmap', '080fc276', '080fc598', 'ti_term_path_finding'),
  callEdge('get_path_on_tmap', '080fc281', '08126d48', 'path_kill_spawn'),
  callEdge('get_path_on_tmap', '080fc2b6', '080fbe0c', 'has_direct_path'),
  callEdge('get_path_on_tmap', '080fc310', '080fc690', 'ti_find_path'),
  callEdge('get_path_on_tmap', '080fc346', '080b441c', 'spawn_clear_moving'),
  callEdge('get_path_on_tmap', '080fc3b9', '080b44c4', 'spawn_set_dirty_vector'),
  callEdge('get_path_on_tmap', '080fc3d8', '080fc598', 'ti_term_path_finding'),
  callEdge('get_path_on_tmap', '080fc504', '080fa7e8', 'get_zPos_on_map_position'),
  callEdge('get_path_on_tmap', '080fc55a', '080fc598', 'ti_term_path_finding'),
  callEdge('path_kill_spawn', '08126d74', '0812d3fc', 'master_order_debuffcharm_pet'),
  callEdge('path_kill_spawn', '08126d8b', '0812d4d8', 'owner_order_despawn_pet'),
  callEdge('path_kill_spawn', '08126d99', '0808dfcc', 'send_zone_despawn_to_visible'),
  callEdge('path_kill_spawn', '08126dab', '08077888', 'session_clear_vis_dirty'),
  callEdge('path_kill_spawn', '08126dd0', '081131cc', 'spawn_despawn_event'),

  callEdge('spawn_get_new_goal_point', '080a7697', '080afa04', 'has_patrol_path'),
  callEdge('spawn_get_new_goal_point', '080a76b7', '080afc54', 'get_prev_patrol_node'),
  callEdge('spawn_get_new_goal_point', '080a76ca', '080afd50', 'get_next_patrol_node'),
  callEdge('spawn_get_new_goal_point', '080a76ef', '080a8830', 'spawn_generate_randomwalk_goal'),
  callEdge('get_next_patrol_node', '080afdab', '080afc54', 'get_prev_patrol_node'),
  callEdge('get_prev_patrol_node', '080afcaf', '080afd50', 'get_next_patrol_node'),
  callEdge('has_patrol_path', '080afa15', '080af9cc', 'get_patrol_path_len'),

  callEdge('read_zone_data', '0804bfa0', '08056d4c', 'read_spawngroup_table'),
  callEdge('read_spawngroup_table', '08057263', '080afe4c', 'count_patrol_path'),
  callEdge('read_spawngroup_table', '080572d8', '080aff48', 'read_patrol_path'),
  callEdge('read_spawngroup_table', '08056d97', '081355cc', 'mysql_query'),
  callEdge('read_spawngroup_table', '0805731a', '08135860', 'mysql_free_result'),

  callEdge('interpret_and_execute_eventeffect', '08063a08', '08063954', 'is_valid_eventeffect_type'),
  callEdge('interpret_and_execute_eventeffect', '08063b06', '080883cc', 'spawngroup_id2idx'),
  callEdge('interpret_and_execute_eventeffect', '08063b60', '0808f5b4', 'despawn_npc_spawngroupid'),
  callEdge('interpret_and_execute_eventeffect', '08063b8a', '0808848c', 'find_spawn_with_spawngroup_id'),
  callEdge('interpret_and_execute_eventeffect', '08063ba1', '0808c774', 'despawn_object_announce'),
  callEdge('interpret_and_execute_eventeffect', '08063cfe', '0808f550', 'find_spawn_object_spgid'),
  callEdge('interpret_and_execute_eventeffect', '08063d4e', '0808f550', 'find_spawn_object_spgid'),
  callEdge('interpret_and_execute_eventeffect', '08063e52', '080651d8', 'lmemset'),
  callEdge('tick_update', '08062896', '08061db4', 'tick_spawngroup_repop_check'),
  callEdge('tick_update', '08062cec', '0808c6bc', 'decay_dropitem_announce'),
  callEdge('tick_update', '08062d34', '0808c718', 'decay_dropmoney_announce'),
  callEdge('tick_update', '08062d95', '080639ec', 'interpret_and_execute_eventeffect'),

  callEdge('tick_spawngroup_repop_check', '08061e00', '080604d8', 'isEvent'),
  callEdge('tick_spawngroup_repop_check', '08061e54', '0808b740', 'spawn_npc_in_group'),
  callEdge('tick_spawngroup_repop_check', '08061e6f', '0808bb4c', 'spawn_item_in_group'),
  callEdge('tick_spawngroup_repop_check', '08061e8b', '0808bc9c', 'spawn_object_in_group'),
  callEdge('tick_spawngroup_repop_check', '08061ea7', '0808c0ac', 'spawn_money_in_group'),
  callEdge('tick_spawngroup_repop_check', '08061ec5', '08116f28', 'spawn_linkmob_in_group'),
  callEdge('decay_dropitem_announce', '0808c6f0', '0808dbb8', 'make_spawngroup_respawn'),
  callEdge('decay_dropmoney_announce', '0808c74c', '0808dbb8', 'make_spawngroup_respawn'),
  callEdge('PickItem_ground', '080ccdb7', '0808dbb8', 'make_spawngroup_respawn'),
  callEdge('pick_ground_money', '08101865', '0808dbb8', 'make_spawngroup_respawn'),

  callEdge('addto_path_queue', '0812769f', '08049dd0', 'pthread_mutex_lock@@GLIBC_2.0'),
  callEdge('addto_path_queue', '081276c5', '08065150', 'lmemcpy'),
  callEdge('addto_path_queue', '0812776c', '0804a180', 'pthread_mutex_unlock@@GLIBC_2.0'),
  callEdge('delfrom_path_queue', '081275c7', '08049dd0', 'pthread_mutex_lock@@GLIBC_2.0'),
  callEdge('delfrom_path_queue', '081275ed', '0804a180', 'pthread_mutex_unlock@@GLIBC_2.0'),
  callEdge('delfrom_path_queue', '0812767c', '0804a180', 'pthread_mutex_unlock@@GLIBC_2.0'),
  callEdge('free_all_objects', '08063926', '08049d00', 'pthread_mutex_destroy@@GLIBC_2.0'),
  callEdge('free_all_objects', '08063936', '08049d00', 'pthread_mutex_destroy@@GLIBC_2.0'),
]);

const inboundSite = (source, site) => Object.freeze({ source, site });

export const INBOUND_CALL_SPECS = Object.freeze([
  ['perform_pathfinding', [inboundSite('heartbeat', '080632e6')]],
  ['path_singlequeue_function', [inboundSite('perform_pathfinding', '081277b1')]],
  ['path_thread_function', []],
  ['init_path_queue', []],
  ['is_path_queue_empty', []],
  ['get_path', [
    inboundSite('begin_walk_to_goal_new', '080a7572'),
    inboundSite('begin_walk_to_goal', '080a7c52'),
    inboundSite('chase_enemy', '080c0240'),
    inboundSite('flee_enemy', '080c173d'),
  ]],
  ['get_path_on_rail', [
    inboundSite('get_path', '0812706d'),
    inboundSite('path_singlequeue_function', '0812724b'),
    inboundSite('path_thread_function', '0812743f'),
  ]],
  ['optimize_spawn_path', [
    inboundSite('get_path_on_rail', '080a9001'),
    inboundSite('get_path_on_rail', '080a91aa'),
  ]],
  ['get_path_on_tmap', [
    inboundSite('get_path_on_rail', '080a8ef4'),
    inboundSite('get_path_on_rail', '080a8f66'),
  ]],
  ['path_kill_spawn', [inboundSite('get_path_on_tmap', '080fc281')]],
  ['spawn_get_new_goal_point', [inboundSite('update_spawn_position_idle', '080a7a41')]],
  ['get_prev_patrol_wait', [inboundSite('update_spawn_position_idle', '080a786c')]],
  ['tick_spawngroup_repop_check', [inboundSite('tick_update', '08062896')]],
  ['interpret_and_execute_eventeffect', [inboundSite('tick_update', '08062d95')]],
  ['read_spawngroup_table', [inboundSite('read_zone_data', '0804bfa0')]],
  ['tick_update', [inboundSite('heartbeat', '080633ba')]],
  ['heartbeat', [
    inboundSite('game_loop', '0805f8f4'),
    inboundSite('old_game_loop', '0805fc77'),
    inboundSite('old_game_loop', '0806038c'),
  ]],
].map(([targetName, sites]) => Object.freeze({ targetName, sites: Object.freeze(sites) })));

export const GROUP3C_CENSUS_SPEC = Object.freeze({
  textFunctionCount: 2982,
  instructionCount: 301102,
  displacedIndex3cTotal: 234,
  displacedIndex3cFunctionCount: 120,
  groupHits: Object.freeze([
    Object.freeze({
      function: 'read_spawngroup_table',
      va: '0x08057300',
      bytes: 'c744103c00000000',
    }),
    Object.freeze({
      function: 'tick_spawngroup_repop_check',
      va: '0x08061e2e',
      bytes: '83783c00',
    }),
    Object.freeze({
      function: 'interpret_and_execute_eventeffect',
      va: '0x08063ddc',
      bytes: 'c7403c01000000',
    }),
    Object.freeze({
      function: 'interpret_and_execute_eventeffect',
      va: '0x08063e38',
      bytes: 'c7403c00000000',
    }),
  ]),
  otherHitCount: 230,
  otherFunctionCount: 117,
  orderedHash: '74ad40f7042334090d682b5f55da3067cf34f96155da2d75823ccf4a1c60f1e7',
  otherHash: '89f074e24a68b75348fda42b1169612420d5b36232055e787b4a86d8c7822737',
});

export const RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'E161-R01',
    status: 'open',
    title: 'rail 真实几何与动态 tinfo/forbid/water 轨迹',
    scope:
      'closest-edge/closest-point 的真实坐标关系、rail 边拓扑、tinfo 动态更新、forbid/water 与寻路实跑轨迹尚未由运行态采集。',
  }),
  Object.freeze({
    id: 'E161-R02',
    status: 'open',
    title: '队列与 worker 运行态并发/锁竞争/despawn 竞态',
    scope:
      '5000 槽环、锁竞争、满队列直接 rail fallback、spawn despawn 与排队条目竞态，以及 canonical ELF 中无静态启动者的 path_thread_function 是否由其他入口启动。',
  }),
  Object.freeze({
    id: 'E161-R03',
    status: 'open',
    title: 'event 12/13 与 group+0x3c 真实时序',
    scope:
      '启动装载后、事件激活/关闭、重复事件、跨 zone 重载和 tick_update 顺序对 group+0x3c 与重生门控的真实时序影响。',
  }),
  Object.freeze({
    id: 'E161-R04',
    status: 'open',
    title: '巡逻端点反转的运行态与客户端同步',
    scope:
      'uint16/short 端点回弹导致端点重复的实跑表现、巡逻节点热重载、等待值与朝向/移动封包同步。',
  }),
  Object.freeze({
    id: 'E161-R05',
    status: 'open',
    title: 'x87 边界语义与 80-bit 中间精度',
    scope:
      '225、30.517578125 与 near-integer 比较的 NaN/unordered、rounding mode、FILD/FCOMIP 状态位及 80-bit 舍入差异未做运行态验证。',
  }),
  Object.freeze({
    id: 'E161-R06',
    status: 'open',
    title: '动态状态位与生命周期耦合',
    scope:
      'spawn+b44/b46/b48/b4a/b4c/b4d、spawn+0x170/0x174、linkmob 与宠物归属在真实生命周期中的并发写和清理顺序尚未闭环。',
  }),
  Object.freeze({
    id: 'E161-R07',
    status: 'open',
    title: 'Web 接入与运行态行为差分',
    scope:
      '本轮只冻结原版静态控制流，不修改 Web 产品源码；后续接入需逐项比对节流、队列、rail、巡逻与重生行为。',
  }),
  Object.freeze({
    id: 'E161-R08',
    status: 'open',
    title: '运行态与 1:1 等价声明边界',
    scope:
      '静态字节、调用边和确定性模型不能证明 canonical 服务端实际运行路径、性能、并发结果或完整 1:1 复刻。',
  }),
]);

export const READONLY_BOUNDARY = Object.freeze({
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
    '仅新增 E161 verifier、测试、五份确定性 JSON 与本轮报告；只读分析本地 canonical ELF 与冻结前序证据，不修改 Web 产品源码、共享路线图/记分卡/版本/DB 或 Git。',
});

const ELF_BASE = 0x0804_8000;
const TEXT_START = 0x0804_a250;
const TEXT_END = 0x0813_f5b0;

const PREFIX_BYTES = new Set([
  0x26,
  0x2e,
  0x36,
  0x3e,
  0x64,
  0x65,
  0x66,
  0x67,
  0xf0,
  0xf2,
  0xf3,
]);

const REGISTERS_32 = Object.freeze([
  'eax',
  'ecx',
  'edx',
  'ebx',
  'esp',
  'ebp',
  'esi',
  'edi',
]);
const REGISTERS_16 = Object.freeze([
  'ax',
  'cx',
  'dx',
  'bx',
  'sp',
  'bp',
  'si',
  'di',
]);
const REGISTERS_8 = Object.freeze([
  'al',
  'cl',
  'dl',
  'bl',
  'ah',
  'ch',
  'dh',
  'bh',
]);

const SIMPLE_OPCODES = new Map([
  [0x60, 'pusha'],
  [0x61, 'popa'],
  [0x90, 'nop'],
  [0x91, 'xchg eax,ecx'],
  [0x92, 'xchg eax,edx'],
  [0x93, 'xchg eax,ebx'],
  [0x94, 'xchg eax,esp'],
  [0x95, 'xchg eax,ebp'],
  [0x96, 'xchg eax,esi'],
  [0x97, 'xchg eax,edi'],
  [0x98, 'cwde'],
  [0x99, 'cdq'],
  [0x9b, 'wait'],
  [0x9c, 'pushfd'],
  [0x9d, 'popfd'],
  [0x9e, 'sahf'],
  [0x9f, 'lahf'],
  [0xc3, 'ret'],
  [0xc9, 'leave'],
  [0xcb, 'retf'],
  [0xcc, 'int3'],
  [0xce, 'into'],
  [0xcf, 'iret'],
  [0xf4, 'hlt'],
  [0xf5, 'cmc'],
  [0xf8, 'clc'],
  [0xf9, 'stc'],
  [0xfa, 'cli'],
  [0xfb, 'sti'],
  [0xfc, 'cld'],
  [0xfd, 'std'],
]);

const MODRM_ARITH_OPCODES = new Map([
  [0x00, 'add r/m8,r8'],
  [0x01, 'add r/m32,r32'],
  [0x02, 'add r8,r/m8'],
  [0x03, 'add r32,r/m32'],
  [0x04, 'add al,imm8'],
  [0x05, 'add eax,imm32'],
  [0x08, 'or r/m8,r8'],
  [0x09, 'or r/m32,r32'],
  [0x0a, 'or r8,r/m8'],
  [0x0b, 'or r32,r/m32'],
  [0x10, 'adc r/m8,r8'],
  [0x11, 'adc r/m32,r32'],
  [0x12, 'adc r8,r/m8'],
  [0x13, 'adc r32,r/m32'],
  [0x18, 'sbb r/m8,r8'],
  [0x19, 'sbb r/m32,r32'],
  [0x1a, 'sbb r8,r/m8'],
  [0x1b, 'sbb r32,r/m32'],
  [0x20, 'and r/m8,r8'],
  [0x21, 'and r/m32,r32'],
  [0x22, 'and r8,r/m8'],
  [0x23, 'and r32,r/m32'],
  [0x28, 'sub r/m8,r8'],
  [0x29, 'sub r/m32,r32'],
  [0x2a, 'sub r8,r/m8'],
  [0x2b, 'sub r32,r/m32'],
  [0x30, 'xor r/m8,r8'],
  [0x31, 'xor r/m32,r32'],
  [0x32, 'xor r8,r/m8'],
  [0x33, 'xor r32,r/m32'],
  [0x38, 'cmp r/m8,r8'],
  [0x39, 'cmp r/m32,r32'],
  [0x3a, 'cmp r8,r/m8'],
  [0x3b, 'cmp r32,r/m32'],
  [0x62, 'bound r32,m'],
  [0x63, 'arpl'],
  [0x69, 'imul r32,r/m32,imm32'],
  [0x6b, 'imul r32,r/m32,imm8'],
  [0x80, 'group1 r/m8,imm8'],
  [0x81, 'group1 r/m32,imm32'],
  [0x82, 'group1 r/m8,imm8'],
  [0x83, 'group1 r/m32,imm8'],
  [0x84, 'test r/m8,r8'],
  [0x85, 'test r/m32,r32'],
  [0x86, 'xchg r/m8,r8'],
  [0x87, 'xchg r/m32,r32'],
  [0x88, 'mov r/m8,r8'],
  [0x89, 'mov r/m32,r32'],
  [0x8a, 'mov r8,r/m8'],
  [0x8b, 'mov r32,r/m32'],
  [0x8c, 'mov r/m16,sreg'],
  [0x8d, 'lea r32,m'],
  [0x8e, 'mov sreg,r/m16'],
  [0x8f, 'pop r/m32'],
  [0xc0, 'shift8 r/m8,imm8'],
  [0xc1, 'shift r/m32,imm8'],
  [0xc6, 'mov r/m8,imm8'],
  [0xc7, 'mov r/m32,imm32'],
  [0xd0, 'shift8 r/m8,1'],
  [0xd1, 'shift r/m32,1'],
  [0xd2, 'shift8 r/m8,cl'],
  [0xd3, 'shift r/m32,cl'],
  [0xf6, 'group3 r/m8'],
  [0xf7, 'group3 r/m32'],
  [0xfe, 'group4 r/m8'],
  [0xff, 'group5 r/m32'],
]);

const JCC_NAMES = Object.freeze([
  'jo',
  'jno',
  'jb',
  'jae',
  'je',
  'jne',
  'jbe',
  'ja',
  'js',
  'jns',
  'jp',
  'jnp',
  'jl',
  'jge',
  'jle',
  'jg',
]);

const GROUP1_NAMES = Object.freeze([
  'add',
  'or',
  'adc',
  'sbb',
  'and',
  'sub',
  'xor',
  'cmp',
]);

const GROUP3_NAMES = Object.freeze([
  'test',
  'test',
  'not',
  'neg',
  'mul',
  'imul',
  'div',
  'idiv',
]);

const GROUP4_NAMES = Object.freeze(['inc', 'dec']);
const GROUP5_NAMES = Object.freeze([
  'inc',
  'dec',
  'call',
  'callf',
  'jmp',
  'jmpf',
  'push',
  undefined,
]);

const OP0F_NAMES = new Map([
  [0x00, 'group6'],
  [0x01, 'group7'],
  [0x02, 'lar'],
  [0x03, 'lsl'],
  [0x06, 'clts'],
  [0x07, 'sysret'],
  [0x08, 'invd'],
  [0x09, 'wbinvd'],
  [0x0b, 'ud2'],
  [0x0f, '3dnow'],
  [0x10, 'movups xmm,xmm/m128'],
  [0x11, 'movups xmm/m128,xmm'],
  [0x12, 'movlps'],
  [0x13, 'movlps'],
  [0x14, 'unpcklps'],
  [0x15, 'unpckhps'],
  [0x16, 'movhps'],
  [0x17, 'movhps'],
  [0x18, 'prefetch'],
  [0x1f, 'nop r/m'],
  [0x20, 'mov r32,cr'],
  [0x21, 'mov r32,dr'],
  [0x22, 'mov cr,r32'],
  [0x23, 'mov dr,r32'],
  [0x28, 'movaps xmm,xmm/m128'],
  [0x29, 'movaps xmm/m128,xmm'],
  [0x2a, 'cvtpi2ps'],
  [0x2b, 'movntps'],
  [0x2c, 'cvttps2pi'],
  [0x2d, 'cvtps2pi'],
  [0x2e, 'ucomiss'],
  [0x2f, 'comiss'],
  [0x30, 'wrmsr'],
  [0x31, 'rdtsc'],
  [0x32, 'rdmsr'],
  [0x33, 'rdpmc'],
  [0x40, 'cmovo'],
  [0x41, 'cmovno'],
  [0x42, 'cmovb'],
  [0x43, 'cmovae'],
  [0x44, 'cmove'],
  [0x45, 'cmovne'],
  [0x46, 'cmovbe'],
  [0x47, 'cmova'],
  [0x48, 'cmovs'],
  [0x49, 'cmovns'],
  [0x4a, 'cmovp'],
  [0x4b, 'cmovnp'],
  [0x4c, 'cmovl'],
  [0x4d, 'cmovge'],
  [0x4e, 'cmovle'],
  [0x4f, 'cmovg'],
  [0x50, 'movmskps'],
  [0x51, 'sqrtps'],
  [0x52, 'rsqrtps'],
  [0x53, 'rcpps'],
  [0x54, 'andps'],
  [0x55, 'andnps'],
  [0x56, 'orps'],
  [0x57, 'xorps'],
  [0x58, 'addps'],
  [0x59, 'mulps'],
  [0x5a, 'cvtps2pd'],
  [0x5b, 'cvtdq2ps'],
  [0x5c, 'subps'],
  [0x5d, 'minps'],
  [0x5e, 'divps'],
  [0x5f, 'maxps'],
  [0x60, 'punpcklbw'],
  [0x61, 'punpcklwd'],
  [0x62, 'punpckldq'],
  [0x63, 'packsswb'],
  [0x64, 'pcmpgtb'],
  [0x65, 'pcmpgtw'],
  [0x66, 'pcmpgtd'],
  [0x67, 'packuswb'],
  [0x68, 'punpckhbw'],
  [0x69, 'punpckhwd'],
  [0x6a, 'punpckhdq'],
  [0x6b, 'packssdw'],
  [0x6c, 'punpcklqdq'],
  [0x6d, 'punpckhqdq'],
  [0x6e, 'movd mm,r/m32'],
  [0x6f, 'movq mm,mm/m64'],
  [0x70, 'pshufw'],
  [0x71, 'pshift mm,imm8'],
  [0x72, 'pshift mm,imm8'],
  [0x73, 'pshift mm,imm8'],
  [0x74, 'pcmpeqb'],
  [0x75, 'pcmpeqw'],
  [0x76, 'pcmpeqd'],
  [0x7e, 'movd r/m32,mm'],
  [0x7f, 'movq mm/m64,mm'],
  [0x80, 'jo rel32'],
  [0x81, 'jno rel32'],
  [0x82, 'jb rel32'],
  [0x83, 'jae rel32'],
  [0x84, 'je rel32'],
  [0x85, 'jne rel32'],
  [0x86, 'jbe rel32'],
  [0x87, 'ja rel32'],
  [0x88, 'js rel32'],
  [0x89, 'jns rel32'],
  [0x8a, 'jp rel32'],
  [0x8b, 'jnp rel32'],
  [0x8c, 'jl rel32'],
  [0x8d, 'jge rel32'],
  [0x8e, 'jle rel32'],
  [0x8f, 'jg rel32'],
  [0x90, 'seto'],
  [0x91, 'setno'],
  [0x92, 'setb'],
  [0x93, 'setae'],
  [0x94, 'sete'],
  [0x95, 'setne'],
  [0x96, 'setbe'],
  [0x97, 'seta'],
  [0x98, 'sets'],
  [0x99, 'setns'],
  [0x9a, 'setp'],
  [0x9b, 'setnp'],
  [0x9c, 'setl'],
  [0x9d, 'setge'],
  [0x9e, 'setle'],
  [0x9f, 'setg'],
  [0xa3, 'bt r/m32,r32'],
  [0xa5, 'shld r/m32,r32,cl'],
  [0xab, 'bts r/m32,r32'],
  [0xad, 'shrd r/m32,r32,cl'],
  [0xaf, 'imul r32,r/m32'],
  [0xb0, 'cmpxchg r/m8,r8'],
  [0xb1, 'cmpxchg r/m32,r32'],
  [0xb2, 'lss'],
  [0xb3, 'btr r/m32,r32'],
  [0xb4, 'lfs'],
  [0xb5, 'lgs'],
  [0xb6, 'movzx r32,r/m8'],
  [0xb7, 'movzx r32,r/m16'],
  [0xba, 'group8 r/m32,imm8'],
  [0xbb, 'btc r/m32,r32'],
  [0xbc, 'bsf r32,r/m32'],
  [0xbd, 'bsr r32,r/m32'],
  [0xbe, 'movsx r32,r/m8'],
  [0xbf, 'movsx r32,r/m16'],
  [0xc0, 'xadd r/m8,r8'],
  [0xc1, 'xadd r/m32,r32'],
  [0xc2, 'cmpps'],
  [0xc4, 'pinsrw'],
  [0xc5, 'pextrw'],
  [0xc6, 'shufps'],
  [0xc8, 'bswap eax'],
  [0xc9, 'bswap ecx'],
  [0xca, 'bswap edx'],
  [0xcb, 'bswap ebx'],
  [0xcc, 'bswap esp'],
  [0xcd, 'bswap ebp'],
  [0xce, 'bswap esi'],
  [0xcf, 'bswap edi'],
]);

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

export function filePin(buffer) {
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function intHex(value, width = 8) {
  return value < 0
    ? `-${hex(-value, width).slice(2)}`
    : `0x${value.toString(16).padStart(width, '0')}`;
}

function requireInteger(value, label) {
  if (!Number.isInteger(value)) {
    throw new TypeError(`${label} must be an integer`);
  }
  return value;
}

function readCString(buffer, offset) {
  const end = buffer.indexOf(0, offset);
  if (end < 0) throw new Error(`unterminated string at ${hex(offset)}`);
  return buffer.subarray(offset, end).toString('utf8');
}

export class Elf32Image {
  constructor(buffer, label = 'elf32') {
    this.buffer = buffer;
    this.label = label;
    if (buffer.length < 52 || buffer.readUInt32BE(0) !== 0x7f454c46) {
      throw new Error(`${label}: invalid ELF magic`);
    }
    if (buffer[4] !== 1 || buffer[5] !== 1) {
      throw new Error(`${label}: expected ELF32 little-endian`);
    }
    this.type = buffer.readUInt16LE(16);
    this.machine = buffer.readUInt16LE(18);
    this.entry = buffer.readUInt32LE(24);
    this.programHeaderOffset = buffer.readUInt32LE(28);
    this.sectionHeaderOffset = buffer.readUInt32LE(32);
    this.programHeaderEntrySize = buffer.readUInt16LE(42);
    this.programHeaderCount = buffer.readUInt16LE(44);
    this.sectionHeaderEntrySize = buffer.readUInt16LE(46);
    this.sectionHeaderCount = buffer.readUInt16LE(48);
    this.sectionHeaderStringIndex = buffer.readUInt16LE(50);
    this.programHeaders = [];
    for (let index = 0; index < this.programHeaderCount; index += 1) {
      const base = this.programHeaderOffset + index * this.programHeaderEntrySize;
      this.programHeaders.push(
        Object.freeze({
          type: buffer.readUInt32LE(base),
          offset: buffer.readUInt32LE(base + 4),
          virtualAddress: buffer.readUInt32LE(base + 8),
          fileSize: buffer.readUInt32LE(base + 16),
          memorySize: buffer.readUInt32LE(base + 20),
          flags: buffer.readUInt32LE(base + 24),
          alignment: buffer.readUInt32LE(base + 28),
        }),
      );
    }
    this.sections = [];
    for (let index = 0; index < this.sectionHeaderCount; index += 1) {
      const base = this.sectionHeaderOffset + index * this.sectionHeaderEntrySize;
      this.sections.push({
        index,
        nameOffset: buffer.readUInt32LE(base),
        type: buffer.readUInt32LE(base + 4),
        flags: buffer.readUInt32LE(base + 8),
        address: buffer.readUInt32LE(base + 12),
        offset: buffer.readUInt32LE(base + 16),
        size: buffer.readUInt32LE(base + 20),
        link: buffer.readUInt32LE(base + 24),
        info: buffer.readUInt32LE(base + 28),
        alignment: buffer.readUInt32LE(base + 32),
        entrySize: buffer.readUInt32LE(base + 36),
      });
    }
    const sectionNameTable = this.sections[this.sectionHeaderStringIndex];
    for (const section of this.sections) {
      if (section.nameOffset === 0) {
        section.name = '';
      } else {
        section.name = readCString(
          buffer,
          sectionNameTable.offset + section.nameOffset,
        );
      }
    }
    this.sectionByName = new Map(
      this.sections.map((section) => [section.name, section]),
    );
    this.symbolByName = new Map();
    this.symbolByAddress = new Map();
    this.symbols = [];
    const symbolTable = this.sectionByName.get('.symtab');
    if (symbolTable && symbolTable.entrySize > 0) {
      const stringTable = this.sections[symbolTable.link];
      if (!stringTable) throw new Error(`${label}: missing linked .strtab`);
      const count = symbolTable.size / symbolTable.entrySize;
      for (let index = 0; index < count; index += 1) {
        const base = symbolTable.offset + index * symbolTable.entrySize;
        const nameOffset = buffer.readUInt32LE(base);
        const name =
          nameOffset === 0
            ? ''
            : readCString(buffer, stringTable.offset + nameOffset);
        const symbol = Object.freeze({
          index,
          name,
          value: buffer.readUInt32LE(base + 4),
          size: buffer.readUInt32LE(base + 8),
          info: buffer.readUInt8(base + 12),
          other: buffer.readUInt8(base + 13),
          sectionIndex: buffer.readUInt16LE(base + 14),
          type: buffer.readUInt8(base + 12) & 0x0f,
          binding: buffer.readUInt8(base + 12) >> 4,
        });
        this.symbols.push(symbol);
        if (symbol.name) {
          if (!this.symbolByName.has(symbol.name)) {
            this.symbolByName.set(symbol.name, []);
          }
          this.symbolByName.get(symbol.name).push(symbol);
        }
        if (symbol.type === 2 && symbol.size > 0 && symbol.value !== 0) {
          this.symbolByAddress.set(symbol.value, symbol);
        }
      }
    }
  }

  mapVirtual(address, byteLength = 1) {
    for (const segment of this.programHeaders) {
      if (
        segment.type === 1 &&
        address >= segment.virtualAddress &&
        address + byteLength <= segment.virtualAddress + segment.fileSize
      ) {
        return segment.offset + address - segment.virtualAddress;
      }
    }
    for (const section of this.sections) {
      if (
        section.type !== 8 &&
        section.address !== 0 &&
        address >= section.address &&
        address + byteLength <= section.address + section.size
      ) {
        return section.offset + address - section.address;
      }
    }
    throw new RangeError(`${this.label}: unmapped VA ${hex(address)}`);
  }

  readVirtual(address, byteLength, label = 'virtual-read') {
    const offset = this.mapVirtual(address, byteLength);
    const result = this.buffer.subarray(offset, offset + byteLength);
    if (result.length !== byteLength) {
      throw new RangeError(
        `${this.label}: short ${label} at ${hex(address)} (${result.length}/${byteLength})`,
      );
    }
    return result;
  }

  readUInt32(address, label) {
    return this.readVirtual(address, 4, label).readUInt32LE(0);
  }

  sectionSummary(name) {
    const section = this.sectionByName.get(name);
    if (!section) throw new Error(`${this.label}: missing section ${name}`);
    return {
      name,
      type: section.type,
      address: section.address,
      addressHex: hex(section.address),
      offset: section.offset,
      offsetHex: hex(section.offset),
      size: section.size,
      sha256:
        section.type === 8 ? null : sha256(this.buffer.subarray(section.offset, section.offset + section.size)),
    };
  }

  functionBody(name) {
    const matches = this.symbolByName.get(name) ?? [];
    if (matches.length !== 1) {
      throw new Error(
        `${this.label}: expected one symbol ${name}, got ${matches.length}`,
      );
    }
    const symbol = matches[0];
    const offset = this.mapVirtual(symbol.value, symbol.size);
    return {
      symbol,
      bytes: this.buffer.subarray(offset, offset + symbol.size),
    };
  }
}

function registerName(register, size) {
  const table =
    size === 1 ? REGISTERS_8 : size === 2 ? REGISTERS_16 : REGISTERS_32;
  return table[register] ?? `r${register}`;
}

function parseModRm(decoder, operandSize) {
  const modRmOffset = decoder.offset;
  const modRm = decoder.readUInt8();
  const mod = modRm >> 6;
  const reg = (modRm >> 3) & 0x07;
  const rm = modRm & 0x07;
  const result = {
    offset: modRmOffset,
    modRm,
    mod,
    reg,
    rm,
    memory: null,
    register: null,
  };
  if (mod === 3) {
    result.register = registerName(rm, operandSize);
    return result;
  }
  let base = null;
  let index = null;
  let scale = 1;
  let displacement = 0;
  if (rm === 4) {
    const sib = decoder.readUInt8();
    scale = 1 << (sib >> 6);
    index = (sib >> 3) & 0x07;
    base = sib & 0x07;
    if (index === 4) index = null;
    if (mod === 0 && base === 5) {
      displacement = decoder.readInt32();
      base = null;
    }
  } else if (mod === 0 && rm === 5) {
    displacement = decoder.readInt32();
  } else {
    base = rm;
  }
  if (base !== null) base = REGISTERS_32[base];
  if (index !== null) index = REGISTERS_32[index];
  if (mod === 1) displacement = decoder.readInt8();
  if (mod === 2) displacement = decoder.readInt32();
  result.memory = {
    base,
    index,
    scale,
    displacement,
    absolute: base === null && index === null ? displacement : null,
    effectiveOffset:
      base === null && index === null && displacement >= 0
        ? displacement
        : null,
  };
  return result;
}

function formatMemory(memory) {
  if (!memory) return '';
  const terms = [];
  if (memory.base) terms.push(memory.base);
  if (memory.index) {
    terms.push(
      memory.scale === 1 ? memory.index : `${memory.index}*${memory.scale}`,
    );
  }
  if (terms.length === 0) return `[${intHex(memory.displacement)}]`;
  if (memory.displacement) {
    const magnitude = Math.abs(memory.displacement);
    terms.push(
      memory.displacement < 0 ? `-${hex(magnitude)}` : `+${hex(magnitude)}`,
    );
  }
  return `[${terms
    .map((term, index) =>
      index > 0 && !term.startsWith('+') && !term.startsWith('-')
        ? `+${term}`
        : term,
    )
    .join('')}]`;
}

function formatModRmOperand(parsed, operandSize, regInsteadOfRm = false) {
  if (regInsteadOfRm) return registerName(parsed.reg, operandSize);
  return parsed.register ?? formatMemory(parsed.memory);
}

export function decodeInstruction(buffer, virtualAddress) {
  const offset = virtualAddress - ELF_BASE;
  const decoder = {
    offset,
    readUInt8() {
      return buffer.readUInt8(this.offset++);
    },
    readInt8() {
      return buffer.readInt8(this.offset++);
    },
    readUInt16() {
      const value = buffer.readUInt16LE(this.offset);
      this.offset += 2;
      return value;
    },
    readInt16() {
      const value = buffer.readInt16LE(this.offset);
      this.offset += 2;
      return value;
    },
    readUInt32() {
      const value = buffer.readUInt32LE(this.offset);
      this.offset += 4;
      return value;
    },
    readInt32() {
      const value = buffer.readInt32LE(this.offset);
      this.offset += 4;
      return value;
    },
  };
  const prefixes = [];
  while (PREFIX_BYTES.has(buffer[decoder.offset])) {
    prefixes.push(decoder.readUInt8());
  }
  const opcodeOffset = decoder.offset;
  const opcode = decoder.readUInt8();
  const operandSize = prefixes.includes(0x66) ? 2 : 4;
  const instruction = {
    va: virtualAddress,
    prefixes,
    opcode,
    opcode2: null,
    kind: 'unknown',
    mnemonic: 'unknown',
    operands: [],
    modRm: null,
    immediate: null,
    relativeTarget: null,
    memory: null,
    text: '',
  };
  const finish = (kind, mnemonic, operands = []) => {
    instruction.kind = kind;
    instruction.mnemonic = mnemonic;
    instruction.operands = operands;
    instruction.size = decoder.offset - offset;
    instruction.bytes = buffer
      .subarray(offset, decoder.offset)
      .toString('hex');
    instruction.text = `${hex(virtualAddress)}  ${instruction.mnemonic}${
      operands.length ? ` ${operands.join(', ')}` : ''
    }`;
    return instruction;
  };
  if (opcode >= 0x40 && opcode <= 0x4f) {
    return finish(
      'arith',
      opcode < 0x48 ? 'inc' : 'dec',
      [registerName(opcode & 0x07, 4)],
    );
  }
  if (opcode >= 0x50 && opcode <= 0x57) {
    return finish('stack', 'push', [registerName(opcode & 0x07, 4)]);
  }
  if (opcode >= 0x58 && opcode <= 0x5f) {
    return finish('stack', 'pop', [registerName(opcode & 0x07, 4)]);
  }
  if (opcode === 0x68) {
    instruction.immediate = decoder.readUInt32();
    return finish('stack', 'push', [hex(instruction.immediate)]);
  }
  if (opcode === 0x6a) {
    instruction.immediate = decoder.readInt8();
    return finish('stack', 'push', [intHex(instruction.immediate, 2)]);
  }
  if (SIMPLE_OPCODES.has(opcode)) {
    return finish('simple', SIMPLE_OPCODES.get(opcode));
  }
  if (opcode >= 0x70 && opcode <= 0x7f) {
    instruction.relativeTarget =
      (virtualAddress + 2 + decoder.readInt8()) >>> 0;
    return finish('jcc', JCC_NAMES[opcode - 0x70], [
      hex(instruction.relativeTarget),
    ]);
  }
  if (opcode >= 0xe0 && opcode <= 0xe3) {
    const names = ['loopne', 'loope', 'loop', 'jecxz'];
    instruction.relativeTarget =
      (virtualAddress + 2 + decoder.readInt8()) >>> 0;
    return finish('jcc', names[opcode - 0xe0], [
      hex(instruction.relativeTarget),
    ]);
  }
  if (opcode === 0xeb) {
    instruction.relativeTarget =
      (virtualAddress + 2 + decoder.readInt8()) >>> 0;
    return finish('jmp', 'jmp', [hex(instruction.relativeTarget)]);
  }
  if (opcode === 0xe8 || opcode === 0xe9) {
    instruction.relativeTarget = (virtualAddress + 5 + decoder.readInt32()) >>> 0;
    return finish(
      opcode === 0xe8 ? 'call' : 'jmp',
      opcode === 0xe8 ? 'call' : 'jmp',
      [hex(instruction.relativeTarget)],
    );
  }
  if (opcode === 0x90 && prefixes.includes(0xf3)) {
    return finish('simple', 'pause');
  }
  if (opcode === 0xa0 || opcode === 0xa1 || opcode === 0xa2 || opcode === 0xa3) {
    const address = decoder.readUInt32();
    const size = opcode === 0xa0 || opcode === 0xa2 ? 1 : operandSize;
    instruction.memory = {
      base: null,
      index: null,
      scale: 1,
      displacement: address,
      absolute: address,
      effectiveOffset: address,
    };
    const reg = registerName(0, size);
    const memoryText = formatMemory(instruction.memory);
    return finish(
      'memory',
      'mov',
      opcode <= 0xa1 ? [reg, memoryText] : [memoryText, reg],
    );
  }
  if (
    (opcode >= 0xa4 && opcode <= 0xa7) ||
    (opcode >= 0xaa && opcode <= 0xaf)
  ) {
    const names = new Map([
      [0xa4, 'movsb'],
      [0xa5, 'movsd'],
      [0xa6, 'cmpsb'],
      [0xa7, 'cmpsd'],
      [0xaa, 'stosb'],
      [0xab, 'stosd'],
      [0xac, 'lodsb'],
      [0xad, 'lodsd'],
      [0xae, 'scasb'],
      [0xaf, 'scasd'],
    ]);
    return finish('string', names.get(opcode));
  }
  if (opcode === 0xa8 || opcode === 0xa9 || opcode === 0xcd) {
    instruction.immediate =
      opcode === 0xa9 ? decoder.readUInt32() : decoder.readUInt8();
    const mnemonic = opcode === 0xa8 ? 'test al' : opcode === 0xa9 ? 'test eax' : 'int';
    return finish('immediate', mnemonic, [
      hex(instruction.immediate),
    ]);
  }
  if (opcode >= 0xb0 && opcode <= 0xb7) {
    instruction.immediate = decoder.readUInt8();
    return finish('mov-imm', 'mov', [
      registerName(opcode - 0xb0, 1),
      hex(instruction.immediate, 2),
    ]);
  }
  if (opcode >= 0xb8 && opcode <= 0xbf) {
    instruction.immediate =
      operandSize === 2 ? decoder.readUInt16() : decoder.readUInt32();
    return finish('mov-imm', 'mov', [
      registerName(opcode - 0xb8, operandSize),
      hex(instruction.immediate, operandSize * 2),
    ]);
  }
  if (opcode === 0xc2 || opcode === 0xca) {
    instruction.immediate = decoder.readUInt16();
    return finish('ret', opcode === 0xc2 ? 'ret' : 'retf', [
      intHex(instruction.immediate, 4),
    ]);
  }
  if (opcode === 0xc8) {
    const frame = decoder.readUInt16();
    const nesting = decoder.readUInt8();
    instruction.immediate = frame;
    return finish('enter', 'enter', [
      intHex(frame, 4),
      intHex(nesting, 2),
    ]);
  }
  if (opcode === 0xea) {
    const target = decoder.readUInt32();
    const selector = decoder.readUInt16();
    return finish('far-jmp', 'jmp far', [
      `${hex(selector)}:${hex(target)}`,
    ]);
  }
  if (
    opcode <= 0x3d &&
    (opcode & 0x07) >= 4 &&
    (opcode & 0x07) <= 5
  ) {
    const accumulatorGroup = opcode >> 3;
    const names = ['add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp'];
    const accumulatorNames = ['al', 'ax', 'eax'];
    const size = (opcode & 0x01) === 0 ? 1 : operandSize;
    const immediateSize = (opcode & 0x01) === 0 ? 1 : operandSize;
    instruction.immediate =
      immediateSize === 1
        ? decoder.readUInt8()
        : immediateSize === 2
          ? decoder.readUInt16()
          : decoder.readUInt32();
    return finish('accumulator-immediate', names[accumulatorGroup], [
      size === 1 ? accumulatorNames[0] : size === 2 ? accumulatorNames[1] : accumulatorNames[2],
      immediateSize === 1
        ? hex(instruction.immediate, 2)
        : hex(instruction.immediate, immediateSize * 2),
    ]);
  }
  if (opcode >= 0xd8 && opcode <= 0xdf) {
    const operandSizeX87 = opcode === 0xd8 || opcode === 0xd9 ||
      opcode === 0xda || opcode === 0xdb
      ? 4
      : 8;
    const parsed = parseModRm(decoder, operandSizeX87);
    instruction.modRm = parsed;
    instruction.memory = parsed.memory;
    const x87Names = {
      0xd8: 'fadd/fmul/fcom/fsub/fdiv family',
      0xd9: 'fld/fst/fnst/fchs family',
      0xda: 'fiadd/fimul/ficom/fisub/fidiv family',
      0xdb: 'fild/fistp/fld/fstp/fxch/fclex/fninit/fcmov family',
      0xdc: 'fadd/fmul/fcom/fsub/fdiv family',
      0xdd: 'fld/fist/fstp/fst/fucom/fxch family',
      0xde: 'fiadd/fimul/ficom/fisub/fidiv family',
      0xdf: 'fild/fistp/fxch/fcomip/fucomip family',
    };
    return finish('x87', x87Names[opcode], [
      parsed.memory
        ? formatMemory(parsed.memory)
        : `st(${(parsed.modRm >> 3) & 7}),st(${parsed.rm})`,
    ]);
  }
  if (MODRM_ARITH_OPCODES.has(opcode) || opcode === 0x6b || opcode === 0x69) {
    const byteOperandOpcodes = new Set([
      0x80, 0x82, 0x84, 0x86, 0x88, 0x8a, 0x8c, 0x8e, 0xc0, 0xc6, 0xd0, 0xd2,
      0xf6, 0xfe,
    ]);
    const effectiveSize = byteOperandOpcodes.has(opcode) ? 1 : operandSize;
    const parsed = parseModRm(decoder, effectiveSize);
    instruction.modRm = parsed;
    instruction.memory = parsed.memory;
    let mnemonic = MODRM_ARITH_OPCODES.get(opcode);
    if (opcode === 0x69 || opcode === 0x6b) {
      mnemonic = 'imul';
    } else if (opcode >= 0x80 && opcode <= 0x83) {
      mnemonic = GROUP1_NAMES[parsed.reg];
    } else if (opcode === 0xc0 || opcode === 0xc1 || (opcode >= 0xd0 && opcode <= 0xd3)) {
      const names = ['rol', 'ror', 'rcl', 'rcr', 'shl', 'shr', 'sal', 'sar'];
      mnemonic = names[parsed.reg];
    } else if (opcode === 0xf6 || opcode === 0xf7) {
      mnemonic = GROUP3_NAMES[parsed.reg];
    } else if (opcode === 0xfe) {
      mnemonic = GROUP4_NAMES[parsed.reg];
    } else if (opcode === 0xff) {
      mnemonic = GROUP5_NAMES[parsed.reg];
    } else if (opcode === 0x8f) {
      mnemonic = 'pop';
    }
    const operandsSpec = mnemonic.includes(' ')
      ? mnemonic.split(' ').slice(1).join(' ')
      : mnemonic;
    const baseMnemonic = mnemonic.includes(' ')
      ? mnemonic.split(' ')[0]
      : mnemonic;
    const operands = [];
    const size = effectiveSize;
    const regName = registerName(parsed.reg, size);
    const usesRegThenRm =
      [0x02, 0x03, 0x0a, 0x0b, 0x12, 0x13, 0x1a, 0x1b, 0x22, 0x23, 0x2a, 0x2b, 0x32, 0x33, 0x3a, 0x3b, 0x69, 0x6b, 0x8a, 0x8b, 0x8d, 0x8e].includes(opcode) ||
      opcode === 0x8d;
    const usesOnlyReg = [0x8f, 0xfe, 0xff, 0xf6, 0xf7, 0xd0, 0xd1, 0xd2, 0xd3, 0xc0, 0xc1].includes(opcode);
    if (usesRegThenRm && opcode !== 0x8d) {
      operands.push(regName);
      operands.push(
        parsed.register ?? formatMemory(parsed.memory),
      );
    } else if (opcode === 0x8d) {
      operands.push(regName);
      operands.push(formatMemory(parsed.memory));
    } else if (usesOnlyReg) {
      operands.push(parsed.register ?? formatMemory(parsed.memory));
    } else if (opcode === 0x8e) {
      operands.push(`sreg=${parsed.reg}`);
      operands.push(parsed.register ?? formatMemory(parsed.memory));
    } else if ([0x00, 0x01, 0x08, 0x09, 0x10, 0x11, 0x18, 0x19, 0x20, 0x21, 0x28, 0x29, 0x30, 0x31, 0x38, 0x39, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89, 0x8c, 0xc0, 0xc1, 0xd0, 0xd1, 0xd2, 0xd3].includes(opcode)) {
      operands.push(parsed.register ?? formatMemory(parsed.memory));
      operands.push(regName);
    } else if (opcode >= 0x80 && opcode <= 0x83) {
      operands.push(parsed.register ?? formatMemory(parsed.memory));
    } else if (opcode === 0xc6 || opcode === 0xc7) {
      operands.push(parsed.register ?? formatMemory(parsed.memory));
    } else {
      operands.push(parsed.register ?? formatMemory(parsed.memory));
    }
    if (
      opcode === 0x69 ||
      opcode === 0x6b ||
      (opcode >= 0x80 && opcode <= 0x83) ||
      opcode === 0xc0 ||
      opcode === 0xc1 ||
      opcode === 0xc6 ||
      opcode === 0xc7 ||
      ((opcode === 0xf6 || opcode === 0xf7) && parsed.reg <= 1)
    ) {
      const immediateSize =
        opcode === 0x69 || opcode === 0x81 || opcode === 0xc7 ||
        (opcode === 0xf7 && parsed.reg <= 1)
          ? operandSize
          : 1;
      instruction.immediate =
        immediateSize === 1
          ? decoder.readUInt8()
          : immediateSize === 2
            ? decoder.readUInt16()
            : decoder.readUInt32();
      operands.push(
        immediateSize === 1
          ? intHex(instruction.immediate, 2)
          : hex(instruction.immediate, immediateSize * 2),
      );
    }
    return finish(opcode === 0x8d ? 'lea' : 'modrm', baseMnemonic, operands);
  }
  if (opcode === 0x0f) {
    const opcode2 = decoder.readUInt8();
    instruction.opcode2 = opcode2;
    if (opcode2 >= 0x80 && opcode2 <= 0x8f) {
      instruction.relativeTarget =
        (virtualAddress + 6 + decoder.readInt32()) >>> 0;
      return finish('jcc', JCC_NAMES[opcode2 - 0x80], [
        hex(instruction.relativeTarget),
      ]);
    }
    if (OP0F_NAMES.has(opcode2) && ![
      0x00, 0x01, 0x02, 0x03, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15,
      0x16, 0x17, 0x18, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x28, 0x29, 0x2a,
      0x2b, 0x2c, 0x2d, 0x2e, 0x2f, 0x40, 0x41, 0x42, 0x43, 0x44, 0x45,
      0x46, 0x47, 0x48, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e, 0x4f, 0x50,
      0x51, 0x52, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x5b,
      0x5c, 0x5d, 0x5e, 0x5f, 0x60, 0x61, 0x62, 0x63, 0x64, 0x65, 0x66,
      0x67, 0x68, 0x69, 0x6a, 0x6b, 0x6c, 0x6d, 0x6e, 0x6f, 0x70, 0x71,
      0x72, 0x73, 0x74, 0x75, 0x76, 0x7e, 0x7f, 0x90, 0x91, 0x92, 0x93,
      0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0x9b, 0x9c, 0x9d, 0x9e,
      0x9f, 0xa3, 0xa5, 0xab, 0xad, 0xaf, 0xb0, 0xb1, 0xb2, 0xb3, 0xb4,
      0xb5, 0xb6, 0xb7, 0xba, 0xbb, 0xbc, 0xbd, 0xbe, 0xbf, 0xc0, 0xc1,
      0xc2, 0xc4, 0xc5, 0xc6,
    ].includes(opcode2)) {
      return finish('simple', OP0F_NAMES.get(opcode2));
    }
    const parsed = parseModRm(decoder, operandSize);
    instruction.modRm = parsed;
    instruction.memory = parsed.memory;
    if ([0x70, 0x71, 0x72, 0x73, 0xba, 0xc2, 0xc4, 0xc5, 0xc6].includes(opcode2)) {
      instruction.immediate = decoder.readUInt8();
    }
    const mnemonic = OP0F_NAMES.get(opcode2) ?? `op0f_${opcode2.toString(16)}`;
    const operands = [
      parsed.memory
        ? formatMemory(parsed.memory)
        : registerName(parsed.rm, opcode2 >= 0x90 && opcode2 <= 0x9f ? 1 : operandSize),
    ];
    if (opcode2 === 0xaf || (opcode2 >= 0x40 && opcode2 <= 0x4f) || opcode2 === 0xb6 || opcode2 === 0xb7 || opcode2 === 0xbe || opcode2 === 0xbf) {
      operands.unshift(registerName(parsed.reg, operandSize));
    }
    if (instruction.immediate !== null) {
      operands.push(intHex(instruction.immediate, 2));
    }
    return finish('0f-modrm', mnemonic, operands);
  }
  throw new Error(
    `unsupported opcode ${hex(opcode, 2)} at ${hex(virtualAddress)}`,
  );
}

export function decodeFunction(elf, symbol, endAddress = symbol.value + symbol.size) {
  const instructions = [];
  let address = symbol.value;
  while (address < endAddress) {
    const instruction = decodeInstruction(elf.buffer, address);
    if (!instruction.size) throw new Error(`zero-length decode at ${hex(address)}`);
    instruction.address = instruction.va;
    instructions.push(instruction);
    address += instruction.size;
  }
  if (address !== endAddress) {
    throw new Error(
      `decode overrun ${symbol.name}: ${hex(address)} != ${hex(endAddress)}`,
    );
  }
  return instructions;
}

export const PATHFINDING_MODEL_CONSTANTS = Object.freeze({
  pulseCycle: 60000,
  throttleContinueDelta: 20,
  throttleBufferMaxDelta: 19,
  queueCapacity: 5000,
  queueDirectFallbackMin: 5000,
  queueEntryBytes: 20,
  queueStructBytes: 0x186b0,
  singleWorkerLocalBudget: 49,
  singleWorkerQueuePressure: 4000,
  railNodeScanBound: 199,
  railMaxPathLength: 200,
  optimizedMinPathLength: 2,
  optimizedMaxPathLength: 199,
  cachedPathDistanceSq: 225,
  patrolWaitDistanceStrictUpperBound: 30.517578125,
  patrolRandomMax: 15,
  pathMutexAddress: '0x1fdb63c0',
  queueMutexAddress: '0x1fdb63d8',
  queueBaseAddress: '0x1fdb6400',
  queueArrayAddress: '0x1fdb6410',
  threadIdleSleepMicroseconds: 100000,
});

const VALID_EVENT_EFFECT_TYPES = Object.freeze([
  0x01,
  0x02,
  0x08,
  0x09,
  0x0a,
  0x0b,
  0x0c,
  0x0d,
]);

const QUEUE_WORKER_TYPES = Object.freeze([0x04, 0x16, 0x18]);

function requireFinite(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`);
  }
  return value;
}

function requireU16(value, label) {
  const integer = requireInteger(value, label);
  if (integer < 0 || integer > 0xffff) {
    throw new RangeError(`${label} must be an unsigned 16-bit integer`);
  }
  return integer;
}

function requirePoint(point, label) {
  if (!point || typeof point !== 'object' || Array.isArray(point)) {
    throw new TypeError(`${label} must be an x/y/z point`);
  }
  return {
    x: requireFinite(point.x, `${label}.x`),
    y: requireFinite(point.y, `${label}.y`),
    z: requireFinite(point.z, `${label}.z`),
  };
}

function pointsEqual(left, right) {
  return left.x === right.x && left.y === right.y && left.z === right.z;
}

export function modelOptimizeSpawnPath({
  path: inputPath = [],
  currentPoint,
  closestPoint,
  closestPointResult = 1,
  x87ShortCircuit = false,
} = {}) {
  if (!Array.isArray(inputPath)) throw new TypeError('path must be an array');
  const path = inputPath.map((point, index) =>
    requirePoint(point, `path[${index}]`),
  );
  const inputLength = path.length;
  if (
    inputLength <= 1
    || inputLength > PATHFINDING_MODEL_CONSTANTS.optimizedMaxPathLength
    || x87ShortCircuit
  ) {
    return {
      path,
      inputLength,
      pathLength: inputLength,
      b46: inputLength,
      changed: false,
      result: closestPointResult,
      shortCircuited:
        x87ShortCircuit
        && inputLength >= PATHFINDING_MODEL_CONSTANTS.optimizedMinPathLength
        && inputLength <= PATHFINDING_MODEL_CONSTANTS.optimizedMaxPathLength,
    };
  }
  requirePoint(currentPoint, 'currentPoint');
  const result = requireInteger(closestPointResult, 'closestPointResult');
  if (result < 0 || result > 2) {
    throw new RangeError('closestPointResult must be 0, 1, or 2');
  }
  const lastPoint = path[path.length - 1];
  let outputPath = path;
  if (result === 0) {
    const point = requirePoint(closestPoint, 'closestPoint');
    outputPath = [point, lastPoint];
  } else if (result === 2) {
    const point = requirePoint(closestPoint, 'closestPoint');
    outputPath = [point];
  }
  return {
    path: outputPath,
    inputLength,
    pathLength: outputPath.length,
    b46: outputPath.length,
    changed: outputPath.length !== inputLength,
    result,
    shortCircuited: false,
  };
}

export function modelGetPathOnRail({
  startPoint,
  goalPoint,
  startEdgeFound = true,
  goalEdgeFound = true,
  edgeRelation = 'none',
  tmapAvailable = false,
  startEdgeEndpoint,
  goalEdgeEndpoint,
  pathFindSucceeded = false,
  pathFindNodes = [],
  closestPointResult = 1,
  x87ShortCircuit = false,
} = {}) {
  requirePoint(startPoint, 'startPoint');
  const goal = requirePoint(goalPoint, 'goalPoint');
  if (!['same', 'reversed', 'none'].includes(edgeRelation)) {
    throw new Error('edgeRelation must be same, reversed, or none');
  }
  const tmapOutcome = {
    route: 'get_path_on_tmap',
    b46: null,
    pathLength: null,
    path: null,
    tmapCalled: true,
    optimizeCalled: false,
    goalOnly: false,
    edgeMatched: false,
  };
  if (!startEdgeFound) {
    if (tmapAvailable) return tmapOutcome;
    return {
      route: 'goal-only-no-start-edge',
      b46: 1,
      pathLength: 1,
      path: [goal],
      tmapCalled: false,
      optimizeCalled: false,
      goalOnly: true,
      edgeMatched: false,
    };
  }
  if (!goalEdgeFound) return tmapOutcome;
  if (edgeRelation === 'same' || edgeRelation === 'reversed') {
    const startEndpoint = requirePoint(startEdgeEndpoint, 'startEdgeEndpoint');
    const goalEndpoint = requirePoint(goalEdgeEndpoint, 'goalEdgeEndpoint');
    const optimized = modelOptimizeSpawnPath({
      path: [startEndpoint, goalEndpoint, goal],
      currentPoint: startPoint,
      closestPoint: startPoint,
      closestPointResult,
      x87ShortCircuit,
    });
    return {
      route: 'rail-edge-match',
      b46: optimized.pathLength,
      pathLength: optimized.pathLength,
      path: optimized.path,
      tmapCalled: false,
      optimizeCalled: true,
      goalOnly: false,
      edgeMatched: true,
    };
  }
  if (!pathFindSucceeded) {
    return {
      route: 'goal-only-find-path-failed',
      b46: 1,
      pathLength: 1,
      path: [goal],
      tmapCalled: false,
      optimizeCalled: false,
      goalOnly: true,
      edgeMatched: false,
    };
  }
  if (!Array.isArray(pathFindNodes)) {
    throw new TypeError('pathFindNodes must be an array when pathFindSucceeded is true');
  }
  const path = [];
  for (const [index, node] of pathFindNodes.entries()) {
    if (path.length > PATHFINDING_MODEL_CONSTANTS.railNodeScanBound) break;
    path.push(requirePoint(node, `pathFindNodes[${index}]`));
  }
  if (path.length <= PATHFINDING_MODEL_CONSTANTS.railNodeScanBound) {
    path.push(goal);
  }
  const optimized = modelOptimizeSpawnPath({
    path,
    currentPoint: startPoint,
    closestPoint: startPoint,
    closestPointResult,
    x87ShortCircuit,
  });
  return {
    route: 'rail-find-path',
    b46: optimized.pathLength,
    pathLength: optimized.pathLength,
    path: optimized.path,
    tmapCalled: false,
    optimizeCalled: true,
    goalOnly: false,
    edgeMatched: false,
  };
}

export function modelGetPath({
  pulse,
  lastRequestPulse,
  targetPoint,
  cachedTarget,
  pathLength = 0,
  pathIndex = 0,
  currentPosition,
  activePathNode,
  queueCount = 0,
  railResult = 0,
} = {}) {
  requireU16(pulse, 'pulse');
  requireU16(lastRequestPulse, 'lastRequestPulse');
  const target = requirePoint(targetPoint, 'targetPoint');
  const cached = requirePoint(cachedTarget, 'cachedTarget');
  const current = requirePoint(currentPosition, 'currentPosition');
  const activeNode = requirePoint(activePathNode, 'activePathNode');
  const length = requireU16(pathLength, 'pathLength');
  const index = requireU16(pathIndex, 'pathIndex');
  const count = requireInteger(queueCount, 'queueCount');
  const directRailResult = requireNonNegative(directRailResultValue(railResult), 'railResult');
  let elapsed = pulse - lastRequestPulse;
  if (elapsed < 0) elapsed += PATHFINDING_MODEL_CONSTANTS.pulseCycle;
  let distanceSq = null;
  if (
    elapsed
    < PATHFINDING_MODEL_CONSTANTS.throttleContinueDelta
  ) {
    return {
      result: 0,
      action: 'throttled',
      throttled: true,
      elapsed,
      markUpdated: false,
      stateMark: null,
      queueCalled: false,
      goalWritten: false,
      requestPulse: lastRequestPulse,
      directRailResult: null,
    };
  }
  if (length !== 0 && pointsEqual(target, cached)) {
    if (length === 1) {
      return {
        result: 1,
        action: 'reuse-cached-single',
        throttled: false,
        elapsed,
        markUpdated: true,
        stateMark: null,
        queueCalled: false,
        goalWritten: false,
        requestPulse: pulse,
        directRailResult: null,
      };
    }
    const deltaX = current.x - activeNode.x;
    const deltaY = current.y - activeNode.y;
    distanceSq = deltaX * deltaX + deltaY * deltaY;
    if (
      index < length
      && distanceSq <= PATHFINDING_MODEL_CONSTANTS.cachedPathDistanceSq
    ) {
      return {
        result: 1,
        action: 'reuse-cached-near-node',
        throttled: false,
        elapsed,
        markUpdated: true,
        stateMark: null,
        queueCalled: false,
        goalWritten: false,
        requestPulse: pulse,
        directRailResult: null,
        distanceSq,
      };
    }
  }
  if (count <= PATHFINDING_MODEL_CONSTANTS.queueDirectFallbackMin - 1) {
    return {
      result: 0,
      action: 'enqueue',
      throttled: false,
      elapsed,
      markUpdated: true,
      stateMark: 1,
      queueCalled: true,
      goalWritten: false,
      requestPulse: pulse,
      directRailResult: null,
      distanceSq,
    };
  }
  return {
    result: directRailResult,
    action: 'queue-full-direct-rail',
    throttled: false,
    elapsed,
    markUpdated: true,
    stateMark: 2,
    queueCalled: false,
    goalWritten: true,
    requestPulse: pulse,
    directRailResult,
      distanceSq,
  };
}

function directRailResultValue(value) {
  return requireInteger(value, 'railResult');
}

export function modelPathQueue({
  capacity = PATHFINDING_MODEL_CONSTANTS.queueCapacity,
  initialItems = [],
  enqueue = [],
  dequeueCount = 0,
} = {}) {
  const maximum = requireInteger(capacity, 'capacity');
  if (maximum <= 0) throw new RangeError('capacity must be positive');
  if (!Array.isArray(initialItems) || !Array.isArray(enqueue)) {
    throw new TypeError('initialItems and enqueue must be arrays');
  }
  if (initialItems.length > maximum) {
    throw new RangeError('initialItems exceeds capacity');
  }
  const countToDequeue = requireInteger(dequeueCount, 'dequeueCount');
  if (countToDequeue < 0) throw new RangeError('dequeueCount cannot be negative');
  const items = initialItems.map(jsonValue);
  const overwritten = [];
  for (const item of enqueue) {
    if (items.length === maximum) overwritten.push(jsonValue(items.shift()));
    items.push(jsonValue(item));
  }
  const dequeued = items.splice(0, Math.min(countToDequeue, items.length));
  return {
    capacity: maximum,
    dequeued,
    remaining: items,
    overwritten,
    count: items.length,
    full: items.length === maximum,
  };
}

export function planPathQueueDrain({ accumulated = 0, queueCount = 0 } = {}) {
  const local = requireU16(accumulated, 'accumulated');
  const count = requireInteger(queueCount, 'queueCount');
  if (count < 0) throw new RangeError('queueCount cannot be negative');
  if (count === 0) {
    return { action: 'stop-empty', accumulated: local, queueCount: count };
  }
  if (
    local <= PATHFINDING_MODEL_CONSTANTS.singleWorkerLocalBudget
    || count > PATHFINDING_MODEL_CONSTANTS.singleWorkerQueuePressure
  ) {
    return { action: 'dequeue', accumulated: local, queueCount: count };
  }
  return { action: 'stop-budget', accumulated: local, queueCount: count };
}

function normalizeWorkerObject(value) {
  return {
    found: value?.found !== false,
    pulse: value?.pulse,
    state: value?.state,
    type: value?.type,
    parent14Present: value?.parent14Present === true,
    railResult: value?.railResult ?? 0,
    startedAt: value?.startedAt,
    endedAt: value?.endedAt,
  };
}

export function modelPathWorker({
  mode = 'single',
  accumulated = 0,
  queue = [],
  objects = {},
  stopGlobal = false,
  maxIdleSleeps = 1,
  maxIterations = 10000,
} = {}) {
  if (mode !== 'single' && mode !== 'thread') {
    throw new Error('mode must be single or thread');
  }
  if (!Array.isArray(queue)) throw new TypeError('queue must be an array');
  if (!objects || typeof objects !== 'object' || Array.isArray(objects)) {
    throw new TypeError('objects must be an object map');
  }
  const workingQueue = queue.map(jsonValue);
  const states = new Map();
  for (const [key, value] of Object.entries(objects)) {
    const normalized = normalizeWorkerObject(value);
    states.set(String(key), normalized.state);
  }
  const idleLimit = requireInteger(maxIdleSleeps, 'maxIdleSleeps');
  const iterationLimit = requireInteger(maxIterations, 'maxIterations');
  if (idleLimit < 0 || iterationLimit < 1) {
    throw new RangeError('idle/iteration limits are invalid');
  }
  let local = requireU16(accumulated, 'accumulated');
  let idleSleeps = 0;
  let iterations = 0;
  let stopReason = null;
  const processed = [];
  const skipped = [];
  const logs = [];
  while (stopReason === null) {
    if (mode === 'thread' && stopGlobal) {
      stopReason = 'global-stop';
      break;
    }
    if (mode === 'single') {
      const plan = planPathQueueDrain({
        accumulated: local,
        queueCount: workingQueue.length,
      });
      if (plan.action !== 'dequeue') {
        stopReason = plan.action;
        break;
      }
    } else if (workingQueue.length === 0) {
      if (idleSleeps >= idleLimit) {
        stopReason = 'idle-sleep-limit';
        break;
      }
      idleSleeps += 1;
      continue;
    }
    if (iterations >= iterationLimit) {
      throw new RangeError('modelPathWorker exceeded maxIterations');
    }
    iterations += 1;
    const entry = workingQueue.shift();
    const key = String(entry?.spawnId);
    const object = objects[key] ? normalizeWorkerObject(objects[key]) : null;
    if (!object || !object.found) {
      skipped.push({ spawnId: entry?.spawnId, reason: 'missing-spawn' });
      continue;
    }
    if (object.pulse !== entry.requestPulse) {
      skipped.push({ spawnId: entry?.spawnId, reason: 'pulse-mismatch' });
      continue;
    }
    if (states.get(key) !== 1) {
      skipped.push({ spawnId: entry?.spawnId, reason: 'state-not-one' });
      continue;
    }
    const maskedType = requireU16(object.type, 'object.type') & 0xfffe;
    if (!QUEUE_WORKER_TYPES.includes(maskedType)) {
      skipped.push({ spawnId: entry?.spawnId, reason: 'type-rejected' });
      continue;
    }
    if (mode === 'thread' && !object.parent14Present) {
      skipped.push({ spawnId: entry?.spawnId, reason: 'parent14-missing' });
      continue;
    }
    const elapsed = requireU16(
      (requireU16(object.endedAt, 'object.endedAt')
        - requireU16(object.startedAt, 'object.startedAt'))
      & 0xffff,
      'elapsed',
    );
    const railResult = requireU16(object.railResult, 'object.railResult');
    let nextState = 1;
    if (mode === 'thread') {
      nextState = 2;
    } else if (railResult !== 0) {
      nextState = 2;
    }
    states.set(key, nextState);
    if (elapsed > 10) {
      logs.push({
        spawnId: entry.spawnId,
        elapsed,
        railResult,
        mode,
      });
    }
    processed.push({
      spawnId: entry.spawnId,
      elapsed,
      railResult,
      state: nextState,
      goalWritten: true,
      mutexLocked: mode === 'thread',
      mutexUnlocked: mode === 'thread',
    });
    if (mode === 'single') local = (local + elapsed) & 0xffff;
  }
  return {
    mode,
    stopReason,
    accumulated: local,
    idleSleeps,
    iterations,
    processed,
    skipped,
    logs,
    remaining: workingQueue,
    states: Object.fromEntries(states),
  };
}

export function modelPatrolStep({
  index = 0,
  length,
  nodes,
  reverseFlag = false,
} = {}) {
  const pathLength = requireU16(length, 'length');
  if (pathLength === 0) {
    throw new RangeError('empty patrol path is rejected by the has_patrol_path caller gate');
  }
  if (!Array.isArray(nodes) || nodes.length !== pathLength) {
    throw new RangeError('nodes length must equal length');
  }
  let current = requireU16(index, 'index');
  if (current >= pathLength) {
    throw new RangeError('index must be below length');
  }
  let reverse = Boolean(reverseFlag);
  let reversal = false;
  if (!reverse) {
    current = (current + 1) & 0xffff;
    if (current < pathLength) {
      return {
        b4a: current,
        reverseFlag: 0,
        loadedIndex: current,
        loadedNode: nodes[current],
        reversal: false,
      };
    }
    reverse = true;
    reversal = true;
  }
  current = (current - 1) & 0xffff;
  if (current < pathLength) {
    return {
      b4a: current,
      reverseFlag: reverse ? 1 : 0,
      loadedIndex: current,
      loadedNode: nodes[current],
      reversal,
    };
  }
  reverse = false;
  current = (current + 1) & 0xffff;
  return {
    b4a: current,
    reverseFlag: 0,
    loadedIndex: current,
    loadedNode: nodes[current],
    reversal: true,
  };
}

export function modelPrevPatrolWait({
  nodes = [],
  index = 0,
  distance,
  randomValue = 0,
} = {}) {
  if (!Array.isArray(nodes)) throw new TypeError('nodes must be an array');
  const length = nodes.length;
  if (length === 0) {
    const random = requireInteger(randomValue, 'randomValue');
    if (random < 0 || random > PATHFINDING_MODEL_CONSTANTS.patrolRandomMax) {
      throw new RangeError('randomValue must be between 0 and 15');
    }
    return {
      source: 'random-0..15',
      value: random,
      previousIndex: null,
    };
  }
  const currentIndex = requireInteger(index, 'index');
  if (currentIndex < 0 || currentIndex >= length) {
    throw new RangeError('index must be inside patrol nodes');
  }
  const distanceValue = requireFinite(distance, 'distance');
  if (distanceValue < 0) throw new RangeError('distance cannot be negative');
  const previousIndex = currentIndex - 1 < 0 ? length - 1 : currentIndex - 1;
  if (
    distanceValue
    < PATHFINDING_MODEL_CONSTANTS.patrolWaitDistanceStrictUpperBound
  ) {
    const wait = requireNonNegative(nodes[previousIndex]?.wait, 'nodes[previousIndex].wait');
    return {
      source: 'previous-node',
      value: wait,
      previousIndex,
    };
  }
  return {
    source: 'default-5',
    value: 5,
    previousIndex,
  };
}

function requireNonNegative(value, label) {
  const number = requireFinite(value, label);
  if (number < 0) throw new RangeError(`${label} cannot be negative`);
  return number;
}

export function modelSpawnGetNewGoalPoint({
  type,
  hasPatrol,
  reverseFlag = false,
  randomWalkMode = 0,
} = {}) {
  const maskedType = requireU16(type, 'type') & 0xfffe;
  const reverse = Boolean(reverseFlag);
  if (maskedType === 4 && hasPatrol === true) {
    return {
      result: 1,
      call: reverse ? 'get_prev_patrol_node' : 'get_next_patrol_node',
      randomWalkCalled: false,
    };
  }
  if (randomWalkMode === 2) {
    return {
      result: 1,
      call: 'spawn_generate_randomwalk_goal',
      randomWalkCalled: true,
    };
  }
  return {
    result: 0,
    call: null,
    randomWalkCalled: false,
  };
}

export function modelTmapPreflight({
  startX,
  startY,
  goalX,
  goalY,
  width,
  height,
} = {}) {
  const coordinates = [startX, startY, goalX, goalY].map((value, index) =>
    requireInteger(value, `coordinate[${index}]`),
  );
  const mapWidth = requireInteger(width, 'width');
  const mapHeight = requireInteger(height, 'height');
  if (mapWidth <= 0 || mapHeight <= 0) {
    throw new RangeError('width and height must be positive');
  }
  const inBounds =
    coordinates[0] >= 0 && coordinates[0] < mapWidth
    && coordinates[1] >= 0 && coordinates[1] < mapHeight
    && coordinates[2] >= 0 && coordinates[2] < mapWidth
    && coordinates[3] >= 0 && coordinates[3] < mapHeight;
  return {
    inBounds,
    outcome: inBounds ? 'continue-map-search' : 'boundary-failure',
    b46: inBounds ? null : 1,
    killSpawn: !inBounds,
    result: inBounds ? null : 1,
  };
}

export function modelPathKillSpawn({
  typeWord,
  hasOwner18 = false,
  hasOwner1c = false,
  flags170 = 0,
} = {}) {
  const maskedType = requireU16(typeWord, 'typeWord') & 0xfffe;
  const calls = [];
  if (maskedType === 4) {
    if (hasOwner1c) calls.push('master_order_debuffcharm_pet');
    if (hasOwner18) calls.push('owner_order_despawn_pet');
  }
  calls.push(
    'send_zone_despawn_to_visible',
    'session_clear_vis_dirty',
    'spawn_despawn_event',
  );
  return {
    maskedType,
    calls,
    flags170: (requireInteger(flags170, 'flags170') | 0x200) >>> 0,
  };
}

export function modelMakeSpawngroupRespawn({ group, now } = {}) {
  const timestamp = requireInteger(now, 'now');
  if (!group) {
    return {
      assertFailed: true,
      active2c: null,
      lastTime30: null,
      block3cPreserved: null,
    };
  }
  return {
    assertFailed: false,
    active2c: 0,
    lastTime30: timestamp,
    block3cPreserved: requireInteger(group.block3c, 'group.block3c'),
  };
}

export function modelRepopCheck({
  now,
  isEventActive,
  group,
} = {}) {
  const timestamp = requireInteger(now, 'now');
  if (!group || typeof group !== 'object') {
    throw new TypeError('group must be an object');
  }
  const active = requireInteger(group.active2c, 'group.active2c');
  if (active !== 0) {
    return {
      action: 'skip-active2c',
      call: null,
      active2c: active,
      respawnStarted: false,
    };
  }
  if (isEventActive !== true) {
    return {
      action: 'skip-no-event',
      call: null,
      active2c: active,
      respawnStarted: false,
    };
  }
  const interval = requireInteger(group.interval28, 'group.interval28');
  const lastTime = requireInteger(group.lastTime30, 'group.lastTime30');
  if (timestamp - lastTime < interval) {
    return {
      action: 'skip-interval',
      call: null,
      active2c: active,
      respawnStarted: false,
    };
  }
  const blocked = requireInteger(group.block3c, 'group.block3c');
  if (blocked !== 0) {
    return {
      action: 'skip-block3c',
      call: null,
      active2c: active,
      respawnStarted: false,
    };
  }
  const kind4 = requireInteger(group.kind4, 'group.kind4');
  if (kind4 !== 0) {
    const result = requireInteger(group.linkmobResult, 'group.linkmobResult') & 0xffff;
    return {
      action: 'linkmob',
      call: 'spawn_linkmob_in_group',
      active2c: result,
      respawnStarted: true,
    };
  }
  const kind0c = requireInteger(group.kind0c, 'group.kind0c');
  const calls = new Map([
    [2, 'spawn_npc_in_group'],
    [5, 'spawn_item_in_group'],
    [8, 'spawn_object_in_group'],
    [9, 'spawn_money_in_group'],
  ]);
  return {
    action: calls.get(kind0c) ?? 'set-active-no-dispatch',
    call: calls.get(kind0c) ?? null,
    active2c: 1,
    respawnStarted: true,
  };
}

export function modelEventEffectGroup3c({
  groups = [],
  effectType,
  lowId,
  highId,
} = {}) {
  if (!Array.isArray(groups)) throw new TypeError('groups must be an array');
  const type = requireU16(effectType, 'effectType');
  const low = requireInteger(lowId, 'lowId');
  const high = requireInteger(highId, 'highId');
  const valid = VALID_EVENT_EFFECT_TYPES.includes(type);
  if (!valid) {
    return {
      valid,
      result: 0,
      groups: groups.map((group, index) => ({
        id: requireInteger(group.id, `groups[${index}].id`),
        block3c: requireInteger(group.block3c, `groups[${index}].block3c`),
      })),
      changedIndices: [],
      eventMemoryCleared: true,
      eventCountDecremented: false,
    };
  }
  const output = groups.map((group, index) => ({
    id: requireInteger(group.id, `groups[${index}].id`),
    block3c: requireInteger(group.block3c, `groups[${index}].block3c`),
  }));
  const changedIndices = [];
  if (type === 0x0c || type === 0x0d) {
    const nextValue = type === 0x0c ? 1 : 0;
    for (let index = 0; index < output.length; index += 1) {
      const group = output[index];
      if (group.id >= low && group.id <= high) {
        group.block3c = nextValue;
        changedIndices.push(index);
      }
    }
  }
  return {
    valid,
    result: 1,
    groups: output,
    changedIndices,
    eventMemoryCleared: true,
    eventCountDecremented: true,
  };
}

export function runE161Models() {
  const origin = { x: 0, y: 0, z: 0 };
  const goal = { x: 10, y: 20, z: 30 };
  const pointA = { x: 1, y: 2, z: 3 };
  const pointB = { x: 4, y: 5, z: 6 };
  const pointC = { x: 7, y: 8, z: 9 };
  const closest = { x: 11, y: 12, z: 13 };
  const startEndpoint = { x: -1, y: 2, z: 3 };
  const goalEndpoint = { x: 8, y: 9, z: 10 };
  const longPath = Array.from({ length: 205 }, (_, index) => ({
    x: index,
    y: index + 1,
    z: index + 2,
  }));
  const optimizeLongPath = Array.from({ length: 200 }, (_, index) => ({
    x: index,
    y: index,
    z: index,
  }));

  const queue = [
    { spawnId: 1, requestPulse: 1234, goal: goal },
    { spawnId: 2, requestPulse: 1234, goal: pointA },
  ];
  const railZeroObject = {
    found: true,
    pulse: 1234,
    state: 1,
    type: 4,
    parent14Present: false,
    railResult: 0,
    startedAt: 100,
    endedAt: 105,
  };
  const solvedObject = {
    found: true,
    pulse: 1234,
    state: 1,
    type: 4,
    parent14Present: false,
    railResult: 3,
    startedAt: 100,
    endedAt: 111,
  };
  const budgetObjects = {
    1: { ...railZeroObject, endedAt: 130 },
    2: { ...railZeroObject, endedAt: 130 },
    3: { ...railZeroObject, endedAt: 130 },
  };
  const threadZeroObject = {
    ...railZeroObject,
    parent14Present: true,
  };
  const threadSolvedObject = {
    ...solvedObject,
    parent14Present: true,
    endedAt: 112,
  };

  const eventGroups = [
    { id: 10, block3c: 0 },
    { id: 20, block3c: 0 },
    { id: 30, block3c: 1 },
  ];
  const event12 = modelEventEffectGroup3c({
    groups: eventGroups,
    effectType: 0x0c,
    lowId: 15,
    highId: 25,
  });
  const repopBase = {
    active2c: 0,
    interval28: 100,
    lastTime30: 400,
    block3c: 0,
    kind4: 0,
    kind0c: 2,
  };

  return {
    optimize: {
      singleUnchanged: modelOptimizeSpawnPath({ path: [origin] }),
      tooLongUnchanged: modelOptimizeSpawnPath({ path: optimizeLongPath }),
      shortCircuit: modelOptimizeSpawnPath({
        path: [pointA, pointB, pointC],
        currentPoint: origin,
        closestPoint: closest,
        closestPointResult: 0,
        x87ShortCircuit: true,
      }),
      collapseTwo: modelOptimizeSpawnPath({
        path: [pointA, pointB, pointC],
        currentPoint: origin,
        closestPoint: closest,
        closestPointResult: 0,
      }),
      collapseOne: modelOptimizeSpawnPath({
        path: [pointA, pointB, pointC],
        currentPoint: origin,
        closestPoint: closest,
        closestPointResult: 2,
      }),
      resultOneUnchanged: modelOptimizeSpawnPath({
        path: [pointA, pointB, pointC],
        currentPoint: origin,
        closestPoint: closest,
        closestPointResult: 1,
      }),
    },
    rail: {
      noStartEdgeTmap: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        startEdgeFound: false,
        goalEdgeFound: false,
        tmapAvailable: true,
      }),
      noStartEdgeNoTmap: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        startEdgeFound: false,
        goalEdgeFound: false,
        tmapAvailable: false,
      }),
      noGoalEdgeTmap: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        startEdgeFound: true,
        goalEdgeFound: false,
        tmapAvailable: true,
      }),
      sameEdgeMatch: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        edgeRelation: 'same',
        startEdgeEndpoint: startEndpoint,
        goalEdgeEndpoint: goalEndpoint,
      }),
      reversedEdgeMatch: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        edgeRelation: 'reversed',
        startEdgeEndpoint: startEndpoint,
        goalEdgeEndpoint: goalEndpoint,
      }),
      findPathFailed: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        pathFindSucceeded: false,
      }),
      findPath199: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        pathFindSucceeded: true,
        pathFindNodes: longPath.slice(0, 199),
      }),
      findPath200: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        pathFindSucceeded: true,
        pathFindNodes: longPath.slice(0, 200),
      }),
      findPath205: modelGetPathOnRail({
        startPoint: origin,
        goalPoint: goal,
        pathFindSucceeded: true,
        pathFindNodes: longPath,
      }),
    },
    getPath: {
      delta19Throttled: modelGetPath({
        pulse: 29,
        lastRequestPulse: 10,
        targetPoint: goal,
        cachedTarget: origin,
        currentPosition: origin,
        activePathNode: goal,
      }),
      delta20Enqueue: modelGetPath({
        pulse: 30,
        lastRequestPulse: 10,
        targetPoint: goal,
        cachedTarget: origin,
        currentPosition: origin,
        activePathNode: goal,
      }),
      wrapThrottled: modelGetPath({
        pulse: 0,
        lastRequestPulse: 59999,
        targetPoint: goal,
        cachedTarget: origin,
        currentPosition: origin,
        activePathNode: goal,
      }),
      cachedSingle: modelGetPath({
        pulse: 20,
        lastRequestPulse: 0,
        targetPoint: goal,
        cachedTarget: goal,
        pathLength: 1,
        currentPosition: origin,
        activePathNode: goal,
      }),
      cachedNearBoundary: modelGetPath({
        pulse: 20,
        lastRequestPulse: 0,
        targetPoint: goal,
        cachedTarget: goal,
        pathLength: 3,
        pathIndex: 1,
        currentPosition: origin,
        activePathNode: { x: 15, y: 0, z: 0 },
      }),
      cachedAboveBoundary: modelGetPath({
        pulse: 20,
        lastRequestPulse: 0,
        targetPoint: goal,
        cachedTarget: goal,
        pathLength: 3,
        pathIndex: 1,
        currentPosition: origin,
        activePathNode: { x: 15, y: 1, z: 0 },
      }),
      cacheIndexAtEnd: modelGetPath({
        pulse: 20,
        lastRequestPulse: 0,
        targetPoint: goal,
        cachedTarget: goal,
        pathLength: 3,
        pathIndex: 3,
        currentPosition: origin,
        activePathNode: origin,
      }),
      queue4999: modelGetPath({
        pulse: 20,
        lastRequestPulse: 0,
        targetPoint: goal,
        cachedTarget: origin,
        currentPosition: origin,
        activePathNode: goal,
        queueCount: 4999,
      }),
      queue5000: modelGetPath({
        pulse: 20,
        lastRequestPulse: 0,
        targetPoint: goal,
        cachedTarget: origin,
        currentPosition: origin,
        activePathNode: goal,
        queueCount: 5000,
        railResult: 3,
      }),
    },
    queue: {
      basic: modelPathQueue({
        initialItems: [1, 2],
        enqueue: [3],
        dequeueCount: 1,
      }),
      fullOverwrite: modelPathQueue({
        initialItems: Array.from(
          { length: PATHFINDING_MODEL_CONSTANTS.queueCapacity },
          (_, index) => index,
        ),
        enqueue: [PATHFINDING_MODEL_CONSTANTS.queueCapacity],
      }),
      empty: modelPathQueue({ initialItems: [], dequeueCount: 1 }),
    },
    worker: {
      drain49: planPathQueueDrain({ accumulated: 49, queueCount: 4000 }),
      drainPressure: planPathQueueDrain({ accumulated: 50, queueCount: 4001 }),
      drainStop: planPathQueueDrain({ accumulated: 50, queueCount: 4000 }),
      drainEmpty: planPathQueueDrain({ accumulated: 0, queueCount: 0 }),
      singleRailZero: modelPathWorker({
        mode: 'single',
        queue: [queue[0]],
        objects: { 1: railZeroObject },
      }),
      singleRailSolved: modelPathWorker({
        mode: 'single',
        queue: [queue[0]],
        objects: { 1: solvedObject },
      }),
      budgetAfterElapsed: modelPathWorker({
        mode: 'single',
        queue: [
          { spawnId: 1, requestPulse: 1234, goal: origin },
          { spawnId: 2, requestPulse: 1234, goal: pointA },
          { spawnId: 3, requestPulse: 1234, goal: pointB },
        ],
        objects: budgetObjects,
      }),
      invalidPulse: modelPathWorker({
        mode: 'single',
        queue: [{
          spawnId: 1,
          requestPulse: 9999,
          goal: origin,
        }],
        objects: { 1: railZeroObject },
      }),
      threadSleep: modelPathWorker({
        mode: 'thread',
        queue: [],
        objects: {},
        maxIdleSleeps: 1,
      }),
      threadStop: modelPathWorker({
        mode: 'thread',
        queue: [queue[0]],
        objects: { 1: threadZeroObject },
        stopGlobal: true,
        maxIdleSleeps: 0,
      }),
      threadParentMissing: modelPathWorker({
        mode: 'thread',
        queue: [queue[0]],
        objects: { 1: railZeroObject },
        maxIdleSleeps: 0,
      }),
      threadRailZero: modelPathWorker({
        mode: 'thread',
        queue: [queue[0]],
        objects: { 1: threadZeroObject },
        maxIdleSleeps: 0,
      }),
      threadSolvedLog: modelPathWorker({
        mode: 'thread',
        queue: [queue[0]],
        objects: { 1: threadSolvedObject },
        maxIdleSleeps: 0,
      }),
    },
    patrol: {
      nodes: [
        { wait: 9 },
        { wait: 12 },
        { wait: 14 },
        { wait: 7 },
      ],
      nextMiddle: modelPatrolStep({ index: 0, length: 4, nodes: [
        { wait: 9 },
        { wait: 12 },
        { wait: 14 },
        { wait: 7 },
      ] }),
      nextAtLast: modelPatrolStep({ index: 3, length: 4, nodes: [
        { wait: 9 },
        { wait: 12 },
        { wait: 14 },
        { wait: 7 },
      ] }),
      reverseAfterLast: modelPatrolStep({
        index: 3,
        length: 4,
        reverseFlag: true,
        nodes: [{ wait: 9 }, { wait: 12 }, { wait: 14 }, { wait: 7 }],
      }),
      prevMiddle: modelPatrolStep({
        index: 2,
        length: 4,
        reverseFlag: true,
        nodes: [{ wait: 9 }, { wait: 12 }, { wait: 14 }, { wait: 7 }],
      }),
      prevAtZero: modelPatrolStep({
        index: 0,
        length: 4,
        reverseFlag: true,
        nodes: [{ wait: 9 }, { wait: 12 }, { wait: 14 }, { wait: 7 }],
      }),
      waitBelow: modelPrevPatrolWait({
        nodes: [{ wait: 9 }, { wait: 12 }, { wait: 14 }, { wait: 7 }],
        index: 0,
        distance: 30,
      }),
      waitBoundary: modelPrevPatrolWait({
        nodes: [{ wait: 9 }, { wait: 12 }, { wait: 14 }, { wait: 7 }],
        index: 0,
        distance: 30.517578125,
      }),
      waitRandom: modelPrevPatrolWait({
        nodes: [],
        distance: 0,
        randomValue: 9,
      }),
      goalNext: modelSpawnGetNewGoalPoint({
        type: 4,
        hasPatrol: true,
        reverseFlag: false,
      }),
      goalPrev: modelSpawnGetNewGoalPoint({
        type: 4,
        hasPatrol: true,
        reverseFlag: true,
      }),
      goalRandom: modelSpawnGetNewGoalPoint({
        type: 4,
        hasPatrol: false,
        randomWalkMode: 2,
      }),
      goalNone: modelSpawnGetNewGoalPoint({
        type: 0x16,
        hasPatrol: true,
        randomWalkMode: 0,
      }),
    },
    tmapKill: {
      inBounds: modelTmapPreflight({
        startX: 0,
        startY: 0,
        goalX: 99,
        goalY: 99,
        width: 100,
        height: 100,
      }),
      xOut: modelTmapPreflight({
        startX: -1,
        startY: 0,
        goalX: 99,
        goalY: 99,
        width: 100,
        height: 100,
      }),
      killType4: modelPathKillSpawn({
        typeWord: 4,
        hasOwner18: true,
        hasOwner1c: true,
        flags170: 0x10,
      }),
      killOtherType: modelPathKillSpawn({
        typeWord: 6,
        hasOwner18: true,
        hasOwner1c: true,
        flags170: 0x10,
      }),
    },
    lifecycle: {
      event12,
      event13: modelEventEffectGroup3c({
        groups: event12.groups,
        effectType: 0x0d,
        lowId: 20,
        highId: 100,
      }),
      invalidEvent: modelEventEffectGroup3c({
        groups: eventGroups,
        effectType: 0x63,
        lowId: 0,
        highId: 100,
      }),
      validNonGroupEvent: modelEventEffectGroup3c({
        groups: eventGroups,
        effectType: 0x01,
        lowId: 0,
        highId: 100,
      }),
      respawnPreservesBlock: modelMakeSpawngroupRespawn({
        group: { id: 77, block3c: 1 },
        now: 500,
      }),
      respawnMissing: modelMakeSpawngroupRespawn({
        group: null,
        now: 500,
      }),
      repopActiveSkip: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: { ...repopBase, active2c: 1 },
      }),
      repopNoEventSkip: modelRepopCheck({
        now: 500,
        isEventActive: false,
        group: repopBase,
      }),
      repopIntervalSkip: modelRepopCheck({
        now: 499,
        isEventActive: true,
        group: repopBase,
      }),
      repopAtInterval: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: repopBase,
      }),
      repopBlockedSkip: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: { ...repopBase, block3c: 1 },
      }),
      repopItem: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: { ...repopBase, kind0c: 5 },
      }),
      repopObject: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: { ...repopBase, kind0c: 8 },
      }),
      repopMoney: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: { ...repopBase, kind0c: 9 },
      }),
      repopUnknownKind: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: { ...repopBase, kind0c: 7 },
      }),
      repopLinkmob: modelRepopCheck({
        now: 500,
        isEventActive: true,
        group: {
          ...repopBase,
          kind4: 2,
          linkmobResult: 0x12345,
        },
      }),
    },
  };
}

export function modelExpectations(models) {
  const same = (left, right) => isDeepStrictEqual(left, right);
  return [
    ['model.optimize.single-unchanged', same(models.optimize.singleUnchanged.path, [{ x: 0, y: 0, z: 0 }]) && models.optimize.singleUnchanged.changed === false, '单节点路径直接返回且不改变 b46'],
    ['model.optimize.too-long-unchanged', same(models.optimize.tooLongUnchanged.path, Array.from({ length: 200 }, (_, index) => ({ x: index, y: index, z: index }))) && models.optimize.tooLongUnchanged.b46 === 200, 'b46=200 超过 199 时不调用 closest-point 优化'],
    ['model.optimize.short-circuit', same(models.optimize.shortCircuit.path, [{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, { x: 7, y: 8, z: 9 }]) && models.optimize.shortCircuit.shortCircuited === true, 'x87 门命中时保留原路径'],
    ['model.optimize.collapse-two', same(models.optimize.collapseTwo.path, [{ x: 11, y: 12, z: 13 }, { x: 7, y: 8, z: 9 }]) && models.optimize.collapseTwo.pathLength === 2, 'closest-point 返回 0 时写 out + 旧尾节点并置 b46=2'],
    ['model.optimize.collapse-one', same(models.optimize.collapseOne.path, [{ x: 11, y: 12, z: 13 }]) && models.optimize.collapseOne.pathLength === 1, 'closest-point 返回 2 时仅写 out 并置 b46=1'],
    ['model.optimize.result-one', models.optimize.resultOneUnchanged.pathLength === 3 && models.optimize.resultOneUnchanged.changed === false, 'closest-point 返回 1 时保留原路径'],

    ['model.rail.no-start-edge-tmap', models.rail.noStartEdgeTmap.route === 'get_path_on_tmap' && models.rail.noStartEdgeTmap.tmapCalled === true, '起始点无 closest edge 且 tmap globals 均非零时转入 get_path_on_tmap'],
    ['model.rail.no-start-edge-goal-only', models.rail.noStartEdgeNoTmap.b46 === 1 && same(models.rail.noStartEdgeNoTmap.path, [{ x: 10, y: 20, z: 30 }]), '起始点无 closest edge 且 tmap 不可用时写 goal 为 node0'],
    ['model.rail.no-goal-edge-tmap', models.rail.noGoalEdgeTmap.route === 'get_path_on_tmap' && models.rail.noGoalEdgeTmap.tmapCalled === true, '目标点无 closest edge 时转入 get_path_on_tmap'],
    ['model.rail.edge-match', models.rail.sameEdgeMatch.b46 === 3 && models.rail.sameEdgeMatch.route === 'rail-edge-match' && same(models.rail.sameEdgeMatch.path, [{ x: -1, y: 2, z: 3 }, { x: 8, y: 9, z: 10 }, { x: 10, y: 20, z: 30 }]), '同向 edge 匹配写 start endpoint、goal endpoint、goal 三节点'],
    ['model.rail.edge-reversed', models.rail.reversedEdgeMatch.b46 === 3 && models.rail.reversedEdgeMatch.edgeMatched === true, '反向 edge 匹配走同一三节点路径并优化'],
    ['model.rail.find-path-failed', models.rail.findPathFailed.b46 === 1 && models.rail.findPathFailed.goalOnly === true, 'find_path 失败时退回 goal-only 并置 b46=1'],
    ['model.rail.find-path-199', models.rail.findPath199.pathLength === 200 && same(models.rail.findPath199.path[199], { x: 10, y: 20, z: 30 }), '199 个 A* 节点后补入 goal，最大 200 节点'],
    ['model.rail.find-path-200', models.rail.findPath200.pathLength === 200 && same(models.rail.findPath200.path[199], { x: 199, y: 200, z: 201 }), '200 个 A* 节点已占满路径，不再追加 goal'],
    ['model.rail.find-path-205', models.rail.findPath205.pathLength === 200 && same(models.rail.findPath205.path[199], { x: 199, y: 200, z: 201 }), '超过 200 个 A* 节点时截断到 200'],

    ['model.getPath.throttle-19', models.getPath.delta19Throttled.throttled === true && models.getPath.delta19Throttled.elapsed === 19, 'pulse 差 <=19 直接返回 0 且不更新 b44'],
    ['model.getPath.delta-20-enqueue', models.getPath.delta20Enqueue.action === 'enqueue' && models.getPath.delta20Enqueue.stateMark === 1, 'pulse 差为 20 时进入队列路径并置 b4d=1'],
    ['model.getPath.wrap', models.getPath.wrapThrottled.throttled === true && models.getPath.wrapThrottled.elapsed === 1, '负 pulse 差加 60000 后仍需严格大于 19'],
    ['model.getPath.cached-single', models.getPath.cachedSingle.action === 'reuse-cached-single' && models.getPath.cachedSingle.result === 1, '目标未变且 b46=1 时直接返回缓存路径'],
    ['model.getPath.cached-near-boundary', models.getPath.cachedNearBoundary.action === 'reuse-cached-near-node' && models.getPath.cachedNearBoundary.distanceSq === 225, '当前节点 2D 距离平方等于 225 时复用缓存'],
    ['model.getPath.cached-above-boundary', models.getPath.cachedAboveBoundary.action === 'enqueue' && models.getPath.cachedAboveBoundary.distanceSq === 226, '当前节点 2D 距离平方 226 时不能复用缓存'],
    ['model.getPath.cached-index-at-end', models.getPath.cacheIndexAtEnd.action === 'enqueue', 'b48 不小于 b46 时不能复用缓存'],
    ['model.getPath.queue-4999', models.getPath.queue4999.action === 'enqueue' && models.getPath.queue4999.stateMark === 1, '队列计数 4999 时仍入队'],
    ['model.getPath.queue-5000', models.getPath.queue5000.action === 'queue-full-direct-rail' && models.getPath.queue5000.stateMark === 2 && models.getPath.queue5000.result === 3, '队列计数 5000 时绕过队列直接 rail 并返回长度'],

    ['model.queue.basic', same(models.queue.basic.dequeued, [1]) && same(models.queue.basic.remaining, [2, 3]), '队列按 FIFO 出队并入队'],
    ['model.queue.full-overwrite', same(models.queue.fullOverwrite.overwritten, [0]) && models.queue.fullOverwrite.remaining.length === 5000 && models.queue.fullOverwrite.remaining[0] === 1 && models.queue.fullOverwrite.remaining[4999] === 5000, '满 5000 槽时新条目覆盖最旧条目并维持计数 5000'],
    ['model.queue.empty', same(models.queue.empty.dequeued, []) && models.queue.empty.count === 0, '空队列出队返回空结果'],

    ['model.worker.drain-49', models.worker.drain49.action === 'dequeue', '单队列累计耗时 <=49 时继续出队'],
    ['model.worker.drain-pressure', models.worker.drainPressure.action === 'dequeue', '累计耗时 >49 但队列计数 >4000 时仍继续出队'],
    ['model.worker.drain-stop', models.worker.drainStop.action === 'stop-budget', '累计耗时 >49 且队列计数 <=4000 时停止本轮'],
    ['model.worker.drain-empty', models.worker.drainEmpty.action === 'stop-empty', '空队列立即停止'],
    ['model.worker.single-rail-zero', models.worker.singleRailZero.processed.length === 1 && models.worker.singleRailZero.states['1'] === 1 && models.worker.singleRailZero.accumulated === 5 && models.worker.singleRailZero.processed[0].goalWritten === true, '单队列候选 rail 返回 0 时保持 b4d=1、写 goal 并累计耗时'],
    ['model.worker.single-rail-solved', models.worker.singleRailSolved.states['1'] === 2 && models.worker.singleRailSolved.logs.length === 1, '单队列候选 rail 非零时置 b4d=2，耗时 >10 记日志'],
    ['model.worker.single-budget', models.worker.budgetAfterElapsed.iterations === 2 && models.worker.budgetAfterElapsed.remaining.length === 1 && models.worker.budgetAfterElapsed.accumulated === 60 && models.worker.budgetAfterElapsed.stopReason === 'stop-budget', '单队列每项完成后用 16-bit 累计耗时控制下一项'],
    ['model.worker.invalid-pulse', models.worker.invalidPulse.skipped.length === 1 && models.worker.invalidPulse.skipped[0].reason === 'pulse-mismatch' && models.worker.invalidPulse.accumulated === 0, 'pulse 不匹配的队列条目被消耗但不累计耗时'],
    ['model.worker.thread-sleep', models.worker.threadSleep.idleSleeps === 1 && models.worker.threadSleep.stopReason === 'idle-sleep-limit', '线程 worker 空队列调用 100000us sleep 后继续轮询'],
    ['model.worker.thread-stop', models.worker.threadStop.stopReason === 'global-stop' && models.worker.threadStop.iterations === 0 && models.worker.threadStop.remaining.length === 1, '全局停止标志非零时线程 worker 先退出'],
    ['model.worker.thread-parent-missing', models.worker.threadParentMissing.skipped.length === 1 && models.worker.threadParentMissing.skipped[0].reason === 'parent14-missing', '线程 worker 额外要求 spawn+0x14 非空'],
    ['model.worker.thread-rail-zero', models.worker.threadRailZero.states['1'] === 2 && models.worker.threadRailZero.processed[0].mutexLocked === true && models.worker.threadRailZero.processed[0].mutexUnlocked === true, '线程 worker 无论 rail 返回值均在锁内写 b4d=2'],
    ['model.worker.thread-log', models.worker.threadSolvedLog.logs.length === 1 && models.worker.threadSolvedLog.logs[0].elapsed === 12, '线程 worker 耗时 >10 时记录日志'],

    ['model.patrol.next-middle', models.patrol.nextMiddle.b4a === 1 && models.patrol.nextMiddle.reverseFlag === 0 && models.patrol.nextMiddle.reversal === false, '正向巡逻中间节点递增 b4a'],
    ['model.patrol.next-last-bounce', models.patrol.nextAtLast.b4a === 3 && models.patrol.nextAtLast.reverseFlag === 1 && models.patrol.nextAtLast.loadedIndex === 3 && models.patrol.nextAtLast.reversal === true, '正向到达末节点越界后反向并重复加载末节点'],
    ['model.patrol.reverse-after-last', models.patrol.reverseAfterLast.b4a === 2 && models.patrol.reverseAfterLast.reverseFlag === 1, '反向标志置位后的下一 tick 从末节点退到前一个节点'],
    ['model.patrol.prev-middle', models.patrol.prevMiddle.b4a === 1 && models.patrol.prevMiddle.reverseFlag === 1, '反向巡逻中间节点递减 b4a'],
    ['model.patrol.prev-zero-bounce', models.patrol.prevAtZero.b4a === 0 && models.patrol.prevAtZero.reverseFlag === 0 && models.patrol.prevAtZero.reversal === true, '反向到达 0 越界到 0xffff 后正向回 0 并重复首节点'],
    ['model.patrol.wait-below', models.patrol.waitBelow.source === 'previous-node' && models.patrol.waitBelow.value === 7 && models.patrol.waitBelow.previousIndex === 3, '距离严格小于 30.517578125 时返回上一巡逻节点等待值'],
    ['model.patrol.wait-boundary', models.patrol.waitBoundary.source === 'default-5' && models.patrol.waitBoundary.value === 5, '距离等于 30.517578125 时走默认等待 5'],
    ['model.patrol.wait-random', models.patrol.waitRandom.source === 'random-0..15' && models.patrol.waitRandom.value === 9, '无巡逻路径时随机等待 0..15'],
    ['model.patrol.goal-next', models.patrol.goalNext.call === 'get_next_patrol_node' && models.patrol.goalNext.result === 1, 'type 4 且有巡逻、b4c=0 时取 next'],
    ['model.patrol.goal-prev', models.patrol.goalPrev.call === 'get_prev_patrol_node' && models.patrol.goalPrev.result === 1, 'type 4 且有巡逻、b4c!=0 时取 prev'],
    ['model.patrol.goal-random', models.patrol.goalRandom.call === 'spawn_generate_randomwalk_goal' && models.patrol.goalRandom.randomWalkCalled === true, 'type 4 无巡逻且 b1c4=2 时随机游走'],
    ['model.patrol.goal-none', models.patrol.goalNone.result === 0 && models.patrol.goalNone.call === null, '不满足 type 4/巡逻/随机游走时返回 0'],

    ['model.tmap.in-bounds', models.tmapKill.inBounds.inBounds === true && models.tmapKill.inBounds.killSpawn === false, '四点边界均在半开区间内时继续地图寻路'],
    ['model.tmap.x-out', models.tmapKill.xOut.inBounds === false && models.tmapKill.xOut.b46 === 1 && models.tmapKill.xOut.killSpawn === true, '任一边界失败时写 b46=1 并调用 path_kill_spawn'],
    ['model.kill.type4-owned-pet', same(models.tmapKill.killType4.calls, ['master_order_debuffcharm_pet', 'owner_order_despawn_pet', 'send_zone_despawn_to_visible', 'session_clear_vis_dirty', 'spawn_despawn_event']) && models.tmapKill.killType4.flags170 === 0x210, 'type4 且 owner 字段非零时先通知 master/owner，再执行公共 despawn 链'],
    ['model.kill.other-type-common', same(models.tmapKill.killOtherType.calls, ['send_zone_despawn_to_visible', 'session_clear_vis_dirty', 'spawn_despawn_event']) && models.tmapKill.killOtherType.flags170 === 0x210, '非 type4 跳过宠物归属清理但仍执行公共 despawn 链'],

    ['model.lifecycle.event12-range', same(models.lifecycle.event12.groups.map((group) => group.block3c), [0, 1, 1]) && same(models.lifecycle.event12.changedIndices, [1]), 'effect type 0x0c 仅将 id 区间内 group+0x3c 置 1'],
    ['model.lifecycle.event13-range', same(models.lifecycle.event13.groups.map((group) => group.block3c), [0, 0, 0]) && same(models.lifecycle.event13.changedIndices, [1, 2]), 'effect type 0x0d 仅将 id 区间内 group+0x3c 清 0'],
    ['model.lifecycle.invalid-event', models.lifecycle.invalidEvent.result === 0 && models.lifecycle.invalidEvent.eventMemoryCleared === true && models.lifecycle.invalidEvent.eventCountDecremented === false, '非法 effect type 清事件内存但提前返回，不递减全局计数'],
    ['model.lifecycle.valid-non-range-event', models.lifecycle.validNonGroupEvent.result === 1 && models.lifecycle.validNonGroupEvent.eventCountDecremented === true && models.lifecycle.validNonGroupEvent.changedIndices.length === 0, '合法非 12/13 event 不改 group+0x3c，但在返回前清内存并递减计数'],
    ['model.lifecycle.respawn-preserves-block', models.lifecycle.respawnPreservesBlock.active2c === 0 && models.lifecycle.respawnPreservesBlock.lastTime30 === 500 && models.lifecycle.respawnPreservesBlock.block3cPreserved === 1, 'make_spawngroup_respawn 只清 active2c 与写 time，不动 group+0x3c'],
    ['model.lifecycle.respawn-missing', models.lifecycle.respawnMissing.assertFailed === true, '找不到 group 时 make_spawngroup_respawn 走断言失败路径'],
    ['model.lifecycle.repop-active', models.lifecycle.repopActiveSkip.action === 'skip-active2c' && !models.lifecycle.repopActiveSkip.respawnStarted, 'group+0x2c 非零时跳过重生'],
    ['model.lifecycle.repop-no-event', models.lifecycle.repopNoEventSkip.action === 'skip-no-event', 'isEvent 为 0 时跳过重生'],
    ['model.lifecycle.repop-interval', models.lifecycle.repopIntervalSkip.action === 'skip-interval', 'now-time30 小于 interval28 时跳过重生'],
    ['model.lifecycle.repop-at-interval', models.lifecycle.repopAtInterval.call === 'spawn_npc_in_group' && models.lifecycle.repopAtInterval.active2c === 1, 'now-time30 等于 interval28 时允许重生并置 active2c=1'],
    ['model.lifecycle.repop-blocked', models.lifecycle.repopBlockedSkip.action === 'skip-block3c', 'group+0x3c 非零时跳过重生'],
    ['model.lifecycle.repop-kinds', models.lifecycle.repopItem.call === 'spawn_item_in_group' && models.lifecycle.repopObject.call === 'spawn_object_in_group' && models.lifecycle.repopMoney.call === 'spawn_money_in_group', 'kind0c=5/8/9 分别调用 item/object/money 重生'],
    ['model.lifecycle.repop-unknown', models.lifecycle.repopUnknownKind.action === 'set-active-no-dispatch' && models.lifecycle.repopUnknownKind.active2c === 1, '未知 kind0c 仍将 active2c 置 1 但不分派重生'],
    ['model.lifecycle.repop-linkmob', models.lifecycle.repopLinkmob.call === 'spawn_linkmob_in_group' && models.lifecycle.repopLinkmob.active2c === 0x2345, 'kind4 非零时调用 linkmob 并把 16-bit 返回值写入 active2c'],
  ];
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

function hexToInt(value) {
  if (!/^(?:0x)?[0-9a-fA-F]+$/.test(String(value))) {
    throw new Error(`invalid hexadecimal integer: ${value}`);
  }
  return Number.parseInt(String(value).replace(/^0x/, ''), 16);
}

function uniqueFunctionSymbol(elf, name) {
  const matches = elf.symbolByName.get(name) ?? [];
  if (matches.length !== 1) {
    throw new Error(`expected one symbol for ${name}, got ${matches.length}`);
  }
  return matches[0];
}

function dynamicSymbolNames(elf) {
  const symbolTable = elf.sectionByName.get('.dynsym');
  const stringTable = elf.sections[symbolTable.link];
  const names = [];
  for (let index = 0; index < symbolTable.size / symbolTable.entrySize; index += 1) {
    const base = symbolTable.offset + index * symbolTable.entrySize;
    const nameOffset = elf.buffer.readUInt32LE(base);
    const name = nameOffset === 0
      ? ''
      : readCString(elf.buffer, stringTable.offset + nameOffset);
    names.push({
      index,
      name,
      value: elf.buffer.readUInt32LE(base + 4),
      size: elf.buffer.readUInt32LE(base + 8),
    });
  }
  return names;
}

function inspectDecodedText(elf) {
  const text = elf.sectionByName.get('.text');
  const functions = elf.symbols.filter(
    (symbol) =>
      symbol.type === 2
      && symbol.size > 0
      && symbol.sectionIndex === text.index,
  );
  const allCalls = [];
  const groupHits = [];
  const allDisplacedHits = [];
  const decodeErrors = [];
  let instructionCount = 0;
  for (const symbol of functions) {
    let instructions;
    try {
      instructions = decodeFunction(elf, symbol);
    } catch (error) {
      decodeErrors.push({
        name: symbol.name,
        address: hex(symbol.value),
        error: error?.message ?? String(error),
      });
      continue;
    }
    instructionCount += instructions.length;
    for (const instruction of instructions) {
      if (instruction.kind === 'call') {
        const targetSymbol = elf.symbolByAddress.get(instruction.relativeTarget);
        allCalls.push({
          source: symbol.name,
          site: instruction.va,
          siteHex: hex(instruction.va),
          target: instruction.relativeTarget,
          targetHex: hex(instruction.relativeTarget),
          targetName: targetSymbol?.name ?? null,
          bytes: instruction.bytes,
        });
      }
      if (instruction.memory?.displacement === 0x3c) {
        const hit = {
          function: symbol.name,
          va: hex(instruction.va),
          bytes: instruction.bytes,
        };
        allDisplacedHits.push(hit);
        if (
          [
            '0x08057300',
            '0x08061e2e',
            '0x08063ddc',
            '0x08063e38',
          ].includes(hit.va)
        ) {
          groupHits.push(hit);
        }
      }
    }
  }
  allDisplacedHits.sort((left, right) =>
    hexToInt(left.va) - hexToInt(right.va),
  );
  groupHits.sort((left, right) => hexToInt(left.va) - hexToInt(right.va));
  const expectedGroupSet = new Set(
    GROUP3C_CENSUS_SPEC.groupHits.map((entry) => entry.va),
  );
  const otherHits = allDisplacedHits.filter(
    (entry) => !expectedGroupSet.has(entry.va),
  );
  const orderedText = allDisplacedHits
    .map((entry) => `${entry.va}:${entry.bytes}\n`)
    .join('');
  const otherText = otherHits
    .map((entry) => `${entry.va}:${entry.bytes}\n`)
    .join('');
  return {
    functions,
    instructionCount,
    decodeErrors,
    allCalls,
    allDisplacedHits,
    groupHits,
    otherHits,
    orderedHash: sha256(orderedText),
    otherHash: sha256(otherText),
  };
}

export function verifyMobRailPathPatrolEvidence() {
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
    'dependency.input-set',
    'frozen input ids and logical paths are unique',
    new Set(INPUT_SPECS.map((spec) => spec.id)).size === INPUT_SPECS.length
      && new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size
        === INPUT_SPECS.length,
    {
      count: INPUT_SPECS.length,
      ids: INPUT_SPECS.map((spec) => spec.id),
    },
  );

  const zoned = loaded.get('zoned');
  if (!zoned) {
    throw new Error('canonical zoned ELF input is unavailable');
  }
  const elf = new Elf32Image(zoned, 'zoned');
  const decodedText = inspectDecodedText(elf);

  collector.add(
    'elf.header',
    'elf.header.type',
    'ELF type is ET_EXEC (2)',
    elf.type === 2,
    elf.type,
  );
  collector.add(
    'elf.header',
    'elf.header.machine',
    'ELF machine is EM_386 (3)',
    elf.machine === 3,
    elf.machine,
  );
  collector.add(
    'elf.header',
    'elf.header.entry',
    'entry point is 0x0804a250',
    elf.entry === TEXT_START,
    hex(elf.entry),
  );
  collector.add(
    'elf.header',
    'elf.header.program-headers',
    'ELF has 6 program headers',
    elf.programHeaderCount === 6,
    elf.programHeaderCount,
  );
  collector.add(
    'elf.header',
    'elf.header.section-headers',
    'ELF has 29 section headers',
    elf.sectionHeaderCount === 29,
    elf.sectionHeaderCount,
  );

  const loadSegments = elf.programHeaders.filter((segment) => segment.type === 1);
  collector.add(
    'elf.program-header',
    'elf.program-header.load-count',
    'exactly two PT_LOAD segments are present',
    loadSegments.length === 2,
    loadSegments.length,
  );
  collector.add(
    'elf.program-header',
    'elf.program-header.first-load',
    'first PT_LOAD maps file offset 0 to base 0x08048000 with file size 0x11e4e2',
    isDeepStrictEqual(loadSegments[0], {
      type: 1,
      offset: 0,
      virtualAddress: 0x08048000,
      fileSize: 1_172_706,
      memorySize: 1_172_706,
      flags: 5,
      alignment: 4096,
    }),
    loadSegments[0] ?? null,
  );
  collector.add(
    'elf.program-header',
    'elf.program-header.second-load',
    'second PT_LOAD maps offset 0x11f000 to 0x08167000 with bss memory size 0x17c67cc0',
    isDeepStrictEqual(loadSegments[1], {
      type: 1,
      offset: 1_175_552,
      virtualAddress: 0x08167000,
      fileSize: 78_272,
      memorySize: 398_884_032,
      flags: 6,
      alignment: 4096,
    }),
    loadSegments[1] ?? null,
  );

  const sectionEvidence = SECTION_SPECS.map((spec) => {
    const summary = elf.sectionSummary(spec.name);
    const pass =
      summary.type === spec.type
      && summary.address === spec.address
      && summary.offset === spec.offset
      && summary.size === spec.size
      && summary.sha256 === spec.sha256;
    collector.add(
      'elf.section',
      `elf.section.${spec.id}`,
      `${spec.name} metadata and bytes match frozen address/offset/size/SHA-256`,
      pass,
      summary,
    );
    return {
      ...spec,
      addressHex: hex(spec.address),
      offsetHex: hex(spec.offset),
      observed: summary,
    };
  });

  collector.add(
    'elf.symbol',
    'elf.symbol.total-count',
    'symtab contains 3862 symbols including null entry',
    elf.symbols.length === 3862,
    elf.symbols.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.text-function-count',
    '.text contains 2982 local function symbols with positive st_size',
    decodedText.functions.length === GROUP3C_CENSUS_SPEC.textFunctionCount,
    decodedText.functions.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.text-decode-count',
    'all 2982 .text functions decode without error',
    decodedText.decodeErrors.length === 0,
    {
      decoded: decodedText.functions.length - decodedText.decodeErrors.length,
      errors: decodedText.decodeErrors,
    },
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.instruction-count',
    '.text symbols decode to 301102 instructions',
    decodedText.instructionCount === GROUP3C_CENSUS_SPEC.instructionCount,
    decodedText.instructionCount,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.function-spec-count',
    '35 frozen function symbols are declared',
    FUNCTION_SPECS.length === 35,
    FUNCTION_SPECS.length,
  );
  collector.add(
    'elf.symbol',
    'elf.symbol.function-spec-unique',
    'frozen function names and addresses are unique',
    new Set(FUNCTION_SPECS.map((spec) => spec.name)).size === FUNCTION_SPECS.length
      && new Set(FUNCTION_SPECS.map((spec) => spec.address)).size
        === FUNCTION_SPECS.length,
    {
      count: FUNCTION_SPECS.length,
      names: FUNCTION_SPECS.map((spec) => spec.name),
    },
  );

  const dynamicSymbols = dynamicSymbolNames(elf);
  const dynamicNames = dynamicSymbols.map((entry) => entry.name).filter(Boolean);
  const requiredImports = [
    'usleep',
    'pthread_mutex_lock',
    'pthread_mutex_unlock',
    'pthread_mutex_destroy',
  ];
  collector.add(
    'elf.dynamic-symbol',
    'elf.dynamic-symbol.entry-count',
    '.dynsym contains 147 entries with 146 non-empty names',
    dynamicSymbols.length === 147 && dynamicNames.length === 146,
    {
      entries: dynamicSymbols.length,
      names: dynamicNames.length,
    },
  );
  collector.add(
    'elf.dynamic-symbol',
    'elf.dynamic-symbol.required-runtime-imports',
    '.dynsym includes usleep and pthread mutex lock/unlock/destroy',
    requiredImports.every((name) => dynamicNames.includes(name)),
    requiredImports.map((name) => ({
      name,
      present: dynamicNames.includes(name),
    })),
  );
  collector.add(
    'elf.dynamic-symbol',
    'elf.dynamic-symbol.no-pthread-create',
    'neither .dynsym nor .symtab imports or defines pthread_create',
    !elf.symbols.some((symbol) => symbol.name === 'pthread_create')
      && !dynamicNames.includes('pthread_create'),
    {
      symtabMatches: elf.symbols
        .filter((symbol) => symbol.name.includes('pthread_create'))
        .map((symbol) => symbol.name),
      dynsymMatches: dynamicNames.filter((name) => name.includes('pthread_create')),
    },
  );
  collector.add(
    'elf.dynamic-symbol',
    'elf.dynamic-symbol.no-direct-call-pthread-create',
    'no decoded direct call targets pthread_create',
    decodedText.allCalls.every(
      (call) => !(call.targetName ?? '').includes('pthread_create'),
    ),
    decodedText.allCalls.filter(
      (call) => (call.targetName ?? '').includes('pthread_create'),
    ),
  );

  const spanEvidence = FUNCTION_SPECS.map((spec) => {
    const matches = elf.symbolByName.get(spec.name) ?? [];
    const symbol = matches.length === 1 ? matches[0] : null;
    let spanBytes = null;
    let decodeError = null;
    let instructions = [];
    if (symbol) {
      try {
        spanBytes = elf.readVirtual(symbol.value, spec.spanSize);
        instructions = decodeFunction(elf, symbol);
      } catch (error) {
        decodeError = error?.message ?? String(error);
      }
    }
    const spanHash = spanBytes ? sha256(spanBytes) : null;
    const decodedBytes = instructions.reduce(
      (total, instruction) => total + instruction.size,
      0,
    );
    const paddingBytes = symbol && spanBytes
      ? spanBytes.subarray(symbol.size)
      : Buffer.alloc(0);
    const spanPass =
      symbol !== null
      && symbol.value === spec.address
      && symbol.size === spec.size
      && spanBytes?.length === spec.spanSize
      && spanHash === spec.spanSha256;
    collector.add(
      'elf.span',
      `elf.span.${spec.name}`,
      `${spec.name} symbol address/st_size/spanSize/span SHA-256 match frozen spec`,
      spanPass,
      {
        symbolMatches: matches.length,
        addressHex: symbol ? hex(symbol.value) : null,
        stSize: symbol?.size ?? null,
        spanSize: spanBytes?.length ?? null,
        spanSha256: spanHash,
      },
    );
    const decodePass =
      decodeError === null
      && instructions.length > 0
      && decodedBytes === spec.size
      && (
        instructions.length === 0
        || instructions[instructions.length - 1].va
          + instructions[instructions.length - 1].size
          === spec.address + spec.size
      );
    collector.add(
      'elf.decode',
      `elf.decode.${spec.name}`,
      `${spec.name} decodes byte-exactly across st_size`,
      decodePass,
      {
        instructions: instructions.length,
        decodedBytes,
        decodeError,
      },
    );
    const transcript = instructions
      .map((instruction) =>
        `${hex(instruction.va)}:${instruction.bytes}:${instruction.text}\n`,
      )
      .join('');
    return {
      name: spec.name,
      address: hex(spec.address),
      stSize: spec.size,
      spanSize: spec.spanSize,
      spanSha256: spanHash,
      expectedSpanSha256: spec.spanSha256,
      paddingBytes: paddingBytes.toString('hex'),
      instructionCount: instructions.length,
      decodedBytes,
      transcriptSha256: sha256(transcript),
      decodeError,
      instructions: instructions.map((instruction) => ({
        va: hex(instruction.va),
        bytes: instruction.bytes,
        text: instruction.text,
      })),
    };
  });

  const constantEvidence = CONSTANT_SPECS.map((spec) => {
    const bytes = elf.readVirtual(spec.address, 4);
    const bytesHex = bytes.toString('hex');
    const observedValue =
      spec.type === 'f32' ? bytes.readFloatLE(0) : bytes.readDoubleLE(0);
    const pass =
      bytesHex === spec.bytesHex
      && Object.is(observedValue, spec.value);
    collector.add(
      'elf.constant',
      `elf.constant.${spec.id}`,
      `${spec.id} bytes and ${spec.type} value match frozen constant`,
      pass,
      {
        address: hex(spec.address),
        bytesHex,
        observedValue,
        expectedValue: spec.value,
      },
    );
    return {
      id: spec.id,
      address: hex(spec.address),
      type: spec.type,
      bytesHex,
      value: observedValue,
    };
  });

  const anchorEvidence = BYTE_ANCHORS.map((spec) => {
    const address = hexToInt(spec.address);
    const bytesHex = elf
      .readVirtual(address, spec.bytesHex.length / 2)
      .toString('hex');
    collector.add(
      'elf.anchor',
      `elf.anchor.${spec.id}`,
      `${spec.id} exact instruction bytes at ${hex(address)}`,
      bytesHex === spec.bytesHex,
      {
        address: hex(address),
        bytesHex,
        expectedBytesHex: spec.bytesHex,
      },
    );
    return {
      id: spec.id,
      address: hex(address),
      bytesHex,
      expectedBytesHex: spec.bytesHex,
    };
  });

  const callEvidence = DIRECT_CALL_EDGES.map((spec, index) => {
    const site = hexToInt(spec.site);
    const target = hexToInt(spec.target);
    const sourceMatches = elf.symbolByName.get(spec.source) ?? [];
    const source = sourceMatches.length === 1 ? sourceMatches[0] : null;
    const targetSymbol = elf.symbolByAddress.get(target);
    const actualBytes = elf.readVirtual(site, 5);
    const expectedBytes = expectedCallBytes(site, target);
    const decoded = decodeInstruction(elf.buffer, site);
    const pass =
      source !== null
      && site >= source.value
      && site + 5 <= source.value + source.size
      && actualBytes.equals(expectedBytes)
      && decoded.kind === 'call'
      && decoded.relativeTarget === target
      && targetSymbol?.name === spec.targetName;
    collector.add(
      'elf.call',
      `elf.call.${String(index).padStart(3, '0')}.${spec.source}->${spec.targetName}`,
      `${spec.source} calls ${spec.targetName} at ${hex(site)}`,
      pass,
      {
        source: spec.source,
        sourceAddress: source ? hex(source.value) : null,
        site: hex(site),
        target: hex(target),
        targetName: targetSymbol?.name ?? null,
        bytes: actualBytes.toString('hex'),
        expectedBytes: expectedBytes.toString('hex'),
      },
    );
    return {
      source: spec.source,
      site: hex(site),
      target: hex(target),
      targetName: targetSymbol?.name ?? null,
      bytes: actualBytes.toString('hex'),
      decodedTarget: hex(decoded.relativeTarget ?? 0),
      pass,
    };
  });

  const inboundEvidence = INBOUND_CALL_SPECS.map((spec) => {
    const targetFunction = uniqueFunctionSymbol(elf, spec.targetName);
    const targetName = elf.symbolByAddress.get(targetFunction.value)?.name;
    const actual = decodedText.allCalls
      .filter(
        (call) =>
          call.target === targetFunction.value
          && call.targetName === targetName,
      )
      .map((call) => ({
        source: call.source,
        site: call.siteHex,
      }))
      .sort((left, right) => hexToInt(left.site) - hexToInt(right.site));
    const expected = spec.sites
      .map((site) => ({ source: site.source, site: `0x${site.site}` }))
      .sort((left, right) => hexToInt(left.site) - hexToInt(right.site));
    collector.add(
      'elf.inbound',
      `elf.inbound.${spec.targetName}`,
      `${spec.targetName} has the exact frozen direct-call inbound set`,
      isDeepStrictEqual(actual, expected),
      {
        target: spec.targetName,
        actual,
        expected,
      },
    );
    return {
      target: spec.targetName,
      targetAddress: hex(targetFunction.value),
      actual,
      expected,
      count: actual.length,
    };
  });

  const orderedGroupHits = decodedText.groupHits.map((hit) => ({
    function: hit.function,
    va: hit.va,
    bytes: hit.bytes,
  }));
  const otherFunctionNames = new Set(
    decodedText.otherHits.map((hit) => hit.function),
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.total-hits',
    'full .text scan finds 234 instructions with memory displacement +0x3c',
    decodedText.allDisplacedHits.length === GROUP3C_CENSUS_SPEC.displacedIndex3cTotal,
    decodedText.allDisplacedHits.length,
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.total-functions',
    'the 234 +0x3c hits span exactly 120 .text functions',
    new Set(decodedText.allDisplacedHits.map((hit) => hit.function)).size
      === GROUP3C_CENSUS_SPEC.displacedIndex3cFunctionCount,
    new Set(decodedText.allDisplacedHits.map((hit) => hit.function)).size,
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.group-hits',
    'the four spawn-group +0x3c instructions match exact functions/bytes',
    isDeepStrictEqual(orderedGroupHits, GROUP3C_CENSUS_SPEC.groupHits),
    orderedGroupHits,
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.group-functions',
    'the four group hits belong to exactly three functions',
    new Set(orderedGroupHits.map((hit) => hit.function)).size === 3,
    [...new Set(orderedGroupHits.map((hit) => hit.function))].sort(),
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.other-hits',
    'remaining +0x3c hits are 230 instructions',
    decodedText.otherHits.length === GROUP3C_CENSUS_SPEC.otherHitCount,
    decodedText.otherHits.length,
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.other-functions',
    'remaining +0x3c hits span exactly 117 functions',
    otherFunctionNames.size === GROUP3C_CENSUS_SPEC.otherFunctionCount,
    otherFunctionNames.size,
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.ordered-hash',
    'ordered 234-hit VA:hex transcript hash matches frozen value',
    decodedText.orderedHash === GROUP3C_CENSUS_SPEC.orderedHash,
    decodedText.orderedHash,
  );
  collector.add(
    'elf.group3c-census',
    'elf.group3c-census.other-hash',
    'ordered 230 non-group hit transcript hash matches frozen value',
    decodedText.otherHash === GROUP3C_CENSUS_SPEC.otherHash,
    decodedText.otherHash,
  );

  const models = runE161Models();
  for (const [id, pass, statement] of modelExpectations(models)) {
    collector.add(
      modelAreaFor(id),
      id,
      statement,
      pass,
      { pass },
    );
  }

  const assertions = collector.assertions;
  const areas = Object.fromEntries(
    [...new Set(assertions.map((entry) => entry.area))]
      .sort()
      .map((area) => [
        area,
        assertions.filter((entry) => entry.area === area).length,
      ]),
  );
  const staticAssertions = assertions.filter(
    (entry) => !entry.area.startsWith('model.'),
  ).length;
  const modelAssertions = assertions.length - staticAssertions;
  const failedAssertionIds = assertions
    .filter((entry) => entry.pass !== true)
    .map((entry) => entry.id);
  const verification = {
    assertionsCount: assertions.length,
    passedAssertions: assertions.length - failedAssertionIds.length,
    failedAssertions: failedAssertionIds.length,
    failedAssertionIds,
    uniqueAssertionIds: new Set(assertions.map((entry) => entry.id)).size,
    staticAssertions,
    modelAssertions,
    areas,
    assertions,
  };

  return {
    status: 'static-and-model-verified',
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
    staticEvidence: {
      elfHeader: {
        type: elf.type,
        machine: elf.machine,
        entry: hex(elf.entry),
        programHeaderCount: elf.programHeaderCount,
        sectionHeaderCount: elf.sectionHeaderCount,
        sectionHeaderStringIndex: elf.sectionHeaderStringIndex,
        symbolCount: elf.symbols.length,
      },
      programHeaders: elf.programHeaders,
      sections: sectionEvidence,
      symbols: {
        total: elf.symbols.length,
        textFunctions: decodedText.functions.length,
        decodedTextFunctions:
          decodedText.functions.length - decodedText.decodeErrors.length,
        instructions: decodedText.instructionCount,
        directCalls: decodedText.allCalls.length,
        decodeErrors: decodedText.decodeErrors,
      },
      dynamicSymbols: {
        entries: dynamicSymbols.length,
        names: dynamicNames,
        requiredImports: requiredImports.map((name) => ({
          name,
          present: dynamicNames.includes(name),
        })),
        pthreadCreatePresent:
          dynamicNames.includes('pthread_create')
          || elf.symbols.some((symbol) => symbol.name.includes('pthread_create')),
      },
      spans: spanEvidence,
      constants: constantEvidence,
      anchors: anchorEvidence,
      calls: callEvidence,
      inboundCalls: inboundEvidence,
      mutexDestroyCalls: decodedText.allCalls
        .filter(
          (call) =>
            call.targetName === 'pthread_mutex_destroy@@GLIBC_2.0',
        )
        .map((call) => ({
          source: call.source,
          site: call.siteHex,
          target: call.targetHex,
        })),
      group3cCensus: {
        allHits: decodedText.allDisplacedHits,
        groupHits: orderedGroupHits,
        otherHitCount: decodedText.otherHits.length,
        otherFunctionCount: otherFunctionNames.size,
        orderedHash: decodedText.orderedHash,
        otherHash: decodedText.otherHash,
      },
    },
    modelEvidence: {
      constants: PATHFINDING_MODEL_CONSTANTS,
      models,
    },
    verification,
    readonlyBoundary: READONLY_BOUNDARY,
  };
}

function modelAreaFor(id) {
  if (id.startsWith('model.optimize.')) return 'model.optimize';
  if (id.startsWith('model.rail.')) return 'model.rail';
  if (id.startsWith('model.getPath.')) return 'model.getpath';
  if (id.startsWith('model.queue.')) return 'model.queue';
  if (id.startsWith('model.worker.')) return 'model.worker';
  if (id.startsWith('model.patrol.')) return 'model.patrol';
  if (id.startsWith('model.tmap.') || id.startsWith('model.kill.')) {
    return 'model.tmapKill';
  }
  if (id.startsWith('model.lifecycle.')) return 'model.groupLifecycle';
  throw new Error(`unmapped model assertion area: ${id}`);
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

function assertSame(left, right, label) {
  if (!isDeepStrictEqual(left, right)) {
    throw new Error(`${label} mismatch`);
  }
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
      sections: SECTION_SPECS.length,
      functionSpans: FUNCTION_SPECS.length,
      constants: CONSTANT_SPECS.length,
      byteAnchors: BYTE_ANCHORS.length,
      directCallEdges: DIRECT_CALL_EDGES.length,
      inboundCallTargets: INBOUND_CALL_SPECS.length,
      group3cTotalHits: GROUP3C_CENSUS_SPEC.displacedIndex3cTotal,
      group3cOwnedHits: GROUP3C_CENSUS_SPEC.groupHits.length,
      group3cOtherHits: GROUP3C_CENSUS_SPEC.otherHitCount,
      modelFixtures: evidence.verification.modelAssertions,
      residuals: RESIDUALS.length,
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
        'perform_pathfinding / get_path / path_singlequeue_function / path_thread_function 的节流、缓存复用、队列阈值、锁与 fallback 控制流',
        'get_path_on_rail / optimize_spawn_path / get_path_on_tmap / path_kill_spawn 的边匹配、节点上限、越界清理与 despawn 副作用',
        'spawn_get_new_goal_point、get_next/prev_patrol_node、get_prev_patrol_wait 与 update_spawn_position_idle 的巡逻端点/等待链',
        'read_spawngroup_table、interpret_and_execute_eventeffect、make_spawngroup_respawn、tick_spawngroup_repop_check 的 group+0x3c 所有权和重生门控',
      ],
      reusedPriorClosures: {
        E104: 'path throttle/queue/A*/patrol endpoint/wait and Web gap baseline',
        E110: 'zone ring/reconnect/tinfo lifecycle inputs remain frozen',
        E154: 'mob AI heartbeat orchestration and movement/flee/chase target chain',
      },
      notClaimed: [
        'live original-server trace or runtime execution counts',
        'real rail topology, dynamic tinfo updates, lock contention, or wall-clock latency',
        'zones, Web product code, database rows, shared roadmap/scorecard/version changes',
        'full runtime equivalence or 1:1 completion',
      ],
    },
    sourceModel: {
      canonicalBinary: 'server/home/game/newworld/zoned/zoned',
      format: 'ELF32 little-endian ET_EXEC EM_386',
      textAddress: '0x0804a250',
      textSize: 1_004_384,
      textFunctionCount: 2982,
      decodedInstructions: 301_102,
      symbolCount: 3862,
    },
    schedule: {
      heartbeatDriver: [
        'heartbeat @0x080632b0 calls perform_pathfinding @0x08127790 at 0x080632e6',
        'perform_pathfinding calls count_path_queue, then get_timecode, then path_singlequeue_function @0x08127174',
        'heartbeat also calls tick_update @0x08062868 at 0x080633ba',
        'tick_update calls tick_spawngroup_repop_check @0x08061db4 at 0x08062896',
        'tick_update calls interpret_and_execute_eventeffect @0x080639ec at 0x08062d95',
      ],
      threadexecutionFinding:
        'path_thread_function @0x08127358 has zero direct-call inbound sites; init_path_queue and is_path_queue_empty also have zero inbound sites; canonical ELF imports pthread_mutex_lock/unlock/destroy but not pthread_create. Static evidence therefore proves only the heartbeat -> perform_pathfinding -> path_singlequeue_function chain, not runtime execution of the thread worker.',
    },
    queueWorker: {
      globals: {
        pathMutex: '0x1fdb63c0',
        queueMutex: '0x1fdb63d8',
        queueStruct: '0x1fdb6400',
        queueArray: '0x1fdb6410',
        queueEntryBytes: 20,
        queueCapacity: 5000,
        initClearBytes: '0x186b0',
      },
      getPath: {
        pulseCycle: 60000,
        throttle:
          'elapsed = globalPulse - spawn+b44; if elapsed<0 add 60000; elapsed<=19 returns 0 before writing b44',
        cachedReuse:
          'after throttle gate writes spawn+b44=globalPulse; requires b46!=0 and goal==cached target; b46=1 returns 1; otherwise b48<b46 and 2D squared distance to active node <=225 returns 1',
        enqueueOrDirect:
          'sets b4d=1; count<=4999 calls addto_path_queue and returns 0; count>=5000 calls get_path_on_rail, sets b4d=2, writes goal, logs elapsed>10, returns rail length',
      },
      ring:
        '5000 x 20-byte slots; tail increments and wraps when index>4999; when a non-full insert makes tail==head it sets full=1; inserting while full overwrites the oldest slot, advances both indices without incrementing count; dequeue clears full and decrements count',
      singleWorker:
        'local u16 accumulated elapsed starts 0; loop runs while local<=49 or queue count>4000; delfrom_path_queue; validates find_spawn, pulse equality, b4d==1, masked type in {4,0x16,0x18}; calls get_path_on_rail; non-zero result sets b4d=2; writes goal; adds elapsed to u16 local',
      threadWorker:
        'exits when global 0x08167378 is non-zero; sleeps 100000us when queue empty; same validation plus parent spawn+0x14 non-zero; calls get_path_on_rail; locks mu_f_path, unconditionally writes b4d=2, unlocks; writes goal and loops',
      shutdown:
        'free_all_objects calls pthread_mutex_destroy on 0x1fdb63d8 and 0x1fdb63c0 after destroying an earlier mutex at 0x083fd6a4',
    },
    rail: {
      getPathOnRail: {
        initialization:
          'spawn+b48=0; init_path_finding; closest edge for current point; result 0xff and both tmap globals 0x08168024/0x08168020 non-zero transfers to get_path_on_tmap',
        missingStartFallback:
          'closest edge 0xff with tmap unavailable copies goal to node0, sets b46=1, calls term_path_finding, returns 1',
        edgeMatch:
          'if start edge found but goal edge 0xff transfer to tmap; same/reversed endpoint relation writes start endpoint, goal endpoint, goal, b46=3, term_path_finding, optimize_spawn_path, returns 3',
        findPath:
          'adds temp nodes, find_path failure writes goal to node0 and b46=1; success copies at most 200 nodes while b46<=199, appends goal only if b46<=199, term_path_finding, optimize_spawn_path, returns resulting b46',
      },
      optimizeSpawnPath: {
        gate: 'returns current b46 if b46<=1 or b46>199',
        closestPoint:
          'calls get_closest_point(node0, node[b46-1], currentPos, out); x87 compare mask branch can preserve path early; result 0 writes out + old last and b46=2; result 2 writes out only and b46=1; result 1 keeps path',
      },
      getPathOnTmap: {
        boundary:
          'four coordinate bounds use half-open [0,width)/[0,height); any failure writes current point to node0, b46=1, term_path_finding, calls path_kill_spawn, returns 1',
        directPath:
          'in-bounds direct path writes goal to node0, b46=1, returns 1',
        failure:
          'ti_find_path zero clears moving flags, sets b46=0/b48=0 and current callback state; node-list continuation remains runtime/geometry-bound',
      },
      pathKillSpawn:
        'masked type 4 calls master_order_debuffcharm_pet when +0x1c!=0 and owner_order_despawn_pet when +0x18!=0; all types call send_zone_despawn_to_visible, session_clear_vis_dirty(word0), OR spawn+0x170 with 0x200, then spawn_despawn_event',
    },
    patrol: {
      spawnFields: {
        b4a: 'uint16 patrol node index',
        b4c: 'direction/reversal flag: 0 selects next, non-zero selects prev',
        b2cParent: 'spawn+0x14 points to spawn group; group+0x10 selects path record',
      },
      next:
        'increments b4a as uint16; if index<path record +0x34 loads node and returns 1; out-of-range sets b4c=1 and calls get_prev_patrol_node, so last endpoint is repeated when reversing',
      prev:
        'decrements b4a as uint16; out-of-range sets b4c=0 and calls get_next_patrol_node, so index 0 wraps via 0xffff and returns to 0 when reversing',
      wait:
        'path len 0 returns number(0,15); previous=(index-1<0?len-1:index-1); 2D distance strictly <30.517578125 returns previous node word0, otherwise 5',
      goal:
        'type4 and has_patrol_path: b4c==0 next else prev; otherwise b1c4==2 calls randomwalk and returns 1; otherwise 0',
    },
    spawnGroupOwnership: {
      structure:
        'group stride 0x40; group+0 id, +4 kind4 word, +0x0c kind0c, +0x10 event id, +0x28 interval, +0x2c active word, +0x30 last time, +0x34 patrol length, +0x38 patrol nodes, +0x3c active-event block',
      writers: [
        'read_spawngroup_table/0x08057300: [group+0x3c]=0 during table load',
        'interpret_and_execute_eventeffect/0x08063ddc: effect type 0x0c sets [group+0x3c]=1 when low<=id<=high',
        'interpret_and_execute_eventeffect/0x08063e38: effect type 0x0d clears [group+0x3c]=0 when low<=id<=high',
      ],
      readers: [
        'tick_spawngroup_repop_check/0x08061e2e: non-zero group+0x3c skips respawn',
      ],
      respawnCallback:
        'make_spawngroup_respawn finds group by id, asserts if absent, sets group+0x2c=0 and group+0x30=time, and does not touch group+0x3c',
      repopOrder:
        'scan groups: skip active2c!=0, !isEvent(eventId), now-time30<interval28, or block3c!=0; kind4!=0 calls spawn_linkmob_in_group and stores 16-bit result to active2c; kind4==0 dispatches kind0c 2/5/8/9 to npc/item/object/money and stores active2c=1',
      eventEffectLifecycle:
        'valid effect types are {1,2,8,9,10,11,12,13}; invalid type clears 16-byte effect memory and returns 0 without decrementing global count; valid types finish by clearing effect memory and decrementing global count',
    },
    implementationRequirements: [
      'Do not replace observed queue thresholds, node bounds, patrol endpoint bounce, or group+0x3c ownership with simplified gameplay heuristics.',
      'Treat the thread worker as statically unproven at runtime until an external launch trace resolves E161-R02.',
      'Keep x87 equality/threshold boundary behavior explicitly tested and flag NaN/rounding differences under E161-R05.',
      'Any Web integration must cite this contract and E104/E154 prior closures, then add runtime differential fixtures rather than silently changing semantics.',
    ],
    acceptance: {
      staticEvidence: 'all direct calls, spans, constants, anchors, inbound sets, and +0x3c census assertions pass',
      modelEvidence: 'all deterministic branch fixtures pass',
      artifactEvidence: 'five exact canonical JSON files double-write and byte-read back',
      residuals: 'E161-R01..R08 remain open',
    },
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
      'E161-R01..R08 全部保持 open；静态字节、调用边、group census 与确定性模型不关闭任何运行态、动态几何、x87、并发或 Web 差分残余。',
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
    frozenSummaries: {
      e104: 'mob range/navigation/patrol endpoint baseline retained as frozen inputs',
      e110: 'zone reconnect/ring/tinfo baseline retained as frozen inputs',
      e154: 'mob AI heartbeat state-machine baseline retained as frozen inputs',
      patrolNodes: 'gayax-patrol-nodes.json retained as read-only archive input',
    },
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
    'schema.json': 'canonical E161 artifact, assertion and residual schema',
    'contract.json': 'frozen E161 rail, queue, patrol, spawn-group contract and implementation requirements',
    'evidence.json': 'canonical ELF, call, census, model and assertion evidence',
    'residuals.json': 'canonical E161-R01..R08 all-open residual register',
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
      sections: evidence.staticEvidence.sections.length,
      functionSpans: evidence.staticEvidence.spans.length,
      constants: evidence.staticEvidence.constants.length,
      byteAnchors: evidence.staticEvidence.anchors.length,
      directCalls: evidence.staticEvidence.calls.length,
      inboundTargets: evidence.staticEvidence.inboundCalls.length,
      group3cTotalHits: evidence.staticEvidence.group3cCensus.allHits.length,
      group3cOwnedHits: evidence.staticEvidence.group3cCensus.groupHits.length,
      group3cOtherHits: evidence.staticEvidence.group3cCensus.otherHitCount,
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

function createBundle(evidence = verifyMobRailPathPatrolEvidence()) {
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
      if (!buffer) throw new Error(`E161 bundle missing ${name}`);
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
    throw new Error('E161 manifest root declaration mismatch');
  }
  assertSame(
    [...files.keys()].sort(),
    [...ARTIFACT_NAMES].sort(),
    'E161 bundle exact file set',
  );
  if (
    manifest.selfExcluded !== 'manifest.json'
    || manifest.readbackContract?.manifestIncludesSelfHash !== false
    || Object.hasOwn(manifest.outputs ?? {}, 'manifest.json')
  ) {
    throw new Error('E161 manifest self-exclusion mismatch');
  }
  assertSame(
    Object.keys(manifest.outputs ?? {}).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
    'E161 manifest content outputs',
  );
  for (const name of ARTIFACT_NAMES) {
    const buffer = files.get(name);
    if (!Buffer.isBuffer(buffer)) {
      throw new Error(`E161 bundle invalid buffer ${name}`);
    }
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
      throw new Error(`E161 manifest pin mismatch for ${name}`);
    }
  }
  const scriptPin = filePin(fs.readFileSync(scriptPath));
  if (
    manifest.script?.bytes !== scriptPin.bytes
    || manifest.script?.lines !== scriptPin.lines
    || manifest.script?.sha256 !== scriptPin.sha256
  ) {
    throw new Error('E161 manifest script pin mismatch');
  }
  if (
    evidence.verification.failedAssertions !== 0
    || evidence.verification.passedAssertions !== evidence.verification.assertionsCount
    || evidence.verification.uniqueAssertionIds !== evidence.verification.assertionsCount
  ) {
    throw new Error('E161 assertion census mismatch');
  }
  if (
    bundle.residualsDocument.counts.total !== RESIDUALS.length
    || bundle.residualsDocument.counts.open !== RESIDUALS.length
    || !bundle.residualsDocument.allOpen
  ) {
    throw new Error('E161 residuals must all stay open');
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

export function verifyMobRailPathPatrolOutputArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const shape = inspectDirectory(outputDirectory, ARTIFACT_NAMES, {
    label: 'output',
  });
  assertExactDirectory(shape, { label: 'output' });
  const evidence = verifyMobRailPathPatrolEvidence();
  const bundle = createBundle(evidence);
  const result = readback(outputDirectory, bundle);
  return {
    mode: 'verify',
    ...publicResult(result, evidence),
    outputDirectory,
  };
}

export function writeMobRailPathPatrolArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
} = {}) {
  const firstEvidence = verifyMobRailPathPatrolEvidence();
  const firstBundle = createBundle(firstEvidence);
  writeBundle(outputDirectory, firstBundle);
  const firstReadback = readback(outputDirectory, firstBundle);
  const secondEvidence = verifyMobRailPathPatrolEvidence();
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
    '  --write        double-write the exact five-file E161 set and byte-read back both passes',
    '  --help         show this help without loading project inputs',
    '',
    'No arguments: identical to --verify.',
    '',
  ].join('\n');
}

export function runCli(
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
      ? writeMobRailPathPatrolArtifacts({ outputDirectory })
      : verifyMobRailPathPatrolOutputArtifacts({ outputDirectory });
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

export function main() {
  return runCli(process.argv.slice(2));
}

if (isDirectExecution()) {
  const result = main();
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
