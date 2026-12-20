import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { config } from '../src/config.js';
import {
  getPlayerSplitZoneId,
  getZoneAnomalyAuthority,
  isCombinedZone,
  resolveServerSplitZoneId,
} from '../src/map-zone-authority.js';
import {
  COMBINED_ZONE_EXIT_BAND,
  COMBINED_ZONE_EXIT_BAND_SOURCE,
  DEFAULT_TICKET_DEFECT_POLICY,
  ITEM_SCAN_CAPACITY,
  RUNTIME_TICKET_WAIVERS,
  TICKET_DEFECT_POLICY,
  TICKET_RUNTIME_POLICY,
  TICKET_RUNTIME_SOURCE,
  TICKET_UINT16_UNDERFLOW,
  TRAVEL_SAFEPOINT,
  evaluateTravelTicket,
  getTravelNeighbors,
  getTravelNetwork,
  getZone499SafepointCoordinates,
  resolveTravelSafepoint,
} from '../src/travel-network.js';
import {
  COMBINED_ZONE_EXIT_BAND as WORLD_COMBINED_ZONE_EXIT_BAND,
  WORLDS,
  findWorldTransitionAt,
} from '../src/worlds.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');

export const PORTAL_TRANSACTION_SCHEMA =
  'gayax-rf-w020-portal-transaction-contract-v1';
export const PORTAL_TRANSACTION_MANIFEST_SCHEMA =
  'gayax-rf-w020-portal-transaction-manifest-v1';
export const PORTAL_TRANSACTION_TASK = 'RF-W020';
export const PORTAL_TRANSACTION_ISSUE = 82;
export const PORTAL_TRANSACTION_TIMESTAMP = '2026-12-18T00:00:00.000Z';
export const PORTAL_TRANSACTION_STATUS =
  'contract-complete-runtime-residuals-open';
export const PORTAL_TRANSACTION_CONTRACT_NAME =
  'portal-transaction-contract.json';
export const PORTAL_TRANSACTION_MARKDOWN_NAME =
  'portal-transaction-contract.md';
export const PORTAL_TRANSACTION_MANIFEST_NAME = 'manifest.json';
export const PORTAL_TRANSACTION_ARTIFACT_NAMES = Object.freeze([
  PORTAL_TRANSACTION_MANIFEST_NAME,
  PORTAL_TRANSACTION_CONTRACT_NAME,
  PORTAL_TRANSACTION_MARKDOWN_NAME,
]);
export const PORTAL_TRANSACTION_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'forward-rf-w020-portal-transaction',
);

const SOURCE_INPUT_PATHS = Object.freeze([
  'src/travel-network.js',
  'src/map-zone-authority.js',
  'src/worlds.js',
  'src/realtime.js',
  'test/rf-w020-portal-transaction-alignment.test.js',
  'imports/gayax-client/map/base410.png',
]);

const ORIGINAL_EVIDENCE = Object.freeze([
  {
    id: 'E89',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-18-37-RR-06-U08-E89-传送票券扣除回滚冷却与499-410入口逆向.md',
    scope: '票券校验/扣除、DEF1/DEF2、在途锁、无计时冷却、safepoint 与组合区 split',
  },
  {
    id: 'E116',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-18-64-RR-06-RR-07-E116-地图传送重连动态对象type4与水体运行态.md',
    scope: '传送恢复、safepoint 白名单与 Zone 499 国家坐标位模式',
  },
  {
    id: 'W014',
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-18-71-RF-W014-E89-E116-传送票券在途锁恢复与499-410组合区对齐.md',
    scope: '本轮冻结合同、验收顺序与开放门禁',
  },
]);

