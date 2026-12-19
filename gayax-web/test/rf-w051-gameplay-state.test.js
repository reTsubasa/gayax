import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { GAMEPLAY_RULES } from '../src/gameplay-engine.js';
import {
  ORIGINAL_KEY_MODIFIER_MASKS,
  ORIGINAL_SPACE_INPUT_CONTRACT,
  isKeyupActionAllowed,
  jumpRejectionMessage,
  keyboardModifierMask,
  modifierMaskMatches,
  resolveKeyboardCommand,
  resolveModifierKeyBinding,
} from '../public/input-keymap.js';
import {
  RF_W051_EVIDENCE,
  RF_W051_MAX_COOLDOWN_HORIZON_MS,
  RF_W051_PENDING_COMBAT_TTL_MS,
  RF_W051_SCHEMA,
  activeAuthoritativeCooldownKeys,
  beginOptimisticSkillCooldown,
  beginPendingCombat,
  buildSkillArtAssociations,
  clearAllOptimisticSkillCooldowns,
  clearOptimisticSkillCooldown,
  createPendingCombatRequest,
  createSkillCooldownState,
  effectiveSkillCooldown,
  formatSkillActionDetail,
  formatSkillCooldownLabel,
  formatSkillCostLabel,
  isPendingCombatActive,
  markPendingCombatCommitted,
  normalizeCooldownSnapshot,
  pendingCombatMatchesEvent,
  projectAuthoritativeExperience,
  reconcileAuthoritativePlayer,
  reconcileCombatCooldownEvent,
  reconcileSkillCooldowns,
  reduceCombatError,
  resolveSkillAvailability,
} from '../public/rf-w051-gameplay-state.js';
import {
  resolveSkillPresentation,
  selectActionBarSkills,
} from '../public/skill-ui.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const NOW = 1_800_000_000_000;
const effects = GAMEPLAY_RULES.skillEffects;
const runtimeCatalog = GAMEPLAY_RULES.skillRuntime;
const cooldownContext = { effects, runtimeCatalog, now: NOW };

function readWebFile(...segments) {
  return fs.readFileSync(path.join(webRoot, ...segments), 'utf8');
}

function blockBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.ok(start >= 0, `missing marker: ${startMarker}`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(end > start, `missing end marker: ${endMarker}`);
  return source.slice(start, end);
}

test('RF-W051 合同、资源/技能文案与旧 detailLabel 兼容', () => {
  assert.equal(RF_W051_SCHEMA, 'gayax-rf-w051-gameplay-state-v1');
  assert.equal(RF_W051_PENDING_COMBAT_TTL_MS, 5_000);
  assert.equal(RF_W051_EVIDENCE.playerLevelCap, 100);
  assert.match(RF_W051_EVIDENCE.skillCostSource, /Skill 59\/60/u);

  assert.equal(
    formatSkillCostLabel({ mpCost: 12, spCost: 8 }),
    '消耗 12 MP + 8 SP',
  );
  assert.equal(formatSkillCostLabel({ mpCost: 0, spCost: 8 }), '消耗 8 SP');
  assert.equal(formatSkillCostLabel({}), '消耗 0');
  assert.equal(
    formatSkillCooldownLabel({ cooldownMs: 20_000 }),
    '冷却 20.0 秒',
  );
  assert.equal(
    formatSkillActionDetail({ mpCost: 12, spCost: 8, cooldownMs: 2_500 }),
    '消耗 12 MP + 8 SP · 冷却 2.5 秒',
  );

  const skill59 = resolveSkillPresentation(59, {
    runtimeCatalog,
    effects,
  });
  assert.equal(skill59.detailLabel, '消耗 0 MP · 冷却 20.0 秒');
  assert.equal(skill59.costLabel, '消耗 8 SP');
  assert.equal(skill59.cooldownLabel, '冷却 20.0 秒');
  assert.equal(skill59.actionDetailLabel, '消耗 8 SP · 冷却 20.0 秒');

  const skill60 = resolveSkillPresentation(60, {
    runtimeCatalog,
    effects,
  });
  assert.equal(skill60.detailLabel, '消耗 0 MP · 冷却 15.0 秒');
  assert.equal(skill60.actionDetailLabel, '消耗 7 SP · 冷却 15.0 秒');
  assert.deepEqual(
    selectActionBarSkills(
      [
        { skillId: 53, level: 1 },
        { skillId: 59, level: 1 },
        { skillId: 60, level: 12 },
      ],
      { runtimeCatalog, effects, limit: 9 },
    ).map((entry) => entry.skillId),
    [59, 60],
  );
});

