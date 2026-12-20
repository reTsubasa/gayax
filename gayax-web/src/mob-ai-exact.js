export const MOB_AI_EXACT_SOURCE = 'zoned-e39-exact-compatible';

export const MOB_AI_EXACT_EVIDENCE = Object.freeze({
  binarySha256: '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  evidenceId: 'E39',
  audit: '2026-12-16-05-zoned精确MobAI审计',
  functions: Object.freeze({
    heartbeat: '0x080632b0',
    makeBattle: '0x08093474',
    battleBody: '0x080bafa8',
    reduceHateOverTime: '0x08093de0',
    checkNpcAggro2: '0x08090e58',
    recordHostileAction: '0x08094b84',
    hateHvModStatus: '0x08093a70',
    hateHvModFinal: '0x08093aec',
    findMaxHate: '0x0809477c',
    requestAction: '0x08112a34',
    askHelpLinkMob: '0x0811766c',
    shoutHelp: '0x08112e84',
    doEventHelp: '0x081132e8',
    shoutYell: '0x08112b8c',
    performChase: '0x080c08e4',
    performFlee: '0x080c1b38',
    isHpWimpy: '0x080c1ef8',
    isWimpyLegacyUnused: '0x080c0b6c',
    casterTypeCastingProbability: '0x08125b68',
    chaseAttackCast: '0x08125768',
    interruptCast: '0x081254d8',
    fleeEscapeCast: '0x081265dc',
    battleHealCast: '0x08125960',
  }),
});

export const MOB_AI_EXACT_BOUNDARIES = Object.freeze({
  randomTable:
    'number1_100() 的 1000 项完整序列尚未恢复；6/10/50 是查表返回阈值，调用方必须传入 roll，按 roll < threshold 严格判定',
  wimpyFlags:
    'spawn+0x1b8 bit1 来源及 spawn+0x170/0xb54 其余状态位尚未闭合',
  finalModifier:
    'get_hate_hv_mod_final 与 get_hate_hv_mod_status 公式已闭合；运行时 NPC+0x42 属性字节由 NPCBase.MET 与 NPCSample+0x10 系数相乘后取整，NPCSample 系数尚未导入，目标状态标志与 spawn+0xb50 由运行时解析器传入',
  hateDecayFloat32:
    'get_spawn_distance 先返回 float32 距离，reduce_hate_over_time 的最终倍率由 float32 常量 0.01 与 float 转换逐项相乘；当前 JS 仍使用 double Math.hypot 与乘法，待原始 x87 指令顺序及 FMA 行为核实后再替换',
  hostileHateIncrement:
    'npc_memory_spawn_hostile_action 的直接伤害增量公式已闭合；spawn+0xe78 的运行时字段映射尚未定位，调用方以 attackerHateBonus 显式传入，普通玩家暂按 0',
  magicWords:
    'npc_say_the_magic_words 下游距离限制、表现与技能效果尚未接入',
  magicNumberSlotOrder:
    '追击攻击槽重排按文档证据实现为选中槽滑向 11；原版二进制再次复核前不得扩展到其他槽位语义',
});

export const DEFAULT_INITIAL_HATE = 10;
export const HATE_FINAL_CAP = 200_000_000;
export const HATE_RAW_DAMAGE_BASE = 100;
export const HATE_RAW_DAMAGE_DIVISOR = 100;
export const HATE_DECAY_TICK_INTERVAL = 60;
export const CAST_PHASE_TICK_INTERVAL = 5;
export const NEIGHBOR_TICK_INTERVAL = 20;
export const LINK_MOB_HELP_SLOT_LIMIT = 8;
export const HELP_EVENT_TARGET_LIMIT = 8;
export const HELP_EVENT_DELAY_PULSES = 10;
export const HELP_EVENT_TYPE = 2;
export const YELL_EVENT_TYPE = 3;
export const ENGAGED_STATUS_FLAG = 0x10;
export const WIMPY_BIT = 0x1;
export const DISALLOWED_BATTLE_FLAG = 0x200;
export const HATE_STATUS_FLAG_0X0001 = 0x1;
export const HATE_STATUS_FLAG_0X2000 = 0x2000;
export const HATE_REJECTED_TARGET_FLAGS =
  DISALLOWED_BATTLE_FLAG | HATE_STATUS_FLAG_0X2000;
