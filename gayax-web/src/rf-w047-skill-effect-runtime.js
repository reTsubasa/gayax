const F32_002 = Math.fround(0.02);
const F32_001 = Math.fround(0.01);
const F32_100 = Math.fround(100);
const F64_001 = 0.01;
const F64_05 = 0.5;
const F64_04 = 0.4;

export const RF_W047_SCHEMA =
  'gayax-rf-w047-skill-effect-runtime-result-v1';
export const RF_W047_EVENT_SCHEMA =
  'gayax-rf-w047-skill-effect-internal-event-v1';
export const RF_W047_EFFECT_EVENT_TYPE = 'skill.effect.result';
export const RF_W047_SOURCE =
  'RF-W047 <- E153 + E151 + RF-W022 (E99/E84 primary-melee path)';
export const RF_W047_E153_EVIDENCE_SHA256 =
  '28d44c1900ab2fb94cd419f68ab60ff1f6384e3d056b46e3cd3a4e7719949d87';
export const RF_W047_DIRECT_TABLE_RAW_SHA256 =
  '9fabd460da975892982e060169c540d3b0ce25e58bff5a632d3a5c52553eea1c';

const E153_OPEN_RESIDUAL_IDS = Object.freeze(
  Array.from({ length: 12 }, (_, index) => `E153-R${String(index + 1).padStart(2, '0')}`),
);
const E151_OPEN_RESIDUAL_IDS = Object.freeze(
  Array.from({ length: 10 }, (_, index) => `E151-R${String(index + 1).padStart(2, '0')}`),
);
const W022_OPEN_RESIDUAL_IDS = Object.freeze(
  Array.from({ length: 6 }, (_, index) => `RF-W022-R${String(index + 1).padStart(2, '0')}`),
);

export const RF_W047_EVIDENCE_BOUNDARY = Object.freeze({
  source: RF_W047_SOURCE,
  evidenceStatus: 'B-partial',
  evidenceKind: 'static-byte-and-deterministic-model',
  originalRuntimeObserved: false,
  parityClaim: false,
  runtimeClaim: false,
  webRuntimeIntegration: 'closed-subset-only',
  implementationRequirement10: 'open-until-E153-R01..R12-closed',
  e153ResidualIds: E153_OPEN_RESIDUAL_IDS,
  e151ResidualIds: E151_OPEN_RESIDUAL_IDS,
  w022ResidualIds: W022_OPEN_RESIDUAL_IDS,
  note:
    '仅接入 E153 已闭合的直伤/治疗数值与 HP/MP/SP 资源子集；未关闭 E153/E151/RF-W022 残余，不宣称原版运行态或 1:1。',
});

export const RF_W047_DIRECT_HANDLERS = Object.freeze({
  1: 'do_direct_effect_healdmg',
  19: 'do_direct_effect_teleport',
  24: 'do_direct_effect_manaburn',
  25: 'do_direct_effect_staminaburn',
  26: 'do_direct_effect_hpdrain',
  27: 'do_direct_effect_mpdrain',
  28: 'do_direct_effect_spdrain',
  29: 'do_direct_effect_resurrection',
  30: 'do_direct_effect_noweaponmelee',
  31: 'do_direct_effect_primarymelee',
  32: 'do_direct_effect_secondlymelee',
  41: 'do_direct_effect_interrupt',
  42: 'do_direct_effect_stun',
  48: 'do_direct_effect_memoryblur',
  62: 'do_direct_effect_cancelmagic',
  71: 'do_direct_effect_knockbackmelee',
  75: 'do_direct_effect_adjusthate',
  76: 'do_direct_effect_gate',
  77: 'do_direct_effect_translocate',
  79: 'do_direct_effect_duelweapon',
  86: 'do_direct_effect_evacuation',
  87: 'do_direct_effect_summonhero',
  91: 'do_direct_effect_summonitem',
  98: 'do_direct_effect_getlevelexperience',
  99: 'do_direct_effect_resetart',
  109: 'do_direct_effect_resetskill',
  111: 'do_direct_effect_resetrecasttime',
  112: 'do_direct_effect_getskillexperience',
  113: 'do_direct_effect_getwarexperience',
  114: 'do_direct_effect_makefactiongroup0',
  117: 'do_direct_effect_proc_hp_healdmg',
  118: 'do_direct_effect_proc_mp_healdmg',
  119: 'do_direct_effect_proc_sp_healdmg',
  120: 'do_direct_effect_proc_hpdrain',
  121: 'do_direct_effect_proc_mpdrain',
  122: 'do_direct_effect_proc_spdrain',
  128: 'do_direct_effect_summonpet',
  149: 'do_direct_effect_summon_npc',
  150: 'do_direct_effect_summon_hook_object',
});

export const RF_W047_DIRECT_DEFAULT_EFFECT_IDS = Object.freeze([
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23,
  33, 34, 35, 36, 37, 38, 39, 40, 43, 44, 45, 46, 47, 49, 50, 51, 52, 53, 54,
  55, 56, 57, 58, 59, 60, 61, 63, 64, 65, 66, 67, 68, 69, 70, 72, 73, 74, 78,
  80, 81, 82, 83, 84, 85, 88, 89, 90, 92, 93, 94, 95, 96, 97, 100, 101, 102,
  103, 104, 105, 106, 107, 108, 110, 115, 116, 123, 124, 125, 126, 127, 129,
  130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144,
  145, 146, 147, 148,
]);

