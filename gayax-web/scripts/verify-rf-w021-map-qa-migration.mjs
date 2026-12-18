#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  getZoneAnomalyAuthority,
} from '../src/map-zone-authority.js';
import {
  COMBINED_ZONE_EXIT_BAND,
  COMBINED_ZONE_EXIT_BAND_SOURCE,
  TICKET_RUNTIME_POLICY,
  TICKET_RUNTIME_SOURCE,
  getTravelNetwork,
} from '../src/travel-network.js';
import {
  COMBINED_ZONE_EXIT_BAND as WORLD_COMBINED_ZONE_EXIT_BAND,
  WORLDS,
} from '../src/worlds.js';
import {
  buildMapFidelityAudit,
  verifyMapFidelityArtifacts,
} from './verify-rf-w019-map-fidelity.mjs';
import {
  WORLD_QA_JSON_PATH,
  WORLD_QA_MARKDOWN_PATH,
  buildWorldIntegrityReport,
  renderWorldIntegrityMarkdown,
  serializeWorldIntegrityReport,
} from './zone-world-integrity-qa.mjs';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const MAP_QA_MIGRATION_SCHEMA =
  'gayax-rf-w021-map-qa-migration-contract-v1';
export const MAP_QA_MIGRATION_MANIFEST_SCHEMA =
  'gayax-rf-w021-map-qa-migration-manifest-v1';
export const MAP_QA_MIGRATION_TASK = 'RF-W021';
export const MAP_QA_MIGRATION_ISSUE = 86;
export const MAP_QA_MIGRATION_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const MAP_QA_MIGRATION_STATUS =
  'owned-qa-aligned-r01-r02-closed-map-residuals-open';
export const MAP_QA_MIGRATION_BOUNDARY =
  'Node-only; no server, browser or Chromium observation';
export const MAP_QA_MIGRATION_CONTRACT_NAME =
  'map-qa-migration-contract.json';
export const MAP_QA_MIGRATION_MARKDOWN_NAME =
  'map-qa-migration-contract.md';
export const MAP_QA_MIGRATION_MANIFEST_NAME = 'manifest.json';
export const MAP_QA_MIGRATION_ARTIFACT_NAMES = Object.freeze([
  MAP_QA_MIGRATION_MANIFEST_NAME,
  MAP_QA_MIGRATION_CONTRACT_NAME,
  MAP_QA_MIGRATION_MARKDOWN_NAME,
]);
export const MAP_QA_MIGRATION_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'forward-rf-w021-map-qa-migration',
);

const BASE410_PNG_SHA256_64 =
  '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff';
const BASE410_PNG_SHA256_63 =
  '1ac501de9e075e024beaa0182cda75b1baecc7e4c80f23f0a808126effbf8ff';
const E89_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-37-RR-06-U08-E89-传送票券扣除回滚冷却与499-410入口逆向.md';
const E116_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-64-RR-06-RR-07-E116-地图传送重连动态对象type4与水体运行态.md';
const W014_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-71-RF-W014-E89-E116-传送票券在途锁恢复与499-410组合区对齐.md';
const W020_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-84-RF-W020-传送票券在途锁恢复与499-410组合区对齐.md';

const SOURCE_EVIDENCE = Object.freeze([
  {
    id: 'E89',
    path: E89_PATH,
    scope: '票券校验/消耗、失败不变、无计时冷却、translocate 在途锁与 safepoint',
  },
  {
    id: 'E116',
    path: E116_PATH,
    scope: '传送恢复、safepoint 白名单与 Zone 499 国家坐标位模式',
  },
  {
    id: 'W014',
    path: W014_PATH,
    scope: '499↔410 组合区适配与验收边界',
  },
  {
    id: 'W020',
    path: W020_PATH,
    scope: '本轮迁移所消费的运行态权威合同与开放残余',
  },
]);

const INPUT_PATHS = Object.freeze([
  'gayax-web/package.json',
  'gayax-web/scripts/verify-rf-w019-map-fidelity.mjs',
  'gayax-web/scripts/verify-rf-w021-map-qa-migration.mjs',
  'gayax-web/scripts/zone-world-integrity-qa.mjs',
  'gayax-web/test/gameplay-teleport-integration.test.js',
  'gayax-web/test/rf-w016-zone-authority-model.test.js',
  'gayax-web/test/zone-world-integrity-qa.test.js',
  'gayax-web/src/config.js',
  'gayax-web/src/map-zone-authority.js',
  'gayax-web/src/realtime.js',
  'gayax-web/src/travel-network.js',
  'gayax-web/src/worlds.js',
  'gayax-web/imports/gayax-client/map/base410.png',
  'gayax-web/output/forward-rf-w011-world-qa/world-qa.json',
  'gayax-web/output/forward-rf-w011-world-qa/world-qa.md',
  'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.json',
  'gayax-web/output/forward-rf-w019-map-fidelity/map-fidelity-audit.md',
  'gayax-web/output/forward-rf-w019-map-fidelity/manifest.json',
]);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stableJson(value, spacing = 2) {
  return `${JSON.stringify(value, null, spacing)}\n`;
}

function readRepoText(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath), 'utf8');
}