export const HATE_STATUS_MOD_BASE = 100;
export const HATE_STATUS_0X0001_MULTIPLIER = 1.2;
export const HATE_STATUS_0X2000_MULTIPLIER = 0.01;
export const HATE_FINAL_MOD_BASE = 100;
export const HELP_RANGE_MAX = 0xffff;
export const MOB_ART_SLOT_COUNT = 16;

export const HEARTBEAT_PHASES = Object.freeze([
  'perform_get_neighbor',
  'perform_pathfinding',
  'perform_idlenpc',
  'perform_flee',
  'perform_chase',
  'perform_localspawn',
  'perform_managing_turning_spawn',
  'perform_cast',
  'perform_bullet',
  'perform_recast',
  'perform_violence',
]);

export const CAST_PHASE_NAMES = Object.freeze([
  'perform_cast',
  'perform_bullet',
  'perform_recast',
]);

export const FLEE_CHASE_TEMPLATE_MODES = Object.freeze([
  'dummy',
  'knight',
  'templar',
  'wizard',
  'mystick',
  'slaughter',
  'basedummy',
]);

function buildArtSlotLayout() {
  const roles = [
    'heal',
    'heal',
    'reserved',
    'reserved',
    'reserved',
    'reserved',
    'chase-attack',
    'chase-attack',
    'chase-attack',
    'chase-attack',
    'chase-attack',
    'chase-attack',
    'flee-escape',
    'flee-escape',
    'interrupt',
    'interrupt',
  ];
  return Object.freeze(Array.from({ length: MOB_ART_SLOT_COUNT }, (_, index) => {
    const pairNumber = Math.floor(index / 2) + 1;
    return Object.freeze({
      slot: index,
      source: index % 2 === 0 ? 'NpcBase' : 'NpcSample',
      artField: `art_id_${pairNumber}`,
      role: roles[index],
    });
  }));
}

export const MOB_ART_SLOTS = buildArtSlotLayout();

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
  const numeric = Number(value);
  if (!Number.isSafeInteger(numeric)) {
    throw new RangeError(`${label}必须是安全整数`);
  }
  return numeric;
}

function requireNonNegative(value, label) {
  const numeric = requireFinite(value, label);
  if (numeric < 0) {
    throw new RangeError(`${label}不能为负数`);
  }
  return numeric;
}

function requirePositive(value, label) {
  const numeric = requireFinite(value, label);
  if (numeric <= 0) {
    throw new RangeError(`${label}必须大于 0`);
  }
  return numeric;
}

function cloneData(value) {
  return structuredClone(value);
}