test('权威 HP/MP/SP 与双经验字段投影覆盖部分更新、钳制和越界拒绝', () => {
  const current = Object.freeze({
    hp: 100,
    maxHp: 100,
    mp: 50,
    maxMp: 50,
    sp: 40,
    maxSp: 40,
    level: 12,
    xp: 345,
    xpRequired: 1_000,
    xpInLevel: 345,
    xpRemaining: 655,
    xpPercent: 34.5,
    skillXp: 120,
    skillXpPortion: 40,
    skillLevel: 4,
    skillLevelCap: 20,
    skillXpInLevel: 10,
    skillXpRequired: 80,
    skillXpTotalRequired: 400,
    skillXpRemaining: 70,
    skillXpPercent: 12.5,
  });
  const incoming = Object.freeze({
    hp: 80,
    maxHp: 120,
    mp: 30,
    maxMp: 60,
    sp: 20,
    maxSp: 45,
    level: 13,
    xp: 420,
    xpRequired: 1_200,
    xpInLevel: 420,
    xpRemaining: 780,
    xpPercent: 35,
    skillXp: 140,
    skillXpPortion: 35,
    skillLevel: 5,
    skillLevelCap: 21,
    skillXpInLevel: 20,
    skillXpRequired: 90,
    skillXpTotalRequired: 450,
    skillXpRemaining: 70,
    skillXpPercent: 22.22,
  });
  const projection = reconcileAuthoritativePlayer(current, incoming);
  assert.equal(projection.ok, true);
  assert.equal(projection.applied, true);
  assert.equal(Object.isFrozen(projection.fields), true);
  assert.equal(projection.fields.hp, 80);
  assert.equal(projection.fields.maxHp, 120);
  assert.equal(projection.fields.mp, 30);
  assert.equal(projection.fields.sp, 20);
  assert.equal(projection.fields.level, 13);
  assert.equal(projection.fields.xpRequired, 1_200);
  assert.equal(projection.fields.skillLevelCap, 21);
  assert.equal(projection.fields.skillXpPercent, 22.22);
  assert.deepEqual(projection.diagnostics.rejectedFields, []);

  const partialHp = reconcileAuthoritativePlayer(current, { hp: 77 });
  assert.equal(partialHp.ok, true);
  assert.equal(partialHp.fields.hp, 77);
  assert.equal(partialHp.fields.maxHp, 100);
  assert.equal(partialHp.fields.mp, 50);
  assert.deepEqual(partialHp.diagnostics.acceptedFields, ['hp']);

  const maxReduced = reconcileAuthoritativePlayer(current, { maxHp: 60 });
  assert.equal(maxReduced.ok, true);
  assert.equal(maxReduced.fields.maxHp, 60);
  assert.equal(maxReduced.fields.hp, 60);
  assert.ok(
    maxReduced.diagnostics.reasons.includes('hp-clamped-to-maxHp'),
  );

  const inconsistentPair = reconcileAuthoritativePlayer(current, {
    hp: 120,
    maxHp: 100,
  });
  assert.equal(inconsistentPair.ok, false);
  assert.equal(inconsistentPair.fields.hp, 100);
  assert.equal(inconsistentPair.fields.maxHp, 100);
  assert.deepEqual(inconsistentPair.diagnostics.rejectedFields, [
    'hp',
    'maxHp',
  ]);
  assert.ok(
    inconsistentPair.diagnostics.reasons.includes('hp-above-maxHp'),
  );

  const malformed = reconcileAuthoritativePlayer(current, {
    hp: '80',
    maxHp: -1,
    mp: 30,
    maxMp: 60,
    level: 101,
    xp: -1,
    xpPercent: 101,
    skillXpPortion: 101,
    skillLevel: 0,
  });
  assert.equal(malformed.ok, false);
  assert.equal(malformed.applied, true);
  assert.equal(malformed.fields.hp, 100);
  assert.equal(malformed.fields.maxHp, 100);
  assert.equal(malformed.fields.mp, 30);
  assert.equal(malformed.fields.maxMp, 60);
  assert.equal(malformed.fields.level, 12);
  assert.equal(malformed.fields.xp, 345);
  assert.equal(malformed.fields.xpPercent, 34.5);
  for (const field of [
    'hp',
    'maxHp',
    'level',
    'xp',
    'xpPercent',
    'skillXpPortion',
    'skillLevel',
  ]) {
    assert.ok(
      malformed.diagnostics.rejectedFields.includes(field),
      `expected rejected field: ${field}`,
    );
  }
  assert.equal(
    reconcileAuthoritativePlayer(current, null).diagnostics.reasons[0],
    'invalid-player-update',
  );

  const projected = projectAuthoritativeExperience({
    ...current,
    level: 100,
    xpRequired: 0,
    xpPercent: 100,
  });
  assert.equal(projected.schema, RF_W051_SCHEMA);
  assert.equal(projected.authoritative, true);
  assert.equal(projected.level, 100);
  assert.equal(projected.xpRequired, 0);
  assert.equal(Object.isFrozen(projected), true);
});