const RESIDUALS = Object.freeze([
  {
    id: 'RF-W020-R01',
    area: 'online-transaction',
    status: 'open',
    detail:
      '跨进程在线超时/重试、票券 SQL 最终写回脉冲与断线补偿仍无运行态录像；本轮只闭合单进程事务顺序与无退款 handoff。',
  },
  {
    id: 'RF-W020-R02',
    area: 'perform-localspawn-state-guards',
    status: 'open',
    detail:
      'player+0xb54/0x170/0x174/0xb50 顶部状态门控未逐位注入；499 国家坐标 helper 已按位模式固化，但当前 whitelist 主事务路径不会触发该分支。',
  },
  {
    id: 'RF-W020-R03',
    area: 'defect-persistence',
    status: 'open',
    detail:
      'DEF1/DEF2 已固化在纯合同与差异测试中；现有 db.consumeInventoryItem 不接受 qty=0 行，运行态仍使用正常库存路径，缺陷写回适配留待 DB 合同轮。',
  },
  {
    id: 'RF-W020-R04',
    area: 'historical-verifiers',
    status: 'expected-mismatch',
    detail:
      '冻结的 gameplay-teleport-integration、W019 verifier、W016 断言与 W011 QA 产物仍记录旧票券放行、1500ms 冷却、220 出口带或 63 字符 PNG 摘要；按并行所有权冻结不改，由集成轮迁移。',
  },
  {
    id: 'RF-W020-R05',
    area: 'combined-zone-web-adaptation',
    status: 'b-adaptation',
    detail:
      'Web 将 499/410 分为独立世界，410→499 使用 characterRadius=18 的最小出口带并允许连续越界意图触发；这是 Web 世界边界适配，不冒充原版 ZoningPoint 行。',
  },
  {
    id: 'RF-W020-R06',
    area: 'legacy-region-split',
    status: 'open',
    detail:
      'split 运行态只扫描 active17 子区，避免旧 400..409 区域遮挡 410；55 行全表旧地区在恢复其在线装载前不参与玩家 split。',
  },
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function jsonValue(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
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

function collectSourceInputs() {
  return SOURCE_INPUT_PATHS.map((relativePath) => {
    const absolutePath = path.join(webRoot, relativePath);
    const bytes = fs.readFileSync(absolutePath);
    return {
      path: relativePath,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
  });
}

function addAssertion(assertions, id, area, description, actual, expected) {
  assertions.push({
    id,
    area,
    description,
    actual: jsonValue(actual),
    expected: jsonValue(expected),
    passed: isDeepStrictEqual(actual, expected),
  });
}

function ticketFixture(overrides = {}) {
  return {
    required: true,
    needItemId: 2031,
    needItemType: 2,
    ...overrides,
  };
}

function inventoryRow(overrides = {}) {
  return {
    id: 1,
    item_key: '2031',
    quantity: 1,
    slot: 0,
    equipped_slot: null,
    ...overrides,
  };
}

export function buildPortalTransactionContract() {
  const assertions = [];
  const check = (id, area, description, actual, expected) => {
    addAssertion(assertions, id, area, description, actual, expected);
  };

  const base410Path = path.join(
    webRoot,
    'imports',
    'gayax-client',
    'map',
    'base410.png',
  );
  const base410Sha = sha256(fs.readFileSync(base410Path));
  const anomaly = getZoneAnomalyAuthority().base410DdsPngPath;
  check(
    'base410.sha256.length',
    'base410',
    'base410 PNG 摘要为完整 64 位十六进制',
    base410Sha.length,
    64,
  );
  check(
    'base410.sha256.value',
    'base410',
    'base410 PNG 摘要与磁盘字节一致',
    base410Sha,
    '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
  );
  check(
    'base410.anomaly.sha256',
    'base410',
    '异常模型消费校正后的 64 位 SHA-256',
    anomaly.png.sha256,
    base410Sha,
  );
  check(
    'base410.anomaly.renderer-asset',
    'base410',
    '异常模型记录导入 PNG 字节数与 renderer 资源模式',
    [anomaly.png.bytes, anomaly.importedRendererPattern],
    [1_239_069, '/api/client-map/assets/base\\d{3}\\.png'],
  );

  const combinedVectors = [
    [89, false],
    [90, true],
    [99, true],
    [199, true],
    [299, true],
    [399, true],
    [499, true],
    [599, true],
    [400, false],
    [410, false],
  ];
  for (const [zoneId, expected] of combinedVectors) {
    check(
      `combined.rule.${zoneId}`,
      'combined-zone',
      `isCombinedZone(${zoneId}) 按 zone_id % 100 > 89`,
      isCombinedZone(zoneId),
      expected,
    );
  }

  const splitVectors = [
    ['center', 12500, 27500, 410],
    ['min-boundary', 10000, 25000, 410],
    ['max-boundary', 15000, 30000, 410],
    ['outside-left', 9999.99, 27500, 499],
    ['outside-parent', -1, 13000, 499],
  ];
  for (const [name, x, y, expected] of splitVectors) {
    check(
      `combined.split.${name}`,
      'combined-zone',
      `499 split 闭区间向量 ${name}`,
      [resolveServerSplitZoneId(499, x, y), getPlayerSplitZoneId(499, x, y)],
      [expected, expected],
    );
  }

  const outbound = getTravelNeighbors('199').find(({ id }) => id === '599');
  const inbound = getTravelNeighbors('599').find(({ id }) => id === '199');
  const runtimeWaiver = RUNTIME_TICKET_WAIVERS.find(
    (entry) => entry.directionId === '199->599',
  );
  check(
    'ticket.policy.runtime',
    'ticket-contract',
    '运行态票券策略保持校验并消耗',
    TICKET_RUNTIME_POLICY,
    'server-zoning-point-enforce-and-consume-ticket-v1',
  );
  check(
    'ticket.policy.runtime-waiver',
    'ticket-contract',
    '199→599 运行态豁免仅取消赤色沙漠入口船票并保留原版来源',
    [
      runtimeWaiver?.directionId,
      runtimeWaiver?.policy,
      runtimeWaiver?.sourceRequired,
      runtimeWaiver?.sourceNeedItemId,
      runtimeWaiver?.sourceNeedItemType,
    ],
    ['199->599', 'red-desert-entry-waived-v1', true, 2031, 2],
  );
  check(
    'ticket.policy.default-defect',
    'ticket-contract',
    '默认显式选择原版缺陷兼容模式',
    DEFAULT_TICKET_DEFECT_POLICY,
    TICKET_DEFECT_POLICY.SERVER_COMPAT,
  );
  check(
    'ticket.scan.capacity',
    'ticket-contract',
    '物品扫描容量保持原版 131',
    ITEM_SCAN_CAPACITY,
    131,
  );
  check(
    'ticket.underflow.constant',
    'ticket-contract',
    'u16 零数量下溢常量为 0xffff',
    TICKET_UINT16_UNDERFLOW,
    0xffff,
  );
  check(
    'ticket.direction.outbound',
    'ticket-contract',
    '199→599 运行态免票，并保留 ZPID 112 / 原版 item 2031 / type 2 来源证据',
    [
      outbound?.direction.id,
      outbound?.direction.zpid,
      outbound?.direction.ticket.required,
      outbound?.direction.ticket.needItemId,
      outbound?.direction.ticket.needItemType,
      outbound?.direction.ticket.runtimePolicy,
      outbound?.direction.ticket.waiver?.policy,
      outbound?.direction.ticket.waiver?.sourceRequired,
      outbound?.direction.ticket.waiver?.sourceNeedItemId,
      outbound?.direction.ticket.waiver?.sourceNeedItemType,
    ],
    [
      '199->599',
      112,
      false,
      0,
      1,
      'not-required',
      'red-desert-entry-waived-v1',
      true,
      2031,
      2,
    ],
  );
  check(
    'ticket.direction.inbound',
    'ticket-contract',
    '599→199 仍使用 ZPID 111 / item 2030 / type 2 并消耗',
    [
      inbound?.direction.id,
      inbound?.direction.zpid,
      inbound?.direction.ticket.required,
      inbound?.direction.ticket.needItemId,
      inbound?.direction.ticket.needItemType,
      inbound?.direction.ticket.runtimePolicy,
    ],
    ['599->199', 111, true, 2030, 2, TICKET_RUNTIME_POLICY],
  );
  check(
    'ticket.network.policy',
    'ticket-contract',
    '传送网络暴露票券运行策略',
    getTravelNetwork().ticketRuntimePolicy,
    TICKET_RUNTIME_POLICY,
  );
  check(
    'ticket.edge.enforcement',
    'ticket-contract',
    '199↔599 边记录运行态强制策略',
    outbound?.edge.runtimePolicy.ticketEnforcement,
    TICKET_RUNTIME_POLICY,
  );
  check(
    'ticket.edge.source',
    'ticket-contract',
    '票券运行态策略来源指向原版函数与 Web handoff 适配',
    outbound?.edge.runtimePolicy.source,
    TICKET_RUNTIME_SOURCE,
  );

  const required = ticketFixture();
  const skipped = evaluateTravelTicket({
    ticket: { required: false, needItemId: 0, needItemType: 1 },
    inventory: [],
  });
  check(
    'ticket.fixture.skip',
    'ticket-contract',
    '无票路线直接跳过扫描与变更',
    [skipped.ok, skipped.consumes, skipped.mutation, skipped.inventoryMutated],
    [true, false, null, false],
  );
  const missing = evaluateTravelTicket({
    ticket: required,
    inventory: [],
  });
  check(
    'ticket.fixture.missing',
    'ticket-contract',
    '缺票在任何库存变更前失败',
    [missing.ok, missing.code, missing.inventoryMutated],
    [false, 'TRAVEL_TICKET_MISSING', false],
  );
  const noSlot = evaluateTravelTicket({
    ticket: required,
    inventory: [inventoryRow({
      id: 7,
      quantity: 2,
      slot: 24,
    })],
    inventorySlots: 24,
  });
  check(
    'ticket.fixture.slot-missing',
    'ticket-contract',
    '越界背包槽位映射校验失败',
    [noSlot.ok, noSlot.code],
    [false, 'TRAVEL_TICKET_SLOT_MISSING'],
  );
  const equipped = evaluateTravelTicket({
    ticket: required,
    inventory: [inventoryRow({
      id: 8,
      quantity: 2,
      slot: 1,
      equipped_slot: 'weapon_R',
    })],
    inventorySlots: 24,
  });
  check(
    'ticket.fixture.equipped-slot-missing',
    'ticket-contract',
    '已装备记录不进入可用背包槽位映射',
    [equipped.ok, equipped.code],
    [false, 'TRAVEL_TICKET_SLOT_MISSING'],
  );
  const checkOnly = evaluateTravelTicket({
    ticket: ticketFixture({ needItemType: 1 }),
    inventory: [inventoryRow({ id: 9, quantity: 3, slot: 0 })],
    inventorySlots: 24,
  });
  check(
    'ticket.fixture.type1-check-only',
    'ticket-contract',
    'type 1 只校验存在与槽位，不消耗',
    [checkOnly.ok, checkOnly.consumes, checkOnly.mutation],
    [true, false, null],
  );
  const remove = evaluateTravelTicket({
    ticket: required,
    inventory: [inventoryRow({ id: 10, quantity: 1, slot: 2 })],
    inventorySlots: 24,
  });
  check(
    'ticket.fixture.qty1-remove',
    'ticket-contract',
    'qty=1 清槽并删除记录',
    [
      remove.ok,
      remove.inventoryItemId,
      remove.mutation?.kind,
      remove.mutation?.clearsSlotMapping,
    ],
    [true, 10, 'remove-record', true],
  );
  const decrement = evaluateTravelTicket({
    ticket: required,
    inventory: [inventoryRow({ id: 11, quantity: 3, slot: 3 })],
    inventorySlots: 24,
  });
  check(
    'ticket.fixture.qty3-decrement',
    'ticket-contract',
    'qty>1 保持槽位并递减 u16 数量',
    [
      decrement.ok,
      decrement.mutation?.kind,
      decrement.mutation?.resultingQuantity,
      decrement.mutation?.clearsSlotMapping,
    ],
    [true, 'decrement-quantity', 2, false],
  );
  const zeroInventory = [inventoryRow({ id: 12, quantity: 0, slot: 4 })];
  const compatZero = evaluateTravelTicket({
    ticket: required,
    inventory: zeroInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.SERVER_COMPAT,
  });
  check(
    'ticket.defect2.server-compat',
    'ticket-contract',
    'DEF2 兼容模式把 0 数量下溢为 0xffff',
    [
      compatZero.ok,
      compatZero.mutation?.kind,
      compatZero.mutation?.resultingQuantity,
      compatZero.defectApplied.zeroQuantityUnderflow,
    ],
    [true, 'underflow-quantity', 0xffff, true],
  );
  const repairZero = evaluateTravelTicket({
    ticket: required,
    inventory: zeroInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.REPAIRED,
  });
  check(
    'ticket.defect2.repaired',
    'ticket-contract',
    'DEF2 修复模式拒绝零数量记录',
    [repairZero.ok, repairZero.code],
    [false, 'TRAVEL_TICKET_INVALID_QUANTITY'],
  );
  const duplicateInventory = [
    inventoryRow({ id: 21, quantity: 2, slot: 0 }),
    inventoryRow({ id: 22, quantity: 3, slot: 1 }),
  ];
  const compatSkip = evaluateTravelTicket({
    ticket: required,
    inventory: duplicateInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.SERVER_COMPAT,
    legacySkipOneBasedIndex: 1,
  });
  check(
    'ticket.defect1.server-compat',
    'ticket-contract',
    'DEF1 兼容模式跳过匹配的一基索引并继续扫描',
    [
      compatSkip.ok,
      compatSkip.inventoryItemId,
      compatSkip.skippedMatches,
      compatSkip.defectApplied.legacySkipOneBasedIndex,
    ],
    [true, 22, [1], 1],
  );
  const repairSkip = evaluateTravelTicket({
    ticket: required,
    inventory: duplicateInventory,
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.REPAIRED,
    legacySkipOneBasedIndex: 1,
  });
  check(
    'ticket.defect1.repaired',
    'ticket-contract',
    'DEF1 修复模式不跳过首个匹配',
    [
      repairSkip.ok,
      repairSkip.inventoryItemId,
      repairSkip.skippedMatches,
      repairSkip.defectApplied.legacySkipOneBasedIndex,
    ],
    [true, 21, [], null],
  );
  const compatOnlySkipped = evaluateTravelTicket({
    ticket: required,
    inventory: [duplicateInventory[0]],
    inventorySlots: 24,
    defectPolicy: TICKET_DEFECT_POLICY.SERVER_COMPAT,
    legacySkipOneBasedIndex: 1,
  });
  check(
    'ticket.defect1.only-skipped',
    'ticket-contract',
    'DEF1 唯一匹配被跳过后仍报告缺票',
    [compatOnlySkipped.ok, compatOnlySkipped.code],
    [false, 'TRAVEL_TICKET_MISSING'],
  );
  const beyondCapacity = Array.from({ length: ITEM_SCAN_CAPACITY + 1 }, (_, index) => (
    inventoryRow({
      id: 100 + index,
      item_key: index === ITEM_SCAN_CAPACITY ? '2031' : '1001',
      slot: index,
    })
  ));
  const beyond = evaluateTravelTicket({
    ticket: required,
    inventory: beyondCapacity,
    inventorySlots: ITEM_SCAN_CAPACITY + 1,
  });
  check(
    'ticket.scan.capacity-boundary',
    'ticket-contract',
    '第 132 条记录不进入 131 容量扫描',
    [beyond.ok, beyond.code],
    [false, 'TRAVEL_TICKET_MISSING'],
  );

  check(
    'safepoint.config',
    'safepoint',
    'safepoint z 阈值、回退区与白名单按原版',
    [
      TRAVEL_SAFEPOINT.zThreshold,
      TRAVEL_SAFEPOINT.invalidZoneFallback,
      [...TRAVEL_SAFEPOINT.whitelist],
    ],
    [-500, 101, [121, 122, 131, 221, 222, 321, 322]],
  );
  const safepointBoundary = resolveTravelSafepoint({
    currentZoneId: '121',
    destinationZoneId: '121',
    z: -500,
  });
  check(
    'safepoint.destination-current.boundary',
    'safepoint',
    'destination==current 且 z=-500 触发 safepoint',
    [
      safepointBoundary.eligible,
      safepointBoundary.trigger,
      safepointBoundary.targetZoneId,
      safepointBoundary.reason,
    ],
    [true, 'destination-current', '121', 'safepoint'],
  );
  const safepointAbove = resolveTravelSafepoint({
    currentZoneId: '121',
    destinationZoneId: '599',
    z: -499.999,
    validationFailed: true,
  });
  check(
    'safepoint.above-threshold',
    'safepoint',
    'z 高于 -500 不触发 safepoint',
    safepointAbove.eligible,
    false,
  );
  const safepointNonWhitelist = resolveTravelSafepoint({
    currentZoneId: '199',
    destinationZoneId: '599',
    z: -900,
    validationFailed: true,
  });
  check(
    'safepoint.non-whitelist',
    'safepoint',
    '非白名单区即使低 z 也不触发',
    safepointNonWhitelist.eligible,
    false,
  );
  const safepointSucceeded = resolveTravelSafepoint({
    currentZoneId: '121',
    destinationZoneId: '599',
    z: -900,
    handoffSucceeded: true,
  });
  check(
    'safepoint.success-bypass',
    'safepoint',
    '成功 handoff 不触发 safepoint',
    safepointSucceeded.eligible,
    false,
  );
  check(
    'safepoint.499.nation2',
    'safepoint',
    'Zone 499 nation 2 坐标常量位模式',
    getZone499SafepointCoordinates(2),
    {
      xBits: '0x43940000',
      yBits: '0x46f74600',
      zBits: '0xc31c0000',
      x: 296,
      y: 31651,
      z: -156,
    },
  );
  check(
    'safepoint.499.nation3',
    'safepoint',
    'Zone 499 nation 3 坐标常量位模式',
    getZone499SafepointCoordinates(3),
    {
      xBits: '0x464cf000',
      yBits: '0x464fbe00',
      zBits: '0x00000000',
      x: 13116,
      y: 13295.5,
      z: 0,
    },
  );
  check(
    'safepoint.499.other',
    'safepoint',
    'Zone 499 其它国家坐标常量位模式',
    getZone499SafepointCoordinates(1),
    {
      xBits: '0x46c10800',
      yBits: '0x46aa0100',
      zBits: '0x439c4000',
      x: 24708,
      y: 21760.5,
      z: 312.5,
    },
  );

  const exit410 = getTravelNeighbors('410').find(({ id }) => id === '499');
  const world410 = WORLDS.get('410');
  const world499 = WORLDS.get('499');
  const portal499 = world499.portals.find(
    ({ destinationZoneId }) => destinationZoneId === '410',
  );
  const portal410 = world410.portals.find(
    ({ destinationZoneId }) => destinationZoneId === '499',
  );
  check(
    'combined.exit-band.constant',
    'combined-zone',
    '410→499 出口带等于角色半径 18',
    [
      COMBINED_ZONE_EXIT_BAND,
      config.characterRadius,
      WORLD_COMBINED_ZONE_EXIT_BAND,
    ],
    [18, 18, 18],
  );
  check(
    'combined.exit-band.direction',
    'combined-zone',
    '方向元数据显式标记 Web 角色半径适配',
    [
      exit410?.direction.exitBand,
      exit410?.direction.exitBandSource,
      COMBINED_ZONE_EXIT_BAND_SOURCE,
    ],
    [18, 'web-adaptation-character-radius', 'web-adaptation-character-radius'],
  );
  check(
    'combined.entry-box.499',
    'combined-zone',
    '499→410 保持单一精确成员矩形',
    portal499?.triggerBoxes,
    [{
      min: { x: 10000, y: 12000 },
      max: { x: 15000, y: 17000 },
    }],
  );
  check(
    'combined.exit-boxes.410',
    'combined-zone',
    '410→499 为 18 单位四向出口带',
    portal410?.triggerBoxes,
    [
      { min: { x: 0, y: 0 }, max: { x: 18, y: 5000 } },
      { min: { x: 4982, y: 0 }, max: { x: 5000, y: 5000 } },
      { min: { x: 0, y: 0 }, max: { x: 5000, y: 18 } },
      { min: { x: 0, y: 4982 }, max: { x: 5000, y: 5000 } },
    ],
  );
  check(
    'combined.transition.samples',
    'combined-zone',
    '成员矩形与出口带命中边界互不覆盖整图',
    [
      findWorldTransitionAt(world410, 2500, 2500)?.destinationZoneId ?? null,
      findWorldTransitionAt(world410, 700, 18.2)?.destinationZoneId ?? null,
      findWorldTransitionAt(world410, 10, 2500)?.destinationZoneId ?? null,
      findWorldTransitionAt(world499, 12500, 14500)?.destinationZoneId ?? null,
      findWorldTransitionAt(world499, 5000, 5000)?.destinationZoneId ?? null,
    ],
    [null, null, '499', '410', null],
  );

  const realtimeSource = fs.readFileSync(
    path.join(webRoot, 'src', 'realtime.js'),
    'utf8',
  );
  const worldsSource = fs.readFileSync(
    path.join(webRoot, 'src', 'worlds.js'),
    'utf8',
  );
  check(
    'runtime.no-timer-cooldown',
    'runtime-contract',
    '运行态移除 lastTravelAt 与 TRAVEL_COOLDOWN 计时阈值',
    [
      realtimeSource.includes('lastTravelAt'),
      realtimeSource.includes('TRAVEL_COOLDOWN'),
    ],
    [false, false],
  );
  check(
    'runtime.translocate-lock',
    'runtime-contract',
    '运行态使用 translocate 在途锁拒绝重入',
    [
      realtimeSource.includes('translocate: null'),
      realtimeSource.includes('TRAVEL_IN_FLIGHT'),
    ],
    [true, true],
  );
  check(
    'runtime.ticket-transaction',
    'runtime-contract',
    '运行态先校验票券、持久化当前位置、再消费并 handoff',
    [
      realtimeSource.includes('evaluateTravelTicket('),
      realtimeSource.includes('consumeInventoryItem('),
      realtimeSource.indexOf('this.persistConnection(connection)')
        < realtimeSource.indexOf('this.db.consumeInventoryItem('),
      realtimeSource.indexOf('this.db.consumeInventoryItem(')
        < realtimeSource.indexOf('this.db.teleportCharacter('),
    ],
    [true, true, true, true],
  );
  check(
    'runtime.safepoint-fallback',
    'runtime-contract',
    '运行态在失败路径调用 safepoint 并在成功 handoff 后跳过',
    [
      realtimeSource.includes('resolveTravelSafepoint('),
      realtimeSource.includes('applyTravelSafepointAfterFailure('),
      realtimeSource.includes('safepoint,'),
    ],
    [true, true, true],
  );
  check(
    'runtime.combined-boundary-crossing',
    'runtime-contract',
    '410 边界受阻时按已走轨迹判定连续越界',
    [
      worldsSource.includes('combinedZoneBoundaryExit'),
      realtimeSource.includes('combinedZoneBoundaryExit'),
      realtimeSource.includes('predictedBoundaryCrossing'),
    ],
    [true, true, true],
  );

  const passedAssertions = assertions.filter((entry) => entry.passed).length;
  const failedAssertions = assertions.length - passedAssertions;
  return {
    schema: PORTAL_TRANSACTION_SCHEMA,
    task: PORTAL_TRANSACTION_TASK,
    issue: PORTAL_TRANSACTION_ISSUE,
    generatedAt: PORTAL_TRANSACTION_TIMESTAMP,
    status: PORTAL_TRANSACTION_STATUS,
    sourceEvidence: ORIGINAL_EVIDENCE.map((entry) => ({ ...entry })),
    inputs: collectSourceInputs(),
    summary: {
      assertions: assertions.length,
      passedAssertions,
      failedAssertions,
    },
    contract: {
      base410: {
        pngPath: 'imports/gayax-client/map/base410.png',
        pngSha256: base410Sha,
      },
      combinedZone: {
        rule: 'zone_id % 100 > 89',
        splitZoneIds: [410],
        splitBasis: 'active-playable-zones-sorted-ascending-closed-bounds',
        membershipBox: {
          min: { x: 10000, y: 25000 },
          max: { x: 15000, y: 30000 },
        },
        exitBand: COMBINED_ZONE_EXIT_BAND,
        exitBandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
      },
      ticket: {
        runtimePolicy: TICKET_RUNTIME_POLICY,
        runtimePolicySource: TICKET_RUNTIME_SOURCE,
        runtimeWaivers: RUNTIME_TICKET_WAIVERS.map((entry) => ({ ...entry })),
        defaultDefectPolicy: DEFAULT_TICKET_DEFECT_POLICY,
        scanCapacity: ITEM_SCAN_CAPACITY,
        directions: [
          {
            id: outbound.direction.id,
            zpid: outbound.direction.zpid,
            required: outbound.direction.ticket.required,
            needItemId: outbound.direction.ticket.needItemId,
            needItemType: outbound.direction.ticket.needItemType,
            runtimePolicy: outbound.direction.ticket.runtimePolicy,
            waiver: outbound.direction.ticket.waiver
              ? { ...outbound.direction.ticket.waiver }
              : null,
          },
          {
            id: inbound.direction.id,
            zpid: inbound.direction.zpid,
            required: inbound.direction.ticket.required,
            needItemId: inbound.direction.ticket.needItemId,
            needItemType: inbound.direction.ticket.needItemType,
            runtimePolicy: inbound.direction.ticket.runtimePolicy,
            waiver: inbound.direction.ticket.waiver
              ? { ...inbound.direction.ticket.waiver }
              : null,
          },
        ],
        order: [
          'owner-zone-guard',
          'ticket-check-and-slot-mapping',
          'persist-current-position',
          'consume-ticket-type2',
          'handoff-without-refund',
        ],
      },
      safepoint: {
        zThreshold: TRAVEL_SAFEPOINT.zThreshold,
        invalidZoneFallback: TRAVEL_SAFEPOINT.invalidZoneFallback,
        whitelist: [...TRAVEL_SAFEPOINT.whitelist],
        triggers: ['destination==current', 'validation-failure'],
        successBypass: true,
      },
      runtime: {
        inFlightLockField: 'connection.translocate',
        timerCooldownMs: null,
        boundaryTrigger: 'raw-intended-segment-for-combined-zone-exit',
      },
    },
    assertions,
    residuals: RESIDUALS.map((entry) => ({ ...entry })),
  };
}

function markdownCell(value) {
  return String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ');
}

function markdownTable(headers, rows) {
  const lines = [
    `| ${headers.map(markdownCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
  ];
  for (const row of rows) {
    lines.push(`| ${row.map(markdownCell).join(' | ')} |`);
  }
  return lines;
}

export function renderPortalTransactionMarkdown(contract) {
  const lines = [];
  lines.push('# RF-W020 传送票券、在途锁、safepoint 与 499↔410 组合区合同');
  lines.push('');
  lines.push('> [!summary]');
  lines.push(
    `> 本文件由 \`scripts/verify-rf-w020-portal-transaction.mjs\` 从当前代码与资源实时生成；`
      + ` ${contract.summary.passedAssertions}/${contract.summary.assertions} 项断言通过，`
      + ` ${contract.summary.failedAssertions} 项失败。`,
  );
  lines.push('');
  lines.push('## 原版证据与实现口径');
  lines.push('');
  lines.push(markdownTable(
    ['证据', '定位', '本轮消费范围'],
    contract.sourceEvidence.map((entry) => [entry.id, entry.path, entry.scope]),
  ).join('\n'));
  lines.push('');
  lines.push('## 固定合同');
  lines.push('');
  lines.push('- 199→599：运行态免票直通赤色沙漠；保留原版 ZPID `112`、物品 `2031`、`need_itemtype=2` 作为来源证据，不校验也不扣除。');
  lines.push('- 599→199：仍执行 ZPID `111`、物品 `2030`、`need_itemtype=2` 校验并消耗。');
  lines.push('- 校验顺序：owner/zone/guard → 物品存在 → 槽位映射 → type 分支；失败不得修改库存。');
  lines.push('- `type=2` 成功后消耗；当前位置持久化失败不得扣票，handoff 失败不退款。');
  lines.push('- 移除 1500ms 计时冷却；`connection.translocate` 只承担在途互斥。');
  lines.push('- `DEF1`（一基索引跳过）与 `DEF2`（qty 0→`0xffff`）以 `server-compat` / `repaired` 差异策略显式建模。');
  lines.push('- safepoint：`z <= -500`、当前区在 `{121,122,131,221,222,321,322}`，且 `destination==current` 或校验失败时触发；成功 handoff 跳过。');
  lines.push('- 组合区：`zone_id % 100 > 89`；499 split 在 active17 同百位块中按闭区间首命中；410→499 使用 `18 = characterRadius` 出口带并允许受阻时的连续越界意图触发。');
  lines.push('');
  lines.push('## 断言明细');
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
  lines.push('## 残余台账');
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
  lines.push('## 产物与读回');
  lines.push('');
  lines.push('- exact-set：目录只允许 `manifest.json`、`portal-transaction-contract.json`、`portal-transaction-contract.md` 三个普通文件。');
  lines.push('- `manifest.json` 排除自身，记录两份报告的字节数、SHA-256 与当前输入指纹。');
  lines.push('- 无参或 `--verify` 会 live 重算并逐字节比较；额外文件、缺失文件、目录、符号链接或 junction 均拒绝。');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/verify-rf-w020-portal-transaction.mjs');
  lines.push('node --test --test-reporter=spec test/rf-w020-portal-transaction-alignment.test.js');
  lines.push('node scripts/verify-rf-w020-portal-transaction.mjs --write');
  lines.push('node scripts/verify-rf-w020-portal-transaction.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function artifactManifest(contract, contractText, markdownText) {
  const contractBuffer = Buffer.from(contractText, 'utf8');
  const markdownBuffer = Buffer.from(markdownText, 'utf8');
  return {
    schema: PORTAL_TRANSACTION_MANIFEST_SCHEMA,
    task: PORTAL_TRANSACTION_TASK,
    issue: PORTAL_TRANSACTION_ISSUE,
    generatedAt: contract.generatedAt,
    status: contract.status,
    selfExcluded: PORTAL_TRANSACTION_MANIFEST_NAME,
    expectedFiles: [...PORTAL_TRANSACTION_ARTIFACT_NAMES],
    files: {
      [PORTAL_TRANSACTION_CONTRACT_NAME]: {
        bytes: contractBuffer.length,
        sha256: sha256(contractBuffer),
      },
      [PORTAL_TRANSACTION_MARKDOWN_NAME]: {
        bytes: markdownBuffer.length,
        sha256: sha256(markdownBuffer),
      },
    },
    inputs: contract.inputs.map((entry) => ({ ...entry })),
    summary: { ...contract.summary },
  };
}

function validateContract(contract) {
  assert.equal(contract?.schema, PORTAL_TRANSACTION_SCHEMA);
  assert.equal(contract?.task, PORTAL_TRANSACTION_TASK);
  assert.equal(contract?.issue, PORTAL_TRANSACTION_ISSUE);
  assert.equal(contract?.generatedAt, PORTAL_TRANSACTION_TIMESTAMP);
  assert.equal(contract?.summary?.failedAssertions, 0);
  assert.ok(contract?.summary?.assertions >= 30);
  assert.ok(Array.isArray(contract?.assertions));
  assert.ok(contract.assertions.every((entry) => entry.passed === true));
}

function inspectOutputDirectory(outputDirectory, { allowMissing = false } = {}) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      if (allowMissing) {
        return {
          exists: false,
          entries: [],
          unexpectedEntries: [],
          expectedNonRegularEntries: [],
          missingExpectedEntries: [...PORTAL_TRANSACTION_ARTIFACT_NAMES],
        };
      }
      throw new Error(
        `output directory missing: ${outputDirectory}; run --write first`,
      );
    }
    throw error;
  }
  assert.equal(
    directoryStat.isSymbolicLink(),
    false,
    'output directory must not be a symlink or junction',
  );
  assert.equal(
    directoryStat.isDirectory(),
    true,
    'output path must be a directory',
  );
  const dirents = fs.readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1
        : left.name > right.name ? 1
          : 0
    ));
  const entries = dirents.map((entry) => entry.name);
  const unexpectedEntries = entries.filter(
    (name) => !PORTAL_TRANSACTION_ARTIFACT_NAMES.includes(name),
  );
  const expectedNonRegularEntries = [];
  for (const name of entries) {
    if (!PORTAL_TRANSACTION_ARTIFACT_NAMES.includes(name)) continue;
    const stat = fs.lstatSync(path.join(outputDirectory, name));
    if (stat.isSymbolicLink() || !stat.isFile()) {
      expectedNonRegularEntries.push(name);
    }
  }
  const missingExpectedEntries = PORTAL_TRANSACTION_ARTIFACT_NAMES
    .filter((name) => !entries.includes(name));
  return {
    exists: true,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

export function serializePortalTransactionContract(contract) {
  validateContract(contract);
  return stableJson(contract);
}

export function writePortalTransactionArtifacts({
  contract = buildPortalTransactionContract(),
  outputDirectory = PORTAL_TRANSACTION_OUTPUT_DIRECTORY,
} = {}) {
  validateContract(contract);
  const before = inspectOutputDirectory(outputDirectory, { allowMissing: true });
  assert.deepEqual(
    before.unexpectedEntries,
    [],
    `unexpected output entries: ${before.unexpectedEntries.join(', ')}`,
  );
  assert.deepEqual(
    before.expectedNonRegularEntries,
    [],
    `non-regular output entries: ${before.expectedNonRegularEntries.join(', ')}`,
  );
  const contractText = serializePortalTransactionContract(contract);
  const markdownText = renderPortalTransactionMarkdown(contract);
  const manifest = artifactManifest(contract, contractText, markdownText);
  const manifestText = stableJson(manifest);
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(outputDirectory, PORTAL_TRANSACTION_CONTRACT_NAME),
    contractText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, PORTAL_TRANSACTION_MARKDOWN_NAME),
    markdownText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, PORTAL_TRANSACTION_MANIFEST_NAME),
    manifestText,
    'utf8',
  );
  const after = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    after.entries,
    [...PORTAL_TRANSACTION_ARTIFACT_NAMES],
    'written output set mismatch',
  );
  return {
    status: 'written',
    outputDirectory,
    manifestPath: path.join(
      outputDirectory,
      PORTAL_TRANSACTION_MANIFEST_NAME,
    ),
    manifest,
    files: Object.keys(manifest.files),
  };
}