export function truncTowardZero(value) {
  return Math.trunc(requireFinite(value, '数值'));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function isNpcHelperType(type) {
  const masked = requireInteger(type, 'NPC 类型') & 0xfffe;
  return masked === 4 || masked === 0x18;
}

export function isPcTargetType(type) {
  return (requireInteger(type, '目标类型') & 0xfffe) === 2;
}

export function checkNpcAggro2({
  faction,
  consider = 0,
  targetFlags = 0,
  self,
  target,
} = {}) {
  const factionValue = requireFinite(faction, '阵营值');
  const considerValue = requireFinite(consider, 'consider');
  const targetFlagsValue = requireInteger(targetFlags, '目标 flags');
  const selfStats = requireObject(self, 'self');
  const targetStats = requireObject(target, 'target');
  if (factionValue > -3000) return 0;
  if (considerValue > 2 && (targetFlagsValue & 1) === 0) return 0;
  const selfLevel = requireFinite(selfStats.level, 'self.level');
  const targetLevel = requireFinite(targetStats.level, 'target.level');
  const selfHp = requireNonNegative(selfStats.hp, 'self.hp');
  const selfMaxHp = requirePositive(selfStats.maxHp, 'self.maxHp');
  const targetHp = requireNonNegative(targetStats.hp, 'target.hp');
  const targetMaxHp = requirePositive(targetStats.maxHp, 'target.maxHp');
  if (selfLevel >= targetLevel) return factionValue;
  const targetScaled = Math.max(0, 250 * targetHp / targetMaxHp);
  const selfScaled = Math.max(0, 250 * selfHp / selfMaxHp);
  const levelDenominator = truncTowardZero(selfLevel / 10) + 2;
  const temp = truncTowardZero(
    (
      250 * (selfLevel - targetLevel) / levelDenominator
    ) / 3 - 250 + targetScaled - selfScaled,
  );
  const value = temp * 10;
  return value > factionValue ? value : 0;
}

function normalizeHateNode(node, label) {
  const value = requireObject(node, label);
  const targetId = value.targetId ?? value.id;
  if (targetId === null || targetId === undefined || targetId === '') {
    throw new RangeError(`${label}.targetId 不能为空`);
  }
  const rawHate = requireNonNegative(value.rawHate, `${label}.rawHate`);
  const finalHate = requireNonNegative(
    value.finalHate ?? value.modifiedHate ?? rawHate,
    `${label}.finalHate`,
  );
  const auxiliaryHate = requireNonNegative(
    value.auxiliaryHate ?? value.auxiliary ?? 0,
    `${label}.auxiliaryHate`,
  );
  return {
    ...cloneData(value),
    targetId,
    rawHate,
    finalHate,
    auxiliaryHate,
  };
}

export function recordHostileAction({
  targetId,
  hates = [],
  rawIncrement = null,
  auxiliaryIncrement = null,
  totalDamage = null,
  appliedDamage = null,
  attackerHateBonus = 0,
} = {}) {
  if (targetId === null || targetId === undefined || targetId === '') {
    throw new RangeError('targetId 不能为空');
  }
  if (!Array.isArray(hates)) {
    throw new TypeError('hates 必须是数组');
  }
  const attackerBonus = requireFinite(attackerHateBonus, 'attackerHateBonus');
  const rawDelta = rawIncrement !== null
    ? Math.round(requireNonNegative(rawIncrement, 'rawIncrement'))
    : totalDamage !== null
      ? computeHateRawIncrement({
          totalDamage,
          attackerHateBonus: attackerBonus,
        })
      : 0;
  const auxiliaryDelta = auxiliaryIncrement !== null
    ? Math.round(requireNonNegative(auxiliaryIncrement, 'auxiliaryIncrement'))
    : appliedDamage !== null
      ? Math.round(requireNonNegative(appliedDamage, 'appliedDamage'))
      : 0;
  const normalized = hates.map((node, index) => (
    normalizeHateNode(node, `hates[${index}]`)
  ));
  const existingIndex = normalized.findIndex(
    (node) => String(node.targetId) === String(targetId),
  );
  if (existingIndex >= 0) {
    const existing = normalized[existingIndex];
    const nextRawHate = existing.rawHate + rawDelta;
    const nextAuxiliaryHate = existing.auxiliaryHate + auxiliaryDelta;
    normalized[existingIndex] = {
      ...existing,
      rawHate: nextRawHate,
      auxiliaryHate: nextAuxiliaryHate,
    };
    return {
      targetId,
      created: false,
      changed: rawDelta !== 0 || auxiliaryDelta !== 0,
      rawIncrement: rawDelta,
      auxiliaryIncrement: auxiliaryDelta,
      rawHate: nextRawHate,
      finalHate: existing.finalHate,
      auxiliaryHate: nextAuxiliaryHate,
      hates: normalized,
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  const created = {
    targetId,
    rawHate: DEFAULT_INITIAL_HATE + rawDelta,
    finalHate: DEFAULT_INITIAL_HATE,
    auxiliaryHate: auxiliaryDelta,
  };
  return {
    targetId,
    created: true,
    changed: true,
    rawIncrement: rawDelta,
    auxiliaryIncrement: auxiliaryDelta,
    rawHate: created.rawHate,
    finalHate: created.finalHate,
    auxiliaryHate: created.auxiliaryHate,
    hates: [...normalized, created],
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function computeHateRawIncrement({
  totalDamage,
  attackerHateBonus = 0,
} = {}) {
  const damage = requireNonNegative(totalDamage, 'totalDamage');
  const bonus = requireFinite(attackerHateBonus, 'attackerHateBonus');
  return Math.round(
    ((bonus + HATE_RAW_DAMAGE_BASE) / HATE_RAW_DAMAGE_DIVISOR) * damage,
  );
}

export function computeHateHvModFinal({
  isCurrentTarget = false,
  attributeByte = 0,
  currentHp = 0,
  maxHp,
  targetLevel = 0,
  distance = 0,
} = {}) {
  if (typeof isCurrentTarget !== 'boolean') {
    throw new TypeError('isCurrentTarget 必须是布尔值');
  }
  const statByte = clamp(
    requireNonNegative(attributeByte, 'attributeByte'),
    0,
    200,
  );
  const targetCurrentHp = requireNonNegative(currentHp, 'currentHp');
  const targetMaxHp = requirePositive(maxHp, 'maxHp');
  const level = requireNonNegative(targetLevel, 'targetLevel');
  const targetDistance = requireNonNegative(distance, 'distance');
  const currentTargetFactor = isCurrentTarget
    ? clamp(2 - statByte / 400, 1, 2)
    : 1;
  const hpFactor = clamp(
    1.5 - (targetCurrentHp + 1) / (2 * targetMaxHp),
    1,
    1.5,
  );
  const levelFactor = clamp(100 / (50 + level), 0.5, 1.5);
  const distanceFactor = clamp(150 / (50 + targetDistance), 0.5, 1);
  const finalModifier = Math.round(
    100
      * (
        currentTargetFactor
        + hpFactor
        + levelFactor
        + distanceFactor
      ),
  );
  return {
    currentTargetFactor,
    hpFactor,
    levelFactor,
    distanceFactor,
    finalModifier,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function computeHateHvModStatus({
  targetFlags = 0,
} = {}) {
  const flags = requireInteger(targetFlags, 'targetFlags');
  let scaledStatusMod = HATE_STATUS_MOD_BASE;
  if ((flags & HATE_STATUS_FLAG_0X0001) !== 0) {
    scaledStatusMod *= HATE_STATUS_0X0001_MULTIPLIER;
  }
  if ((flags & HATE_STATUS_FLAG_0X2000) !== 0) {
    scaledStatusMod *= HATE_STATUS_0X2000_MULTIPLIER;
  }
  return {
    targetFlags: flags,
    scaledStatusMod,
    statusMod: Math.round(scaledStatusMod),
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function reduceHateOverTime({
  rawHate,
  met,
  statusMod = HATE_STATUS_MOD_BASE,
  finalMod = HATE_FINAL_MOD_BASE,
} = {}) {
  const rawBefore = requireNonNegative(rawHate, 'rawHate');
  const metValue = requireFinite(met, 'met');
  const statusModifier = requireNonNegative(statusMod, 'statusMod');
  const finalModifier = requireNonNegative(finalMod, 'finalMod');
  const decay = clamp(0.6 + metValue / 500, 0.5, 0.99);
  const rawAfterDecay = Math.round(rawBefore * decay);
  const rawAfterDecayCap = Math.min(rawAfterDecay, HATE_FINAL_CAP);
  const computedFinal = Math.round(
    0.01 * statusModifier * 0.01 * finalModifier * rawAfterDecayCap,
  );
  if (computedFinal > HATE_FINAL_CAP) {
    return {
      rawBefore,
      decay,
      rawAfterDecay,
      rawAfterDecayCap,
      rawHate: HATE_FINAL_CAP,
      finalHate: computedFinal,
      computedFinal,
      defectApplied: true,
      defect: {
        code: 'FINAL_HATE_CAP_WRITTEN_TO_RAW',
        expectedField: 'finalHate',
        writtenField: 'rawHate',
        cap: HATE_FINAL_CAP,
      },
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  return {
    rawBefore,
    decay,
    rawAfterDecay,
    rawAfterDecayCap,
    rawHate: rawAfterDecayCap,
    finalHate: computedFinal,
    computedFinal,
    defectApplied: false,
    defect: null,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function scaleMobRange({ rawRange, met } = {}) {
  const range = requireNonNegative(rawRange, 'rawRange');
  const metValue = requireFinite(met, 'met');
  const scaledPercent = Math.fround(100 + 1.5 * metValue);
  return Math.fround(scaledPercent * range / 100);
}

function candidateFinalHate(candidate, index) {
  const value = candidate.hate?.finalHate
    ?? candidate.hate?.modifiedHate
    ?? candidate.finalHate;
  return requireNonNegative(value, `candidates[${index}].finalHate`);
}

function candidateRawHate(candidate, index) {
  const value = candidate.hate?.rawHate
    ?? candidate.rawHate
    ?? candidate.hate?.finalHate
    ?? candidate.finalHate
    ?? 0;
  return requireNonNegative(value, `candidates[${index}].rawHate`);
}

function candidateDistance(self, candidate, index) {
  const x = requireFinite(candidate.x, `candidates[${index}].x`);
  const y = requireFinite(candidate.y, `candidates[${index}].y`);
  const z = candidate.z === undefined ? 0 : requireFinite(
    candidate.z,
    `candidates[${index}].z`,
  );
  return Math.hypot(x - self.x, y - self.y, z - self.z);
}

export function findMaxHateTarget({
  candidates = [],
  self = null,
  spawnB50 = 0,
  scaledAggroRange = null,
  scaledChaseRange = null,
  rejectedFlagMask = HATE_STATUS_FLAG_0X2000,
  isFlagEligible = null,
} = {}) {
  if (!Array.isArray(candidates)) {
    throw new TypeError('candidates 必须是数组');
  }
  const threshold = requireFinite(spawnB50, 'spawnB50');
  const flagMask = requireInteger(rejectedFlagMask, 'rejectedFlagMask');
  const aggroRange = scaledAggroRange === null
    ? null
    : requireNonNegative(scaledAggroRange, 'scaledAggroRange');
  const chaseRange = scaledChaseRange === null
    ? null
    : requireNonNegative(scaledChaseRange, 'scaledChaseRange');
  if (isFlagEligible !== null && typeof isFlagEligible !== 'function') {
    throw new TypeError('isFlagEligible 必须是函数或 null');
  }
  const mode = threshold > 0 ? 'hate' : 'distance';
  let selfPoint = null;
  if (
    self !== null
    || mode === 'distance'
    || aggroRange !== null
    || chaseRange !== null
  ) {
    const point = requireObject(self, 'self');
    selfPoint = {
      x: requireFinite(point.x, 'self.x'),
      y: requireFinite(point.y, 'self.y'),
      z: point.z === undefined ? 0 : requireFinite(point.z, 'self.z'),
    };
  }
  let selected = null;
  let selectedIndex = -1;
  let bestHate = 0;
  let distanceBaseline = null;
  let eligibleCount = 0;
  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = requireObject(candidates[index], `candidates[${index}]`);
    if (candidate.hostile !== true || candidate.alive !== true) continue;
    const flags = candidate.flags === undefined
      ? 0
      : requireInteger(candidate.flags, `candidates[${index}].flags`);
    const flagAllowed = isFlagEligible
      ? Boolean(isFlagEligible(candidate))
      : (flags & flagMask) === 0;
    if (!flagAllowed) continue;
    const rawDistance = candidateDistance(selfPoint, candidate, index);
    if (chaseRange !== null && rawDistance > chaseRange) continue;
    if (aggroRange !== null) {
      const rawHate = candidateRawHate(candidate, index);
      if (rawDistance > aggroRange && rawHate === 0) continue;
    }
    eligibleCount += 1;
    if (mode === 'hate') {
      const finalHate = candidateFinalHate(candidate, index);
      if (selected === null || finalHate > bestHate) {
        selected = candidate;
        selectedIndex = index;
        bestHate = finalHate;
      }
      continue;
    }
    if (selected === null) {
      selected = candidate;
      selectedIndex = index;
      distanceBaseline = Math.round(rawDistance);
      continue;
    }
    if (rawDistance < distanceBaseline) {
      selected = candidate;
      selectedIndex = index;
    }
  }
  return {
    mode,
    selected: selected === null ? null : cloneData(selected),
    selectedId: selected?.id ?? null,
    selectedIndex,
    bestHate: mode === 'hate' && selected !== null ? bestHate : null,
    distanceBaseline,
    eligibleCount,
    defectApplied: mode === 'distance',
    defect: mode === 'distance'
      ? Object.freeze({
          code: 'DISTANCE_BASELINE_NOT_UPDATED',
          field: 'local_18',
          value: distanceBaseline,
        })
      : null,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

function isMemberEngaged(member) {
  const statusFlags = Number(member.statusFlags ?? member.flags ?? 0);
  return member.engaged === true
    || ((Number.isInteger(statusFlags) ? statusFlags : 0) & ENGAGED_STATUS_FLAG) !== 0;
}

export function planLinkMobHelp({
  selfId,
  victimId,
  members = [],
} = {}) {
  if (selfId === null || selfId === undefined || selfId === '') {
    throw new RangeError('selfId 不能为空');
  }
  if (victimId === null || victimId === undefined || victimId === '') {
    throw new RangeError('victimId 不能为空');
  }
  if (!Array.isArray(members)) {
    throw new TypeError('members 必须是数组');
  }
  const slotMembers = members.slice(0, LINK_MOB_HELP_SLOT_LIMIT);
  const assignments = slotMembers.map((rawMember, slot) => {
    const member = requireObject(rawMember, `members[${slot}]`);
    if (member.id === null || member.id === undefined || member.id === '') {
      throw new RangeError(`members[${slot}].id 不能为空`);
    }
    if (String(member.id) === String(selfId)) {
      return {
        slot,
        memberId: member.id,
        action: 'skip-self',
        hateAction: null,
        nextMember: cloneData(member),
      };
    }
    if (String(member.id) === String(victimId)) {
      return {
        slot,
        memberId: member.id,
        action: 'skip-victim',
        hateAction: null,
        nextMember: cloneData(member),
      };
    }
    if (member.valid === false || member.eligible === false) {
      return {
        slot,
        memberId: member.id,
        action: 'skip-invalid',
        hateAction: null,
        nextMember: cloneData(member),
      };
    }
    if (member.passive === true) {
      return {
        slot,
        memberId: member.id,
        action: 'skip-passive',
        hateAction: null,
        nextMember: cloneData(member),
      };
    }
    const wasEngaged = isMemberEngaged(member);
    const hates = Array.isArray(member.hates) ? member.hates : [];
    const hateAction = recordHostileAction({
      targetId: victimId,
      hates,
    });
    const nextMember = {
      ...cloneData(member),
      hates: cloneData(hateAction.hates),
    };
    if (!wasEngaged) {
      const statusFlags = Number.isInteger(Number(nextMember.statusFlags))
        ? Number(nextMember.statusFlags)
        : 0;
      nextMember.engaged = true;
      nextMember.currentTargetId = victimId;
      nextMember.statusFlags = statusFlags | ENGAGED_STATUS_FLAG;
      nextMember.helpSuppressionCount = 1;
      return {
        slot,
        memberId: member.id,
        action: 'record-hate-and-switch',
        hateAction,
        nextMember,
      };
    }
    return {
      slot,
      memberId: member.id,
      action: 'record-hate-only',
      hateAction,
      nextMember,
    };
  });
  return {
    slotLimit: LINK_MOB_HELP_SLOT_LIMIT,
    totalMembers: members.length,
    overflowCount: Math.max(0, members.length - LINK_MOB_HELP_SLOT_LIMIT),
    distanceCheckApplied: false,
    passiveSkipped: assignments.filter(
      (assignment) => assignment.action === 'skip-passive',
    ).length,
    assignments,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function planShoutHelp({
  target,
  helperId = null,
  helpRange,
  candidates = [],
  rejectedFlagMask = DISALLOWED_BATTLE_FLAG,
} = {}) {
  if (!Array.isArray(candidates)) {
    throw new TypeError('candidates 必须是数组');
  }
  const rangeValue = requireInteger(helpRange, 'helpRange');
  if (rangeValue < 0 || rangeValue > HELP_RANGE_MAX) {
    throw new RangeError(`helpRange 必须在 0..${HELP_RANGE_MAX}`);
  }
  if (target === null || target === undefined) return [];
  const targetValue = requireObject(target, 'target');
  if (!isPcTargetType(targetValue.type)) return [];
  if (rangeValue === 0) return [];
  const flagMask = requireInteger(rejectedFlagMask, 'rejectedFlagMask');
  const events = [];
  for (let index = 0; index < candidates.length; index += 1) {
    if (events.length >= HELP_EVENT_TARGET_LIMIT) break;
    const candidate = requireObject(candidates[index], `candidates[${index}]`);
    if (!isNpcHelperType(candidate.type)) continue;
    const flags = candidate.flags === undefined
      ? 0
      : requireInteger(candidate.flags, `candidates[${index}].flags`);
    if ((flags & flagMask) !== 0) continue;
    if (candidate.friendly !== true) continue;
    const distance = requireNonNegative(
      candidate.distance,
      `candidates[${index}].distance`,
    );
    if (truncTowardZero(distance) > rangeValue) continue;
    if (candidate.id === null || candidate.id === undefined || candidate.id === '') {
      throw new RangeError(`candidates[${index}].id 不能为空`);
    }
    events.push({
      type: HELP_EVENT_TYPE,
      delayPulses: HELP_EVENT_DELAY_PULSES,
      sourceId: helperId,
      recipientId: candidate.id,
      targetId: targetValue.id ?? null,
      evidenceSource: MOB_AI_EXACT_SOURCE,
    });
  }
  return events;
}

export function planShoutYell() {
  return [];
}

export function integerHpPercent(hp, maxHp) {
  const current = requireNonNegative(hp, 'hp');
  const maximum = requirePositive(maxHp, 'maxHp');
  return truncTowardZero(current * 100 / maximum);
}

function normalizeHpPercentInput(value) {
  if (typeof value === 'object' && value !== null) {
    if (Object.hasOwn(value, 'hpPercent')) {
      return normalizeHpPercentInput(value.hpPercent);
    }
    return integerHpPercent(value.hp, value.maxHp);
  }
  const percent = requireFinite(value, 'hpPercent');
  if (percent < 0 || percent > 100) {
    throw new RangeError('hpPercent 必须在 0..100');
  }
  return percent;
}

export function templarChaseHealSlot(hpPercent) {
  const percent = normalizeHpPercentInput(hpPercent);
  if (percent >= 21 && percent <= 29) return 0;
  if (percent >= 51 && percent <= 59) return 1;
  return null;
}

export function helpHealSlot(hpPercent) {
  const percent = normalizeHpPercentInput(hpPercent);
  if (percent >= 26 && percent <= 29) return 0;
  if (percent >= 56 && percent <= 59) return 1;
  return null;
}

export function resolveHelpEvent({
  candidate,
  victimId,
  hpPercent = null,
} = {}) {
  const member = requireObject(candidate, 'candidate');
  if (member.id === null || member.id === undefined || member.id === '') {
    throw new RangeError('candidate.id 不能为空');
  }
  if (victimId === null || victimId === undefined || victimId === '') {
    throw new RangeError('victimId 不能为空');
  }
  const wasEngaged = isMemberEngaged(member);
  const hates = Array.isArray(member.hates) ? member.hates : [];
  const healSlot = hpPercent === null ? null : helpHealSlot(hpPercent);
  if (wasEngaged) {
    return {
      applicable: true,
      engagementSkipped: true,
      recordsHate: false,
      switchesTarget: false,
      hateAction: null,
      healSlot,
      nextCandidate: {
        ...cloneData(member),
        hates: cloneData(hates),
      },
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  const consider = requireFinite(member.consider ?? 0, 'candidate.consider');
  if (consider > 2) {
    return {
      applicable: true,
      engagementSkipped: true,
      recordsHate: false,
      switchesTarget: false,
      hateAction: null,
      healSlot,
      nextCandidate: {
        ...cloneData(member),
        hates: cloneData(hates),
      },
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  const hateAction = recordHostileAction({
    targetId: victimId,
    hates,
  });
  const statusFlags = Number.isInteger(Number(member.statusFlags))
    ? Number(member.statusFlags)
    : 0;
  return {
    applicable: true,
    engagementSkipped: false,
    recordsHate: true,
    switchesTarget: true,
    hateAction,
    healSlot,
    nextCandidate: {
      ...cloneData(member),
      engaged: true,
      currentTargetId: victimId,
      statusFlags: statusFlags | ENGAGED_STATUS_FLAG,
      helpSuppressionCount: 1,
      hates: cloneData(hateAction.hates),
    },
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function performFleeTemplateAllowed(statusFlags) {
  const flags = requireInteger(statusFlags, 'statusFlags');
  return (flags & WIMPY_BIT) !== 0 && (flags & 0x2) === 0;
}

export function isHpWimpy({
  npcType,
  target = null,
  self,
  pureVitHp,
  wimpyRate,
  stateFlags = 0,
  inBattle = false,
} = {}) {
  const typeValue = requireInteger(npcType, 'npcType');
  const flagsValue = requireInteger(stateFlags, 'stateFlags');
  if (!isNpcHelperType(typeValue) || target === null || target === undefined) {
    return {
      applicable: isNpcHelperType(typeValue),
      threshold: null,
      belowThreshold: null,
      stateFlags: flagsValue,
      changed: false,
      clearPath: false,
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  const selfValue = requireObject(self, 'self');
  const targetValue = requireObject(target, 'target');
  const selfHp = requireNonNegative(selfValue.hp, 'self.hp');
  const targetHp = requireNonNegative(targetValue.hp, 'target.hp');
  const vitHp = requireFinite(pureVitHp, 'pureVitHp');
  const rate = requireFinite(wimpyRate, 'wimpyRate');
  const threshold = truncTowardZero(vitHp * rate / 100 + 0.5);
  const belowThreshold = selfHp < threshold;
  let nextFlags = flagsValue;
  if (!belowThreshold) {
    nextFlags &= ~WIMPY_BIT;
  } else if (targetHp < selfHp) {
    nextFlags &= ~WIMPY_BIT;
  } else {
    nextFlags |= WIMPY_BIT;
  }
  const changed = nextFlags !== flagsValue;
  return {
    applicable: true,
    threshold,
    belowThreshold,
    stateFlags: nextFlags,
    changed,
    clearPath: changed && Boolean(inBattle),
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function casterTypeCastingProbability({
  met,
  chaseRange,
  attackRange,
  distance,
  spawnB50,
  roll = null,
} = {}) {
  const metValue = requireNonNegative(met, 'met');
  const chase = requireNonNegative(chaseRange, 'chaseRange');
  const attack = requireNonNegative(attackRange, 'attackRange');
  const dist = requireNonNegative(distance, 'distance');
  const movementB50 = requireFinite(spawnB50, 'spawnB50');
  let desired = ((metValue * 3 + 100) * 0.8 * chase) / 100;
  if (desired <= 90) desired = 108;
  if (movementB50 <= 0 && dist >= attack) {
    return {
      desired,
      lookupThreshold: 1,
      autoSuccess: true,
      roll: null,
      triggered: true,
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  let lookupThreshold;
  if (dist <= attack) {
    lookupThreshold = 6;
  } else if (dist <= 90) {
    lookupThreshold = 10;
  } else if (dist < desired) {
    lookupThreshold = 50;
  } else {
    lookupThreshold = 0;
  }
  const rollValue = requireFinite(roll, 'roll');
  if (rollValue < 0 || rollValue > 100) {
    throw new RangeError('roll 必须在 0..100');
  }
  return {
    desired,
    lookupThreshold,
    autoSuccess: false,
    roll: rollValue,
    triggered: rollValue < lookupThreshold,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function meleeTypeCastingProbability({
  distance,
  attackRange,
  roll,
} = {}) {
  const dist = requireNonNegative(distance, 'distance');
  const attack = requireNonNegative(attackRange, 'attackRange');
  const rollValue = requireFinite(roll, 'roll');
  if (rollValue < 0 || rollValue > 100) {
    throw new RangeError('roll 必须在 0..100');
  }
  const lookupThreshold = dist <= attack ? 50 : 0;
  return {
    lookupThreshold,
    roll: rollValue,
    triggered: rollValue < lookupThreshold,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

function normalizeSlotInput(slots, selectedSlot) {
  if (!Array.isArray(slots) || slots.length !== MOB_ART_SLOT_COUNT) {
    throw new RangeError(`slots 必须包含 ${MOB_ART_SLOT_COUNT} 个槽位`);
  }
  const selected = requireInteger(selectedSlot, 'selectedSlot');
  return { selected, next: cloneData(slots) };
}

export function rotateChaseAttackSlot({ slots, selectedSlot } = {}) {
  const { selected, next } = normalizeSlotInput(slots, selectedSlot);
  if (selected < 6 || selected > 11) {
    throw new RangeError('selectedSlot 必须在追击攻击槽 6..11');
  }
  if (selected === 11) {
    return {
      slots: next,
      movedFrom: selected,
      movedTo: 11,
      changed: false,
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  const selectedArt = next[selected];
  for (let slot = selected; slot < 11; slot += 1) {
    next[slot] = next[slot + 1];
  }
  next[11] = selectedArt;
  return {
    slots: next,
    movedFrom: selected,
    movedTo: 11,
    changed: true,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}

export function swapInterruptSlot({ slots, selectedSlot } = {}) {
  const { selected, next } = normalizeSlotInput(slots, selectedSlot);
  if (selected < 14 || selected > 15) {
    throw new RangeError('selectedSlot 必须在打断槽 14..15');
  }
  if (selected === 15) {
    return {
      slots: next,
      movedFrom: selected,
      movedTo: 15,
      changed: false,
      evidenceSource: MOB_AI_EXACT_SOURCE,
    };
  }
  [next[14], next[15]] = [next[15], next[14]];
  return {
    slots: next,
    movedFrom: 14,
    movedTo: 15,
    changed: true,
    evidenceSource: MOB_AI_EXACT_SOURCE,
  };
}