test('技能可用性按死亡、冷却、MP/SP 与目标有效性 fail-closed', () => {
  const effect = {
    kind: 'damage',
    mpCost: 10,
    spCost: 8,
    cooldownMs: 20_000,
    range: 120,
  };
  const presentation = { castable: true, effect, detailLabel: '技能' };
  const target = {
    id: 20,
    entityKind: 'mob',
    dead: false,
  };
  const base = {
    skillId: 59,
    presentation,
    effect,
    player: { mp: 10, sp: 8 },
    selectedTarget: target,
    selfId: 10,
    cooldownReadyAt: 0,
    now: NOW,
  };
  assert.equal(resolveSkillAvailability(base).available, true);
  assert.equal(
    resolveSkillAvailability({
      ...base,
      player: { mp: 9, sp: 8 },
    }).reason,
    'insufficient-mp',
  );
  assert.equal(
    resolveSkillAvailability({
      ...base,
      player: { mp: 10, sp: 7 },
    }).reason,
    'insufficient-sp',
  );
  const cooling = resolveSkillAvailability({
    ...base,
    cooldownReadyAt: NOW + 2_500,
  });
  assert.equal(cooling.reason, 'cooldown');
  assert.equal(cooling.remainingMs, 2_500);
  assert.equal(cooling.cooldownPercent, 12.5);
  assert.equal(resolveSkillAvailability({ ...base, dead: true }).reason, 'dead');
  assert.equal(
    resolveSkillAvailability({
      ...base,
      presentation: {
        castable: false,
        detailLabel: '尚未开放',
      },
    }).reason,
    'not-castable',
  );
  assert.equal(
    resolveSkillAvailability({
      ...base,
      presentation: { castable: true, detailLabel: '缺少效果' },
      effect: null,
    }).reason,
    'not-castable',
  );
  for (const selectedTarget of [
    null,
    { id: 10, entityKind: 'mob', dead: false },
    { id: 20, entityKind: 'player', dead: false },
    { id: 20, entityKind: 'mob', dead: true },
  ]) {
    assert.equal(
      resolveSkillAvailability({ ...base, selectedTarget }).reason,
      'target-required',
    );
  }
  assert.equal(
    resolveSkillAvailability({
      ...base,
      effect: { ...effect, kind: 'heal' },
      presentation: {
        ...presentation,
        effect: { ...effect, kind: 'heal' },
      },
      selectedTarget: null,
    }).available,
    true,
  );
});

test('ArtID 冷却快照映射重连恢复并过滤非法/过期/超期限项', () => {
  const raw = {
    5841: NOW + 5_000,
    6034: NOW + 15_000,
    5842: NOW - 1,
    '01': NOW + 100,
    invalid: NOW + 100,
    5843: '100',
    5844: NOW + RF_W051_MAX_COOLDOWN_HORIZON_MS + 1,
  };
  const snapshot = normalizeCooldownSnapshot(raw, { now: NOW });
  assert.equal(snapshot.valid, true);
  assert.deepEqual(Object.keys(snapshot.entries), ['5841', '6034']);
  assert.ok(snapshot.reasons.includes('expired-cooldown'));
  assert.ok(snapshot.reasons.includes('invalid-cooldown-key'));
  assert.ok(snapshot.reasons.includes('invalid-cooldown-ready-at'));

  const associations = buildSkillArtAssociations({
    effects,
    runtimeCatalog,
  });
  assert.equal(associations['5841'], 59);
  assert.equal(associations['5850'], 59);
  assert.equal(associations['6034'], 60);
  assert.equal(associations['6040'], 60);

  const result = reconcileSkillCooldowns(
    createSkillCooldownState(),
    raw,
    cooldownContext,
  );
  assert.equal(result.applied, true);
  assert.equal(result.changed, true);
  assert.equal(result.activeBySkill['59'].key, '5841');
  assert.equal(result.activeBySkill['60'].key, '6034');
  assert.deepEqual(activeAuthoritativeCooldownKeys(result.state, NOW), [
    '5841',
    '6034',
  ]);
  assert.deepEqual(
    effectiveSkillCooldown(result.state, 59, cooldownContext),
    {
      readyAt: NOW + 5_000,
      remainingMs: 5_000,
      source: 'authoritative',
      key: '5841',
    },
  );
  assert.equal(
    effectiveSkillCooldown(result.state, 59, {
      ...cooldownContext,
      now: NOW + 5_001,
    }).source,
    'none',
  );

  const invalid = reconcileSkillCooldowns(
    result.state,
    null,
    cooldownContext,
  );
  assert.equal(invalid.applied, false);
  assert.strictEqual(invalid.state, result.state);
  assert.deepEqual(invalid.diagnostics.reasons, ['invalid-cooldown-map']);
});