export const RF_W047_MODELED_DIRECT_EFFECT_IDS = Object.freeze([
  1,
  24,
  25,
  26,
  31,
]);

const DIRECT_HANDLER_BY_ID = new Map(
  Object.entries(RF_W047_DIRECT_HANDLERS)
    .map(([effectId, handler]) => [Number(effectId), handler]),
);
const DIRECT_DEFAULT_SET = new Set(RF_W047_DIRECT_DEFAULT_EFFECT_IDS);
const MODELED_DIRECT_SET = new Set(RF_W047_MODELED_DIRECT_EFFECT_IDS);
const DIRECT_EFFECT_KIND = Object.freeze({
  1: 'healdmg',
  24: 'manaburn',
  25: 'staminaburn',
  26: 'hpdrain',
  31: 'primarymelee',
});

if (
  DIRECT_HANDLER_BY_ID.size !== 39
  || DIRECT_DEFAULT_SET.size !== 111
  || RF_W047_MODELED_DIRECT_EFFECT_IDS.some((id) => !DIRECT_HANDLER_BY_ID.has(id))
  || [...DIRECT_HANDLER_BY_ID.keys()].some((id) => DIRECT_DEFAULT_SET.has(id))
) {
  throw new Error('RF-W047 direct dispatch table constants are inconsistent');
}

function requireFinite(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new RangeError(`${label}必须是有限数值`);
  }
  return numeric;
}

function requireSafeInteger(value, label) {
  const numeric = Number(value);
  if (!Number.isSafeInteger(numeric)) {
    throw new RangeError(`${label}必须是安全整数`);
  }
  return numeric;
}

function requireNonNegativeInteger(value, label) {
  const numeric = requireSafeInteger(value, label);
  if (numeric < 0) {
    throw new RangeError(`${label}必须大于等于 0`);
  }
  return numeric;
}

