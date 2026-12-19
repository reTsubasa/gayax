#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { buildCombatArtPlan } from '../src/combat-art.js';
import { buildCharacterInitialization } from '../src/character-init.js';
import { config } from '../src/config.js';
import { GameDatabase } from '../src/db.js';
import { getMob, getSkill } from '../src/game-data.js';
import {
  isMobHostile,
  prepareSkillCast,
  resolveE99DirectionCheck,
} from '../src/gameplay-engine.js';
import { GameHub } from '../src/realtime.js';
import {
  RF_W047_DIRECT_DEFAULT_EFFECT_IDS,
  RF_W047_DIRECT_HANDLERS,
  RF_W047_DIRECT_TABLE_RAW_SHA256,
  RF_W047_E153_EVIDENCE_SHA256,
  RF_W047_EFFECT_EVENT_TYPE,
  RF_W047_EVIDENCE_BOUNDARY,
  RF_W047_MODELED_DIRECT_EFFECT_IDS,
  RF_W047_RUNTIME_BOUNDARY,
  RF_W047_SCHEMA,
  buildRfW047FailureResult,
  classifyRfW047DirectEffect,
  planRfW047Healdmg,
  planRfW047HpDrain,
  planRfW047ManaBurn,
  planRfW047PrimaryMelee,
  planRfW047StaminaBurn,
  resolveRfW047Effect,
  resolveW047BurnHate,
  resolveW047GeneralRandom,
  resolveW047HealEventWord,
  resolveW047HpdrainLeech,
  resolveW047HpdrainSelfHeal,
  resolveW047ResistDiceRoll,
  resolveW047Resistance,
  resolveW047StandardHate,
} from '../src/rf-w047-skill-effect-runtime.js';
import { getStarterVillages } from '../src/travel-network.js';
import { canOccupy, WORLDS } from '../src/worlds.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const RF_W047_CONTRACT_SCHEMA =
  'gayax-rf-w047-skill-effect-runtime-contract-v1';
export const RF_W047_MANIFEST_SCHEMA =
  'gayax-rf-w047-skill-effect-runtime-manifest-v1';
export const RF_W047_TASK = 'RF-W047';
export const RF_W047_ISSUE = 142;
export const RF_W047_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const RF_W047_STATUS =
  'closed-subset-wired-internal-fixture-verified-residuals-open';
export const RF_W047_BOUNDARY =
  'Node-only deterministic pure-function and in-process GameHub/SQLite fixture audit; no external server, network, browser, SSH, original-runtime or client-wire observation';
export const RF_W047_CONTRACT_NAME =
  'skill-effect-runtime-contract.json';
export const RF_W047_MARKDOWN_NAME =
  'skill-effect-runtime-contract.md';
export const RF_W047_MANIFEST_NAME = 'manifest.json';
export const RF_W047_ARTIFACT_NAMES = Object.freeze([
  RF_W047_MANIFEST_NAME,
  RF_W047_CONTRACT_NAME,
  RF_W047_MARKDOWN_NAME,
]);
export const RF_W047_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'forward-rf-w047-skill-effect-runtime',
);
export const RF_W047_FIXTURE_NOW = 1_805_000_000_000;
export const RF_W047_FIXTURE_SKILL_ID = 59;
export const RF_W047_FIXTURE_ART_ID = 5841;

const E153_EVIDENCE_PATH =
  'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/evidence.json';
const E153_RESIDUALS_PATH =
  'gayax-web/output/reverse-e153-skill-effect-resource-numeric-static/residuals.json';
const E153_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-128-RR-11-E153-技能效果分派伤害治疗与HP-MP-SP资源静态闭环.md';
const E151_EVIDENCE_PATH =
  'gayax-web/output/reverse-e151-client-combat-feedback/evidence.json';
const E151_RESIDUALS_PATH =
  'gayax-web/output/reverse-e151-client-combat-feedback/residuals.json';
const E151_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-124-RR-06-RR-07-RR-16-E151-客户端战斗反馈八类下行帧解包消费静态闭环.md';
const W022_CONTRACT_PATH =
  'gayax-web/output/forward-rf-w022-skill-cast-runtime/skill-cast-runtime-contract.json';
const W022_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-88-RF-W022-技能施法生命周期、ArtID冷却与零伤害门禁.md';
const W022_VERIFIER_PATH =
  'gayax-web/scripts/verify-rf-w022-skill-cast-runtime.mjs';

const INPUT_PATHS = Object.freeze([
  'gayax-web/scripts/verify-rf-w047-skill-effect-runtime.mjs',
  'gayax-web/test/rf-w047-skill-effect-runtime-verifier.test.js',
  'gayax-web/test/rf-w047-skill-effect-runtime.test.js',
  'gayax-web/src/rf-w047-skill-effect-runtime.js',
  'gayax-web/src/gameplay-engine.js',
  'gayax-web/src/realtime.js',
  E153_EVIDENCE_PATH,
  E153_RESIDUALS_PATH,
  E153_REPORT_PATH,
  E151_EVIDENCE_PATH,
  E151_RESIDUALS_PATH,
  E151_REPORT_PATH,
  W022_CONTRACT_PATH,
  W022_REPORT_PATH,
  W022_VERIFIER_PATH,
]);

const E153_EXPECTED_OPEN_IDS = Object.freeze(
  Array.from(
    { length: 12 },
    (_, index) => `E153-R${String(index + 1).padStart(2, '0')}`,
  ),
);
const E151_EXPECTED_OPEN_IDS = Object.freeze(
  Array.from(
    { length: 10 },
    (_, index) => `E151-R${String(index + 1).padStart(2, '0')}`,
  ),
);
const W022_EXPECTED_OPEN_IDS = Object.freeze(
  Array.from(
    { length: 6 },
    (_, index) => `RF-W022-R${String(index + 1).padStart(2, '0')}`,
  ),
);