test('乐观冷却不缩短，服务端权威合并后可识别提交并保留/回滚', () => {
  const initial = createSkillCooldownState();
  const first = beginOptimisticSkillCooldown(initial, {
    skillId: 59,
    effect: effects[59],
    now: NOW,
  });
  assert.equal(first.applied, true);
  const second = beginOptimisticSkillCooldown(first.state, {
    skillId: 59,
    effect: effects[59],
    readyAt: NOW + 5_000,
    now: NOW + 1_000,
  });
  assert.equal(second.applied, true);
  assert.equal(
    effectiveSkillCooldown(second.state, 59, {
      ...cooldownContext,
      now: NOW + 1_000,
    }).readyAt,
    NOW + 20_000,
  );

  const pending = createPendingCombatRequest({
    type: 'skill',
    skillId: 59,
    targetId: 20,
    now: NOW,
  });
  assert.equal(
    markPendingCombatCommitted(pending, {
      cooldownState: second.state,
      ...cooldownContext,
    }).committed,
    false,
  );

  const shorterAuthority = reconcileSkillCooldowns(
    second.state,
    { 5841: NOW + 10_000 },
    cooldownContext,
  );
  assert.equal(shorterAuthority.applied, true);
  assert.equal(shorterAuthority.state.optimistic['59'].readyAt, NOW + 20_000);
  assert.equal(
    effectiveSkillCooldown(shorterAuthority.state, 59, cooldownContext).source,
    'optimistic',
  );
  const committed = markPendingCombatCommitted(pending, {
    cooldownState: shorterAuthority.state,
    ...cooldownContext,
  });
  assert.equal(committed.committed, true);
  assert.equal(committed.pending.serverCommitted, true);
  assert.equal(committed.pending.authoritativeCooldownKey, '5841');

  const longerAuthority = reconcileSkillCooldowns(
    second.state,
    { 5841: NOW + 25_000 },
    cooldownContext,
  );
  assert.equal(longerAuthority.state.optimistic['59'], undefined);
  assert.equal(
    effectiveSkillCooldown(longerAuthority.state, 59, cooldownContext).readyAt,
    NOW + 25_000,
  );

  const eventCommit = reconcileCombatCooldownEvent(
    second.state,
    {
      skillId: 59,
      cooldownKey: 5841,
      nextReadyAt: NOW + 25_000,
    },
    cooldownContext,
  );
  assert.equal(eventCommit.applied, true);
  assert.equal(eventCommit.state.optimistic['59'], undefined);
  assert.equal(eventCommit.readyAt, NOW + 25_000);
  const monotonic = reconcileCombatCooldownEvent(
    eventCommit.state,
    {
      skillId: 59,
      cooldownKey: 5841,
      nextReadyAt: NOW + 15_000,
    },
    cooldownContext,
  );
  assert.equal(monotonic.readyAt, NOW + 25_000);
  const overHorizon = reconcileCombatCooldownEvent(
    eventCommit.state,
    {
      skillId: 59,
      cooldownKey: 5841,
      nextReadyAt: NOW + RF_W051_MAX_COOLDOWN_HORIZON_MS + 1,
    },
    cooldownContext,
  );
  assert.equal(overHorizon.applied, false);
  assert.strictEqual(overHorizon.state, eventCommit.state);

  const withAuthorityAndOptimistic = reconcileSkillCooldowns(
    first.state,
    { 6034: NOW + 15_000 },
    cooldownContext,
  );
  assert.ok(withAuthorityAndOptimistic.state.optimistic['59']);
  assert.ok(withAuthorityAndOptimistic.state.authoritative['6034']);
  const cleared = clearOptimisticSkillCooldown(
    withAuthorityAndOptimistic.state,
    59,
  );
  assert.equal(cleared.optimistic['59'], undefined);
  assert.equal(cleared.authoritative['6034'], NOW + 15_000);
  assert.equal(
    clearAllOptimisticSkillCooldowns(second.state).optimistic['59'],
    undefined,
  );
});

test('单飞行 pending 覆盖同技能/跨动作、TTL 过期与事件身份匹配', () => {
  const basic = beginPendingCombat(
    null,
    { type: 'basic', targetId: 'mob-1', range: 90 },
    { now: NOW },
  );
  assert.equal(basic.ok, true);
  assert.equal(basic.pending.expiresAt, NOW + RF_W051_PENDING_COMBAT_TTL_MS);
  assert.equal(isPendingCombatActive(basic.pending, NOW), true);
  assert.equal(
    isPendingCombatActive(basic.pending, NOW + RF_W051_PENDING_COMBAT_TTL_MS),
    false,
  );
  assert.equal(
    beginPendingCombat(
      basic.pending,
      { type: 'basic', targetId: 'mob-1', range: 90 },
      { now: NOW + 100 },
    ).reason,
    'same-action-in-flight',
  );
  assert.equal(
    beginPendingCombat(
      basic.pending,
      { type: 'skill', skillId: 59, targetId: 'mob-1' },
      { now: NOW + 100 },
    ).reason,
    'combat-action-in-flight',
  );
  assert.equal(
    pendingCombatMatchesEvent(basic.pending, {
      kind: 'basic',
      targetId: 'mob-1',
    }),
    true,
  );
  assert.equal(
    pendingCombatMatchesEvent(basic.pending, {
      kind: 'basic',
      targetId: 'mob-2',
    }),
    false,
  );
  assert.equal(
    pendingCombatMatchesEvent(basic.pending, {
      kind: 'skill',
      skillId: 59,
    }),
    false,
  );

  const skill = beginPendingCombat(
    null,
    {
      type: 'skill',
      skillId: 59,
      targetId: 'mob-2',
      requestId: 'request-a',
    },
    { now: NOW },
  );
  assert.equal(
    beginPendingCombat(
      skill.pending,
      { type: 'skill', skillId: 59, targetId: 'mob-2' },
      { now: NOW + 100 },
    ).reason,
    'same-skill-in-flight',
  );
  assert.equal(
    beginPendingCombat(
      skill.pending,
      { type: 'skill', skillId: 60, targetId: 'mob-2' },
      { now: NOW + 100 },
    ).reason,
    'combat-action-in-flight',
  );
  assert.equal(
    pendingCombatMatchesEvent(skill.pending, {
      kind: 'skill',
      skillId: 59,
      targetId: 'mob-2',
      requestId: 'request-a',
    }),
    true,
  );
  assert.equal(
    pendingCombatMatchesEvent(skill.pending, {
      kind: 'skill',
      skillId: 60,
      targetId: 'mob-2',
    }),
    false,
  );
  assert.equal(
    pendingCombatMatchesEvent(skill.pending, {
      kind: 'skill',
      skillId: 59,
      targetId: 'mob-3',
    }),
    false,
  );
  assert.equal(
    pendingCombatMatchesEvent(skill.pending, {
      kind: 'skill',
      skillId: 59,
      targetId: 'mob-2',
      requestId: 'request-b',
    }),
    false,
  );

  const heal = createPendingCombatRequest({
    type: 'skill',
    skillId: 59,
    targetId: null,
    now: NOW,
  });
  assert.equal(
    pendingCombatMatchesEvent(heal, {
      kind: 'skill',
      skillId: 59,
      targetId: 10,
    }),
    true,
  );
  const afterExpiry = beginPendingCombat(
    basic.pending,
    { type: 'skill', skillId: 60, targetId: 'mob-2' },
    { now: NOW + RF_W051_PENDING_COMBAT_TTL_MS },
  );
  assert.equal(afterExpiry.ok, true);
  assert.equal(afterExpiry.staleCleared, true);
  assert.equal(
    isPendingCombatActive({
      type: 'basic',
      targetId: 'mob-1',
      expiresAt: 'not-a-timestamp',
    }, NOW),
    false,
  );
});