export function verifyPortalTransactionArtifacts({
  contract,
  outputDirectory = PORTAL_TRANSACTION_OUTPUT_DIRECTORY,
} = {}) {
  const resolvedContract = contract === undefined
    ? buildPortalTransactionContract()
    : contract;
  validateContract(resolvedContract);
  const contractExpected = serializePortalTransactionContract(resolvedContract);
  const markdownExpected = renderPortalTransactionMarkdown(resolvedContract);
  const manifestExpected = artifactManifest(
    resolvedContract,
    contractExpected,
    markdownExpected,
  );
  const manifestExpectedText = stableJson(manifestExpected);

  const shape = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    shape.unexpectedEntries,
    [],
    `unexpected output entries: ${shape.unexpectedEntries.join(', ')}`,
  );
  assert.deepEqual(
    shape.expectedNonRegularEntries,
    [],
    `non-regular output entries: ${shape.expectedNonRegularEntries.join(', ')}`,
  );
  assert.deepEqual(
    shape.missingExpectedEntries,
    [],
    `missing output entries: ${shape.missingExpectedEntries.join(', ')}`,
  );
  assert.deepEqual(
    shape.entries,
    [...PORTAL_TRANSACTION_ARTIFACT_NAMES],
    `expected exact output entries ${PORTAL_TRANSACTION_ARTIFACT_NAMES.join(', ')}`,
  );

  const contractBuffer = fs.readFileSync(
    path.join(outputDirectory, PORTAL_TRANSACTION_CONTRACT_NAME),
  );
  const markdownBuffer = fs.readFileSync(
    path.join(outputDirectory, PORTAL_TRANSACTION_MARKDOWN_NAME),
  );
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, PORTAL_TRANSACTION_MANIFEST_NAME),
  );
  let manifest;
  try {
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`manifest.json is not valid JSON: ${error.message}`);
  }
  assert.equal(manifest.schema, PORTAL_TRANSACTION_MANIFEST_SCHEMA);
  assert.equal(manifest.task, PORTAL_TRANSACTION_TASK);
  assert.equal(manifest.issue, PORTAL_TRANSACTION_ISSUE);
  assert.equal(manifest.generatedAt, PORTAL_TRANSACTION_TIMESTAMP);
  assert.equal(manifest.selfExcluded, PORTAL_TRANSACTION_MANIFEST_NAME);
  assert.deepEqual(
    manifest.expectedFiles,
    [...PORTAL_TRANSACTION_ARTIFACT_NAMES],
  );
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [
      PORTAL_TRANSACTION_CONTRACT_NAME,
      PORTAL_TRANSACTION_MARKDOWN_NAME,
    ].sort(),
  );
  assert.equal(
    Object.hasOwn(manifest.files, PORTAL_TRANSACTION_MANIFEST_NAME),
    false,
  );
  const actualFiles = {
    [PORTAL_TRANSACTION_CONTRACT_NAME]: contractBuffer,
    [PORTAL_TRANSACTION_MARKDOWN_NAME]: markdownBuffer,
  };
  for (const [fileName, buffer] of Object.entries(actualFiles)) {
    assert.equal(manifest.files[fileName].bytes, buffer.length);
    assert.equal(manifest.files[fileName].sha256, sha256(buffer));
  }
  assert.equal(
    manifestBuffer.toString('utf8'),
    manifestExpectedText,
    'manifest.json differs from live recomputation',
  );
  assert.equal(
    contractBuffer.toString('utf8'),
    contractExpected,
    'portal-transaction-contract.json differs from live recomputation',
  );
  assert.equal(
    markdownBuffer.toString('utf8'),
    markdownExpected,
    'portal-transaction-contract.md differs from live recomputation',
  );
  return {
    status: 'verified',
    outputDirectory,
    filesChecked: PORTAL_TRANSACTION_ARTIFACT_NAMES.length,
    assertions: resolvedContract.assertions.length,
    residualCount: resolvedContract.residuals.length,
    manifestSha256: sha256(manifestBuffer),
    artifacts: Object.fromEntries(
      Object.entries(actualFiles).map(([fileName, buffer]) => [
        fileName,
        {
          bytes: buffer.length,
          sha256: sha256(buffer),
        },
      ]),
    ),
  };
}