const W047_RESIDUALS = Object.freeze([
  Object.freeze({
    id: 'RF-W047-R01',
    area: 'implementation-requirement-10',
    status: 'open',
    detail:
      'E153 第 10 条要求运行态接线前补齐 E153-R01..R12；本次仅接入已闭合子集，全部 E153 残余仍为 open，不得宣称满足第 10 条或 1:1。',
  }),
  Object.freeze({
    id: 'RF-W047-R02',
    area: 'active-skill-reachability',
    status: 'open',
    detail:
      '当前真实活跃技能仍只有 Skill 59/60 的 Art effect 31；effect 1/24/25/26 仅通过内部 prepared fixture 注入，未新增技能映射。',
  }),
  Object.freeze({
    id: 'RF-W047-R03',
    area: 'client-wire-feedback',
    status: 'open',
    detail:
      'skill.effect.result 仅是连接内历史与 observer 审计事件，未接入 E151 原版下行帧解码/消费链，clientWireClaim=false。',
  }),
  Object.freeze({
    id: 'RF-W047-R04',
    area: 'hate-and-hostile-memory',
    status: 'open',
    detail:
      'manaburn/staminaburn 已计算 hate 与 hostileMemory，但未写回 mob aggro/hostile memory 运行态；当前仅作为内部事件结果字段。',
  }),
  Object.freeze({
    id: 'RF-W047-R05',
    area: 'hpdrain-tail',
    status: 'open',
    detail:
      'hpdrain 的 resistance<0 门禁、leech 与 self heal 已建模；目标伤害量仍由调用方提供，outFlag 保持未读，击退/攻城/死亡/hate 全尾链未闭合。',
  }),
  Object.freeze({
    id: 'RF-W047-R06',
    area: 'healdmg-amount',
    status: 'open',
    detail:
      'healdmg 事件字 {0x10,0x07} 与 HP 钳制已实现，但 resolvedHeal 仍由调用方提供；缺少该值即 fail-closed，完整治疗量公式未闭合。',
  }),
  Object.freeze({
    id: 'RF-W047-R07',
    area: 'primary-melee-plan-rejection',
    status: 'open',
    detail:
      '主手 effect 31 若内部审计计划拒绝，仅记录错误且不伪造成功事件；已提交的 E84/W022 伤害与资源不会回滚，缺少计划失败后的补偿协议。',
  }),
  Object.freeze({
    id: 'RF-W047-R08',
    area: 'numeric-and-rng-edges',
    status: 'open',
    detail:
      'E153-R02/R03/R08/R12 的运行时表值、x87/int32 边界、RNG 流与畸形输入未穷举；当前只覆盖 E153 公布的代表黄金与模型夹具。',
  }),
  Object.freeze({
    id: 'RF-W047-R09',
    area: 'unmodeled-effects-and-persistence',
    status: 'open',
    detail:
      '其余 34 个非默认 direct handler 与被动/增益/减益表仍未运行态闭合；跨进程幂等与磁盘失败恢复也不在本轮范围内。',
  }),
  Object.freeze({
    id: 'RF-W047-R10',
    area: 'runtime-observation-boundary',
    status: 'open',
    detail:
      '未执行原版服务端/客户端、DB 或真实网络抓包；所有验证均为 Node 纯函数与内存 SQLite/GameHub 夹具，不构成原版运行态或 1:1 证据。',
  }),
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

function readRepoText(logicalPath) {
  return fs.readFileSync(path.join(repoRoot, logicalPath), 'utf8');
}

function readRepoJson(logicalPath) {
  return JSON.parse(readRepoText(logicalPath));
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

function addAssertion(assertions, {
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
    actual: jsonValue(actual),
    expected: jsonValue(expected),
    passed: isDeepStrictEqual(jsonValue(actual), jsonValue(expected)),
  });
}

function sliceBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  if (start < 0) return '';
  const end = source.indexOf(endMarker, start + startMarker.length);
  return source.slice(start, end < 0 ? undefined : end);
}

function countOccurrences(source, marker) {
  if (!marker) return 0;
  return source.split(marker).length - 1;
}

function resolveZonedPath() {
  if (process.env.GAYAX_W047_ZONED_PATH) {
    return path.resolve(process.env.GAYAX_W047_ZONED_PATH);
  }
  return path.join(
    os.tmpdir(),
    'gayax-re',
    'server',
    'home',
    'game',
    'newworld',
    'zoned',
    'zoned',
  );
}

function extractElf32VirtualBytes(buffer, virtualAddress, size) {
  assert.equal(buffer.length >= 52, true, 'zoned ELF header is truncated');
  assert.equal(buffer.subarray(0, 4).toString('hex'), '7f454c46');
  assert.equal(buffer[4], 1, 'zoned must be ELF32');
  assert.equal(buffer[5], 1, 'zoned must be little-endian');
  const programHeaderOffset = buffer.readUInt32LE(28);
  const programHeaderEntrySize = buffer.readUInt16LE(42);
  const programHeaderCount = buffer.readUInt16LE(44);
  const endAddress = virtualAddress + size;
  for (let index = 0; index < programHeaderCount; index += 1) {
    const offset = programHeaderOffset + index * programHeaderEntrySize;
    if (offset + 20 > buffer.length) break;
    const type = buffer.readUInt32LE(offset);
    const fileOffset = buffer.readUInt32LE(offset + 4);
    const segmentAddress = buffer.readUInt32LE(offset + 8);
    const fileSize = buffer.readUInt32LE(offset + 16);
    if (
      type === 1
      && virtualAddress >= segmentAddress
      && endAddress <= segmentAddress + fileSize
    ) {
      const relative = fileOffset + (virtualAddress - segmentAddress);
      assert.equal(
        relative + size <= buffer.length,
        true,
        'direct table file span exceeds zoned bytes',
      );
      return buffer.subarray(relative, relative + size);
    }
  }
  throw new Error(
    `ELF32 PT_LOAD mapping not found for ${virtualAddress.toString(16)}`,
  );
}

function buildDispatchEvidence(assertions) {
  const evidencePath = path.join(repoRoot, E153_EVIDENCE_PATH);
  const evidenceBuffer = fs.readFileSync(evidencePath);
  const evidenceSha256 = sha256(evidenceBuffer);
  const evidence = JSON.parse(evidenceBuffer.toString('utf8'));
  const direct = evidence.staticEvidence.dispatch.direct;
  const handlers = Object.fromEntries(
    direct.rows
      .filter((row) => !row.isDefault)
      .map((row) => [row.effect, row.targetName]),
  );
  const defaultEffects = direct.defaultEffects
    .slice()
    .sort((left, right) => left - right);
  const zonedPath = resolveZonedPath();
  const zonedBuffer = fs.readFileSync(zonedPath);
  const zonedSha256 = sha256(zonedBuffer);
  const zonedIdentity = evidence.inputs.exactIdentities.find(
    (entry) => entry.id === 'zoned',
  );
  const tableAddress = Number.parseInt(direct.tableAddress, 16);
  const rawTable = extractElf32VirtualBytes(
    zonedBuffer,
    tableAddress,
    direct.rawBytes,
  );
  const rawTableSha256 = sha256(rawTable);

  addAssertion(assertions, {
    id: 'W047-A01',
    area: 'input-e153',
    description: 'E153 evidence 字节数与 SHA-256 精确匹配冻结常量',
    actual: {
      bytes: evidenceBuffer.length,
      sha256: evidenceSha256,
      constant: RF_W047_E153_EVIDENCE_SHA256,
    },
    expected: {
      bytes: 585_778,
      sha256:
        '28d44c1900ab2fb94cd419f68ab60ff1f6384e3d056b46e3cd3a4e7719949d87',
      constant:
        '28d44c1900ab2fb94cd419f68ab60ff1f6384e3d056b46e3cd3a4e7719949d87',
    },
  });
  addAssertion(assertions, {
    id: 'W047-A02',
    area: 'input-elf32',
    description: 'canonical zoned 与 E153 冻结身份一致，直接分派表原字节复算命中 SHA-256',
    actual: {
      zonedBytes: zonedBuffer.length,
      zonedSha256,
      expectedZonedBytes: zonedIdentity.bytes,
      expectedZonedSha256: zonedIdentity.sha256,
      rawBytes: rawTable.length,
      rawTableSha256,
      evidenceRawSha256: direct.rawSha256,
      evidenceActualRawSha256: direct.actualRawSha256,
      constantRawSha256: RF_W047_DIRECT_TABLE_RAW_SHA256,
    },
    expected: {
      zonedBytes: zonedIdentity.bytes,
      zonedSha256: zonedIdentity.sha256,
      expectedZonedBytes: zonedIdentity.bytes,
      expectedZonedSha256: zonedIdentity.sha256,
      rawBytes: direct.rawBytes,
      rawTableSha256: RF_W047_DIRECT_TABLE_RAW_SHA256,
      evidenceRawSha256: RF_W047_DIRECT_TABLE_RAW_SHA256,
      evidenceActualRawSha256: RF_W047_DIRECT_TABLE_RAW_SHA256,
      constantRawSha256: RF_W047_DIRECT_TABLE_RAW_SHA256,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A03',
    area: 'dispatch-direct-table',
    description: '39 个非默认 direct handler 映射逐项等于 E153 ELF 解析结果',
    actual: RF_W047_DIRECT_HANDLERS,
    expected: handlers,
  });
  addAssertion(assertions, {
    id: 'W047-A04',
    area: 'dispatch-direct-table',
    description: '111 个 direct 默认 no-op 编号集合精确等于 E153 原表',
    actual: [...RF_W047_DIRECT_DEFAULT_EFFECT_IDS]
      .sort((left, right) => left - right),
    expected: defaultEffects,
  });
  addAssertion(assertions, {
    id: 'W047-A05',
    area: 'dispatch-direct-table',
    description: 'direct 表 150 项中 39 handler + 111 默认，0 unresolved，且无交集',
    actual: {
      entries: direct.entries,
      handlers: Object.keys(RF_W047_DIRECT_HANDLERS).length,
      defaultNoops: RF_W047_DIRECT_DEFAULT_EFFECT_IDS.length,
      unresolved: direct.unresolvedCount,
      intersection: RF_W047_DIRECT_DEFAULT_EFFECT_IDS.filter(
        (effectId) => Object.hasOwn(RF_W047_DIRECT_HANDLERS, effectId),
      ),
    },
    expected: {
      entries: 150,
      handlers: 39,
      defaultNoops: 111,
      unresolved: 0,
      intersection: [],
    },
  });
  addAssertion(assertions, {
    id: 'W047-A06',
    area: 'dispatch-direct-table',
    description: '已建模子集固定为 1/24/25/26/31，其他 handler 不被自动映射',
    actual: {
      modeled: [...RF_W047_MODELED_DIRECT_EFFECT_IDS],
      classifications: [1, 24, 25, 26, 31, 2, 30, 999].map((effectId) => {
        const classification = classifyRfW047DirectEffect(effectId);
        return [
          effectId,
          classification.classification,
          classification.supported,
          classification.defaultNoop,
        ];
      }),
    },
    expected: {
      modeled: [1, 24, 25, 26, 31],
      classifications: [
        [1, 'modeled-e153-subset', true, false],
        [24, 'modeled-e153-subset', true, false],
        [25, 'modeled-e153-subset', true, false],
        [26, 'modeled-e153-subset', true, false],
        [31, 'modeled-e153-subset', true, false],
        [2, 'default-noop-c9c3', true, true],
        [30, 'unmodeled-handler', false, false],
        [999, 'unknown-effect', false, false],
      ],
    },
  });
  return {
    evidence,
    direct,
    handlers,
    defaultEffects,
    zonedSha256,
    rawTableSha256,
  };
}

function buildResidualEvidence(assertions) {
  const e153 = readRepoJson(E153_RESIDUALS_PATH);
  const e151 = readRepoJson(E151_RESIDUALS_PATH);
  const w022 = readRepoJson(W022_CONTRACT_PATH);
  const w022Ids = w022.residuals.map((entry) => entry.id);
  addAssertion(assertions, {
    id: 'W047-A07',
    area: 'residual-ledger',
    description: 'E153 12 条残余全部保持 open',
    actual: {
      openIds: e153.openIds,
      counts: e153.counts,
      allOpen: e153.allOpen,
    },
    expected: {
      openIds: E153_EXPECTED_OPEN_IDS,
      counts: { closed: 0, open: 12, total: 12 },
      allOpen: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A08',
    area: 'residual-ledger',
    description: 'E151 10 条残余全部打开且与本轮内部事件边界一致',
    actual: {
      openIds: e151.openIds,
      counts: e151.counts,
      allOpen: e151.allOpen,
    },
    expected: {
      openIds: E151_EXPECTED_OPEN_IDS,
      counts: e151.counts,
      allOpen: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A09',
    area: 'residual-ledger',
    description: 'RF-W022 六条施法链残余全部保持 open',
    actual: {
      residualIds: w022Ids,
      openCount: w022.residuals.filter((entry) => entry.status === 'open').length,
      w022OpenCount: Number(w022.summary.openResidualCount),
    },
    expected: {
      residualIds: W022_EXPECTED_OPEN_IDS,
      openCount: 6,
      w022OpenCount: 6,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A10',
    area: 'evidence-boundary',
    description: '运行证据边界保留 B-partial、无原版运行观测、无 1:1 声明与第 10 条冲突',
    actual: {
      status: RF_W047_EVIDENCE_BOUNDARY.evidenceStatus,
      originalRuntimeObserved: RF_W047_EVIDENCE_BOUNDARY.originalRuntimeObserved,
      parityClaim: RF_W047_EVIDENCE_BOUNDARY.parityClaim,
      runtimeClaim: RF_W047_EVIDENCE_BOUNDARY.runtimeClaim,
      implementationRequirement10:
        RF_W047_EVIDENCE_BOUNDARY.implementationRequirement10,
      e153Count: RF_W047_EVIDENCE_BOUNDARY.e153ResidualIds.length,
      e151Count: RF_W047_EVIDENCE_BOUNDARY.e151ResidualIds.length,
      w022Count: RF_W047_EVIDENCE_BOUNDARY.w022ResidualIds.length,
    },
    expected: {
      status: 'B-partial',
      originalRuntimeObserved: false,
      parityClaim: false,
      runtimeClaim: false,
      implementationRequirement10: 'open-until-E153-R01..R12-closed',
      e153Count: 12,
      e151Count: 10,
      w022Count: 6,
    },
  });
  return {
    e153OpenIds: e153.openIds,
    e151OpenIds: e151.openIds,
    w022OpenIds: w022Ids,
  };
}

function buildNumericAndPlannerEvidence(assertions, dispatch) {
  const model = dispatch.evidence.modelEvidence;
  const resistanceGoldens = model.resistanceGoldens.map((golden) => {
    const failure = resolveW047Resistance({
      ...golden.inputs,
      roll: 100,
      casterRollGate: 94,
    });
    const success = resolveW047Resistance({
      ...golden.inputs,
      roll: 99,
      casterRollGate: 94,
    });
    return {
      id: golden.id,
      failureMatched: isDeepStrictEqual(failure, golden.failure),
      successMatched: isDeepStrictEqual(success, golden.success),
      failureResult: failure.result,
      successResult: success.result,
      failureOutFlag: failure.outFlag,
      successOutFlag: success.outFlag,
    };
  });
  addAssertion(assertions, {
    id: 'W047-A11',
    area: 'numeric-golden',
    description: '六组 calc_general_resistance 黄金的成功/失败分支、f32 存回与截断逐字段相等',
    actual: resistanceGoldens,
    expected: model.resistanceGoldens.map((golden) => ({
      id: golden.id,
      failureMatched: true,
      successMatched: true,
      failureResult: golden.failure.result,
      successResult: golden.success.result,
      failureOutFlag: golden.failure.outFlag,
      successOutFlag: golden.success.outFlag,
    })),
  });
  const gates = [
    [94, 99],
    [94, 100],
    [95, 100],
    [-5, 1],
  ].map(([gate, roll]) => resolveW047Resistance({
    amount: 10,
    resistDice: 10,
    ddAbsValue: 10,
    resistMod: 0,
    casterSuccessBonus: 0,
    casterDamageBonusPct: 0,
    victimDamageMultiplier: 1,
    roll,
    casterRollGate: gate,
  }).success);
  addAssertion(assertions, {
    id: 'W047-A12',
    area: 'numeric-golden',
    description: 'roll 门精确保持 signed32(casterGate)+5 >= roll 的四个边界',
    actual: gates,
    expected: model.gateCases.map((entry) => entry.expected),
  });
  addAssertion(assertions, {
    id: 'W047-A13',
    area: 'numeric-golden',
    description: 'general-random 两次截断、resist dice 与 standard/burn hate 精确匹配 E153',
    actual: {
      fullMultiplier: resolveW047GeneralRandom({
        interpolated: 500,
        stat: 40,
        resistDice: 35,
        victimMultiplier: 10,
      }),
      quarterMultiplier: resolveW047GeneralRandom({
        interpolated: 500,
        stat: 40,
        resistDice: 35,
        victimMultiplier: 0.25,
      }),
      resistDiceRoll: resolveW047ResistDiceRoll({
        amount: 40,
        resistDice: 20,
      }),
      hate100: resolveW047StandardHate(100),
      hate25: resolveW047StandardHate(25),
      burnHate400: resolveW047BurnHate(400),
      burnHate50: resolveW047BurnHate(50),
    },
    expected: {
      fullMultiplier: 1390,
      quarterMultiplier: 34,
      resistDiceRoll: model.behaviorFixtures.resistDiceRoll,
      hate100: 400,
      hate25: 50,
      burnHate400: 200,
      burnHate50: 25,
    },
  });

  const manaBurn = planRfW047ManaBurn({
    atMs: 100,
    casterLevel: 100,
    interpolated: -260,
    stat: 20,
    resistDice: 35,
    victimMultiplier: 1,
    mode: 1,
    target: {
      mp: 100,
      maxMp: 120,
      hp: 50,
      maxHp: 50,
      rawKind: 4,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A14',
    area: 'planner-resource',
    description: 'manaburn 夹具：MP 100→64、notify=false、hate=200、hostileMemory=true',
    actual: {
      ok: manaBurn.ok,
      resourceAfter: manaBurn.outcome.resourceAfter,
      requestedDelta: manaBurn.outcome.requestedDelta,
      notified: manaBurn.outcome.update.notified,
      hate: manaBurn.outcome.hate,
      hostileMemory: manaBurn.outcome.hostileMemory,
      mutations: manaBurn.mutations,
      eventType: manaBurn.event.eventType,
    },
    expected: {
      ok: true,
      resourceAfter: 64,
      requestedDelta: -36,
      notified: false,
      hate: 200,
      hostileMemory: true,
      mutations: [{
        scope: 'target',
        field: 'mp',
        before: 100,
        after: 64,
      }],
      eventType: RF_W047_EFFECT_EVENT_TYPE,
    },
  });
  const staminaBurn = planRfW047StaminaBurn({
    atMs: 101,
    casterLevel: 25,
    interpolated: -500,
    stat: 4,
    resistDice: 96,
    victimMultiplier: 1,
    mode: 0,
    target: {
      sp: 30,
      maxSp: 100,
      hp: 50,
      maxHp: 50,
      rawKind: 2,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A15',
    area: 'planner-resource',
    description: 'staminaburn 夹具：SP 30→0 低钳、base2 notify=true、hate=25、无 hostileMemory',
    actual: {
      ok: staminaBurn.ok,
      resourceAfter: staminaBurn.outcome.resourceAfter,
      requestedDelta: staminaBurn.outcome.requestedDelta,
      clampedLow: staminaBurn.outcome.update.clampedLow,
      notified: staminaBurn.outcome.update.notified,
      hate: staminaBurn.outcome.hate,
      hostileMemory: staminaBurn.outcome.hostileMemory,
      mutations: staminaBurn.mutations,
    },
    expected: {
      ok: true,
      resourceAfter: 0,
      requestedDelta: -38,
      clampedLow: true,
      notified: true,
      hate: 25,
      hostileMemory: false,
      mutations: [{
        scope: 'target',
        field: 'sp',
        before: 30,
        after: 0,
      }],
    },
  });
  const hpDrain = planRfW047HpDrain({
    atMs: 102,
    casterLevel: 100,
    skillBonus: 25,
    reference: 400,
    resistanceResult: -1,
    resistanceOutFlag: 1,
    targetDamage: 50,
    caster: { hp: 950, maxHp: 1_000 },
    target: { hp: 500, maxHp: 500 },
  });
  addAssertion(assertions, {
    id: 'W047-A16',
    area: 'planner-hpdrain',
    description: 'hpdrain resistance=-1 继续：leech=99、caster 950→1000 封顶、outFlag 显式未读',
    actual: {
      ok: hpDrain.ok,
      leech: hpDrain.outcome.leech,
      selfHeal: hpDrain.outcome.selfHeal,
      outFlagRead: hpDrain.outcome.resistanceOutFlagRead,
      outFlagUnread: hpDrain.outcome.outFlagUnread,
      mutations: hpDrain.mutations,
      formulaClosed: hpDrain.extra.targetDamageFormulaClosure,
      residuals: hpDrain.extra.residuals,
      pair: [
        resolveW047HpdrainLeech({ skillBonus: 25, reference: 400 }),
        resolveW047HpdrainSelfHeal({
          currentHp: 950,
          maxHp: 1_000,
          leech: 99,
        }),
      ],
    },
    expected: {
      ok: true,
      leech: 99,
      selfHeal: 1_000,
      outFlagRead: false,
      outFlagUnread: true,
      mutations: [
        { scope: 'target', field: 'hp', before: 500, after: 450 },
        { scope: 'caster', field: 'hp', before: 950, after: 1_000 },
      ],
      formulaClosed: 'partial-caller-supplied',
      residuals: ['E153-R06', 'E153-R11'],
      pair: [99, 1_000],
    },
  });
  const hpDrainStopped = planRfW047HpDrain({
    skillBonus: 25,
    reference: 400,
    resistanceResult: 0,
    targetDamage: 50,
    caster: { hp: 950, maxHp: 1_000 },
    target: { hp: 500, maxHp: 500 },
  });
  addAssertion(assertions, {
    id: 'W047-A17',
    area: 'planner-hpdrain',
    description: 'hpdrain resistance=0 停止且不产生 mutation 或治疗',
    actual: {
      ok: hpDrainStopped.ok,
      applied: hpDrainStopped.applied,
      code: hpDrainStopped.code,
      mutations: hpDrainStopped.mutations,
      hit: hpDrainStopped.event.hit,
      stage: hpDrainStopped.event.stage,
    },
    expected: {
      ok: true,
      applied: false,
      code: 'RF_W047_HP_DRAIN_GATE_STOPPED',
      mutations: [],
      hit: false,
      stage: 'gate',
    },
  });
  const heal = planRfW047Healdmg({
    atMs: 200,
    resolvedHeal: 80,
    resistanceOutFlag: true,
    targetIsCaster: true,
    caster: { hp: 900, maxHp: 1_000 },
    target: { hp: 900, maxHp: 1_000 },
  });
  const healNoFlag = planRfW047Healdmg({
    resolvedHeal: 80,
    resistanceOutFlag: false,
    target: { hp: 900, maxHp: 1_000 },
  });
  addAssertion(assertions, {
    id: 'W047-A18',
    area: 'planner-healdmg',
    description: 'healdmg 根据 resistance outFlag 精确输出 0x10/0x07，并保持 900→980',
    actual: {
      flagWord: heal.outcome.eventWord,
      flagEventWord: heal.event.eventWord,
      noFlagWord: healNoFlag.outcome.eventWord,
      noFlagEventWord: healNoFlag.event.eventWord,
      afterHp: heal.event.casterHpAfter,
      amountFormulaClosed: heal.outcome.amountFormulaClosed,
      helper: [resolveW047HealEventWord(true), resolveW047HealEventWord(false)],
    },
    expected: {
      flagWord: 0x10,
      flagEventWord: 0x10,
      noFlagWord: 0x07,
      noFlagEventWord: 0x07,
      afterHp: 980,
      amountFormulaClosed: false,
      helper: [0x10, 0x07],
    },
  });
  const unresolvedHeal = planRfW047Healdmg({
    resistanceOutFlag: true,
    target: { hp: 900, maxHp: 1_000 },
  });
  addAssertion(assertions, {
    id: 'W047-A19',
    area: 'planner-healdmg',
    description: '缺少 resolvedHeal 时 healdmg fail-closed 且无副作用或事件',
    actual: {
      ok: unresolvedHeal.ok,
      code: unresolvedHeal.code,
      mutations: unresolvedHeal.mutations,
      event: unresolvedHeal.event,
      residual: unresolvedHeal.outcome.residual,
    },
    expected: {
      ok: false,
      code: 'RF_W047_HEAL_AMOUNT_UNRESOLVED',
      mutations: [],
      event: null,
      residual: 'E153-R11',
    },
  });

  const primary = planRfW047PrimaryMelee({
    atMs: 201,
    hit: true,
    critical: true,
    appliedDamage: 50,
    targetHpBefore: 500,
    targetHpAfter: 450,
    targetMaxHp: 500,
    caster: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 100,
      maxMp: 100,
      sp: 50,
      maxSp: 50,
    },
    castResources: {
      mpBefore: 100,
      mpCost: 11,
      mpAfter: 89,
      spBefore: 50,
      spCost: 7,
      spAfter: 43,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A20',
    area: 'planner-primary',
    description: '主手 effect 31 计划校验已提交 MP/SP 与 HP 回写后生成内部事件',
    actual: {
      ok: primary.ok,
      eventType: primary.event.eventType,
      transport: primary.event.transport,
      clientWireClaim: primary.event.clientWireClaim,
      mpAfter: primary.event.mpAfter,
      spAfter: primary.event.spAfter,
      targetHpAfter: primary.event.targetHpAfter,
      critical: primary.event.critical,
      mutations: primary.mutations,
      stateApplication: primary.extra.stateApplication,
    },
    expected: {
      ok: true,
      eventType: RF_W047_EFFECT_EVENT_TYPE,
      transport: 'internal-only',
      clientWireClaim: false,
      mpAfter: 89,
      spAfter: 43,
      targetHpAfter: 450,
      critical: true,
      mutations: [],
      stateApplication: 'already-applied-by-e84-and-w022',
    },
  });
  const primaryMismatch = planRfW047PrimaryMelee({
    hit: true,
    appliedDamage: 50,
    targetHpBefore: 500,
    targetHpAfter: 450,
    targetMaxHp: 500,
    caster: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 100,
      maxMp: 100,
      sp: 50,
      maxSp: 50,
    },
    castResources: {
      mpBefore: 100,
      mpCost: 11,
      mpAfter: 88,
      spBefore: 50,
      spCost: 7,
      spAfter: 43,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A21',
    area: 'planner-primary',
    description: '主手资源计划不一致时 fail-closed 且不产出内部事件',
    actual: {
      ok: primaryMismatch.ok,
      code: primaryMismatch.code,
      mutations: primaryMismatch.mutations,
      event: primaryMismatch.event,
    },
    expected: {
      ok: false,
      code: 'RF_W047_CAST_RESOURCE_MISMATCH',
      mutations: [],
      event: null,
    },
  });
  const noop = resolveRfW047Effect({ effectId: 2, atMs: 123 });
  const unmodeled = resolveRfW047Effect({ effectId: 30 });
  const unknown = resolveRfW047Effect({ effectId: 999 });
  addAssertion(assertions, {
    id: 'W047-A22',
    area: 'planner-dispatch-boundary',
    description: '默认 no-op 零副作用；未建模与未知 direct 效果 fail-closed 且不杜撰 handler',
    actual: {
      noop: [noop.ok, noop.applied, noop.code, noop.mutations, noop.event],
      noopHandlerInvented: noop.extra.handlerInvented,
      unmodeled: [
        unmodeled.ok,
        unmodeled.code,
        unmodeled.effect.handler,
        unmodeled.mutations,
        unmodeled.event,
      ],
      unmodeledHandlerInvented: unmodeled.outcome?.handlerInvented,
      unknown: [unknown.ok, unknown.code, unknown.mutations, unknown.event],
    },
    expected: {
      noop: [
        true,
        false,
        'RF_W047_DIRECT_DEFAULT_NOOP',
        [],
        null,
      ],
      noopHandlerInvented: false,
      unmodeled: [
        false,
        'RF_W047_EFFECT_NOT_MODELED',
        'do_direct_effect_noweaponmelee',
        [],
        null,
      ],
      unmodeledHandlerInvented: false,
      unknown: [
        false,
        'RF_W047_EFFECT_UNKNOWN',
        [],
        null,
      ],
    },
  });
  const failure = buildRfW047FailureResult({
    effectId: 30,
    code: 'MOB_NOT_FOUND',
    message: '目标怪物已不存在',
    atMs: 202,
    skillId: RF_W047_FIXTURE_SKILL_ID,
    artId: RF_W047_FIXTURE_ART_ID,
    caster: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 100,
      maxMp: 100,
      sp: 50,
      maxSp: 50,
    },
    casterAfter: {
      hp: 1_000,
      maxHp: 1_000,
      mp: 89,
      maxMp: 100,
      sp: 43,
      maxSp: 50,
    },
    target: { hp: 0, maxHp: 50 },
    castResources: {
      mpBefore: 100,
      mpCost: 11,
      mpAfter: 89,
      spBefore: 50,
      spCost: 7,
      spAfter: 43,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A23',
    area: 'planner-failure',
    description: '派发失败审计结果保留 effect 身份、失败原因、已提交资源与 handlerInvented=false',
    actual: {
      ok: failure.ok,
      applied: failure.applied,
      eventType: failure.event.eventType,
      handler: failure.event.effect.handler,
      code: failure.event.code,
      parityClaim: failure.event.evidence.parityClaim,
      failure: failure.event.extra.failure,
      handlerInvented: failure.event.extra.handlerInvented,
      castResources: failure.event.castResources,
      mutations: failure.mutations,
    },
    expected: {
      ok: false,
      applied: false,
      eventType: RF_W047_EFFECT_EVENT_TYPE,
      handler: 'do_direct_effect_noweaponmelee',
      code: 'MOB_NOT_FOUND',
      parityClaim: false,
      failure: true,
      handlerInvented: false,
      castResources: {
        mpBefore: 100,
        mpCost: 11,
        mpAfter: 89,
        spBefore: 50,
        spCost: 7,
        spAfter: 43,
      },
      mutations: [],
    },
  });
  return {
    resistanceGoldens,
    gates,
    manaBurn: {
      requestedDelta: manaBurn.outcome.requestedDelta,
      mpAfter: manaBurn.outcome.resourceAfter,
      hate: manaBurn.outcome.hate,
      hostileMemory: manaBurn.outcome.hostileMemory,
      notified: manaBurn.outcome.update.notified,
    },
    staminaBurn: {
      requestedDelta: staminaBurn.outcome.requestedDelta,
      spAfter: staminaBurn.outcome.resourceAfter,
      hate: staminaBurn.outcome.hate,
      hostileMemory: staminaBurn.outcome.hostileMemory,
      notified: staminaBurn.outcome.update.notified,
      clampedLow: staminaBurn.outcome.update.clampedLow,
    },
    hpDrain: {
      leech: hpDrain.outcome.leech,
      selfHeal: hpDrain.outcome.selfHeal,
      resistanceOutFlagRead: hpDrain.outcome.resistanceOutFlagRead,
      targetHpAfter: hpDrain.outcome.targetHpAfter,
      casterHpAfter: hpDrain.outcome.casterHpAfter,
    },
    hpDrainStopped: {
      code: hpDrainStopped.code,
      mutations: hpDrainStopped.mutations.length,
    },
    healdmg: {
      eventWord: heal.outcome.eventWord,
      afterHp: heal.event.casterHpAfter,
      amountFormulaClosed: heal.outcome.amountFormulaClosed,
    },
    defaultNoop: {
      code: noop.code,
      event: noop.event,
      mutations: noop.mutations.length,
    },
  };
}

function findPlacementNear(world, target, radius = 24) {
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const angle = (attempt / 18) * Math.PI * 2;
    for (const distance of [radius, radius + 12, radius + 24, radius + 40]) {
      const x = target.x + Math.cos(angle) * distance;
      const y = target.y + Math.sin(angle) * distance;
      if (canOccupy(world, x, y, config.characterRadius)) {
        return { x, y };
      }
    }
  }
  throw new Error(`无法为目标 ${target.id} 找到安全站位`);
}

function createProbeSocket(messages) {
  const socket = new EventEmitter();
  socket.readyState = 1;
  socket.close = () => {};
  socket.send = (raw) => {
    const message = JSON.parse(raw);
    if (message.type !== 'world.snapshot') {
      messages.push(message);
    }
  };
  return socket;
}

function createRuntimeFixture() {
  const database = new GameDatabase(':memory:');
  let hub = null;
  try {
    const user = database.registerUser({
      username: 'w47_contract_user',
      displayName: 'W047 Contract User',
      password: 'test-password-123',
    });
    const initialization = buildCharacterInitialization({
      raceId: 1,
      classId: 2,
      gender: 1,
      statAllocation: {
        STR: 30,
        DEX: 0,
        VIT: 0,
        MET: 0,
        CHA: 0,
      },
    });
    const village = getStarterVillages()[0];
    const character = database.createCharacter({
      userId: user.id,
      worldId: village.zoneId,
      name: 'W047Contract',
      color: '#65d6c4',
      spawn: village.spawn,
      maxPerWorld: 3,
      initialization,
    });
    let currentNow = RF_W047_FIXTURE_NOW;
    const messages = [];
    const observerEvents = [];
    const loggerErrors = [];
    hub = new GameHub(database, {
      logger: {
        error(...args) {
          loggerErrors.push(args.map((value) => String(value)).join(' '));
        },
      },
      worlds: WORLDS,
      now: () => currentNow,
      random: () => 0.5,
      mobAiEnabled: false,
    });
    hub.skillEffectObserver = (event) => {
      observerEvents.push(structuredClone(event));
    };
    const socket = createProbeSocket(messages);
    hub.connect(socket);
    const connection = Array.from(hub.connections).at(-1);
    assert.ok(connection, 'GameHub connection fixture must be created');
    const { ticket } = database.issueTicket({
      userId: user.id,
      characterId: character.id,
      worldId: character.worldId,
      ttlMs: 60_000,
    });
    hub.redeem(connection, ticket);
    assert.equal(connection.state, 'active');
    assert.ok(connection.entity);
    hub.handleLearnSkill(connection, {
      skillId: RF_W047_FIXTURE_SKILL_ID,
    });
    assert.ok(
      connection.entity.learnedSkills.some(
        (entry) => Number(entry.skillId) === RF_W047_FIXTURE_SKILL_ID,
      ),
    );
    const mobRuntime = hub.ensureMobRuntime(connection.runtime);
    const target = mobRuntime
      .queryNear(connection.entity.x, connection.entity.y, 650)
      .find((mob) => (
        Number(mob.hp ?? 1) > 0
        && isMobHostile(connection.character, mob.mobId)
      ));
    assert.ok(target, 'hostile target fixture must exist near starter village');
    const placement = findPlacementNear(connection.runtime.world, target);
    connection.entity.x = placement.x;
    connection.entity.y = placement.y;
    connection.entity.dirX = 0;
    connection.entity.dirY = 0;
    connection.dirX = 0;
    connection.dirY = 0;
    connection.entity.heading = resolveE99DirectionCheck({
      attacker: {
        x: placement.x,
        y: placement.y,
        heading: 0,
      },
      target: {
        x: target.x,
        y: target.y,
      },
      heading: 0,
      myDir: 1,
    }).rawDirection;
    database.saveCharacterPosition(character.id, placement.x, placement.y);

    const baseline = {
      hp: connection.entity.maxHp,
      maxHp: connection.entity.maxHp,
      mp: connection.entity.maxMp,
      maxMp: connection.entity.maxMp,
      sp: connection.entity.maxSp,
      maxSp: connection.entity.maxSp,
    };
    const clearEvents = () => {
      messages.length = 0;
      observerEvents.length = 0;
      loggerErrors.length = 0;
    };
    const resetRuntime = () => {
      connection.entity.hp = baseline.hp;
      connection.entity.maxHp = baseline.maxHp;
      connection.entity.mp = baseline.mp;
      connection.entity.maxMp = baseline.maxMp;
      connection.entity.sp = baseline.sp;
      connection.entity.maxSp = baseline.maxSp;
      connection.entity.skillCooldowns = {};
      connection.entity.dead = false;
      connection.character = {
        ...connection.character,
        hp: baseline.hp,
        maxHp: baseline.maxHp,
        mp: baseline.mp,
        maxMp: baseline.maxMp,
        sp: baseline.sp,
        maxSp: baseline.maxSp,
        skillCooldowns: {},
      };
      connection.pendingCast = null;
      connection.castPhase = null;
      connection.lastCastCleanup = null;
      connection.lastCombatActionAt = 0;
      connection.combatActionWindowStartedAt = 0;
      connection.combatActionWindowCount = 0;
      target.hp = 500;
      target.maxHp = 500;
      target.addMissTerm = 0;
      target.dead = false;
      hub.persistConnection(connection);
      clearEvents();
    };
    const findMessage = (type, predicate = null) => messages.find(
      (message) => (
        message.type === type
        && (!predicate || predicate(message))
      ),
    );
    return {
      database,
      hub,
      connection,
      target,
      mobRuntime,
      baseline,
      messages,
      observerEvents,
      loggerErrors,
      getNow: () => currentNow,
      advanceNow(milliseconds) {
        currentNow += milliseconds;
        return currentNow;
      },
      clearEvents,
      resetRuntime,
      findMessage,
      close() {
        hub?.stop();
        database.close();
      },
    };
  } catch (error) {
    hub?.stop();
    database.close();
    throw error;
  }
}

function startPendingCast(fixture, target, {
  castingTimeMs = 300,
  overrides = {},
  targetContext = 'auto',
} = {}) {
  const { hub, connection } = fixture;
  const preparedBase = prepareSkillCast({
    character: connection.character,
    attacker: {
      ...connection.entity,
      ...connection.combatStats,
      skillCooldowns: { ...connection.entity.skillCooldowns },
    },
    target: {
      ...target,
      attackable: true,
      hostile: true,
    },
    skill: getSkill(RF_W047_FIXTURE_SKILL_ID),
    learnedSkills: connection.entity.learnedSkills,
    now: fixture.getNow(),
    artId: RF_W047_FIXTURE_ART_ID,
  });
  assert.equal(preparedBase.ok, true, JSON.stringify(preparedBase));
  const prepared = {
    ...preparedBase,
    castingTimeMs,
    ...overrides,
  };
  const resolvedTargetContext = targetContext === 'auto'
    ? {
        mobRuntime: fixture.mobRuntime,
        target,
        mob: getMob(target.mobId),
      }
    : targetContext;
  const spellbookArtIds = (
    connection.character?.initialState?.spellbook?.slots ?? []
  ).flatMap((slot) => (
    Array.isArray(slot?.spellIds) ? slot.spellIds : []
  ));
  const artPlan = buildCombatArtPlan({
    skillId: RF_W047_FIXTURE_SKILL_ID,
    classId: connection.character.classId,
    skillLevel: prepared.skillLevel,
    artId: RF_W047_FIXTURE_ART_ID,
    learnedArtIds: spellbookArtIds,
  }, {
    distance: prepared.distance,
    effectKind: prepared.kind === 'heal' ? 'heal' : 'damage',
  });
  const pending = hub.createPendingSkillCast(connection, {
    prepared,
    skill: getSkill(RF_W047_FIXTURE_SKILL_ID),
    skillId: RF_W047_FIXTURE_SKILL_ID,
    targetContext: resolvedTargetContext,
    artRequest: null,
    artPlan: artPlan?.ok === true ? artPlan : null,
    startedAt: fixture.getNow(),
  });
  assert.ok(pending, 'pending skill cast fixture must be created');
  return pending;
}

function completePending(fixture, castingTimeMs = 300) {
  const completedAt = fixture.advanceNow(castingTimeMs);
  const processed = fixture.hub.processPendingSkillCasts({
    runtime: fixture.connection.runtime,
    now: completedAt,
  });
  assert.equal(processed, 1);
  return completedAt;
}

function buildRuntimeEvidence(assertions) {
  const fixture = createRuntimeFixture();
  try {
    const {
      database,
      hub,
      connection,
      target,
      mobRuntime,
    } = fixture;
    fixture.resetRuntime();

    const primaryTargetHpBefore = target.hp;
    hub.handleSkill(connection, {
      skillId: RF_W047_FIXTURE_SKILL_ID,
      targetId: target.id,
      artId: RF_W047_FIXTURE_ART_ID,
    });
    const primaryCombat = fixture.findMessage(
      'combat.event',
      (message) => message.payload.kind === 'skill',
    );
    const primaryEvent = fixture.observerEvents[0];
    const primaryPersisted = database.getCharacter(connection.character.id);
    const primaryVector = {
      hit: primaryEvent?.hit,
      damage: primaryCombat?.payload.damage,
      targetHpBefore: primaryEvent?.targetHpBefore,
      targetHpAfter: primaryEvent?.targetHpAfter,
      combatTargetHp: primaryCombat?.payload.targetHp,
      spBefore: primaryEvent?.castResources?.spBefore,
      spCost: primaryEvent?.castResources?.spCost,
      spAfter: primaryEvent?.castResources?.spAfter,
      persistedSp: primaryPersisted.sp,
      cooldownKey: primaryCombat?.payload.cooldownKey,
      nextReadyAt: primaryCombat?.payload.nextReadyAt,
      cleanupReason: connection.lastCastCleanup?.reason,
      sequence: primaryEvent?.sequence,
    };
    addAssertion(assertions, {
      id: 'W047-A24',
      area: 'runtime-primary-hit',
      description: '真实 GameHub.handleSkill effect 31 命中：HP、MP/SP、冷却、持久化与内部事件一致',
      actual: {
        combatKind: primaryCombat?.payload.kind,
        effectId: primaryEvent?.effect.effectId,
        handler: primaryEvent?.effect.handler,
        hit: primaryEvent?.hit,
        damageMatches: primaryEvent?.damage === primaryCombat?.payload.damage,
        hpMath:
          primaryEvent?.targetHpAfter
          === primaryEvent?.targetHpBefore - primaryEvent?.damage,
        combatHpMatches:
          primaryCombat?.payload.targetHp === primaryEvent?.targetHpAfter,
        targetHpBefore: primaryEvent?.targetHpBefore,
        spBefore: primaryEvent?.castResources?.spBefore,
        spAfter: primaryEvent?.castResources?.spAfter,
        spDebited: primaryCombat?.payload.spDebited,
        persistedSp: primaryPersisted.sp,
        cooldownKey: primaryCombat?.payload.cooldownKey,
        nextReadyAtMatches:
          primaryPersisted.skillCooldowns[RF_W047_FIXTURE_ART_ID]
          === primaryCombat?.payload.nextReadyAt,
        cleanupReason: connection.lastCastCleanup?.reason,
        sequence: primaryEvent?.sequence,
        eventLength: fixture.observerEvents.length,
      },
      expected: {
        combatKind: 'skill',
        effectId: 31,
        handler: 'do_direct_effect_primarymelee',
        hit: true,
        damageMatches: true,
        hpMath: true,
        combatHpMatches: true,
        targetHpBefore: primaryTargetHpBefore,
        spBefore: 40,
        spAfter: 33,
        spDebited: true,
        persistedSp: 33,
        cooldownKey: RF_W047_FIXTURE_ART_ID,
        nextReadyAtMatches: true,
        cleanupReason: 'completed',
        sequence: 1,
        eventLength: 1,
      },
    });

    fixture.resetRuntime();
    target.addMissTerm = 1_000;
    const missHpBefore = target.hp;
    hub.handleSkill(connection, {
      skillId: RF_W047_FIXTURE_SKILL_ID,
      targetId: target.id,
      artId: RF_W047_FIXTURE_ART_ID,
    });
    const missCombat = fixture.findMessage(
      'combat.event',
      (message) => message.payload.kind === 'skill',
    );
    const missEvent = fixture.observerEvents[0];
    const missVector = {
      code: missCombat?.payload.code,
      stage: missEvent?.stage,
      hit: missEvent?.hit,
      damage: missEvent?.damage,
      targetHpBefore: missEvent?.targetHpBefore,
      targetHpAfter: missEvent?.targetHpAfter,
      sequence: missEvent?.sequence,
    };
    addAssertion(assertions, {
      id: 'W047-A25',
      area: 'runtime-primary-miss',
      description: '真实 GameHub 主手未命中仍提交资源/冷却并写入零伤害内部事件',
      actual: {
        code: missCombat?.payload.code,
        hit: missEvent?.hit,
        damage: missEvent?.damage,
        stage: missEvent?.stage,
        hpUnchanged:
          missEvent?.targetHpBefore === missHpBefore
          && missEvent?.targetHpAfter === missHpBefore,
        liveHp: target.hp,
        spAfter: missEvent?.castResources?.spAfter,
        sequence: missEvent?.sequence,
        cleanupReason: connection.lastCastCleanup?.reason,
        eventLength: fixture.observerEvents.length,
      },
      expected: {
        code: 'ATTACK_MISSED',
        hit: false,
        damage: 0,
        stage: 'miss',
        hpUnchanged: true,
        liveHp: missHpBefore,
        spAfter: 33,
        sequence: 2,
        cleanupReason: 'completed',
        eventLength: 1,
      },
    });
    target.addMissTerm = 0;

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    target.mp = 100;
    target.maxMp = 120;
    target.rawKind = 4;
    startPendingCast(fixture, target, {
      castingTimeMs: 300,
      overrides: {
        effect: {
          effectId: 24,
          effectKind: 'manaburn',
          handler: 'do_direct_effect_manaburn',
        },
        artRow: { effect1: 24 },
        effectRuntime: {
          inputs: {
            casterLevel: 100,
            interpolated: -260,
            stat: 20,
            resistDice: 35,
            victimMultiplier: 1,
            mode: 1,
          },
        },
      },
    });
    const manaburnAt = completePending(fixture, 300);
    const manaburnCombat = fixture.findMessage(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === manaburnAt
      ),
    );
    const manaburnEvent = fixture.observerEvents[0];
    const manaburnMpAfter = target.mp;
    const manaburnHpAfter = target.hp;
    addAssertion(assertions, {
      id: 'W047-A26',
      area: 'runtime-manaburn',
      description: '运行链 effect 24：目标 MP 100→64，HP 不变，hate/hostileMemory/notify 与事件一致',
      actual: {
        liveMp: target.mp,
        liveHp: target.hp,
        combatEffectId: manaburnCombat?.payload.effectId,
        combatBefore: manaburnCombat?.payload.targetMpBefore,
        combatAfter: manaburnCombat?.payload.targetMpAfter,
        combatHate: manaburnCombat?.payload.hate,
        notified: manaburnCombat?.payload.notified,
        eventMp: manaburnEvent?.resources?.target?.mp,
        eventHate: manaburnEvent?.extra?.hate,
        hostileMemory: manaburnEvent?.extra?.hostileMemory,
        eventNotified: manaburnEvent?.extra?.notified,
        sequence: manaburnEvent?.sequence,
      },
      expected: {
        liveMp: 64,
        liveHp: 500,
        combatEffectId: 24,
        combatBefore: 100,
        combatAfter: 64,
        combatHate: 200,
        notified: false,
        eventMp: 64,
        eventHate: 200,
        hostileMemory: true,
        eventNotified: false,
        sequence: 3,
      },
    });

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    target.sp = 30;
    target.maxSp = 100;
    target.rawKind = 2;
    startPendingCast(fixture, target, {
      castingTimeMs: 300,
      overrides: {
        effect: {
          effectId: 25,
          effectKind: 'staminaburn',
          handler: 'do_direct_effect_staminaburn',
        },
        artRow: { effect1: 25 },
        effectRuntime: {
          inputs: {
            casterLevel: 25,
            interpolated: -500,
            stat: 4,
            resistDice: 96,
            victimMultiplier: 1,
            mode: 0,
          },
        },
      },
    });
    const staminaAt = completePending(fixture, 300);
    const staminaCombat = fixture.findMessage(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === staminaAt
      ),
    );
    const staminaEvent = fixture.observerEvents[0];
    const staminaburnSpAfter = target.sp;
    const staminaburnHpAfter = target.hp;
    addAssertion(assertions, {
      id: 'W047-A27',
      area: 'runtime-staminaburn',
      description: '运行链 effect 25：目标 SP 30→0 低钳、HP 不变、notify=true、hate=25',
      actual: {
        liveSp: target.sp,
        liveHp: target.hp,
        combatEffectId: staminaCombat?.payload.effectId,
        combatBefore: staminaCombat?.payload.targetSpBefore,
        combatAfter: staminaCombat?.payload.targetSpAfter,
        combatHate: staminaCombat?.payload.hate,
        notified: staminaCombat?.payload.notified,
        eventSp: staminaEvent?.resources?.target?.sp,
        requestedDelta: staminaEvent?.extra?.requestedDelta,
        clampedLow: staminaEvent?.extra?.clampedLow,
        hostileMemory: staminaEvent?.extra?.hostileMemory,
        sequence: staminaEvent?.sequence,
      },
      expected: {
        liveSp: 0,
        liveHp: 500,
        combatEffectId: 25,
        combatBefore: 30,
        combatAfter: 0,
        combatHate: 25,
        notified: true,
        eventSp: 0,
        requestedDelta: -38,
        clampedLow: true,
        hostileMemory: false,
        sequence: 4,
      },
    });

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    connection.entity.hp = 950;
    connection.entity.maxHp = 1_000;
    connection.character = {
      ...connection.character,
      hp: 950,
      maxHp: 1_000,
    };
    startPendingCast(fixture, target, {
      castingTimeMs: 300,
      overrides: {
        effect: {
          effectId: 26,
          effectKind: 'hpdrain',
          handler: 'do_direct_effect_hpdrain',
        },
        artRow: { effect1: 26 },
        effectRuntime: {
          inputs: {
            skillBonus: 25,
            reference: 400,
            resistanceResult: -1,
            resistanceOutFlag: 1,
            targetDamage: 50,
          },
        },
      },
    });
    const drainAt = completePending(fixture, 300);
    const drainCombat = fixture.findMessage(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === drainAt
      ),
    );
    const drainEvent = fixture.observerEvents[0];
    const drainPersisted = database.getCharacter(connection.character.id);
    const drainTargetHpAfter = target.hp;
    const drainCasterHpAfter = connection.entity.hp;
    addAssertion(assertions, {
      id: 'W047-A28',
      area: 'runtime-hpdrain',
      description: '运行链 effect 26：目标 500→450、施法者 950→1000 封顶并持久化，outFlag 未读',
      actual: {
        targetHp: target.hp,
        casterHp: connection.entity.hp,
        persistedHp: drainPersisted.hp,
        combatDamage: drainCombat?.payload.damage,
        combatHeal: drainCombat?.payload.heal,
        leech: drainEvent?.outcome?.leech,
        outFlagRead: drainEvent?.outcome?.resistanceOutFlagRead,
        outFlagUnread: drainEvent?.outcome?.outFlagUnread,
        eventTargetHp: drainEvent?.targetHpAfter,
        eventCasterHp: drainEvent?.casterHpAfter,
        sequence: drainEvent?.sequence,
      },
      expected: {
        targetHp: 450,
        casterHp: 1_000,
        persistedHp: 1_000,
        combatDamage: 50,
        combatHeal: 50,
        leech: 99,
        outFlagRead: false,
        outFlagUnread: true,
        eventTargetHp: 450,
        eventCasterHp: 1_000,
        sequence: 5,
      },
    });

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    connection.entity.hp = 950;
    connection.entity.maxHp = 1_000;
    connection.character = {
      ...connection.character,
      hp: 950,
      maxHp: 1_000,
    };
    startPendingCast(fixture, target, {
      castingTimeMs: 300,
      overrides: {
        effect: {
          effectId: 26,
          effectKind: 'hpdrain',
          handler: 'do_direct_effect_hpdrain',
        },
        artRow: { effect1: 26 },
        effectRuntime: {
          inputs: {
            skillBonus: 25,
            reference: 400,
            resistanceResult: 0,
            targetDamage: 50,
          },
        },
      },
    });
    const drainStopAt = completePending(fixture, 300);
    const drainStopCombat = fixture.findMessage(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === drainStopAt
      ),
    );
    const drainStopEvent = fixture.observerEvents[0];
    const drainStopTargetHp = target.hp;
    const drainStopCasterHp = connection.entity.hp;
    addAssertion(assertions, {
      id: 'W047-A29',
      area: 'runtime-hpdrain-stop',
      description: '运行链 effect 26 resistance=0 停止：HP 均不变、零伤害与零 mutation',
      actual: {
        targetHp: target.hp,
        casterHp: connection.entity.hp,
        combatDamage: drainStopCombat?.payload.damage,
        combatHeal: drainStopCombat?.payload.heal,
        zeroDamage: drainStopCombat?.payload.zeroDamage,
        code: drainStopEvent?.code,
        stage: drainStopEvent?.stage,
        mutations: drainStopEvent?.mutations,
        sequence: drainStopEvent?.sequence,
      },
      expected: {
        targetHp: 500,
        casterHp: 950,
        combatDamage: 0,
        combatHeal: 0,
        zeroDamage: true,
        code: 'RF_W047_HP_DRAIN_GATE_STOPPED',
        stage: 'gate',
        mutations: [],
        sequence: 6,
      },
    });

    fixture.resetRuntime();
    connection.entity.hp = 900;
    connection.entity.maxHp = 1_000;
    connection.character = {
      ...connection.character,
      hp: 900,
      maxHp: 1_000,
    };
    startPendingCast(fixture, target, {
      castingTimeMs: 300,
      targetContext: null,
      overrides: {
        kind: 'heal',
        target: null,
        hpBefore: 0,
        effect: {
          effectId: 1,
          effectKind: 'healdmg',
          handler: 'do_direct_effect_healdmg',
        },
        artRow: { effect1: 1 },
        effectRuntime: {
          inputs: {
            resolvedHeal: 80,
            resistanceOutFlag: true,
            targetIsCaster: true,
          },
        },
      },
    });
    const healAt = completePending(fixture, 300);
    const healCombat = fixture.findMessage(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === healAt
      ),
    );
    const healEvent = fixture.observerEvents[0];
    const healPersisted = database.getCharacter(connection.character.id);
    const healCasterHpAfter = connection.entity.hp;
    addAssertion(assertions, {
      id: 'W047-A30',
      area: 'runtime-healdmg',
      description: '运行链 effect 1：施法者 900→980、事件字 0x10、HP 持久化并保留公式残余',
      actual: {
        casterHp: connection.entity.hp,
        persistedHp: healPersisted.hp,
        combatHeal: healCombat?.payload.heal,
        combatTargetHp: healCombat?.payload.targetHp,
        eventWord: healEvent?.eventWord,
        amountFormulaClosed: healEvent?.outcome?.amountFormulaClosed,
        eventCasterHp: healEvent?.casterHpAfter,
        sequence: healEvent?.sequence,
      },
      expected: {
        casterHp: 980,
        persistedHp: 980,
        combatHeal: 80,
        combatTargetHp: 980,
        eventWord: 0x10,
        amountFormulaClosed: false,
        eventCasterHp: 980,
        sequence: 7,
      },
    });

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    startPendingCast(fixture, target, {
      castingTimeMs: 250,
      overrides: {
        effect: {
          effectId: 2,
          effectKind: 'unknown',
          handler: null,
        },
        artRow: { effect1: 2 },
      },
    });
    const noopAt = completePending(fixture, 250);
    const noopCombat = fixture.findMessage(
      'combat.event',
      (message) => (
        message.payload.kind === 'skill'
        && message.payload.at === noopAt
      ),
    );
    const noopPersisted = database.getCharacter(connection.character.id);
    const noopTargetHp = target.hp;
    const noopSpAfter = connection.entity.sp;
    addAssertion(assertions, {
      id: 'W047-A31',
      area: 'runtime-default-noop',
      description: '运行链 default no-op：完成扣费/冷却/清理与快照但目标不变且无内部事件',
      actual: {
        targetHp: target.hp,
        stage: noopCombat?.payload.stage,
        code: noopCombat?.payload.code,
        zeroDamage: noopCombat?.payload.zeroDamage,
        mpCost: noopCombat?.payload.mpCost,
        spBefore: noopCombat?.payload.spBefore,
        spCost: noopCombat?.payload.spCost,
        spAfter: noopCombat?.payload.spAfter,
        spDebited: noopCombat?.payload.spDebited,
        cooldownKey: noopCombat?.payload.cooldownKey,
        persistedSp: noopPersisted.sp,
        persistedCooldown:
          noopPersisted.skillCooldowns[RF_W047_FIXTURE_ART_ID],
        observerCount: fixture.observerEvents.length,
        cleanupReason: connection.lastCastCleanup?.reason,
      },
      expected: {
        targetHp: 500,
        stage: 'default-noop',
        code: 'RF_W047_DIRECT_DEFAULT_NOOP',
        zeroDamage: true,
        mpCost: 0,
        spBefore: 40,
        spCost: 7,
        spAfter: 33,
        spDebited: true,
        cooldownKey: RF_W047_FIXTURE_ART_ID,
        persistedSp: 33,
        persistedCooldown: noopCombat?.payload.nextReadyAt,
        observerCount: 0,
        cleanupReason: 'completed',
      },
    });

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    startPendingCast(fixture, target, {
      castingTimeMs: 250,
      overrides: {
        effect: {
          effectId: 30,
          effectKind: 'noweaponmelee',
          handler: 'do_direct_effect_noweaponmelee',
        },
        artRow: { effect1: 30 },
      },
    });
    const unmodeledAt = completePending(fixture, 250);
    const unmodeledError = fixture.findMessage(
      'error',
      (message) => message.payload.code === 'RF_W047_EFFECT_NOT_MODELED',
    );
    const unmodeledEvent = fixture.observerEvents[0];
    addAssertion(assertions, {
      id: 'W047-A32',
      area: 'runtime-unmodeled',
      description: '运行链未建模 effect 30：不退款、不伤害目标、保留资源/冷却与失败审计事件',
      actual: {
        errorCode: unmodeledError?.payload?.code,
        targetHp: target.hp,
        eventHandler: unmodeledEvent?.effect?.handler,
        eventCode: unmodeledEvent?.code,
        handlerInvented: unmodeledEvent?.extra?.handlerInvented,
        spAfter: connection.entity.sp,
        castSpAfter: unmodeledEvent?.castResources?.spAfter,
        cleanupReason: connection.lastCastCleanup?.reason,
        resourcesCommitted: connection.lastCastCleanup?.resourcesCommitted,
        sequence: unmodeledEvent?.sequence,
        at: unmodeledAt,
      },
      expected: {
        errorCode: 'RF_W047_EFFECT_NOT_MODELED',
        targetHp: 500,
        eventHandler: 'do_direct_effect_noweaponmelee',
        eventCode: 'RF_W047_EFFECT_NOT_MODELED',
        handlerInvented: false,
        spAfter: 33,
        castSpAfter: 33,
        cleanupReason: 'dispatch_failed',
        resourcesCommitted: true,
        sequence: 8,
        at: unmodeledAt,
      },
    });

    fixture.resetRuntime();
    target.hp = 500;
    target.maxHp = 500;
    startPendingCast(fixture, target, {
      castingTimeMs: 250,
    });
    assert.equal(mobRuntime.killEntity(target.id, fixture.getNow()), true);
    const failureAt = completePending(fixture, 250);
    const failureError = fixture.findMessage(
      'error',
      (message) => message.payload.code === 'MOB_NOT_FOUND',
    );
    const failureEvent = fixture.observerEvents[0];
    addAssertion(assertions, {
      id: 'W047-A33',
      area: 'runtime-primary-dispatch-failure',
      description: '主手 effect 31 target 消失：记录 MOB_NOT_FOUND 失败事件且不退款',
      actual: {
        errorCode: failureError?.payload?.code,
        eventEffectId: failureEvent?.effect?.effectId,
        eventHandler: failureEvent?.effect?.handler,
        eventCode: failureEvent?.code,
        failure: failureEvent?.extra?.failure,
        spBefore: failureEvent?.castResources?.spBefore,
        spAfter: failureEvent?.castResources?.spAfter,
        liveSp: connection.entity.sp,
        cleanupReason: connection.lastCastCleanup?.reason,
        resourcesCommitted: connection.lastCastCleanup?.resourcesCommitted,
        sequence: failureEvent?.sequence,
        at: failureAt,
      },
      expected: {
        errorCode: 'MOB_NOT_FOUND',
        eventEffectId: 31,
        eventHandler: 'do_direct_effect_primarymelee',
        eventCode: 'MOB_NOT_FOUND',
        failure: true,
        spBefore: 40,
        spAfter: 33,
        liveSp: 33,
        cleanupReason: 'dispatch_failed',
        resourcesCommitted: true,
        sequence: 9,
        at: failureAt,
      },
    });

    const historyBeforeSynthetic = [
      ...(connection.skillEffectEvents ?? []),
    ];
    hub.skillEffectObserver = null;
    for (let marker = 1; marker <= 65; marker += 1) {
      const recorded = hub.recordSkillEffectResult(connection, {
        schema: RF_W047_SCHEMA,
        event: {
          eventType: RF_W047_EFFECT_EVENT_TYPE,
          marker,
        },
      });
      assert.ok(recorded);
    }
    const cappedHistory = connection.skillEffectEvents;
    addAssertion(assertions, {
      id: 'W047-A34',
      area: 'runtime-event-history',
      description: '连接内内部事件历史按递增 sequence 截断到最近 64 条',
      actual: {
        beforeCount: historyBeforeSynthetic.length,
        beforeSequences: historyBeforeSynthetic.map((event) => event.sequence),
        afterCount: cappedHistory.length,
        firstMarker: cappedHistory[0]?.marker,
        firstSequence: cappedHistory[0]?.sequence,
        lastMarker: cappedHistory.at(-1)?.marker,
        lastSequence: cappedHistory.at(-1)?.sequence,
        lastConnectionSequence: connection.skillEffectEventSequence,
        lastResultSequence: connection.lastSkillEffectResult?.sequence,
      },
      expected: {
        beforeCount: 9,
        beforeSequences: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        afterCount: 64,
        firstMarker: 2,
        firstSequence: 11,
        lastMarker: 65,
        lastSequence: 74,
        lastConnectionSequence: 74,
        lastResultSequence: 74,
      },
    });

    return {
      primaryHit: primaryVector,
      primaryMiss: missVector,
      manaburn: {
        mpBefore: 100,
        mpAfter: manaburnMpAfter,
        hpAfter: manaburnHpAfter,
        hate: 200,
        hostileMemory: true,
        notified: false,
      },
      staminaburn: {
        spBefore: 30,
        spAfter: staminaburnSpAfter,
        hpAfter: staminaburnHpAfter,
        hate: 25,
        hostileMemory: false,
        notified: true,
      },
      hpdrain: {
        targetHpBefore: 500,
        targetHpAfter: drainTargetHpAfter,
        casterHpBefore: 950,
        casterHpAfter: drainCasterHpAfter,
        leech: 99,
        resistanceOutFlagRead: false,
      },
      hpdrainGateStop: {
        resistanceResult: 0,
        mutations: 0,
        targetHpAfter: drainStopTargetHp,
        casterHpAfter: drainStopCasterHp,
        code: 'RF_W047_HP_DRAIN_GATE_STOPPED',
      },
      healdmg: {
        hpBefore: 900,
        hpAfter: healCasterHpAfter,
        eventWord: 0x10,
        amountFormulaClosed: false,
      },
      defaultNoop: {
        code: 'RF_W047_DIRECT_DEFAULT_NOOP',
        observerEvents: 0,
        targetHp: noopTargetHp,
        spAfter: noopSpAfter,
      },
      unmodeled: {
        code: 'RF_W047_EFFECT_NOT_MODELED',
        handler: 'do_direct_effect_noweaponmelee',
        noRefund: true,
      },
      primaryDispatchFailure: {
        code: 'MOB_NOT_FOUND',
        noRefund: true,
        sequence: 9,
      },
      eventHistory: {
        beforeCount: 9,
        afterCount: 64,
        lastSequence: 74,
      },
      loggerErrors: fixture.loggerErrors,
    };
  } finally {
    fixture.close();
  }
}

function buildSourceAudit(assertions, runtimeVectors) {
  const realtimeSource = readRepoText('gayax-web/src/realtime.js');
  const w047Source = readRepoText('gayax-web/src/rf-w047-skill-effect-runtime.js');
  const w047TestSource = readRepoText(
    'gayax-web/test/rf-w047-skill-effect-runtime.test.js',
  );
  const verifierTestSource = readRepoText(
    'gayax-web/test/rf-w047-skill-effect-runtime-verifier.test.js',
  );
  const recorderSource = sliceBetween(
    realtimeSource,
    '  recordSkillEffectResult(',
    '  rawCharacterQuests(',
  );
  const failureSource = sliceBetween(
    realtimeSource,
    '  handleSkillDispatchFailure(',
    '  dispatchPendingRfW047SkillEffect(',
  );
  const rfDispatchSource = sliceBetween(
    realtimeSource,
    '  dispatchPendingRfW047SkillEffect(',
    '  dispatchPendingSkillCast(',
  );
  const primarySource = sliceBetween(
    realtimeSource,
    '  dispatchPendingSkillCast(',
    '  completePendingSkillCast(',
  );
  const completeSource = sliceBetween(
    realtimeSource,
    '  completePendingSkillCast(',
    '  processPendingSkillCasts(',
  );

  addAssertion(assertions, {
    id: 'W047-A35',
    area: 'source-event-recorder',
    description: 'recordSkillEffectResult 仅接收 W047 schema/内部事件、递增序号、保留 64 条并隔离 observer 异常',
    actual: {
      schemaGate:
        recorderSource.includes('result.schema !== RF_W047_SCHEMA')
        && recorderSource.includes(
          'result.event.eventType !== RF_W047_EFFECT_EVENT_TYPE',
        ),
      clonesEvent: recorderSource.includes('structuredClone(result.event)'),
      sequence:
        recorderSource.includes('previousSequence + 1')
        && recorderSource.includes('event.sequence = previousSequence + 1'),
      cap:
        recorderSource.includes('history.length > 64')
        && recorderSource.includes('history.splice(0, history.length - 64)'),
      observerTryCatch:
        recorderSource.includes('try {')
        && recorderSource.includes('this.skillEffectObserver(event, {')
        && recorderSource.includes('} catch (error) {'),
      asyncObserverCatch: recorderSource.includes('observed.catch((error) => {'),
      persistedOnConnection:
        recorderSource.includes('connection.skillEffectEvents = history')
        && recorderSource.includes('connection.lastSkillEffectResult = event'),
    },
    expected: {
      schemaGate: true,
      clonesEvent: true,
      sequence: true,
      cap: true,
      observerTryCatch: true,
      asyncObserverCatch: true,
      persistedOnConnection: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A36',
    area: 'source-dispatch-routing',
    description: 'dispatchPendingSkillCast 将非 31 显式路由到 W047 planner，并保持主手 E84/W022 分支',
    actual: {
      routesNon31:
        primarySource.includes('if (effectId !== 31)')
        && primarySource.includes('this.dispatchPendingRfW047SkillEffect('),
      recordsMiss:
        primarySource.includes('recordPrimaryMeleeResult({')
        && primarySource.includes('targetHpBefore: initialTargetHp'),
      recordsHit: primarySource.includes('targetHpBefore: initialTargetHp'),
      preservesCombatEvent:
        primarySource.includes("this.broadcast(connection.runtime, 'combat.event', {"),
      preservesDamage:
        primarySource.includes('mobRuntime.damageEntity(')
        && primarySource.includes('grantKillRewards('),
    },
    expected: {
      routesNon31: true,
      recordsMiss: true,
      recordsHit: true,
      preservesCombatEvent: true,
      preservesDamage: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A37',
    area: 'source-rf-subset',
    description: '运行端仅开放 effect 1/24/25/26 子集，default no-op 与未建模分支不臆造 handler',
    actual: {
      defaultNoopBranch:
        rfDispatchSource.includes('if (classification.defaultNoop)')
        && rfDispatchSource.includes('const noop = resolveRfW047Effect({')
        && rfDispatchSource.includes("stage: 'default-noop'"),
      subsetGate:
        rfDispatchSource.includes("![1, 24, 25, 26].includes(effectId)")
        && rfDispatchSource.includes("'RF_W047_EFFECT_NOT_MODELED'"),
      stateDriftGuard:
        rfDispatchSource.includes("'RF_W047_STATE_DRIFT'")
        && rfDispatchSource.includes('current !== mutation.before'),
      drainGuard:
        rfDispatchSource.includes('RF_W047_HP_DRAIN_DAMAGE_MISMATCH')
        && rfDispatchSource.includes('requestedDamage'),
      persistence:
        rfDispatchSource.includes('this.persistConnection(connection)')
        && rfDispatchSource.includes('this.emitPlayerUpdate(connection)'),
      killReward:
        rfDispatchSource.includes('this.grantKillRewards(')
        && rfDispatchSource.includes('targetActor'),
    },
    expected: {
      defaultNoopBranch: true,
      subsetGate: true,
      stateDriftGuard: true,
      drainGuard: true,
      persistence: true,
      killReward: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A38',
    area: 'source-failure-chain',
    description: '派发失败链构造 W047 失败事件且保留 E128/W022 不退款语义',
    actual: {
      recordsFailure:
        failureSource.includes('buildRfW047FailureResult({')
        && failureSource.includes('this.recordSkillEffectResult('),
      retainsCode:
        failureSource.includes('skillDispatchFailure === true')
        && failureSource.includes('String(error.code'),
      preservesResources:
        failureSource.includes('mpBefore: commit.mpBefore')
        && failureSource.includes('spAfter: entity.sp')
        && failureSource.includes('spDebited: true'),
      cleanupReason:
        completeSource.includes("cleanupReason = 'dispatch_failed'")
        && completeSource.includes('this.handleSkillDispatchFailure('),
    },
    expected: {
      recordsFailure: true,
      retainsCode: true,
      preservesResources: true,
      cleanupReason: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A39',
    area: 'source-active-mapping-boundary',
    description: '未新增活跃技能映射或客户端线协议声明；内部事件明确 internal-only',
    actual: {
      runtimeBoundary: jsonValue(RF_W047_RUNTIME_BOUNDARY),
      moduleTransport:
        w047Source.includes(
          "transport: 'internal-only'",
        )
        && w047Source.includes('clientWireClaim: false'),
      activeMappingAbsent:
        !realtimeSource.includes('RF_W047_ACTIVE_SKILL_MAPPING')
        && RF_W047_MODELED_DIRECT_EFFECT_IDS.length === 5,
      eventType: RF_W047_RUNTIME_BOUNDARY.internalEventTransport,
    },
    expected: {
      runtimeBoundary: {
        activeSkillMappingsAdded: false,
        activeSkillReachableEffects: [31],
        modeledNonActiveEffects: [1, 24, 25, 26],
        internalEventTransport: 'internal-only',
        wireContractClaim: false,
      },
      moduleTransport: true,
      activeMappingAbsent: true,
      eventType: 'internal-only',
    },
  });
  addAssertion(assertions, {
    id: 'W047-A40',
    area: 'test-evidence',
    description: 'W047 单元/运行测试覆盖纯函数黄金、主手三态、四类效果、noop/unmodeled 与 observer',
    actual: {
      pureGoldens:
        w047TestSource.includes('W047 抗性、两次截断与通用数值黄金逐项复现 E153')
        && w047TestSource.includes('resolveW047Resistance('),
      primaryTriad:
        w047TestSource.includes('命中并持久化资源')
        && w047TestSource.includes('未命中零伤害仍记录完整失败语义')
        && w047TestSource.includes('目标消失后的派发失败记录内部失败事件且不退款'),
      resources:
        w047TestSource.includes('manaburn 更新目标 MP 并生成内部事件')
        && w047TestSource.includes('staminaburn 更新目标 SP 并保留 notify 语义')
        && w047TestSource.includes('hpdrain 回写目标 HP、自身 HP 与持久化')
        && w047TestSource.includes('healdmg 更新施法者 HP 并保留显式事件字'),
      gateStop: w047TestSource.includes('hpdrain resistance 非负时停止且零状态副作用'),
      noopAndUnmodeled:
        w047TestSource.includes('default no-op 不修改目标但完成资源、冷却与清理')
        && w047TestSource.includes('未建模 direct handler 派发失败'),
      observer:
        w047TestSource.includes('内部事件观察者异常不破坏已提交运行态'),
      verifierCoverage:
        verifierTestSource.includes('RF-W047 验证器可双写读回并拒绝异常目录'),
    },
    expected: {
      pureGoldens: true,
      primaryTriad: true,
      resources: true,
      gateStop: true,
      noopAndUnmodeled: true,
      observer: true,
      verifierCoverage: true,
    },
  });
  addAssertion(assertions, {
    id: 'W047-A41',
    area: 'runtime-vectors',
    description: '确定性运行夹具覆盖主手命中/未命中/派发失败、资源四子集、no-op、未建模与历史截断',
    actual: {
      primaryHit: runtimeVectors.primaryHit.hit ?? true,
      primaryMiss: runtimeVectors.primaryMiss.hit,
      manaburnMp: runtimeVectors.manaburn.mpAfter,
      staminaburnSp: runtimeVectors.staminaburn.spAfter,
      hpdrainTarget: runtimeVectors.hpdrain.targetHpAfter,
      hpdrainCaster: runtimeVectors.hpdrain.casterHpAfter,
      healWord: runtimeVectors.healdmg.eventWord,
      noopCode: runtimeVectors.defaultNoop.code,
      unmodeledCode: runtimeVectors.unmodeled.code,
      failureCode: runtimeVectors.primaryDispatchFailure.code,
      historyLength: runtimeVectors.eventHistory.afterCount,
    },
    expected: {
      primaryHit: true,
      primaryMiss: false,
      manaburnMp: 64,
      staminaburnSp: 0,
      hpdrainTarget: 450,
      hpdrainCaster: 1_000,
      healWord: 0x10,
      noopCode: 'RF_W047_DIRECT_DEFAULT_NOOP',
      unmodeledCode: 'RF_W047_EFFECT_NOT_MODELED',
      failureCode: 'MOB_NOT_FOUND',
      historyLength: 64,
    },
  });
  return {
    recorderSourceSha256: sha256(recorderSource),
    rfDispatchSourceSha256: sha256(rfDispatchSource),
    primarySourceSha256: sha256(primarySource),
  };
}

export function buildRfW047SkillEffectRuntimeContract() {
  const assertions = [];
  const inputs = collectInputs();
  const dispatch = buildDispatchEvidence(assertions);
  const residualEvidence = buildResidualEvidence(assertions);
  const planner = buildNumericAndPlannerEvidence(assertions, dispatch);
  const runtimeVectors = buildRuntimeEvidence(assertions);
  const sourceAudit = buildSourceAudit(assertions, runtimeVectors);

  const failedAssertions = assertions.filter((entry) => !entry.passed);
  const summary = {
    assertions: assertions.length,
    passedAssertions: assertions.length - failedAssertions.length,
    failedAssertions: failedAssertions.length,
    dispatchHandlerCount: Object.keys(RF_W047_DIRECT_HANDLERS).length,
    defaultNoopCount: RF_W047_DIRECT_DEFAULT_EFFECT_IDS.length,
    modeledEffectCount: RF_W047_MODELED_DIRECT_EFFECT_IDS.length,
    runtimeVectorCount: 11,
    openResidualCount: W047_RESIDUALS.length,
    inheritedOpenResidualCount:
      residualEvidence.e153OpenIds.length
      + residualEvidence.e151OpenIds.length
      + residualEvidence.w022OpenIds.length,
    parityClaim: false,
    runtimeClaim: false,
  };
  assert.equal(summary.failedAssertions, 0, JSON.stringify(failedAssertions));

  return {
    schema: RF_W047_CONTRACT_SCHEMA,
    task: RF_W047_TASK,
    issue: RF_W047_ISSUE,
    generatedAt: RF_W047_TIMESTAMP,
    status: RF_W047_STATUS,
    boundary: RF_W047_BOUNDARY,
    inputs,
    evidence: {
      e153EvidenceSha256: RF_W047_E153_EVIDENCE_SHA256,
      directTableRawSha256: dispatch.rawTableSha256,
      zonedSha256: dispatch.zonedSha256,
      directTable: {
        entries: dispatch.direct.entries,
        nonDefault: dispatch.direct.nonDefaultCount,
        defaultNoop: dispatch.direct.defaultCount,
        unresolved: dispatch.direct.unresolvedCount,
        tableAddress: dispatch.direct.tableAddress,
        rawBytes: dispatch.direct.rawBytes,
        rawSha256: dispatch.rawTableSha256,
      },
      modeledEffects: [...RF_W047_MODELED_DIRECT_EFFECT_IDS],
      modeledHandlers: Object.fromEntries(
        RF_W047_MODELED_DIRECT_EFFECT_IDS.map((effectId) => [
          effectId,
          RF_W047_DIRECT_HANDLERS[effectId],
        ]),
      ),
      boundary: jsonValue(RF_W047_EVIDENCE_BOUNDARY),
      implementationRequirement10: {
        status: 'open',
        detail:
          'E153-R01..R12 尚未补齐，但本轮按要求把已闭合子集接入权威运行链；仅形成受限内部实现，不宣称合规完成或 1:1。',
      },
      openResidualIds: {
        e153: residualEvidence.e153OpenIds,
        e151: residualEvidence.e151OpenIds,
        w022: residualEvidence.w022OpenIds,
      },
    },
    contract: {
      runtimeBoundary: jsonValue(RF_W047_RUNTIME_BOUNDARY),
      numeric: {
        resistanceGoldens: planner.resistanceGoldens,
        gates: planner.gates,
      },
      planners: {
        manaburn: planner.manaBurn,
        staminaburn: planner.staminaBurn,
        hpdrain: planner.hpDrain,
        hpdrainStopped: planner.hpDrainStopped,
        healdmg: planner.healdmg,
        defaultNoop: planner.defaultNoop,
      },
      sourceAudit,
    },
    runtimeVectors,
    residuals: jsonValue(W047_RESIDUALS),
    assertions,
    summary,
  };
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
  ].join('\n');
}

export function renderRfW047SkillEffectRuntimeMarkdown(contract) {
  const lines = [];
  lines.push('# RF-W047 技能效果与资源运行链受限接线合同');
  lines.push('');
  lines.push(`> 本文件由 \`scripts/verify-rf-w047-skill-effect-runtime.mjs\` 从当前代码、测试与 E153/E151/W022 证据生成。`);
  lines.push(`> 状态：\`${contract.status}\`；边界：${contract.boundary}。`);
  lines.push('');
  lines.push('## 1. 证据与边界');
  lines.push('');
  lines.push(markdownTable(
    ['项目', '值'],
    [
      ['Task / Issue', `${contract.task} / #${contract.issue}`],
      ['E153 evidence SHA-256', `\`${contract.evidence.e153EvidenceSha256}\``],
      ['direct table raw SHA-256', `\`${contract.evidence.directTableRawSha256}\``],
      ['direct table', `${contract.evidence.directTable.entries} entries / ${contract.evidence.directTable.nonDefault} handlers / ${contract.evidence.directTable.defaultNoop} default no-op`],
      ['modeled subset', `\`${contract.evidence.modeledEffects.join(', ')}\``],
      ['active reachable mapping', '仅 Art effect 31（Skill 59/60）'],
      ['evidence status', `\`${contract.evidence.boundary.evidenceStatus}\`，\`parityClaim=false\`，\`originalRuntimeObserved=false\``],
      ['E153 第 10 条', '冲突保持 open：E153-R01..R12 尚未补齐，本实现仅限已闭合子集'],
    ],
  ));
  lines.push('');
  lines.push('## 2. 已接入的 E153 子集');
  lines.push('');
  lines.push(markdownTable(
    ['Effect', 'Handler', '运行态行为', '边界'],
    [
      ['1', '`do_direct_effect_healdmg`', '显式 `resolvedHeal` + outFlag → HP 钳制、事件字 `0x10/0x07`、持久化', '治疗量公式未闭合；缺参数 fail-closed'],
      ['24', '`do_direct_effect_manaburn`', '`calc_general_random` 两次截断、目标 MP 钳制、hate/hostileMemory 结果字段', 'hate/hostileMemory 未写回 mob 仇恨运行态'],
      ['25', '`do_direct_effect_staminaburn`', '目标 SP 钳制、base2 notify、hate/hostileMemory 结果字段', 'hate/hostileMemory 未写回 mob 仇恨运行态'],
      ['26', '`do_direct_effect_hpdrain`', '`resistance<0` 门禁、leech/self-heal 封顶、目标 HP 伤害与施法者持久化', '目标伤害由调用方提供；outFlag 未读；全尾链未闭合'],
      ['31', '`do_direct_effect_primarymelee`', '保留 E84/W022 结算；命中/未命中/零伤害/派发失败写内部事件', '内部审计计划失败只记录错误，不回滚已提交状态'],
    ],
  ));
  lines.push('');
  lines.push('## 3. 确定性运行向量');
  lines.push('');
  lines.push(markdownTable(
    ['向量', '关键结果'],
    [
      ['主手命中', `伤害 ${contract.runtimeVectors.primaryHit.damage}；HP ${contract.runtimeVectors.primaryHit.targetHpBefore}→${contract.runtimeVectors.primaryHit.targetHpAfter}；SP ${contract.runtimeVectors.primaryHit.spBefore}→${contract.runtimeVectors.primaryHit.spAfter}`],
      ['主手未命中', `code=${contract.runtimeVectors.primaryMiss.code}；stage=${contract.runtimeVectors.primaryMiss.stage}；HP 不变`],
      ['manaburn', 'MP 100→64；HP 不变；hate=200；hostileMemory=true；notify=false'],
      ['staminaburn', 'SP 30→0；HP 不变；hate=25；hostileMemory=false；notify=true'],
      ['hpdrain 继续', '目标 500→450；施法者 950→1000；leech=99；outFlag 未读'],
      ['hpdrain 停止', 'resistance=0；零伤害、零 mutation'],
      ['healdmg', '施法者 900→980；eventWord=0x10；治疗量公式仍为 partial'],
      ['default no-op', 'effect 2；不伤害目标、不写内部事件；完成资源/冷却/清理'],
      ['未建模 effect 30', '`RF_W047_EFFECT_NOT_MODELED`；不退款；写失败审计事件'],
      ['主手派发失败', '`MOB_NOT_FOUND`；不退款；写失败审计事件'],
      ['历史截断', '连接内事件保留最近 64 条，sequence 递增至 74'],
    ],
  ));
  lines.push('');
  lines.push('## 4. 残余台账');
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
  lines.push('## 5. 断言与读回');
  lines.push('');
  lines.push(`- 断言：\`${contract.summary.passedAssertions}/${contract.summary.assertions}\`，失败 \`${contract.summary.failedAssertions}\`。`);
  lines.push(`- 输入指纹：${contract.inputs.length} 个源文件/证据文件。`);
  lines.push('- exact-set：目录只允许 `manifest.json`、`skill-effect-runtime-contract.json`、`skill-effect-runtime-contract.md` 三个普通文件。');
  lines.push('- `manifest.json` 排除自身并记录全部输入字节数与 SHA-256；`--write` 执行双写双回读，`--verify` live 重算并逐字节比较。');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/verify-rf-w047-skill-effect-runtime.mjs');
  lines.push('node --test --test-reporter=spec test/rf-w047-skill-effect-runtime-verifier.test.js');
  lines.push('node scripts/verify-rf-w047-skill-effect-runtime.mjs --write');
  lines.push('node scripts/verify-rf-w047-skill-effect-runtime.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function artifactManifest(contract, contractText, markdownText) {
  const contractBuffer = Buffer.from(contractText, 'utf8');
  const markdownBuffer = Buffer.from(markdownText, 'utf8');
  return {
    schema: RF_W047_MANIFEST_SCHEMA,
    task: RF_W047_TASK,
    issue: RF_W047_ISSUE,
    generatedAt: contract.generatedAt,
    status: contract.status,
    boundary: contract.boundary,
    selfExcluded: RF_W047_MANIFEST_NAME,
    expectedFiles: [...RF_W047_ARTIFACT_NAMES],
    files: {
      [RF_W047_CONTRACT_NAME]: {
        bytes: contractBuffer.length,
        sha256: sha256(contractBuffer),
      },
      [RF_W047_MARKDOWN_NAME]: {
        bytes: markdownBuffer.length,
        sha256: sha256(markdownBuffer),
      },
    },
    inputs: contract.inputs.map((entry) => ({ ...entry })),
    summary: { ...contract.summary },
  };
}

function validateContract(contract) {
  assert.equal(contract?.schema, RF_W047_CONTRACT_SCHEMA);
  assert.equal(contract?.task, RF_W047_TASK);
  assert.equal(contract?.issue, RF_W047_ISSUE);
  assert.equal(contract?.generatedAt, RF_W047_TIMESTAMP);
  assert.equal(contract?.status, RF_W047_STATUS);
  assert.equal(contract?.boundary, RF_W047_BOUNDARY);
  assert.equal(contract?.summary?.failedAssertions, 0);
  assert.ok(contract?.summary?.assertions >= 40);
  assert.equal(contract?.summary?.dispatchHandlerCount, 39);
  assert.equal(contract?.summary?.defaultNoopCount, 111);
  assert.equal(contract?.summary?.modeledEffectCount, 5);
  assert.equal(contract?.summary?.parityClaim, false);
  assert.equal(contract?.summary?.runtimeClaim, false);
  assert.ok(
    contract.assertions.every((entry) => entry.passed === true),
  );
  assert.equal(contract.residuals.length, 10);
  assert.ok(contract.residuals.every((entry) => entry.status === 'open'));
}

function inspectOutputDirectory(outputDirectory, { allowMissing = false } = {}) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error?.code === 'ENOENT' && allowMissing) {
      return {
        exists: false,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...RF_W047_ARTIFACT_NAMES],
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
    directoryStat.isSymbolicLink(),
    false,
    'output directory must not be a symlink or junction',
  );
  assert.equal(directoryStat.isDirectory(), true, 'output path must be a directory');
  const dirents = fs.readdirSync(outputDirectory).sort();
  const unexpectedEntries = dirents.filter(
    (name) => !RF_W047_ARTIFACT_NAMES.includes(name),
  );
  const expectedNonRegularEntries = dirents.filter((name) => {
    if (!RF_W047_ARTIFACT_NAMES.includes(name)) return false;
    const entryStat = fs.lstatSync(path.join(outputDirectory, name));
    return entryStat.isSymbolicLink() || !entryStat.isFile();
  });
  const missingExpectedEntries = RF_W047_ARTIFACT_NAMES.filter(
    (name) => !dirents.includes(name),
  );
  return {
    exists: true,
    entries: dirents,
    unexpectedEntries,
    expectedNonRegularEntries,
    missingExpectedEntries,
  };
}

export function serializeRfW047SkillEffectRuntimeContract(contract) {
  validateContract(contract);
  return stableJson(contract);
}

function readArtifactBytes(outputDirectory) {
  return Object.fromEntries(
    RF_W047_ARTIFACT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(outputDirectory, name)),
    ]),
  );
}

