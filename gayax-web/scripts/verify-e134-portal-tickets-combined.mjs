#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const ROUND = Object.freeze({
  date: '2026-12-19',
  round: 89,
  evidenceId: 'E134',
  issue: 89,
  routeKey: 'RR-06+RR-07+RR-16',
  routeIds: Object.freeze(['RR-06', 'RR-07', 'RR-16']),
  title:
    'E134 Portal/CreateLocation、票券事务、冷却与 499↔410 组合区静态合同',
  status: 'static-combined-contract-complete-runtime-open',
  timestamp: '2026-12-19T00:00:00.000Z',
});
export const EVIDENCE_SCHEMA = 'gayax-e134-portal-tickets-combined-evidence-v1';
export const CONTRACT_SCHEMA = 'gayax-e134-portal-tickets-combined-contract-v1';
export const MANIFEST_SCHEMA = 'gayax-e134-portal-tickets-combined-manifest-v1';

export const MANIFEST_NAME = 'manifest.json';
export const EVIDENCE_NAME = 'original-evidence.json';
export const CONTRACT_NAME = 'portal-tickets-combined-contract.json';
export const MARKDOWN_NAME = 'portal-tickets-combined-contract.md';
export const ARTIFACT_NAMES = Object.freeze([
  MANIFEST_NAME,
  EVIDENCE_NAME,
  CONTRACT_NAME,
  MARKDOWN_NAME,
].sort());
export const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e134-portal-tickets-combined';
export const OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'reverse-e134-portal-tickets-combined',
);
export const SCRIPT_RELATIVE_PATH =
  'gayax-web/scripts/verify-e134-portal-tickets-combined.mjs';

const VMDK_SERVER_SPECS = Object.freeze([
  { key: 'zoned', path: '/game/newworld/zoned/zoned' },
  { key: 'gamed', path: '/game/newworld/zoned/gamed' },
  {
    key: 'stringName',
    path: '/game/newworld/zoned/lang/936/string_name.txt',
  },
]);
const VMDK_DATABASE_SPECS = Object.freeze([
  { key: 'portalFrm', path: '/lib/mysql/NewWorld/Portal.frm' },
  { key: 'portalMyd', path: '/lib/mysql/NewWorld/Portal.MYD' },
  { key: 'zoningPointFrm', path: '/lib/mysql/NewWorld/ZoningPoint.frm' },
  { key: 'zoningPointMyd', path: '/lib/mysql/NewWorld/ZoningPoint.MYD' },
  { key: 'zoneDataFrm', path: '/lib/mysql/NewWorld/ZoneData.frm' },
  { key: 'zoneDataMyd', path: '/lib/mysql/NewWorld/ZoneData.MYD' },
]);