test('战斗错误按提交前后与身份隔离，回滚不误伤其他技能权威冷却', () => {
  const optimistic = beginOptimisticSkillCooldown(
    createSkillCooldownState(),
    {
      skillId: 59,
      effect: effects[59],
      now: NOW,
    },
  ).state;
  const withOtherSkill = reconcileSkillCooldowns(
    optimistic,
    { 6034: NOW + 15_000 },
    cooldownContext,
  ).state;
  const pending = createPendingCombatRequest({
    type: 'skill',
    skillId: 59,
    targetId: 'mob-2',
    range: 120,
    requestId: 'request-a',
    now: NOW,
  });

  const rejected = reduceCombatError({
    pending,
    payload: {
      code: 'INSUFFICIENT_SP',
      message: '耐力不足',
      skillId: 59,
      targetId: 'mob-2',
      requestId: 'request-a',
    },
    cooldownState: withOtherSkill,
    now: NOW + 20,
    effects,
    runtimeCatalog,
  });
  assert.equal(rejected.matched, true);
  assert.equal(rejected.stage, 'pre-commit');
  assert.equal(rejected.pending, null);
  assert.equal(rejected.action.rollbackCooldown, true);
  assert.equal(rejected.action.preserveCooldown, false);
  assert.equal(rejected.cooldownState.optimistic['59'], undefined);
  assert.equal(
    effectiveSkillCooldown(rejected.cooldownState, 60, {
      ...cooldownContext,
      now: NOW + 20,
    }).readyAt,
    NOW + 15_000,
  );

  for (const payload of [
    { code: 'ON_COOLDOWN', skillId: 60, targetId: 'mob-2' },
    { code: 'TARGET_DEFEATED', skillId: 59, targetId: 'mob-3' },
    { code: 'ON_COOLDOWN', requestId: 'request-b' },
    { code: 'SHOP_UNAVAILABLE', message: '商店不可用' },
    { code: 'MOB_NOT_FOUND', message: '目标 NPC 已不存在' },
    { code: 'RATE_LIMITED', message: '移动输入过于频繁' },
    { code: 'CAST_IN_PROGRESS', message: '当前正在施法中' },
    { code: 'UNCLASSIFIED_FUTURE_ERROR' },
  ]) {
    const isolated = reduceCombatError({
      pending,
      payload,
      cooldownState: withOtherSkill,
      now: NOW + 20,
      effects,
      runtimeCatalog,
    });
    assert.equal(isolated.matched, false, JSON.stringify(payload));
    assert.strictEqual(isolated.pending, pending);
    assert.strictEqual(isolated.cooldownState, withOtherSkill);
  }

  const outOfRange = reduceCombatError({
    pending,
    payload: { code: 'OUT_OF_RANGE', skillId: 59 },
    cooldownState: withOtherSkill,
    now: NOW + 20,
    effects,
    runtimeCatalog,
  });
  assert.equal(outOfRange.matched, true);
  assert.equal(outOfRange.action.autoApproach.targetId, 'mob-2');
  assert.equal(outOfRange.action.autoApproach.action, 'skill');
  assert.equal(outOfRange.action.autoApproach.skillId, 59);
  assert.equal(outOfRange.action.autoApproach.range, 120);

  const basic = createPendingCombatRequest({
    type: 'basic',
    targetId: 'mob-2',
    range: 90,
    now: NOW,
  });
  const basicRejected = reduceCombatError({
    pending: basic,
    payload: { code: 'MOB_NOT_FOUND', message: '目标怪物已不存在' },
    cooldownState: withOtherSkill,
    now: NOW + 20,
    effects,
    runtimeCatalog,
  });
  assert.equal(basicRejected.stage, 'pre-commit');
  assert.equal(basicRejected.action.rollbackAttack, true);
  assert.equal(basicRejected.action.rollbackCooldown, false);

  const committedCooldowns = reconcileCombatCooldownEvent(
    withOtherSkill,
    {
      skillId: 59,
      cooldownKey: 5841,
      nextReadyAt: NOW + 20_000,
    },
    { ...cooldownContext, now: NOW + 20 },
  ).state;
  const committedPending = markPendingCombatCommitted(pending, {
    cooldownState: committedCooldowns,
    ...cooldownContext,
    now: NOW + 20,
  }).pending;
  const postCommit = reduceCombatError({
    pending: committedPending,
    payload: {
      code: 'MOB_NOT_FOUND',
      message: '目标怪物已不存在',
      skillId: 59,
      targetId: 'mob-2',
    },
    cooldownState: committedCooldowns,
    now: NOW + 30,
    effects,
    runtimeCatalog,
  });
  assert.equal(postCommit.matched, true);
  assert.equal(postCommit.stage, 'post-commit');
  assert.equal(postCommit.pending, null);
  assert.equal(postCommit.action.preserveCooldown, true);
  assert.strictEqual(postCommit.cooldownState, committedCooldowns);
  assert.equal(
    effectiveSkillCooldown(postCommit.cooldownState, 59, {
      ...cooldownContext,
      now: NOW + 30,
    }).readyAt,
    NOW + 20_000,
  );
  const committedUnknown = reduceCombatError({
    pending: committedPending,
    payload: { code: 'UNCLASSIFIED_FUTURE_ERROR' },
    cooldownState: committedCooldowns,
    now: NOW + 30,
    effects,
    runtimeCatalog,
  });
  assert.equal(committedUnknown.matched, false);
  assert.strictEqual(committedUnknown.pending, committedPending);
  assert.strictEqual(committedUnknown.cooldownState, committedCooldowns);

  const alwaysPostCommit = reduceCombatError({
    pending,
    payload: {
      code: 'RF_W047_EFFECT_NOT_MODELED',
      message: '该技能效果尚未进入已闭合运行子集',
      skillId: 59,
    },
    cooldownState: withOtherSkill,
    now: NOW + 30,
    effects,
    runtimeCatalog,
  });
  assert.equal(alwaysPostCommit.stage, 'post-commit');
  assert.equal(alwaysPostCommit.action.preserveCooldown, true);
  assert.strictEqual(alwaysPostCommit.cooldownState, withOtherSkill);

  const expired = reduceCombatError({
    pending,
    payload: { code: 'ON_COOLDOWN' },
    cooldownState: withOtherSkill,
    now: NOW + RF_W051_PENDING_COMBAT_TTL_MS,
    effects,
    runtimeCatalog,
  });
  assert.equal(expired.matched, false);
  assert.equal(expired.reason, 'pending-combat-expired');
  assert.equal(expired.pending, null);
});