function assertArtifactBuffersEqual(left, right, label) {
  for (const name of RF_W047_ARTIFACT_NAMES) {
    assert.equal(
      Buffer.compare(left[name], right[name]),
      0,
      `${label}: ${name} bytes differ`,
    );
  }
}

export function writeRfW047SkillEffectRuntimeArtifacts({
  contract = buildRfW047SkillEffectRuntimeContract(),
  outputDirectory = RF_W047_OUTPUT_DIRECTORY,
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
  const contractText = serializeRfW047SkillEffectRuntimeContract(contract);
  const markdownText = renderRfW047SkillEffectRuntimeMarkdown(contract);
  const manifest = artifactManifest(contract, contractText, markdownText);
  const manifestText = stableJson(manifest);
  fs.mkdirSync(outputDirectory, { recursive: true });
  const writeOnce = () => {
    fs.writeFileSync(
      path.join(outputDirectory, RF_W047_CONTRACT_NAME),
      contractText,
      'utf8',
    );
    fs.writeFileSync(
      path.join(outputDirectory, RF_W047_MARKDOWN_NAME),
      markdownText,
      'utf8',
    );
    fs.writeFileSync(
      path.join(outputDirectory, RF_W047_MANIFEST_NAME),
      manifestText,
      'utf8',
    );
    return readArtifactBytes(outputDirectory);
  };
  const firstReadback = writeOnce();
  const secondReadback = writeOnce();
  assertArtifactBuffersEqual(firstReadback, secondReadback, 'double write');
  assert.equal(
    sha256(firstReadback[RF_W047_CONTRACT_NAME]),
    sha256(Buffer.from(contractText, 'utf8')),
  );
  assert.equal(
    sha256(firstReadback[RF_W047_MARKDOWN_NAME]),
    sha256(Buffer.from(markdownText, 'utf8')),
  );
  assert.equal(
    sha256(firstReadback[RF_W047_MANIFEST_NAME]),
    sha256(Buffer.from(manifestText, 'utf8')),
  );
  const after = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    after.entries,
    [...RF_W047_ARTIFACT_NAMES].sort(),
    'written output set mismatch',
  );
  return {
    status: 'written',
    outputDirectory,
    manifestPath: path.join(
      outputDirectory,
      RF_W047_MANIFEST_NAME,
    ),
    manifest,
    files: Object.keys(manifest.files),
    writeCount: 2,
    readbackCount: 2,
  };
}

