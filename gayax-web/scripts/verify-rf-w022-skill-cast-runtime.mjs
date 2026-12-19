#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { GameDatabase } from '../src/db.js';
import {
  E99_SKILL_ART_IDENTITY,
  E99_SKILL_ART_WHITELIST_ROWS,
} from '../src/e99-skill-art-data.js';
import {
  E99_SKILL_RUNTIME_SOURCE,
  GAMEPLAY_RULES,
  getSkillRuntimeState,
  resolveE99CastCost,
} from '../src/gameplay-engine.js';
import { GameHub } from '../src/realtime.js';
import { WORLDS } from '../src/worlds.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const SKILL_CAST_RUNTIME_SCHEMA =
  'gayax-rf-w022-skill-cast-runtime-contract-v1';
export const SKILL_CAST_RUNTIME_MANIFEST_SCHEMA =
  'gayax-rf-w022-skill-cast-runtime-manifest-v1';
export const SKILL_CAST_RUNTIME_TASK = 'RF-W022';
export const SKILL_CAST_RUNTIME_ISSUE = 87;
export const SKILL_CAST_RUNTIME_TIMESTAMP = '2026-12-19T00:00:00.000Z';
export const SKILL_CAST_RUNTIME_STATUS =
  'contract-complete-fixture-verified-residuals-open';
export const SKILL_CAST_RUNTIME_BOUNDARY =
  'Node-only deterministic SQLite fixture and GameHub method audit; no server, network, browser or Chromium observation';
export const SKILL_CAST_RUNTIME_CONTRACT_NAME =
  'skill-cast-runtime-contract.json';
export const SKILL_CAST_RUNTIME_MARKDOWN_NAME =
  'skill-cast-runtime-contract.md';
export const SKILL_CAST_RUNTIME_MANIFEST_NAME = 'manifest.json';
export const SKILL_CAST_RUNTIME_ARTIFACT_NAMES = Object.freeze([
  SKILL_CAST_RUNTIME_MANIFEST_NAME,
  SKILL_CAST_RUNTIME_CONTRACT_NAME,
  SKILL_CAST_RUNTIME_MARKDOWN_NAME,
]);
export const SKILL_CAST_RUNTIME_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'forward-rf-w022-skill-cast-runtime',
);

export const SKILL_CAST_RUNTIME_FIXTURE_NOW = 1_802_000_000_000;
export const SKILL_CAST_RUNTIME_FIXTURE_ART_ID = 5841;
export const SKILL_CAST_RUNTIME_FIXTURE_SKILL_ID = 59;

const E99_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-70-RF-W013-E99-技能运行时精确接线与未决效果门禁.md';
const E128_REPORT_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-18-82-RR-11-E128-伤害回写HP死亡尸体重生与技能资源扣除静态闭环.md';

const SOURCE_EVIDENCE = Object.freeze([
  {
    id: 'E99',
    path: E99_REPORT_PATH,
    scope:
      'ArtID 选择、17 行物理直伤白名单、费用/时距/距离/朝向与未决效果门禁',
  },
  {
    id: 'E128',
    path: E128_REPORT_PATH,
    scope:
      'E128-C08：pending 不扣费、cast_body 先 MP 后 SP、cleanup/interrupt/delete 不退款',
  },
]);

const INPUT_PATHS = Object.freeze([
  'gayax-web/imports/gayax-combat-art/source/Art.MYD',
  'gayax-web/scripts/verify-rf-w022-skill-cast-runtime.mjs',
  'gayax-web/src/db.js',
  'gayax-web/src/e99-skill-art-data.js',
  'gayax-web/src/gameplay-engine.js',
  'gayax-web/src/realtime.js',
  'gayax-web/test/combat-art.test.js',
  'gayax-web/test/rf-w022-skill-cast-runtime-verifier.test.js',
  'gayax-web/test/rf-w022-skill-cast-runtime.test.js',
  E99_REPORT_PATH,
  E128_REPORT_PATH,
]);