test('E102 修饰键 mask、首匹配、keyup 与 Space/V 原始动作合同', () => {
  assert.deepEqual(ORIGINAL_KEY_MODIFIER_MASKS, {
    Control: 0x01,
    Alt: 0x02,
    Win: 0x04,
    Shift: 0x08,
    Caps: 0x10,
  });
  assert.equal(ORIGINAL_SPACE_INPUT_CONTRACT.action, 0x200b);
  assert.equal(ORIGINAL_SPACE_INPUT_CONTRACT.originalName, 'Run');
  assert.equal(ORIGINAL_SPACE_INPUT_CONTRACT.separateJumpBinding.key, 'V');
  assert.equal(ORIGINAL_SPACE_INPUT_CONTRACT.separateJumpBinding.action, 0x2028);

  assert.equal(
    keyboardModifierMask({
      ctrlKey: true,
      altKey: true,
      metaKey: true,
      shiftKey: true,
      getModifierState: (name) => name === 'CapsLock',
    }),
    0x1f,
  );
  assert.equal(modifierMaskMatches(0xf000, 0x1f), true);
  assert.equal(modifierMaskMatches(0, 0x10), true);
  assert.equal(modifierMaskMatches(0, 0x01), false);
  assert.equal(modifierMaskMatches(0x02, 0x03), true);
  assert.equal(modifierMaskMatches(0x12, 0x02), true);
  assert.equal(modifierMaskMatches(0x02, 0), false);
  assert.equal(isKeyupActionAllowed(0x4004), true);
  assert.equal(isKeyupActionAllowed(0x2028), false);

  const rows = Object.freeze([
    Object.freeze({ key: 0x20, modifier: 0, action: 0x200b, name: 'Run' }),
    Object.freeze({ key: 0x20, modifier: 0x01, action: 0x400c, name: 'CtrlRun' }),
    Object.freeze({ key: 0x56, modifier: 0, action: 0x2028, name: 'Jump' }),
    Object.freeze({ key: 0x57, modifier: 0, action: 0x4004, name: 'Forward' }),
  ]);
  assert.equal(
    resolveModifierKeyBinding(rows, 0x20, 0x00).name,
    'Run',
  );
  assert.equal(
    resolveModifierKeyBinding(rows, 0x20, 0x01).name,
    'CtrlRun',
  );
  assert.equal(resolveModifierKeyBinding(rows, 0x20, 0x00, {
    release: true,
  }), null);
  assert.equal(
    resolveModifierKeyBinding(rows, 0x20, 0x01, { release: true }).name,
    'CtrlRun',
  );
  assert.equal(
    resolveModifierKeyBinding(rows, 0x57, 0x00, { release: true }).name,
    'Forward',
  );
  assert.equal(
    resolveKeyboardCommand({
      code: 'Space',
      getModifierState: (name) => name === 'CapsLock',
    }).type,
    'jump',
  );
  assert.equal(
    resolveKeyboardCommand({ code: 'Space', ctrlKey: true }),
    null,
  );
  assert.equal(jumpRejectionMessage({ code: 'JUMP_NOT_GROUNDED' }), '角色当前不在地面');
  assert.equal(jumpRejectionMessage({ code: 'JUMP_COOLDOWN' }), '跳跃尚在冷却');
  assert.equal(jumpRejectionMessage({ code: 'RATE_LIMITED' }), '跳跃输入过于频繁');
  assert.equal(jumpRejectionMessage({ code: 'UNKNOWN' }), '跳跃未能执行');
  assert.equal(jumpRejectionMessage({ message: ' 自定义拒绝 ' }), '自定义拒绝');
});