export function verifyRfW047SkillEffectRuntimeArtifacts({
  contract = buildRfW047SkillEffectRuntimeContract(),
  outputDirectory = RF_W047_OUTPUT_DIRECTORY,
} = {}) {
  validateContract(contract);
  const contractExpected = serializeRfW047SkillEffectRuntimeContract(contract);
  const markdownExpected = renderRfW047SkillEffectRuntimeMarkdown(contract);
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
    [...RF_W047_ARTIFACT_NAMES].sort(),
    `expected exact output entries ${RF_W047_ARTIFACT_NAMES.join(', ')}`,
  );
  const actualBuffers = readArtifactBytes(outputDirectory);
  const contractBuffer = actualBuffers[RF_W047_CONTRACT_NAME];
  const markdownBuffer = actualBuffers[RF_W047_MARKDOWN_NAME];
  const manifestBuffer = actualBuffers[RF_W047_MANIFEST_NAME];
  let manifest;
  try {
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`manifest.json is not valid JSON: ${error.message}`);
  }
  assert.equal(manifest.schema, RF_W047_MANIFEST_SCHEMA);
  assert.equal(manifest.task, RF_W047_TASK);
  assert.equal(manifest.issue, RF_W047_ISSUE);
  assert.equal(manifest.generatedAt, RF_W047_TIMESTAMP);
  assert.equal(manifest.status, RF_W047_STATUS);
  assert.equal(manifest.boundary, RF_W047_BOUNDARY);
  assert.equal(manifest.selfExcluded, RF_W047_MANIFEST_NAME);
  assert.deepEqual(
    manifest.expectedFiles,
    [...RF_W047_ARTIFACT_NAMES],
  );
  const reportFileNames = [RF_W047_CONTRACT_NAME, RF_W047_MARKDOWN_NAME];
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...reportFileNames].sort(),
  );
  assert.equal(
    Object.hasOwn(manifest.files, RF_W047_MANIFEST_NAME),
    false,
  );
  for (const fileName of reportFileNames) {
    assert.equal(
      manifest.files[fileName].bytes,
      actualBuffers[fileName].length,
      `${fileName} byte length mismatch`,
    );
    assert.equal(
      manifest.files[fileName].sha256,
      sha256(actualBuffers[fileName]),
      `${fileName} sha256 mismatch`,
    );
  }
  assert.deepEqual(
    manifest.inputs,
    collectInputs(),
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
    'skill-effect-runtime-contract.json differs from live recomputation',
  );
  assert.equal(
    markdownBuffer.toString('utf8'),
    markdownExpected,
    'skill-effect-runtime-contract.md differs from live recomputation',
  );
  return {
    status: 'verified',
    outputDirectory,
    boundary: contract.boundary,
    filesChecked: RF_W047_ARTIFACT_NAMES.length,
    assertions: contract.assertions.length,
    residualCount: contract.residuals.length,
    manifestSha256: sha256(manifestBuffer),
    artifacts: Object.fromEntries(reportFileNames.map((fileName) => [
      fileName,
      {
        bytes: actualBuffers[fileName].length,
        sha256: sha256(actualBuffers[fileName]),
      },
    ])),
  };
}