export function parsePortalTransactionCliArgs(argv = []) {
  assert.ok(Array.isArray(argv), 'argv must be an array');
  const seen = new Set();
  for (const argument of argv) {
    if (!['--write', '--verify', '--help'].includes(argument)) {
      throw new Error(`unknown argument: ${argument}`);
    }
    if (seen.has(argument)) {
      throw new Error(`duplicate argument: ${argument}`);
    }
    seen.add(argument);
  }
  if (seen.has('--write') && seen.has('--verify')) {
    throw new Error('--write and --verify cannot be combined');
  }
  if (seen.has('--help')) {
    if (seen.size !== 1) {
      throw new Error('--help cannot be combined with write or verify flags');
    }
    return {
      help: true,
      write: false,
      verify: false,
      noArg: false,
      mode: 'help',
    };
  }
  if (seen.has('--write')) {
    return {
      help: false,
      write: true,
      verify: false,
      noArg: false,
      mode: 'write',
    };
  }
  return {
    help: false,
    write: false,
    verify: true,
    noArg: seen.size === 0,
    mode: seen.has('--verify') ? 'verify' : 'readback',
  };
}

function helpText() {
  return [
    'Usage: node scripts/verify-rf-w020-portal-transaction.mjs [--write|--verify|--help]',
    '',
    '  --write   write portal-transaction-contract.json, portal-transaction-contract.md and manifest.json',
    '  --verify  live-recompute and byte-verify the exact three-file artifact set',
    '  --help    show this help',
    '',
    'No arguments: readback-only verification, identical to --verify.',
    '',
  ].join('\n');
}