function collectInputs() {
  return INPUT_PATHS.map((logicalPath) => {
    const buffer = fs.readFileSync(path.join(repoRoot, logicalPath));
    return {
      logicalPath,
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  });
}

function recordCheck(assertions, {
  id,
  area,
  description,
  actual,
  expected,
}) {
  assertions.push({
    id,
    area,
    description,
    passed: isDeepStrictEqual(actual, expected),
    expected,
    actual,
  });
}

function combineTicketDirections(network) {
  const directions = [];
  for (const edge of network.edges) {
    for (const direction of edge.directions) {
      if (!direction.ticket?.required) continue;
      directions.push({
        directionId: direction.id,
        zpid: direction.zpid,
        needItemId: direction.ticket.needItemId,
        needItemType: direction.ticket.needItemType,
        runtimePolicy: direction.ticket.runtimePolicy,
      });
    }
  }
  directions.sort((left, right) => (
    left.directionId.localeCompare(right.directionId)
  ));
  return directions;
}

function detectW011StaleNarrative(worldReport) {
  const stalePattern =
    /without enforcement or consumption|1500\s*ms|four 220-unit/u;
  const staleSurfaces = [];
  const policy = worldReport.portals.runtimePolicies;
  if (stalePattern.test(policy.cooldown.divergence)) {
    staleSurfaces.push('portals.runtimePolicies.cooldown.divergence');
  }
  if (stalePattern.test(policy.combinedZone499410.note)) {
    staleSurfaces.push(
      'portals.runtimePolicies.combinedZone499410.note',
    );
  }
  for (const issueId of ['W011-I03', 'W011-I04', 'W011-I05']) {
    const issue = worldReport.issues.find((entry) => entry.id === issueId);
    if (issue && stalePattern.test(issue.evidence)) {
      staleSurfaces.push(`issues.${issueId}.evidence`);
    }
  }
  return staleSurfaces;
}

function expectedCombinedBoxes(band) {
  return [
    { min: { x: 0, y: 0 }, max: { x: band, y: 5000 } },
    { min: { x: 5000 - band, y: 0 }, max: { x: 5000, y: 5000 } },
    { min: { x: 0, y: 0 }, max: { x: 5000, y: band } },
    { min: { x: 0, y: 5000 - band }, max: { x: 5000, y: 5000 } },
  ];
}

function auditGameplayTeleportTest(source) {
  const flags = {
    importsTicketRuntimePolicy:
      source.includes('TICKET_RUNTIME_POLICY'),
    assertsTicketRuntimePolicy:
      source.includes('direction.ticket.runtimePolicy')
      && source.includes('TICKET_RUNTIME_POLICY'),
    assertsMissingTicket:
      source.includes("'TRAVEL_TICKET_MISSING'"),
    assertsInFlightLock:
      source.includes("'TRAVEL_IN_FLIGHT'"),
    observesTranslocateLock:
      source.includes('.translocate, null)'),
    oldTimedCooldownRemoved:
      !source.includes('lastTravelAt')
      && !source.includes('TRAVEL_COOLDOWN'),
    oldTemporaryPolicyRemoved:
      !source.includes(
        'web-replica-temporary-allow-without-enforcing-or-consuming',
      ),
    noTimedCooldownCaseTitle:
      source.includes('多跳无计时冷却'),
  };
  return {
    ...flags,
    migrated: Object.values(flags).every(Boolean),
  };
}

function buildResiduals(worldReport, gameplayAudit) {
  const staleNarrative = detectW011StaleNarrative(worldReport);
  return [
    {
      id: 'RF-W021-R01',
      area: 'w011-generator-narrative',
      status: staleNarrative.length > 0
        ? 'open-w011-generator-prose'
        : 'closed',
      detail: staleNarrative.length > 0
        ? `W011 生成脚本仍有 ${staleNarrative.join(', ')} 保留旧票券/冷却/220 出口带叙述。`
        : 'W011 生成脚本的 5 处旧叙述已清零，字段由权威常量与 src/realtime.js 实际状态派生；I03/I04 关闭，I05 保持 Web 拆分适配开放。',
    },
    {
      id: 'RF-W021-R02',
      area: 'gameplay-teleport-integration-migration',
      status: gameplayAudit.migrated
        ? 'closed-old-policy-and-inflight-migrated'
        : 'open-gameplay-test-migration',
      detail: gameplayAudit.migrated
        ? 'gameplay-teleport-integration.test.js 已在 d9dd251 迁移旧票券/计时冷却/在途锁口径并实测 4/4 通过；safepoint 与 499↔410 边界触发由 W020 专项测试覆盖。'
        : 'gameplay-teleport-integration.test.js 的旧票券/计时冷却/在途锁迁移证据不完整。',
    },
    {
      id: 'RF-W021-R03',
      area: 'w019-overall-map-fidelity',
      status: 'open-map-residuals',
      detail:
        'W019 仍保持 overallFidelityPassed=false；本轮只迁移票券、冷却、组合区与 PNG 摘要口径，地图/水体/地形/场景残余仍开放。',
    },
    {
      id: 'RF-W021-R04',
      area: 'w020-online-transaction',
      status: 'open',
      detail:
        '跨进程在线超时/重试、票券 SQL 最终写回脉冲、DEF1/DEF2 缺陷写回与 C4 顶部状态门控仍为 W020 开放残余。',
    },
  ];
}

export function buildMapQaMigrationContract({
  worldReport,
  mapAudit,
} = {}) {
  const selectedWorldReport = worldReport ?? buildWorldIntegrityReport();
  const selectedMapAudit = mapAudit
    ?? buildMapFidelityAudit({ worldReport: selectedWorldReport });
  const mapVerification = verifyMapFidelityArtifacts({
    audit: selectedMapAudit,
  });
  const serializedWorld = serializeWorldIntegrityReport(selectedWorldReport);
  const markdownWorld = renderWorldIntegrityMarkdown(selectedWorldReport);
  const storedWorldJson = fs.readFileSync(WORLD_QA_JSON_PATH, 'utf8');
  const storedWorldMarkdown = fs.readFileSync(WORLD_QA_MARKDOWN_PATH, 'utf8');
  const packageJson = JSON.parse(readRepoText('gayax-web/package.json'));
  const authority = getZoneAnomalyAuthority();
  const network = getTravelNetwork();
  const ticketDirections = combineTicketDirections(network);
  const port499World = WORLDS.get('499');
  const port410World = WORLDS.get('410');
  const portal499 = port499World.portals.find(
    (portal) => portal.destinationZoneId === '410',
  );
  const portal410 = port410World.portals.find(
    (portal) => portal.destinationZoneId === '499',
  );
  assert.ok(portal499 && portal410);

  const w019Source = readRepoText(
    'gayax-web/scripts/verify-rf-w019-map-fidelity.mjs',
  );
  const w011Source = readRepoText(
    'gayax-web/scripts/zone-world-integrity-qa.mjs',
  );
  const w016TestSource = readRepoText(
    'gayax-web/test/rf-w016-zone-authority-model.test.js',
  );
  const w011TestSource = readRepoText(
    'gayax-web/test/zone-world-integrity-qa.test.js',
  );
  const gameplayTestSource = readRepoText(
    'gayax-web/test/gameplay-teleport-integration.test.js',
  );
  const gameplayAudit = auditGameplayTeleportTest(gameplayTestSource);
  const realtimeSource = readRepoText('gayax-web/src/realtime.js');
  const ticketEdge = network.edges.find((edge) => edge.id === '199<->599');
  assert.ok(ticketEdge);
  const w011Policy = selectedWorldReport.portals.runtimePolicies;
  const w011Issues = Object.fromEntries(
    selectedWorldReport.issues
      .filter((issue) => (
        ['W011-I03', 'W011-I04', 'W011-I05'].includes(issue.id)
      ))
      .map((issue) => [issue.id, issue]),
  );
  const w019Tickets = selectedMapAudit.sections.tickets;
  const w019Gates = selectedMapAudit.sections.gates;
  const w019Png =
    selectedMapAudit.sections.anomalies.base410DdsPngPath
      .liveFileValidation.png;
  const staleNarrative = detectW011StaleNarrative(selectedWorldReport);
  const residuals = buildResiduals(selectedWorldReport, gameplayAudit);

  const assertions = [];
  recordCheck(assertions, {
    id: 'W021-A01',
    area: 'source-evidence',
    description: 'E89/E116/W014/W020 原版与上一轮证据文件全部可读',
    actual: SOURCE_EVIDENCE.map((entry) => (
      fs.existsSync(path.join(repoRoot, entry.path))
    )),
    expected: SOURCE_EVIDENCE.map(() => true),
  });
  recordCheck(assertions, {
    id: 'W021-A02',
    area: 'ticket-contract',
    description: '票券策略与实现来源等于 W020 权威值',
    actual: [
      TICKET_RUNTIME_POLICY,
      TICKET_RUNTIME_SOURCE,
      network.ticketRuntimePolicy,
      ticketEdge.runtimePolicy.ticketEnforcement,
      ticketEdge.runtimePolicy.source,
    ],
    expected: [
      'server-zoning-point-enforce-and-consume-ticket-v1',
      'server-do_spawn_enter_newzone+perform_localspawn+web-handoff-adaptation',
      TICKET_RUNTIME_POLICY,
      TICKET_RUNTIME_POLICY,
      TICKET_RUNTIME_SOURCE,
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A03',
    area: 'ticket-directions',
    description: '199↔599 的 ZPID、物品、type 与强制消耗策略保持精确',
    actual: ticketDirections,
    expected: [
      {
        directionId: '199->599',
        zpid: 112,
        needItemId: 2031,
        needItemType: 2,
        runtimePolicy: TICKET_RUNTIME_POLICY,
      },
      {
        directionId: '599->199',
        zpid: 111,
        needItemId: 2030,
        needItemType: 2,
        runtimePolicy: TICKET_RUNTIME_POLICY,
      },
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A04',
    area: 'w019-ticket-evidence',
    description: 'W019 票券证据已切换到强制消耗、无计时冷却与在途锁',
    actual: [
      w019Tickets.policy,
      w019Tickets.source,
      w019Tickets.ticketDirections.map((entry) => entry.runtimePolicy),
      w019Tickets.cooldown.webObservedMilliseconds,
      w019Tickets.cooldown.inFlightLock,
      w019Tickets.cooldown.inFlightErrorCode,
      w019Tickets.cooldown.timedCooldownPresent,
    ],
    expected: [
      TICKET_RUNTIME_POLICY,
      TICKET_RUNTIME_SOURCE,
      [TICKET_RUNTIME_POLICY, TICKET_RUNTIME_POLICY],
      null,
      'connection.translocate',
      'TRAVEL_IN_FLIGHT',
      false,
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A05',
    area: 'w019-combined-zone',
    description: 'W019 499↔410 组合区为 499 单盒与 410 四向 18 单位出口带',
    actual: [
      COMBINED_ZONE_EXIT_BAND,
      WORLD_COMBINED_ZONE_EXIT_BAND,
      COMBINED_ZONE_EXIT_BAND_SOURCE,
      w019Gates.bandWorldUnits,
      w019Gates.bandSource,
      w019Gates.from499To410.triggerBoxes,
      w019Gates.from410To499.triggerBoxes,
      portal499.combinedZoneBoundaryExit,
      portal499.combinedZoneExitBand,
      portal410.combinedZoneBoundaryExit,
      portal410.combinedZoneExitBand,
      portal410.combinedZoneExitBandSource,
    ],
    expected: [
      18,
      18,
      'web-adaptation-character-radius',
      18,
      'web-adaptation-character-radius',
      [{
        min: { x: 10000, y: 12000 },
        max: { x: 15000, y: 17000 },
      }],
      expectedCombinedBoxes(18),
      false,
      null,
      true,
      18,
      COMBINED_ZONE_EXIT_BAND_SOURCE,
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A06',
    area: 'base410-digest',
    description: 'base410 PNG 权威摘要与磁盘文件均为完整 64 位',
    actual: [
      authority.base410DdsPngPath.png.sha256,
      authority.base410DdsPngPath.png.sha256.length,
      w019Png.sha256,
      w019Png.authoritySha256Length,
      w019Png.authoritySha256WellFormed,
      w019Png.matchesAuthority,
    ],
    expected: [
      BASE410_PNG_SHA256_64,
      64,
      BASE410_PNG_SHA256_64,
      64,
      true,
      true,
    ],
  });
  const w019Residuals = Object.fromEntries(
    selectedMapAudit.residualLedger.map((entry) => [entry.id, entry]),
  );
  const w019Assertions = Object.fromEntries(
    selectedMapAudit.assertions.map((entry) => [entry.id, entry]),
  );
  recordCheck(assertions, {
    id: 'W021-A07',
    area: 'w019-ledger',
    description: 'W019 残余与 A18/A19/A21 摘要更新到新口径',
    actual: [
      w019Residuals['W019-R09'].status,
      w019Residuals['W019-R10'].status,
      w019Residuals['W019-R14'].status,
      w019Assertions['W019-A18'].summary.includes('connection.translocate'),
      w019Assertions['W019-A19'].summary.includes(
        '18-unit (character-radius)',
      ),
      w019Assertions['W019-A21'].summary.includes('64 characters'),
    ],
    expected: [
      'runtime-contract-aligned-online-residual',
      'web-adaptation-character-radius',
      'read-only-dds-cutover-pending',
      true,
      true,
      true,
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A08',
    area: 'w019-readback',
    description: 'W019 exact-set 产物与当前输入逐字节读回一致',
    actual: [
      mapVerification.status,
      mapVerification.filesChecked,
      mapVerification.assertions,
      mapVerification.residualCount,
    ],
    expected: ['verified', 3, 24, 22],
  });
  recordCheck(assertions, {
    id: 'W021-A09',
    area: 'w011-numeric-ticket',
    description: 'W011 票券与冷却字段由权威策略和运行态源码观测驱动',
    actual: [
      w011Policy.ticketRuntimePolicy,
      w011Policy.ticketRuntimeSource,
      w011Policy.ticketRuntimeEnforcementObserved,
      w011Policy.ticketDirections.map((entry) => entry.runtimePolicy),
      w011Policy.cooldown.webObservedMilliseconds,
      w011Policy.cooldown.timedCooldownPresent,
      w011Policy.cooldown.inFlightLock,
      w011Policy.cooldown.inFlightErrorCode,
    ],
    expected: [
      TICKET_RUNTIME_POLICY,
      TICKET_RUNTIME_SOURCE,
      true,
      [TICKET_RUNTIME_POLICY, TICKET_RUNTIME_POLICY],
      null,
      false,
      'connection.translocate',
      'TRAVEL_IN_FLIGHT',
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A10',
    area: 'w011-numeric-combined',
    description: 'W011 组合区字段消费 18 单位权威来源并保留 1/4 盒数量',
    actual: [
      w011Policy.combinedZone499410.bandWorldUnits,
      w011Policy.combinedZone499410.bandSource,
      w011Policy.combinedZone499410.evidenceLevel,
      w011Policy.combinedZone499410.portalTriggerBoxCountsByZone,
    ],
    expected: [
      18,
      COMBINED_ZONE_EXIT_BAND_SOURCE,
      'B-web-adaptation',
      { 499: [1], 410: [4] },
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A11',
    area: 'w011-readback',
    description: '刷新后的 W011 JSON 与 Markdown 和实时重算逐字节一致',
    actual: [
      storedWorldJson === serializedWorld,
      storedWorldMarkdown === markdownWorld,
    ],
    expected: [true, true],
  });
  recordCheck(assertions, {
    id: 'W021-A12',
    area: 'w016-regression',
    description: 'W016 测试改用 64 位摘要且 live 模型与磁盘一致',
    actual: [
      w016TestSource.includes(BASE410_PNG_SHA256_63),
      w016TestSource.includes(BASE410_PNG_SHA256_64),
      authority.base410DdsPngPath.png.sha256 === BASE410_PNG_SHA256_64,
    ],
    expected: [false, true, true],
  });
  recordCheck(assertions, {
    id: 'W021-A13',
    area: 'w019-source-guard',
    description: 'W019 校验器不再保留旧策略、旧冷却或旧出口带断言',
    actual: [
      w019Source.includes(TICKET_RUNTIME_POLICY),
      w019Source.includes('timedCooldownPresent: false'),
      w019Source.includes(
        'web-replica-temporary-allow-without-enforcing-or-consuming',
      ),
      w019Source.includes('assert.equal(cooldownMilliseconds, 1500)'),
      w019Source.includes('assert.equal(COMBINED_ZONE_EXIT_BAND, 220)'),
      w019Source.includes('assert.equal(pngAuthorityHashMatches, false)'),
    ],
    expected: [true, true, false, false, false, false],
  });
  recordCheck(assertions, {
    id: 'W021-A14',
    area: 'w011-test-guard',
    description: 'W011 测试覆盖权威常量、源码观测、状态迁移与无旧叙述守卫',
    actual: [
      w011TestSource.includes('TICKET_RUNTIME_POLICY'),
      w011TestSource.includes('TICKET_RUNTIME_SOURCE'),
      w011TestSource.includes('COMBINED_ZONE_EXIT_BAND'),
      w011TestSource.includes('COMBINED_ZONE_EXIT_BAND_SOURCE'),
      w011TestSource.includes('TRAVEL_IN_FLIGHT'),
      w011TestSource.includes('evaluateTravelTicket('),
      w011TestSource.includes('B-runtime-source-audited'),
      w011TestSource.includes('closed-runtime-policy-aligned'),
      w011TestSource.includes('closed-no-timed-cooldown'),
      w011TestSource.includes('open-web-adaptation'),
      /webObservedMilliseconds,\s*1500/u.test(w011TestSource),
      /bandWorldUnits,\s*220/u.test(w011TestSource),
      /four 220-unit/u.test(w011TestSource),
    ],
    expected: [
      true, true, true, true, true, true, true, true, true, true,
      false, false, true,
    ],
  });
  const lockIndex = realtimeSource.indexOf(
    'connection.translocate !== null',
  );
  const persistIndex = realtimeSource.indexOf(
    'if (!this.persistConnection(connection))',
  );
  const consumeIndex = realtimeSource.indexOf(
    'this.db.consumeInventoryItem(',
  );
  const teleportIndex = realtimeSource.indexOf(
    'this.db.teleportCharacter(',
  );
  recordCheck(assertions, {
    id: 'W021-A15',
    area: 'runtime-source',
    description: '运行态无计时冷却，使用 translocate 锁并按持久化→扣票→handoff 排序',
    actual: [
      realtimeSource.includes('lastTravelAt'),
      realtimeSource.includes('TRAVEL_COOLDOWN'),
      lockIndex >= 0,
      realtimeSource.includes('TRAVEL_IN_FLIGHT'),
      realtimeSource.includes('connection.translocate = {'),
      realtimeSource.includes('connection.translocate = null;'),
      persistIndex >= 0
        && consumeIndex > persistIndex
        && teleportIndex > consumeIndex,
    ],
    expected: [false, false, true, true, true, true, true],
  });
  recordCheck(assertions, {
    id: 'W021-A16',
    area: 'baseline',
    description: 'W019 基线版本与当前 package.json 一致',
    actual: [
      selectedMapAudit.baseline.head,
      selectedMapAudit.baseline.version,
      packageJson.version,
    ],
    expected: ['d9c2e12', '0.4.0', '0.4.0'],
  });
  recordCheck(assertions, {
    id: 'W021-A17',
    area: 'honesty-boundary',
    description: '迁移不宣称地图整体 1:1 完成，W019 仍保留 22 项残余',
    actual: [
      selectedMapAudit.overallFidelityPassed,
      selectedMapAudit.assertions.length,
      selectedMapAudit.assertions.every((entry) => entry.passed),
      selectedMapAudit.residualLedger.length,
    ],
    expected: [false, 24, true, 22],
  });
  recordCheck(assertions, {
    id: 'W021-A18',
    area: 'combined-zone-runtime-policy',
    description: '499↔410 门户元数据显式标记入口盒与 character-radius 出口带',
    actual: [
      portal499.routeRuntimePolicy.transition,
      portal410.routeRuntimePolicy.transition,
      portal499.triggerBoxExitBandSource,
      portal410.triggerBoxExitBandSource,
    ],
    expected: [
      'web-adaptation-combined-zone-membership-gate-v1',
      'web-adaptation-combined-zone-membership-gate-v1',
      null,
      'web-adaptation-character-radius',
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A19',
    area: 'w011-prose-and-issue-state',
    description: 'W011 旧叙述清零，I03/I04 关闭且 I05 保持 Web 拆分适配开放',
    actual: [
      staleNarrative,
      w011Policy.evidenceLevel,
      w011Policy.cooldown.divergence,
      w011Policy.combinedZone499410.note.includes(
        `four ${COMBINED_ZONE_EXIT_BAND}-unit (${COMBINED_ZONE_EXIT_BAND_SOURCE}) exit bands`,
      ),
      w011Issues['W011-I03'].status,
      w011Issues['W011-I04'].status,
      w011Issues['W011-I05'].status,
      selectedWorldReport.summary.openIssueCount,
      w011Issues['W011-I03'].evidence.includes(TICKET_RUNTIME_SOURCE),
      w011Issues['W011-I04'].evidence.includes('connection.translocate'),
      w011Issues['W011-I05'].evidence.includes(
        `${COMBINED_ZONE_EXIT_BAND}-unit (${COMBINED_ZONE_EXIT_BAND_SOURCE})`,
      ),
    ],
    expected: [
      [],
      'B-runtime-source-audited',
      'none: timed cooldown removed; translocate in-flight lock enforced',
      true,
      'closed-runtime-policy-aligned',
      'closed-no-timed-cooldown',
      'open-web-adaptation',
      14,
      true,
      true,
      true,
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A20',
    area: 'w011-evidence-grades',
    description: 'W011 B/D 证据分级移除旧政策缺口并保留 220 接缝语境',
    actual: [
      selectedWorldReport.evidenceGrades.B.includes(
        'base-map mosaic and 220-unit seam blend',
      ),
      selectedWorldReport.evidenceGrades.B.includes(
        '18-unit character-radius Web membership adaptation for split 499/410 worlds',
      ),
      selectedWorldReport.evidenceGrades.B.some((entry) => (
        entry === 'combined 499/410 membership gate approximation'
      )),
      selectedWorldReport.evidenceGrades.D.some((entry) => (
        entry === 'ticket enforcement/consumption and timed cooldown policy'
      )),
      selectedWorldReport.evidenceGrades.D.includes(
        'cross-process travel retry/timeout and browser end-to-end acceptance',
      ),
    ],
    expected: [true, true, false, false, true],
  });
  recordCheck(assertions, {
    id: 'W021-A21',
    area: 'gameplay-teleport-test-migration',
    description: 'gameplay-teleport-integration 测试已迁移票券、在途锁与无计时冷却证据',
    actual: [
      gameplayAudit.importsTicketRuntimePolicy,
      gameplayAudit.assertsTicketRuntimePolicy,
      gameplayAudit.assertsMissingTicket,
      gameplayAudit.assertsInFlightLock,
      gameplayAudit.observesTranslocateLock,
      gameplayAudit.oldTimedCooldownRemoved,
      gameplayAudit.oldTemporaryPolicyRemoved,
      gameplayAudit.noTimedCooldownCaseTitle,
      gameplayAudit.migrated,
    ],
    expected: [
      true, true, true, true, true, true, true, true, true,
    ],
  });
  recordCheck(assertions, {
    id: 'W021-A22',
    area: 'w011-source-derivation',
    description: 'W011 由运行态源码派生票券、冷却与在途锁状态而非只改文案',
    actual: [
      w011Source.includes('ticketRuntimeEnforcementObserved'),
      w011Source.includes('hasTimedCooldown'),
      w011Source.includes('hasTranslocateLock'),
      w011Source.includes('hasTicketEnforcement'),
      w011Source.includes('COMBINED_ZONE_EXIT_BAND_SOURCE'),
      w011Source.includes('TICKET_RUNTIME_SOURCE'),
    ],
    expected: [true, true, true, true, true, true],
  });
  recordCheck(assertions, {
    id: 'W021-A23',
    area: 'residual-ledger',
    description: 'R01/R02 收口，R03 地图残余与 R04 在线事务残余继续开放',
    actual: [
      residuals.find((entry) => entry.id === 'RF-W021-R01').status,
      residuals.find((entry) => entry.id === 'RF-W021-R02').status,
      residuals.find((entry) => entry.id === 'RF-W021-R03').status,
      residuals.find((entry) => entry.id === 'RF-W021-R04').status,
    ],
    expected: [
      'closed',
      'closed-old-policy-and-inflight-migrated',
      'open-map-residuals',
      'open',
    ],
  });

  const passedAssertions = assertions.filter((entry) => entry.passed).length;
  const failedAssertions = assertions.length - passedAssertions;
  const migrationMatrix = [
    {
      area: 'base410-png-sha256',
      oldPolicy: '63-character stored PNG digest mismatched live file',
      newPolicy: 'full 64-character digest matches live base410.png',
      evidence: [
        'src/map-zone-authority.js',
        'test/rf-w016-zone-authority-model.test.js',
        'scripts/verify-rf-w019-map-fidelity.mjs',
      ],
      status: 'migrated',
    },
    {
      area: 'ticket-policy',
      oldPolicy: 'allow without enforcing or consuming',
      newPolicy: TICKET_RUNTIME_POLICY,
      evidence: [
        'src/travel-network.js',
        'src/realtime.js',
        'scripts/verify-rf-w019-map-fidelity.mjs',
        'scripts/zone-world-integrity-qa.mjs',
        'test/zone-world-integrity-qa.test.js',
      ],
      status: 'migrated',
    },
    {
      area: 'travel-cooldown',
      oldPolicy: '1500ms lastTravelAt / TRAVEL_COOLDOWN',
      newPolicy:
        'no timed cooldown; connection.translocate in-flight lock + TRAVEL_IN_FLIGHT',
      evidence: [
        'src/realtime.js',
        'scripts/zone-world-integrity-qa.mjs',
        'test/gameplay-teleport-integration.test.js',
      ],
      status: 'migrated',
    },
    {
      area: 'combined-zone-499-410',
      oldPolicy: 'one 499 box + four 220-unit 410 exit bands',
      newPolicy:
        'one 499 membership box + four 18-unit character-radius 410 exit bands',
      evidence: [
        'src/travel-network.js',
        'src/worlds.js',
        'src/realtime.js',
        'scripts/zone-world-integrity-qa.mjs',
      ],
      status: 'migrated',
    },
  ];
  const staleResidual = residuals.find(
    (entry) => entry.id === 'RF-W021-R01',
  );
  const document = {
    schema: MAP_QA_MIGRATION_SCHEMA,
    task: MAP_QA_MIGRATION_TASK,
    issue: MAP_QA_MIGRATION_ISSUE,
    generatedAt: MAP_QA_MIGRATION_TIMESTAMP,
    status: MAP_QA_MIGRATION_STATUS,
    boundary: MAP_QA_MIGRATION_BOUNDARY,
    sourceEvidence: SOURCE_EVIDENCE.map((entry) => ({ ...entry })),
    inputs: collectInputs(),
    summary: {
      assertions: assertions.length,
      passedAssertions,
      failedAssertions,
      migratedOwnedQaFiles: 4,
      openResidualCount: residuals.filter(
        (entry) => !entry.status.startsWith('closed'),
      ).length,
      w019FidelityPassed: selectedMapAudit.overallFidelityPassed,
      w019ResidualCount: selectedMapAudit.residualLedger.length,
      w011OpenIssueCount: selectedWorldReport.summary.openIssueCount,
      w011StaleNarrativeSurfaceCount: staleNarrative.length,
      w011StaleNarrativeIssueCount: staleNarrative.filter((entry) => (
        entry.startsWith('issues.')
      )).length,
      base410PngSha256: authority.base410DdsPngPath.png.sha256,
      ticketRuntimePolicy: TICKET_RUNTIME_POLICY,
      timedCooldownMilliseconds:
        w011Policy.cooldown.webObservedMilliseconds,
      combinedZoneExitBand: COMBINED_ZONE_EXIT_BAND,
    },
    migrationMatrix,
    contract: {
      ticket: {
        runtimePolicy: TICKET_RUNTIME_POLICY,
        runtimeSource: TICKET_RUNTIME_SOURCE,
        directions: ticketDirections.map((entry) => ({ ...entry })),
        cooldown: {
          webObservedMilliseconds:
            w011Policy.cooldown.webObservedMilliseconds,
          inFlightLock: w019Tickets.cooldown.inFlightLock,
          inFlightErrorCode: w019Tickets.cooldown.inFlightErrorCode,
          timedCooldownPresent: w019Tickets.cooldown.timedCooldownPresent,
        },
      },
      combinedZone: {
        exitBand: COMBINED_ZONE_EXIT_BAND,
        exitBandSource: COMBINED_ZONE_EXIT_BAND_SOURCE,
        from499To410: structuredClone(w019Gates.from499To410),
        from410To499: structuredClone(w019Gates.from410To499),
      },
      base410: {
        pngPath: 'imports/gayax-client/map/base410.png',
        authoritySha256: authority.base410DdsPngPath.png.sha256,
        authoritySha256Length: authority.base410DdsPngPath.png.sha256.length,
        liveSha256: w019Png.sha256,
        liveMatchesAuthority: w019Png.matchesAuthority,
      },
      w019: {
        verification: {
          status: mapVerification.status,
          filesChecked: mapVerification.filesChecked,
          assertions: mapVerification.assertions,
          residualCount: mapVerification.residualCount,
          manifestSha256: mapVerification.manifestSha256,
        },
        baseline: { ...selectedMapAudit.baseline },
        overallFidelityPassed: selectedMapAudit.overallFidelityPassed,
      },
      w011: {
        artifactReadbackExact:
          storedWorldJson === serializedWorld
          && storedWorldMarkdown === markdownWorld,
        ticketRuntimePolicy: w011Policy.ticketRuntimePolicy,
        ticketRuntimeSource: w011Policy.ticketRuntimeSource,
        ticketRuntimeEnforcementObserved:
          w011Policy.ticketRuntimeEnforcementObserved,
        cooldownMilliseconds:
          w011Policy.cooldown.webObservedMilliseconds,
        timedCooldownPresent:
          w011Policy.cooldown.timedCooldownPresent,
        inFlightLock: w011Policy.cooldown.inFlightLock,
        inFlightErrorCode: w011Policy.cooldown.inFlightErrorCode,
        combinedZoneExitBand:
          w011Policy.combinedZone499410.bandWorldUnits,
        combinedZoneExitBandSource:
          w011Policy.combinedZone499410.bandSource,
        issueStatuses: {
          'W011-I03': w011Issues['W011-I03'].status,
          'W011-I04': w011Issues['W011-I04'].status,
          'W011-I05': w011Issues['W011-I05'].status,
        },
        gameplayTeleportTestMigrated: gameplayAudit.migrated,
        staleNarrativeSurfaces: [...staleNarrative],
      },
    },
    assertions,
    residuals,
  };
  assert.ok(
    passedAssertions === assertions.length,
    `failed RF-W021 assertions: ${assertions
      .filter((entry) => !entry.passed)
      .map((entry) => entry.id)
      .join(', ')}`,
  );
  assert.equal(staleResidual?.status, 'closed');
  return document;
}

function markdownCell(value) {
  return String(value ?? '')
    .replaceAll('|', '\\|')
    .replaceAll(/\r?\n/gu, ' ');
}

function markdownTable(headers, rows) {
  return [
    `| ${headers.map(markdownCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(markdownCell).join(' | ')} |`),
  ].join('\n');
}

export function renderMapQaMigrationMarkdown(contract) {
  const lines = [];
  const cooldown = contract.contract.ticket.cooldown;
  const cooldownLabel = cooldown.timedCooldownPresent
    ? `${cooldown.webObservedMilliseconds ?? 'unknown'} ms`
    : 'none';
  lines.push('# RF-W021 地图 QA 旧口径迁移合同');
  lines.push('');
  lines.push('> [!summary]');
  lines.push(
    `> 本文件由 \`scripts/verify-rf-w021-map-qa-migration.mjs\` 实时生成；`
      + `${contract.summary.passedAssertions}/${contract.summary.assertions}`
      + ` 项断言通过。${contract.summary.migratedOwnedQaFiles} 份所有权内 QA 已迁移到 W020 运行态口径，`
      + `W011 旧叙述剩余 ${contract.summary.w011StaleNarrativeSurfaceCount} 处，`
      + `开放残余 ${contract.summary.openResidualCount} 项。`,
  );
  lines.push('');
  lines.push('## 原版定位');
  lines.push('');
  lines.push(markdownTable(
    ['证据', '定位', '消费范围'],
    contract.sourceEvidence.map((entry) => [
      entry.id,
      entry.path,
      entry.scope,
    ]),
  ));
  lines.push('');
  lines.push('## 差异矩阵');
  lines.push('');
  lines.push(markdownTable(
    ['范围', '旧口径', '新口径', '状态'],
    contract.migrationMatrix.map((entry) => [
      entry.area,
      entry.oldPolicy,
      entry.newPolicy,
      entry.status,
    ]),
  ));
  lines.push('');
  lines.push('## 冻结口径');
  lines.push('');
  lines.push(
    `- 票券：策略 \`${contract.contract.ticket.runtimePolicy}\`，来源 \`${contract.contract.ticket.runtimeSource}\`。`,
  );
  lines.push(
    `- 199→599：ZPID \`${contract.contract.ticket.directions[0].zpid}\`、物品 \`${contract.contract.ticket.directions[0].needItemId}\`、type \`${contract.contract.ticket.directions[0].needItemType}\`；599→199：ZPID \`${contract.contract.ticket.directions[1].zpid}\`、物品 \`${contract.contract.ticket.directions[1].needItemId}\`、type \`${contract.contract.ticket.directions[1].needItemType}\`。`,
  );
  lines.push(
    `- 在途互斥：\`${cooldown.inFlightLock}\` / \`${cooldown.inFlightErrorCode}\`；计时冷却 \`${cooldownLabel}\`。`,
  );
  lines.push(
    `- 组合区：Web 世界拆分适配，499→410 单成员盒；410→499 四向 \`${contract.contract.combinedZone.exitBand}\` 单位出口带，来源 \`${contract.contract.combinedZone.exitBandSource}\`。`,
  );
  lines.push(
    `- W011 问题状态：I03=\`${contract.contract.w011.issueStatuses['W011-I03']}\`；I04=\`${contract.contract.w011.issueStatuses['W011-I04']}\`；I05=\`${contract.contract.w011.issueStatuses['W011-I05']}\`。`,
  );
  lines.push(
    `- base410：PNG SHA-256 \`${contract.contract.base410.authoritySha256}\`（${contract.contract.base410.authoritySha256Length} 位），live 匹配 = \`${contract.contract.base410.liveMatchesAuthority}\`。`,
  );
  lines.push(
    `- 诚实边界：W019 \`overallFidelityPassed=${contract.contract.w019.overallFidelityPassed}\`，仍保留 ${contract.contract.w019.verification.residualCount} 项地图残余。`,
  );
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
  ));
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
  ));
  lines.push('');
  lines.push('## 产物与校验');
  lines.push('');
  lines.push(
    '- exact-set：目录仅允许 `manifest.json`、`map-qa-migration-contract.json`、`map-qa-migration-contract.md` 三个普通文件。',
  );
  lines.push(
    '- `manifest.json` 排除自身，记录当前输入指纹与两份报告的字节数/SHA-256；`--verify` 执行实时重算和逐字节回读。',
  );
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/verify-rf-w021-map-qa-migration.mjs');
  lines.push('node scripts/verify-rf-w021-map-qa-migration.mjs --write');
  lines.push('node scripts/verify-rf-w021-map-qa-migration.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function validateContract(contract) {
  assert.equal(contract?.schema, MAP_QA_MIGRATION_SCHEMA);
  assert.equal(contract?.task, MAP_QA_MIGRATION_TASK);
  assert.equal(contract?.issue, MAP_QA_MIGRATION_ISSUE);
  assert.equal(contract?.generatedAt, MAP_QA_MIGRATION_TIMESTAMP);
  assert.equal(contract?.status, MAP_QA_MIGRATION_STATUS);
  assert.equal(contract?.boundary, MAP_QA_MIGRATION_BOUNDARY);
  assert.ok(Array.isArray(contract?.assertions));
  assert.ok(contract.assertions.length >= 23);
  assert.equal(
    contract.summary.assertions,
    contract.assertions.length,
  );
  assert.equal(contract.summary.failedAssertions, 0);
  assert.equal(contract.summary.w011StaleNarrativeSurfaceCount, 0);
  assert.equal(contract.summary.openResidualCount, 2);
  assert.equal(
    contract.assertions.every((entry) => entry.passed === true),
    true,
  );
}

export function serializeMapQaMigrationContract(contract) {
  validateContract(contract);
  return stableJson(contract);
}

function artifactManifest(contract, contractText, markdownText) {
  const contractBuffer = Buffer.from(contractText, 'utf8');
  const markdownBuffer = Buffer.from(markdownText, 'utf8');
  return {
    schema: MAP_QA_MIGRATION_MANIFEST_SCHEMA,
    task: MAP_QA_MIGRATION_TASK,
    issue: MAP_QA_MIGRATION_ISSUE,
    generatedAt: contract.generatedAt,
    status: contract.status,
    boundary: contract.boundary,
    selfExcluded: MAP_QA_MIGRATION_MANIFEST_NAME,
    expectedFiles: [...MAP_QA_MIGRATION_ARTIFACT_NAMES],
    files: {
      [MAP_QA_MIGRATION_CONTRACT_NAME]: {
        bytes: contractBuffer.length,
        sha256: sha256(contractBuffer),
      },
      [MAP_QA_MIGRATION_MARKDOWN_NAME]: {
        bytes: markdownBuffer.length,
        sha256: sha256(markdownBuffer),
      },
    },
    inputs: contract.inputs.map((entry) => ({ ...entry })),
    summary: { ...contract.summary },
  };
}

function inspectOutputDirectory(outputDirectory, { allowMissing = false } = {}) {
  let stat;
  try {
    stat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...MAP_QA_MIGRATION_ARTIFACT_NAMES],
      };
    }
    if (error?.code === 'ENOENT') {
      throw new Error(
        `output directory missing: ${outputDirectory}; run --write first`,
      );
    }
    throw error;
  }
  assert.equal(
    stat.isSymbolicLink(),
    false,
    'output directory must not be a symlink or junction',
  );
  assert.equal(stat.isDirectory(), true, 'output path must be a directory');
  const entries = fs.readdirSync(outputDirectory).sort();
  const unexpectedEntries = entries.filter(
    (name) => !MAP_QA_MIGRATION_ARTIFACT_NAMES.includes(name),
  );
  const expectedNonRegularEntries = entries.filter((name) => {
    if (!MAP_QA_MIGRATION_ARTIFACT_NAMES.includes(name)) return false;
    const entryStat = fs.lstatSync(path.join(outputDirectory, name));
    return entryStat.isSymbolicLink() || !entryStat.isFile();
  });
  const missingExpectedEntries = MAP_QA_MIGRATION_ARTIFACT_NAMES.filter(
    (name) => !entries.includes(name),
  );
  return {
    exists: true,
    entries,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

export function writeMapQaMigrationArtifacts({
  contract = buildMapQaMigrationContract(),
  outputDirectory = MAP_QA_MIGRATION_OUTPUT_DIRECTORY,
} = {}) {
  validateContract(contract);
  const before = inspectOutputDirectory(outputDirectory, {
    allowMissing: true,
  });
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
  const contractText = serializeMapQaMigrationContract(contract);
  const markdownText = renderMapQaMigrationMarkdown(contract);
  const manifest = artifactManifest(contract, contractText, markdownText);
  const manifestText = stableJson(manifest);
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(outputDirectory, MAP_QA_MIGRATION_CONTRACT_NAME),
    contractText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, MAP_QA_MIGRATION_MARKDOWN_NAME),
    markdownText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, MAP_QA_MIGRATION_MANIFEST_NAME),
    manifestText,
    'utf8',
  );
  const after = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    after.entries,
    [...MAP_QA_MIGRATION_ARTIFACT_NAMES],
    'written output set mismatch',
  );
  return {
    status: 'written',
    outputDirectory,
    manifestPath: path.join(
      outputDirectory,
      MAP_QA_MIGRATION_MANIFEST_NAME,
    ),
    manifest,
    files: Object.keys(manifest.files),
  };
}

export function verifyMapQaMigrationArtifacts({
  contract = buildMapQaMigrationContract(),
  outputDirectory = MAP_QA_MIGRATION_OUTPUT_DIRECTORY,
} = {}) {
  validateContract(contract);
  const contractExpected = serializeMapQaMigrationContract(contract);
  const markdownExpected = renderMapQaMigrationMarkdown(contract);
  const manifestExpected = artifactManifest(
    contract,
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
    [...MAP_QA_MIGRATION_ARTIFACT_NAMES],
    `expected exact output entries ${MAP_QA_MIGRATION_ARTIFACT_NAMES.join(', ')}`,
  );
  const contractBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_QA_MIGRATION_CONTRACT_NAME),
  );
  const markdownBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_QA_MIGRATION_MARKDOWN_NAME),
  );
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, MAP_QA_MIGRATION_MANIFEST_NAME),
  );
  let manifest;
  try {
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`manifest.json is not valid JSON: ${error.message}`);
  }
  assert.equal(manifest.schema, MAP_QA_MIGRATION_MANIFEST_SCHEMA);
  assert.equal(manifest.task, MAP_QA_MIGRATION_TASK);
  assert.equal(manifest.issue, MAP_QA_MIGRATION_ISSUE);
  assert.equal(manifest.generatedAt, MAP_QA_MIGRATION_TIMESTAMP);
  assert.equal(manifest.status, MAP_QA_MIGRATION_STATUS);
  assert.equal(manifest.boundary, MAP_QA_MIGRATION_BOUNDARY);
  assert.equal(manifest.selfExcluded, MAP_QA_MIGRATION_MANIFEST_NAME);
  assert.deepEqual(
    manifest.expectedFiles,
    [...MAP_QA_MIGRATION_ARTIFACT_NAMES],
  );
  const reportFileNames = [
    MAP_QA_MIGRATION_CONTRACT_NAME,
    MAP_QA_MIGRATION_MARKDOWN_NAME,
  ];
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...reportFileNames].sort(),
  );
  assert.equal(
    Object.hasOwn(manifest.files, MAP_QA_MIGRATION_MANIFEST_NAME),
    false,
  );
  const actualFiles = {
    [MAP_QA_MIGRATION_CONTRACT_NAME]: contractBuffer,
    [MAP_QA_MIGRATION_MARKDOWN_NAME]: markdownBuffer,
  };
  for (const fileName of reportFileNames) {
    assert.equal(
      manifest.files[fileName].bytes,
      actualFiles[fileName].length,
      `${fileName} byte length mismatch`,
    );
    assert.equal(
      manifest.files[fileName].sha256,
      sha256(actualFiles[fileName]),
      `${fileName} sha256 mismatch`,
    );
  }
  assert.deepEqual(
    manifest.inputs,
    assertCurrentInputs(contract),
    'manifest input fingerprints are stale',
  );
  assert.deepEqual(manifest.summary, contract.summary);
  assert.equal(
    manifestBuffer.toString('utf8'),
    manifestExpectedText,
    'manifest.json differs from live recomputation',
  );
  assert.equal(
    contractBuffer.toString('utf8'),
    contractExpected,
    'map-qa-migration-contract.json differs from live recomputation',
  );
  assert.equal(
    markdownBuffer.toString('utf8'),
    markdownExpected,
    'map-qa-migration-contract.md differs from live recomputation',
  );
  return {
    status: 'verified',
    outputDirectory,
    boundary: contract.boundary,
    filesChecked: MAP_QA_MIGRATION_ARTIFACT_NAMES.length,
    assertions: contract.assertions.length,
    residualCount: contract.residuals.length,
    manifestSha256: sha256(manifestBuffer),
    artifacts: Object.fromEntries(reportFileNames.map((fileName) => [
      fileName,
      {
        bytes: actualFiles[fileName].length,
        sha256: sha256(actualFiles[fileName]),
      },
    ])),
  };
}