function optionalFinite(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function optionalInteger(value) {
  const numeric = optionalFinite(value);
  return numeric !== null && Number.isSafeInteger(numeric) ? numeric : null;
}

function optionalId(value) {
  if (typeof value === 'string' && value.length > 0) return value;
  const numeric = optionalFinite(value);
  return numeric !== null && Number.isSafeInteger(numeric) ? numeric : null;
}

function optionalString(value) {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function normalizedActorState(actor) {
  if (!actor || typeof actor !== 'object' || Array.isArray(actor)) {
    return {
      hp: null,
      maxHp: null,
      mp: null,
      maxMp: null,
      sp: null,
      maxSp: null,
      rawKind: null,
    };
  }
  return {
    hp: optionalInteger(actor.hp),
    maxHp: optionalInteger(actor.maxHp),
    mp: optionalInteger(actor.mp),
    maxMp: optionalInteger(actor.maxMp),
    sp: optionalInteger(actor.sp),
    maxSp: optionalInteger(actor.maxSp),
    rawKind: optionalInteger(
      actor.rawKind
      ?? actor.kind
      ?? actor.entityKind
      ?? actor.type,
    ),
  };
}

function actorResourceSnapshot(actor) {
  const state = normalizedActorState(actor);
  return {
    hp: state.hp,
    maxHp: state.maxHp,
    mp: state.mp,
    maxMp: state.maxMp,
    sp: state.sp,
    maxSp: state.maxSp,
  };
}

function applyMutationsToSnapshots(caster, target, mutations) {
  const nextCaster = { ...caster };
  const nextTarget = { ...target };
  for (const mutation of mutations) {
    const destination = mutation.scope === 'caster' ? nextCaster : nextTarget;
    destination[mutation.field] = mutation.after;
  }
  return { caster: nextCaster, target: nextTarget };
}

function eventIdentity(input = {}) {
  return {
    at: optionalFinite(input.atMs) ?? 0,
    skillId: optionalId(input.skillId),
    artId: optionalId(input.artId),
    attackerId: optionalId(input.attackerId ?? input.casterId),
    targetId: optionalId(input.targetId),
    attackerName: optionalString(input.attackerName ?? input.casterName),
    targetName: optionalString(input.targetName),
  };
}

function castResourceBlock(input) {
  const source = input?.castResources ?? input?.resourceCommit ?? {};
  return {
    mpBefore: optionalInteger(source.mpBefore),
    mpCost: optionalInteger(source.mpCost),
    mpAfter: optionalInteger(source.mpAfter),
    spBefore: optionalInteger(source.spBefore),
    spCost: optionalInteger(source.spCost),
    spAfter: optionalInteger(source.spAfter),
  };
}

function evidenceForEvent() {
  return {
    evidenceStatus: 'B-partial',
    originalRuntimeObserved: false,
    parityClaim: false,
    e153ResidualsOpen: E153_OPEN_RESIDUAL_IDS.length,
    e151ResidualsOpen: E151_OPEN_RESIDUAL_IDS.length,
    w022ResidualsOpen: W022_OPEN_RESIDUAL_IDS.length,
  };
}

function normalizeEffectIdentity(effectId) {
  const numeric = Number(effectId);
  return Number.isSafeInteger(numeric) ? numeric : 0;
}

export function classifyRfW047DirectEffect(effectId) {
  const numeric = normalizeEffectIdentity(effectId);
  const handler = DIRECT_HANDLER_BY_ID.get(numeric) ?? null;
  if (handler) {
    if (MODELED_DIRECT_SET.has(numeric)) {
      return {
        table: 'direct',
        effectId: numeric,
        handler,
        effectKind: DIRECT_EFFECT_KIND[numeric],
        classification: 'modeled-e153-subset',
        supported: true,
        defaultNoop: false,
      };
    }
    return {
      table: 'direct',
      effectId: numeric,
      handler,
      effectKind: null,
      classification: 'unmodeled-handler',
      supported: false,
      defaultNoop: false,
    };
  }
  if (DIRECT_DEFAULT_SET.has(numeric)) {
    return {
      table: 'direct',
      effectId: numeric,
      handler: null,
      effectKind: null,
      classification: 'default-noop-c9c3',
      supported: true,
      defaultNoop: true,
    };
  }
  return {
    table: 'direct',
    effectId: numeric,
    handler: null,
    effectKind: null,
    classification: 'unknown-effect',
    supported: false,
    defaultNoop: false,
  };
}

export function resolveW047Resistance({
  amount,
  resistDice,
  ddAbsValue,
  resistMod,
  casterSuccessBonus,
  casterDamageBonusPct,
  victimDamageMultiplier,
  roll,
  casterRollGate,
}) {
  const amountInt = requireSafeInteger(amount, 'amount');
  const diceInt = requireSafeInteger(resistDice, 'resistDice');
  const ddAbs = requireSafeInteger(ddAbsValue, 'ddAbsValue');
  const modInt = requireSafeInteger(resistMod, 'resistMod');
  const rollInt = requireSafeInteger(roll, 'roll');
  const gateInt = requireSafeInteger(casterRollGate, 'casterRollGate');
  const bonusInt = requireSafeInteger(casterSuccessBonus, 'casterSuccessBonus');
  const damagePct = requireFinite(casterDamageBonusPct, 'casterDamageBonusPct');
  const victimMultiplier = requireFinite(
    victimDamageMultiplier,
    'victimDamageMultiplier',
  );
  const product32 = Math.imul(amountInt, diceInt);
  const t = Math.fround((product32 * F32_002) * ddAbs);
  const success = (((gateInt | 0) + 5) | 0) >= (rollInt | 0);
  let q;
  if (modInt === 0) {
    q = Math.fround(t * F32_001);
  } else {
    q = Math.fround(t / (Math.fround(modInt) + F32_100));
  }
  const baseBeforeSuccess = q;
  if (success) {
    q = Math.fround(q * (bonusInt + 100) * F64_001);
  }
  const baseAfterSuccess = q;
  const factor = (Math.fround(damagePct) + 100) / F32_100;
  const rawDamage = q * factor * Math.fround(victimMultiplier);
  return {
    product32,
    t,
    baseBeforeSuccess,
    baseAfterSuccess,
    q,
    factor,
    success,
    outFlag: success ? 1 : 0,
    rawDamage,
    result: Math.trunc(rawDamage),
  };
}

export function resolveW047GeneralRandom({
  interpolated,
  stat,
  resistDice,
  victimMultiplier,
}) {
  const product32 = Math.imul(
    requireSafeInteger(interpolated, 'interpolated'),
    requireSafeInteger(stat, 'stat'),
  );
  const temp = Math.trunc(
    product32
      * F32_001
      * requireFinite(resistDice, 'resistDice')
      * F32_002,
  );
  return Math.trunc(
    temp * Math.fround(requireFinite(victimMultiplier, 'victimMultiplier')),
  );
}

export function resolveW047ResistDiceRoll({ amount, resistDice }) {
  return Math.trunc(
    Math.imul(
      requireSafeInteger(amount, 'amount'),
      requireSafeInteger(resistDice, 'resistDice'),
    ) * F32_002,
  );
}

export function resolveW047StandardHate(casterLevel) {
  const level = requireFinite(casterLevel, 'casterLevel');
  if (level < 0) throw new RangeError('casterLevel 不能为负数');
  return Math.pow(level, 1.5) * F64_04;
}

export function resolveW047BurnHate(standardHate) {
  return Math.abs(Math.trunc(requireFinite(standardHate, 'standardHate') * F64_05));
}

export function resolveW047HpdrainLeech({ skillBonus, reference }) {
  return Math.trunc(
    requireFinite(skillBonus, 'skillBonus')
      * requireFinite(reference, 'reference')
      * F32_001,
  );
}

export function resolveW047HpdrainSelfHeal({ currentHp, maxHp, leech }) {
  return Math.min(
    requireSafeInteger(maxHp, 'maxHp'),
    requireSafeInteger(currentHp, 'currentHp')
      + requireSafeInteger(leech, 'leech'),
  );
}

export function resolveW047BurnResource({
  resource,
  current,
  max,
  delta,
  rawKind,
  notify,
}) {
  if (resource !== 'mp' && resource !== 'sp') {
    throw new RangeError('resource 必须是 mp 或 sp');
  }
  const currentInt = requireSafeInteger(current, 'current');
  const maxInt = requireNonNegativeInteger(max, 'max');
  const deltaInt = requireSafeInteger(delta, 'delta');
  const requested = currentInt + deltaInt;
  const next = Math.max(0, Math.min(maxInt, requested));
  const resolvedKind = requireSafeInteger(rawKind, 'rawKind') & 0xfffe;
  const changed = next !== currentInt;
  const notified = changed
    && (resolvedKind === 2 || resolvedKind === 0x16)
    && Boolean(notify);
  return {
    resource,
    changed,
    currentAfter: next,
    delta: deltaInt,
    clampedLow: requested < 0,
    clampedHigh: requested > maxInt,
    notified,
  };
}

export function resolveW047HostileMemory({ mode, victimRawKind }) {
  const resolved = requireSafeInteger(victimRawKind, 'victimRawKind') & 0xfffe;
  return requireSafeInteger(mode, 'mode') === 1
    && (resolved === 4 || resolved === 0x18);
}

export function resolveW047HealEventWord(outFlag) {
  return outFlag ? 0x10 : 0x07;
}

function resultEnvelope({
  ok,
  applied,
  code,
  effect,
  outcome,
  mutations,
  event,
  extra = null,
}) {
  return {
    schema: RF_W047_SCHEMA,
    evidence: RF_W047_EVIDENCE_BOUNDARY,
    ok,
    applied,
    code,
    effect,
    outcome,
    mutations,
    event,
    ...(extra ? { extra } : {}),
  };
}

function emptyOutcome(extra = {}) {
  return {
    hit: false,
    damage: 0,
    heal: 0,
    targetDamage: 0,
    critical: false,
    stage: null,
    reason: null,
    code: null,
    ...extra,
  };
}

function failClosed(effect, code, details = {}) {
  return resultEnvelope({
    ok: false,
    applied: false,
    code,
    effect,
    outcome: emptyOutcome({
      code,
      ...details,
    }),
    mutations: [],
    event: null,
    extra: {
      failClosed: true,
      sideEffectsApplied: false,
    },
  });
}

function buildInternalEvent({
  input,
  effect,
  outcome,
  mutations,
  casterBefore,
  targetBefore,
  stage,
  reason,
  code,
  hit,
  applied,
  critical,
  damage,
  heal,
  resources,
  extra = null,
}) {
  const identity = eventIdentity(input);
  const cast = castResourceBlock(input);
  return {
    schema: RF_W047_EVENT_SCHEMA,
    eventType: RF_W047_EFFECT_EVENT_TYPE,
    transport: 'internal-only',
    clientWireClaim: false,
    ...identity,
    effect: {
      table: 'direct',
      effectId: effect.effectId,
      handler: effect.handler,
      effectKind: effect.effectKind,
      classification: effect.classification,
    },
    effectKind: effect.effectKind,
    hit,
    applied,
    stage,
    reason,
    code,
    critical,
    damage,
    heal,
    eventWord: extra?.eventWord ?? null,
    targetHpBefore: targetBefore.hp,
    targetHpAfter: resources.target.hp,
    targetMaxHp: targetBefore.maxHp,
    defeated: resources.target.hp !== null && resources.target.hp <= 0,
    casterHpBefore: casterBefore.hp,
    casterHpAfter: resources.caster.hp,
    casterMaxHp: casterBefore.maxHp,
    castResources: cast,
    mpBefore: cast.mpBefore,
    mpCost: cast.mpCost,
    mpAfter: cast.mpAfter,
    spBefore: cast.spBefore,
    spCost: cast.spCost,
    spAfter: cast.spAfter,
    resources,
    mutations: mutations.map((mutation) => ({ ...mutation })),
    outcome: { ...outcome },
    evidence: evidenceForEvent(),
    ...(extra ? { extra } : {}),
  };
}

function prepareSnapshots(input) {
  const casterBefore = actorResourceSnapshot(input.caster);
  const targetBefore = actorResourceSnapshot(input.target);
  return { casterBefore, targetBefore };
}

function plannedResult({
  input,
  effect,
  applied,
  code,
  stage,
  reason,
  hit,
  critical = false,
  damage = 0,
  heal = 0,
  mutations,
  outcome,
  extraEvent = null,
  extraResult = null,
}) {
  const { casterBefore, targetBefore } = prepareSnapshots(input);
  const after = applyMutationsToSnapshots(
    casterBefore,
    targetBefore,
    mutations,
  );
  if (input.targetIsCaster === true) {
    after.caster = { ...after.caster, ...after.target };
  }
  const event = buildInternalEvent({
    input,
    effect,
    outcome,
    mutations,
    casterBefore,
    targetBefore,
    stage,
    reason,
    code,
    hit,
    applied,
    critical,
    damage,
    heal,
    resources: after,
    extra: extraEvent,
  });
  return resultEnvelope({
    ok: true,
    applied,
    code,
    effect,
    outcome,
    mutations,
    event,
    extra: extraResult,
  });
}

function requireActorInteger(actor, field, label) {
  if (!actor || typeof actor !== 'object') {
    throw new RangeError(`${label}必须是对象`);
  }
  return requireSafeInteger(actor[field], `${label}.${field}`);
}

export function planRfW047Healdmg(input = {}) {
  const effect = classifyRfW047DirectEffect(1);
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return failClosed(effect, 'RF_W047_INPUT_INVALID');
  }
  const target = input.target;
  if (!target || typeof target !== 'object') {
    return failClosed(effect, 'RF_W047_TARGET_REQUIRED');
  }
  if (input.resolvedHeal === null || input.resolvedHeal === undefined) {
    return failClosed(effect, 'RF_W047_HEAL_AMOUNT_UNRESOLVED', {
      amountFormulaClosed: false,
      residual: 'E153-R11',
    });
  }
  const resistanceOutFlag = input.resistanceOutFlag
    ?? input.resistance?.outFlag;
  if (resistanceOutFlag === null || resistanceOutFlag === undefined) {
    return failClosed(effect, 'RF_W047_RESISTANCE_FLAG_REQUIRED', {
      residual: 'E153-R11',
    });
  }
  const beforeHp = requireActorInteger(target, 'hp', 'target');
  const maxHp = requireActorInteger(target, 'maxHp', 'target');
  const resolvedHeal = requireNonNegativeInteger(
    input.resolvedHeal,
    'resolvedHeal',
  );
  const flag = Boolean(resistanceOutFlag);
  const afterHp = Math.min(maxHp, beforeHp + resolvedHeal);
  const appliedHeal = Math.max(0, afterHp - beforeHp);
  const mutations = afterHp === beforeHp
    ? []
    : [{
      scope: 'target',
      field: 'hp',
      before: beforeHp,
      after: afterHp,
    }];
  const eventWord = resolveW047HealEventWord(flag);
  const outcome = {
    hit: appliedHeal > 0,
    damage: 0,
    heal: appliedHeal,
    targetDamage: 0,
    critical: false,
    stage: 'heal',
    reason: 0,
    code: appliedHeal > 0 ? null : 'RF_W047_HEAL_NO_CHANGE',
    resolvedHeal,
    resistanceOutFlag: flag,
    resistanceOutFlagRead: true,
    eventWord,
    amountFormulaClosed: false,
    residuals: ['E153-R11'],
  };
  const eventExtra = {
    eventWord,
    resistanceOutFlag: flag,
    resistanceOutFlagRead: true,
    amountFormulaClosed: false,
    targetIsCaster: input.targetIsCaster === true,
  };
  return plannedResult({
    input: {
      ...input,
      atMs: input.atMs ?? 0,
      effectId: 1,
      targetName: input.targetName ?? input.caster?.name,
      attackerId: input.attackerId ?? input.casterId ?? input.targetId,
      targetId: input.targetId ?? input.casterId ?? input.attackerId,
    },
    effect,
    applied: appliedHeal > 0,
    code: appliedHeal > 0 ? null : 'RF_W047_HEAL_NO_CHANGE',
    stage: 'heal',
    reason: 0,
    hit: appliedHeal > 0,
    critical: false,
    damage: 0,
    heal: appliedHeal,
    mutations,
    outcome,
    extraEvent: eventExtra,
    extraResult: {
      amountFormulaClosed: false,
      residuals: ['E153-R11'],
    },
  });
}

function planBurnEffect(effectId, resource, input) {
  const effect = classifyRfW047DirectEffect(effectId);
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return failClosed(effect, 'RF_W047_INPUT_INVALID');
  }
  const target = input.target;
  if (!target || typeof target !== 'object') {
    return failClosed(effect, 'RF_W047_TARGET_REQUIRED');
  }
  const currentField = resource;
  const maxField = resource === 'mp' ? 'maxMp' : 'maxSp';
  if (
    target[currentField] === null
    || target[currentField] === undefined
    || target[maxField] === null
    || target[maxField] === undefined
  ) {
    return failClosed(
      effect,
      resource === 'mp'
        ? 'RF_W047_TARGET_MP_REQUIRED'
        : 'RF_W047_TARGET_SP_REQUIRED',
    );
  }
  const rawKind = target.rawKind
    ?? input.rawKind
    ?? input.victimRawKind;
  if (rawKind === null || rawKind === undefined) {
    return failClosed(effect, 'RF_W047_TARGET_KIND_REQUIRED');
  }
  const current = requireActorInteger(target, currentField, 'target');
  const max = requireNonNegativeInteger(target[maxField], `target.${maxField}`);
  const delta = resolveW047GeneralRandom({
    interpolated: input.interpolated,
    stat: input.stat,
    resistDice: input.resistDice,
    victimMultiplier: input.victimMultiplier,
  });
  const update = resolveW047BurnResource({
    resource,
    current,
    max,
    delta,
    rawKind,
    notify: input.notify ?? 1,
  });
  const standardHate = resolveW047StandardHate(input.casterLevel);
  const hate = resolveW047BurnHate(standardHate);
  const mode = requireSafeInteger(input.mode ?? 0, 'mode');
  const hostileMemory = resolveW047HostileMemory({
    mode,
    victimRawKind: rawKind,
  });
  const mutations = update.changed
    ? [{
      scope: 'target',
      field: currentField,
      before: current,
      after: update.currentAfter,
    }]
    : [];
  const code = update.changed ? null : 'RF_W047_RESOURCE_UNCHANGED';
  const outcome = {
    hit: update.changed,
    damage: 0,
    heal: 0,
    targetDamage: 0,
    critical: false,
    stage: 'resource',
    reason: 0,
    code,
    resource,
    resourceOwner: 'target',
    resourceBefore: current,
    resourceAfter: update.currentAfter,
    resourceDelta: update.currentAfter - current,
    requestedDelta: delta,
    standardHate,
    hate,
    hostileMemory,
    update,
  };
  return plannedResult({
    input: {
      ...input,
      atMs: input.atMs ?? 0,
      effectId,
    },
    effect,
    applied: update.changed,
    code,
    stage: 'resource',
    reason: 0,
    hit: update.changed,
    critical: false,
    damage: 0,
    heal: 0,
    mutations,
    outcome,
    extraEvent: {
      resource,
      resourceOwner: 'target',
      resourceBefore: current,
      resourceAfter: update.currentAfter,
      resourceDelta: update.currentAfter - current,
      requestedDelta: delta,
      notified: update.notified,
      clampedLow: update.clampedLow,
      clampedHigh: update.clampedHigh,
      rawKind: requireSafeInteger(rawKind, 'rawKind'),
      mode,
      standardHate,
      hate,
      hostileMemory,
    },
  });
}