export function parseRfW047SkillEffectRuntimeCliArgs(argv = []) {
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
    'Usage: node scripts/verify-rf-w047-skill-effect-runtime.mjs [--write|--verify|--help]',
    '',
    '  --write   double-write skill-effect-runtime-contract.json/.md and manifest.json',
    '  --verify  live-recompute and byte-verify the exact three-file artifact set',
    '  --help    show this help',
    '',
    'No arguments: readback-only verification, identical to --verify.',
    `Boundary: ${RF_W047_BOUNDARY}`,
    '',
  ].join('\n');
}

export function runRfW047SkillEffectRuntimeCli(argv = [], {
  outputDirectory = RF_W047_OUTPUT_DIRECTORY,
  contract,
  stdout = process.stdout.write.bind(process.stdout),
  stderr = process.stderr.write.bind(process.stderr),
} = {}) {
  let options;
  try {
    options = parseRfW047SkillEffectRuntimeCliArgs(argv);
  } catch (error) {
    stderr(`${error.message}\n`);
    return { mode: 'error', exitCode: 1, error: error.message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const selectedContract = contract
      ?? buildRfW047SkillEffectRuntimeContract();
    if (options.write) {
      const written = writeRfW047SkillEffectRuntimeArtifacts({
        contract: selectedContract,
        outputDirectory,
      });
      const verified = verifyRfW047SkillEffectRuntimeArtifacts({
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
        writeCount: written.writeCount,
        readbackCount: written.readbackCount,
        verifiedStatus: verified.status,
        files: written.manifest.files,
      };
      stdout(`${stableJson(result, 0)}`);
      return result;
    }
    const verified = verifyRfW047SkillEffectRuntimeArtifacts({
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
  const result = runRfW047SkillEffectRuntimeCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