function assertCurrentInputs(contract) {
  const currentInputs = collectInputs();
  assert.deepEqual(
    contract.inputs,
    currentInputs,
    'contract input fingerprints are stale',
  );
  return currentInputs;
}

export function parseMapQaMigrationCliArgs(argv = []) {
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
    'Usage: node scripts/verify-rf-w021-map-qa-migration.mjs [--write|--verify|--help]',
    '',
    '  --write   write map-qa-migration-contract.json, map-qa-migration-contract.md and manifest.json',
    '  --verify  live-recompute and byte-verify the exact three-file artifact set',
    '  --help    show this help',
    '',
    'No arguments: readback-only verification, identical to --verify.',
    `Boundary: ${MAP_QA_MIGRATION_BOUNDARY}`,
    '',
  ].join('\n');
}

export function runMapQaMigrationCli(argv = [], {
  outputDirectory = MAP_QA_MIGRATION_OUTPUT_DIRECTORY,
  contract,
  stdout = process.stdout.write.bind(process.stdout),
  stderr = process.stderr.write.bind(process.stderr),
} = {}) {
  let options;
  try {
    options = parseMapQaMigrationCliArgs(argv);
  } catch (error) {
    stderr(`${error.message}\n`);
    return { mode: 'error', exitCode: 1, error: error.message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const selectedContract = contract ?? buildMapQaMigrationContract();
    if (options.write) {
      const written = writeMapQaMigrationArtifacts({
        contract: selectedContract,
        outputDirectory,
      });
      const result = {
        mode: 'write',
        exitCode: 0,
        status: written.status,
        outputDirectory,
        boundary: selectedContract.boundary,
        assertions: selectedContract.assertions.length,
        residualCount: selectedContract.residuals.length,
        files: written.manifest.files,
      };
      stdout(`${stableJson(result, 0)}`);
      return result;
    }
    const verified = verifyMapQaMigrationArtifacts({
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
  const result = runMapQaMigrationCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