export function planRfW047ManaBurn(input = {}) {
  return planBurnEffect(24, 'mp', input);
}

export function planRfW047StaminaBurn(input = {}) {
  return planBurnEffect(25, 'sp', input);
}

export function planRfW047HpDrain(input = {}) {
  const effect = classifyRfW047DirectEffect(26);
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return failClosed(effect, 'RF_W047_INPUT_INVALID');
  }
  if (!input.caster || !input.target) {
    return failClosed(effect, 'RF_W047_HP_DRAIN_ACTORS_REQUIRED');
  }
  if (input.resistanceResult === null || input.resistanceResult === undefined) {
    return failClosed(effect, 'RF_W047_HP_DRAIN_RESISTANCE_REQUIRED');
  }
  const resistanceResult = requireSafeInteger(
    input.resistanceResult,
    'resistanceResult',
  );
  const resistanceOutFlag = input.resistanceOutFlag
    ?? input.resistance?.outFlag
    ?? null;
  if (input.targetDamage === null || input.targetDamage === undefined) {
    return failClosed(effect, 'RF_W047_HP_DRAIN_TARGET_DAMAGE_REQUIRED', {
      residual: 'E153-R11',
    });
  }
  const targetDamageRequested = requireNonNegativeInteger(
    input.targetDamage,
    'targetDamage',
  );
  const targetHpBefore = requireActorInteger(input.target, 'hp', 'target');
  const targetMaxHp = requireActorInteger(input.target, 'maxHp', 'target');
  const casterHpBefore = requireActorInteger(input.caster, 'hp', 'caster');
  const casterMaxHp = requireActorInteger(input.caster, 'maxHp', 'caster');
  const continues = resistanceResult < 0;
  const baseIdentity = {
    ...input,
    atMs: input.atMs ?? 0,
    effectId: 26,
  };
  if (!continues) {
    const code = 'RF_W047_HP_DRAIN_GATE_STOPPED';
    const outcome = {
      hit: false,
      damage: 0,
      heal: 0,
      targetDamage: 0,
      critical: false,
      stage: 'gate',
      reason: 0,
      code,
      continues: false,
      resistanceResult,
      resistanceOutFlag,
      resistanceOutFlagRead: false,
      outFlagUnread: true,
      leech: null,
      selfHeal: null,
    };
    return plannedResult({
      input: baseIdentity,
      effect,
      applied: false,
      code,
      stage: 'gate',
      reason: 0,
      hit: false,
      critical: false,
      damage: 0,
      heal: 0,
      mutations: [],
      outcome,
      extraEvent: {
        continues: false,
        resistanceResult,
        resistanceOutFlag,
        resistanceOutFlagRead: false,
        outFlagUnread: true,
      },
      extraResult: {
        resistanceOutFlagRead: false,
        outFlagUnread: true,
      },
    });
  }
  const leech = resolveW047HpdrainLeech({
    skillBonus: input.skillBonus,
    reference: input.reference,
  });
  if (leech < 0) {
    return failClosed(effect, 'RF_W047_HPDRAIN_NEGATIVE_LEECH');
  }
  const selfHeal = resolveW047HpdrainSelfHeal({
    currentHp: casterHpBefore,
    maxHp: casterMaxHp,
    leech,
  });
  const targetDamageApplied = Math.min(targetHpBefore, targetDamageRequested);
  const targetHpAfter = targetHpBefore - targetDamageApplied;
  const mutations = [];
  if (targetHpAfter !== targetHpBefore) {
    mutations.push({
      scope: 'target',
      field: 'hp',
      before: targetHpBefore,
      after: targetHpAfter,
    });
  }
  if (selfHeal !== casterHpBefore) {
    mutations.push({
      scope: 'caster',
      field: 'hp',
      before: casterHpBefore,
      after: selfHeal,
    });
  }
  const selfDelta = selfHeal - casterHpBefore;
  const applied = mutations.length > 0;
  const hit = targetDamageApplied > 0 || selfDelta > 0;
  const stage = targetDamageApplied > 0 ? 'hit' : 'heal';
  const code = applied ? null : 'RF_W047_HP_DRAIN_NO_CHANGE';
  const outcome = {
    hit,
    damage: targetDamageApplied,
    heal: Math.max(0, selfDelta),
    targetDamage: targetDamageApplied,
    critical: false,
    stage,
    reason: 0,
    code,
    continues: true,
    resistanceResult,
    resistanceOutFlag,
    resistanceOutFlagRead: false,
    outFlagUnread: true,
    targetDamageRequested,
    targetDamageApplied,
    targetHpBefore,
    targetHpAfter,
    targetMaxHp,
    leech,
    casterHpBefore,
    casterHpAfter: selfHeal,
    casterMaxHp,
    selfHeal,
    selfDelta,
  };
  return plannedResult({
    input: baseIdentity,
    effect,
    applied,
    code,
    stage,
    reason: 0,
    hit,
    critical: false,
    damage: targetDamageApplied,
    heal: Math.max(0, selfDelta),
    mutations,
    outcome,
    extraEvent: {
      continues: true,
      resistanceResult,
      resistanceOutFlag,
      resistanceOutFlagRead: false,
      outFlagUnread: true,
      targetDamageRequested,
      targetDamageApplied,
      leech,
      selfHeal,
      selfDelta,
      amountFormulaClosed: false,
    },
    extraResult: {
      resistanceOutFlagRead: false,
      outFlagUnread: true,
      targetDamageFormulaClosure: 'partial-caller-supplied',
      residuals: ['E153-R06', 'E153-R11'],
    },
  });
}