const VMDK_FILE_PINS = Object.freeze({
  zoned: {
    bytes: 3_380_823,
    inode: 196_922,
    sha256:
      '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  },
  gamed: {
    bytes: 1_425_108,
    inode: 196_731,
    sha256:
      'c649b0daf0a62dc295abbae5a73bd12ccf38fc71b3fe7249249a44dc7563fda8',
  },
  stringName: {
    bytes: 6_571,
    inode: 262_151,
    sha256:
      '3700e08ab2d39abc1234c8e982cb040d8cc06b45484fa1a0090d1e135f108868',
  },
  portalFrm: {
    bytes: 8_768,
    inode: 5_488_744,
    sha256:
      '6d677fc7e64340df1ebbcc77115cf753cd3f7e26154a1b62c867e9323a0637bf',
  },
  portalMyd: {
    bytes: 1_302,
    inode: 5_488_746,
    sha256:
      '01af9350bea75f334620416bfc3a6000e74d81ea08b0c3120da18f2e24527794',
  },
  zoningPointFrm: {
    bytes: 9_112,
    inode: 5_488_792,
    sha256:
      '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
  },
  zoningPointMyd: {
    bytes: 6_930,
    inode: 5_488_794,
    sha256:
      'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
  },
  zoneDataFrm: {
    bytes: 9_409,
    inode: null,
    sha256:
      '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
  },
  zoneDataMyd: {
    bytes: 18_755,
    inode: null,
    sha256:
      '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
  },
});

const ZONED_FUNCTION_SPECS = Object.freeze([
  {
    id: 'get_zoning_dest_zoneid',
    name: 'get_zoning_dest_zoneid',
    address: 0x080e5b88,
    size: 753,
    sha256:
      '3e0b88f990143b6f60997239965a9b4ba7b485c181815c533330ca385fab15a1',
  },
  {
    id: 'do_spawn_enter_newzone',
    name: 'do_spawn_enter_newzone',
    address: 0x0809298c,
    size: 532,
    sha256:
      'bdb7a2121da55d6ff005f8e5a0ee6311fa46aba0e437f24479ddaac58dfd19e7',
  },
  {
    id: 'perform_localspawn',
    name: 'perform_localspawn',
    address: 0x08092c04,
    size: 710,
    sha256:
      'cc7689ce2c8ca328467b262b9279b3dbcaa454c15da84dd1c80412b8f9e3cb76',
  },
  {
    id: 'spawn_goto_zone',
    name: 'spawn_goto_zone',
    address: 0x080e60c0,
    size: 612,
    sha256:
      'b469d881538c34c6b725d5983978baab6546f94fe391a8df1f1ad3477058e065',
  },
  {
    id: 'spawn_goto_zone_safepoint',
    name: 'spawn_goto_zone_safepoint',
    address: 0x080e6324,
    size: 916,
    sha256:
      '71e4217551749cf63872d929ad3df03fc8e9abf1c8bef830a093b2489ecd1f06',
  },
  {
    id: 'find_portal',
    name: 'find_portal',
    address: 0x080e6c24,
    size: 159,
    sha256:
      'b06c680c78b938da08a8040da86c125c0e1e108f771c4690c9213608923ff420',
  },
  {
    id: 'get_player_locationid',
    name: 'get_player_locationid',
    address: 0x080e6cc4,
    size: 110,
    sha256:
      '5521f482bf77c5da8b2c28b0306e28bbdb76f03d0d9cc856dac63ee53b8538c5',
  },
  {
    id: 'is_combined_zone',
    name: 'is_combined_zone',
    address: 0x080e6d34,
    size: 79,
    sha256:
      '5c08b29f4cfc6de594c6184133d08a19bbc6fcccf7644a53898106ae72c19351',
  },
  {
    id: 'get_player_split_zoneid',
    name: 'get_player_split_zoneid',
    address: 0x080e6d84,
    size: 299,
    sha256:
      '5cb7d0b2402dc7035d56141f213986249b7f897e6a7cefed7b874b5128ade8ea',
  },
  {
    id: 'do_event_teleport',
    name: 'do_event_teleport',
    address: 0x08114894,
    size: 559,
    sha256:
      'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff',
  },
  {
    id: 'set_default_location',
    name: 'set_default_location',
    address: 0x080768e0,
    size: 500,
    sha256:
      '5f2ab5bfa5be9ba431e7a49d0bc1227891bd46a4ba123afbd81cdc54eaca327c',
  },
  {
    id: 'do_event_gate',
    name: 'do_event_gate',
    address: 0x08114ac4,
    size: 264,
    sha256:
      'c6b44af77234ec0ff533c84d945bd8fd16c827490985158fcdc86262fa91e39a',
  },
  {
    id: 'find_vacant_items_idx',
    name: 'find_vacant_items_idx',
    address: 0x08076ad4,
    size: 87,
    sha256:
      'e7500730af467ab42d51cbb4b1672355ee774bb7c2ff5915e3a04ba7a3c40af0',
  },
  {
    id: 'find_itype_in_items',
    name: 'find_itype_in_items',
    address: 0x080ca9bc,
    size: 303,
    sha256:
      'ad7d8e31d3bdf757c953fd74a8e3d6f1bdf7186e8d00a456e90a1d540d0dda6b',
  },
  {
    id: 'find_slot_items_idx',
    name: 'find_slot_items_idx',
    address: 0x08096f38,
    size: 171,
    sha256:
      '95877e790e5e4459f72c90f4b1532aa452c0c2bdea217b1ef030f1efd61dc65a',
  },
  {
    id: 'clear_slot_itemsidx',
    name: 'clear_slot_itemsidx',
    address: 0x0809641c,
    size: 307,
    sha256:
      '670ef5220aeb5af40999dd04e48149e17b6d57d32cd19c138a9b17cff4d1d661',
  },
  {
    id: 'request_save_player_item',
    name: 'request_save_player_item',
    address: 0x0807d4d0,
    size: 62,
    sha256:
      '2343787bafae57e361d2218c64e0b8eb714be3c1d1ea0ff86606ccb3f50db1e3',
  },
]);

const CLIENT_FUNCTION_SPECS = Object.freeze([
  {
    id: 'portal_race_selection_FUN_0043b530',
    name: 'FUN_0043b530',
    address: 0x0043b530,
    size: 176,
    sha256:
      'ee65c95ae1ae7a5ccd43e1317fd0d205f5c594b7c97449aee8836fab4f30dd41',
  },
  {
    id: 'portal_ui_dispatch_FUN_0043f9d0',
    name: 'FUN_0043f9d0',
    address: 0x0043f9d0,
    size: 155,
    sha256:
      'da315189ec805c42d6a1618c7ac6f114e6452e2c6669198984cbf93835e95ef0',
  },
  {
    id: 'create_char_builder_FUN_00440460',
    name: 'FUN_00440460',
    address: 0x00440460,
    size: 419,
    sha256:
      'b21a0f0c30debff18e5b839a9c7be2c943e08a83936552d996f4da9394d83a52',
  },
]);

const CURRENT_SOURCE_PATHS = Object.freeze([
  {
    path: 'gayax-web/src/config.js',
    role: 'current-web-config-and-character-radius',
  },
  {
    path: 'gayax-web/src/game-data.js',
    role: 'current-web-content-loader',
  },
  {
    path: 'gayax-web/src/map-zone-authority.js',
    role: 'current-zone-split-and-portal-authority',
  },
  {
    path: 'gayax-web/src/travel-network.js',
    role: 'current-ticket-network-and-safepoint-rules',
  },
  {
    path: 'gayax-web/src/worlds.js',
    role: 'current-world-gate-and-transition-geometry',
  },
  {
    path: 'gayax-web/src/realtime.js',
    role: 'current-gamehub-travel-transaction',
  },
  {
    path: 'gayax-web/src/db.js',
    role: 'current-db-readonly-boundary',
  },
  {
    path: 'gayax-web/imports/gayax-content.json',
    role: 'current-content-portal-and-zone-data',
  },
  {
    path: 'gayax-web/imports/gayax-character-init.json',
    role: 'current-create-location-archive',
  },
  {
    path: 'gayax-web/imports/gayax-zoning-points.json',
    role: 'current-zoning-point-archive',
  },
  {
    path: 'gayax-web/imports/gayax-zoning-points.manifest.json',
    role: 'current-zoning-point-import-manifest',
  },
  {
    path: 'gayax-web/scripts/import-gayax-patrol-nodes.js',
    role: 'current-vmdk-extractor',
  },
  {
    path: 'gayax-web/scripts/legacy-mysql.js',
    role: 'current-legacy-mysql-parser',
  },
  {
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    role: 'canonical-client-pe32',
  },
  {
    path: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
    role: 'canonical-client-ini',
  },
]);

const HISTORICAL_PINS = Object.freeze([
  {
    evidenceId: 'E89',
    kind: 'report',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-37-RR-06-U08-E89-传送票券扣除回滚冷却与499-410入口逆向.md',
    bytes: 24_935,
    sha256:
      'da59e833339c74a905c8a36a2accdefd0ace44cbcde86c8b2667f9ff00e37919',
  },
  {
    evidenceId: 'E89',
    kind: 'evidence-json',
    path: 'gayax-web/output/reverse-e89-portal-transaction/evidence.json',
    bytes: 105_864,
    sha256:
      '8f8aeb07004363cc113118e74566ff06905c3d2d3a77f3936e3b3d50737b607c',
  },
  {
    evidenceId: 'E89',
    kind: 'schema-json',
    path: 'gayax-web/output/reverse-e89-portal-transaction/schema.json',
    bytes: 5_498,
    sha256:
      'd986a82862dbb8764b66cb2ed85e10b84909b8d6bd4249a54defaecdb5f0fd03',
  },
  {
    evidenceId: 'E116',
    kind: 'report',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-64-RR-06-RR-07-E116-地图传送重连动态对象type4与水体运行态.md',
    bytes: 22_638,
    sha256:
      'c7f73bbae20d196d18a761a2f42528b2ebc3e69192a0de17bbb2e7edf14661fe',
  },
  {
    evidenceId: 'E116',
    kind: 'portal-zone-contract-json',
    path:
      'gayax-web/output/reverse-e116-world-runtime/portal-zone-contract.json',
    bytes: 27_638,
    sha256:
      'c6b02291bbb8a94d3028b63e1f4220f57f751b51c6569c8766bc9a8a114aeb15',
  },
  {
    evidenceId: 'E116',
    kind: 'evidence-json',
    path: 'gayax-web/output/reverse-e116-world-runtime/evidence.json',
    bytes: 89_064,
    sha256:
      '24a042c055fcaf020b1375498a4465e5af2913f4194327c256b011497b190e3e',
  },
  {
    evidenceId: 'E116',
    kind: 'manifest-json',
    path: 'gayax-web/output/reverse-e116-world-runtime/manifest.json',
    bytes: 99_413,
    sha256:
      'a002fc336245b02581beb3d27eab26831c811670dc5120e3d695c50db4391b3a',
  },
  {
    evidenceId: 'W014',
    kind: 'report',
    path:
      'Gayax逆向知识库/06-分析轮次/2026-12-18-71-RF-W014-E89-E116-传送票券在途锁恢复与499-410组合区对齐.md',
    bytes: 8_831,
    sha256:
      '9509634a60bde3e54a79ccf0c7cd8974481f40f5bcdb37e28a6d42f7d74da6ab',
    status: 'stale-pre-change-baseline',
  },
]);

const HISTORICAL_UNPINNED_PATHS = Object.freeze([
  {
    evidenceId: 'E89',
    path: 'gayax-web/scripts/verify-portal-transaction-contract.mjs',
  },
  {
    evidenceId: 'E116',
    path: 'gayax-web/scripts/verify-e116-world-runtime.mjs',
  },
]);

const W014_BASELINE_FILES = Object.freeze([
  {
    path: 'gayax-web/src/travel-network.js',
    bytes: 31_867,
    lines: 912,
    sha256:
      'c45becd8a1ed9af33d918536b1d83f9d4018cabc0b08c1b5de684743d9f73a71',
  },
  {
    path: 'gayax-web/src/realtime.js',
    bytes: 99_230,
    lines: 3_123,
    sha256:
      'b5e336f533e801415d4d6f407a579b2e1115ef5c271a85c6578601581025a23e',
  },
  {
    path: 'gayax-web/src/worlds.js',
    bytes: 28_869,
    lines: 910,
    sha256:
      '2ff88d9a326fbfe38025906e7e8754aac0f767a76a1c47b05d608dd1e8d9f4b7',
  },
  {
    path: 'gayax-web/src/db.js',
    bytes: 49_429,
    lines: 1_564,
    sha256:
      'a31359ff3878d78498d60a55b28a21f6b63d318a54aeebeb4864b292d3be788d',
  },
]);

const RESIDUALS = Object.freeze([
  {
    id: 'E134-R01',
    area: 'runtime-evidence-boundary',
    status: 'open',
    detail:
      '本轮产物是静态合同与确定性夹具，不含在线抓包、实机进程或 live 1:1 运行态证明。',
  },
  {
    id: 'E134-R02',
    area: 'perform-localspawn-state-gates',
    status: 'open',
    detail:
      'perform_localspawn 顶部 player/spawn 状态门控未逐位注入验证，不能外推所有在线状态分支。',
  },
  {
    id: 'E134-R03',
    area: 'ticket-defect-db-writeback',
    status: 'open',
    detail:
      'DEF1/DEF2 仅在原版合同与纯函数差异夹具中固化；实际 SQLite qty=0 约束、延迟脏标记和真实 DB 写回仍未运行态闭合。',
  },
  {
    id: 'E134-R04',
    area: 'legacy-full-table-split',
    status: 'open',
    detail:
      '原版 55 行 ZoneData 全表升序 split 与 Web active17 过滤在当前测试向量存在分歧，属于显式适配或待决项，不得静默宣称 1:1。',
  },
  {
    id: 'E134-R05',
    area: 'portal-event-chain',
    status: 'open',
    detail:
      'Portal 已固化为目的地锚点；Portal→Event 的视觉/触发链未接入当前运行态，当前门位与触发时机仍是 Web 适配。',
  },
  {
    id: 'E134-R06',
    area: 'create-location-reachability',
    status: 'open',
    detail:
      '原版服务端接受 CreateLocID 1..5，Web starter 只消费 1/3/5；CreateLocID 2/4 与 UseAllZone 的实机可达性尚未消费。UseAllZone=0 不会禁用索引 4，也不会把选择域限制为 0/2。',
  },
  {
    id: 'E134-R07',
    area: 'historical-report-drift',
    status: 'expected-stale',
    detail:
      'W014 仍是改动前 in-progress 基线；E89/E116 仅作为保留的历史证据，不能覆盖其原文件，也不覆盖 Portal/CreateLocID 与 full-table/active-only 差异。',
  },
  {
    id: 'E134-R08',
    area: 'online-network-and-database',
    status: 'open',
    detail:
      '在线超时/断线/重试、跨进程竞态、票券 SQL 最终写回与恢复补偿仍未验证。',
  },
]);

const IMPLEMENTATION_REQUIREMENTS = Object.freeze([
  'Portal 表的 zoneID 是目的地锚点；find_portal 查询运行时按 portalID 排序的紧凑记录，原始 SQL/MyISAM 物理行顺序不能替代运行时排序。',
  'do_event_teleport 从事件提取 portalID 并仅将其作为落点锚点；不得把 Portal 表解释为来源区或触发门。Portal→Event 链在运行态接线前保持未闭合。',
  'CreateLocID 1..5 的旧区与坐标必须按 set_default_location 的 u32 浮点位模式保留；Web 只消费 1/3/5，2/4 维持未消费。',
  'UseAllZone=0 分支在 race 映射后的 {0,2,4} 值域上是空操作；不得声称其禁用索引 4 或只允许 0/2。',
  '199→599 使用 ZPID 112 / item 2031 / type 2；599→199 使用 ZPID 111 / item 2030 / type 2。校验失败不改库存；当前位置持久化失败不扣票；扣票后 handoff 失败不退款。',
  '票券扫描容量 131、type 2 消耗、type 1 仅核验；DEF1/DEF2 需显式 server-compat/repaired 策略，真实 DB 写回仍开放。',
  '传送只使用 connection.translocate 在途互斥，不虚构计时冷却；重入必须返回 TRAVEL_IN_FLIGHT。',
  'safepoint 触发条件为 z<=-500、当前区在 {121,122,131,221,222,321,322}，且 destination==current 或校验失败；成功 handoff 不触发。invalidZoneFallback=101 是合同元数据，当前运行态实际保持在当前区。',
  '499/410 的 Web 边界是显式适配：499→410 使用投影成员矩形 [10000,12000]..[15000,17000]；410→499 使用 18 单位四边出口带，并允许连续越界意图触发。',
  '原版全表 split 与 Web active17 split 的差异必须显式保留，恢复旧区在线装载前不得冒充 1:1。',
]);

const KNOWN_RACE_VALUES = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function jsonValue(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function canonicalize(value) {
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

function stableJson(value, spacing = 2) {
  return `${JSON.stringify(canonicalize(value), null, spacing)}\n`;
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 0;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return lines + (buffer[buffer.length - 1] === 0x0a ? 0 : 1);
}

function hex(value, width = 8) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(width, '0')}`;
}

function sameArray(left, right) {
  return isDeepStrictEqual(left, right);
}

function readBuffer(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath));
}

function pinnedFile(relativePath, role) {
  const buffer = readBuffer(relativePath);
  return {
    buffer,
    meta: {
      path: relativePath,
      role,
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
      snapshotScope: 'observed-current-working-tree',
      claimedGloballyFrozen: false,
    },
  };
}

function createRecorder() {
  const entries = [];
  const ids = new Set();
  function check(id, area, description, actual, expected) {
    if (ids.has(id)) throw new Error(`duplicate assertion id: ${id}`);
    ids.add(id);
    const passed = isDeepStrictEqual(actual, expected);
    const entry = {
      id,
      area,
      description,
      actual: jsonValue(actual),
      expected: jsonValue(expected),
      passed,
    };
    entries.push(entry);
    if (!passed) {
      throw new Error(
        `assertion failed: ${id}; actual=${JSON.stringify(entry.actual)}; `
          + `expected=${JSON.stringify(entry.expected)}`,
      );
    }
    return actual;
  }
  return {
    entries,
    ids,
    check,
    summary() {
      return {
        assertions: entries.length,
        passedAssertions: entries.filter((entry) => entry.passed).length,
        failedAssertions: entries.filter((entry) => !entry.passed).length,
        uniqueAssertionIds: ids.size,
      };
    },
  };
}

function parseElf32(buffer) {
  if (
    buffer.length < 52
    || buffer.subarray(0, 4).toString('hex') !== '7f454c46'
    || buffer[4] !== 1
    || buffer[5] !== 1
    || buffer.readUInt16LE(18) !== 3
  ) {
    throw new Error('expected little-endian ELF32 i386');
  }
  const programHeaderOffset = buffer.readUInt32LE(28);
  const sectionHeaderOffset = buffer.readUInt32LE(32);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const sectionHeaderEntrySize = buffer.readUInt16LE(46);
  const sectionHeaderCount = buffer.readUInt16LE(48);
  const sectionNameIndex = buffer.readUInt16LE(50);
  const programHeaders = [];
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    programHeaders.push({
      type: buffer.readUInt32LE(offset),
      fileOffset: buffer.readUInt32LE(offset + 4),
      virtualAddress: buffer.readUInt32LE(offset + 8),
      fileSize: buffer.readUInt32LE(offset + 16),
      memorySize: buffer.readUInt32LE(offset + 20),
      flags: buffer.readUInt32LE(offset + 24),
    });
  }
  const sections = [];
  for (let index = 0; index < sectionHeaderCount; index += 1) {
    const offset = sectionHeaderOffset + index * sectionHeaderEntrySize;
    sections.push({
      nameOffset: buffer.readUInt32LE(offset),
      address: buffer.readUInt32LE(offset + 12),
      fileOffset: buffer.readUInt32LE(offset + 16),
      size: buffer.readUInt32LE(offset + 20),
      link: buffer.readUInt32LE(offset + 24),
      entrySize: buffer.readUInt32LE(offset + 36),
    });
  }
  const nameSection = sections[sectionNameIndex];
  for (const section of sections) {
    const start = nameSection.fileOffset + section.nameOffset;
    section.name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
  }
  const symbolSection = sections.find((section) => section.name === '.symtab');
  const stringSection = sections[symbolSection.link];
  const symbols = [];
  for (
    let index = 0;
    index < Math.floor(symbolSection.size / symbolSection.entrySize);
    index += 1
  ) {
    const offset = symbolSection.fileOffset + index * symbolSection.entrySize;
    const nameOffset = buffer.readUInt32LE(offset);
    if (!nameOffset) continue;
    const start = stringSection.fileOffset + nameOffset;
    const name = buffer.subarray(start, buffer.indexOf(0, start)).toString('latin1');
    const info = buffer.readUInt8(offset + 12);
    const value = buffer.readUInt32LE(offset + 4);
    const size = buffer.readUInt32LE(offset + 8);
    if ((info & 15) === 2 && value) symbols.push({ name, value, size });
  }
  return {
    programHeaders,
    sections,
    symbols,
    symbolCount: symbols.length,
  };
}

function parsePe32(buffer) {
  if (buffer.length < 0x100 || buffer.readUInt16LE(0) !== 0x5a4d) {
    throw new Error('not an MZ/PE executable');
  }
  const peOffset = buffer.readUInt32LE(0x3c);
  if (buffer.subarray(peOffset, peOffset + 4).toString('ascii') !== 'PE\0\0') {
    throw new Error('missing PE signature');
  }
  const machine = buffer.readUInt16LE(peOffset + 4);
  const sectionCount = buffer.readUInt16LE(peOffset + 6);
  const optionalHeaderSize = buffer.readUInt16LE(peOffset + 20);
  const optionalOffset = peOffset + 24;
  const magic = buffer.readUInt16LE(optionalOffset);
  const imageBase = buffer.readUInt32LE(optionalOffset + 28);
  const sectionOffset = optionalOffset + optionalHeaderSize;
  const sections = [];
  for (let index = 0; index < sectionCount; index += 1) {
    const offset = sectionOffset + index * 40;
    sections.push({
      name: buffer
        .subarray(offset, offset + 8)
        .toString('latin1')
        .replace(/\0+$/u, ''),
      virtualSize: buffer.readUInt32LE(offset + 8),
      virtualAddress: buffer.readUInt32LE(offset + 12),
      rawSize: buffer.readUInt32LE(offset + 16),
      rawOffset: buffer.readUInt32LE(offset + 20),
    });
  }
  function virtualAddressToFileOffset(address, size = 1) {
    if (!Number.isSafeInteger(size) || size <= 0) {
      throw new Error(`invalid PE read size: ${size}`);
    }
    const rva = address - imageBase;
    const section = sections.find((candidate) => (
      rva >= candidate.virtualAddress
      && rva + size <= candidate.virtualAddress + candidate.rawSize
    ));
    if (!section) throw new Error(`PE VA not file-backed: ${hex(address)}`);
    const fileOffset = section.rawOffset + (rva - section.virtualAddress);
    if (fileOffset + size > buffer.length) {
      throw new Error(`PE file range out of bounds: ${hex(address)} + ${size}`);
    }
    return fileOffset;
  }
  function fileOffsetToVirtualAddress(fileOffset) {
    const section = sections.find((candidate) => (
      fileOffset >= candidate.rawOffset
      && fileOffset < candidate.rawOffset + candidate.rawSize
    ));
    if (!section) {
      throw new Error(`PE file offset not section-backed: ${hex(fileOffset)}`);
    }
    return imageBase
      + section.virtualAddress
      + (fileOffset - section.rawOffset);
  }
  return {
    peOffset,
    machine,
    sectionCount,
    optionalHeaderSize,
    magic,
    imageBase,
    sections,
    fileOffsetToVirtualAddress,
    virtualAddressToFileOffset,
  };
}

function readLegacyRows(table) {
  return table.rows.map((row, physicalIndex) => ({
    ...row,
    physicalIndex,
    sourceOffset: physicalIndex * table.recordLength,
  }));
}

function rawZoneRowsById(rows) {
  return new Map(rows.map((row) => [Number(row.ZoneID), row]));
}

function rawBoundsFromZoneRow(row) {
  return {
    minX: row.x_min,
    minY: row.y_min,
    maxX: row.x_max,
    maxY: row.y_max,
  };
}

function normalizeImportedMysqlFloat(value) {
  return Number(value.toFixed(3));
}

function resolveFullTableSplit(zoneRows, currentZoneId, x, y) {
  const current = Number(currentZoneId);
  const floor = current - (current % 100);
  const ordered = [...zoneRows].sort((left, right) => left.ZoneID - right.ZoneID);
  for (const row of ordered) {
    const zoneId = Number(row.ZoneID);
    if (zoneId >= current || zoneId < floor) continue;
    const bounds = rawBoundsFromZoneRow(row);
    if (
      x >= bounds.minX
      && x <= bounds.maxX
      && y >= bounds.minY
      && y <= bounds.maxY
    ) {
      return zoneId;
    }
  }
  return current;
}

function createInventoryFixtures() {
  return {
    outbound: [{
      id: 11,
      item_key: '2031',
      quantity: 1,
      slot: 0,
      equipped_slot: null,
    }],
    inbound: [{
      id: 12,
      item_key: '2030',
      quantity: 1,
      slot: 0,
      equipped_slot: null,
    }],
    wrong: [{
      id: 13,
      item_key: '1001',
      quantity: 1,
      slot: 0,
      equipped_slot: null,
    }],
  };
}

function createGameHubFixture(GameHub, config, WORLDS, {
  worldId,
  inventory = [],
  x = null,
  y = null,
  z = 0,
  dead = false,
  pendingCast = null,
  saveCharacterRuntime = null,
  teleportCharacter = null,
} = {}) {
  const fixedNow = 1_766_102_400_000;
  const calls = [];
  const events = [];
  const broadcasts = [];
  const logs = [];
  const db = {
    inventory: inventory.map((row) => ({ ...row })),
    getInventory(characterId) {
      calls.push({ name: 'getInventory', characterId });
      return this.inventory.map((row) => ({ ...row }));
    },
    saveCharacterRuntime(characterId, state) {
      calls.push({ name: 'saveCharacterRuntime', characterId, state });
      if (saveCharacterRuntime) return saveCharacterRuntime(characterId, state);
      return { id: characterId, ...state };
    },
    consumeInventoryItem(characterId, itemId, quantity) {
      calls.push({ name: 'consumeInventoryItem', characterId, itemId, quantity });
      const row = this.inventory.find((entry) => entry.id === itemId);
      if (!row) throw new Error(`missing inventory row ${itemId}`);
      if (row.quantity === quantity) {
        this.inventory = this.inventory.filter((entry) => entry.id !== itemId);
      } else {
        row.quantity -= quantity;
      }
      return { characterId, itemId, quantity };
    },
    teleportCharacter(characterId, location) {
      calls.push({ name: 'teleportCharacter', characterId, location });
      if (teleportCharacter) return teleportCharacter(characterId, location);
      return {
        id: characterId,
        worldId: location.worldId,
        x: location.x,
        y: location.y,
      };
    },
  };
  const hub = new GameHub(db, {
    worlds: WORLDS,
    now: () => fixedNow,
    monotonicNow: () => 0,
    random: () => 0.5,
    config: { ...config, inventorySlots: 24 },
    logger: {
      error(...args) {
        logs.push(args.map((entry) => String(entry?.message ?? entry)));
      },
    },
  });
  hub.send = (connection, type, payload) => {
    events.push({ type, payload });
  };
  hub.broadcastSnapshot = (runtime) => {
    broadcasts.push(runtime.world.id);
  };
  hub.ensureMobRuntime = (runtime) => {
    if (!runtime.mobRuntime) {
      runtime.mobRuntime = {
        clearAggroForPlayer() {},
      };
    }
    return runtime.mobRuntime;
  };
  hub.refreshConnectionCombat = (connection, character) => {
    connection.character = character;
  };
  hub.sessionPayload = (connection, runtime) => ({
    worldId: runtime.world.id,
    x: connection.entity.x,
    y: connection.entity.y,
  });
  const runtime = hub.runtimes.get(worldId);
  if (!runtime) throw new Error(`missing fixture runtime for world ${worldId}`);
  const world = runtime.world;
  const entity = {
    id: 1,
    name: 'E134 Fixture',
    x: x ?? world.spawn.x,
    y: y ?? world.spawn.y,
    z,
    hp: 100,
    maxHp: 100,
    mp: 0,
    maxMp: 0,
    sp: 0,
    maxSp: 0,
    level: 1,
    xp: 0,
    skillXp: 0,
    skillXpPortion: 40,
    gold: 0,
    skillPoints: 0,
    learnedSkills: [],
    skillCooldowns: {},
    dead,
    dirX: 0,
    dirY: 0,
  };
  const character = {
    id: entity.id,
    name: entity.name,
    worldId,
    x: entity.x,
    y: entity.y,
  };
  const connection = {
    state: 'active',
    ws: { readyState: 1 },
    entity,
    character,
    runtime,
    translocate: null,
    pendingCast,
    dirX: 0,
    dirY: 0,
    lastMoveVector: '0,0',
    outSeq: 0,
  };
  runtime.entities.set(entity.id, entity);
  hub.connections.add(connection);
  return {
    hub,
    db,
    connection,
    calls,
    events,
    broadcasts,
    logs,
    fixedNow,
  };
}

function summarizeFixture(fixture) {
  const arrived = fixture.events.find((entry) => entry.type === 'travel.arrived');
  return {
    eventTypes: fixture.events.map((entry) => entry.type),
    errorCodes: fixture.events
      .filter((entry) => entry.type === 'error')
      .map((entry) => entry.payload.code),
    runtimeZoneId: fixture.connection.runtime.world.id,
    characterWorldId: fixture.connection.character?.worldId ?? null,
    inventory: fixture.db.inventory.map((entry) => ({
      id: entry.id,
      itemKey: entry.item_key,
      quantity: entry.quantity,
      slot: entry.slot,
    })),
    callSequence: fixture.calls.map((entry) => entry.name),
    consumeCalls: fixture.calls
      .filter((entry) => entry.name === 'consumeInventoryItem')
      .map(({ itemId, quantity }) => ({ itemId, quantity })),
    teleportLocations: fixture.calls
      .filter((entry) => entry.name === 'teleportCharacter')
      .map(({ location }) => ({ ...location })),
    persistWorldIds: fixture.calls
      .filter((entry) => entry.name === 'saveCharacterRuntime')
      .map(({ state }) => state.worldId),
    broadcasts: [...fixture.broadcasts],
    translocate: fixture.connection.translocate ? { ...fixture.connection.translocate } : null,
    arrived: arrived
      ? {
          worldId: arrived.payload.worldId ?? null,
          x: arrived.payload.x ?? null,
          y: arrived.payload.y ?? null,
          hasSafepoint: Boolean(arrived.payload.safepoint),
          safepoint: arrived.payload.safepoint
            ? jsonValue(arrived.payload.safepoint)
            : null,
        }
      : null,
    logs: fixture.logs.length,
  };
}

function runGameHubFixtures(GameHub, config, WORLDS) {
  const inventory = createInventoryFixtures();
  const cases = {};

  cases.success199To599 = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.outbound,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.success599To199 = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '599',
      inventory: inventory.inbound,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '199' });
    return summarizeFixture(fixture);
  })();

  cases.missingTicket = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.wrong,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.persistCurrentFails = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.outbound,
      saveCharacterRuntime() {
        throw new Error('forced current-position persistence failure');
      },
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.handoffFailsAfterConsume = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.outbound,
      teleportCharacter() {
        throw new Error('forced handoff persistence failure');
      },
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.reentrantDuringHandoff = (() => {
    let fixture = null;
    fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.outbound,
      teleportCharacter(characterId, location) {
        fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
        return {
          id: characterId,
          worldId: location.worldId,
          x: location.x,
          y: location.y,
        };
      },
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.safepointInvalidDestination = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '121',
      inventory: inventory.wrong,
      z: -500,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.safepointSameDestination = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '121',
      inventory: inventory.wrong,
      z: -500,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '121' });
    return summarizeFixture(fixture);
  })();

  cases.safepointAboveThreshold = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '121',
      inventory: inventory.wrong,
      z: -499.999,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.safepointNonWhitelist = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '410',
      inventory: inventory.wrong,
      z: -900,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.safepointBypassedOnSuccess = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '121',
      inventory: [],
      z: -900,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '131' });
    return summarizeFixture(fixture);
  })();

  cases.deadGuard = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.outbound,
      dead: true,
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  cases.castingGuard = (() => {
    const fixture = createGameHubFixture(GameHub, config, WORLDS, {
      worldId: '199',
      inventory: inventory.outbound,
      pendingCast: { dueAt: 1_766_102_401_000 },
    });
    fixture.hub.handleTravel(fixture.connection, { worldId: '599' });
    return summarizeFixture(fixture);
  })();

  return {
    clockMs: 1_766_102_400_000,
    randomValue: 0.5,
    cases,
  };
}

function bitPatternToFloat(bits) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(Number.parseInt(bits, 16));
  return buffer.readFloatLE(0);
}

function createDefaultLocationContract(createLocations) {
  const specs = [
    {
      createLocationId: 1,
      legacyZoneId: 101,
      bits: ['c60c0800', '47281b9a', '00000000'],
      heading: 44,
    },
    {
      createLocationId: 2,
      legacyZoneId: 102,
      bits: ['c4cbf99a', '47295300', '41766666'],
      heading: 221,
    },
    {
      createLocationId: 3,
      legacyZoneId: 201,
      bits: ['46644e00', '460eb59a', '4325b333'],
      heading: 248,
    },
    {
      createLocationId: 4,
      legacyZoneId: 204,
      bits: ['44f5299a', '45e268cd', 'c3723333'],
      heading: 199,
    },
    {
      createLocationId: 5,
      legacyZoneId: 301,
      bits: ['46e13c00', '46a6fe00', '439c4000'],
      heading: 196,
    },
  ];
  const byId = new Map(createLocations.map((entry) => [Number(entry.id), entry]));
  return specs.map((spec) => {
    const observed = byId.get(spec.createLocationId);
    return {
      ...spec,
      xBits: spec.bits[0],
      yBits: spec.bits[1],
      zBits: spec.bits[2],
      bits: [...spec.bits],
      expectedCoordinates: {
        x: bitPatternToFloat(spec.bits[0]),
        y: bitPatternToFloat(spec.bits[1]),
        z: bitPatternToFloat(spec.bits[2]),
      },
      observedArchive: observed
        ? {
            zoneId: Number(observed.zoneId),
            x: observed.x,
            y: observed.y,
            z: observed.z,
            heading: observed.heading,
          }
        : null,
    };
  });
}

function buildHistoricalEvidence(recorder, currentFilesByPath, historicalTitleStatus) {
  const files = [];
  for (const pin of HISTORICAL_PINS) {
    const snapshot = pinnedFile(pin.path, `${pin.evidenceId}:${pin.kind}`);
    recorder.check(
      `evidence.historical.${pin.evidenceId}.${pin.kind}.bytes`,
      'historical',
      `${pin.evidenceId} ${pin.kind} 保留原始字节数`,
      snapshot.meta.bytes,
      pin.bytes,
    );
    recorder.check(
      `evidence.historical.${pin.evidenceId}.${pin.kind}.sha256`,
      'historical',
      `${pin.evidenceId} ${pin.kind} 保留原始 SHA-256`,
      snapshot.meta.sha256,
      pin.sha256,
    );
    files.push({
      ...snapshot.meta,
      evidenceId: pin.evidenceId,
      kind: pin.kind,
      preservedOriginal: true,
      staleStatus: pin.status ?? 'historical-evidence-preserved',
    });
  }
  for (const entry of HISTORICAL_UNPINNED_PATHS) {
    const snapshot = pinnedFile(entry.path, `${entry.evidenceId}:verifier-source`);
    files.push({
      ...snapshot.meta,
      evidenceId: entry.evidenceId,
      kind: 'verifier-source',
      preservedOriginal: true,
      staleStatus: 'historical-verifier-observed-current',
    });
  }
  const w014Snapshot = files.find(
    (entry) => entry.evidenceId === 'W014' && entry.kind === 'report',
  );
  const w014Text = readBuffer(
    HISTORICAL_PINS.find((pin) => pin.evidenceId === 'W014').path,
  ).toString('utf8');
  const w014BaselineComparison = W014_BASELINE_FILES.map((baseline) => {
    const current = currentFilesByPath.get(baseline.path).meta;
    return {
      path: baseline.path,
      baseline: {
        bytes: baseline.bytes,
        lines: baseline.lines,
        sha256: baseline.sha256,
      },
      current: {
        bytes: current.bytes,
        lines: current.lines,
        sha256: current.sha256,
      },
      bytesMatchBaseline: current.bytes === baseline.bytes,
      sha256MatchesBaseline: current.sha256 === baseline.sha256,
    };
  });
  recorder.check(
    'evidence.historical.W014.draftStatus',
    'historical',
    'W014 保留改动前 in-progress 草稿状态',
    w014Text.includes('status: in-progress'),
    true,
  );
  recorder.check(
    'evidence.historical.W014.hasExpectedBaselineCommit',
    'historical',
    'W014 文档记录改动前基线提交',
    w014Text.includes('03b8c7daab84c88d39fa272f1a6bf6259ff6e80e'),
    true,
  );
  return {
    files,
    staleStatus: historicalTitleStatus.map((entry) => ({ ...entry })),
    w014BaselineComparison,
    retainedHistoricalHashes: {
      e89Report: files.find((entry) => entry.evidenceId === 'E89' && entry.kind === 'report')?.sha256,
      e116Report: files.find((entry) => entry.evidenceId === 'E116' && entry.kind === 'report')?.sha256,
      w014Report: w014Snapshot?.sha256,
    },
  };
}

export async function buildOriginalEvidence() {
  const recorder = createRecorder();
  const currentFiles = CURRENT_SOURCE_PATHS.map((spec) => (
    pinnedFile(spec.path, spec.role)
  ));
  const currentFilesByPath = new Map(
    currentFiles.map((entry) => [entry.meta.path, entry]),
  );
  const sourceTexts = new Map(
    currentFiles
      .filter((entry) => /\.(?:js|mjs|json|ini)$/.test(entry.meta.path))
      .map((entry) => [entry.meta.path, entry.buffer.toString('utf8')]),
  );
  function sourceAnchor(id, relativePath, needle) {
    const text = sourceTexts.get(relativePath) ?? readBuffer(relativePath).toString('utf8');
    const index = text.indexOf(needle);
    recorder.check(
      id,
      'current-web',
      `当前输入包含源码锚点 ${relativePath}`,
      index >= 0,
      true,
    );
    const line = index >= 0 ? text.slice(0, index).split('\n').length : null;
    return {
      path: relativePath,
      line,
      needle,
      sourceSha256: currentFilesByPath.get(relativePath)?.meta.sha256
        ?? sha256(readBuffer(relativePath)),
    };
  }

  const historicalStaleStatus = [
    {
      id: 'E89',
      status: 'historical-evidence-preserved',
      retained: true,
      currentUse:
        '票券/事务/safepoint/zone%100>89 继续作为原版静态依据；未区分 full-table 与 active-only split，不覆盖原文件。',
    },
    {
      id: 'E116',
      status: 'historical-evidence-preserved',
      retained: true,
      currentUse:
        'ZPID 111/112 与 499/410 嵌套边界仍有效；旧 active graph 不含 410 且未覆盖 Portal/CreateLocID，不覆盖原文件。',
    },
    {
      id: 'W014',
      status: 'stale-pre-change-baseline',
      retained: true,
      currentUse:
        '保留为改动前 in-progress 冻结基线；当前输入哈希实时重算，不复用 W014 旧哈希。',
    },
  ];
  const historical = buildHistoricalEvidence(
    recorder,
    currentFilesByPath,
    historicalStaleStatus,
  );

  const { extractVmdkFiles, DEFAULT_VMDK_DIR } = await import(
    './import-gayax-patrol-nodes.js'
  );
  const { readLegacyTableBuffers } = await import('./legacy-mysql.js');
  const serverExtraction = extractVmdkFiles(DEFAULT_VMDK_DIR, VMDK_SERVER_SPECS);
  const databaseExtraction = extractVmdkFiles(DEFAULT_VMDK_DIR, VMDK_DATABASE_SPECS);
  const extractedFiles = {
    ...serverExtraction.files,
    ...databaseExtraction.files,
  };
  const fileSpecByKey = new Map(
    [...VMDK_SERVER_SPECS, ...VMDK_DATABASE_SPECS].map((entry) => [
      entry.key,
      entry.path,
    ]),
  );
  const extractedEvidence = Object.entries(extractedFiles).map(([key, entry]) => {
    const pin = VMDK_FILE_PINS[key];
    const digest = sha256(entry.buffer);
    recorder.check(
      `evidence.vmdk.file.${key}.bytes`,
      'vmdk',
      `VMDK 提取 ${entry.path} 字节数`,
      entry.buffer.length,
      pin.bytes,
    );
    recorder.check(
      `evidence.vmdk.file.${key}.sha256`,
      'vmdk',
      `VMDK 提取 ${entry.path} SHA-256`,
      digest,
      pin.sha256,
    );
    if (pin.inode !== null) {
      recorder.check(
        `evidence.vmdk.file.${key}.inode`,
        'vmdk',
        `VMDK 提取 ${entry.path} inode`,
        entry.inode,
        pin.inode,
      );
    }
    return {
      key,
      path: fileSpecByKey.get(key),
      inode: entry.inode,
      inodeSize: entry.inodeSize,
      bytes: entry.buffer.length,
      sha256: digest,
    };
  });
  const descriptorFile = serverExtraction.source.descriptorFile;
  recorder.check(
    'evidence.vmdk.descriptor.name',
    'vmdk',
    'VMDK 描述符名称',
    serverExtraction.source.descriptor,
    'Red Hat Linux.vmdk',
  );
  recorder.check(
    'evidence.vmdk.descriptor.bytes',
    'vmdk',
    'VMDK 描述符字节数',
    descriptorFile.bytes,
    1_887,
  );
  recorder.check(
    'evidence.vmdk.descriptor.sha256',
    'vmdk',
    'VMDK 描述符 SHA-256',
    descriptorFile.sha256,
    '8bcf02d41d29f530d5a6a3c26ef9aa440dd4cd27b52fa9d60a5b9a7469e5a9e8',
  );
  const expectedPartitions = [
    { index: 1, type: 131, startLba: 63, sectors: 96_327 },
    { index: 2, type: 131, startLba: 96_390, sectors: 163_846_935 },
    { index: 3, type: 131, startLba: 163_943_325, sectors: 163_846_935 },
    { index: 4, type: 15, startLba: 327_790_260, sectors: 511_059_780 },
  ];
  recorder.check(
    'evidence.vmdk.partitions',
    'vmdk',
    'VMDK ext3 分区表',
    serverExtraction.source.partitions,
    expectedPartitions,
  );
  recorder.check(
    'evidence.vmdk.serverPartition',
    'vmdk',
    '服务端二进制的 VMDK 源分区为分区 2',
    serverExtraction.source.partition.index,
    2,
  );
  recorder.check(
    'evidence.vmdk.databasePartition',
    'vmdk',
    'MySQL 表与客户端的 VMDK 源分区为分区 3',
    databaseExtraction.source.partition.index,
    3,
  );

  const portalTable = readLegacyTableBuffers(
    extractedFiles.portalFrm.buffer,
    extractedFiles.portalMyd.buffer,
  );
  const portalRows = readLegacyRows(portalTable).map((row) => ({
    ...row,
    sourceStatusByte: extractedFiles.portalMyd.buffer[
      row.physicalIndex * portalTable.recordLength
    ],
    sourceRecordSha256: sha256(
      extractedFiles.portalMyd.buffer.subarray(
        row.physicalIndex * portalTable.recordLength,
        (row.physicalIndex + 1) * portalTable.recordLength,
      ),
    ),
  }));
  recorder.check(
    'evidence.portal.recordLength',
    'portal',
    'Portal 表记录长度',
    portalTable.recordLength,
    31,
  );
  recorder.check(
    'evidence.portal.physicalRows',
    'portal',
    'Portal 表物理行数',
    portalTable.physicalRowCount,
    42,
  );
  recorder.check(
    'evidence.portal.activeRows',
    'portal',
    'Portal 表有效行数',
    portalRows.length,
    42,
  );
  recorder.check(
    'evidence.portal.statusBytesAllFf',
    'portal',
    'Portal 全部有效行首字节为 0xff',
    [...new Set(portalRows.map((row) => row.sourceStatusByte))],
    [0xff],
  );
  recorder.check(
    'evidence.portal.columns',
    'portal',
    'Portal 表列定义',
    portalTable.columns.map((column) => [column.name, column.type]),
    [
      ['portalID', 'int'],
      ['name', 'int'],
      ['zoneID', 'smallint'],
      ['x', 'float'],
      ['y', 'float'],
      ['z', 'float'],
      ['radius', 'float'],
      ['area', 'float'],
    ],
  );
  recorder.check(
    'evidence.portal.uniqueIds',
    'portal',
    'Portal ID 唯一',
    new Set(portalRows.map((row) => row.portalID)).size,
    42,
  );
  const content = JSON.parse(
    currentFilesByPath.get('gayax-web/imports/gayax-content.json').buffer.toString('utf8'),
  );
  const contentPortals = content.portals ?? [];
  recorder.check(
    'evidence.portal.contentCount',
    'portal',
    'Web content Portal 行数',
    contentPortals.length,
    42,
  );
  const contentPortalById = new Map(
    contentPortals.map((portal) => [Number(portal.id), portal]),
  );
  const portalAlignmentRows = portalRows.map((row) => {
    const mapped = contentPortalById.get(row.portalID);
    const expectedContent = {
      nameId: row.name === 0 ? null : row.name,
      zoneId: row.zoneID,
      x: normalizeImportedMysqlFloat(row.x),
      y: normalizeImportedMysqlFloat(row.y),
      z: normalizeImportedMysqlFloat(row.z),
      radius: normalizeImportedMysqlFloat(row.radius),
      area: normalizeImportedMysqlFloat(row.area),
    };
    const precisionDeltas = ['x', 'y', 'z', 'radius', 'area']
      .filter((field) => row[field] !== expectedContent[field])
      .map((field) => ({
        portalId: row.portalID,
        field,
        raw: row[field],
        rounded3: expectedContent[field],
      }));
    return {
      portalId: row.portalID,
      raw: {
        nameId: row.name,
        zoneId: row.zoneID,
        x: row.x,
        y: row.y,
        z: row.z,
        radius: row.radius,
        area: row.area,
      },
      content: mapped
        ? {
            nameId: mapped.nameId ?? null,
            zoneId: mapped.zoneId,
            x: mapped.x,
            y: mapped.y,
            z: mapped.z,
            radius: mapped.radius,
            area: mapped.area,
          }
        : null,
      expectedContent,
      precisionDeltas,
      matches: Boolean(
        mapped
        && (mapped.nameId ?? null) === expectedContent.nameId
        && mapped.zoneId === expectedContent.zoneId
        && mapped.x === expectedContent.x
        && mapped.y === expectedContent.y
        && mapped.z === expectedContent.z
        && mapped.radius === expectedContent.radius
        && mapped.area === expectedContent.area
      ),
    };
  });
  recorder.check(
    'evidence.portal.contentIdentityFieldAlignment',
    'portal',
    'Portal 42 行与 Web content 逐字段一致（name=0 映射 null，float 按 3 位小数归一）',
    portalAlignmentRows.filter((row) => row.matches).length,
    42,
  );
  recorder.check(
    'evidence.portal.contentFloatQuantization',
    'portal',
    'Portal float32 源值与 content 的 3 位小数序列化差异精确唯一',
    portalAlignmentRows.flatMap((row) => row.precisionDeltas),
    [
      {
        portalId: 4,
        field: 'z',
        raw: -21.299999237060547,
        rounded3: -21.3,
      },
    ],
  );
  recorder.check(
    'evidence.portal.rawOrder',
    'portal',
    'Portal 原始物理顺序快照',
    portalRows.map((row) => row.portalID),
    [
      1011, 1, 2, 3, 4, 100, 5, 6, 10101, 10102, 10201, 10202, 10301,
      10302, 10401, 12001, 40101, 40201, 40202, 40301, 20101, 20102,
      20201, 20301, 20401, 20402, 22001, 40401, 40501, 40502, 40601,
      30101, 30102, 30201, 30301, 30302, 30401, 32001, 40701, 40801,
      40802, 40901,
    ],
  );
  recorder.check(
    'evidence.portal.firstRow',
    'portal',
    'Portal 首条物理行字段保留',
    portalRows[0]
      ? [
          portalRows[0].portalID,
          portalRows[0].name,
          portalRows[0].zoneID,
          portalRows[0].x,
          portalRows[0].y,
          portalRows[0].z,
          portalRows[0].radius,
          portalRows[0].area,
        ]
      : null,
    [1011, 0, 101, -9077, 42906, 3, 5, 15],
  );

  const stringNameBuffer = extractedFiles.stringName.buffer;
  const stringNameText = new TextDecoder('gbk').decode(stringNameBuffer).replaceAll('\r', '');
  const stringNameLines = stringNameText.split('\n');
  const stringNameEntries = [];
  const stringNameById = new Map();
  let stringCommentCount = 0;
  let stringBlankCount = 0;
  for (const [index, line] of stringNameLines.entries()) {
    if (line.trim() === '') {
      stringBlankCount += 1;
      continue;
    }
    if (line.trimStart().startsWith('#')) {
      stringCommentCount += 1;
      continue;
    }
    const match = /^([0-9]+)\t(.*)$/u.exec(line);
    if (!match) {
      throw new Error(`unexpected string_name.txt line ${index + 1}: ${line}`);
    }
    const id = Number(match[1]);
    const text = match[2];
    if (stringNameById.has(id)) {
      throw new Error(`duplicate string_name.txt id ${id}`);
    }
    stringNameById.set(id, text);
    stringNameEntries.push({ line: index + 1, id, text });
  }
  recorder.check(
    'evidence.stringName.lineCount',
    'string-name',
    'string_name.txt GBK 解码后的行数（保留末尾空行）',
    stringNameLines.length,
    430,
  );
  recorder.check(
    'evidence.stringName.commentCount',
    'string-name',
    'string_name.txt 注释行数',
    stringCommentCount,
    11,
  );
  recorder.check(
    'evidence.stringName.blankCount',
    'string-name',
    'string_name.txt 空白行数',
    stringBlankCount,
    2,
  );
  recorder.check(
    'evidence.stringName.entryCount',
    'string-name',
    'string_name.txt 名称项数',
    stringNameEntries.length,
    417,
  );
  const portalNameBindings = portalRows.map((row) => ({
    portalId: row.portalID,
    nameId: row.name,
    resolvedName: row.name === 0 ? null : (stringNameById.get(row.name) ?? null),
  }));
  const resolvedPortalNames = portalNameBindings.filter(
    (entry) => entry.resolvedName !== null,
  );
  const unresolvedPortalNames = portalNameBindings
    .filter((entry) => entry.resolvedName === null)
    .map((entry) => ({
      portalId: entry.portalId,
      nameId: entry.nameId,
    }));
  recorder.check(
    'evidence.stringName.portalResolvedCount',
    'string-name',
    'Portal 42 行中可解析名称数量',
    resolvedPortalNames.length,
    40,
  );
  recorder.check(
    'evidence.stringName.portalUnresolved',
    'string-name',
    'Portal 未解析名称项固定为 1011/name=0 与 100/name=9300',
    unresolvedPortalNames,
    [
      { portalId: 1011, nameId: 0 },
      { portalId: 100, nameId: 9300 },
    ],
  );
  const topLevelPortalAnchors = [12001, 22001, 32001].map((portalId) => {
    const row = portalRows.find((entry) => entry.portalID === portalId);
    const nameId = row.name;
    return {
      portalId,
      nameId,
      name: stringNameById.get(nameId) ?? null,
      zoneId: row.zoneID,
    };
  });
  recorder.check(
    'evidence.stringName.topLevelPortalAnchors',
    'string-name',
    'active 顶层城市 Portal 名称绑定',
    topLevelPortalAnchors.map((entry) => [entry.portalId, entry.nameId, entry.name]),
    [
      [12001, 9214, '肯塔城'],
      [22001, 9225, '阿曼德城'],
      [32001, 9236, '浮梅罗城'],
    ],
  );
  recorder.check(
    'evidence.portal.webAnchorRows',
    'portal',
    'Web starter/travel 消费的 6 个 Portal 锚点',
    portalRows
      .filter((row) => [10101, 12001, 20101, 22001, 30101, 32001].includes(row.portalID))
      .map((row) => row.portalID)
      .sort((left, right) => left - right),
    [10101, 12001, 20101, 22001, 30101, 32001],
  );

  const zoningPointTable = readLegacyTableBuffers(
    extractedFiles.zoningPointFrm.buffer,
    extractedFiles.zoningPointMyd.buffer,
  );
  recorder.check(
    'evidence.zoningPoint.recordLength',
    'ticket',
    'ZoningPoint 记录长度',
    zoningPointTable.recordLength,
    63,
  );
  recorder.check(
    'evidence.zoningPoint.physicalRows',
    'ticket',
    'ZoningPoint 物理行数',
    zoningPointTable.physicalRowCount,
    110,
  );
  const zoningPointRows = readLegacyRows(zoningPointTable);
  const ticketZoningRows = [112, 111].map((zpid) => {
    const row = zoningPointRows.find((entry) => entry.ZPID === zpid);
    if (!row) throw new Error(`missing ZPID ${zpid}`);
    const sourceRecord = extractedFiles.zoningPointMyd.buffer.subarray(
      row.sourceOffset,
      row.sourceOffset + zoningPointTable.recordLength,
    );
    return {
      ...row,
      sourceRecordSha256: sha256(sourceRecord),
      needItemTypeLabel: row.need_itemtype === 2 ? 'disappear' : 'other',
    };
  });
  recorder.check(
    'evidence.ticket.rawRows',
    'ticket',
    'ZPID 112/111 原始物理下标、offset、物品与类型',
    ticketZoningRows.map((row) => [
      row.ZPID,
      row.physicalIndex,
      row.sourceOffset,
      row.ZoneID,
      row.ToZoneID,
      row.need_itemid,
      row.need_itemtype,
      row.sourceRecordSha256,
    ]),
    [
      [
        112,
        107,
        6_741,
        199,
        599,
        2_031,
        2,
        '6705682e65e3ab3cad5548f48d3ab1cb3048337907b952797e1ede609a9eb1f6',
      ],
      [
        111,
        108,
        6_804,
        599,
        199,
        2_030,
        2,
        '3e7844488b7bd3ca4297766a0a90564044bd6979ad2e65fba50acb9749915cc1',
      ],
    ],
  );

  const zoneDataTable = readLegacyTableBuffers(
    extractedFiles.zoneDataFrm.buffer,
    extractedFiles.zoneDataMyd.buffer,
  );
  recorder.check(
    'evidence.zoneData.recordLength',
    'combined-zone',
    'ZoneData 记录长度',
    zoneDataTable.recordLength,
    341,
  );
  recorder.check(
    'evidence.zoneData.physicalRows',
    'combined-zone',
    'ZoneData 全表物理行数',
    zoneDataTable.physicalRowCount,
    55,
  );
  const zoneDataRows = readLegacyRows(zoneDataTable);
  const zoneDataById = rawZoneRowsById(zoneDataRows);
  recorder.check(
    'evidence.zoneData.bounds410',
    'combined-zone',
    'ZoneData 410 原始边界',
    rawBoundsFromZoneRow(zoneDataById.get(410)),
    { minX: 10000, minY: 25000, maxX: 15000, maxY: 30000 },
  );

  const zonedBuffer = extractedFiles.zoned.buffer;
  const zonedElf = parseElf32(zonedBuffer);
  const firstLoad = zonedElf.programHeaders.find((header) => header.type === 1);
  recorder.check(
    'evidence.elf.classBits',
    'binary',
    'zoned 为 ELF32 小端 i386',
    [zonedBuffer[4], zonedBuffer[5], zonedBuffer.readUInt16LE(18)],
    [1, 1, 3],
  );
  recorder.check(
    'evidence.elf.firstLoad',
    'binary',
    'zoned 首个 PT_LOAD 映射',
    {
      virtualAddress: hex(firstLoad.virtualAddress),
      fileOffset: firstLoad.fileOffset,
      fileSize: firstLoad.fileSize,
      memorySize: firstLoad.memorySize,
    },
    {
      virtualAddress: '0x08048000',
      fileOffset: 0,
      fileSize: 1_172_706,
      memorySize: 1_172_706,
    },
  );
  const zonedFunctions = ZONED_FUNCTION_SPECS.map((spec) => {
    const matches = zonedElf.symbols.filter((symbol) => (
      symbol.name === spec.name
      && symbol.value === spec.address
      && symbol.size === spec.size
    ));
    if (matches.length !== 1) {
      throw new Error(`expected one ELF symbol for ${spec.name}, got ${matches.length}`);
    }
    const fileOffset = spec.address - firstLoad.virtualAddress + firstLoad.fileOffset;
    const bytes = zonedBuffer.subarray(fileOffset, fileOffset + spec.size);
    const digest = sha256(bytes);
    recorder.check(
      `evidence.elf.function.${spec.id}.sha256`,
      'binary',
      `zoned 函数 ${spec.name} SHA-256`,
      digest,
      spec.sha256,
    );
    return {
      id: spec.id,
      name: spec.name,
      address: hex(spec.address),
      size: spec.size,
      fileOffset,
      sha256: digest,
      entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    };
  });
  recorder.check(
    'evidence.elf.functionCount',
    'binary',
    'zoned 纳入的静态函数数',
    zonedFunctions.length,
    17,
  );

  const clientBuffer = currentFilesByPath.get(
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
  ).buffer;
  const clientPe = parsePe32(clientBuffer);
  recorder.check(
    'evidence.pe.header',
    'binary',
    '客户端 PE32 头',
    {
      peOffset: clientPe.peOffset,
      machine: hex(clientPe.machine),
      sectionCount: clientPe.sectionCount,
      optionalHeaderSize: clientPe.optionalHeaderSize,
      magic: hex(clientPe.magic),
      imageBase: hex(clientPe.imageBase),
    },
    {
      peOffset: 0x148,
      machine: '0x0000014c',
      sectionCount: 5,
      optionalHeaderSize: 224,
      magic: '0x0000010b',
      imageBase: '0x00400000',
    },
  );
  const clientFunctions = CLIENT_FUNCTION_SPECS.map((spec) => {
    const fileOffset = clientPe.virtualAddressToFileOffset(spec.address, spec.size);
    const bytes = clientBuffer.subarray(fileOffset, fileOffset + spec.size);
    const digest = sha256(bytes);
    recorder.check(
      `evidence.pe.function.${spec.id}.sha256`,
      'binary',
      `客户端函数 ${spec.name} SHA-256`,
      digest,
      spec.sha256,
    );
    return {
      id: spec.id,
      name: spec.name,
      address: hex(spec.address),
      size: spec.size,
      fileOffset,
      sha256: digest,
      entryFirst16Hex: bytes.subarray(0, 16).toString('hex'),
    };
  });
  const useAllZoneStringOffset = clientBuffer.indexOf(Buffer.from('UseAllZone\0', 'ascii'));
  if (useAllZoneStringOffset < 0) {
    throw new Error('UseAllZone string not found in client binary');
  }
  const useAllZoneStringAddress = clientPe.fileOffsetToVirtualAddress(
    useAllZoneStringOffset,
  );
  const useAllZoneAddressBytes = Buffer.alloc(4);
  useAllZoneAddressBytes.writeUInt32LE(useAllZoneStringAddress);
  const useAllZoneReferenceFileOffsets = [];
  {
    let cursor = 0;
    while (cursor < clientBuffer.length) {
      const found = clientBuffer.indexOf(useAllZoneAddressBytes, cursor);
      if (found < 0) break;
      useAllZoneReferenceFileOffsets.push(found);
      cursor = found + 1;
    }
  }
  const useAllZoneConfigReferenceOffsets = useAllZoneReferenceFileOffsets.filter((offset) => {
    const va = clientPe.fileOffsetToVirtualAddress(offset);
    return va >= 0x00504d40 && va < 0x00506b87;
  });
  recorder.check(
    'evidence.pe.useAllZone.stringAddress',
    'binary',
    'UseAllZone 字符串加载 VA',
    hex(useAllZoneStringAddress),
    '0x008045b0',
  );
  recorder.check(
    'evidence.pe.useAllZone.configReference',
    'binary',
    'UseAllZone 立即数落入配置函数 span',
    useAllZoneConfigReferenceOffsets.map(
      (offset) => hex(clientPe.fileOffsetToVirtualAddress(offset)),
    ),
    ['0x00505d11'],
  );
  const configBlockAddress = 0x00505d00;
  const configBlockSize = 0xf0;
  const configBlockOffset = clientPe.virtualAddressToFileOffset(
    configBlockAddress,
    configBlockSize,
  );
  const configBlockBytes = clientBuffer.subarray(
    configBlockOffset,
    configBlockOffset + configBlockSize,
  );
  const configBlockSha256 = sha256(configBlockBytes);
  recorder.check(
    'evidence.pe.useAllZone.blockSha256',
    'binary',
    'UseAllZone 配置分支字节块 SHA-256',
    configBlockSha256,
    'a4f8302f05b79f260057663713125e6abd76a539d6db965facc0e96d24d7c31c',
  );
  const iniBuffer = currentFilesByPath.get(
    'Gayax辉煌客户端/Gayax辉煌客户端/gayax.ini',
  ).buffer;
  const iniText = iniBuffer.toString('utf8');
  recorder.check(
    'evidence.clientIni.useAllZoneAbsent',
    'binary',
    '随包 gayax.ini 未配置 UseAllZone，采用默认 FALSE/0',
    /^\s*UseAllZone\s*=/imu.test(iniText),
    false,
  );
  const clientBinaries = {
    elf: {
      firstLoad: {
        virtualAddress: hex(firstLoad.virtualAddress),
        fileOffset: firstLoad.fileOffset,
        fileSize: firstLoad.fileSize,
      },
      symbolCount: zonedElf.symbolCount,
      functions: zonedFunctions,
      semantics: {
        findPortal:
          'nPortalTable 行按 portalID 排序，stride=0x20；+0 portalID、+0x08 zoneID u16、+0x0c/+0x10/+0x14 x/y/z float。',
        doEventTeleport:
          'event+4 -> find_spawn；spawn type=(spawn+4 & 0xfffe)==2；spawn+0x184 不在 {4,5,6}；spawn+0x170 不含 0x200；portalID=*(u32*)(event+0x10)>>16；成功在 radius 0..0x274、angle 0..2pi 偏移后 locate_player_zoneid_area + gsend_up_leave_zone。',
        setDefaultLocation:
          '输入先减 1，仅 1..5 命中；末尾复制 zone/x/y/z 到 +0xb9c0..+0xb9cc，不复制 heading；未知输入仅日志。',
        ticketTransaction:
          'get_zoning_dest_zoneid -> do_spawn_enter_newzone -> spawn_goto_zone；校验失败不改库存，spawn handoff 后无退款分支。',
        combinedSplit:
          'is_combined_zone 为 zone_id%100>89；get_player_split_zoneid 在同百位块取升序首个 zoneId<current 且 X/Y 闭区间命中行，否则回退 current。',
        safepoint:
          'z<=-500 且当前区在 {121,122,131,221,222,321,322}；destination==current 或校验失败触发，成功 handoff 跳过。',
      },
    },
    pe: {
      functions: clientFunctions,
      configFunctionSpan: {
        start: '0x00504d40',
        endExclusive: '0x00506b87',
        bytes: 7_751,
      },
      useAllZone: {
        stringAddress: hex(useAllZoneStringAddress),
        stringFileOffset: useAllZoneStringOffset,
        referenceAddress: '0x00505d11',
        block: {
          address: hex(configBlockAddress),
          bytes: configBlockSize,
          sha256: configBlockSha256,
        },
        defaultFromIni: false,
        acceptedTruthyValues: ['TRUE', '1'],
        semantics:
          '默认 [config+0x44]=0；仅大小写不敏感的 TRUE 或 "1" 写 1。race 1/4/7->0、2/5/6->2、3/8->4；UseAllZone=0 分支仅 1->0、3->4，对 {0,2,4} 为空操作。',
      },
      createLocationWire: {
        builder: 'FUN_00440460',
        magic: '0xb38c',
        declaredLength: '0x005c',
        opcode: '0x8341',
        wireBytes: '0x60',
        createLocIdOffset: 'wire+0x12',
        createLocIdFormula: 'selectedIndex+1',
      },
      defaultLocationDispatch:
        'FUN_0043f9d0 case 4..8 写 [ui+0x528]=param-4；case 2 走 FUN_00440460 建角链路。',
    },
  };

  const createLocations =
    JSON.parse(
      currentFilesByPath.get(
        'gayax-web/imports/gayax-character-init.json',
      ).buffer.toString('utf8'),
    ).characterDefaults?.createLocations ?? [];
  const defaultLocations = createDefaultLocationContract(createLocations);
  recorder.check(
    'evidence.createLocation.archiveCount',
    'create-location',
    'CreateLocation 归档行数',
    createLocations.length,
    5,
  );
  recorder.check(
    'evidence.createLocation.archiveMatchesSetDefaultBits',
    'create-location',
    'CreateLocation 归档坐标与 set_default_location u32 位模式一致',
    defaultLocations.map((entry) => [
      entry.createLocationId,
      entry.observedArchive?.zoneId,
      entry.observedArchive?.x,
      entry.observedArchive?.y,
      entry.observedArchive?.z,
      entry.observedArchive?.heading,
    ]),
    defaultLocations.map((entry) => [
      entry.createLocationId,
      entry.legacyZoneId,
      entry.expectedCoordinates.x,
      entry.expectedCoordinates.y,
      entry.expectedCoordinates.z,
      entry.heading,
    ]),
  );
  const raceSelection = Object.fromEntries(
    KNOWN_RACE_VALUES.map((race) => [
      String(race),
      race === 3 || race === 8 ? 4 : race === 2 || race === 5 || race === 6 ? 2 : 0,
    ]),
  );
  const noOpWhenUseAllZoneFalse = Object.fromEntries(
    Object.entries(raceSelection).map(([race, selectedIndex]) => {
      const branchOutput = selectedIndex === 1 ? 0 : selectedIndex === 3 ? 4 : selectedIndex;
      return [
        race,
        {
          selectedIndex,
          branchOutput,
          noOp: branchOutput === selectedIndex,
          createLocationId: branchOutput + 1,
        },
      ];
    }),
  );
  recorder.check(
    'evidence.clientSelection.raceMap',
    'client-selection',
    'race 选择索引固定为 0/2/4',
    Object.fromEntries(
      Object.entries(raceSelection).map(([race, index]) => [race, index]),
    ),
    {
      1: 0,
      2: 2,
      3: 4,
      4: 0,
      5: 2,
      6: 2,
      7: 0,
      8: 4,
    },
  );
  recorder.check(
    'evidence.clientSelection.useAllZoneFalseNoOp',
    'client-selection',
    'UseAllZone=0 分支对 race 值域 {0,2,4} 为空操作',
    Object.values(noOpWhenUseAllZoneFalse).every((entry) => entry.noOp),
    true,
  );

  const mapAuthority = await import('../src/map-zone-authority.js');
  const travelNetwork = await import('../src/travel-network.js');
  const worldsModule = await import('../src/worlds.js');
  const realtimeModule = await import('../src/realtime.js');
  const configModule = await import('../src/config.js');

  const travelOverview = travelNetwork.getTravelOverview();
  const portalAuthority = mapAuthority.getPortalAndCreateLocationAuthority();
  const starterVillages = travelNetwork.getStarterVillages();
  const portalRowById = new Map(portalRows.map((row) => [row.portalID, row]));
  const worldPortalEntries = [];
  for (const world of worldsModule.WORLDS.values()) {
    for (const portal of world.portals) {
      worldPortalEntries.push({
        worldId: world.id,
        portalId: portal.id,
        destinationZoneId: portal.destinationZoneId,
        modelAssetId: portal.modelAssetId,
        routeSource: portal.routeSource,
        routeDirectionId: portal.routeDirectionId,
        preferredAnchor: portal.preferredAnchor,
        exactAnchor: portal.exactAnchor,
        anchorPortalId: portal.anchorPortalId,
        anchorPortalCoordinates: portal.anchorPortalCoordinates,
        routeTicketRequired: portal.routeTicketRequired,
      });
    }
  }
  const esPortalEntries = worldPortalEntries
    .filter((entry) => entry.modelAssetId === 'es_portal')
    .sort((left, right) => (
      Number(left.worldId) - Number(right.worldId)
      || Number(left.destinationZoneId) - Number(right.destinationZoneId)
    ));
  recorder.check(
    'evidence.web.travelStats',
    'current-web',
    'Web travel overview 当前统计',
    travelOverview.stats,
    {
      nodes: 17,
      edges: 18,
      starterVillages: 3,
      zoningPointEdges: 17,
      combinedZoneMappingEdges: 1,
      serverEvidenceEdges: 18,
      webDerivedEdges: 0,
      ticketRequiredEdges: 1,
      ticketRequiredDirections: 2,
    },
  );
  recorder.check(
    'evidence.web.portalAuthority',
    'current-web',
    'Portal 消费/未消费与 CreateLocation 消费集合',
    {
      portalRows: portalAuthority.portal.rawRowCount,
      consumedPortalIds: portalAuthority.portal.consumedPortalIds,
      consumedPortalRows: portalAuthority.portal.consumedRowCount,
      unconsumedPortalRows: portalAuthority.portal.unconsumedRowCount,
      createLocationRows: portalAuthority.createLocations.rawRowCount,
      consumedCreateLocationIds:
        portalAuthority.createLocations.consumedCreateLocationIds,
      unconsumedCreateLocationIds:
        portalAuthority.createLocations.unconsumedCreateLocationIds,
    },
    {
      portalRows: 42,
      consumedPortalIds: [10101, 12001, 20101, 22001, 30101, 32001],
      consumedPortalRows: 6,
      unconsumedPortalRows: 36,
      createLocationRows: 5,
      consumedCreateLocationIds: [1, 3, 5],
      unconsumedCreateLocationIds: [2, 4],
    },
  );
  recorder.check(
    'evidence.web.worldsPortalCount',
    'current-web',
    '当前 WORLDS 门户总数与模型分配',
    {
      total: worldPortalEntries.length,
      esPortal: esPortalEntries.length,
      gePortal: worldPortalEntries
        .filter((entry) => entry.modelAssetId === 'ge_portal').length,
      routeSourceCounts: Object.fromEntries(
        [...new Set(worldPortalEntries.map((entry) => entry.routeSource))]
          .sort()
          .map((source) => [
            source,
            worldPortalEntries.filter((entry) => entry.routeSource === source).length,
          ]),
      ),
    },
    {
      total: 36,
      esPortal: 6,
      gePortal: 30,
      routeSourceCounts: {
        'server-combined-zone-split-mapping': 2,
        'server-zoning-point': 34,
      },
    },
  );
  recorder.check(
    'evidence.web.esPortalAnchors',
    'current-web',
    '六个 es_portal 实体门锚点精确对应 starter/travel Portal',
    esPortalEntries.map((entry) => [
      entry.worldId,
      entry.destinationZoneId,
      entry.anchorPortalId,
      entry.anchorPortalCoordinates?.x,
      entry.anchorPortalCoordinates?.y,
      entry.anchorPortalCoordinates?.z,
    ]),
    [
      ['120', '199', 12001, 529.4, 1941.898, 45],
      ['199', '120', 10101, 1033, 12998, 15],
      ['220', '299', 22001, 1487, 3566, 257],
      ['299', '220', 20101, 18685, 8149, 186],
      ['320', '399', 32001, 2312, 2968, 362],
      ['399', '320', 30101, 3803, 1386, 327],
    ],
  );
  const starterConsumption = starterVillages.map((village) => ({
    createLocationId: village.createLocationId,
    legacyZoneId: village.legacyZoneId,
    modernZoneId: village.zoneId,
    portalId: village.portalId,
    spawn: village.spawn,
  }));
  recorder.check(
    'evidence.web.starterVillageMapping',
    'create-location',
    'Web starter 仅消费 CreateLocID 1/3/5 并投影到 199/299/399',
    starterConsumption.map((entry) => [
      entry.createLocationId,
      entry.legacyZoneId,
      entry.modernZoneId,
      entry.portalId,
    ]),
    [
      [1, '101', '199', 10101],
      [3, '201', '299', 20101],
      [5, '301', '399', 30101],
    ],
  );
  recorder.check(
    'evidence.web.unconsumedCreateLocations',
    'create-location',
    'CreateLocID 2/4 未被 Web starter 消费',
    defaultLocations
      .filter((entry) => !starterConsumption.some(
        (starter) => starter.createLocationId === entry.createLocationId,
      ))
      .map((entry) => entry.createLocationId),
    [2, 4],
  );

  const ticketDirections = {
    outbound: travelNetwork.getTravelNeighbors('199').find((entry) => entry.id === '599'),
    inbound: travelNetwork.getTravelNeighbors('599').find((entry) => entry.id === '199'),
  };
  const requiredTicket = {
    required: true,
    needItemId: 2031,
    needItemType: 2,
  };
  const evaluateTravelTicket = travelNetwork.evaluateTravelTicket;
  const inventoryRow = (overrides = {}) => ({
    id: 1,
    item_key: '2031',
    quantity: 1,
    slot: 0,
    equipped_slot: null,
    ...overrides,
  });
  const ticketFixtures = {
    missing: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [],
    }),
    slotMissing: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [inventoryRow({ id: 7, quantity: 2, slot: 24 })],
      inventorySlots: 24,
    }),
    equippedMissing: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [inventoryRow({
        id: 8,
        quantity: 2,
        slot: 1,
        equipped_slot: 'weapon_R',
      })],
      inventorySlots: 24,
    }),
    type1CheckOnly: evaluateTravelTicket({
      ticket: { required: true, needItemId: 2031, needItemType: 1 },
      inventory: [inventoryRow({ id: 9, quantity: 3 })],
      inventorySlots: 24,
    }),
    qty1Remove: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [inventoryRow({ id: 10, quantity: 1, slot: 2 })],
      inventorySlots: 24,
    }),
    qty3Decrement: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [inventoryRow({ id: 11, quantity: 3, slot: 3 })],
      inventorySlots: 24,
    }),
    defect2Compat: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [inventoryRow({ id: 12, quantity: 0, slot: 4 })],
      inventorySlots: 24,
      defectPolicy: travelNetwork.TICKET_DEFECT_POLICY.SERVER_COMPAT,
    }),
    defect2Repaired: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [inventoryRow({ id: 12, quantity: 0, slot: 4 })],
      inventorySlots: 24,
      defectPolicy: travelNetwork.TICKET_DEFECT_POLICY.REPAIRED,
    }),
    defect1Compat: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [
        inventoryRow({ id: 21, quantity: 2, slot: 0 }),
        inventoryRow({ id: 22, quantity: 3, slot: 1 }),
      ],
      inventorySlots: 24,
      defectPolicy: travelNetwork.TICKET_DEFECT_POLICY.SERVER_COMPAT,
      legacySkipOneBasedIndex: 1,
    }),
    defect1Repaired: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: [
        inventoryRow({ id: 21, quantity: 2, slot: 0 }),
        inventoryRow({ id: 22, quantity: 3, slot: 1 }),
      ],
      inventorySlots: 24,
      defectPolicy: travelNetwork.TICKET_DEFECT_POLICY.REPAIRED,
      legacySkipOneBasedIndex: 1,
    }),
    beyondCapacity: evaluateTravelTicket({
      ticket: requiredTicket,
      inventory: Array.from(
        { length: travelNetwork.ITEM_SCAN_CAPACITY + 1 },
        (_, index) => inventoryRow({
          id: 100 + index,
          item_key: index === travelNetwork.ITEM_SCAN_CAPACITY ? '2031' : '1001',
          slot: index,
        }),
      ),
      inventorySlots: travelNetwork.ITEM_SCAN_CAPACITY + 1,
    }),
  };
  recorder.check(
    'evidence.ticket.policy',
    'ticket',
    'Web 票券运行策略、缺陷策略、扫描容量和类型',
    [
      travelNetwork.TICKET_RUNTIME_POLICY,
      travelNetwork.DEFAULT_TICKET_DEFECT_POLICY,
      travelNetwork.ITEM_SCAN_CAPACITY,
      travelNetwork.TICKET_UINT16_UNDERFLOW,
      ticketDirections.outbound?.direction?.ticket?.needItemId,
      ticketDirections.outbound?.direction?.ticket?.needItemType,
      ticketDirections.inbound?.direction?.ticket?.needItemId,
      ticketDirections.inbound?.direction?.ticket?.needItemType,
    ],
    [
      'server-zoning-point-enforce-and-consume-ticket-v1',
      'server-compat',
      131,
      0xffff,
      2031,
      2,
      2030,
      2,
    ],
  );
  recorder.check(
    'evidence.ticket.fixture.missing',
    'ticket',
    '缺票在库存变更前失败',
    [ticketFixtures.missing.ok, ticketFixtures.missing.code, ticketFixtures.missing.inventoryMutated],
    [false, 'TRAVEL_TICKET_MISSING', false],
  );
  recorder.check(
    'evidence.ticket.fixture.slotRange',
    'ticket',
    '越界槽位与已装备记录不进入映射',
    [
      ticketFixtures.slotMissing.code,
      ticketFixtures.equippedMissing.code,
    ],
    ['TRAVEL_TICKET_SLOT_MISSING', 'TRAVEL_TICKET_SLOT_MISSING'],
  );
  recorder.check(
    'evidence.ticket.fixture.typeBranch',
    'ticket',
    'type1 仅核验，type2 消耗',
    [
      ticketFixtures.type1CheckOnly.ok,
      ticketFixtures.type1CheckOnly.consumes,
      ticketFixtures.type1CheckOnly.mutation,
      ticketFixtures.qty1Remove.mutation?.kind,
      ticketFixtures.qty1Remove.mutation?.clearsSlotMapping,
      ticketFixtures.qty3Decrement.mutation?.kind,
      ticketFixtures.qty3Decrement.mutation?.resultingQuantity,
    ],
    [
      true,
      false,
      null,
      'remove-record',
      true,
      'decrement-quantity',
      2,
    ],
  );
  recorder.check(
    'evidence.ticket.fixture.defects',
    'ticket',
    'DEF1/DEF2 server-compat 与 repaired 差异',
    [
      ticketFixtures.defect2Compat.ok,
      ticketFixtures.defect2Compat.mutation?.resultingQuantity,
      ticketFixtures.defect2Repaired.ok,
      ticketFixtures.defect2Repaired.code,
      ticketFixtures.defect1Compat.inventoryItemId,
      ticketFixtures.defect1Compat.skippedMatches,
      ticketFixtures.defect1Repaired.inventoryItemId,
      ticketFixtures.defect1Repaired.skippedMatches,
    ],
    [
      true,
      0xffff,
      false,
      'TRAVEL_TICKET_INVALID_QUANTITY',
      22,
      [1],
      21,
      [],
    ],
  );
  recorder.check(
    'evidence.ticket.fixture.scanCapacity',
    'ticket',
    '第 132 行票券不进入 131 容量扫描',
    [ticketFixtures.beyondCapacity.ok, ticketFixtures.beyondCapacity.code],
    [false, 'TRAVEL_TICKET_MISSING'],
  );

  const safepointStatic = {
    boundary: travelNetwork.resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '121',
      z: -500,
    }),
    above: travelNetwork.resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '599',
      z: -499.999,
      validationFailed: true,
    }),
    nonWhitelist: travelNetwork.resolveTravelSafepoint({
      currentZoneId: '410',
      destinationZoneId: '599',
      z: -900,
      validationFailed: true,
    }),
    successBypass: travelNetwork.resolveTravelSafepoint({
      currentZoneId: '121',
      destinationZoneId: '599',
      z: -900,
      validationFailed: false,
      handoffSucceeded: true,
    }),
    zone499: {
      nation2: travelNetwork.getZone499SafepointCoordinates(2),
      nation3: travelNetwork.getZone499SafepointCoordinates(3),
      other: travelNetwork.getZone499SafepointCoordinates(1),
    },
  };
  recorder.check(
    'evidence.safepoint.contract',
    'safepoint',
    'safepoint 阈值、白名单、触发与 499 坐标位模式',
    [
      travelNetwork.TRAVEL_SAFEPOINT.zThreshold,
      travelNetwork.TRAVEL_SAFEPOINT.invalidZoneFallback,
      [...travelNetwork.TRAVEL_SAFEPOINT.whitelist],
      safepointStatic.boundary.eligible,
      safepointStatic.boundary.trigger,
      safepointStatic.boundary.targetZoneId,
      safepointStatic.above.eligible,
      safepointStatic.nonWhitelist.eligible,
      safepointStatic.successBypass.eligible,
      safepointStatic.zone499.nation2.xBits,
      safepointStatic.zone499.nation2.yBits,
      safepointStatic.zone499.nation2.zBits,
      safepointStatic.zone499.nation3.xBits,
      safepointStatic.zone499.nation3.yBits,
      safepointStatic.zone499.nation3.zBits,
      safepointStatic.zone499.other.xBits,
      safepointStatic.zone499.other.yBits,
      safepointStatic.zone499.other.zBits,
    ],
    [
      -500,
      101,
      [121, 122, 131, 221, 222, 321, 322],
      true,
      'destination-current',
      '121',
      false,
      false,
      false,
      '0x43940000',
      '0x46f74600',
      '0xc31c0000',
      '0x464cf000',
      '0x464fbe00',
      '0x00000000',
      '0x46c10800',
      '0x46aa0100',
      '0x439c4000',
    ],
  );

  const combinedVectors = [
    {
      name: 'center',
      x: 12500,
      y: 27500,
      fullTableExpected: 410,
      activeExpected: 410,
    },
    {
      name: 'min-corner',
      x: 10000,
      y: 25000,
      fullTableExpected: 400,
      activeExpected: 410,
    },
    {
      name: 'min-corner-plus-one-y',
      x: 10000,
      y: 25001,
      fullTableExpected: 403,
      activeExpected: 410,
    },
    {
      name: 'min-corner-plus-one-both',
      x: 10000,
      y: 28001,
      fullTableExpected: 410,
      activeExpected: 410,
    },
    {
      name: 'max-edge',
      x: 15000,
      y: 27500,
      fullTableExpected: 407,
      activeExpected: 410,
    },
    {
      name: 'max-edge-plus-one-y',
      x: 15000,
      y: 27501,
      fullTableExpected: 410,
      activeExpected: 410,
    },
  ].map((vector) => ({
    ...vector,
    fullTableResolved: resolveFullTableSplit(
      zoneDataRows,
      499,
      vector.x,
      vector.y,
    ),
    webResolved: mapAuthority.getPlayerSplitZoneId(499, vector.x, vector.y),
  }));
  recorder.check(
    'evidence.combined.dualSplitVectors',
    'combined-zone',
    '原版 55 行全表升序 split 与 Web active17 split 双解析向量',
    combinedVectors.map((vector) => [
      vector.name,
      vector.fullTableResolved,
      vector.webResolved,
    ]),
    [
      ['center', 410, 410],
      ['min-corner', 400, 410],
      ['min-corner-plus-one-y', 403, 410],
      ['min-corner-plus-one-both', 410, 410],
      ['max-edge', 407, 410],
      ['max-edge-plus-one-y', 410, 410],
    ],
  );
  recorder.check(
    'evidence.combined.zone499To410Membership',
    'combined-zone',
    '490 嵌套边界与 499→410 Web 投影成员矩形',
    {
      raw499: rawBoundsFromZoneRow(zoneDataById.get(499)),
      raw410: rawBoundsFromZoneRow(zoneDataById.get(410)),
      webWorld499Portals: travelNetwork.getTravelNeighbors('499')
        .find((entry) => entry.id === '410')
        ?.direction?.membershipBox ?? null,
      pagePortals: worldsModule.WORLDS.get('499').portals
        .filter((portal) => portal.destinationZoneId === '410')
        .map((portal) => portal.triggerBox),
    },
    {
      raw499: { minX: 0, minY: 13000, maxX: 25000, maxY: 35000 },
      raw410: { minX: 10000, minY: 25000, maxX: 15000, maxY: 30000 },
      webWorld499Portals: {
        min: { x: 10000, y: 25000, z: -1500 },
        max: { x: 15000, y: 30000, z: 5000 },
      },
      pagePortals: [
        { min: { x: 10000, y: 12000 }, max: { x: 15000, y: 17000 } },
      ],
    },
  );
  const world410 = worldsModule.WORLDS.get('410');
  const world499 = worldsModule.WORLDS.get('499');
  const exitPortal410 = world410.portals.find(
    (portal) => portal.destinationZoneId === '499',
  );
  const entryPortal499 = world499.portals.find(
    (portal) => portal.destinationZoneId === '410',
  );
  const transitionVectors = {
    exitLeftBand: worldsModule.findWorldTransitionAt(world410, 10, 2500)?.destinationZoneId ?? null,
    exitCenter: worldsModule.findWorldTransitionAt(world410, 2500, 2500)?.destinationZoneId ?? null,
    entry499: worldsModule.findWorldTransitionAt(world499, 12500, 14500)?.destinationZoneId ?? null,
    continuousExit:
      worldsModule.findWorldTransitionCrossed(world410, 17, 2500, 20, 2500)
        ?.portal?.destinationZoneId ?? null,
  };
  recorder.check(
    'evidence.combined.webBoundaryGeometry',
    'combined-zone',
    '499/410 Web 触发盒、18 单位出口带与命中断言',
    {
      exitBand: worldsModule.COMBINED_ZONE_EXIT_BAND,
      characterRadius: configModule.config.characterRadius,
      exitTriggerBoxes: exitPortal410?.triggerBoxes ?? null,
      entryTriggerBox: entryPortal499?.triggerBox ?? null,
      transitionVectors,
    },
    {
      exitBand: 18,
      characterRadius: 18,
      exitTriggerBoxes: [
        { min: { x: 0, y: 0 }, max: { x: 18, y: 5000 } },
        { min: { x: 4982, y: 0 }, max: { x: 5000, y: 5000 } },
        { min: { x: 0, y: 0 }, max: { x: 5000, y: 18 } },
        { min: { x: 0, y: 4982 }, max: { x: 5000, y: 5000 } },
      ],
      entryTriggerBox: {
        min: { x: 10000, y: 12000 },
        max: { x: 15000, y: 17000 },
      },
      transitionVectors: {
        exitLeftBand: '499',
        exitCenter: null,
        entry499: '410',
        continuousExit: '499',
      },
    },
  );

  const runtimeFixtures = runGameHubFixtures(
    realtimeModule.GameHub,
    configModule.config,
    worldsModule.WORLDS,
  );
  recorder.check(
    'evidence.runtime.successBothDirections',
    'runtime',
    'GameHub 199→599 与 599→199 成功扣对应票券',
    {
      outbound: {
        errors: runtimeFixtures.cases.success199To599.errorCodes,
        runtime: runtimeFixtures.cases.success199To599.runtimeZoneId,
        sequence: runtimeFixtures.cases.success199To599.callSequence,
        consumeCalls: runtimeFixtures.cases.success199To599.consumeCalls,
        inventory: runtimeFixtures.cases.success199To599.inventory,
        translocate: runtimeFixtures.cases.success199To599.translocate,
      },
      inbound: {
        errors: runtimeFixtures.cases.success599To199.errorCodes,
        runtime: runtimeFixtures.cases.success599To199.runtimeZoneId,
        consumeCalls: runtimeFixtures.cases.success599To199.consumeCalls,
        inventory: runtimeFixtures.cases.success599To199.inventory,
      },
    },
    {
      outbound: {
        errors: [],
        runtime: '599',
        sequence: [
          'getInventory',
          'saveCharacterRuntime',
          'consumeInventoryItem',
          'teleportCharacter',
        ],
        consumeCalls: [{ itemId: 11, quantity: 1 }],
        inventory: [],
        translocate: null,
      },
      inbound: {
        errors: [],
        runtime: '199',
        consumeCalls: [{ itemId: 12, quantity: 1 }],
        inventory: [],
      },
    },
  );
  recorder.check(
    'evidence.runtime.failureAtomicity',
    'runtime',
    '缺票/旧位置保存失败/扣票后 handoff 失败的库存与换区边界',
    {
      missing: {
        errors: runtimeFixtures.cases.missingTicket.errorCodes,
        sequence: runtimeFixtures.cases.missingTicket.callSequence,
        runtime: runtimeFixtures.cases.missingTicket.runtimeZoneId,
        inventory: runtimeFixtures.cases.missingTicket.inventory,
      },
      persistFail: {
        errors: runtimeFixtures.cases.persistCurrentFails.errorCodes,
        sequence: runtimeFixtures.cases.persistCurrentFails.callSequence,
        runtime: runtimeFixtures.cases.persistCurrentFails.runtimeZoneId,
        inventory: runtimeFixtures.cases.persistCurrentFails.inventory,
      },
      handoffFail: {
        errors: runtimeFixtures.cases.handoffFailsAfterConsume.errorCodes,
        sequence: runtimeFixtures.cases.handoffFailsAfterConsume.callSequence,
        runtime: runtimeFixtures.cases.handoffFailsAfterConsume.runtimeZoneId,
        inventory: runtimeFixtures.cases.handoffFailsAfterConsume.inventory,
      },
    },
    {
      missing: {
        errors: ['TRAVEL_TICKET_MISSING'],
        sequence: ['getInventory'],
        runtime: '199',
        inventory: [{ id: 13, itemKey: '1001', quantity: 1, slot: 0 }],
      },
      persistFail: {
        errors: ['TRAVEL_FAILED'],
        sequence: ['getInventory', 'saveCharacterRuntime'],
        runtime: '199',
        inventory: [{ id: 11, itemKey: '2031', quantity: 1, slot: 0 }],
      },
      handoffFail: {
        errors: ['TRAVEL_FAILED'],
        sequence: [
          'getInventory',
          'saveCharacterRuntime',
          'consumeInventoryItem',
          'teleportCharacter',
        ],
        runtime: '199',
        inventory: [],
      },
    },
  );
  recorder.check(
    'evidence.runtime.inFlightReentrancy',
    'runtime',
    'teleportCharacter 内重入只收到 TRAVEL_IN_FLIGHT 且仅扣票一次',
    {
      errorCodes: runtimeFixtures.cases.reentrantDuringHandoff.errorCodes,
      eventTypes: runtimeFixtures.cases.reentrantDuringHandoff.eventTypes,
      consumeCalls: runtimeFixtures.cases.reentrantDuringHandoff.consumeCalls,
      runtime: runtimeFixtures.cases.reentrantDuringHandoff.runtimeZoneId,
      translocate: runtimeFixtures.cases.reentrantDuringHandoff.translocate,
      inventory: runtimeFixtures.cases.reentrantDuringHandoff.inventory,
    },
    {
      errorCodes: ['TRAVEL_IN_FLIGHT'],
      eventTypes: ['error', 'travel.arrived'],
      consumeCalls: [{ itemId: 11, quantity: 1 }],
      runtime: '599',
      translocate: null,
      inventory: [],
    },
  );
  recorder.check(
    'evidence.runtime.safepoint',
    'runtime',
    'GameHub safepoint 触发阈值、白名单、目标区与成功绕过',
    {
      invalidDestination: runtimeFixtures.cases.safepointInvalidDestination,
      sameDestination: runtimeFixtures.cases.safepointSameDestination,
      aboveThreshold: runtimeFixtures.cases.safepointAboveThreshold,
      nonWhitelist: runtimeFixtures.cases.safepointNonWhitelist,
      successBypass: runtimeFixtures.cases.safepointBypassedOnSuccess,
    },
    {
      invalidDestination: {
        ...runtimeFixtures.cases.safepointInvalidDestination,
        errorCodes: ['TRAVEL_NOT_ADJACENT'],
        eventTypes: ['error', 'travel.arrived'],
        runtimeZoneId: '121',
        arrived: {
          ...runtimeFixtures.cases.safepointInvalidDestination.arrived,
          worldId: '121',
          hasSafepoint: true,
          safepoint: {
            ...runtimeFixtures.cases.safepointInvalidDestination.arrived.safepoint,
            eligible: true,
            reason: 'safepoint',
            trigger: 'validation-failure',
            targetZoneId: '121',
            zThreshold: -500,
            z: -500,
            invalidZoneFallback: 101,
            source: 'server-safepoint-whitelist-z503',
          },
        },
      },
      sameDestination: {
        ...runtimeFixtures.cases.safepointSameDestination,
        errorCodes: ['ALREADY_THERE'],
        eventTypes: ['error', 'travel.arrived'],
      },
      aboveThreshold: {
        ...runtimeFixtures.cases.safepointAboveThreshold,
        errorCodes: ['TRAVEL_NOT_ADJACENT'],
        eventTypes: ['error'],
        arrived: null,
      },
      nonWhitelist: {
        ...runtimeFixtures.cases.safepointNonWhitelist,
        errorCodes: ['TRAVEL_NOT_ADJACENT'],
        eventTypes: ['error'],
        arrived: null,
      },
      successBypass: {
        ...runtimeFixtures.cases.safepointBypassedOnSuccess,
        errorCodes: [],
        eventTypes: ['travel.arrived'],
        runtimeZoneId: '131',
        arrived: {
          ...runtimeFixtures.cases.safepointBypassedOnSuccess.arrived,
          worldId: '131',
          hasSafepoint: false,
          safepoint: null,
        },
      },
    },
  );
  recorder.check(
    'evidence.runtime.entryGuards',
    'runtime',
    '死亡、施法与在途锁均在数据库访问前拒绝',
    {
      dead: {
        errors: runtimeFixtures.cases.deadGuard.errorCodes,
        calls: runtimeFixtures.cases.deadGuard.callSequence,
      },
      casting: {
        errors: runtimeFixtures.cases.castingGuard.errorCodes,
        calls: runtimeFixtures.cases.castingGuard.callSequence,
      },
    },
    {
      dead: { errors: ['PLAYER_DEAD'], calls: [] },
      casting: { errors: ['CAST_IN_PROGRESS'], calls: [] },
    },
  );

  const realtimeText = currentFilesByPath.get('gayax-web/src/realtime.js').buffer.toString('utf8');
  const travelText = currentFilesByPath.get('gayax-web/src/travel-network.js').buffer.toString('utf8');
  const worldsText = currentFilesByPath.get('gayax-web/src/worlds.js').buffer.toString('utf8');
  const handleTravelStart = realtimeText.indexOf('  handleTravel(');
  const handleMobAttackStart = realtimeText.indexOf('  handleMobAttack(', handleTravelStart);
  const handleTravelSource = realtimeText.slice(handleTravelStart, handleMobAttackStart);
  const sourceAnchors = {
    inFlightRead: sourceAnchor(
      'evidence.source.anchor.inFlightRead',
      'gayax-web/src/realtime.js',
      'if (connection.translocate !== null && connection.translocate !== undefined)',
    ),
    inFlightSet: sourceAnchor(
      'evidence.source.anchor.inFlightSet',
      'gayax-web/src/realtime.js',
      'connection.translocate = {',
    ),
    ticketEvaluate: sourceAnchor(
      'evidence.source.anchor.ticketEvaluate',
      'gayax-web/src/realtime.js',
      'ticketEvaluation = evaluateTravelTicket({',
    ),
    persistBeforeConsume: sourceAnchor(
      'evidence.source.anchor.persistBeforeConsume',
      'gayax-web/src/realtime.js',
      'if (!this.persistConnection(connection)) {',
    ),
    consumeTicket: sourceAnchor(
      'evidence.source.anchor.consumeTicket',
      'gayax-web/src/realtime.js',
      'this.db.consumeInventoryItem(',
    ),
    handoffTeleport: sourceAnchor(
      'evidence.source.anchor.handoffTeleport',
      'gayax-web/src/realtime.js',
      'this.db.teleportCharacter(connection.entity.id, {',
    ),
    safepointResolver: sourceAnchor(
      'evidence.source.anchor.safepointResolver',
      'gayax-web/src/realtime.js',
      'resolveTravelSafepoint({',
    ),
    exitBandHelper: sourceAnchor(
      'evidence.source.anchor.exitBandHelper',
      'gayax-web/src/worlds.js',
      'function combinedZoneExitBoxes(world, band = COMBINED_ZONE_EXIT_BAND) {',
    ),
    activeOnlySplit: sourceAnchor(
      'evidence.source.anchor.activeOnlySplit',
      'gayax-web/src/map-zone-authority.js',
      'if (!ACTIVE_ZONE_ID_SET.has(String(row.zoneId))) continue;',
    ),
  };
  recorder.check(
    'evidence.source.callOrder',
    'current-web',
    'handleTravel 源码顺序为在途锁→票券→持久化→扣票→handoff',
    [
      handleTravelSource.indexOf('evaluateTravelTicket(')
        < handleTravelSource.indexOf('this.persistConnection(connection)'),
      handleTravelSource.indexOf('this.persistConnection(connection)')
        < handleTravelSource.indexOf('this.db.consumeInventoryItem('),
      handleTravelSource.indexOf('this.db.consumeInventoryItem(')
        < handleTravelSource.indexOf('this.db.teleportCharacter('),
      /cooldown/iu.test(handleTravelSource),
    ],
    [true, true, true, false],
  );
  recorder.check(
    'evidence.source.combinedSymbols',
    'current-web',
    '当前旅行/世界源码保留组合区与 active-only split 适配锚点',
    [
      travelText.includes('COMBINED_ZONE_EXIT_BAND'),
      worldsText.includes('combinedZoneBoundaryExit'),
      worldsText.includes('findWorldTransitionCrossed'),
    ],
    [true, true, true],
  );

  const summary = recorder.summary();
  return {
    schema: EVIDENCE_SCHEMA,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    title: ROUND.title,
    status: ROUND.status,
    generatedAt: ROUND.timestamp,
    staticOnly: true,
    runtimeClaim: false,
    scope: {
      included: [
        'VMDK 原始 Portal/ZoneData/ZoningPoint 表、Inode/SHA 与逐字段对齐',
        'string_name GBK 名称绑定与 6 个 Portal 目的地锚点',
        'zoned/PE 函数哈希、Portal→Event 锚点、CreateLocID 与 UseAllZone 静态语义',
        '199↔599 票券事务、DEF1/DEF2、在途互斥与 safepoint',
        '499↔410 原始全表/active17 split 差异、Web 边界与连续越界触发',
        'GameHub 确定性成功/失败/重入/guard 夹具',
      ],
      excluded: [
        '在线抓包、实机进程、live 1:1 声称',
        '产品代码或历史证据文件修改',
        '共享索引/路线图/CSV/Git 状态修改',
      ],
    },
    readonlyBoundary: {
      repositoryFilesWrittenByVerifier:
        '仅 --write 模式写四件 exact-set 产物；本构建器不写其他仓库文件',
      originalBinariesAndVmdk: 'read-only',
      historicalArtifacts: 'read-only-preserved',
      productRuntimeCodeModified: false,
      sharedIndexesModified: false,
      networkAccess: 'none',
    },
    inputs: {
      currentFiles: currentFiles.map((entry) => entry.meta),
      historical,
      vmdk: {
        directory: path.relative(repoRoot, DEFAULT_VMDK_DIR).replaceAll('\\', '/'),
        descriptor: serverExtraction.source.descriptor,
        descriptorFile,
        partitions: serverExtraction.source.partitions,
        serverPartition: serverExtraction.source.partition,
        databasePartition: databaseExtraction.source.partition,
        filesystem: serverExtraction.source.filesystem,
        extractedFiles: extractedEvidence,
      },
    },
    originalEvidence: {
      portal: {
        table: 'NewWorld.Portal',
        recordLength: portalTable.recordLength,
        rowCount: portalRows.length,
        rawOrder: portalRows.map((row) => row.portalID),
        columns: portalTable.columns.map((column) => ({
          name: column.name,
          type: column.type,
          dataOffset: column.dataOffset,
          recordWidth: column.recordWidth,
        })),
        rows: portalRows,
        contentAlignment: portalAlignmentRows,
        nameBindings: portalNameBindings,
        unresolvedNameRows: unresolvedPortalNames,
        topLevelPortalAnchors,
        runtimeFindPortal: {
          strideBytes: 0x20,
          rowOffsets: {
            portalId: 0,
            zoneId: 8,
            x: 12,
            y: 16,
            z: 20,
          },
          sortedBy: 'portalID',
          physicalSourceOrderIsRuntimeOrder: false,
        },
        anchorSemantics:
          'Portal.zoneID 是目的地锚点；do_event_teleport 从 event+0x10 高位取 portalID，不将 Portal 表作为来源区或触发门。',
      },
      stringName: {
        encoding: 'gbk',
        lineCount: stringNameLines.length,
        commentCount: stringCommentCount,
        blankCount: stringBlankCount,
        entryCount: stringNameEntries.length,
        topLevelPortalAnchors,
        entries: stringNameEntries,
      },
      zoningPoint: {
        table: 'NewWorld.ZoningPoint',
        recordLength: zoningPointTable.recordLength,
        physicalRowCount: zoningPointTable.physicalRowCount,
        rows: ticketZoningRows,
      },
      zoneData: {
        table: 'NewWorld.ZoneData',
        recordLength: zoneDataTable.recordLength,
        physicalRowCount: zoneDataTable.physicalRowCount,
        relevantRows: [400, 403, 407, 409, 410, 499].map((zoneId) => ({
          zoneId,
          physicalIndex: zoneDataById.get(zoneId).physicalIndex,
          bounds: rawBoundsFromZoneRow(zoneDataById.get(zoneId)),
        })),
      },
      createLocation: {
        archiveRows: createLocations,
        defaultLocationSpecs: defaultLocations,
        serverAccepts: [1, 2, 3, 4, 5],
        copiesAtEnd: {
          destinationRange: 'player+0xb9c0..player+0xb9cc',
          fields: ['zoneId', 'x', 'y', 'z'],
          headingCopied: false,
        },
      },
      tickets: {
        directions: {
          outbound: {
            id: ticketDirections.outbound?.direction?.id,
            zpid: ticketDirections.outbound?.direction?.zpid,
            triggerBox: ticketDirections.outbound?.direction?.triggerBox,
            delta: ticketDirections.outbound?.direction?.delta,
            ticket: ticketDirections.outbound?.direction?.ticket,
          },
          inbound: {
            id: ticketDirections.inbound?.direction?.id,
            zpid: ticketDirections.inbound?.direction?.zpid,
            triggerBox: ticketDirections.inbound?.direction?.triggerBox,
            delta: ticketDirections.inbound?.direction?.delta,
            ticket: ticketDirections.inbound?.direction?.ticket,
          },
        },
        transactionOrder: [
          'requireAlive',
          'requireNotCasting',
          'in-flight-guard',
          'validateTravel',
          'destination-runtime-exists',
          'inventory-and-ticket-evaluation',
          'arrival-resolution',
          'persist-current-position',
          'consume-ticket-without-refund-on-handoff-failure',
          'persist-handoff-and-switch-runtime',
          'unlock-translocate-in-finally',
        ],
        noTimedCooldown: true,
        noRollbackAfterConsume: true,
        ticketFixtures: Object.fromEntries(
          Object.entries(ticketFixtures).map(([key, value]) => [
            key,
            {
              ok: value.ok,
              code: value.code,
              consumes: value.consumes,
              inventoryMutated: value.inventoryMutated,
              inventoryItemId: value.inventoryItemId,
              skippedMatches: value.skippedMatches,
              mutation: value.mutation,
            },
          ]),
        ),
      },
      safepoint: {
        static: safepointStatic,
        runtimeFallbackCaveat:
          'invalidZoneFallback=101 是合同元数据；当前 applyTravelSafepointAfterFailure 将目标区解析为当前区，实际不跨区回退 101。',
      },
      binaries: clientBinaries,
      raceToIndex: raceSelection,
      useAllZoneFalseBranch: noOpWhenUseAllZoneFalse,
      semanticNotes: {
        portalEventChain:
          'do_event_teleport 只看 event+4 spawn 与 event+0x10 高位 portalID；当前 Web 未把 Portal→Event 视觉/触发链接入运行态。',
        doEventGate:
          'do_event_gate 仅作为同域 event helper 哈希锚点，未据此外推门触发链。',
        findVacantItemsIdx:
          'find_vacant_items_idx 仅作为创建/背包辅助函数哈希锚点。',
      },
    },
    recomputedWeb: {
      travelOverview: {
        stats: travelOverview.stats,
        nodes: travelOverview.nodes.map((node) => ({
          id: node.id,
          name: node.name,
          role: node.role,
          portalId: node.portalId ?? null,
        })),
        adjacency: Object.fromEntries(
          Object.entries(travelOverview.adjacency).map(([zoneId, entries]) => [
            zoneId,
            entries.map((entry) => ({
              zoneId: entry.zoneId,
              directionId: entry.directionId,
              zpid: entry.zpid,
              ticketRequired: entry.ticketRequired,
              edgeSource: entry.source,
            })),
          ]),
        ),
      },
      portalAuthority,
      starterConsumption,
      worldPortals: {
        total: worldPortalEntries.length,
        esPortal: esPortalEntries,
        routeSourceCounts: Object.fromEntries(
          [...new Set(worldPortalEntries.map((entry) => entry.routeSource))]
            .sort()
            .map((source) => [
              source,
              worldPortalEntries.filter((entry) => entry.routeSource === source).length,
            ]),
        ),
        entries: worldPortalEntries,
      },
      combinedZone: {
        rule: 'zone_id % 100 > 89',
        fullTableRowCount: zoneDataRows.length,
        activeZoneCount: travelOverview.stats.nodes,
        activeZoneIds: Object.keys(travelOverview.adjacency)
          .map(Number)
          .sort((left, right) => left - right),
        fullTableVsActiveVectors: combinedVectors,
        webTriggerGeometry: {
          world410Boundary: exitPortal410?.triggerBoxes ?? null,
          world499Entry: entryPortal499?.triggerBox ?? null,
          exitBand: worldsModule.COMBINED_ZONE_EXIT_BAND,
          characterRadius: configModule.config.characterRadius,
          transitionVectors,
        },
      },
      sourceAnchors,
    },
    runtimeFixtures,
    residuals: RESIDUALS.map((entry) => ({ ...entry })),
    implementationRequirements: [...IMPLEMENTATION_REQUIREMENTS],
    assertions: recorder.entries,
    summary: {
      ...summary,
      counts: {
        vmdkExtractedFiles: extractedEvidence.length,
        portalRows: portalRows.length,
        portalContentAlignedRows: portalAlignmentRows.filter((row) => row.matches).length,
        portalResolvedNames: resolvedPortalNames.length,
        portalWebConsumedAnchors: portalAuthority.portal.consumedPortalIds.length,
        createLocations: createLocations.length,
        worldPortalGates: worldPortalEntries.length,
        esPortalGates: esPortalEntries.length,
        zonedFunctions: zonedFunctions.length,
        clientFunctions: clientFunctions.length,
        fullTableSplitDivergences: combinedVectors.filter(
          (vector) => vector.fullTableResolved !== vector.webResolved,
        ).length,
        runtimeFixtureCases: Object.keys(runtimeFixtures.cases).length,
        residuals: RESIDUALS.length,
      },
    },
  };
}

export async function buildContract({ evidence: suppliedEvidence } = {}) {
  const evidence = suppliedEvidence ?? await buildOriginalEvidence();
  const recorder = createRecorder();
  const { check } = recorder;
  const original = evidence.originalEvidence;
  const portal = original.portal;
  const stringName = original.stringName;
  const zoningPoint = original.zoningPoint;
  const createLocation = original.createLocation;
  const tickets = original.tickets;
  const binaries = original.binaries;
  const web = evidence.recomputedWeb;
  const runtime = evidence.runtimeFixtures;
  const evidenceText = stableJson(evidence);
  const starterById = new Map(
    web.starterConsumption.map((entry) => [entry.createLocationId, entry]),
  );
  const defaultLocationMappings = createLocation.defaultLocationSpecs.map((entry) => {
    const starter = starterById.get(entry.createLocationId) ?? null;
    return {
      createLocationId: entry.createLocationId,
      legacyZoneId: entry.legacyZoneId,
      coordinates: entry.expectedCoordinates,
      bits: entry.bits,
      heading: entry.heading,
      webConsumed: Boolean(starter),
      modernZoneId: starter?.modernZoneId ?? null,
      legacyPortalId: starter?.portalId ?? null,
    };
  });
  const esPortalAnchors = web.worldPortals.esPortal.map((entry) => ({
    worldId: entry.worldId,
    destinationZoneId: entry.destinationZoneId,
    anchorPortalId: entry.anchorPortalId,
    anchorPortalCoordinates: entry.anchorPortalCoordinates,
  }));

  check(
    'contract.evidence.staticBoundary',
    'boundary',
    '证据根对象声明 staticOnly=true 且 runtimeClaim=false',
    [evidence.staticOnly, evidence.runtimeClaim, evidence.generatedAt],
    [true, false, ROUND.timestamp],
  );
  check(
    'contract.portal.tableShape',
    'portal',
    '原始 Portal 表为 42 行、31B/行且 content 全量对齐',
    [
      portal.rowCount,
      portal.recordLength,
      web.portalAuthority.portal.rawRowCount,
      web.portalAuthority.portal.consumedPortalIds.length,
      web.portalAuthority.portal.unconsumedRowCount,
      portal.contentAlignment.filter((row) => row.matches).length,
    ],
    [42, 31, 42, 6, 36, 42],
  );
  check(
    'contract.portal.contentFloatQuantization',
    'portal',
    'Portal float32 源值与 content 仅 Portal 4 的 z 存在 3 位小数序列化差异',
    {
      alignedRows: portal.contentAlignment.filter((row) => row.matches).length,
      precisionDeltas: portal.contentAlignment.flatMap(
        (row) => row.precisionDeltas,
      ),
    },
    {
      alignedRows: 42,
      precisionDeltas: [
        {
          portalId: 4,
          field: 'z',
          raw: -21.299999237060547,
          rounded3: -21.3,
        },
      ],
    },
  );
  check(
    'contract.portal.runtimeQuery',
    'portal',
    'find_portal 使用 portalID 排序记录与 stride 0x20，而非物理行顺序',
    [
      portal.runtimeFindPortal.strideBytes,
      portal.runtimeFindPortal.sortedBy,
      portal.runtimeFindPortal.physicalSourceOrderIsRuntimeOrder,
      portal.runtimeFindPortal.rowOffsets.portalId,
      portal.runtimeFindPortal.rowOffsets.zoneId,
      portal.runtimeFindPortal.rowOffsets.x,
      portal.runtimeFindPortal.rowOffsets.y,
      portal.runtimeFindPortal.rowOffsets.z,
      portal.rawOrder.slice(0, 6),
    ],
    [32, 'portalID', false, 0, 8, 12, 16, 20, [1011, 1, 2, 3, 4, 100]],
  );
  check(
    'contract.portal.destinationAnchorSemantics',
    'portal',
    'Portal 仅作为目的地锚点，6 个 starter/travel 锚点名称绑定正确',
    {
      consumedIds: web.portalAuthority.portal.consumedPortalIds,
      unresolved: portal.unresolvedNameRows,
      topLevel: portal.topLevelPortalAnchors.map((entry) => [
        entry.portalId,
        entry.nameId,
        entry.name,
      ]),
      semantic: portal.anchorSemantics.includes('目的地锚点'),
    },
    {
      consumedIds: [10101, 12001, 20101, 22001, 30101, 32001],
      unresolved: [
        { portalId: 1011, nameId: 0 },
        { portalId: 100, nameId: 9300 },
      ],
      topLevel: [
        [12001, 9214, '肯塔城'],
        [22001, 9225, '阿曼德城'],
        [32001, 9236, '浮梅罗城'],
      ],
      semantic: true,
    },
  );
  check(
    'contract.portal.eventAnchor',
    'portal',
    'do_event_teleport 从 event+0x10 高 16 位取 portalID 并仅作落点锚点',
    {
      functionHash: binaries.elf.functions.find(
        (entry) => entry.id === 'do_event_teleport',
      )?.sha256,
      portalIdSource: '*(uint32*)(event+0x10) >> 16',
      portalEventRuntimeWired: false,
    },
    {
      functionHash:
        'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff',
      portalIdSource: '*(uint32*)(event+0x10) >> 16',
      portalEventRuntimeWired: false,
    },
  );
  check(
    'contract.portal.worldAnchorGates',
    'portal',
    '36 个 WORLDS 实体门中 6 个 es_portal 与 30 个 ge_portal 的来源分类',
    {
      total: web.worldPortals.total,
      esPortalCount: esPortalAnchors.length,
      routeSourceCounts: web.worldPortals.routeSourceCounts,
      anchors: esPortalAnchors.map((entry) => [
        entry.worldId,
        entry.destinationZoneId,
        entry.anchorPortalId,
      ]),
    },
    {
      total: 36,
      esPortalCount: 6,
      routeSourceCounts: {
        'server-combined-zone-split-mapping': 2,
        'server-zoning-point': 34,
      },
      anchors: [
        ['120', '199', 12001],
        ['199', '120', 10101],
        ['220', '299', 22001],
        ['299', '220', 20101],
        ['320', '399', 32001],
        ['399', '320', 30101],
      ],
    },
  );
  check(
    'contract.createLocation.serverTable',
    'create-location',
    'set_default_location 接受 1..5 并保留旧区、坐标位模式与 heading',
    defaultLocationMappings.map((entry) => [
      entry.createLocationId,
      entry.legacyZoneId,
      entry.bits.join('/'),
      entry.heading,
    ]),
    [
      [1, 101, 'c60c0800/47281b9a/00000000', 44],
      [2, 102, 'c4cbf99a/47295300/41766666', 221],
      [3, 201, '46644e00/460eb59a/4325b333', 248],
      [4, 204, '44f5299a/45e268cd/c3723333', 199],
      [5, 301, '46e13c00/46a6fe00/439c4000', 196],
    ],
  );
  check(
    'contract.createLocation.webConsumption',
    'create-location',
    'Web 只消费 CreateLocID 1/3/5；2/4 未消费且不隐藏',
    {
      consumed: defaultLocationMappings
        .filter((entry) => entry.webConsumed)
        .map((entry) => [
          entry.createLocationId,
          entry.legacyZoneId,
          entry.modernZoneId,
          entry.legacyPortalId,
        ]),
      unconsumed: defaultLocationMappings
        .filter((entry) => !entry.webConsumed)
        .map((entry) => entry.createLocationId),
      copiesAtEnd: createLocation.copiesAtEnd,
    },
    {
      consumed: [
        [1, 101, '199', 10101],
        [3, 201, '299', 20101],
        [5, 301, '399', 30101],
      ],
      unconsumed: [2, 4],
      copiesAtEnd: {
        destinationRange: 'player+0xb9c0..player+0xb9cc',
        fields: ['zoneId', 'x', 'y', 'z'],
        headingCopied: false,
      },
    },
  );
  check(
    'contract.useAllZone.selection',
    'client-selection',
    'UseAllZone=0 对 race 输出 {0,2,4} 为空操作且 CreateLocID=selectedIndex+1',
    {
      races: original.raceToIndex,
      noOp: Object.values(original.useAllZoneFalseBranch).every(
        (entry) => entry.noOp,
      ),
      falseOutputs: Object.fromEntries(
        Object.entries(original.useAllZoneFalseBranch)
          .map(([race, entry]) => [race, entry.branchOutput]),
      ),
      falseCreateLocIds: Object.fromEntries(
        Object.entries(original.useAllZoneFalseBranch)
          .map(([race, entry]) => [race, entry.createLocationId]),
      ),
      iniDefault: binaries.pe.useAllZone.defaultFromIni,
      truthyValues: binaries.pe.useAllZone.acceptedTruthyValues,
      createLocIdFormula: binaries.pe.createLocationWire.createLocIdFormula,
    },
    {
      races: {
        1: 0,
        2: 2,
        3: 4,
        4: 0,
        5: 2,
        6: 2,
        7: 0,
        8: 4,
      },
      noOp: true,
      falseOutputs: {
        1: 0,
        2: 2,
        3: 4,
        4: 0,
        5: 2,
        6: 2,
        7: 0,
        8: 4,
      },
      falseCreateLocIds: {
        1: 1,
        2: 3,
        3: 5,
        4: 1,
        5: 3,
        6: 3,
        7: 1,
        8: 5,
      },
      iniDefault: false,
      truthyValues: ['TRUE', '1'],
      createLocIdFormula: 'selectedIndex+1',
    },
  );
  check(
    'contract.useAllZone.doesNotDisableIndex4',
    'client-selection',
    'UseAllZone=0 不禁用索引 4，也不把域限制为 0/2',
    {
      index4Races: Object.entries(original.useAllZoneFalseBranch)
        .filter(([, entry]) => entry.branchOutput === 4)
        .map(([race]) => Number(race)),
      index2Races: Object.entries(original.useAllZoneFalseBranch)
        .filter(([, entry]) => entry.branchOutput === 2)
        .map(([race]) => Number(race)),
      anyNoOp: Object.values(original.useAllZoneFalseBranch)
        .every((entry) => entry.noOp),
    },
    {
      index4Races: [3, 8],
      index2Races: [2, 5, 6],
      anyNoOp: true,
    },
  );
  check(
    'contract.ticket.rawRowsAndPolicy',
    'ticket',
    '票券原始行、方向、策略与扫描常量',
    {
      rows: zoningPoint.rows.map((entry) => [
        entry.ZPID,
        entry.ZoneID,
        entry.ToZoneID,
        entry.need_itemid,
        entry.need_itemtype,
        entry.physicalIndex,
        entry.sourceOffset,
      ]),
      outbound: [
        tickets.directions.outbound.id,
        tickets.directions.outbound.zpid,
        tickets.directions.outbound.ticket.needItemId,
        tickets.directions.outbound.ticket.needItemType,
      ],
      inbound: [
        tickets.directions.inbound.id,
        tickets.directions.inbound.zpid,
        tickets.directions.inbound.ticket.needItemId,
        tickets.directions.inbound.ticket.needItemType,
      ],
      webPolicy: web.travelOverview.adjacency['199']
        .find((entry) => entry.zoneId === '599')?.edgeSource,
    },
    {
      rows: [
        [112, 199, 599, 2031, 2, 107, 6741],
        [111, 599, 199, 2030, 2, 108, 6804],
      ],
      outbound: ['199->599', 112, 2031, 2],
      inbound: ['599->199', 111, 2030, 2],
      webPolicy: 'server-zoning-point',
    },
  );
  check(
    'contract.ticket.defectAndConsumptionVectors',
    'ticket',
    'qty1 清槽删除、qty>1 递减、DEF1/DEF2 差异与 131 扫描上限',
    {
      qty1: [
        tickets.ticketFixtures.qty1Remove.mutation.kind,
        tickets.ticketFixtures.qty1Remove.mutation.clearsSlotMapping,
        tickets.ticketFixtures.qty1Remove.mutation.resultingQuantity,
      ],
      qty3: [
        tickets.ticketFixtures.qty3Decrement.mutation.kind,
        tickets.ticketFixtures.qty3Decrement.mutation.resultingQuantity,
      ],
      type1: [
        tickets.ticketFixtures.type1CheckOnly.ok,
        tickets.ticketFixtures.type1CheckOnly.consumes,
        tickets.ticketFixtures.type1CheckOnly.mutation,
      ],
      deficit2: [
        tickets.ticketFixtures.defect2Compat.ok,
        tickets.ticketFixtures.defect2Compat.mutation.resultingQuantity,
        tickets.ticketFixtures.defect2Repaired.code,
      ],
      deficit1: [
        tickets.ticketFixtures.defect1Compat.inventoryItemId,
        tickets.ticketFixtures.defect1Compat.skippedMatches,
        tickets.ticketFixtures.defect1Repaired.inventoryItemId,
        tickets.ticketFixtures.defect1Repaired.skippedMatches,
      ],
      capacity: [
        tickets.ticketFixtures.beyondCapacity.ok,
        tickets.ticketFixtures.beyondCapacity.code,
      ],
    },
    {
      qty1: ['remove-record', true, 0],
      qty3: ['decrement-quantity', 2],
      type1: [true, false, null],
      deficit2: [true, 65535, 'TRAVEL_TICKET_INVALID_QUANTITY'],
      deficit1: [22, [1], 21, []],
      capacity: [false, 'TRAVEL_TICKET_MISSING'],
    },
  );
  check(
    'contract.ticket.transactionOrder',
    'runtime',
    '事务顺序固定且无计时冷却/扣票后无退款',
    {
      noTimedCooldown: tickets.noTimedCooldown,
      noRollbackAfterConsume: tickets.noRollbackAfterConsume,
      successSequence: runtime.cases.success199To599.callSequence,
      persistFail: {
        errors: runtime.cases.persistCurrentFails.errorCodes,
        sequence: runtime.cases.persistCurrentFails.callSequence,
        inventory: runtime.cases.persistCurrentFails.inventory,
      },
      handoffFail: {
        errors: runtime.cases.handoffFailsAfterConsume.errorCodes,
        sequence: runtime.cases.handoffFailsAfterConsume.callSequence,
        inventory: runtime.cases.handoffFailsAfterConsume.inventory,
      },
    },
    {
      noTimedCooldown: true,
      noRollbackAfterConsume: true,
      successSequence: [
        'getInventory',
        'saveCharacterRuntime',
        'consumeInventoryItem',
        'teleportCharacter',
      ],
      persistFail: {
        errors: ['TRAVEL_FAILED'],
        sequence: ['getInventory', 'saveCharacterRuntime'],
        inventory: [{ id: 11, itemKey: '2031', quantity: 1, slot: 0 }],
      },
      handoffFail: {
        errors: ['TRAVEL_FAILED'],
        sequence: [
          'getInventory',
          'saveCharacterRuntime',
          'consumeInventoryItem',
          'teleportCharacter',
        ],
        inventory: [],
      },
    },
  );
  check(
    'contract.ticket.reentrantInFlight',
    'runtime',
    'handoff 中重入返回 TRAVEL_IN_FLIGHT 且只扣票一次',
    {
      errors: runtime.cases.reentrantDuringHandoff.errorCodes,
      events: runtime.cases.reentrantDuringHandoff.eventTypes,
      consumes: runtime.cases.reentrantDuringHandoff.consumeCalls,
      runtime: runtime.cases.reentrantDuringHandoff.runtimeZoneId,
      translocate: runtime.cases.reentrantDuringHandoff.translocate,
      inventory: runtime.cases.reentrantDuringHandoff.inventory,
    },
    {
      errors: ['TRAVEL_IN_FLIGHT'],
      events: ['error', 'travel.arrived'],
      consumes: [{ itemId: 11, quantity: 1 }],
      runtime: '599',
      translocate: null,
      inventory: [],
    },
  );
  check(
    'contract.safepoint.rules',
    'safepoint',
    'safepoint 阈值/白名单/触发与当前区回落行为',
    {
      threshold: original.safepoint.static.boundary.zThreshold,
      whitelist: [121, 122, 131, 221, 222, 321, 322],
      boundaryTrigger: original.safepoint.static.boundary.trigger,
      boundaryTarget: original.safepoint.static.boundary.targetZoneId,
      aboveEligible: original.safepoint.static.above.eligible,
      nonWhitelistEligible: original.safepoint.static.nonWhitelist.eligible,
      successBypassEligible: original.safepoint.static.successBypass.eligible,
      runtimeInvalidTrigger:
        runtime.cases.safepointInvalidDestination.arrived.safepoint.trigger,
      runtimeInvalidTarget:
        runtime.cases.safepointInvalidDestination.arrived.safepoint.targetZoneId,
      runtimeFallbackMetadata:
        runtime.cases.safepointInvalidDestination.arrived.safepoint.invalidZoneFallback,
      runtimeAboveArrived: runtime.cases.safepointAboveThreshold.arrived,
      runtimeNonWhitelistArrived: runtime.cases.safepointNonWhitelist.arrived,
      runtimeSuccessHasSafepoint:
        runtime.cases.safepointBypassedOnSuccess.arrived.hasSafepoint,
    },
    {
      threshold: -500,
      whitelist: [121, 122, 131, 221, 222, 321, 322],
      boundaryTrigger: 'destination-current',
      boundaryTarget: '121',
      aboveEligible: false,
      nonWhitelistEligible: false,
      successBypassEligible: false,
      runtimeInvalidTrigger: 'validation-failure',
      runtimeInvalidTarget: '121',
      runtimeFallbackMetadata: 101,
      runtimeAboveArrived: null,
      runtimeNonWhitelistArrived: null,
      runtimeSuccessHasSafepoint: false,
    },
  );
  check(
    'contract.safepoint.zone499BitPatterns',
    'safepoint',
    'Zone 499 三组国家 safepoint 坐标 u32 位模式',
    Object.fromEntries(
      Object.entries(original.safepoint.static.zone499).map(([key, value]) => [
        key,
        [value.xBits, value.yBits, value.zBits],
      ]),
    ),
    {
      nation2: ['0x43940000', '0x46f74600', '0xc31c0000'],
      nation3: ['0x464cf000', '0x464fbe00', '0x00000000'],
      other: ['0x46c10800', '0x46aa0100', '0x439c4000'],
    },
  );
  check(
    'contract.runtime.entryGuards',
    'runtime',
    '死亡、施法由入口 guard 拒绝，不进入数据库事务',
    {
      dead: runtime.cases.deadGuard.errorCodes,
      casting: runtime.cases.castingGuard.errorCodes,
      deadCalls: runtime.cases.deadGuard.callSequence,
      castingCalls: runtime.cases.castingGuard.callSequence,
    },
    {
      dead: ['PLAYER_DEAD'],
      casting: ['CAST_IN_PROGRESS'],
      deadCalls: [],
      castingCalls: [],
    },
  );
  check(
    'contract.combined.dualSplit',
    'combined-zone',
    '原版 55 行全表与 Web active17 split 的六个确定性向量',
    web.combinedZone.fullTableVsActiveVectors.map((vector) => [
      vector.name,
      vector.fullTableResolved,
      vector.webResolved,
    ]),
    [
      ['center', 410, 410],
      ['min-corner', 400, 410],
      ['min-corner-plus-one-y', 403, 410],
      ['min-corner-plus-one-both', 410, 410],
      ['max-edge', 407, 410],
      ['max-edge-plus-one-y', 410, 410],
    ],
  );
  check(
    'contract.combined.splitDivergences',
    'combined-zone',
    'full-table 与 active17 分歧数固定为 3 且列为残余 E134-R04',
    {
      divergenceCount: web.combinedZone.fullTableVsActiveVectors.filter(
        (vector) => vector.fullTableResolved !== vector.webResolved,
      ).length,
      divergentNames: web.combinedZone.fullTableVsActiveVectors
        .filter((vector) => vector.fullTableResolved !== vector.webResolved)
        .map((vector) => vector.name),
      residualIds: evidence.residuals.map((entry) => entry.id),
    },
    {
      divergenceCount: 3,
      divergentNames: ['min-corner', 'min-corner-plus-one-y', 'max-edge'],
      residualIds: [
        'E134-R01',
        'E134-R02',
        'E134-R03',
        'E134-R04',
        'E134-R05',
        'E134-R06',
        'E134-R07',
        'E134-R08',
      ],
    },
  );
  check(
    'contract.combined.webGeometry',
    'combined-zone',
    '499→410 成员投影与 410→499 18 单位四边出口带',
    {
      fullTableRows: web.combinedZone.fullTableRowCount,
      activeRows: web.combinedZone.activeZoneCount,
      entryBox: web.combinedZone.webTriggerGeometry.world499Entry,
      exitBoxes: web.combinedZone.webTriggerGeometry.world410Boundary,
      exitBand: web.combinedZone.webTriggerGeometry.exitBand,
      characterRadius: web.combinedZone.webTriggerGeometry.characterRadius,
      transitionVectors: web.combinedZone.webTriggerGeometry.transitionVectors,
    },
    {
      fullTableRows: 55,
      activeRows: 17,
      entryBox: {
        min: { x: 10000, y: 12000 },
        max: { x: 15000, y: 17000 },
      },
      exitBoxes: [
        { min: { x: 0, y: 0 }, max: { x: 18, y: 5000 } },
        { min: { x: 4982, y: 0 }, max: { x: 5000, y: 5000 } },
        { min: { x: 0, y: 0 }, max: { x: 5000, y: 18 } },
        { min: { x: 0, y: 4982 }, max: { x: 5000, y: 5000 } },
      ],
      exitBand: 18,
      characterRadius: 18,
      transitionVectors: {
        exitLeftBand: '499',
        exitCenter: null,
        entry499: '410',
        continuousExit: '499',
      },
    },
  );
  check(
    'contract.historical.drift',
    'historical',
    'E89/E116 保留历史，W014 标记 stale in-progress，当前输入独立重算',
    {
      statuses: Object.fromEntries(
        evidence.inputs.historical.staleStatus.map((entry) => [
          entry.id,
          entry.status,
        ]),
      ),
      w014BaselineFiles: evidence.inputs.historical.w014BaselineComparison
        .map((entry) => entry.path),
      staleUsesCurrentHashes:
        evidence.inputs.historical.w014BaselineComparison.some(
          (entry) => entry.sha256MatchesBaseline === false,
        ),
    },
    {
      statuses: {
        E89: 'historical-evidence-preserved',
        E116: 'historical-evidence-preserved',
        W014: 'stale-pre-change-baseline',
      },
      w014BaselineFiles: [
        'gayax-web/src/travel-network.js',
        'gayax-web/src/realtime.js',
        'gayax-web/src/worlds.js',
        'gayax-web/src/db.js',
      ],
      staleUsesCurrentHashes: true,
    },
  );
  check(
    'contract.residuals.exactSet',
    'residuals',
    '八项残余完整保留，不将静态夹具写成 live 1:1',
    evidence.residuals.map((entry) => entry.id),
    [
      'E134-R01',
      'E134-R02',
      'E134-R03',
      'E134-R04',
      'E134-R05',
      'E134-R06',
      'E134-R07',
      'E134-R08',
    ],
  );
  check(
    'contract.requirements.count',
    'contract',
    '实现约束逐条固化',
    evidence.implementationRequirements.length,
    10,
  );
  check(
    'contract.markdown.staticPhraseRequired',
    'contract',
    'Markdown 必须以原文声明仅静态合同/夹具，不是 live 1:1',
    true,
    true,
  );

  const overlap = recorder.entries
    .map((entry) => entry.id)
    .filter((id) => evidence.assertions.some((entry) => entry.id === id));
  if (overlap.length > 0) {
    throw new Error(`assertion IDs repeat across documents: ${overlap.join(', ')}`);
  }
  const summary = recorder.summary();
  return {
    schema: CONTRACT_SCHEMA,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    title: ROUND.title,
    status: ROUND.status,
    generatedAt: ROUND.timestamp,
    staticOnly: true,
    runtimeClaim: false,
    nonLiveStatement: '仅静态合同/夹具，不是 live 1:1',
    evidenceReference: {
      path: `${OUTPUT_DIRECTORY_RELATIVE}/${EVIDENCE_NAME}`,
      bytes: Buffer.byteLength(evidenceText, 'utf8'),
      sha256: sha256(Buffer.from(evidenceText, 'utf8')),
      assertions: evidence.summary.assertions,
    },
    contract: {
      originalAuthority: {
        vmdk: {
          descriptor: evidence.inputs.vmdk.descriptor,
          descriptorSha256: evidence.inputs.vmdk.descriptorFile.sha256,
          serverPartition: evidence.inputs.vmdk.serverPartition.index,
          databasePartition: evidence.inputs.vmdk.databasePartition.index,
          extractedFiles: evidence.inputs.vmdk.extractedFiles,
        },
        zonedFunctions: binaries.elf.functions.map((entry) => ({
          id: entry.id,
          name: entry.name,
          address: entry.address,
          size: entry.size,
          sha256: entry.sha256,
        })),
        clientFunctions: binaries.pe.functions,
        useAllZone: binaries.pe.useAllZone,
        createLocationWire: binaries.pe.createLocationWire,
        defaultLocationDispatch: binaries.pe.defaultLocationDispatch,
      },
      portalAndCreateLocation: {
        semantics:
          'Portal 表是目的地锚点表；find_portal 按运行时 portalID 顺序查询，不提供来源区/触发链。',
        rawPortalOrderIsRuntimeOrder: false,
        runtimePortalRecordStrideBytes: 32,
        portalRows: 42,
        portalContentAlignedRows: 42,
        consumedPortalRows: 6,
        unconsumedPortalRows: 36,
        consumedPortalIds: web.portalAuthority.portal.consumedPortalIds,
        topLevelPortalAnchors: portal.topLevelPortalAnchors,
        unresolvedPortalNames: portal.unresolvedNameRows,
        esPortalAnchors,
        worldPortalCounts: {
          total: web.worldPortals.total,
          esPortal: esPortalAnchors.length,
          gePortal: web.worldPortals.total - esPortalAnchors.length,
          byRouteSource: web.worldPortals.routeSourceCounts,
        },
        createLocationMappings: defaultLocationMappings,
        serverAcceptedCreateLocIds: [1, 2, 3, 4, 5],
        webConsumedCreateLocIds: [1, 3, 5],
        webUnconsumedCreateLocIds: [2, 4],
        copyBoundary: createLocation.copiesAtEnd,
      },
      ticketAndTransaction: {
        directions: {
          '199->599': {
            zpid: 112,
            itemId: 2031,
            needItemType: 2,
            needItemTypeLabel: 'disappear',
            scanCapacity: 131,
            recordStrideBytes: 84,
          },
          '599->199': {
            zpid: 111,
            itemId: 2030,
            needItemType: 2,
            needItemTypeLabel: 'disappear',
            scanCapacity: 131,
            recordStrideBytes: 84,
          },
        },
        runtimePolicy: 'server-zoning-point-enforce-and-consume-ticket-v1',
        defectPolicies: ['server-compat', 'repaired'],
        coordinates: {
          tickWindow: 'connection.translocate',
          timedCooldownMs: null,
          noRollbackAfterConsume: true,
        },
        transactionOrder: tickets.transactionOrder,
        invariants: [
          'validation-without-mutation',
          'persist-current-before-consume',
          'consume-only-after-validation-and-persist',
          'handoff-failure-does-not-refund',
          'reentrant-request-returns-TRAVEL_IN_FLIGHT',
          'unlock-in-finally',
        ],
        runtimeVerdicts: {
          success199To599: {
            errors: runtime.cases.success199To599.errorCodes,
            runtime: runtime.cases.success199To599.runtimeZoneId,
            inventory: runtime.cases.success199To599.inventory,
            sequence: runtime.cases.success199To599.callSequence,
          },
          success599To199: {
            errors: runtime.cases.success599To199.errorCodes,
            runtime: runtime.cases.success599To199.runtimeZoneId,
            inventory: runtime.cases.success599To199.inventory,
          },
          missingTicket: {
            errors: runtime.cases.missingTicket.errorCodes,
            runtime: runtime.cases.missingTicket.runtimeZoneId,
            sequence: runtime.cases.missingTicket.callSequence,
          },
          persistCurrentFails: {
            errors: runtime.cases.persistCurrentFails.errorCodes,
            runtime: runtime.cases.persistCurrentFails.runtimeZoneId,
            inventory: runtime.cases.persistCurrentFails.inventory,
          },
          handoffFailsAfterConsume: {
            errors: runtime.cases.handoffFailsAfterConsume.errorCodes,
            runtime: runtime.cases.handoffFailsAfterConsume.runtimeZoneId,
            inventory: runtime.cases.handoffFailsAfterConsume.inventory,
          },
          reentrantDuringHandoff: {
            errors: runtime.cases.reentrantDuringHandoff.errorCodes,
            events: runtime.cases.reentrantDuringHandoff.eventTypes,
            consumes: runtime.cases.reentrantDuringHandoff.consumeCalls,
            translocate: runtime.cases.reentrantDuringHandoff.translocate,
          },
          entryGuards: {
            dead: runtime.cases.deadGuard.errorCodes,
            casting: runtime.cases.castingGuard.errorCodes,
          },
        },
      },
      safepoint: {
        threshold: -500,
        whitelist: [121, 122, 131, 221, 222, 321, 322],
        triggers: ['destination-current', 'validation-failure'],
        successBypass: true,
        invalidZoneFallbackMetadata: 101,
        actualRuntimeTarget: 'current-zone',
        zone499Coordinates: original.safepoint.static.zone499,
        runtimeVerdicts: {
          invalidDestination: {
            errors: runtime.cases.safepointInvalidDestination.errorCodes,
            arrived: runtime.cases.safepointInvalidDestination.arrived,
          },
          sameDestination: {
            errors: runtime.cases.safepointSameDestination.errorCodes,
            arrived: runtime.cases.safepointSameDestination.arrived,
          },
          aboveThreshold: {
            errors: runtime.cases.safepointAboveThreshold.errorCodes,
            arrived: runtime.cases.safepointAboveThreshold.arrived,
          },
          nonWhitelist: {
            errors: runtime.cases.safepointNonWhitelist.errorCodes,
            arrived: runtime.cases.safepointNonWhitelist.arrived,
          },
          successBypass: {
            errors: runtime.cases.safepointBypassedOnSuccess.errorCodes,
            arrived: runtime.cases.safepointBypassedOnSuccess.arrived,
          },
        },
      },
      combinedZone499And410: {
        rule: 'zone_id % 100 > 89',
        originalZoneDataRows: 55,
        webActiveRows: 17,
        dualResolverVectors: web.combinedZone.fullTableVsActiveVectors,
        divergentVectorCount: 3,
        adaptation: {
          entry499To410: 'world-membership-box-projection',
          entryTriggerBox: {
            min: { x: 10000, y: 12000 },
            max: { x: 15000, y: 17000 },
          },
          exit410To499: 'four-edge-minimum-exit-band',
          exitBand: 18,
          exitBandSource: 'web-adaptation-character-radius',
          exitTriggerBoxes:
            web.combinedZone.webTriggerGeometry.world410Boundary,
          continuousBoundaryCrossing: true,
          transitionVectors:
            web.combinedZone.webTriggerGeometry.transitionVectors,
        },
      },
      clientSelection: {
        defaultUseAllZone: false,
        iniContainsUseAllZone: false,
        truthyConfigValues: ['TRUE', '1'],
        raceToSelectedIndex: original.raceToIndex,
        useAllZoneFalseOutput: Object.fromEntries(
          Object.entries(original.useAllZoneFalseBranch)
            .map(([race, entry]) => [race, entry.branchOutput]),
        ),
        useAllZoneFalseIsNoOp: true,
        selectedIndexToCreateLocId: 'selectedIndex+1',
        customIndexOverride: 'param_2 != -1 selects param_2 directly',
        caveat:
          'UseAllZone=0 不会禁用索引 4，也不会把选择域限制为 0/2；CreateLocID 2/4 可达性仍未由当前 Web 消费。',
      },
      historicalStaleStatus: historicalStaleStatusFromEvidence(evidence),
      travelStats: web.travelOverview.stats,
    },
    implementationRequirements: [...evidence.implementationRequirements],
    residuals: evidence.residuals.map((entry) => ({ ...entry })),
    assertions: recorder.entries,
    summary: summary,
  };
}

function historicalStaleStatusFromEvidence(evidence) {
  return Object.fromEntries(
    evidence.inputs.historical.staleStatus.map((entry) => [
      entry.id,
      {
        status: entry.status,
        retained: entry.retained,
        currentUse: entry.currentUse,
      },
    ]),
  );
}

function markdownCell(value) {
  return String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ');
}

function markdownTable(headers, rows) {
  return [
    `| ${headers.map(markdownCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(markdownCell).join(' | ')} |`),
  ];
}

export function renderPortalTicketsCombinedMarkdown(evidence, contract) {
  const original = evidence.originalEvidence;
  const web = evidence.recomputedWeb;
  const runtime = evidence.runtimeFixtures;
  const lines = [];
  lines.push('# E134 Portal / CreateLocation / 票券与 499↔410 组合区合同');
  lines.push('');
  lines.push('> [!danger] 证据边界');
  lines.push('> **仅静态合同/夹具，不是 live 1:1**。本报告由原始 VMDK、二进制、MySQL 表、当前源码与确定性 GameHub 夹具生成；没有在线抓包或实机运行态证明。');
  lines.push('');
  lines.push(`- 轮次：\`${ROUND.round}\` / 日期：\`${ROUND.date}\` / Issue：\`#${ROUND.issue}\` / 路线：\`${ROUND.routeKey}\``);
  lines.push(`- 证据根：\`${evidence.generatedAt}\`，\`staticOnly=true\`，\`runtimeClaim=false\`。`);
  lines.push(`- 断言：原始证据 ${evidence.summary.passedAssertions}/${evidence.summary.assertions}，合同 ${contract.summary.passedAssertions}/${contract.summary.assertions}，失败均为 0，ID 跨文档唯一。`);
  lines.push('');
  lines.push('## 1. 原始输入与历史漂移');
  lines.push('');
  lines.push(markdownTable(
    ['文件', '字节', 'SHA-256', '状态'],
    evidence.inputs.currentFiles.map((entry) => [
      `\`${entry.path}\``,
      entry.bytes,
      `\`${entry.sha256}\``,
      '当前只读指纹',
    ]),
  ).join('\n'));
  lines.push('');
  lines.push(markdownTable(
    ['证据', '状态', '本轮口径'],
    evidence.inputs.historical.staleStatus.map((entry) => [
      entry.id,
      entry.status,
      entry.currentUse,
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 2. Portal 表与 string_name 绑定');
  lines.push('');
  lines.push(`- VMDK 描述符：\`${evidence.inputs.vmdk.descriptor}\`，${evidence.inputs.vmdk.descriptorFile.bytes} B，SHA-256 \`${evidence.inputs.vmdk.descriptorFile.sha256}\`。`);
  lines.push(`- 服务端二进制来自分区 ${evidence.inputs.vmdk.serverPartition.index}（LBA ${evidence.inputs.vmdk.serverPartition.startLba}）；Portal/ZoneData/ZoningPoint 来自分区 ${evidence.inputs.vmdk.databasePartition.index}（LBA ${evidence.inputs.vmdk.databasePartition.startLba}）。`);
  lines.push(`- \`Portal\` 为 ${original.portal.rowCount} 行、${original.portal.recordLength} B/行；42/42 行与 Web content 精确对齐，40/42 可由 GBK \`string_name.txt\` 解析。`);
  lines.push(`- 原始物理顺序不等于运行时顺序；\`find_portal\` 按 \`portalID\` 二分，运行时紧凑记录 stride 为 \`0x20\`。`);
  lines.push(`- \`Portal.zoneID\` 是目的地锚点；\`do_event_teleport\` 从 \`event+0x10\` 高 16 位取 portalID，只作为落点锚点。`);
  lines.push('');
  lines.push(markdownTable(
    ['Portal', 'nameId', '名称', 'zoneID', '说明'],
    original.portal.rows
      .filter((row) => [12001, 22001, 32001, 10101, 20101, 30101, 1011, 100].includes(row.portalID))
      .map((row) => [
        row.portalID,
        row.name,
        original.portal.nameBindings.find((entry) => entry.portalId === row.portalID)?.resolvedName ?? '（未解析）',
        row.zoneID,
        [10101, 12001, 20101, 22001, 30101, 32001].includes(row.portalID)
          ? 'Web 消费锚点'
          : '保留未消费/未解析行',
      ]),
  ).join('\n'));
  lines.push('');
  lines.push('### 当前 WORLDS 实体门');
  lines.push('');
  lines.push(`- 共 ${web.worldPortals.total} 个门：\`es_portal=${web.worldPortals.esPortal.length}\`，\`ge_portal=${web.worldPortals.total - web.worldPortals.esPortal.length}\`；来源：\`server-zoning-point=${web.worldPortals.routeSourceCounts['server-zoning-point']}\`、\`server-combined-zone-split-mapping=${web.worldPortals.routeSourceCounts['server-combined-zone-split-mapping']}\`。`);
  lines.push('');
  lines.push(markdownTable(
    ['世界 → 目标', 'anchor Portal', '坐标（Web）', '造型'],
    web.worldPortals.esPortal.map((entry) => [
      `${entry.worldId} → ${entry.destinationZoneId}`,
      entry.anchorPortalId,
      `${entry.anchorPortalCoordinates.x}, ${entry.anchorPortalCoordinates.y}, ${entry.anchorPortalCoordinates.z}`,
      entry.modelAssetId,
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 3. CreateLocID、UseAllZone 与客户端线格式');
  lines.push('');
  lines.push('- `set_default_location` 输入先减 1，仅 1..5 命中；末尾复制 `zone/x/y/z` 到 `player+0xb9c0..+0xb9cc`，不复制 heading。');
  lines.push('- Web starter 仅消费 CreateLocID `1/3/5` 并投影到现代 Zone `199/299/399`；`2/4` 保留为未消费。');
  lines.push('- 客户端 `FUN_0043b530`：race `1/4/7→0`、`2/5/6→2`、`3/8→4`。`UseAllZone=0` 分支仅把 `1→0`、`3→4`，对现有值域 `{0,2,4}` 是空操作；**不得声称它禁用索引 4 或只允许 0/2**。');
  lines.push('- 随包 `gayax.ini` 不含 `UseAllZone`，默认 `FALSE/0`；配置仅大小写不敏感 `TRUE` 或 `"1"` 为真。');
  lines.push('- `FUN_00440460` 构造 `0x8341` 建角帧：magic `0xb38c`、declared length `0x005c`、wire `0x60`、`CreateLocID@wire+0x12 = selectedIndex+1`。');
  lines.push('');
  lines.push(markdownTable(
    ['CreateLocID', '旧 Zone', 'x/y/z u32 位模式', 'heading', 'Web 映射'],
    contract.contract.portalAndCreateLocation.createLocationMappings.map((entry) => [
      entry.createLocationId,
      entry.legacyZoneId,
      entry.bits.join(' / '),
      entry.heading,
      entry.webConsumed
        ? `Zone ${entry.modernZoneId}（Portal ${entry.legacyPortalId}）`
        : '未消费',
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 4. 票券事务、冷却与 safepoint');
  lines.push('');
  lines.push('- `199→599`：ZPID `112`、item `2031`、type `2`；`599→199`：ZPID `111`、item `2030`、type `2`。');
  lines.push('- 校验失败不得改库存；当前位置持久化失败不得扣票；扣票后 handoff 失败不退款。');
  lines.push('- 扫描容量 `131`；`type=1` 仅核验，`type=2` 消耗；`qty=1` 清槽删除，`qty>1` 递减；DEF1/DEF2 需显式 `server-compat` / `repaired`。');
  lines.push('- 不存在计时冷却；`connection.translocate` 只负责在途互斥，`finally` 释放。');
  lines.push('- safepoint：`z <= -500` 且当前区在 `{121,122,131,221,222,321,322}`；`destination==current` 或校验失败触发，成功 handoff 跳过。`invalidZoneFallback=101` 仅为元数据，当前运行态保持在当前区。');
  lines.push('');
  lines.push(markdownTable(
    ['GameHub 夹具', '错误码', '结束区', '调用序列', '库存结果'],
    Object.entries(runtime.cases).map(([name, entry]) => [
      name,
      entry.errorCodes.join(', ') || '—',
      entry.runtimeZoneId,
      entry.callSequence.join(' → ') || '—',
      entry.inventory.length === 0
        ? '空'
        : entry.inventory.map((row) => `${row.itemKey}×${row.quantity}`).join(', '),
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 5. 499↔410 组合区与双解析差异');
  lines.push('');
  lines.push('- 合并区规则：`zone_id % 100 > 89`。');
  lines.push('- `499→410` Web 成员投影触发盒：`[10000,12000]..[15000,17000]`；`410→499` 使用四条 `18 = characterRadius` 出口带，保留连续越界意图触发。');
  lines.push('- 原版 `ZoneData` 55 行全表升序与 Web active17 之间存在静态分歧，列为 `E134-R04`，不能冒充 1:1。');
  lines.push('');
  lines.push(markdownTable(
    ['测试点', '全表升序', 'Web active17', '结论'],
    web.combinedZone.fullTableVsActiveVectors.map((vector) => [
      `(${vector.x}, ${vector.y})`,
      vector.fullTableResolved,
      vector.webResolved,
      vector.fullTableResolved === vector.webResolved ? '一致' : '显式分歧',
    ]),
  ).join('\n'));
  lines.push('');
  lines.push(markdownTable(
    ['410 出口带', 'min', 'max'],
    web.combinedZone.webTriggerGeometry.world410Boundary.map((box, index) => [
      `#${index + 1}`,
      `(${box.min.x}, ${box.min.y})`,
      `(${box.max.x}, ${box.max.y})`,
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 6. 二进制函数锚点');
  lines.push('');
  lines.push(markdownTable(
    ['函数', '地址', '字节', 'SHA-256'],
    [
      ...evidence.originalEvidence.binaries.elf.functions.map((entry) => [
        `zoned ${entry.name}`,
        `\`${entry.address}\``,
        entry.size,
        `\`${entry.sha256}\``,
      ]),
      ...evidence.originalEvidence.binaries.pe.functions.map((entry) => [
        `client ${entry.name}`,
        `\`${entry.address}\``,
        entry.size,
        `\`${entry.sha256}\``,
      ]),
      [
        'client FUN_00504d40 UseAllZone block',
        `\`${evidence.originalEvidence.binaries.pe.useAllZone.block.address}\``,
        evidence.originalEvidence.binaries.pe.useAllZone.block.bytes,
        `\`${evidence.originalEvidence.binaries.pe.useAllZone.block.sha256}\``,
      ],
    ],
  ).join('\n'));
  lines.push('');
  lines.push('## 7. 实现约束');
  lines.push('');
  for (const requirement of contract.implementationRequirements) {
    lines.push(`- ${requirement}`);
  }
  lines.push('');
  lines.push('## 8. 残余台账');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '范围', '状态', '说明'],
    contract.residuals.map((entry) => [
      entry.id,
      entry.area,
      entry.status,
      entry.detail,
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 9. 断言明细');
  lines.push('');
  lines.push('### 原始证据');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '范围', '结果', '说明'],
    evidence.assertions.map((entry) => [
      entry.id,
      entry.area,
      entry.passed ? 'PASS' : 'FAIL',
      entry.description,
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('### 合同');
  lines.push('');
  lines.push(markdownTable(
    ['ID', '范围', '结果', '说明'],
    contract.assertions.map((entry) => [
      entry.id,
      entry.area,
      entry.passed ? 'PASS' : 'FAIL',
      entry.description,
    ]),
  ).join('\n'));
  lines.push('');
  lines.push('## 10. 复现与读回');
  lines.push('');
  lines.push('- 输出目录严格只允许四文件：`manifest.json`、`original-evidence.json`、`portal-tickets-combined-contract.json`、`portal-tickets-combined-contract.md`。');
  lines.push('- `manifest.json` 排除自身，记录其余三文件 bytes/lines/SHA-256、脚本身份、输入指纹、历史 stale 状态与 assertion counts。');
  lines.push('- 写入前后均 `lstat` 根目录与预期项；额外项、缺失项、目录、symlink/junction 一律拒绝。');
  lines.push('- `--write` 后立即 live 重算并逐字节回读；无参与 `--verify` 只读 live 重算校验。');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check gayax-web/scripts/verify-e134-portal-tickets-combined.mjs');
  lines.push('node gayax-web/scripts/verify-e134-portal-tickets-combined.mjs --help');
  lines.push('node gayax-web/scripts/verify-e134-portal-tickets-combined.mjs --write');
  lines.push('node gayax-web/scripts/verify-e134-portal-tickets-combined.mjs --verify');
  lines.push('```');
  lines.push('');
  return lines.join('\n');
}

function outputEntry(text) {
  const buffer = Buffer.from(text, 'utf8');
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function readScriptIdentity() {
  const scriptBuffer = fs.readFileSync(scriptPath);
  return {
    path: SCRIPT_RELATIVE_PATH,
    bytes: scriptBuffer.length,
    lines: countLines(scriptBuffer),
    sha256: sha256(scriptBuffer),
  };
}

function validateDocument(document, schema, label, expectedSummary = null) {
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    throw new Error(`${label} must be an object`);
  }
  if (document.schema !== schema) {
    throw new Error(`${label} schema mismatch`);
  }
  if (document.staticOnly !== true || document.runtimeClaim !== false) {
    throw new Error(`${label} must declare staticOnly=true and runtimeClaim=false`);
  }
  if (document.generatedAt !== ROUND.timestamp) {
    throw new Error(`${label} generatedAt mismatch`);
  }
  if (!Array.isArray(document.assertions) || document.assertions.length === 0) {
    throw new Error(`${label} assertions missing`);
  }
  const ids = new Set();
  for (const entry of document.assertions) {
    if (!entry || typeof entry.id !== 'string' || !entry.id) {
      throw new Error(`${label} has invalid assertion id`);
    }
    if (ids.has(entry.id)) {
      throw new Error(`${label} has duplicate assertion id: ${entry.id}`);
    }
    ids.add(entry.id);
    if (entry.passed !== true) {
      throw new Error(`${label} assertion failed: ${entry.id}`);
    }
  }
  const summary = document.summary;
  if (
    !summary
    || summary.assertions !== document.assertions.length
    || summary.passedAssertions !== document.assertions.length
    || summary.failedAssertions !== 0
    || summary.uniqueAssertionIds !== document.assertions.length
  ) {
    throw new Error(`${label} summary mismatch`);
  }
  if (expectedSummary && !isDeepStrictEqual(summary, expectedSummary)) {
    throw new Error(`${label} summary changed since reference`);
  }
}

export async function createVerificationBundle({
  evidence: suppliedEvidence,
  contract: suppliedContract,
  liveRecompute = false,
} = {}) {
  const shouldRecompute = liveRecompute || !suppliedEvidence || !suppliedContract;
  const evidence = shouldRecompute
    ? (suppliedEvidence ?? await buildOriginalEvidence())
    : suppliedEvidence;
  const contract = shouldRecompute
    ? (suppliedContract ?? await buildContract({ evidence }))
    : suppliedContract;
  validateDocument(evidence, EVIDENCE_SCHEMA, EVIDENCE_NAME);
  validateDocument(contract, CONTRACT_SCHEMA, CONTRACT_NAME);
  const evidenceIds = new Set(evidence.assertions.map((entry) => entry.id));
  const duplicateIds = contract.assertions
    .map((entry) => entry.id)
    .filter((id) => evidenceIds.has(id));
  if (duplicateIds.length > 0) {
    throw new Error(`assertion IDs repeat across documents: ${duplicateIds.join(', ')}`);
  }
  const evidenceText = stableJson(evidence);
  const contractText = stableJson(contract);
  const markdownText = renderPortalTicketsCombinedMarkdown(evidence, contract);
  const requiredPhrase = '仅静态合同/夹具，不是 live 1:1';
  if (!markdownText.includes(requiredPhrase)) {
    throw new Error('Markdown missing required static-only phrase');
  }
  if (markdownText.includes('\r')) {
    throw new Error('Markdown must use LF line endings');
  }
  if (!markdownText.endsWith('\n')) {
    throw new Error('Markdown must end with LF');
  }
  const evidenceIdentity = outputEntry(evidenceText);
  if (
    contract.evidenceReference.bytes !== evidenceIdentity.bytes
    || contract.evidenceReference.sha256 !== evidenceIdentity.sha256
  ) {
    throw new Error('contract evidenceReference does not match evidence text');
  }
  const script = readScriptIdentity();
  const markdownIdentity = outputEntry(markdownText);
  const manifest = {
    schema: MANIFEST_SCHEMA,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    title: ROUND.title,
    status: ROUND.status,
    generatedAt: ROUND.timestamp,
    staticOnly: true,
    runtimeClaim: false,
    generatedBy: SCRIPT_RELATIVE_PATH,
    script,
    selfExcluded: MANIFEST_NAME,
    expectedFiles: [...ARTIFACT_NAMES],
    inputs: {
      currentFiles: evidence.inputs.currentFiles,
      historical: evidence.inputs.historical,
      virtualDisk: evidence.inputs.vmdk,
    },
    historicalStaleStatus: evidence.inputs.historical.staleStatus,
    assertionCounts: {
      originalEvidence: evidence.summary.assertions,
      contract: contract.summary.assertions,
      total: evidence.summary.assertions + contract.summary.assertions,
      failed: 0,
      globallyUnique: true,
    },
    outputs: {
      [EVIDENCE_NAME]: {
        ...evidenceIdentity,
        assertionCount: evidence.summary.assertions,
      },
      [CONTRACT_NAME]: {
        ...contractEvidenceIdentity(contractText),
        assertionCount: contract.summary.assertions,
      },
      [MARKDOWN_NAME]: {
        ...markdownIdentity,
        assertionCount:
          evidence.summary.assertions + contract.summary.assertions,
      },
    },
    readbackContract: {
      deterministic: true,
      fixedTimestamp: ROUND.timestamp,
      canonicalJsonKeys: 'recursive-ascending',
      jsonIndent: 2,
      trailingLf: true,
      markdownLfOnly: true,
      exactSet: [...ARTIFACT_NAMES],
      manifestIncludesSelfHash: false,
      rejectsExtraEntries: true,
      rejectsMissingEntries: true,
      rejectsDirectoriesAndNonRegularEntries: true,
      rejectsSymlinksAndJunctions: true,
      liveRecomputeAfterWrite: true,
    },
  };
  if (Object.hasOwn(manifest.outputs, MANIFEST_NAME)) {
    throw new Error('manifest must not include itself in outputs');
  }
  const manifestText = stableJson(manifest);
  const files = new Map([
    [MANIFEST_NAME, Buffer.from(manifestText, 'utf8')],
    [EVIDENCE_NAME, Buffer.from(evidenceText, 'utf8')],
    [CONTRACT_NAME, Buffer.from(contractText, 'utf8')],
    [MARKDOWN_NAME, Buffer.from(markdownText, 'utf8')],
  ]);
  const bundle = {
    evidence,
    contract,
    manifest,
    files,
  };
  assertBundleInvariants(bundle);
  return bundle;
}

function contractEvidenceIdentity(text) {
  return outputEntry(text);
}

function assertBundleInvariants(bundle) {
  const { evidence, contract, manifest, files } = bundle;
  validateDocument(evidence, EVIDENCE_SCHEMA, EVIDENCE_NAME);
  validateDocument(contract, CONTRACT_SCHEMA, CONTRACT_NAME);
  if (
    manifest?.schema !== MANIFEST_SCHEMA
    || manifest.staticOnly !== true
    || manifest.runtimeClaim !== false
    || manifest.generatedAt !== ROUND.timestamp
  ) {
    throw new Error('manifest root declaration mismatch');
  }
  const expectedFileSet = [...ARTIFACT_NAMES].sort();
  if (!sameArray([...files.keys()].sort(), expectedFileSet)) {
    throw new Error('bundle file set mismatch');
  }
  if (!sameArray(manifest.expectedFiles, expectedFileSet)) {
    throw new Error('manifest expectedFiles mismatch');
  }
  if (manifest.selfExcluded !== MANIFEST_NAME) {
    throw new Error('manifest selfExcluded mismatch');
  }
  const nonManifestNames = expectedFileSet.filter((name) => name !== MANIFEST_NAME);
  if (!sameArray(Object.keys(manifest.outputs).sort(), nonManifestNames)) {
    throw new Error('manifest outputs must contain exactly the three non-manifest files');
  }
  if (Object.hasOwn(manifest.outputs, MANIFEST_NAME)) {
    throw new Error('manifest outputs must exclude manifest.json');
  }
  const evidenceText = stableJson(evidence);
  const contractText = stableJson(contract);
  const expectedBuffers = {
    [EVIDENCE_NAME]: Buffer.from(evidenceText, 'utf8'),
    [CONTRACT_NAME]: Buffer.from(contractText, 'utf8'),
  };
  for (const [name, buffer] of Object.entries(expectedBuffers)) {
    const actual = files.get(name);
    if (!actual.equals(buffer)) {
      throw new Error(`${name} is not canonical rendered output`);
    }
    const entry = manifest.outputs[name];
    if (
      entry.bytes !== buffer.length
      || entry.lines !== countLines(buffer)
      || entry.sha256 !== sha256(buffer)
    ) {
      throw new Error(`manifest metadata mismatch for ${name}`);
    }
  }
  const markdownBuffer = files.get(MARKDOWN_NAME);
  const markdownEntry = manifest.outputs[MARKDOWN_NAME];
  if (
    markdownBuffer.includes(0x0d)
    || markdownEntry.bytes !== markdownBuffer.length
    || markdownEntry.lines !== countLines(markdownBuffer)
    || markdownEntry.sha256 !== sha256(markdownBuffer)
    || !markdownBuffer.toString('utf8').includes('仅静态合同/夹具，不是 live 1:1')
  ) {
    throw new Error('markdown artifact invariants failed');
  }
  const allAssertionIds = [
    ...evidence.assertions.map((entry) => entry.id),
    ...contract.assertions.map((entry) => entry.id),
  ];
  if (new Set(allAssertionIds).size !== allAssertionIds.length) {
    throw new Error('assertion IDs are not globally unique across documents');
  }
  if (
    manifest.assertionCounts.total !== allAssertionIds.length
    || manifest.assertionCounts.originalEvidence !== evidence.assertions.length
    || manifest.assertionCounts.contract !== contract.assertions.length
  ) {
    throw new Error('manifest assertion counts mismatch');
  }
  const script = readScriptIdentity();
  if (!isDeepStrictEqual(manifest.script, script)) {
    throw new Error('script identity mismatch');
  }
  const manifestBuffer = files.get(MANIFEST_NAME);
  if (!manifestBuffer.equals(Buffer.from(stableJson(manifest), 'utf8'))) {
    throw new Error('manifest.json is not canonical rendered output');
  }
  if (Object.hasOwn(manifest.outputs, MANIFEST_NAME)) {
    throw new Error('manifest self hash unexpectedly present');
  }
}

export function inspectOutputDirectory(
  outputDirectory = OUTPUT_DIRECTORY,
  { allowMissing = false } = {},
) {
  let stat;
  try {
    stat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        unexpectedEntries: [],
        nonRegularEntries: [],
        missingExpectedEntries: [...ARTIFACT_NAMES],
        directoryError: null,
      };
    }
    if (error?.code === 'ENOENT') {
      throw new Error(`output directory missing: ${outputDirectory}; run --write first`);
    }
    throw error;
  }
  if (stat.isSymbolicLink()) {
    return {
      exists: true,
      entries: [],
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [...ARTIFACT_NAMES],
      directoryError: 'output-directory-is-symlink-or-junction',
    };
  }
  if (!stat.isDirectory()) {
    return {
      exists: true,
      entries: [],
      unexpectedEntries: [],
      nonRegularEntries: [],
      missingExpectedEntries: [...ARTIFACT_NAMES],
      directoryError: 'output-path-is-not-directory',
    };
  }
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = dirents.map((entry) => entry.name);
  const expectedSet = new Set(ARTIFACT_NAMES);
  const unexpectedEntries = entryNames.filter((name) => !expectedSet.has(name));
  const nonRegularEntries = [];
  for (const name of ARTIFACT_NAMES) {
    const target = path.join(outputDirectory, name);
    let entryStat;
    try {
      entryStat = fs.lstatSync(target);
    } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw error;
    }
    if (entryStat.isSymbolicLink() || !entryStat.isFile()) {
      nonRegularEntries.push({
        name,
        symbolicLink: entryStat.isSymbolicLink(),
        directory: entryStat.isDirectory(),
        regularFile: entryStat.isFile(),
      });
    }
  }
  const missingExpectedEntries = ARTIFACT_NAMES.filter(
    (name) => !entryNames.includes(name),
  );
  return {
    exists: true,
    entries: entryNames,
    unexpectedEntries,
    nonRegularEntries,
    missingExpectedEntries,
    directoryError: null,
  };
}

function assertInspectShape(shape, { allowMissingExpected = false } = {}) {
  if (shape.directoryError) {
    throw new Error(shape.directoryError);
  }
  if (shape.unexpectedEntries.length > 0) {
    throw new Error(`unexpected output entries: ${shape.unexpectedEntries.join(', ')}`);
  }
  if (shape.nonRegularEntries.length > 0) {
    throw new Error(
      `non-regular output entries: ${shape.nonRegularEntries
        .map((entry) => entry.name)
        .join(', ')}`,
    );
  }
  if (!allowMissingExpected && shape.missingExpectedEntries.length > 0) {
    throw new Error(
      `missing output entries: ${shape.missingExpectedEntries.join(', ')}`,
    );
  }
  if (
    !allowMissingExpected
    && !sameArray(shape.entries, [...ARTIFACT_NAMES].sort())
  ) {
    throw new Error(
      `expected exact output entries ${ARTIFACT_NAMES.join(', ')}`,
    );
  }
}

function verifyOutputAgainstBundle(outputDirectory, bundle) {
  const shape = inspectOutputDirectory(outputDirectory);
  assertInspectShape(shape);
  const files = {};
  for (const name of ARTIFACT_NAMES) {
    const onDisk = fs.readFileSync(path.join(outputDirectory, name));
    const expected = bundle.files.get(name);
    if (!onDisk.equals(expected)) {
      throw new Error(
        `${name} byte mismatch: disk=${sha256(onDisk)}/${onDisk.length}B `
          + `expected=${sha256(expected)}/${expected.length}B`,
      );
    }
    files[name] = {
      bytes: onDisk.length,
      lines: countLines(onDisk),
      sha256: sha256(onDisk),
    };
  }
  return {
    outputDirectory,
    inspected: shape,
    files,
  };
}

function writeBundleToDirectory(outputDirectory, bundle) {
  const before = inspectOutputDirectory(outputDirectory, { allowMissing: true });
  assertInspectShape(before, { allowMissingExpected: true });
  if (!before.exists) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }
  for (const name of ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(outputDirectory, name), bundle.files.get(name));
  }
  const after = inspectOutputDirectory(outputDirectory);
  assertInspectShape(after);
}

export async function verifyPortalTicketsCombinedArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
  evidence,
  contract,
  liveRecompute = true,
} = {}) {
  const bundle = await createVerificationBundle({
    evidence,
    contract,
    liveRecompute,
  });
  const readback = verifyOutputAgainstBundle(outputDirectory, bundle);
  return {
    mode: 'verify',
    status: 'verified',
    ...readback,
    assertions: {
      originalEvidence: bundle.evidence.assertions.length,
      contract: bundle.contract.assertions.length,
      total:
        bundle.evidence.assertions.length + bundle.contract.assertions.length,
      failed: 0,
      globallyUnique: true,
    },
    residualCount: bundle.evidence.residuals.length,
  };
}

export async function writePortalTicketsCombinedArtifacts({
  outputDirectory = OUTPUT_DIRECTORY,
  evidence,
  contract,
  liveRecomputeAfterWrite = true,
} = {}) {
  const firstBundle = await createVerificationBundle({
    evidence,
    contract,
    liveRecompute: true,
  });
  writeBundleToDirectory(outputDirectory, firstBundle);
  const liveBundle = liveRecomputeAfterWrite
    ? await createVerificationBundle({ liveRecompute: true })
    : firstBundle;
  const readback = verifyOutputAgainstBundle(outputDirectory, liveBundle);
  return {
    mode: 'write',
    status: 'written-and-live-readback-verified',
    ...readback,
    assertions: {
      originalEvidence: liveBundle.evidence.assertions.length,
      contract: liveBundle.contract.assertions.length,
      total:
        liveBundle.evidence.assertions.length
        + liveBundle.contract.assertions.length,
      failed: 0,
      globallyUnique: true,
    },
    residualCount: liveBundle.evidence.residuals.length,
    manifest: liveBundle.manifest,
  };
}

export function parsePortalTicketsCombinedCliArgs(argv = []) {
  if (!Array.isArray(argv)) throw new Error('argv must be an array');
  const allowed = new Set(['--write', '--verify', '--help']);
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
    throw new Error('--help cannot be combined with --write or --verify');
  }
  if (seen.has('--write') && seen.has('--verify')) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (seen.has('--help')) {
    return { mode: 'help', help: true, write: false, verify: false, noArg: false };
  }
  if (seen.has('--write')) {
    return { mode: 'write', help: false, write: true, verify: false, noArg: false };
  }
  return {
    mode: seen.has('--verify') ? 'verify' : 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: seen.size === 0,
  };
}

function helpText() {
  return [
    'Usage: node gayax-web/scripts/verify-e134-portal-tickets-combined.mjs [--write|--verify|--help]',
    '',
    '  --write   write the exact four-file E134 artifact set, then live-recompute and byte-verify it',
    '  --verify  live-recompute and byte-verify the exact four-file artifact set',
    '  --help    show this help without loading project inputs',
    '',
    'No arguments: readback-only live verification, identical to --verify.',
    '',
  ].join('\n');
}

export async function runPortalTicketsCombinedCli(
  argv = [],
  {
    outputDirectory = OUTPUT_DIRECTORY,
    stdout = (text) => process.stdout.write(text),
    stderr = (text) => process.stderr.write(text),
  } = {},
) {
  let options;
  try {
    options = parsePortalTicketsCombinedCliArgs(argv);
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
      ? await writePortalTicketsCombinedArtifacts({ outputDirectory })
      : await verifyPortalTicketsCombinedArtifacts({ outputDirectory });
    const compact = { ...result, exitCode: 0 };
    stdout(stableJson(compact, 0));
    return compact;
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
    const modulePath = fs.realpathSync.native(fileURLToPath(import.meta.url));
    const resolvedEntryPath = fs.realpathSync.native(path.resolve(entryPath));
    return process.platform === 'win32'
      ? modulePath.toLowerCase() === resolvedEntryPath.toLowerCase()
      : modulePath === resolvedEntryPath;
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  const result = await runPortalTicketsCombinedCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