const RESIDUALS = Object.freeze([
  {
    id: 'RF-W022-R01',
    area: 'positive-casting-time',
    status: 'open',
    detail:
      '当前 17 行白名单 Art 的 castingTime 全为 0；正施法时序通过内部 prepared fixture 验证，不是活跃 Art 表行的运行态观测。',
  },
  {
    id: 'RF-W022-R02',
    area: 'cast-body-revalidation',
    status: 'open',
    detail:
      'prepare 阶段快照并校验 range/direction/hostility/target identity；cast_body 仅重检目标存在与 HP，未完整重检距离、朝向、锁定与阵营状态。',
  },
  {
    id: 'RF-W022-R03',
    area: 'zone-national-components',
    status: 'open',
    detail:
      'Zone/National 过滤、组件 reqItem1 消耗与组件 dispatch-before-deduct 分支仍未接入当前直伤路径。',
  },
  {
    id: 'RF-W022-R04',
    area: 'downstream-stages-and-persistence',
    status: 'open',
    detail:
      'bullet/schedule/event 下游阶段、跨进程幂等和磁盘持久化失败后的回滚/恢复未闭合；当前仅验证 cast_body 后派发失败不退款。',
  },
  {
    id: 'RF-W022-R05',
    area: 'runtime-observation',
    status: 'open',
    detail:
      'E128 的 corpse/resurrect/packet/queue 动态轨迹与客户端视觉、音效消费仍未观测；本轮证据限定为 Node/SQLite 夹具与源码合同。',
  },
  {
    id: 'RF-W022-R06',
    area: 'overall-fidelity',
    status: 'open',
    detail:
      '本文件不宣称原服运行态 1:1 或 RF-W022 全量完成；所有断言必须在当前源码与输入指纹下逐字节读回。',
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

function runtimeState(character, overrides = {}) {
  const {
    skillCooldowns,
    ...rest
  } = overrides;
  return {
    worldId: character.worldId,
    x: character.x,
    y: character.y,
    hp: character.hp,
    maxHp: character.maxHp,
    mp: character.mp,
    maxMp: character.maxMp,
    sp: character.sp,
    maxSp: character.maxSp,
    level: character.level,
    xp: character.xp,
    skillXp: character.skillXp,
    skillXpPortion: character.skillXpPortion,
    gold: character.gold,
    skillPoints: character.skillPoints,
    learnedSkills: character.learnedSkills,
    ...(skillCooldowns === undefined ? {} : { skillCooldowns }),
    ...rest,
  };
}

function buildLegacyDatabase(directory) {
  const dbPath = path.join(directory, 'contract.sqlite');
  const legacy = new DatabaseSync(dbPath);
  legacy.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      disabled INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE characters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      world_id TEXT NOT NULL,
      name TEXT NOT NULL COLLATE NOCASE,
      color TEXT NOT NULL,
      x REAL NOT NULL,
      y REAL NOT NULL,
      level INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      hp INTEGER NOT NULL DEFAULT 100,
      max_hp INTEGER NOT NULL DEFAULT 100,
      gold INTEGER NOT NULL DEFAULT 0,
      version INTEGER NOT NULL DEFAULT 1,
      saved_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(world_id, name)
    );
    INSERT INTO users
      (id, username, display_name, password_salt, password_hash, created_at)
      VALUES (1, 'contract_w022', 'Contract W022', 'salt', 'hash', 1);
    INSERT INTO characters
      (id, user_id, world_id, name, color, x, y, level, xp, hp, max_hp,
       gold, saved_at, created_at)
      VALUES (1, 1, '199', '合同角色W022', '#fff', 10, 20, 1, 3, 100, 100,
              0, 1, 1);
  `);
  const legacyColumns = legacy
    .prepare('PRAGMA table_info(characters)')
    .all()
    .map((row) => row.name);
  legacy.close();
  return { dbPath, legacyColumns };
}

function exerciseDatabaseContract(directory, assertions) {
  const { dbPath, legacyColumns } = buildLegacyDatabase(directory);
  let database = new GameDatabase(dbPath);
  const observed = {};
  try {
    const columns = database.db
      .prepare('PRAGMA table_info(characters)')
      .all()
      .map((row) => row.name);
    const cooldownColumn = database.db
      .prepare('PRAGMA table_info(characters)')
      .all()
      .find((row) => row.name === 'skill_cooldowns_json');
    const migrated = database.getCharacter(1);
    observed.columnAdded = columns.includes('skill_cooldowns_json');
    observed.columnMetadata = [
      cooldownColumn?.type,
      cooldownColumn?.notnull,
      cooldownColumn?.dflt_value,
    ];
    observed.migratedCooldowns = migrated.skillCooldowns;

    addAssertion(assertions, {
      id: 'W022-A07',
      area: 'database-migration',
      description: '旧库 characters 表在迁移前无 skill_cooldowns_json 列',
      actual: legacyColumns.includes('skill_cooldowns_json'),
      expected: false,
    });
    addAssertion(assertions, {
      id: 'W022-A08',
      area: 'database-migration',
      description: 'GameDatabase 构造时为旧库补齐 skill_cooldowns_json 列',
      actual: observed.columnAdded,
      expected: true,
    });
    addAssertion(assertions, {
      id: 'W022-A09',
      area: 'database-migration',
      description: '旧角色默认冷却状态为空对象且保留 legacy-web-profile 身份',
      actual: [
        observed.migratedCooldowns,
        migrated.creationSource,
        migrated.worldId,
      ],
      expected: [{}, 'legacy-web-profile', '199'],
    });

    const now = SKILL_CAST_RUNTIME_FIXTURE_NOW;
    const firstReadyAt = now + 5_000;
    database.saveCharacterRuntime(1, runtimeState(migrated, {
      mp: 60,
      maxMp: 80,
      sp: 45,
      maxSp: 70,
      skillCooldowns: {
        5841: firstReadyAt,
        5850: 0,
        5842: -1,
        abc: firstReadyAt,
        0: firstReadyAt,
        6040: { invalid: true },
      },
    }));
    const rawAfterFilter = database.db
      .prepare(
        'SELECT skill_cooldowns_json FROM characters WHERE id = 1',
      )
      .get().skill_cooldowns_json;
    addAssertion(assertions, {
      id: 'W022-A10',
      area: 'database-cooldowns',
      description: '保存运行态冷却时仅保留正整数键与正有限到期时间',
      actual: database.getCharacter(1).skillCooldowns,
      expected: { 5841: firstReadyAt },
    });
    addAssertion(assertions, {
      id: 'W022-A11',
      area: 'database-cooldowns',
      description: '落库的冷却 JSON 清除零、负、非法键与对象值',
      actual: rawAfterFilter,
      expected: JSON.stringify({ 5841: firstReadyAt }),
    });

    database.saveCharacterRuntime(
      1,
      runtimeState(database.getCharacter(1), { sp: 44 }),
    );
    addAssertion(assertions, {
      id: 'W022-A12',
      area: 'database-cooldowns',
      description: '未提供 skillCooldowns 的运行态保存沿用既有冷却列',
      actual: [
        database.getCharacter(1).sp,
        database.getCharacter(1).skillCooldowns,
      ],
      expected: [44, { 5841: firstReadyAt }],
    });

    const transactionReadyAt = now + 7_000;
    database.updateCharacterRuntimeInTransaction(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 43,
        skillCooldowns: {
          6034: transactionReadyAt,
          '2.5': transactionReadyAt,
        },
      }),
      now + 1,
    );
    addAssertion(assertions, {
      id: 'W022-A13',
      area: 'database-cooldowns',
      description: '事务运行态更新过滤非法键并写入 ArtID 冷却',
      actual: database.getCharacter(1).skillCooldowns,
      expected: { 6034: transactionReadyAt },
    });

    const rewardReadyAt = now + 8_000;
    database.applyCombatReward(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 42,
        skillCooldowns: { 6040: rewardReadyAt },
      }),
      [],
      {},
      24,
    );
    addAssertion(assertions, {
      id: 'W022-A14',
      area: 'database-cooldowns',
      description: '战斗奖励事务同步写回冷却列',
      actual: database.getCharacter(1).skillCooldowns,
      expected: { 6040: rewardReadyAt },
    });

    database.saveCharacterRuntime(
      1,
      runtimeState(database.getCharacter(1), { skillCooldowns: {} }),
    );
    const clearedCooldowns = database.getCharacter(1).skillCooldowns;
    addAssertion(assertions, {
      id: 'W022-A15',
      area: 'database-cooldowns',
      description: '显式空冷却对象可清除旧冷却',
      actual: clearedCooldowns,
      expected: {},
    });

    database.db
      .prepare('UPDATE characters SET skill_cooldowns_json = ? WHERE id = 1')
      .run('{broken');
    const corruptCooldowns = database.getCharacter(1).skillCooldowns;
    addAssertion(assertions, {
      id: 'W022-A16',
      area: 'database-cooldowns',
      description: '损坏的冷却 JSON 回退为空对象且不抛出',
      actual: corruptCooldowns,
      expected: {},
    });

    const reopenedReadyAt = now + 9_000;
    database.saveCharacterRuntime(
      1,
      runtimeState(database.getCharacter(1), {
        sp: 41,
        skillCooldowns: { 5841: reopenedReadyAt },
      }),
    );
    database.close();
    database = new GameDatabase(dbPath);
    const reopened = database.getCharacter(1);
    addAssertion(assertions, {
      id: 'W022-A17',
      area: 'database-cooldowns',
      description: '关闭并重开数据库后 SP 与合法 ArtID 冷却仍可往返',
      actual: [reopened.sp, reopened.skillCooldowns],
      expected: [41, { 5841: reopenedReadyAt }],
    });
    addAssertion(assertions, {
      id: 'W022-A18',
      area: 'database-migration',
      description: '冷却列以 TEXT NOT NULL 默认空对象声明',
      actual: observed.columnMetadata,
      expected: ['TEXT', 1, "'{}'"],
    });

    database.saveCharacterRuntime(
      1,
      runtimeState(reopened, {
        mp: 100,
        maxMp: 100,
        sp: 50,
        maxSp: 50,
        skillCooldowns: {},
      }),
    );
    return { database, dbPath };
  } catch (error) {
    database?.close();
    throw error;
  }
}

function createHubFixture(database, assertions) {
  const baseNow = SKILL_CAST_RUNTIME_FIXTURE_NOW;
  let currentNow = baseNow;
  const hub = new GameHub(database, {
    logger: { error() {} },
    worlds: WORLDS,
    now: () => currentNow,
  });
  const runtime = hub.runtimes.get('199');
  assert.ok(runtime, 'Zone 199 runtime must exist');
  const messages = [];
  const ws = {
    readyState: 1,
    send(raw) {
      messages.push(JSON.parse(raw));
    },
  };
  const character = {
    id: 1,
    userId: 1,
    worldId: '199',
    name: '合同角色W022',
    color: '#fff',
    raceId: 1,
    classId: 2,
    genderId: 1,
    level: 1,
    xp: 0,
    skillXp: 0,
    skillXpPortion: 40,
    hp: 100,
    maxHp: 100,
    mp: 100,
    maxMp: 100,
    sp: 50,
    maxSp: 50,
    gold: 0,
    skillPoints: 0,
    learnedSkills: [],
    skillCooldowns: {},
    initialState: {
      classId: 2,
      raceId: 1,
      level: 1,
      stats: { STR: 30, DEX: 10, VIT: 10, MET: 10, CHA: 10 },
      spellbook: { slots: [] },
    },
  };
  const entity = {
    id: 1,
    name: character.name,
    color: character.color,
    raceId: 1,
    classId: 2,
    genderId: 1,
    x: 100,
    y: 100,
    z: 0,
    vz: 0,
    grounded: true,
    jumpSeq: 0,
    dirX: 0,
    dirY: 0,
    heading: 0,
    level: 1,
    xp: 0,
    skillXp: 0,
    skillXpPortion: 40,
    gold: 0,
    skillPoints: 0,
    learnedSkills: [],
    hp: 100,
    maxHp: 100,
    mp: 100,
    maxMp: 100,
    sp: 50,
    maxSp: 50,
    skillCooldowns: {},
    dead: false,
  };
  const connection = {
    id: 'rf-w022-contract-connection',
    ws,
    state: 'active',
    runtime,
    entity,
    character,
    combatStats: {
      attackMin: 10,
      attackMax: 20,
      armor: 0,
      stats: character.initialState.stats,
      maxHp: 100,
      maxMp: 100,
      maxSp: 50,
    },
    outSeq: 0,
    lastClientSeq: 0,
    lastInputSeq: 0,
    lastJumpSeq: 0,
    dirX: 0,
    dirY: 0,
    inputWindowStartedAt: 0,
    inputWindowCount: 0,
    jumpInputWindowStartedAt: 0,
    jumpInputWindowCount: 0,
    lastCombatActionAt: 0,
    combatActionWindowStartedAt: 0,
    combatActionWindowCount: 0,
    pendingTimer: null,
    pendingCast: null,
    castPhase: null,
    lastCastCleanup: null,
  };
  runtime.entities.set(entity.id, entity);
  hub.connections.add(connection);

  const skill = { id: SKILL_CAST_RUNTIME_FIXTURE_SKILL_ID, name: 'W022 合同技能' };
  const target = {
    id: 'mob:w022-contract',
    mobId: 1,
    name: 'W022 合同目标',
    hp: 100,
    maxHp: 100,
  };
  const prepared = {
    ok: true,
    accepted: true,
    kind: 'damage',
    artBacked: true,
    skill,
    skillId: skill.id,
    artId: SKILL_CAST_RUNTIME_FIXTURE_ART_ID,
    cooldownKey: SKILL_CAST_RUNTIME_FIXTURE_ART_ID,
    cooldownTicks: 200,
    cooldownMs: 20_000,
    castingTimeTicks: 10,
    castingTimeMs: 1_000,
    mpBefore: 100,
    mpCost: 11,
    mpAfter: 89,
    spBefore: 50,
    spCost: 7,
    spAfter: 43,
    spDebited: false,
    target,
    hpBefore: target.hp,
    source: 'rf-w022-deterministic-contract-fixture',
  };
  const pending = hub.createPendingSkillCast(connection, {
    prepared,
    skill,
    skillId: skill.id,
    targetContext: { target, mobRuntime: null },
    artRequest: null,
    artPlan: null,
    startedAt: baseNow,
  });
  assert.ok(pending, 'positive-time pending fixture must be created');

  const pendingSnapshot = {
    phase: pending.phase,
    startedAt: pending.startedAt,
    dueAt: pending.dueAt,
    castingTimeMs: pending.castingTimeMs,
    artId: pending.artId,
    targetId: pending.targetId,
    targetSnapshot: { ...pending.targetSnapshot },
    resourcesCommitted: pending.resourcesCommitted,
    connectionPhase: connection.castPhase,
    pendingCastIdMatches: connection.entity.pendingCastId === pending.id,
    entityResources: [entity.mp, entity.sp],
    entityCooldowns: { ...entity.skillCooldowns },
    persisted: database.getCharacter(1),
  };
  addAssertion(assertions, {
    id: 'W022-A19',
    area: 'lifecycle-pending',
    description: '显式 Art 创建 pending 状态、到期时间、目标快照与未决句柄',
    actual: [
      pendingSnapshot.phase,
      pendingSnapshot.startedAt,
      pendingSnapshot.dueAt,
      pendingSnapshot.castingTimeMs,
      pendingSnapshot.artId,
      pendingSnapshot.targetId,
      pendingSnapshot.targetSnapshot,
      pendingSnapshot.resourcesCommitted,
      pendingSnapshot.connectionPhase,
      pendingSnapshot.pendingCastIdMatches,
    ],
    expected: [
      'pending',
      baseNow,
      baseNow + 1_000,
      1_000,
      SKILL_CAST_RUNTIME_FIXTURE_ART_ID,
      target.id,
      target,
      false,
      'pending',
      true,
    ],
  });
  const pendingPersisted = pendingSnapshot.persisted;
  addAssertion(assertions, {
    id: 'W022-A20',
    area: 'lifecycle-pending',
    description: 'pending 阶段不扣 MP/SP、不写冷却，内存与持久化状态均不变',
    actual: [
      pendingSnapshot.entityResources,
      pendingSnapshot.entityCooldowns,
      [pendingPersisted.mp, pendingPersisted.sp, pendingPersisted.skillCooldowns],
    ],
    expected: [[100, 50], {}, [100, 50, {}]],
  });

  const mutexBeforeDueAt = hub.requireNotCasting(connection, baseNow + 999);
  const earlyCompletion = hub.completePendingSkillCast(
    connection,
    baseNow + 999,
  );
  const mutexErrors = messages
    .filter((message) => message.type === 'error')
    .map((message) => message.payload.code);
  addAssertion(assertions, {
    id: 'W022-A21',
    area: 'lifecycle-mutex',
    description: '施法未到期时互斥拒绝重入，提前完成不触发结算',
    actual: [
      mutexBeforeDueAt,
      earlyCompletion,
      mutexErrors,
      connection.pendingCast === pending,
    ],
    expected: [false, false, ['CAST_IN_PROGRESS'], true],
  });

  const originalDispatch = hub.dispatchPendingSkillCast;
  let dispatchObservation = null;
  hub.dispatchPendingSkillCast = (
    currentConnection,
    currentPending,
    completedAt,
    commit,
  ) => {
    dispatchObservation = {
      connectionPhase: currentConnection.castPhase,
      pendingPhase: currentPending.phase,
      resourcesCommitted: currentPending.resourcesCommitted,
      commit: {
        mpBefore: commit.mpBefore,
        mpCost: commit.mpCost,
        mpAfter: commit.mpAfter,
        spBefore: commit.spBefore,
        spCost: commit.spCost,
        spAfter: commit.spAfter,
        cooldownKey: commit.cooldownKey,
        cooldownMs: commit.cooldownMs,
        nextReadyAt: commit.nextReadyAt,
        completedAt: commit.completedAt,
      },
      entityResources: [
        currentConnection.entity.mp,
        currentConnection.entity.sp,
      ],
      entityCooldowns: { ...currentConnection.entity.skillCooldowns },
      persisted: database.getCharacter(1),
    };
    return true;
  };

  currentNow = baseNow + 1_000;
  const completed = hub.completePendingSkillCast(connection, currentNow);
  hub.dispatchPendingSkillCast = originalDispatch;
  const persistedAtDispatch = dispatchObservation?.persisted;
  addAssertion(assertions, {
    id: 'W022-A22',
    area: 'lifecycle-cast-body',
    description: '到期后进入 cast_body，派发前资源已提交并持久化',
    actual: [
      completed,
      dispatchObservation?.connectionPhase,
      dispatchObservation?.pendingPhase,
      dispatchObservation?.resourcesCommitted,
      [
        persistedAtDispatch?.mp,
        persistedAtDispatch?.sp,
        persistedAtDispatch?.skillCooldowns,
      ],
    ],
    expected: [
      true,
      'cast_body',
      'cast_body',
      true,
      [89, 43, { 5841: baseNow + 21_000 }],
    ],
  });
  addAssertion(assertions, {
    id: 'W022-A23',
    area: 'resource-settlement',
    description: 'cast_body 精确提交 11 MP 与 7 SP，且先 MP 后 SP',
    actual: {
      commit: dispatchObservation?.commit,
      entityResources: dispatchObservation?.entityResources,
    },
    expected: {
      commit: {
        mpBefore: 100,
        mpCost: 11,
        mpAfter: 89,
        spBefore: 50,
        spCost: 7,
        spAfter: 43,
        cooldownKey: 5841,
        cooldownMs: 20_000,
        nextReadyAt: baseNow + 21_000,
        completedAt: baseNow + 1_000,
      },
      entityResources: [89, 43],
    },
  });
  addAssertion(assertions, {
    id: 'W022-A24',
    area: 'cooldown-key',
    description: '冷却以 ArtID 5841 为键并持续 20 秒，不写入 skillId 59',
    actual: {
      connection: dispatchObservation?.entityCooldowns,
      persisted: persistedAtDispatch?.skillCooldowns,
      skillIdAbsent: dispatchObservation?.entityCooldowns?.[59] === undefined,
    },
    expected: {
      connection: { 5841: baseNow + 21_000 },
      persisted: { 5841: baseNow + 21_000 },
      skillIdAbsent: true,
    },
  });

  const cleanupSnapshot = {
    pendingPhase: pending.phase,
    connectionPendingCast: connection.pendingCast,
    connectionCastPhase: connection.castPhase,
    entityPendingCastId: connection.entity.pendingCastId,
    lastCastCleanup: connection.lastCastCleanup,
  };
  addAssertion(assertions, {
    id: 'W022-A25',
    area: 'lifecycle-cleanup',
    description: '成功派发后 cleanup 清空未决状态并记录资源已提交',
    actual: [
      cleanupSnapshot.pendingPhase,
      cleanupSnapshot.connectionPendingCast,
      cleanupSnapshot.connectionCastPhase,
      cleanupSnapshot.entityPendingCastId,
      cleanupSnapshot.lastCastCleanup?.reason,
      cleanupSnapshot.lastCastCleanup?.resourcesCommitted,
      cleanupSnapshot.lastCastCleanup?.at,
    ],
    expected: ['cleanup', null, null, null, 'completed', true, baseNow + 1_000],
  });
  const processedAgain = hub.processPendingSkillCasts({
    runtime,
    now: baseNow + 1_001,
  });
  addAssertion(assertions, {
    id: 'W022-A26',
    area: 'lifecycle-cleanup',
    description: '完成清理后再次扫描不会重复扣费或派发',
    actual: {
      processedAgain,
      entity: [entity.mp, entity.sp],
      persisted: [
        database.getCharacter(1).mp,
        database.getCharacter(1).sp,
      ],
    },
    expected: {
      processedAgain: 0,
      entity: [89, 43],
      persisted: [89, 43],
    },
  });

  const insufficientPrepared = {
    ...prepared,
    artId: 5843,
    cooldownKey: 5843,
    cooldownMs: 11_000,
    castingTimeMs: 100,
    mpBefore: 89,
    mpCost: 1,
    spBefore: 43,
    spCost: 44,
  };
  const evidenceErrorsBefore = messages
    .filter((message) => message.type === 'error').length;
  const insufficientPending = hub.createPendingSkillCast(connection, {
    prepared: insufficientPrepared,
    skill,
    skillId: skill.id,
    targetContext: { target, mobRuntime: null },
    startedAt: currentNow,
  });
  currentNow += 100;
  const insufficientCompleted = hub.completePendingSkillCast(
    connection,
    currentNow,
  );
  const insufficientErrors = messages
    .filter((message) => message.type === 'error')
    .slice(evidenceErrorsBefore)
    .map((message) => message.payload.code);
  const persistedAfterInsufficient = database.getCharacter(1);
  addAssertion(assertions, {
    id: 'W022-A27',
    area: 'resource-failure',
    description: 'cast_body 资源不足时不部分扣 MP/SP、不添加冷却并清理未决态',
    actual: [
      insufficientCompleted,
      insufficientErrors,
      [entity.mp, entity.sp],
      entity.skillCooldowns,
      [
        persistedAfterInsufficient.mp,
        persistedAfterInsufficient.sp,
        persistedAfterInsufficient.skillCooldowns,
      ],
      insufficientPending?.phase,
      connection.lastCastCleanup?.reason,
      connection.lastCastCleanup?.resourcesCommitted,
      connection.pendingCast,
    ],
    expected: [
      false,
      ['INSUFFICIENT_SP'],
      [89, 43],
      { 5841: baseNow + 21_000 },
      [89, 43, { 5841: baseNow + 21_000 }],
      'cleanup',
      'INSUFFICIENT_SP',
      false,
      null,
    ],
  });

  const missingTarget = {
    id: 'mob:w022-dispatch-missing',
    mobId: 999_999,
    name: 'W022 已消失目标',
    hp: 50,
    maxHp: 50,
  };
  const dispatchFailurePrepared = {
    ...prepared,
    artId: 5842,
    cooldownKey: 5842,
    cooldownMs: 15_000,
    castingTimeMs: 100,
    mpBefore: 89,
    mpCost: 3,
    spBefore: 43,
    spCost: 2,
    target: missingTarget,
    hpBefore: missingTarget.hp,
    artBacked: false,
  };
  const failureStartIndex = messages.length;
  const dispatchFailurePending = hub.createPendingSkillCast(connection, {
    prepared: dispatchFailurePrepared,
    skill,
    skillId: skill.id,
    targetContext: { target: missingTarget, mobRuntime: null },
    startedAt: currentNow,
  });
  currentNow += 100;
  const dispatchFailureCompleted = hub.completePendingSkillCast(
    connection,
    currentNow,
  );
  const failureMessages = messages.slice(failureStartIndex);
  const failureError = failureMessages.find(
    (message) => (
      message.type === 'error'
      && message.payload.code === 'MOB_NOT_FOUND'
    ),
  );
  const failureEvent = failureMessages.find(
    (message) => (
      message.type === 'combat.event'
      && message.payload.stage === 'dispatch'
    ),
  );
  const persistedAfterDispatchFailure = database.getCharacter(1);
  addAssertion(assertions, {
    id: 'W022-A28',
    area: 'dispatch-failure',
    description: 'cast_body 后目标消失时派发失败不退款，仍扣费、进入 ArtID 冷却并清理',
    actual: [
      dispatchFailureCompleted,
      failureError?.payload.code,
      [
        entity.mp,
        entity.sp,
        entity.skillCooldowns,
      ],
      [
        persistedAfterDispatchFailure.mp,
        persistedAfterDispatchFailure.sp,
        persistedAfterDispatchFailure.skillCooldowns,
      ],
      dispatchFailurePending?.phase,
      connection.lastCastCleanup?.reason,
      connection.lastCastCleanup?.resourcesCommitted,
      connection.pendingCast,
    ],
    expected: [
      false,
      'MOB_NOT_FOUND',
      [86, 41, { 5841: baseNow + 21_000, 5842: baseNow + 16_200 }],
      [86, 41, { 5841: baseNow + 21_000, 5842: baseNow + 16_200 }],
      'cleanup',
      'dispatch_failed',
      true,
      null,
    ],
  });
  addAssertion(assertions, {
    id: 'W022-A29',
    area: 'dispatch-failure',
    description: '派发失败战斗事件保留零伤害语义、资源与 ArtID 冷却字段',
    actual: failureEvent && {
      targetId: failureEvent.payload.targetId,
      hit: failureEvent.payload.hit,
      missed: failureEvent.payload.missed,
      zeroDamage: failureEvent.payload.zeroDamage,
      damage: failureEvent.payload.damage,
      mpBefore: failureEvent.payload.mpBefore,
      mpCost: failureEvent.payload.mpCost,
      mpAfter: failureEvent.payload.mpAfter,
      spBefore: failureEvent.payload.spBefore,
      spCost: failureEvent.payload.spCost,
      spAfter: failureEvent.payload.spAfter,
      spDebited: failureEvent.payload.spDebited,
      cooldownKey: failureEvent.payload.cooldownKey,
      nextReadyAt: failureEvent.payload.nextReadyAt,
      lifecycle: failureEvent.payload.lifecycle,
    },
    expected: {
      targetId: missingTarget.id,
      hit: false,
      missed: true,
      zeroDamage: true,
      damage: 0,
      mpBefore: 89,
      mpCost: 3,
      mpAfter: 86,
      spBefore: 43,
      spCost: 2,
      spAfter: 41,
      spDebited: true,
      cooldownKey: 5842,
      nextReadyAt: baseNow + 16_200,
      lifecycle: {
        pendingAt: baseNow + 1_100,
        castBodyAt: baseNow + 1_200,
        castingTimeMs: 100,
        cleanupAfterDispatch: true,
      },
    },
  });

  return {
    positiveTime: {
      startedAt: baseNow,
      completedAt: baseNow + 1_000,
      pendingPhase: 'pending',
      castBodyPhase: 'cast_body',
      cleanupPhase: 'cleanup',
      mutexError: 'CAST_IN_PROGRESS',
      mp: { before: 100, cost: 11, after: 89 },
      sp: { before: 50, cost: 7, after: 43 },
      cooldown: {
        key: 5841,
        durationMs: 20_000,
        nextReadyAt: baseNow + 21_000,
      },
      cleanupReason: 'completed',
      resourcesCommitted: true,
    },
    insufficientResource: {
      code: 'INSUFFICIENT_SP',
      mpUnchanged: 89,
      spUnchanged: 43,
      cooldownUnchanged: { 5841: baseNow + 21_000 },
      cleanupReason: 'INSUFFICIENT_SP',
      resourcesCommitted: false,
    },
    dispatchFailure: {
      code: 'MOB_NOT_FOUND',
      completedAt: baseNow + 1_200,
      mp: { before: 89, cost: 3, after: 86 },
      sp: { before: 43, cost: 2, after: 41 },
      cooldown: {
        key: 5842,
        durationMs: 15_000,
        nextReadyAt: baseNow + 16_200,
      },
      noRefund: true,
      cleanupReason: 'dispatch_failed',
      resourcesCommitted: true,
    },
  };
}

function buildSourceAudit(assertions, runtimeVectors) {
  const dbSource = readRepoText('gayax-web/src/db.js');
  const realtimeSource = readRepoText('gayax-web/src/realtime.js');
  const engineSource = readRepoText('gayax-web/src/gameplay-engine.js');
  const w022TestSource = readRepoText(
    'gayax-web/test/rf-w022-skill-cast-runtime.test.js',
  );
  const combatArtTestSource = readRepoText(
    'gayax-web/test/combat-art.test.js',
  );
  const e99Evidence = readRepoText(E99_REPORT_PATH);
  const e128Evidence = readRepoText(E128_REPORT_PATH);

  const commitSource = sliceBetween(
    realtimeSource,
    '  commitPendingSkillCastResources(',
    '  handleSkillDispatchFailure(',
  );
  const completeSource = sliceBetween(
    realtimeSource,
    '  completePendingSkillCast(',
    '  processPendingSkillCasts(',
  );
  const dispatchSource = sliceBetween(
    realtimeSource,
    '  dispatchPendingSkillCast(',
    '  completePendingSkillCast(',
  );
  const cleanupSource = sliceBetween(
    realtimeSource,
    '  cleanupPendingSkillCast(',
    '  handleSkill(',
  );
  const handleSkillSource = sliceBetween(
    realtimeSource,
    '  handleSkill(',
    '  handleLearnSkill(',
  );
  const requireNotCastingSource = sliceBetween(
    realtimeSource,
    '  requireNotCasting(',
    '  createPendingSkillCast(',
  );

  const mpIndex = commitSource.indexOf('entity.mp = adjustCastResource(');
  const spIndex = commitSource.indexOf('entity.sp = adjustCastResource(');
  addAssertion(assertions, {
    id: 'W022-A30',
    area: 'source-resource-order',
    description: '资源提交源码先校验两项费用，再按 MP→SP 顺序扣除并写 ArtID 冷却',
    actual: [
      commitSource.includes('if (mpBefore < mpCost)'),
      commitSource.includes('if (spBefore < spCost)'),
      mpIndex >= 0 && spIndex > mpIndex,
      commitSource.includes(
        'const rawCooldownKey = prepared.cooldownKey ?? prepared.artId;',
      ),
      commitSource.includes('pending.resourcesCommitted = true;'),
    ],
    expected: [true, true, true, true, true],
  });

  const commitCallIndex = completeSource.indexOf(
    'this.commitPendingSkillCastResources(',
  );
  const emitIndex = completeSource.indexOf('this.emitPlayerUpdate(connection)');
  const persistIndex = completeSource.indexOf('this.persistConnection(connection)');
  const dispatchCallIndex = completeSource.indexOf(
    'this.dispatchPendingSkillCast(',
  );
  addAssertion(assertions, {
    id: 'W022-A31',
    area: 'source-lifecycle-order',
    description: 'completePendingSkillCast 固定为 cast_body→commit→emit/persist→dispatch→finally cleanup',
    actual: [
      completeSource.includes("pending.phase = 'cast_body'"),
      commitCallIndex >= 0
        && emitIndex > commitCallIndex
        && persistIndex > emitIndex
        && dispatchCallIndex > persistIndex,
      completeSource.includes('} finally {'),
      completeSource.includes(
        'this.cleanupPendingSkillCast(connection, cleanupReason, pending)',
      ),
    ],
    expected: [true, true, true, true],
  });

  const targetValidationIndex = dispatchSource.indexOf(
    'if (!target || Number(target.hp) <= 0)',
  );
  const resolveIndex = dispatchSource.indexOf('resolvePreparedSkillCast(');
  const shouldApplyIndex = dispatchSource.indexOf(
    'const shouldApplyDamage = result.hit === true',
  );
  const zeroBranchIndex = dispatchSource.indexOf('if (!shouldApplyDamage)');
  const damageEntityIndex = dispatchSource.indexOf('mobRuntime.damageEntity(');
  addAssertion(assertions, {
    id: 'W022-A32',
    area: 'source-guards',
    description: '派发阶段重检目标存在/HP，并以 hit/zeroDamage 门禁保护 damageEntity',
    actual: [
      targetValidationIndex >= 0
        && resolveIndex > targetValidationIndex
        && dispatchSource.includes("'MOB_NOT_FOUND'"),
      shouldApplyIndex >= 0
        && zeroBranchIndex > shouldApplyIndex
        && damageEntityIndex > zeroBranchIndex
        && dispatchSource.slice(zeroBranchIndex, damageEntityIndex)
          .includes('return true;'),
      dispatchSource.includes('spDebited: true'),
      dispatchSource.includes('cooldownKey: commit.cooldownKey'),
    ],
    expected: [true, true, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A33',
    area: 'source-cleanup',
    description: 'cleanup 只清理未决状态并记录提交事实，不改动 MP/SP/冷却也不退款',
    actual: [
      cleanupSource.includes('connection.pendingCast = null'),
      cleanupSource.includes('connection.castPhase = null'),
      cleanupSource.includes('delete connection.entity.pendingCastId'),
      cleanupSource.includes('resourcesCommitted: pending.resourcesCommitted'),
      cleanupSource.includes('entity.mp'),
      cleanupSource.includes('entity.sp'),
      cleanupSource.includes('skillCooldowns'),
      /refund/u.test(cleanupSource),
    ],
    expected: [
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
    ],
  });

  addAssertion(assertions, {
    id: 'W022-A34',
    area: 'source-art-forwarding',
    description: 'handleSkill 显式透传 payload.artId 并进入 pending→即时完成分支',
    actual: [
      handleSkillSource.includes("payload.artId !== undefined"),
      handleSkillSource.includes('artId: hasExplicitArt ? payload.artId : null'),
      handleSkillSource.includes('this.createPendingSkillCast(connection, {'),
      handleSkillSource.includes('pending.castingTimeMs <= 0'),
      handleSkillSource.includes('this.completePendingSkillCast(connection, now)'),
    ],
    expected: [true, true, true, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A35',
    area: 'source-mutex',
    description: '技能、普攻与传送均复用 requireNotCasting 并在到期前阻止重入',
    actual: [
      countOccurrences(
        realtimeSource,
        'this.requireNotCasting(connection, now)',
      ) >= 3,
      requireNotCastingSource.includes('pending.dueAt <= Number(now)'),
      requireNotCastingSource.includes(
        'this.completePendingSkillCast(connection, Number(now))',
      ),
      requireNotCastingSource.includes("'CAST_IN_PROGRESS'"),
    ],
    expected: [true, true, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A36',
    area: 'source-interrupts',
    description: '死亡、重生与断线路径均调用 cleanupPendingSkillCast 且不结算资源',
    actual: [
      realtimeSource.includes(
        "this.cleanupPendingSkillCast(connection, 'death')",
      ),
      realtimeSource.includes(
        "this.cleanupPendingSkillCast(connection, 'respawn')",
      ),
      realtimeSource.includes(
        "this.cleanupPendingSkillCast(connection, 'disconnect')",
      ),
      realtimeSource.includes('this.processPendingSkillCasts({'),
    ],
    expected: [true, true, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A37',
    area: 'source-cooldown-persistence',
    description: '重连、运行态、广播快照与存储均过滤并写回未过期冷却',
    actual: [
      realtimeSource.includes(
        'normalizeSkillCooldowns(character.skillCooldowns, now)',
      ),
      realtimeSource.includes('skillCooldowns: { ...character.skillCooldowns }'),
      realtimeSource.includes('skillCooldowns,\n        });'),
      countOccurrences(
        dbSource,
        'skill_cooldowns_json = COALESCE(?, skill_cooldowns_json)',
      ),
      dbSource.includes('function parseSkillCooldowns(raw)'),
      dbSource.includes(
        'skillCooldowns: parseSkillCooldowns(row.skill_cooldowns_json)',
      ),
    ],
    expected: [true, true, true, 2, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A38',
    area: 'evidence-boundary',
    description: 'E128-C08 与 E99 证据文本明确 pending 不扣费、cast_body 扣费且不退款',
    actual: [
      e128Evidence.includes('E128-C08'),
      e128Evidence.includes('pending cast 不扣'),
      e128Evidence.includes('cast_body'),
      e128Evidence.includes('MP->SP'),
      e128Evidence.includes('cleanup/interrupt/delete'),
      e128Evidence.includes('不退款'),
      e99Evidence.includes('ArtID'),
      e99Evidence.includes('cast_body'),
    ],
    expected: [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ],
  });

  addAssertion(assertions, {
    id: 'W022-A39',
    area: 'engine-boundary',
    description: '引擎边界如实保留正施法 fixture、cast_body 重检与未闭合阶段',
    actual: [
      GAMEPLAY_RULES.temporary.e99ArtRuntimeBoundaries.includes(
        'all 17 closed whitelist Arts have castingTime=0',
      ),
      GAMEPLAY_RULES.temporary.e99ArtRuntimeBoundaries.includes(
        'contract-tested with an internal fixture',
      ),
      GAMEPLAY_RULES.temporary.e99ArtRuntimeBoundaries.includes(
        'not the full range/direction/lock state',
      ),
      GAMEPLAY_RULES.temporary.e99ArtRuntimeBoundaries.includes(
        'zone/national filtering, component consumption, and bullet/schedule/event',
      ),
      engineSource.includes('E99_ART_RUNTIME_BOUNDARIES'),
    ],
    expected: [true, true, true, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A40',
    area: 'test-evidence',
    description: 'W022 运行态测试覆盖生命周期、零伤害/未命中、死亡/断线及 ArtID 冷却',
    actual: [
      w022TestSource.includes('pending→cast_body→cleanup'),
      w022TestSource.includes('spDebited, true'),
      w022TestSource.includes('cooldownKey, TEST_ART_ID'),
      w022TestSource.includes('INSUFFICIENT_SP'),
      w022TestSource.includes('MOB_NOT_FOUND'),
      w022TestSource.includes('E84_DAMAGE_REDUCED_TO_ZERO'),
      w022TestSource.includes('damageEntityCalls, 0'),
      w022TestSource.includes("lastCastCleanup.reason, 'death'"),
      w022TestSource.includes("lastCastCleanup.reason, 'disconnect'"),
      w022TestSource.includes('skill_cooldowns_json'),
    ],
    expected: [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ],
  });

  addAssertion(assertions, {
    id: 'W022-A41',
    area: 'test-evidence',
    description: 'combat-art 集成测试已迁移为 SP 扣减、ArtID 冷却键与持久化断言',
    actual: [
      combatArtTestSource.includes('event.payload.spDebited, true'),
      combatArtTestSource.includes('event.payload.cooldownKey, 6034'),
      combatArtTestSource.includes('connection.entity.skillCooldowns[60], undefined'),
      combatArtTestSource.includes('persisted.skillCooldowns[6034]'),
    ],
    expected: [true, true, true, true],
  });

  addAssertion(assertions, {
    id: 'W022-A42',
    area: 'runtime-vectors',
    description: '确定性运行态夹具闭合正施法、资源不足与派发失败三条向量',
    actual: [
      runtimeVectors.positiveTime.resourcesCommitted,
      runtimeVectors.positiveTime.mutexError,
      runtimeVectors.insufficientResource.code,
      runtimeVectors.insufficientResource.resourcesCommitted,
      runtimeVectors.dispatchFailure.code,
      runtimeVectors.dispatchFailure.noRefund,
      runtimeVectors.dispatchFailure.resourcesCommitted,
    ],
    expected: [
      true,
      'CAST_IN_PROGRESS',
      'INSUFFICIENT_SP',
      false,
      'MOB_NOT_FOUND',
      true,
      true,
    ],
  });
}

export function buildSkillCastRuntimeContract() {
  const assertions = [];
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-rf-w022-contract-'),
  );
  let database = null;
  let runtimeVectors;
  try {
    const databaseExercise = exerciseDatabaseContract(directory, assertions);
    database = databaseExercise.database;
    runtimeVectors = createHubFixture(database, assertions);
  } finally {
    database?.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }

  const artIds = E99_SKILL_ART_IDENTITY.whitelist.artIds;
  const whitelistRows = E99_SKILL_ART_WHITELIST_ROWS;
  const castingTimes = whitelistRows.map((row) => row.castingTime);

  addAssertion(assertions, {
    id: 'W022-A01',
    area: 'art-whitelist',
    description: 'E99 白名单精确保留 17 行 Art',
    actual: [
      E99_SKILL_ART_IDENTITY.whitelist.count,
      whitelistRows.length,
    ],
    expected: [17, 17],
  });
  addAssertion(assertions, {
    id: 'W022-A02',
    area: 'art-whitelist',
    description: '白名单仅覆盖 Skill 59 与 Skill 60',
    actual: [
      E99_SKILL_ART_IDENTITY.whitelist.skillIds,
      getSkillRuntimeState(59).castable,
      getSkillRuntimeState(60).castable,
      getSkillRuntimeState(59).effectStatus,
    ],
    expected: [[59, 60], true, true, 'MAPPED_E99_ART_WHITELIST'],
  });
  addAssertion(assertions, {
    id: 'W022-A03',
    area: 'art-whitelist',
    description: 'Skill59/60 ArtID 集合与 E99 身份表完全一致',
    actual: [
      [...artIds],
      [...whitelistRows.map((row) => row.artId)],
    ],
    expected: [
      [
        5841, 5842, 5843, 5844, 5845,
        5846, 5847, 5848, 5849, 5850,
        6034, 6035, 6036, 6037, 6038,
        6039, 6040,
      ],
      [
        5841, 5842, 5843, 5844, 5845,
        5846, 5847, 5848, 5849, 5850,
        6034, 6035, 6036, 6037, 6038,
        6039, 6040,
      ],
    ],
  });
  addAssertion(assertions, {
    id: 'W022-A04',
    area: 'art-timing',
    description: '当前 17 行白名单 Art 的 castingTime 全为 0',
    actual: {
      length: castingTimes.length,
      unique: [...new Set(castingTimes)],
      allZero: castingTimes.every((value) => value === 0),
    },
    expected: { length: 17, unique: [0], allZero: true },
  });
  addAssertion(assertions, {
    id: 'W022-A05',
    area: 'art-timing',
    description: '引擎只暴露 Skill59/60 主动映射且声明 0 castingTime',
    actual: [
      Object.keys(GAMEPLAY_RULES.skillEffects).map(Number),
      [59, 60].map((skillId) => [
        GAMEPLAY_RULES.skillEffects[skillId].castingTime,
        GAMEPLAY_RULES.skillEffects[skillId].castingTimeMs,
        GAMEPLAY_RULES.skillEffects[skillId].evidenceSource,
      ]),
    ],
    expected: [
      [59, 60],
      [
        [0, 0, E99_SKILL_RUNTIME_SOURCE],
        [0, 0, E99_SKILL_RUNTIME_SOURCE],
      ],
    ],
  });
  addAssertion(assertions, {
    id: 'W022-A06',
    area: 'resource-cost',
    description: 'E128 费用公式向量与 clamp/trunc 合同保持一致',
    actual: [
      resolveE99CastCost(150, 0),
      resolveE99CastCost(1, -50),
      resolveE99CastCost(100, 50),
      resolveE99CastCost(10, 80),
    ],
    expected: [149, 1, 49, 2],
  });

  buildSourceAudit(assertions, runtimeVectors);

  const openResiduals = RESIDUALS.filter(
    (entry) => entry.status === 'open',
  );
  addAssertion(assertions, {
    id: 'W022-A43',
    area: 'residual-ledger',
    description: '残余台账保留 6 项开放边界，不宣称原服运行态或整体 1:1',
    actual: [
      RESIDUALS.map((entry) => entry.id),
      openResiduals.length,
      RESIDUALS.every((entry) => entry.status === 'open'),
    ],
    expected: [
      [
        'RF-W022-R01',
        'RF-W022-R02',
        'RF-W022-R03',
        'RF-W022-R04',
        'RF-W022-R05',
        'RF-W022-R06',
      ],
      6,
      true,
    ],
  });

  assertions.sort((left, right) => left.id.localeCompare(right.id));
  const passedAssertions = assertions.filter((entry) => entry.passed).length;
  const failedAssertions = assertions.length - passedAssertions;
  const document = {
    schema: SKILL_CAST_RUNTIME_SCHEMA,
    task: SKILL_CAST_RUNTIME_TASK,
    issue: SKILL_CAST_RUNTIME_ISSUE,
    generatedAt: SKILL_CAST_RUNTIME_TIMESTAMP,
    status: SKILL_CAST_RUNTIME_STATUS,
    boundary: SKILL_CAST_RUNTIME_BOUNDARY,
    sourceEvidence: SOURCE_EVIDENCE.map((entry) => ({ ...entry })),
    inputs: collectInputs(),
    summary: {
      assertions: assertions.length,
      passedAssertions,
      failedAssertions,
      openResidualCount: openResiduals.length,
      whitelistArtCount: whitelistRows.length,
      runtimeVectorCount: 3,
    },
    contract: {
      artWhitelist: {
        skillIds: [...E99_SKILL_ART_IDENTITY.whitelist.skillIds],
        artIds: [...artIds],
        castingTimeTicks: castingTimes,
        allCastingTimeZero: castingTimes.every((value) => value === 0),
      },
      persistence: {
        column: 'characters.skill_cooldowns_json',
        keyRule: 'positive-safe-integer-ArtID',
        valueRule: 'positive-finite-ready-at-ms',
        expiredFilter: 'readyAt <= now removed on connect',
        coalesceOnUndefined: true,
        corruptJsonFallback: {},
      },
      lifecycle: {
        states: ['pending', 'cast_body', 'cleanup'],
        debitAt: 'cast_body',
        resourceOrder: ['MP', 'SP'],
        postCommitOrder: [
          'emit-player-update',
          'persist-runtime',
          'dispatch-skill',
          'cleanup',
        ],
        mutexError: 'CAST_IN_PROGRESS',
        inFlightFields: [
          'connection.pendingCast',
          'connection.castPhase',
          'connection.entity.pendingCastId',
        ],
      },
      cooldown: {
        canonicalKey: 'ArtID',
        storageKey: 'characters.skill_cooldowns_json',
        legacyPrepareFallback: 'skillId-adapter-only',
        durationSource: 'prepared.cooldownMs',
      },
      failurePolicy: {
        pendingSideEffects: 'none',
        insufficientResources: 'all-or-nothing-before-MP-SP',
        dispatchFailureRefund: false,
        cleanupRefund: false,
        interruptDebit: false,
        zeroDamageCallsDamageEntity: false,
        missCallsDamageEntity: false,
      },
      guardLocations: {
        targetRevalidation: 'after resource commit; dispatch checks existence and HP only',
        death: 'handlePlayerDeath cleanup',
        respawn: 'respawnConnection cleanup',
        disconnect: 'GameHub.disconnect cleanup',
      },
      runtimeVectors,
    },
    assertions,
    residuals: RESIDUALS.map((entry) => ({ ...entry })),
  };
  assert.equal(
    failedAssertions,
    0,
    `failed RF-W022 assertions: ${assertions
      .filter((entry) => !entry.passed)
      .map((entry) => entry.id)
      .join(', ')}`,
  );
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

export function renderSkillCastRuntimeMarkdown(contract) {
  const positive = contract.contract.runtimeVectors.positiveTime;
  const insufficient = contract.contract.runtimeVectors.insufficientResource;
  const dispatchFailure = contract.contract.runtimeVectors.dispatchFailure;
  const lines = [];
  lines.push('# RF-W022 技能施法生命周期、ArtID 冷却与零伤害门禁合同');
  lines.push('');
  lines.push('> [!summary]');
  lines.push(
    `> 本文件由 \`scripts/verify-rf-w022-skill-cast-runtime.mjs\` 从当前代码、`
      + `数据库夹具与运行态方法实时生成；`
      + ` ${contract.summary.passedAssertions}/${contract.summary.assertions} 项断言通过，`
      + ` ${contract.summary.failedAssertions} 项失败。`,
  );
  lines.push('>');
  lines.push(`> 边界：${contract.boundary}。`);
  lines.push('');
  lines.push('## 原版证据与实现口径');
  lines.push('');
  lines.push(markdownTable(
    ['证据', '定位', '本轮消费范围'],
    contract.sourceEvidence.map((entry) => [
      entry.id,
      entry.path,
      entry.scope,
    ]),
  ));
  lines.push('');
  lines.push('## 固定合同');
  lines.push('');
  lines.push(
    '- 白名单只有 Skill `59/60` 的 17 行 Art；当前 Art 表 `castingTime` 全为 `0`，正施法时序明确使用内部 fixture。',
  );
  lines.push(
    '- `DoUpStartCast` 对应 pending 只记录成本与目标快照，不扣 MP/SP、不写冷却；`cast_body` 先重检费用再按 MP→SP 提交，派发阶段随后重检目标存在与 HP。',
  );
  lines.push(
    '- `cast_body` 提交后先发 player update、持久化运行态，再派发效果；派发失败或目标消失不退款。当前运行态接入死亡、重生、断线 cleanup，E128 对 interrupt/delete 的不退款要求保留在证据边界。',
  );
  lines.push(
    '- 冷却键固定为 ArtID，写入 `characters.skill_cooldowns_json`；重连只保留正整数键且 `readyAt > now` 的条目。',
  );
  lines.push(
    '- pending 未到期时技能、普攻与传送均以 `CAST_IN_PROGRESS` 互斥；死亡、重生、断线直接清理 pending 且零扣费、无冷却。',
  );
  lines.push(
    '- 未命中与伤害降至零只在完成资源结算与冷却后广播零伤害事件，不调用 `mobRuntime.damageEntity`；目标在 `cast_body` 消失返回 `MOB_NOT_FOUND`。',
  );
  lines.push(
    '- `cast_body` 仅重检目标存在与 HP，完整 range/direction/lock、Zone/National、组件消耗与 bullet/schedule/event 阶段仍留在残余台账。',
  );
  lines.push('');
  lines.push('## 运行态合同向量');
  lines.push('');
  lines.push(markdownTable(
    ['向量', '时间/费用', '结果', '清理'],
    [
      [
        '正施法 fixture',
        `pending ${positive.startedAt} → cast_body ${positive.completedAt}；`
          + `MP ${positive.mp.before}→${positive.mp.after}（-${positive.mp.cost}），`
          + `SP ${positive.sp.before}→${positive.sp.after}（-${positive.sp.cost}）`,
        `冷却键 ${positive.cooldown.key} / ${positive.cooldown.durationMs}ms / readyAt ${positive.cooldown.nextReadyAt}`,
        `${positive.cleanupReason} / committed=${positive.resourcesCommitted}`,
      ],
      [
        '资源不足',
        `SP 需求高于当前值，MP/SP 保持 ${insufficient.mpUnchanged}/${insufficient.spUnchanged}`,
        insufficient.code,
        `${insufficient.cleanupReason} / committed=${insufficient.resourcesCommitted}`,
      ],
      [
        '派发失败',
        `目标消失；MP ${dispatchFailure.mp.before}→${dispatchFailure.mp.after}，`
          + `SP ${dispatchFailure.sp.before}→${dispatchFailure.sp.after}`,
        `${dispatchFailure.code} / noRefund=${dispatchFailure.noRefund} / `
          + `ArtID ${dispatchFailure.cooldown.key} readyAt=${dispatchFailure.cooldown.nextReadyAt}`,
        `${dispatchFailure.cleanupReason} / committed=${dispatchFailure.resourcesCommitted}`,
      ],
    ],
  ));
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
  lines.push('## 产物与读回');
  lines.push('');
  lines.push(
    '- exact-set：目录只允许 `manifest.json`、`skill-cast-runtime-contract.json`、`skill-cast-runtime-contract.md` 三个普通文件。',
  );
  lines.push(
    '- `manifest.json` 排除自身，记录两份报告与全部输入文件的字节数、SHA-256。',
  );
  lines.push(
    '- 无参或 `--verify` 会 live 重算并逐字节比较；额外文件、缺失文件、目录、符号链接或 junction 均拒绝。',
  );
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check scripts/verify-rf-w022-skill-cast-runtime.mjs');
  lines.push(
    'node --test --test-reporter=spec test/rf-w022-skill-cast-runtime-verifier.test.js',
  );
  lines.push('node scripts/verify-rf-w022-skill-cast-runtime.mjs --write');
  lines.push('node scripts/verify-rf-w022-skill-cast-runtime.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function artifactManifest(contract, contractText, markdownText) {
  const contractBuffer = Buffer.from(contractText, 'utf8');
  const markdownBuffer = Buffer.from(markdownText, 'utf8');
  return {
    schema: SKILL_CAST_RUNTIME_MANIFEST_SCHEMA,
    task: SKILL_CAST_RUNTIME_TASK,
    issue: SKILL_CAST_RUNTIME_ISSUE,
    generatedAt: contract.generatedAt,
    status: contract.status,
    boundary: contract.boundary,
    selfExcluded: SKILL_CAST_RUNTIME_MANIFEST_NAME,
    expectedFiles: [...SKILL_CAST_RUNTIME_ARTIFACT_NAMES],
    files: {
      [SKILL_CAST_RUNTIME_CONTRACT_NAME]: {
        bytes: contractBuffer.length,
        sha256: sha256(contractBuffer),
      },
      [SKILL_CAST_RUNTIME_MARKDOWN_NAME]: {
        bytes: markdownBuffer.length,
        sha256: sha256(markdownBuffer),
      },
    },
    inputs: contract.inputs.map((entry) => ({ ...entry })),
    summary: { ...contract.summary },
  };
}

function validateContract(contract) {
  assert.equal(contract?.schema, SKILL_CAST_RUNTIME_SCHEMA);
  assert.equal(contract?.task, SKILL_CAST_RUNTIME_TASK);
  assert.equal(contract?.issue, SKILL_CAST_RUNTIME_ISSUE);
  assert.equal(contract?.generatedAt, SKILL_CAST_RUNTIME_TIMESTAMP);
  assert.equal(contract?.boundary, SKILL_CAST_RUNTIME_BOUNDARY);
  assert.equal(contract?.summary?.failedAssertions, 0);
  assert.ok(contract?.summary?.assertions >= 40);
  assert.ok(
    contract.assertions.every((entry) => entry.passed === true),
  );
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
        missingExpectedEntries: [...SKILL_CAST_RUNTIME_ARTIFACT_NAMES],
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
    (name) => !SKILL_CAST_RUNTIME_ARTIFACT_NAMES.includes(name),
  );
  const expectedNonRegularEntries = dirents.filter((name) => {
    if (!SKILL_CAST_RUNTIME_ARTIFACT_NAMES.includes(name)) return false;
    const entryStat = fs.lstatSync(path.join(outputDirectory, name));
    return entryStat.isSymbolicLink() || !entryStat.isFile();
  });
  const missingExpectedEntries = SKILL_CAST_RUNTIME_ARTIFACT_NAMES.filter(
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

export function serializeSkillCastRuntimeContract(contract) {
  validateContract(contract);
  return stableJson(contract);
}

export function writeSkillCastRuntimeArtifacts({
  contract = buildSkillCastRuntimeContract(),
  outputDirectory = SKILL_CAST_RUNTIME_OUTPUT_DIRECTORY,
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
  const contractText = serializeSkillCastRuntimeContract(contract);
  const markdownText = renderSkillCastRuntimeMarkdown(contract);
  const manifest = artifactManifest(contract, contractText, markdownText);
  const manifestText = stableJson(manifest);
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(outputDirectory, SKILL_CAST_RUNTIME_CONTRACT_NAME),
    contractText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, SKILL_CAST_RUNTIME_MARKDOWN_NAME),
    markdownText,
    'utf8',
  );
  fs.writeFileSync(
    path.join(outputDirectory, SKILL_CAST_RUNTIME_MANIFEST_NAME),
    manifestText,
    'utf8',
  );
  const after = inspectOutputDirectory(outputDirectory);
  assert.deepEqual(
    after.entries,
    [...SKILL_CAST_RUNTIME_ARTIFACT_NAMES],
    'written output set mismatch',
  );
  return {
    status: 'written',
    outputDirectory,
    manifestPath: path.join(
      outputDirectory,
      SKILL_CAST_RUNTIME_MANIFEST_NAME,
    ),
    manifest,
    files: Object.keys(manifest.files),
  };
}

export function verifySkillCastRuntimeArtifacts({
  contract = buildSkillCastRuntimeContract(),
  outputDirectory = SKILL_CAST_RUNTIME_OUTPUT_DIRECTORY,
} = {}) {
  validateContract(contract);
  const contractExpected = serializeSkillCastRuntimeContract(contract);
  const markdownExpected = renderSkillCastRuntimeMarkdown(contract);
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
    [...SKILL_CAST_RUNTIME_ARTIFACT_NAMES],
    `expected exact output entries ${SKILL_CAST_RUNTIME_ARTIFACT_NAMES.join(', ')}`,
  );

  const contractBuffer = fs.readFileSync(
    path.join(outputDirectory, SKILL_CAST_RUNTIME_CONTRACT_NAME),
  );
  const markdownBuffer = fs.readFileSync(
    path.join(outputDirectory, SKILL_CAST_RUNTIME_MARKDOWN_NAME),
  );
  const manifestBuffer = fs.readFileSync(
    path.join(outputDirectory, SKILL_CAST_RUNTIME_MANIFEST_NAME),
  );
  let manifest;
  try {
    manifest = JSON.parse(manifestBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`manifest.json is not valid JSON: ${error.message}`);
  }
  assert.equal(manifest.schema, SKILL_CAST_RUNTIME_MANIFEST_SCHEMA);
  assert.equal(manifest.task, SKILL_CAST_RUNTIME_TASK);
  assert.equal(manifest.issue, SKILL_CAST_RUNTIME_ISSUE);
  assert.equal(manifest.generatedAt, SKILL_CAST_RUNTIME_TIMESTAMP);
  assert.equal(manifest.status, SKILL_CAST_RUNTIME_STATUS);
  assert.equal(manifest.boundary, SKILL_CAST_RUNTIME_BOUNDARY);
  assert.equal(manifest.selfExcluded, SKILL_CAST_RUNTIME_MANIFEST_NAME);
  assert.deepEqual(
    manifest.expectedFiles,
    [...SKILL_CAST_RUNTIME_ARTIFACT_NAMES],
  );
  const reportFileNames = [
    SKILL_CAST_RUNTIME_CONTRACT_NAME,
    SKILL_CAST_RUNTIME_MARKDOWN_NAME,
  ];
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...reportFileNames].sort(),
  );
  assert.equal(
    Object.hasOwn(manifest.files, SKILL_CAST_RUNTIME_MANIFEST_NAME),
    false,
  );
  const actualFiles = {
    [SKILL_CAST_RUNTIME_CONTRACT_NAME]: contractBuffer,
    [SKILL_CAST_RUNTIME_MARKDOWN_NAME]: markdownBuffer,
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
    'skill-cast-runtime-contract.json differs from live recomputation',
  );
  assert.equal(
    markdownBuffer.toString('utf8'),
    markdownExpected,
    'skill-cast-runtime-contract.md differs from live recomputation',
  );
  return {
    status: 'verified',
    outputDirectory,
    boundary: contract.boundary,
    filesChecked: SKILL_CAST_RUNTIME_ARTIFACT_NAMES.length,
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

export function parseSkillCastRuntimeCliArgs(argv = []) {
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
    'Usage: node scripts/verify-rf-w022-skill-cast-runtime.mjs [--write|--verify|--help]',
    '',
    '  --write   write skill-cast-runtime-contract.json, skill-cast-runtime-contract.md and manifest.json',
    '  --verify  live-recompute and byte-verify the exact three-file artifact set',
    '  --help    show this help',
    '',
    'No arguments: readback-only verification, identical to --verify.',
    `Boundary: ${SKILL_CAST_RUNTIME_BOUNDARY}`,
    '',
  ].join('\n');
}

export function runSkillCastRuntimeCli(argv = [], {
  outputDirectory = SKILL_CAST_RUNTIME_OUTPUT_DIRECTORY,
  contract,
  stdout = process.stdout.write.bind(process.stdout),
  stderr = process.stderr.write.bind(process.stderr),
} = {}) {
  let options;
  try {
    options = parseSkillCastRuntimeCliArgs(argv);
  } catch (error) {
    stderr(`${error.message}\n`);
    return { mode: 'error', exitCode: 1, error: error.message };
  }
  if (options.help) {
    stdout(helpText());
    return { mode: 'help', exitCode: 0 };
  }
  try {
    const selectedContract = contract ?? buildSkillCastRuntimeContract();
    if (options.write) {
      const written = writeSkillCastRuntimeArtifacts({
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
    const verified = verifySkillCastRuntimeArtifacts({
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
  const result = runSkillCastRuntimeCli(process.argv.slice(2));
  if (result.exitCode !== 0) process.exitCode = result.exitCode;
}