function expectedCastResourceAfter(before, cost, max) {
  const next = Math.max(0, before - cost);
  return Math.min(max, next);
}

export function planRfW047PrimaryMelee(input = {}) {
  const effect = classifyRfW047DirectEffect(31);
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return failClosed(effect, 'RF_W047_INPUT_INVALID');
  }
  const hit = input.hit === true;
  const critical = input.critical === true;
  const appliedDamage = requireNonNegativeInteger(
    input.appliedDamage ?? 0,
    'appliedDamage',
  );
  if (hit && appliedDamage <= 0) {
    return failClosed(effect, 'RF_W047_PRIMARY_MELEE_HIT_MISMATCH');
  }
  if (!hit && appliedDamage !== 0) {
    return failClosed(effect, 'RF_W047_PRIMARY_MELEE_HIT_MISMATCH');
  }
  if (
    input.targetHpBefore === undefined
    || input.targetHpAfter === undefined
    || input.targetMaxHp === undefined
  ) {
    return failClosed(effect, 'RF_W047_PRIMARY_MELEE_TARGET_STATE_REQUIRED');
  }
  const targetHpBefore = requireNonNegativeInteger(
    input.targetHpBefore,
    'targetHpBefore',
  );
  const targetHpAfter = requireNonNegativeInteger(
    input.targetHpAfter,
    'targetHpAfter',
  );
  const targetMaxHp = requireNonNegativeInteger(
    input.targetMaxHp,
    'targetMaxHp',
  );
  if (Math.max(0, targetHpBefore - appliedDamage) !== targetHpAfter) {
    return failClosed(effect, 'RF_W047_PRIMARY_MELEE_STATE_MISMATCH');
  }
  if (!input.caster || typeof input.caster !== 'object') {
    return failClosed(effect, 'RF_W047_CASTER_REQUIRED');
  }
  const casterSnapshot = actorResourceSnapshot(input.caster);
  if (
    casterSnapshot.hp === null
    || casterSnapshot.maxHp === null
    || casterSnapshot.mp === null
    || casterSnapshot.maxMp === null
    || casterSnapshot.sp === null
    || casterSnapshot.maxSp === null
  ) {
    return failClosed(effect, 'RF_W047_CASTER_RESOURCES_REQUIRED');
  }
  const cast = castResourceBlock(input);
  if (
    cast.mpBefore === null
    || cast.mpCost === null
    || cast.mpAfter === null
    || cast.spBefore === null
    || cast.spCost === null
    || cast.spAfter === null
  ) {
    return failClosed(effect, 'RF_W047_CAST_RESOURCES_REQUIRED');
  }
  const expectedMpAfter = expectedCastResourceAfter(
    cast.mpBefore,
    cast.mpCost,
    casterSnapshot.maxMp,
  );
  const expectedSpAfter = expectedCastResourceAfter(
    cast.spBefore,
    cast.spCost,
    casterSnapshot.maxSp,
  );
  if (
    cast.mpBefore !== casterSnapshot.mp
    || cast.spBefore !== casterSnapshot.sp
    || expectedMpAfter !== cast.mpAfter
    || expectedSpAfter !== cast.spAfter
  ) {
    return failClosed(effect, 'RF_W047_CAST_RESOURCE_MISMATCH');
  }
  const casterBefore = {
    ...casterSnapshot,
    hp: casterSnapshot.hp,
    mp: cast.mpBefore,
    sp: cast.spBefore,
  };
  const casterAfter = {
    ...casterSnapshot,
    mp: cast.mpAfter,
    sp: cast.spAfter,
  };
  const targetBefore = {
    ...actorResourceSnapshot(input.target),
    hp: targetHpBefore,
    maxHp: targetMaxHp,
  };
  const targetAfter = {
    ...targetBefore,
    hp: targetHpAfter,
  };
  const stage = optionalString(input.stage) ?? (hit ? 'hit' : 'miss');
  const reason = optionalInteger(input.reason) ?? (hit ? 0 : 1);
  const code = optionalString(input.code);
  const rolledDamage = optionalInteger(input.rolledDamage);
  const rawDamage = optionalInteger(input.rawDamage);
  const evaluatedDamage = optionalInteger(input.evaluatedDamage);
  const numberConsumed = optionalInteger(input.numberConsumed) ?? 0;
  const outcome = {
    hit,
    damage: appliedDamage,
    heal: 0,
    targetDamage: appliedDamage,
    critical,
    stage,
    reason,
    code,
    appliedDamage,
    targetHpBefore,
    targetHpAfter,
    targetMaxHp,
    defeated: targetHpAfter <= 0,
    rolledDamage,
    rawDamage,
    evaluatedDamage,
    numberConsumed,
  };
  const normalizedInput = {
    ...input,
    atMs: input.atMs ?? 0,
    effectId: 31,
    caster: casterBefore,
    target: targetBefore,
    castResources: cast,
  };
  const event = buildInternalEvent({
    input: normalizedInput,
    effect,
    outcome,
    mutations: [],
    casterBefore,
    targetBefore,
    stage,
    reason,
    code,
    hit,
    applied: hit && appliedDamage > 0,
    critical,
    damage: appliedDamage,
    heal: 0,
    resources: {
      caster: casterAfter,
      target: targetAfter,
    },
    extra: {
      rolledDamage,
      rawDamage,
      evaluatedDamage,
      numberConsumed,
      stateApplication: 'already-applied-by-e84-and-w022',
    },
  });
  return resultEnvelope({
    ok: true,
    applied: hit && appliedDamage > 0,
    code,
    effect,
    outcome,
    mutations: [],
    event,
    extra: {
      stateApplication: 'already-applied-by-e84-and-w022',
      resourcesValidated: true,
    },
  });
}