test('game-app 将权威状态、冷却、pending 与错误阶段接到单点运行链', () => {
  const source = readWebFile('public', 'game-app.js');
  assert.match(
    source,
    /from\s+['"]\.\/rf-w051-gameplay-state\.js['"]/u,
  );
  const startSession = blockBetween(
    source,
    'async function startGameSession(',
    '\nfunction ',
  );
  assert.match(startSession, /reconcileAuthoritativePlayer\(\{\}, initialPlayer\)/u);
  assert.match(startSession, /resetSkillCooldownState\(\)/u);
  assert.match(startSession, /reconcileAuthoritativeCooldowns\(/u);

  const applyPlayer = blockBetween(
    source,
    'function applyPlayerPayload(',
    '\nfunction ',
  );
  assert.match(applyPlayer, /reconcileAuthoritativePlayer\(state\.playerInfo, player\)/u);
  assert.match(applyPlayer, /reconcileAuthoritativeCooldowns\(player\.skillCooldowns/u);
  assert.match(applyPlayer, /\.\.\.authoritative/u);

  const hud = blockBetween(
    source,
    'function updateHud()',
    '\nfunction ',
  );
  assert.match(hud, /const maxMp = Math\.max\(0,/u);
  assert.match(hud, /const sp = Math\.max\(0, Math\.min\(maxSp,/u);
  assert.match(hud, /experienceSnapshot\(\{/u);

  const combat = blockBetween(
    source,
    'function handleCombatEvent(',
    '\nfunction handleCombatReward(',
  );
  assert.equal(
    (combat.match(/\breduceCombatResourceFeedback\s*\(/gu) ?? []).length,
    1,
  );
  assert.match(combat, /const pendingMatched = pendingCombatMatchesEvent\(/u);
  assert.match(combat, /reconcileCombatCooldownEvent\(/u);
  assert.match(combat, /if \(pendingMatched\) state\.pendingCombat = null;/u);

  const errorHandler = blockBetween(
    source,
    'function handleServerError(',
    '\nfunction ',
  );
  assert.match(errorHandler, /const combatOutcome = reduceCombatError\(\{/u);
  assert.match(errorHandler, /if \(combatOutcome\.matched\)/u);
  assert.match(errorHandler, /combatOutcome\.action\.rollbackAttack/u);
  assert.match(errorHandler, /combatOutcome\.reason === 'pending-combat-expired'/u);

  const availability = blockBetween(
    source,
    'function skillAvailabilityFor(',
    '\nfunction ',
  );
  assert.match(availability, /currentSkillCooldown\(skillId, now\)/u);
  assert.match(availability, /resolveSkillAvailability\(\{/u);

  const actionRefresh = blockBetween(
    source,
    'function refreshActionBarState()',
    '\nfunction performBasicAttack(',
  );
  assert.match(actionRefresh, /const availability = skillAvailabilityFor\(/u);
  assert.match(actionRefresh, /aria-label/u);
  assert.match(actionRefresh, /target\.dead === true/u);

  const basicAttack = blockBetween(
    source,
    'function performBasicAttack()',
    '\nfunction dispatchBasicAttack(',
  );
  assert.match(basicAttack, /target\.dead === true/u);

  const skillDispatch = blockBetween(
    source,
    'function dispatchSkillCast(',
    '\nfunction updateTargetPanel(',
  );
  const sendIndex = skillDispatch.indexOf("sendEnvelope('combat.skill'");
  const pendingIndex = skillDispatch.indexOf(
    'state.pendingCombat = pendingResult.pending',
  );
  const optimisticIndex = skillDispatch.indexOf(
    'beginOptimisticSkillCooldown(state.cooldownState',
  );
  assert.ok(sendIndex >= 0 && pendingIndex > sendIndex);
  assert.ok(optimisticIndex > pendingIndex);
  assert.match(skillDispatch, /skillAvailabilityFor\(/u);
  assert.match(skillDispatch, /beginPendingCombat\(state\.pendingCombat/u);

  const inputAck = blockBetween(
    source,
    'function handleInputAck(',
    '\nfunction isJumpRejectionError(',
  );
  assert.match(inputAck, /const result = reconcileJumpAck\(/u);
  assert.match(inputAck, /result\?\.accepted === false/u);
  assert.match(inputAck, /jumpRejectionMessage\(payload\)/u);
  const jumpError = blockBetween(
    source,
    'function handleJumpRejectionError(',
    '\nfunction ',
  );
  assert.match(jumpError, /showToast\(jumpRejectionMessage\(payload\)\)/u);
  assert.doesNotMatch(jumpError, /if \(payload\?\.code === 'RATE_LIMITED'\)/u);

  const experience = blockBetween(
    source,
    'function experienceSnapshot(',
    '\nfunction createExperienceMeter(',
  );
  assert.match(experience, /return projectAuthoritativeExperience\(player\)/u);
  assert.equal(
    (source.match(/state\.skillReadyAt\.set\(/gu) ?? []).length,
    1,
  );
  const syncCooldowns = blockBetween(
    source,
    'function syncSkillReadyAt(',
    '\nfunction currentSkillCooldown(',
  );
  assert.match(syncCooldowns, /state\.skillReadyAt\.set\(/u);
});

test('快捷栏 toolbar/aria、移动端 10 槽、面板并存与 reduced-motion 保持', () => {
  const html = readWebFile('public', 'index.html');
  assert.match(
    html,
    /id="actionSlots"[\s\S]*?role="toolbar"[\s\S]*?aria-label="战斗与技能快捷栏"[\s\S]*?aria-orientation="horizontal"/u,
  );
  assert.match(
    html,
    /data-panel-card="character"[\s\S]*?data-panel-card="inventory"/u,
  );
  assert.match(
    html,
    /data-panel-card="skills"[\s\S]*?data-panel-card="utility"/u,
  );

  const source = readWebFile('public', 'game-app.js');
  const actionButton = blockBetween(
    source,
    'function createActionButton(',
    '\nfunction createEmptyActionSlot(',
  );
  assert.match(actionButton, /aria-keyshortcuts/u);
  assert.match(actionButton, /dataset\.baseLabel/u);
  assert.match(actionButton, /setAttribute\('aria-label'/u);
  const emptySlot = blockBetween(
    source,
    'function createEmptyActionSlot(',
    '\nfunction renderActionBar(',
  );
  assert.match(emptySlot, /setAttribute\('aria-label'/u);
  const openPanel = blockBetween(
    source,
    'async function openPanel(',
    '\nfunction openDrawer(',
  );
  assert.match(openPanel, /state\.openPanels\.add\(cardId\)/u);
  assert.match(openPanel, /scrollIntoView\?\.\(\{/u);
  assert.doesNotMatch(openPanel, /closeAllPanels\(/u);
  assert.match(source, /openPanels:\s*new Set\(\),/u);

  const css = readWebFile('public', 'game.css');
  const actionCss = blockBetween(
    css,
    '.action-slots .action-slot {',
    '.action-slots .slot-glyph {',
  );
  assert.match(actionCss, /touch-action:\s*manipulation;/u);
  assert.match(actionCss, /:focus-visible/u);

  const stackCss = blockBetween(
    css,
    '.panel-stack {',
    '.side-drawer {',
  );
  assert.match(stackCss, /justify-content:\s*safe flex-end;/u);
  assert.match(stackCss, /scroll-snap-type:\s*x proximity;/u);
  assert.match(stackCss, /scroll-padding-inline:/u);
  assert.match(
    blockBetween(css, '.side-drawer {', '.utility-drawer {'),
    /scroll-snap-align:\s*end;/u,
  );

  const mobileStart = css.indexOf('@media (max-width: 620px)');
  const reducedStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(mobileStart >= 0 && reducedStart > mobileStart);
  const mobileCss = css.slice(mobileStart, reducedStart);
  assert.match(
    mobileCss,
    /\.action-slots\s*\{[\s\S]*?grid-template-columns:\s*repeat\(10,\s*minmax\(0,\s*1fr\)\);/u,
  );
  assert.match(
    mobileCss,
    /\.action-slots\s*\{[\s\S]*?width:\s*min\(23rem,\s*calc\(100vw - 0\.75rem\)\);/u,
  );
  assert.match(
    mobileCss,
    /\.action-slots\s*\{[\s\S]*?max-width:\s*calc\(100vw - 0\.75rem\);/u,
  );
  assert.match(
    mobileCss,
    /\.action-slots\s*\{[\s\S]*?overflow-x:\s*hidden;/u,
  );
  assert.match(
    mobileCss,
    /\.action-slots \.action-slot\s*\{[\s\S]*?width:\s*100%;[\s\S]*?min-width:\s*0;/u,
  );
  const reducedCss = css.slice(reducedStart);
  assert.match(reducedCss, /animation-duration:\s*0\.001ms !important;/u);
  assert.match(reducedCss, /transition-duration:\s*0\.001ms !important;/u);
  assert.match(reducedCss, /combat-vfx\[data-active="true"\]/u);

  const viewportWidth = 390;
  const trackWidth = Math.min(23 * 16, viewportWidth - 0.75 * 16);
  const availableColumns = (
    trackWidth
    - 2
    - 2 * (0.18 * 16)
    - 9 * (0.08 * 16)
  ) / 10;
  assert.ok(availableColumns > 30);
});