export function runPortalTransactionCli(argv = [], {
  outputDirectory = PORTAL_TRANSACTION_OUTPUT_DIRECTORY,
  contract,
  stdout = process.stdout.write.bind(process.stdout),
  stderr = process.stderr.write.bind(process.stderr),
} = {}) {
  let options;
  try {
    options = parsePortalTransactionCliArgs(argv);
  } catch (error) {
    stderr(`${error.message}\n`);
    return { mode: 'error', exitCode: 1, error: error.message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const selectedContract = contract === undefined
      ? buildPortalTransactionContract()
      : contract;
    if (options.write) {
      const written = writePortalTransactionArtifacts({
        contract: selectedContract,
        outputDirectory,
      });
      const result = {
        mode: 'write',
        exitCode: 0,
        status: written.status,
        outputDirectory,
        assertions: selectedContract.assertions.length,
        residualCount: selectedContract.residuals.length,
        files: written.manifest.files,
      };
      stdout(`${stableJson(result, 0)}`);
      return result;
    }
    const verified = verifyPortalTransactionArtifacts({
      contract: selectedContract,
      outputDirectory,
    });
    const result = {
      mode: options.mode,
      exitCode: 0,
      ...verified,
    };
    stdout(`${stableJson(result, 0)}`);
    return result;
  } catch (error) {
    const message = error?.message || String(error);
    stderr(`${message}\n`);
    return { mode: 'error', exitCode: 1, error: message };
  }
}

if (
  process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const result = runPortalTransactionCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