export function resolveRfW047Effect(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return failClosed(
      classifyRfW047DirectEffect(0),
      'RF_W047_INPUT_INVALID',
    );
  }
  const effect = classifyRfW047DirectEffect(input.effectId);
  if (effect.defaultNoop) {
    return resultEnvelope({
      ok: true,
      applied: false,
      code: 'RF_W047_DIRECT_DEFAULT_NOOP',
      effect,
      outcome: emptyOutcome({
        code: 'RF_W047_DIRECT_DEFAULT_NOOP',
      }),
      mutations: [],
      event: null,
      extra: {
        noOpTableEntry: true,
        handlerInvented: false,
      },
    });
  }
  if (!effect.supported) {
    return failClosed(
      effect,
      effect.classification === 'unmodeled-handler'
        ? 'RF_W047_EFFECT_NOT_MODELED'
        : 'RF_W047_EFFECT_UNKNOWN',
      {
        knownHandler: effect.handler,
        handlerInvented: false,
      },
    );
  }
  switch (effect.effectId) {
    case 1:
      return planRfW047Healdmg(input);
    case 24:
      return planRfW047ManaBurn(input);
    case 25:
      return planRfW047StaminaBurn(input);
    case 26:
      return planRfW047HpDrain(input);
    case 31:
      return planRfW047PrimaryMelee(input);
    default:
      return failClosed(effect, 'RF_W047_EFFECT_NOT_MODELED');
  }
}

export function buildRfW047FailureResult({
  effectId = 0,
  code = 'RF_W047_DISPATCH_FAILED',
  message = null,
  stage = 'dispatch',
  reason = 1,
  atMs = 0,
  skillId = null,
  artId = null,
  attackerId = null,
  targetId = null,
  attackerName = null,
  targetName = null,
  caster = null,
  target = null,
  casterAfter = null,
  castResources = null,
  targetHpBefore = null,
  targetHpAfter = null,
  targetMaxHp = null,
} = {}) {
  const effect = classifyRfW047DirectEffect(effectId);
  const casterBefore = actorResourceSnapshot(caster);
  const targetBefore = actorResourceSnapshot(target);
  const resolvedTargetBefore = {
    ...targetBefore,
    hp: optionalInteger(targetHpBefore) ?? targetBefore.hp,
    maxHp: optionalInteger(targetMaxHp) ?? targetBefore.maxHp,
  };
  const afterCaster = { ...casterBefore };
  if (casterAfter && typeof casterAfter === 'object') {
    const observedCasterAfter = actorResourceSnapshot(casterAfter);
    for (const [field, value] of Object.entries(observedCasterAfter)) {
      if (value !== null) afterCaster[field] = value;
    }
  }
  const afterTarget = {
    ...resolvedTargetBefore,
    hp: optionalInteger(targetHpAfter) ?? resolvedTargetBefore.hp,
  };
  const cast = castResourceBlock({ castResources });
  const outcome = emptyOutcome({
    code,
    message: optionalString(message),
    knownHandler: effect.handler,
    handlerInvented: false,
  });
  const normalizedInput = {
    atMs,
    skillId,
    artId,
    attackerId,
    targetId,
    attackerName,
    targetName,
    castResources: cast,
  };
  const event = buildInternalEvent({
    input: normalizedInput,
    effect,
    outcome,
    mutations: [],
    casterBefore,
    targetBefore: resolvedTargetBefore,
    stage,
    reason: optionalInteger(reason) ?? 1,
    code,
    hit: false,
    applied: false,
    critical: false,
    damage: 0,
    heal: 0,
    resources: {
      caster: afterCaster,
      target: afterTarget,
    },
    extra: {
      failure: true,
      message: optionalString(message),
      knownHandler: effect.handler,
      handlerInvented: false,
    },
  });
  return resultEnvelope({
    ok: false,
    applied: false,
    code,
    effect,
    outcome,
    mutations: [],
    event,
    extra: {
      failureAuditOnly: true,
      sideEffectsAppliedByEffectPlanner: false,
    },
  });
}

export const RF_W047_RUNTIME_BOUNDARY = Object.freeze({
  activeSkillMappingsAdded: false,
  activeSkillReachableEffects: Object.freeze([31]),
  modeledNonActiveEffects: Object.freeze([1, 24, 25, 26]),
  internalEventTransport: 'internal-only',
  wireContractClaim: false,
});
