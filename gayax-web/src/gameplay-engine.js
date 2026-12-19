import {
  GAYAX_CONTENT,
  GAYAX_LEGACY_PROGRESSION_TABLES,
  getItem,
  getItemEquipmentSlots,
  getMob,
  getSkill,
} from './game-data.js';
import {
  GAYAX_CHARACTER_INIT,
  getClass,
  getInitialFactionRelations,
  getRace,
} from './character-init.js';
import { computeResourcePool } from './character-init-format.js';
import { MOB_AI_RULES } from './mob-ai.js';
import {
  describeAttackableDistance,
  hasActorRangeMetadata,
  MODEL_RANGE_EVIDENCE,
  MODEL_RANGE_SOURCE,
} from './model-ranges.js';
import {
  E84_MAINHAND_TABLES,
  E84_RANDOM_1_TO_100_TABLE,
} from './e84-combat-table-data.js';
import {
  E99_ART_RECORD_LENGTH,
  E99_ART_STATE_ACTIVE,
  E99_ART_WEAPON_TYPE_LABELS,
  E99_SKILL_ART_IDENTITY,
  getE99SkillArtRow,
  getE99WhitelistedArtGroup,
  isE99WhitelistedArt,
} from './e99-skill-art-data.js';

export const GAMEPLAY_RULES_SOURCE = 'web-replica-temporary';
export const E84_MAINHAND_SOURCE = 'zoned-e84-mainhand-x86';
export const E99_SKILL_RUNTIME_SOURCE = 'zoned-e99-skill-runtime-x86';
export const E84_DEFECT_MODE_ORIGINAL = 'e84-original-defects';
export const E84_DEFECT_MODE_FIXED = 'e84-fixed-defects';
export const E84_NUMBER_MODULUS = 2_147_483_648;
export const E84_RANDOM_1_TO_100_CYCLE = 1_000;
export const E99_MAX_ART_ID = 60_000;
export const E99_ART_TICK_MS = 100;
export const E99_ART_TICK_DIVISOR = 100;
export const E99_ART_RANGE_DIVISOR = 100;

const STANDARD_STATS = Object.freeze(['STR', 'DEX', 'VIT', 'MET', 'CHA']);
const ITEM_STAT_TO_CHARACTER_STAT = Object.freeze({
  str: 'STR',
  dex: 'DEX',
  vit: 'VIT',
  mnt: 'MET',
  cha: 'CHA',
});
const WEAPON_SLOTS = new Set([
  'weapon_L',
  'weapon_R',
  'weapon_2hand',
  'weapon_range',
  'weapon_ammo',
]);
const TWO_HANDED_CONFLICTS = Object.freeze([
  'weapon_L',
  'weapon_R',
  'weapon_range',
]);
const ONE_HANDED_CONFLICTS = Object.freeze(['weapon_2hand', 'weapon_range']);
const LEARN_SKILL_COST = 1;
const BASE_UNARMED_DAMAGE = Object.freeze({ min: 3, max: 6 });
const DEFAULT_ATTACK_DELAY_MS = 800;
const DEFAULT_RANGE_TARGET = Object.freeze({ model: null, height: 100 });
const MOB_DAMAGE_WEAPON_PERCENT_F32 = Math.fround(0.02);
const MOB_DAMAGE_HAND_PERCENT_F32 = Math.fround(0.01);
const MOB_ARMOR_SCALE = 0.05;
const MOB_DELAY_MS_SCALE = 20;
const WEAPON_DELAY_MS_SCALE = 50;
const BASE_CRITICAL_CHANCE_PERCENT = 5;
const BASE_CRITICAL_ADJUST = 200;
const DEFENSE_SKILL_ID = 15;
const CURRENT_AC_SKILL_FLAT_FACTOR = 5;
const DEFENSE_FACTOR_PER_AC = 0.013;
const DEFENSE_FACTOR_EXPONENT = 0.225;
const DEFAULT_MELEE_DAMAGE_ADJUST = 100;
const PVE_MELEE_DAMAGE_ADJUST = Object.freeze({
  none: 100,
  easy: 100,
  middle: 70,
  hard: 40,
});
const RESIST_VALUE_MIN = -99;
const RESIST_VALUE_MAX = 200;
const PLAYER_MAX_LEVEL = 100;
const LOW_LEVEL_EXP_BONUS_CAP = 10;
const LOW_LEVEL_EXP_MULTIPLIER = 2;
const DEFAULT_EXP_MULTIPLY = 100;
const DEFAULT_SKILL_EXP_PORTION = 40;
const PLAYER_PROPER_EXP_BASE = 5;
const EXP_GROWTH_PER_LEVEL = 0.06;
const EXP_GROWTH_EXPONENT = 6;
const E83_NPC_EXP_PERCENT_SCALE = 0.01;
const E83_PERCENT_SCALE_F32 = Math.fround(0.01);
const E83_SINGLE_HIGH_MULTIPLIER_F32 = Math.fround(1.2);
const E83_SINGLE_LOW_MULTIPLIER_F32 = Math.fround(0.5);
const E83_SINGLE_CUTOFF_MULTIPLIER_F32 = Math.fround(1.4);
const E83_PENALTY_MULTIPLIER_F32 = Math.fround(0.9);
const E83_SKILL_PORTION_RATE_F32 = Math.fround(0.01);
const E83_SKILL_PORTION_HALF = Math.fround(0.5);
export const SKILL_EXP_MAX_LEVEL = 1000;
const E84_F32_HALF = Math.fround(0.5);
const E84_F32_ONE = Math.fround(1);
const E84_F32_PERCENT = Math.fround(0.01);
const E84_F32_DAMAGE_PERCENT = Math.fround(100);
const E84_F32_ARMOR_DENOMINATOR = Math.fround(1000);
const E84_F32_MINIMUM_DAMAGE_RATIO = Math.fround(0.9);
const E84_F32_PARRY_BASE_BONUS = Math.fround(5);
const E84_ATTACK_TABLE_NAMES = new Set([
  'attack_vs_miss',
  'attack_vs_evade',
  'attack_vs_parry',
  'attack_vs_block',
]);
const E84_PROBABILITY_TABLE_NAMES = new Set([
  'miss_prob',
  'evade_prob',
  'parry_prob',
  'block_prob',
]);
const E84_STAT_BONUS_COLUMNS = Object.freeze([
  'vit_hp_max',
  'vit_hp_regen',
  'mnt_mp_max',
  'mnt_mp_regen',
  'vit_SP_max',
  'vit_SP_regen',
  'attack_vs_block',
  'defend_block',
  'attack_vs_parry',
  'defend_parry',
  'attack_vs_evade',
  'defend_evade',
  'attack_vs_miss',
  'defend_miss',
  'str_melee_max_dam',
  'dex_melee_min_dam',
  'time',
  'nuking',
  'dot_damage',
  'art_general',
  'cha_full_resist',
  'cha_dispel',
  'str_range_bonus',
  'dex_range_speed_bonus',
  'str_range_max_dam',
  'dex_range_min_dam',
  'dex_stelth_speed',
  'dex_critical_adj',
  'dex_battlecast',
  'int_rez_exp',
  'cha_full_resist_hard',
  'str_2h_melee_bonus',
]);
const E84_SKILL_BONUS_COLUMNS = Object.freeze([
  'limpid_mp_max',
  'limpid_mp_regen',
  'athlethic_sp_regen',
  'block',
  'parry',
  'evade',
  'melee',
  'drain',
  'npc_block',
  'npc_parry',
  'npc_evade',
]);
const E84_DEFAULT_NUMBER_1_TO_100_STREAMS = new WeakMap();

const E99_ACTIVE_WEAPON_GROUP_SLOTS = Object.freeze([
  Object.freeze(['weapon_L', 'weapon_R']),
  Object.freeze(['weapon_2hand']),
  Object.freeze(['weapon_range', 'weapon_ammo']),
]);
const E99_SPAWN_WEAPON_SKILL_BY_CATEGORY = Object.freeze([
  6,
  7,
  8,
  9,
  10,
  79,
  11,
  12,
  13,
  14,
]);
const E99_INDEX_WEAPON_SKILL_BY_CATEGORY = Object.freeze([
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  9,
  9,
  10,
  10,
  11,
  11,
  13,
  14,
  14,
  48,
  49,
  52,
]);
const E99_WEAPON_TYPE_TO_CATEGORY = Object.freeze(
  Object.fromEntries(
    E99_ART_WEAPON_TYPE_LABELS.map((label, index) => [label, index + 1]),
  ),
);
const E99_ART_EFFECT_31_SELECTION_RANGE = 4;
const E99_ART_DEFAULT_DELAY_RATE = 100;
const E99_DEFENSE_FLAG_BLUR_MASK = 0x3000;
const E99_DEFENSE_FLAG_PROTECT_MASK = 0x3001;
const E99_ART_REQUIRED_WEAPON_TYPE_MASK = 0b101;
const E99_COST_SCALE_F32 = Math.fround(0.01);
const E99_CASTING_BASE_F32 = Math.fround(100);
const E99_COST_MODIFIER_MIN = -400;
const E99_COST_MODIFIER_MAX = 75;
const E99_CASTING_MODIFIER_MIN = -90;
const E99_CASTING_MODIFIER_MAX = 100;
const E99_WEAPON_TYPE_TO_CATEGORY_NORMALIZED = Object.freeze(
  Object.fromEntries(
    E99_ART_WEAPON_TYPE_LABELS.map((label, index) => [
      label.toLowerCase().replace(/[^a-z0-9]/g, ''),
      index + 1,
    ]),
  ),
);
const E99_ACTIVE_WEAPON_SLOT_PRIORITY = Object.freeze({
  0: Object.freeze(['weapon_R', 'weapon_L']),
  1: Object.freeze(['weapon_2hand']),
  2: Object.freeze(['weapon_range', 'weapon_ammo']),
});
const E99_ART_RUNTIME_BOUNDARIES = Object.freeze([
  'actor+0x19c adjusted-delay cache is supplied as actorDelayRate/actionDelayRate/delayRate; default 100 ticks-per-100 raw ticks',
  'realtime.js forwards payload.artId, keys recast data by ArtID, commits MP->SP at cast_body, and persists both resources and cooldowns',
  'all 17 closed whitelist Arts have castingTime=0; the positive-time pending->cast_body->cleanup path is contract-tested with an internal fixture rather than an active table row',
  'range, direction, hostility, and target identity are snapshotted at prepare; cast_body revalidates live target existence/HP but not the full range/direction/lock state',
  'zone/national filtering, component consumption, and bullet/schedule/event stage delivery remain outside the current direct-damage path',
  'active weapon group uses explicit activeWeaponGroup/activeWeapon when present, otherwise infers group 0/1/2 from equipped slots',
  'spawn_attack_range/spawn_struck_range are represented from model-ranges describeAttackableDistance attackerPart/targetPart',
]);

function buildArtSkillEffect(skillId, config) {
  return Object.freeze({
    kind: 'damage',
    effectId: 31,
    physical: true,
    element: 'physical',
    artBacked: true,
    artIds: config.artIds,
    minSkillLevel: config.minSkillLevel,
    maxSkillLevel: config.maxSkillLevel,
    baseSkillId: 1,
    mpCost: 0,
    spCost: config.spCost,
    castingTime: 0,
    castingTimeMs: 0,
    cooldownTicks: config.recastingTime,
    cooldownMs: config.recastingTime * E99_ART_TICK_MS,
    downtimeTicks: config.downtime,
    downtimeMs: config.downtime * E99_ART_TICK_MS,
    range: config.range,
    selection: 4,
    hostile: 1,
    target: 1,
    style: 2,
    vsResist: config.vsResist,
    successRate: config.successRate,
    myDir: 32,
    tarDir: 0,
    reqItem1: 5,
    reqItem1Slot: 1,
    evidenceLevel: 'A/B',
    evidenceSource: E99_SKILL_RUNTIME_SOURCE,
    skillId,
  });
}

const ART_SKILL_EFFECTS = Object.freeze(
  Object.fromEntries(
    [59, 60].map((skillId) => {
      const group = getE99WhitelistedArtGroup(skillId);
      return [
        skillId,
        buildArtSkillEffect(skillId, {
          artIds: group.artIds,
          minSkillLevel: group.minSkillValues[0],
          maxSkillLevel: group.maxSkillValues.at(-1),
          spCost: group.spCost,
          recastingTime: group.recastingTime,
          downtime: group.downtime,
          range: 120,
          vsResist: group.vsResist,
          successRate: group.successRate,
        }),
      ];
    }),
  ),
);

const E99_ART_EVIDENCE_NOTE =
  'E99 Art.MYD/FRM effect1=31 物理直伤白名单行；费用、施法时间、复唱/硬直、距离、朝向、weapon-skill 防御链与直伤结算消费 DoUpStartCast/cast_art/magic_full_resist/do_direct_effect_primarymelee/E84 已闭合公式。';
const E99_ART_SKILL_EVIDENCE_NOTE =
  '仅接入 E99 白名单 Art 组（Skill59:5841..5850；Skill60:6034..6040）的 effect1=31 物理直伤；其他 active/archived Art 与非白名单记录保持显式未决门禁。';

function e99NormalizeWeaponTypeKey(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function e99WeaponCategory(weaponType, explicitCategory = null) {
  const explicit = Number(explicitCategory);
  if (Number.isSafeInteger(explicit) && explicit > 0) return explicit;
  const raw = String(weaponType ?? '').trim();
  if (!raw) return null;
  return E99_WEAPON_TYPE_TO_CATEGORY[raw.toLowerCase()]
    ?? E99_WEAPON_TYPE_TO_CATEGORY_NORMALIZED[e99NormalizeWeaponTypeKey(raw)]
    ?? null;
}

export function getE99IndexWeaponSkillId(category) {
  const numeric = Number(category);
  if (!Number.isSafeInteger(numeric) || numeric < 1 || numeric > 20) return 0;
  return E99_INDEX_WEAPON_SKILL_BY_CATEGORY[numeric - 1];
}

export function getE99SpawnWeaponSkillId(category) {
  const numeric = Number(category);
  if (!Number.isSafeInteger(numeric) || numeric < 2 || numeric > 11) return 0;
  return E99_SPAWN_WEAPON_SKILL_BY_CATEGORY[numeric - 2];
}

export function resolveE99CastCost(baseCost, modifier = 0) {
  const safeBaseCost = finiteNumberOr(baseCost, 0);
  const safeModifier = clamp(
    finiteNumberOr(modifier, 0),
    E99_COST_MODIFIER_MIN,
    E99_COST_MODIFIER_MAX,
  );
  return Math.trunc(
    E99_COST_SCALE_F32 * ((100 - safeModifier) * safeBaseCost),
  );
}

export function resolveE99CastingAdjust(castingTime, modifier = 0) {
  const rawCastingTime = finiteNumberOr(castingTime, 0);
  if (rawCastingTime === 0) return 0;
  const safeModifier = clamp(
    finiteNumberOr(modifier, 0),
    E99_CASTING_MODIFIER_MIN,
    E99_CASTING_MODIFIER_MAX,
  );
  const numerator = E99_CASTING_BASE_F32 * rawCastingTime;
  const denominator = E99_CASTING_BASE_F32 + safeModifier;
  return Math.trunc(numerator / denominator);
}

export const resolveE99CastingTime = resolveE99CastingAdjust;

function e99ActorDelayRate(actor = {}) {
  return finiteNumberOr(
    actor?.actorDelayRate
      ?? actor?.actionDelayRate
      ?? actor?.adjustedDelayRate
      ?? actor?.delayRate,
    E99_ART_DEFAULT_DELAY_RATE,
  );
}

export function resolveE99ArtTiming(artOrConfig = {}, actorOrOptions = {}) {
  const row = artOrConfig?.row ?? artOrConfig;
  const actor = artOrConfig?.actor ?? actorOrOptions?.actor ?? actorOrOptions;
  const style = Number(row?.style);
  const rawRecastingTime = Math.max(
    0,
    finiteNumberOr(
      row?.recastingTime
        ?? row?.cooldownTicks
        ?? artOrConfig?.cooldownTicks,
      0,
    ),
  );
  const rawDowntime = Math.max(
    0,
    finiteNumberOr(row?.downtime ?? artOrConfig?.downtime, 0),
  );
  const actorDelayRate = e99ActorDelayRate(actor);
  const scaleTicks = (rawTicks) => {
    if (style === 1 || style === 3) return Math.trunc(rawTicks);
    if (style === 2 || style === 4) {
      return Math.trunc(
        (rawTicks / E99_ART_TICK_DIVISOR) * actorDelayRate,
      );
    }
    return 0;
  };
  const cooldownTicks = scaleTicks(rawRecastingTime);
  const downtimeTicks = scaleTicks(rawDowntime);
  return {
    style,
    actorDelayRate,
    rawRecastingTime,
    rawDowntime,
    cooldownTicks,
    downtimeTicks,
    cooldownMs: cooldownTicks * E99_ART_TICK_MS,
    downtimeMs: downtimeTicks * E99_ART_TICK_MS,
    tickMs: E99_ART_TICK_MS,
  };
}

export function resolveE99ArtRange(rawRange, attackableDistanceOrDetails) {
  const distance = typeof attackableDistanceOrDetails === 'object'
    && attackableDistanceOrDetails !== null
    ? Number(attackableDistanceOrDetails.value)
    : Number(attackableDistanceOrDetails);
  const normalizedRawRange = finiteNumberOr(rawRange, 0);
  const multiplier = normalizedRawRange / E99_ART_RANGE_DIVISOR;
  const value = Math.fround(
    multiplier * (Number.isFinite(distance) ? distance : 0),
  );
  return {
    rawRange: normalizedRawRange,
    divisor: E99_ART_RANGE_DIVISOR,
    multiplier,
    attackableDistance: distance,
    value,
    range: round(value, 3),
  };
}

function e99DescribeArtRange(attacker, target, rawRange) {
  const details = describeAttackableDistance(attacker, target);
  const resolved = resolveE99ArtRange(rawRange, details);
  return {
    ...resolved,
    rangeRaw: resolved.value,
    range: resolved.range,
    details,
    source: details.source,
    formula:
      'f32((rawRange / 100) * get_attackable_distance(attacker, target))',
  };
}

function e99ActorPosition(actor) {
  const x = finiteNumberOr(actor?.x, null);
  const plane = finiteNumberOr(actor?.y, null);
  const z = finiteNumberOr(actor?.z, null);
  const vertical = plane ?? z;
  if (x === null || vertical === null) return null;
  return { x, z: vertical };
}

export function resolveE99DirectionCheck({
  attacker = null,
  target = null,
  attackerPosition = null,
  targetPosition = null,
  heading = undefined,
  myDir = 32,
} = {}) {
  const normalizedWindow = clamp(
    Math.trunc(finiteNumberOr(myDir, 32)),
    0,
    255,
  );
  if (normalizedWindow === 0) {
    return {
      ok: true,
      allowed: true,
      skipped: true,
      code: null,
      myDir: 0,
      wrapApplied: false,
      source: E99_SKILL_RUNTIME_SOURCE,
      formula:
        'myDir==0 immediately succeeds; otherwise get_spawn_direction(attacker, target); if heading>192 && direction<64 direction+=256; abs(heading-direction)<=myDir',
    };
  }
  const sourcePosition = attackerPosition ?? e99ActorPosition(attacker);
  const destinationPosition = targetPosition ?? e99ActorPosition(target);
  if (!sourcePosition || !destinationPosition) {
    return {
      ok: false,
      code: 'POSITION_REQUIRED',
      allowed: false,
      skipped: false,
      myDir: normalizedWindow,
      source: E99_SKILL_RUNTIME_SOURCE,
    };
  }
  const resolvedHeading = finiteNumberOr(
    heading === undefined ? e84LegacyActorHeading(attacker) : heading,
    0,
  );
  let direction = resolveE84SpawnDirection(
    sourcePosition,
    destinationPosition,
  );
  const wrapApplied = resolvedHeading > 192 && direction < 64;
  if (wrapApplied) direction += 256;
  const difference = resolvedHeading - direction;
  const allowed = Math.abs(difference) <= normalizedWindow;
  return {
    ok: allowed,
    allowed,
    skipped: false,
    code: allowed ? null : 'OUT_OF_DIRECTION',
    heading: resolvedHeading,
    direction,
    rawDirection: wrapApplied ? direction - 256 : direction,
    difference,
    myDir: normalizedWindow,
    wrapApplied,
    source: E99_SKILL_RUNTIME_SOURCE,
    formula:
      'myDir==0 immediately succeeds; otherwise get_spawn_direction(attacker, target); if heading>192 && direction<64 direction+=256; abs(heading-direction)<=myDir',
  };
}

export function resolveE99DirectDamage({
  row,
  skillLevel,
  rawMin,
  rawMax,
  damageRoll,
} = {}) {
  requireObject(row, 'E99 Art 行');
  const roll = Number(damageRoll);
  if (!Number.isInteger(roll) || roll < 1 || roll > 100) {
    throw new RangeError('E99 Art 直伤 roll 必须是 1..100 的整数');
  }
  const safeSkillLevel = Math.max(0, finiteNumberOr(skillLevel, 0));
  const minimum = finiteNumberOr(rawMin, 0);
  const maximum = Math.max(minimum, finiteNumberOr(rawMax, minimum));
  const effectFixedValue = (
    (row.effect1Max - row.effect1Min)
      * (safeSkillLevel - row.minSkillValue)
    + row.effect1Min
  );
  const rawRangeRoll = (
    (roll / 100) * (maximum - minimum) + minimum
  );
  const rawDamage = Math.trunc(
    0.01 * ((100 + effectFixedValue) * rawRangeRoll),
  );
  return {
    damageRoll: roll,
    skillLevel: safeSkillLevel,
    effectFixedValue,
    rawMin: minimum,
    rawMax: maximum,
    rawRangeRoll,
    rawDamage,
    formula:
      'trunc(f64(0.01 * ((100+fixed) * ((roll/100.0)*(rawMax-rawMin)+rawMin))))',
  };
}

const SYSTEM_ONLY_SKILL_IDS = new Set([79, 80]);

const SKILL_RUNTIME_CLASSIFICATIONS = Object.freeze({
  6: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.name',
    evidenceNote: '原表名称为“匕首技巧”，职业描述为 0；按武器技巧被动学习记录处理，不生成主动伤害或属性加成。',
  }),
  7: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明更高效使用剑并提高伤害；属于自动生效的技巧，原版属性公式尚未恢复，不生成主动伤害。',
  }),
  8: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明更高效使用斧并提高伤害；属于自动生效的技巧，原版属性公式尚未恢复，不生成主动伤害。',
  }),
  9: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明更高效使用钝器并提高伤害；属于自动生效的技巧，原版属性公式尚未恢复，不生成主动伤害。',
  }),
  13: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明使用盾牌格挡概率随技巧等级提高；原版格挡公式尚未恢复，不生成主动伤害。',
  }),
  16: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明用武器格开或卸开攻击的概率随技巧等级提高；原版格挡公式尚未恢复，不生成主动伤害。',
  }),
  17: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明闪避攻击的概率随技巧等级提高；原版闪避公式尚未恢复，不生成主动伤害。',
  }),
  33: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述明确说明学习后会自动触发的战斗施法专注；不把该记录解释为主动法术伤害。',
  }),
  36: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明提高 MP 上限与 MP 回复速度；原版数值公式尚未恢复，不生成主动伤害。',
  }),
  44: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.name',
    evidenceNote: '原表名称为“弓箭使用”且职业描述为 0；按武器运用类被动学习记录处理，不生成主动伤害。',
  }),
  48: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.name',
    evidenceNote: '原表名称为“乐器1精通”且职业描述为 0；按乐器掌握类被动学习记录处理，不生成主动伤害。',
  }),
  49: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.name',
    evidenceNote: '原表名称为“乐器2精通”且职业描述为 0；按乐器掌握类被动学习记录处理，不生成主动伤害。',
  }),
  53: Object.freeze({
    category: 'passive',
    castable: false,
    effectStatus: 'PASSIVE_EFFECT_NOT_APPLIED',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.<class>.sourceDescription',
    evidenceNote: '原表职业描述说明提高 SP 回复速度；原版数值公式尚未恢复，不生成主动伤害。',
  }),
  57: Object.freeze({
    category: 'skill-family',
    castable: false,
    effectStatus: 'SKILL_FAMILY_ONLY',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.warlock.sourceDescription',
    evidenceNote: '原表职业描述称其为妖术师的攻击型魔法“계열”（系谱）；原表没有该记录的独立施放效果，不生成主动伤害。',
  }),
  58: Object.freeze({
    category: 'skill-family',
    castable: false,
    effectStatus: 'SKILL_FAMILY_ONLY',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.classes.warlock.sourceDescription',
    evidenceNote: '原表职业描述称其为提高闪避与抗性的魔法“계열”（系谱）；原表没有该记录的独立施放效果，不生成主动伤害。',
  }),
  61: Object.freeze({
    category: 'skill-family',
    castable: false,
    effectStatus: 'SKILL_FAMILY_ONLY',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.name + Skill.classes.rogue.sourceDescription',
    evidenceNote: '名称为“浪人传统”，描述概括吹箭的多种毒攻击；属于技能系谱说明，尚未闭合到单个可施放动作。',
  }),
  62: Object.freeze({
    category: 'unresolved-active',
    castable: false,
    effectStatus: 'UNRESOLVED',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.classes.rogue.sourceDescription',
    evidenceNote: '原表描述为避开敌人视线并隐藏的技术；主动/被动归属、持续时间与效果公式均未恢复，禁止猜测为伤害技能。',
  }),
  79: Object.freeze({
    category: 'system-only',
    castable: false,
    effectStatus: 'SYSTEM_ONLY',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.name',
    evidenceNote: '原表名称为“怪物系统技巧”；归为怪物/系统内部记录，不向玩家开放学习或施放。',
  }),
  80: Object.freeze({
    category: 'system-only',
    castable: false,
    effectStatus: 'SYSTEM_ONLY',
    evidenceLevel: 'A',
    evidenceSource: 'Skill.name',
    evidenceNote: '原表名称为“游戏控制(运营者专用)”；不向玩家开放学习或施放。',
  }),
});

export function getSkillRuntimeState(skillOrId) {
  const id = typeof skillOrId === 'object' && skillOrId !== null
    ? Number(skillOrId.id)
    : Number(skillOrId);
  const override = ART_SKILL_EFFECTS[id];
  if (override) {
    return {
      skillId: id,
      category: 'active',
      castable: true,
      effectStatus: 'MAPPED_E99_ART_WHITELIST',
      effectKind: override.kind,
      evidenceLevel: override.evidenceLevel,
      evidenceSource: override.evidenceSource,
      evidenceNote: E99_ART_EVIDENCE_NOTE,
      attributeEffectStatus: 'not-applicable',
      artIds: override.artIds,
      minSkillLevel: override.minSkillLevel,
      maxSkillLevel: override.maxSkillLevel,
      activeWeaponGroup: 0,
      requiredWeaponSlot: 'weapon_R',
      requiredWeaponTypes: Object.freeze(['1hsword', '1hblade']),
    };
  }
  const classification = SKILL_RUNTIME_CLASSIFICATIONS[id] ?? {
    category: 'unresolved',
    castable: false,
    effectStatus: 'UNRESOLVED',
    evidenceLevel: 'B-inferred',
    evidenceSource: 'Skill.classes',
    evidenceNote: '当前职业列没有开放学习门槛，或该记录没有显式主动效果映射；不开放施放。',
  };
  return {
    skillId: id,
    effectKind: null,
    ...classification,
    attributeEffectStatus: classification.category === 'system-only'
      ? 'not-applicable'
      : 'unresolved-not-applied',
  };
}

function buildSkillRuntimeCatalog() {
  return Object.fromEntries(
    GAYAX_CONTENT.skillDefinitions.map((skill) => [
      String(skill.id),
      Object.freeze(getSkillRuntimeState(skill)),
    ]),
  );
}

export const GAMEPLAY_RULES = Object.freeze({
  source: GAMEPLAY_RULES_SOURCE,
  originalEvidence: Object.freeze({
    itemDamage: 'Item.WeaponDamage / AttackDelay / AttackRange / ArmorAC',
    equipmentRestrictions:
      'Item.EquipmentSlotMask / compatibleLevel / raceMask / classMask',
    mobCombat: 'Mob.resources.hp / ac / handDamage / delay / level',
    currentAc:
      'spawn_adjust_curAC 0x0808e804: max(0, defenseSkill*5 + (round(0.01*defenseSkill)+1)*baseAC)',
    defenseDamage:
      'final_melee_damage 0x080b9cf0: trunc((rawDamage / f32((1+0.013*curAC)^0.225 * (curAC+1000)/1000) * mitigation * adjust_pvx_balance * f32(0.01)) * criticalMultiplier)',
    meleeCritical:
      'primary_melee_attack 0x080b9e84: critRoll <= critRateE80+5; (200+critAdjust)/100; blur -> miss -> parry/evade/block with reasons 5/1/2/3/4',
    e84RandomStreams:
      'number1_100 0x08123630 cycles the 1000-entry table at 0x083cbc40; number 0x08064f94 scales external random by 2147483648 and truncates toward zero',
    e84MainhandTables:
      '12 zoned-x86 mainhand tables archived with byte-length and SHA-256 verification; stat_bonus and skill_bonus reuse GAYAX_CHARACTER_INIT',
    e84OriginalDefects:
      'default e84-original-defects preserves defender_protect_evade attack_vs_parry lookup and spawn_adjust_damage mode=2 double [3,0] read; e84-fixed-defects is explicit only',
    mobDamage:
      'get_npc_damage 0x080c3520: trunc(f32(0.02)*weaponDamage*level) + trunc(f32(0.01)*handDamage*statBonus); stat_bonus dex_range_min_dam[DEX] for min and str_range_max_dam[STR] for max',
    npcDamageFormula:
      'trunc(f32(0.02) * weaponDamage * npcLevel) + trunc(f32(0.01) * handDamage * statBonus)',
    npcWeaponBinding:
      'NPC drop rows are not equipped by default; weaponDamage/activeWeaponDamage/equipment.weapon are explicit adapter inputs only',
    drops: 'Mob.drops[].itemId and drops[].probability',
    experienceTable: 'exp_guideline.txt levelup_exp',
    e99SkillBaseCost:
      'get_cast_cost 0x080a1a18: clamp(modifier,-400,75); x87 RC=3 trunc(f32(0.01) * f32((100-modifier)*baseCost)); MP actor+0xb9c, SP actor+0xba0',
    e99CastingTime:
      'get_casting_adj 0x080a164c: castingtime=0 -> 0; else clamp(actor+0xbac + actor+0xbb0,-90,100); x87 RC=3 trunc(f32(100*castingtime) / f32(100+modifier))',
    e99ArtTiming:
      'spawn_get_art_downtime 0x080a2dec / spawn_get_art_recastingtime 0x080a2ef8: style 1/3 raw ticks; style 2/4 x87 RC=3 trunc((raw/100)*actor+0x19c); tick=100ms',
    e99ArtRangeAndDirection:
      'DoUpStartCast 0x080a4854 selection 4/5: cast_body_check_distance 0x080a2bd4 style2 final f32 scale of get_attackable_distance; my_dir 0x080a1b20 immediately allows 0 and otherwise wraps heading>192/direction<64; tar_dir 0x080a1a98',
    e99ArtDefenseAndDamage:
      'cast_art 0x0809fc54 -> magic_full_resist 0x0809de1c style2/weapon branch E84 blur->miss->protect using Art success_rate; do_direct_effect_primarymelee 0x080eb170 external number(1,100) crit then number1_100 direct damage via double constants and x87 RC=3 truncation, final_melee_damage, f32 mode=1 siege with RC=3 truncation, critical reason 0x0f only on nonzero final damage',
    e99WeaponSkillMapping:
      'get_spawn_weapon_skill_id 0x080b8270 category 2..11 -> [6,7,8,9,10,79,11,12,13,14]; get_index_weapon_skill 0x080c2b4c category 1..20 -> [6,6,7,7,8,8,9,9,9,9,10,10,11,11,13,14,14,48,49,52]; active groups 0:[weapon_L,weapon_R], 1:[weapon_2hand], 2:[weapon_range,weapon_ammo]',
    killExperience:
      'E83 single kill: npc_give_experience 0x080c5a3c / player_proper_experience 0x080c5b64 / calc_exp_in_condition_single 0x080c7af8; x87 RC=3 truncation with f32 constants and f64 base curve',
    skillExperienceSplit:
      'E164 take_skillexp_from_exp 0x080fef14: product32=imul(skillPortion,totalXp); skillXp=trunc(product32*f32(0.01)+f32(0.5)); characterDelta=totalXp-skillXp',
    skillExperienceTable:
      'skill_exp.txt levels 1..1000 are loaded as uint32 requirements; raw 4294967296 rows level 701..1000 wrap to 0; resolveSkillRequirement exposes internal totalSkillLevel and applySkillExperience tracks per-level skillExp separately from UI mastery labels',
    playerLevelCap: 'spawn_get_level_experience 0x080c6454 / player_level_up 0x08085f04: level 100',
    levelResources:
      'hp/mp/sp tables and CharBaseStatus + stat_bonus/skill_bonus resource formula',
    skills: 'Skill.classes.<class>.minLearnLevel / maxSkillLevel',
    mobAiFields:
      'Mob.stats.met / aggroRange / chaseRange / helpRange / runSpeed / wimpyRate / positionType + SpawnGroup.territoryRadius',
    modelRanges: MODEL_RANGE_EVIDENCE.modelTable,
    modelRangeDivisors: MODEL_RANGE_EVIDENCE.modelDivisors,
    attackableDistance: MODEL_RANGE_EVIDENCE.attackableDistance,
    equipmentWeight:
      'PC itemsWeight = sum of equipped item.weight; weightPenalty = round(-100 * (itemsWeight - curSTR) / curSTR) when itemsWeight >= curSTR',
    movementSpeed:
      'spawn_change_modspeed 0x080c20b8: rawModSpeed = speedMod + baseRunSpeed + weightPenalty + (hp_run_speed[HP percent] - 100), clamp 0..255 for movement at 0.1 world units/s per speed point',
    patrolNodes:
      'PatrolNode ZoneID / PatrolPathID / Serial / WaitTime / X / Y / Z (1829 rows, 229 paths, 190 referenced groups)',
  }),
  temporary: Object.freeze({
    unarmedDamage: `${BASE_UNARMED_DAMAGE.min}-${BASE_UNARMED_DAMAGE.max}`,
    strengthDamageDivisor: 25,
    magicDamageFormula:
      '4 + floor(MET / 20) to 4 + floor(MET / 20) + ceil(MET / 30)',
    weaponDelayFormula:
      `max(${DEFAULT_ATTACK_DELAY_MS}, raw attackDelay * ${WEAPON_DELAY_MS_SCALE}ms)`,
    mobArmorScale: MOB_ARMOR_SCALE,
    mobDelayFormula:
      `clamp(raw delay * ${MOB_DELAY_MS_SCALE}ms, 1000ms, 4000ms)`,
    currentAcFormula:
      `max(0, defenseSkill * ${CURRENT_AC_SKILL_FLAT_FACTOR} + (round(0.01 * defenseSkill) + 1) * baseAC)`,
    defenseFactorFormula:
      `f32((1 + ${DEFENSE_FACTOR_PER_AC} * curAC)^${DEFENSE_FACTOR_EXPONENT} * (curAC + 1000) / 1000)`,
    finalMeleeDamageFormula:
      'E84 trunc(((rawDamage / defenseFactor) * mitigation * balance) * f32(0.01) * criticalMultiplier)',
    meleeDamageDifficulty:
      'legacy explicit difficulty/meleeDamageAdjust is an adapter override: none/easy=100, middle=70, hard=40; otherwise E84 adjust_pvx_balance',
    resistanceFactorFormula:
      `extraMitigation=0 -> 1; otherwise f32(100 / (max(extraMitigation, -99) + 100)); legacy resistValue is clamped to ${RESIST_VALUE_MIN}..${RESIST_VALUE_MAX} as an adapter`,
    basicAttackMissChance:
      'E84 attacker_miss: threshold=clamp(trunc(100-pressure),1,99); roll<=threshold',
    basicAttackCriticalChance:
      `E84 critRoll <= critRateE80 + 5; Web criticalChanceMod maps to critRateE80 (${BASE_CRITICAL_CHANCE_PERCENT}% base)`,
    basicAttackCriticalMultiplier:
      `(${BASE_CRITICAL_ADJUST} + criticalAdjust) / 100 (base 2.0x)`,
    e84DefectCompatibility:
      `default ${E84_DEFECT_MODE_ORIGINAL}; explicit ${E84_DEFECT_MODE_FIXED} switches evade back to attack_vs_evade and mode=2 max read to slot [3,1]`,
    e84MainhandUnclosed:
      'Generic PC/NPC item-damage producers, craft bonus, E109 full active-weapon-group mapping, dual-wield/offhand orchestration, x87 bit-exact rounding, mob skills/drops/death penalty remain outside this slice; E99 Art runtime consumes only the verified active-group and weapon-skill mappings',
    dropProbabilityInterpretation:
      'percentage in [0,100], each drop slot rolled independently',
    killExperience:
      `E83 exact single-kill truncation for npc/proper curves, 1.2/0.5/1.4 proper correction, 0.9 penalty, continuous decayed*exp_rate*f32(0.01), level<=10 x2, and f32 percent bonuses; Web campExpMod source naming remains temporary`,
    skillExperienceSection:
      `default UI percentage=${DEFAULT_SKILL_EXP_PORTION}; internal totalSkillLevel mapping and runtime skill-state read/write remain open`,
    playerLevelCap: PLAYER_MAX_LEVEL,
    compatibleLevelZero: 'treated as no level requirement',
    flatItemResources: 'item.stats.hp/mp/vp add directly to maxHp/maxMp/maxSp',
    skillLearningCost: `${LEARN_SKILL_COST} skill point`,
    skillPointOnLevelUp:
      'none; original player_level_up does not award skill points',
    skillAutoUnlockOnLevelUp:
      'not-applied; Web learnedSkills has no original -1 locked-skill sentinel',
    weaponDpsTables:
      'not-integrated; melee_base_dps / dps_compatiblelevel / comp_lvl_weapon_dam_bonus remain outside imported content',
    skillEffects:
      'only E99 Skill59/60 whitelisted Art groups are castable; E99 cost/timing/range/direction/defense/damage formulas are used and all unclosed effects reject with SKILL_EFFECT_UNRESOLVED',
    e99ArtRuntimeBoundaries:
      E99_ART_RUNTIME_BOUNDARIES.join('; '),
    unmappedSkillFallback:
      'disabled; passive, skill-family, unresolved-active and system-only records never become damage spells',
    fullRestoreOnLevelUp:
      'current HP/MP/SP are restored to new maxima after at least one level-up',
    mobAiStateMachine:
      'web-replica-temporary idle/patrol/wander/chase/attack/evade orchestration; E39 MET range scaling, 10-point hate creation, LinkMob help and 60-tick decay are integrated, while the full zoned heartbeat remains unported',
    mobAiAggro:
      'E39 f32 (100 + 1.5 * MET) scaling for raw aggro/chase comparisons when MET and raw ranges are available; idle visible aggro preserves the raw radius, while find_max_hate uses scaled aggro/chase; lowLevelPassiveThreshold defaults to 0 (disabled) and remains an explicit compatibility override only',
    mobAiChaseAndLeash:
      'E39 f32 (100 + 1.5 * MET) scaling for raw chaseRange when MET and raw ranges are available; otherwise raw chaseRange is clamped to 60..900; territoryRadius defaults to 300 and caps the home leash',
    mobAiHateAndHelp:
      'E39 initial 10-point hate, no-distance LinkMob help and 60-tick decay are integrated; unresolved get_hate_hv_mod_final uses temporary neutral statusMod=100/finalMod=1, and target selection still does not switch by max hate',
    mobAiMoveSpeed:
      'signed raw runSpeed preserved; NPC additive HP modifier uses 30/50/70/83/100; fixed/statue subtract 10000; effective speed clamps 0..255 and maps to 0.1 world units/s; evade return uses the same speed',
    mobAiPatrol:
      'PatrolNode coordinates converted from server-global to zone-local; WaitTime honored; ping-pong direction is temporary',
    mobAiWander:
      'Mob.positionType=randomwalk without PatrolNode wanders within 64 units of home using deterministic temporary goals',
    mobAiSafeZone:
      'starter village spawn radius 150 suppresses aggro and forces evade; no original safe-zone rule was recovered',
    playerDeathAndRespawn:
      'runtime-only death lock, 3000ms auto respawn at current world spawn, full resources, 2500ms spawn protection; original death penalties are not recovered',
    missingActorHeight:
      'non-empty test/runtime actors without an explicit raw height percent use 100 (1.0 scale) solely as a compatibility fallback',
    mobDefaultTargetAttackableRange:
      'getMobCombatStats evaluates attackable distance against the Web default target model/height; its values remain a temporary diagnostic until target selection is bound at runtime',
  }),
  mobAi: MOB_AI_RULES,
  skillEffects: Object.freeze(
    Object.fromEntries(
      Object.entries(ART_SKILL_EFFECTS).map(([id, effect]) => [
        id,
        Object.freeze({ ...effect }),
      ]),
    ),
  ),
  skillRuntime: Object.freeze(buildSkillRuntimeCatalog()),
});

export function getGameplayRules() {
  return structuredClone(GAMEPLAY_RULES);
}

function requireObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new RangeError(`${label}必须是对象`);
  }
  return value;
}

function finiteInteger(value, label, { min = 0, fallback = null } = {}) {
  if (value === undefined || value === null) {
    if (fallback !== null) return fallback;
    throw new RangeError(`${label}不能为空`);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min) {
    throw new RangeError(`${label}必须是不小于 ${min} 的整数`);
  }
  return number;
}

function finiteNonNegative(value, fallback = 0) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, places = 0) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function unitRandom(random) {
  if (typeof random !== 'function') {
    throw new RangeError('随机源必须是函数');
  }
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError('随机源必须返回 [0, 1) 内的数');
  }
  return value;
}

function randomInteger(min, max, random) {
  return min + Math.floor(unitRandom(random) * (max - min + 1));
}

function finiteNumberOr(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function calculateCurrentAc(baseAc, defenseSkill = 0) {
  const safeBaseAc = Math.max(0, Math.round(finiteNumberOr(baseAc, 0)));
  const safeDefenseSkill = Math.max(
    0,
    Math.trunc(finiteNumberOr(defenseSkill, 0)),
  );
  return Math.max(
    0,
    safeDefenseSkill * CURRENT_AC_SKILL_FLAT_FACTOR
      + (
        Math.round(0.01 * safeDefenseSkill) + 1
      ) * safeBaseAc,
  );
}

function resolveCharacterDefenseSkill(character) {
  const explicit =
    character?.defenseSkill
    ?? character?.initialState?.defenseSkill;
  if (explicit !== undefined && explicit !== null && explicit !== '') {
    return Math.max(0, Math.trunc(finiteNumberOr(explicit, 0)));
  }
  const learned = normalizeLearnedSkillEntries(undefined, character);
  return learned.find((entry) => entry.id === DEFENSE_SKILL_ID)?.level ?? 0;
}

function lookupStatBonusRow(statValue) {
  const stat = clamp(
    Math.round(finiteNumberOr(statValue, 1)),
    1,
    255,
  );
  const rows = Array.isArray(GAYAX_CHARACTER_INIT.tables.statBonus)
    ? GAYAX_CHARACTER_INIT.tables.statBonus
    : [];
  return rows.find((row) => Number(row?.stat) === stat)
    ?? rows[stat - 1]
    ?? null;
}

function calculateDefenseFactor(currentAc) {
  const safeAc = Math.max(0, finiteNumberOr(currentAc, 0));
  return (
    (1 + DEFENSE_FACTOR_PER_AC * safeAc) ** DEFENSE_FACTOR_EXPONENT
    * (safeAc + 1000)
    / 1000
  );
}

function calculateResistanceFactor(rawResistValue) {
  const resistValue = finiteNumberOr(rawResistValue, 0);
  if (resistValue === 0) return 1;
  return 100 / (
    clamp(resistValue, RESIST_VALUE_MIN, RESIST_VALUE_MAX) + 100
  );
}

function resolveMeleeDamageAdjust(attacker, target) {
  const explicit =
    attacker?.meleeDamageAdjust
    ?? target?.meleeDamageAdjust;
  if (explicit !== undefined && explicit !== null && explicit !== '') {
    return Math.max(0, finiteNumberOr(explicit, DEFAULT_MELEE_DAMAGE_ADJUST));
  }
  const difficultyRaw =
    attacker?.difficulty
    ?? attacker?.pveDifficulty
    ?? target?.difficulty
    ?? target?.pveDifficulty
    ?? 'easy';
  const difficulty = String(difficultyRaw).trim().toLowerCase();
  return PVE_MELEE_DAMAGE_ADJUST[difficulty]
    ?? DEFAULT_MELEE_DAMAGE_ADJUST;
}

function normalizeCharacterContext(character) {
  requireObject(character, '角色');
  const initialState = character.initialState && typeof character.initialState === 'object'
    ? character.initialState
    : {};
  const classSelector =
    character.classId
    ?? character.class?.id
    ?? character.classKey
    ?? initialState.classId
    ?? 1;
  const raceSelector =
    character.raceId
    ?? character.race?.id
    ?? character.raceKey
    ?? initialState.raceId
    ?? 1;
  const characterClass = getClass(classSelector);
  const race = getRace(raceSelector);
  if (!characterClass) {
    throw new RangeError(`未知职业: ${classSelector}`);
  }
  if (!race) {
    throw new RangeError(`未知种族: ${raceSelector}`);
  }
  return {
    initialState,
    characterClass,
    race,
    raceId: race.id,
    classId: characterClass.id,
    classKey: characterClass.key,
    level: finiteInteger(
      character.level ?? initialState.level,
      '角色等级',
      { min: 1, fallback: 1 },
    ),
  };
}

function normalizeItemResolver(itemDefinitions) {
  if (typeof itemDefinitions === 'function') {
    return itemDefinitions;
  }
  if (itemDefinitions instanceof Map) {
    return (itemId) => itemDefinitions.get(Number(itemId)) ?? null;
  }
  if (Array.isArray(itemDefinitions)) {
    const byId = new Map(
      itemDefinitions.map((item) => [Number(item.id ?? item.itemId), item]),
    );
    return (itemId) => byId.get(Number(itemId)) ?? null;
  }
  if (itemDefinitions && typeof itemDefinitions === 'object') {
    return (itemId) => itemDefinitions[Number(itemId)] ?? null;
  }
  return getItem;
}

function inventoryItemId(row) {
  const raw = row?.itemId
    ?? row?.item_id
    ?? row?.itemKey
    ?? row?.item_key
    ?? row?.item?.id;
  const itemId = Number(raw);
  return Number.isSafeInteger(itemId) && itemId > 0 ? itemId : null;
}

function inventoryEquippedSlot(row) {
  const value =
    row?.equippedSlot
    ?? row?.equipped_slot
    ?? (row?.equipped === true ? row?.slotName : null)
    ?? null;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function normalizeInventoryItem(row) {
  if (!row || typeof row !== 'object') return null;
  const itemId = inventoryItemId(row);
  if (!itemId) return null;
  return {
    inventoryItemId: row.id ?? null,
    itemId,
    equippedSlot: inventoryEquippedSlot(row),
    raw: row,
  };
}

function resolveItemDefinition(entry, resolver) {
  return resolver(entry.itemId) ?? entry.raw?.item ?? null;
}

function resolveBaseStats(character, context) {
  const explicitBase =
    character.initialState?.baseStats
    ?? character.baseStats
    ?? null;
  const explicitAllocation =
    character.initialState?.statAllocation
    ?? character.statAllocation
    ?? {};
  const storedStats =
    character.initialState?.stats
    ?? character.stats
    ?? null;

  if (!explicitBase && storedStats) {
    return Object.fromEntries(
      STANDARD_STATS.map((key) => [
        key,
        finiteNonNegative(storedStats[key], 0),
      ]),
    );
  }

  return Object.fromEntries(
    STANDARD_STATS.map((key) => [
      key,
      finiteNonNegative(
        explicitBase?.[key] ?? context.race.stats[key],
        0,
      )
        + finiteNonNegative(explicitAllocation?.[key], 0),
    ]),
  );
}

function resolveEquippedItems(inventory, itemResolver) {
  const result = [];
  for (const rawRow of Array.isArray(inventory) ? inventory : []) {
    const entry = normalizeInventoryItem(rawRow);
    if (!entry || !entry.equippedSlot) continue;
    const item = resolveItemDefinition(entry, itemResolver);
    if (!item) continue;
    result.push({ ...entry, item });
  }
  return result;
}

function resolveCombatStats(character, inventory, itemDefinitions) {
  const context = normalizeCharacterContext(character);
  const baseStats = resolveBaseStats(character, context);
  const itemResolver = normalizeItemResolver(itemDefinitions);
  const equippedItems = resolveEquippedItems(inventory, itemResolver);
  const equipmentPrimary = Object.fromEntries(
    STANDARD_STATS.map((key) => [key, 0]),
  );
  const equipmentRawStats = {
    hp: 0,
    mp: 0,
    vp: 0,
  };
  const warnings = [];
  const equipped = [];

  let weaponDamageMin = 0;
  let weaponDamageMax = 0;
  let baseArmorAc = 0;
  let weaponDelayValues = [];
  let weaponRanges = [];
  let weaponCount = 0;
  let equipmentWeight = 0;

  for (const { item, equippedSlot, inventoryItemId: rowId } of equippedItems) {
    const stats = item.stats && typeof item.stats === 'object' ? item.stats : {};
    const itemWeight = Number(item.weight);
    if (Number.isFinite(itemWeight) && itemWeight > 0) {
      equipmentWeight += itemWeight;
    }
    for (const [rawKey, characterKey] of Object.entries(ITEM_STAT_TO_CHARACTER_STAT)) {
      const value = Number(stats[rawKey]);
      if (Number.isFinite(value)) {
        equipmentPrimary[characterKey] += value;
      }
    }
    for (const resourceKey of Object.keys(equipmentRawStats)) {
      const value = Number(stats[resourceKey]);
      if (Number.isFinite(value)) {
        equipmentRawStats[resourceKey] += value;
      }
    }
    const armorAc = Number(item.armorAc);
    if (Number.isFinite(armorAc)) {
      if (armorAc < 0) {
        warnings.push({
          code: 'NEGATIVE_ITEM_ARMOR',
          itemId: Number(item.id),
          value: armorAc,
        });
      } else {
        baseArmorAc += armorAc;
      }
    }
    if (item.category === 'weapon' || WEAPON_SLOTS.has(equippedSlot)) {
      const damageMin = Number(item.weaponDamage?.min);
      const damageMax = Number(item.weaponDamage?.max);
      if (Number.isFinite(damageMin) && damageMin > 0) {
        weaponDamageMin += damageMin;
      }
      if (Number.isFinite(damageMax) && damageMax > 0) {
        weaponDamageMax += damageMax;
      } else if (Number.isFinite(damageMin) && damageMin > 0) {
        weaponDamageMax += damageMin;
      }
      if (Number.isFinite(damageMin) && damageMin > 0) {
        weaponCount += 1;
      }
      const delay = Number(item.attackDelay);
      if (Number.isFinite(delay) && delay > 0) {
        weaponDelayValues.push(delay);
      }
      const range = Number(item.attackRange);
      if (Number.isFinite(range) && range > 0) {
        weaponRanges.push(range);
      }
    }
    equipped.push({
      inventoryItemId: rowId,
      itemId: Number(item.id),
      name: item.name,
      slot: equippedSlot,
      armorAc: Number.isFinite(armorAc) ? Math.max(0, armorAc) : 0,
    });
  }

  const stats = Object.fromEntries(
    STANDARD_STATS.map((key) => [
      key,
      Math.max(1, Math.round(baseStats[key] + equipmentPrimary[key])),
    ]),
  );
  const strengthBonus = Math.max(0, Math.floor(stats.STR / 25));
  const baseAC = Math.max(0, Math.round(baseArmorAc));
  const defenseSkill = resolveCharacterDefenseSkill(character);
  const currentAC = calculateCurrentAc(baseAC, defenseSkill);
  const attackMin = Math.round(
    BASE_UNARMED_DAMAGE.min + weaponDamageMin + strengthBonus,
  );
  const attackMax = Math.max(
    attackMin,
    Math.round(BASE_UNARMED_DAMAGE.max + weaponDamageMax + strengthBonus),
  );
  const rawAttackDelay = weaponDelayValues.length > 0
    ? Math.max(...weaponDelayValues)
    : null;
  const attackDelayMs = rawAttackDelay === null
    ? DEFAULT_ATTACK_DELAY_MS
    : clamp(
        Math.round(rawAttackDelay * WEAPON_DELAY_MS_SCALE),
        DEFAULT_ATTACK_DELAY_MS,
        4000,
      );
  const weaponAttackRange = weaponRanges.length > 0
    ? Math.max(...weaponRanges)
    : 0;
  const model = character?.model
    ?? character?.initialState?.model
    ?? null;
  const rawHeight = character?.height
    ?? character?.initialState?.height
    ?? null;
  const attackRangeDetails = describeAttackableDistance(
    {
      model,
      height: rawHeight,
      weaponAttackRange,
    },
    DEFAULT_RANGE_TARGET,
  );
  const height = attackRangeDetails.attackerHeight;
  const attackRange = attackRangeDetails.value;
  const magicMin = 4 + Math.floor(stats.MET / 20);
  const magicMax = magicMin + Math.ceil(stats.MET / 30);

  let basePool;
  try {
    basePool = computeResourcePool({
      level: context.level,
      classId: context.classId,
      raceRow: stats,
      hpRows: GAYAX_CHARACTER_INIT.tables.levelBases.hp,
      mpRows: GAYAX_CHARACTER_INIT.tables.levelBases.mp,
      spRows: GAYAX_CHARACTER_INIT.tables.levelBases.sp,
      statBonusRows: GAYAX_CHARACTER_INIT.tables.statBonus,
      skillBonusRows: GAYAX_CHARACTER_INIT.tables.skillBonus,
    });
  } catch (error) {
    throw new RangeError(`无法计算角色资源池: ${error.message}`);
  }

  const flatResourceBonus = {
    hp: Math.round(equipmentRawStats.hp),
    mp: Math.round(equipmentRawStats.mp),
    sp: Math.round(equipmentRawStats.vp),
  };
  const maxHp = Math.max(1, basePool.values.hp + flatResourceBonus.hp);
  const maxMp = Math.max(0, basePool.values.mp + flatResourceBonus.mp);
  const maxSp = Math.max(0, basePool.values.sp + flatResourceBonus.sp);

  return {
    source: GAMEPLAY_RULES_SOURCE,
    raceId: context.raceId,
    raceKey: context.race.key,
    classId: context.classId,
    classKey: context.classKey,
    legacyClassKey: context.characterClass.legacyKey,
    level: context.level,
    stats,
    baseStats,
    equipmentWeight: Math.round(equipmentWeight * 1_000_000) / 1_000_000,
    itemsWeight: Math.round(equipmentWeight * 1_000_000) / 1_000_000,
    equipmentPrimaryStats: equipmentPrimary,
    equipmentRawStats,
    flatResourceBonus,
    weaponCount,
    attackMin,
    attackMax,
    minDamage: attackMin,
    maxDamage: attackMax,
    magicMin,
    magicMax,
    model,
    height,
    weaponAttackRange,
    range: attackRange,
    attackRange,
    attackDelayMs,
    cooldownMs: attackDelayMs,
    armor: currentAC,
    ac: currentAC,
    baseAC,
    baseAc: baseAC,
    defenseSkill,
    maxHp,
    maxMp,
    maxSp,
    equipped,
    warnings,
    diagnostics: {
      strengthBonus,
      equipmentWeight,
      weaponDamageMin,
      weaponDamageMax,
      rawAttackDelay,
      weaponRanges: [...weaponRanges],
      weaponAttackRange,
      attackableDistance: attackRangeDetails,
      modelRangeSource: MODEL_RANGE_SOURCE,
      baseResourcePool: basePool.values,
      resourceFactors: basePool.factors,
      baseAC,
      defenseSkill,
      currentAC,
      originalDerivedRules: [
        'current-ac-from-defense-skill-15',
        'character-isolation-from-defense-factor',
        'character-critical-modifier-hooks',
        'model-dat-attackable-distance',
      ],
      temporaryRules: [
        'unarmed-damage',
        'strength-damage-divisor',
        'weapon-delay-scale',
        'flat-item-resources',
      ],
    },
  };
}

export function getCharacterCombatStats(input = {}, maybeInventory = [], maybeItemDefinitions = null) {
  const normalized = input && typeof input === 'object' && 'character' in input
    ? input
    : {
        character: input,
        inventory: maybeInventory,
        itemDefinitions: maybeItemDefinitions,
      };
  const {
    character,
    inventory = [],
    itemDefinitions = null,
  } = normalized;
  return resolveCombatStats(character, inventory, itemDefinitions);
}

export function getMobCombatStats(mobOrId, randomOrOptions = Math.random) {
  const mob = typeof mobOrId === 'object' && mobOrId !== null
    ? mobOrId
    : getMob(mobOrId);
  if (!mob) {
    throw new RangeError(`未知 Mob: ${mobOrId}`);
  }
  const options = typeof randomOrOptions === 'function'
    ? { random: randomOrOptions }
    : (randomOrOptions ?? {});
  const random = options.random ?? Math.random;
  if (typeof random !== 'function') {
    throw new RangeError('随机源必须是函数');
  }

  const levelMin = Number.isFinite(Number(mob.level?.min))
    ? Math.max(1, Math.round(Number(mob.level.min)))
    : 1;
  const levelMax = Number.isFinite(Number(mob.level?.max))
    ? Math.max(levelMin, Math.round(Number(mob.level.max)))
    : levelMin;
  const selectedLevel = levelMin === levelMax
    ? levelMin
    : randomInteger(levelMin, levelMax, random);
  const rawHp = Number(mob.resources?.hp);
  const maxHp = Number.isFinite(rawHp) && rawHp > 0
    ? Math.round(rawHp)
    : 1;
  const rawMin = Number(mob.handDamage?.min);
  const rawMax = Number(mob.handDamage?.max);
  const rawDamageMin = Number.isFinite(rawMin) ? Math.max(0, rawMin) : 0;
  const rawDamageMax = Number.isFinite(rawMax)
    ? Math.max(rawDamageMin, rawMax)
    : rawDamageMin;
  const explicitWeaponBinding = [
    { source: 'explicit-weaponDamage', damage: mob.weaponDamage },
    { source: 'explicit-activeWeaponDamage', damage: mob.activeWeaponDamage },
    {
      source: 'explicit-equipment-weapon',
      damage: mob.equipment?.weapon?.weaponDamage,
    },
  ].find((entry) => (
    entry.damage && typeof entry.damage === 'object'
  )) ?? null;
  const rawWeaponMin = Number(explicitWeaponBinding?.damage?.min);
  const rawWeaponMax = Number(explicitWeaponBinding?.damage?.max);
  const weaponDamageMin = Number.isFinite(rawWeaponMin)
    ? Math.max(0, rawWeaponMin)
    : 0;
  const weaponDamageMax = Number.isFinite(rawWeaponMax)
    ? Math.max(weaponDamageMin, rawWeaponMax)
    : weaponDamageMin;
  const mobStrength = clamp(
    Math.round(finiteNumberOr(mob.stats?.str, 1)),
    1,
    255,
  );
  const mobDexterity = clamp(
    Math.round(finiteNumberOr(mob.stats?.dex, 1)),
    1,
    255,
  );
  const strengthBonusRow = lookupStatBonusRow(mobStrength);
  const dexterityBonusRow = lookupStatBonusRow(mobDexterity);
  const strRangeMaxDamage = Math.max(
    0,
    finiteNumberOr(strengthBonusRow?.str_range_max_dam, 100),
  );
  const dexRangeMinDamage = Math.max(
    0,
    finiteNumberOr(dexterityBonusRow?.dex_range_min_dam, 100),
  );
  const weaponTermMin = Math.trunc(
    MOB_DAMAGE_WEAPON_PERCENT_F32 * weaponDamageMin * selectedLevel,
  );
  const weaponTermMax = Math.trunc(
    MOB_DAMAGE_WEAPON_PERCENT_F32 * weaponDamageMax * selectedLevel,
  );
  const handTermMin = Math.trunc(
    MOB_DAMAGE_HAND_PERCENT_F32 * rawDamageMin * dexRangeMinDamage,
  );
  const handTermMax = Math.trunc(
    MOB_DAMAGE_HAND_PERCENT_F32 * rawDamageMax * strRangeMaxDamage,
  );
  const attackMin = weaponTermMin + handTermMin;
  const attackMax = weaponTermMax + handTermMax;
  const rawAc = Number(mob.ac);
  const baseAC = Number.isFinite(rawAc)
    ? Math.max(0, Math.round(rawAc * MOB_ARMOR_SCALE))
    : 0;
  const defenseSkill = Math.max(
    0,
    Math.trunc(finiteNumberOr(
      options.defenseSkill
      ?? mob.defenseSkill
      ?? mob.skills?.[DEFENSE_SKILL_ID]
      ?? mob.skills?.defense,
      0,
    )),
  );
  const armor = calculateCurrentAc(baseAC, defenseSkill);
  const rawDelay = Number(mob.delay);
  const attackDelayMs = Number.isFinite(rawDelay) && rawDelay > 0
    ? clamp(Math.round(rawDelay * MOB_DELAY_MS_SCALE), 1000, 4000)
    : 1500;
  const aggroRange = Number(mob.aggroRange);
  const chaseRange = Number(mob.chaseRange);
  const modelValue = mob.model;
  const numericModel = modelValue === null
    || modelValue === undefined
    || modelValue === ''
    ? Number.NaN
    : Number(modelValue);
  const model = Number.isFinite(numericModel)
    ? Math.trunc(numericModel)
    : null;
  const weaponAttackRange = finiteNonNegative(
    mob.weaponAttackRange ?? mob.weaponRange,
    0,
  );
  const attackRangeDetails = describeAttackableDistance(
    {
      model,
      height: mob.height,
      weaponAttackRange,
    },
    DEFAULT_RANGE_TARGET,
  );
  const height = attackRangeDetails.attackerHeight;
  const attackRange = attackRangeDetails.value;
  const money = Number.isFinite(Number(mob.money))
    ? Math.max(0, Math.round(Number(mob.money)))
    : 0;
  const drops = Array.isArray(mob.drops)
    ? mob.drops.map((drop) => ({ ...drop }))
    : [];

  return {
    source: GAMEPLAY_RULES_SOURCE,
    mobId: Number(mob.id),
    name: mob.name,
    type: mob.type ?? null,
    level: { min: levelMin, max: levelMax },
    selectedLevel,
    maxHp,
    hp: maxHp,
    attackMin,
    attackMax,
    minDamage: attackMin,
    maxDamage: attackMax,
    model,
    height,
    weaponAttackRange,
    range: attackRange,
    attackRange,
    aggroRange: Number.isFinite(aggroRange) ? aggroRange : null,
    chaseRange: Number.isFinite(chaseRange) ? chaseRange : null,
    attackDelayMs,
    cooldownMs: attackDelayMs,
    armor,
    ac: armor,
    baseAC,
    baseAc: baseAC,
    defenseSkill,
    gold: money,
    money,
    drops,
    expMod: Number.isFinite(Number(mob.expMod)) ? Number(mob.expMod) : 0,
    campExpMod: Number.isFinite(Number(mob.campExpMod))
      ? Math.max(0, Number(mob.campExpMod))
      : 0,
    factionGroups: Array.isArray(mob.factionGroups)
      ? mob.factionGroups.map((entry) => ({ ...entry }))
      : [],
    raw: {
      hp: rawHp,
      ac: rawAc,
      weaponDamage: { min: weaponDamageMin, max: weaponDamageMax },
      handDamage: { min: rawDamageMin, max: rawDamageMax },
      delay: rawDelay,
      model,
      height,
      activeWeapon: Number.isFinite(Number(mob.activeWeapon))
        ? Number(mob.activeWeapon)
        : null,
    },
    diagnostics: {
      damageFormula:
        'trunc(f32(0.02) * weaponDamage * selectedLevel) + trunc(f32(0.01) * handDamage * statBonus)',
      armorFormula:
        'defenseSkill * 5 + (round(0.01 * defenseSkill) + 1) * baseAC',
      combatScaling: {
        weaponPercentF32: MOB_DAMAGE_WEAPON_PERCENT_F32,
        handPercentF32: MOB_DAMAGE_HAND_PERCENT_F32,
        weaponTerm: { min: weaponTermMin, max: weaponTermMax },
        handTerm: { min: handTermMin, max: handTermMax },
        armor: MOB_ARMOR_SCALE,
      },
      weaponBinding: {
        source: explicitWeaponBinding?.source ?? 'unarmed',
        explicit: explicitWeaponBinding !== null,
        dropRowsUsedAsEquipment: false,
      },
      statBonus: {
        strength: mobStrength,
        dexterity: mobDexterity,
        strRangeMaxDamage,
        dexRangeMinDamage,
      },
      attackableDistance: attackRangeDetails,
      modelRangeSource: MODEL_RANGE_SOURCE,
      delayMsScale: MOB_DELAY_MS_SCALE,
      temporaryRules: [
        'mob-armor-scale-0.05',
        'mob-delay-clamp-1000-4000',
        'default-target-attackable-range',
      ],
      clampedAnomalies: {
        nonPositiveHp: !(Number.isFinite(rawHp) && rawHp > 0),
        invalidHandDamage:
          !Number.isFinite(rawMin)
          || !Number.isFinite(rawMax)
          || rawMax < rawMin,
        nonPositiveDelay: !(Number.isFinite(rawDelay) && rawDelay > 0),
      },
    },
  };
}

function resolveFactionRelation(character, mob) {
  let relations = character?.initialState?.factionRelations
    ?? character?.factionRelations
    ?? null;
  if (!Array.isArray(relations) || relations.length === 0) {
    const context = normalizeCharacterContext(character);
    const computed = getInitialFactionRelations(context.raceId, context.classId);
    relations = Array.isArray(computed) ? computed : [];
  }
  const groups = Array.isArray(mob?.factionGroups) ? mob.factionGroups : [];
  const groupRelations = groups.map((entry) => {
    const groupId = Number(entry.groupId ?? entry.groupID ?? entry.id);
    const relation = Number.isSafeInteger(groupId) && groupId >= 0
      && groupId < relations.length
      ? Number(relations[groupId])
      : 0;
    return {
      groupId: Number.isSafeInteger(groupId) ? groupId : null,
      relation: Number.isFinite(relation) ? relation : 0,
    };
  });
  const minimum = groupRelations.length > 0
    ? Math.min(...groupRelations.map((entry) => entry.relation))
    : 0;
  return {
    relations,
    groups: groupRelations,
    minimumRelation: minimum,
    hostile: minimum < 0,
  };
}

export function getMobFactionRelation({ character, mob: mobOrId } = {}) {
  requireObject(character, '角色');
  const mob = typeof mobOrId === 'object' && mobOrId !== null
    ? mobOrId
    : getMob(mobOrId);
  if (!mob) {
    throw new RangeError(`未知 Mob: ${mobOrId}`);
  }
  const resolved = resolveFactionRelation(character, mob);
  return {
    hostile: resolved.hostile,
    minimumRelation: resolved.minimumRelation,
    groups: resolved.groups,
    source: 'CharBaseStatus/FactionGroup relation table',
  };
}

export function isMobHostile(character, mobOrId) {
  return getMobFactionRelation({ character, mob: mobOrId }).hostile;
}

function itemAllowedByMask(maskValue, id, allBitIndex = 8) {
  if (maskValue === undefined || maskValue === null || maskValue === '') {
    return { allowed: true, wildcard: true, mask: 0n };
  }
  let mask;
  try {
    mask = BigInt(maskValue);
  } catch {
    return { allowed: false, wildcard: false, mask: 0n };
  }
  if (mask <= 0n) {
    return { allowed: true, wildcard: true, mask };
  }
  const bit = BigInt(id - 1);
  const allBit = BigInt(allBitIndex);
  return {
    allowed: ((mask >> bit) & 1n) === 1n || ((mask >> allBit) & 1n) === 1n,
    wildcard: ((mask >> allBit) & 1n) === 1n,
    mask,
  };
}

function minimumWeaponConflict(equipSlot, occupiedSlots) {
  const conflicts = [];
  if (equipSlot === 'weapon_2hand') {
    for (const slot of TWO_HANDED_CONFLICTS) {
      if (occupiedSlots.has(slot)) conflicts.push(slot);
    }
  } else if (equipSlot === 'weapon_L' || equipSlot === 'weapon_R') {
    for (const slot of ONE_HANDED_CONFLICTS) {
      if (occupiedSlots.has(slot)) conflicts.push(slot);
    }
  } else if (equipSlot === 'weapon_range') {
    for (const slot of ONE_HANDED_CONFLICTS) {
      if (slot !== equipSlot && occupiedSlots.has(slot)) conflicts.push(slot);
    }
  }
  return conflicts;
}

export function validateEquipItem({
  character,
  item: itemOrId,
  equipSlot,
  inventory = [],
  inventoryItemId = null,
  itemDefinitions = null,
} = {}) {
  const reasons = [];
  const warnings = [];
  const addReason = (code, message) => reasons.push({ code, message });
  requireObject(character, '角色');
  const slot = typeof equipSlot === 'string' ? equipSlot.trim() : '';
  if (!slot) {
    addReason('INVALID_EQUIP_SLOT', '必须指定装备槽位');
  }
  const resolver = normalizeItemResolver(itemDefinitions);
  const item = typeof itemOrId === 'object' && itemOrId !== null
    ? itemOrId
    : resolver(itemOrId) ?? getItem(itemOrId);
  if (!item) {
    addReason('UNKNOWN_ITEM', '物品不存在');
    return {
      valid: false,
      ok: false,
      code: reasons[0].code,
      reasons,
      warnings,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const supportedSlots = getItemEquipmentSlots(item);
  if (slot && !supportedSlots.includes(slot)) {
    addReason('INVALID_EQUIP_SLOT', '该物品不能装备到这个槽位');
  }

  const legacy = character.creationSource === 'legacy-web-profile'
    || (!character.raceId && !character.classId && !character.initialState);
  if (legacy) {
    warnings.push({
      code: 'LEGACY_CHARACTER_RESTRICTIONS_SKIPPED',
      message: '角色资料不完整，暂时无法更换装备',
    });
  } else {
    const context = normalizeCharacterContext(character);
    const compatibleLevel = finiteNonNegative(item.compatibleLevel, 0);
    if (compatibleLevel > context.level) {
      addReason(
        'LEVEL_REQUIREMENT',
        `需要等级 ${compatibleLevel}，当前为 ${context.level}`,
      );
    }
    const raceCheck = itemAllowedByMask(
      item.raceMask ?? item.rawRaceMask,
      context.raceId,
      9,
    );
    if (!raceCheck.allowed) {
      addReason('RACE_RESTRICTION', '当前种族不能装备该物品');
    }
    const classCheck = itemAllowedByMask(
      item.classMask ?? item.rawClassMask,
      context.classId,
      8,
    );
    if (!classCheck.allowed) {
      addReason('CLASS_RESTRICTION', '当前职业不能装备该物品');
    }
  }

  const occupiedWeaponSlots = new Set();
  for (const rawRow of Array.isArray(inventory) ? inventory : []) {
    const entry = normalizeInventoryItem(rawRow);
    if (!entry || !entry.equippedSlot) continue;
    if (
      inventoryItemId !== null
      && entry.inventoryItemId !== null
      && Number(entry.inventoryItemId) === Number(inventoryItemId)
    ) {
      continue;
    }
    if (WEAPON_SLOTS.has(entry.equippedSlot)) {
      occupiedWeaponSlots.add(entry.equippedSlot);
    }
  }
  if (slot !== 'weapon_L' && slot !== 'weapon_R') {
    occupiedWeaponSlots.delete(slot);
  }
  const conflicts = minimumWeaponConflict(slot, occupiedWeaponSlots);
  if (conflicts.length > 0) {
    addReason(
      'WEAPON_SLOT_CONFLICT',
      `与已装备槽位冲突: ${conflicts.join(', ')}`,
    );
  }

  const valid = reasons.length === 0;
  return {
    valid,
    ok: valid,
    code: valid ? null : reasons[0].code,
    reasons,
    warnings,
    itemId: Number(item.id),
    equipSlot: slot || null,
    source: GAMEPLAY_RULES_SOURCE,
    diagnostics: {
      compatibleLevel: finiteNonNegative(item.compatibleLevel, 0),
      compatibleLevelZeroMeansUnlimited: true,
      weaponSlotConflicts: conflicts,
    },
  };
}

export function canEquipItem(options = {}) {
  return validateEquipItem(options).valid;
}

function normalizeLearnedSkillEntries(learnedSkills, character = null) {
  let source = learnedSkills;
  if (source === undefined || source === null) {
    source =
      character?.learnedSkills
      ?? character?.learned_skills
      ?? character?.initialState?.learnedSkills
      ?? character?.initialState?.skillIds
      ?? [];
  }
  const entries = [];
  if (Array.isArray(source)) {
    for (const raw of source) {
      if (typeof raw === 'number' || typeof raw === 'string') {
        const id = Number(raw);
        if (Number.isSafeInteger(id) && id > 0) {
          entries.push({ id, level: 1 });
        }
      } else if (raw && typeof raw === 'object') {
        const id = Number(raw.skillId ?? raw.id);
        const level = Number(raw.level ?? raw.skillLevel ?? 1);
        if (Number.isSafeInteger(id) && id > 0) {
          entries.push({
            id,
            level: Number.isSafeInteger(level) && level > 0 ? level : 1,
          });
        }
      }
    }
  } else if (source instanceof Set) {
    return normalizeLearnedSkillEntries(Array.from(source));
  } else if (typeof source === 'object') {
    for (const [rawId, rawLevel] of Object.entries(source)) {
      const id = Number(rawId);
      const level = typeof rawLevel === 'object'
        ? Number(rawLevel.level ?? rawLevel.skillLevel ?? 1)
        : Number(rawLevel);
      if (Number.isSafeInteger(id) && id > 0) {
        entries.push({
          id,
          level: Number.isSafeInteger(level) && level > 0 ? level : 1,
        });
      }
    }
  }
  const deduplicated = new Map();
  for (const entry of entries) {
    const existing = deduplicated.get(entry.id);
    if (!existing || entry.level > existing.level) {
      deduplicated.set(entry.id, entry);
    }
  }
  return Array.from(deduplicated.values(), (entry) => ({
    id: entry.id,
    level: entry.level,
  })).sort((left, right) => left.id - right.id);
}

function skillClassEntry(skill, classKey) {
  if (!skill?.classes || typeof skill.classes !== 'object') return null;
  const entry = skill.classes[classKey];
  if (!entry) return null;
  const minLearnLevel = Number(entry.minLearnLevel);
  const maxSkillLevel = Number(entry.maxSkillLevel);
  if (!Number.isFinite(minLearnLevel) || !Number.isFinite(maxSkillLevel)) {
    return null;
  }
  return {
    minLearnLevel: Math.max(0, Math.trunc(minLearnLevel)),
    maxSkillLevel: Math.max(0, Math.trunc(maxSkillLevel)),
    sourceDescription: entry.sourceDescription ?? null,
  };
}

function skillRequirementFailure(skill, context) {
  if (!skill) {
    return {
      code: 'SKILL_NOT_FOUND',
      message: '技能不存在',
    };
  }
  if (SYSTEM_ONLY_SKILL_IDS.has(Number(skill.id))) {
    return {
      code: 'SKILL_NOT_AVAILABLE',
      message: '系统专用技能不能在游戏内学习或施放',
    };
  }
  const classEntry = skillClassEntry(skill, context.classKey);
  if (!classEntry || classEntry.maxSkillLevel <= 0) {
    return {
      code: 'SKILL_NOT_AVAILABLE',
      message: '当前职业不能学习该技能',
    };
  }
  if (context.level < classEntry.minLearnLevel) {
    return {
      code: 'SKILL_LEVEL_REQUIREMENT',
      message: `需要角色等级 ${classEntry.minLearnLevel}`,
    };
  }
  return null;
}

function publicLearnableSkill(skill, classEntry) {
  const runtime = getSkillRuntimeState(skill);
  const iconId = Number(skill.iconId);
  return {
    id: Number(skill.id),
    skillId: Number(skill.id),
    name: skill.name,
    ...(Number.isSafeInteger(iconId) ? { iconId } : {}),
    minLearnLevel: classEntry.minLearnLevel,
    maxSkillLevel: classEntry.maxSkillLevel,
    nextLevel: 1,
    source: 'gayax-skill-definitions',
    runtime,
  };
}

function publicLearnedSkills(entries) {
  return entries.map((entry) => ({
    skillId: entry.id,
    level: entry.level,
  }));
}

export function getLearnableSkills({ character, learnedSkills = null } = {}) {
  requireObject(character, '角色');
  let context;
  try {
    context = normalizeCharacterContext(character);
  } catch {
    return [];
  }
  const learnedIds = new Set(
    normalizeLearnedSkillEntries(learnedSkills, character).map((entry) => entry.id),
  );
  return GAYAX_CONTENT.skillDefinitions
    .filter((skill) => {
      const failure = skillRequirementFailure(skill, context);
      return !failure && !learnedIds.has(Number(skill.id));
    })
    .map((skill) => publicLearnableSkill(
      skill,
      skillClassEntry(skill, context.classKey),
    ))
    .sort((left, right) => (
      left.minLearnLevel - right.minLearnLevel || left.id - right.id
    ));
}

export function learnSkill({
  character,
  learnedSkills = null,
  skillId,
  skillPoints,
  itemDefinitions: _itemDefinitions,
} = {}) {
  const context = normalizeCharacterContext(character);
  const skill = getSkill(skillId);
  const requirement = skillRequirementFailure(skill, context);
  if (requirement) {
    return {
      ok: false,
      learned: false,
      code: requirement.code,
      message: requirement.message,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const normalizedLearned = normalizeLearnedSkillEntries(learnedSkills, character);
  if (normalizedLearned.some((entry) => entry.id === Number(skill.id))) {
    return {
      ok: false,
      learned: false,
      code: 'SKILL_ALREADY_LEARNED',
      message: '已经学会该技能',
      learnedSkills: publicLearnedSkills(normalizedLearned),
      learnedSkillIds: normalizedLearned.map((entry) => entry.id),
      skillPoints: Math.max(
        0,
        Math.trunc(Number(skillPoints ?? character.skillPoints ?? 0) || 0),
      ),
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const availablePoints = Number(skillPoints ?? character.skillPoints ?? 0);
  if (!Number.isSafeInteger(availablePoints) || availablePoints < 0) {
    throw new RangeError('技能点必须是非负整数');
  }
  if (availablePoints < LEARN_SKILL_COST) {
    return {
      ok: false,
      learned: false,
      code: 'INSUFFICIENT_SKILL_POINTS',
      message: `学习该技能需要 ${LEARN_SKILL_COST} 点技能点`,
      learnedSkills: publicLearnedSkills(normalizedLearned),
      learnedSkillIds: normalizedLearned.map((entry) => entry.id),
      skillPoints: availablePoints,
      skillPointCost: LEARN_SKILL_COST,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const classEntry = skillClassEntry(skill, context.classKey);
  const nextLearned = [
    ...normalizedLearned,
    { id: Number(skill.id), level: 1 },
  ].sort((left, right) => left.id - right.id);
  const remainingPoints = availablePoints - LEARN_SKILL_COST;
  return {
    ok: true,
    learned: true,
    code: null,
    skill: {
      ...publicLearnableSkill(skill, classEntry),
      level: 1,
    },
    learnedSkills: publicLearnedSkills(nextLearned),
    learnedSkillIds: nextLearned.map((entry) => entry.id),
    skillPoints: remainingPoints,
    skillPointCost: LEARN_SKILL_COST,
    source: GAMEPLAY_RULES_SOURCE,
    diagnostics: {
      skillPointCostRule: 'temporary-one-point-per-learn',
    },
  };
}

function resolveDistance(attacker, target) {
  const explicit = Number.isFinite(Number(attacker?.distance))
    ? Number(attacker.distance)
    : Number.isFinite(Number(target?.distance))
      ? Number(target.distance)
      : null;
  if (explicit !== null) {
    return Math.max(0, explicit);
  }
  const attackerX = Number(attacker?.x);
  const attackerY = Number(attacker?.y);
  const targetX = Number(target?.x);
  const targetY = Number(target?.y);
  if (
    [attackerX, attackerY, targetX, targetY].every(Number.isFinite)
  ) {
    return Math.hypot(targetX - attackerX, targetY - attackerY);
  }
  return null;
}

function targetCurrentHp(target, fallback = 1) {
  const raw = target?.hp ?? target?.currentHp ?? target?.remainingHp;
  const max = Number(target?.maxHp);
  if (Number.isFinite(Number(raw))) {
    return Math.max(0, Number(raw));
  }
  if (Number.isFinite(max) && max > 0) {
    return max;
  }
  return fallback;
}

function targetEffectiveCurrentAc(target) {
  const explicitCurrent = finiteNumberOr(
    target?.currentAC
    ?? target?.curAC
    ?? target?.armor
    ?? target?.ac,
    null,
  );
  if (explicitCurrent !== null) {
    return Math.max(0, explicitCurrent);
  }
  const baseAc = finiteNumberOr(
    target?.baseAC
    ?? target?.baseAc,
    null,
  );
  if (baseAc !== null) {
    return calculateCurrentAc(baseAc, target?.defenseSkill ?? 0);
  }
  return 0;
}

function applyMeleeDefense(
  rawDamage,
  target,
  {
    meleeDamageAdjust = DEFAULT_MELEE_DAMAGE_ADJUST,
  } = {},
) {
  const currentAc = targetEffectiveCurrentAc(target);
  const defenseFactor = calculateDefenseFactor(currentAc);
  const resistValue = finiteNumberOr(
    target?.resistValue
    ?? target?.rawResistValue
    ?? target?.physicalResist
    ?? target?.resistMod,
    0,
  );
  const resistanceFactor = calculateResistanceFactor(resistValue);
  const damage = Math.max(
    0,
    Math.round(
      0.01 * meleeDamageAdjust * rawDamage
        / defenseFactor
        * resistanceFactor,
    ),
  );
  return {
    damage,
    currentAc,
    defenseFactor,
    resistValue,
    resistanceFactor,
    reduction: clamp(1 - 1 / defenseFactor, 0, 1),
  };
}

function randomBetween(min, max, random) {
  const rawLow = Number(min);
  const rawHigh = Number(max);
  if (!Number.isFinite(rawLow) || !Number.isFinite(rawHigh)) {
    throw new RangeError('伤害区间无效');
  }
  const low = Math.trunc(rawLow);
  const high = Math.max(low, Math.trunc(rawHigh));
  const roll = unitRandom(random);
  return {
    value: low + Math.floor(roll * (high - low + 1)),
    roll,
  };
}

function e84FiniteNumber(value, label, fallback = 0) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new RangeError(`${label}必须是有限数值`);
  }
  return numeric;
}

function e84ClampInteger(value, minimum, maximum, label = 'E84 数值') {
  const numeric = e84FiniteNumber(value, label);
  return clamp(numeric, minimum, maximum);
}

function e84ClampComputedThreshold(value, minimum, maximum, label) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) {
    throw new RangeError(`${label}必须是有效数值`);
  }
  return clamp(Math.trunc(numeric), minimum, maximum);
}

function e84ActorKind(actor) {
  return (Number(actor?.kind) || 0) & 0xfffe;
}

function e84ResolveDefectMode(value) {
  if (value === undefined || value === null || value === '') {
    return E84_DEFECT_MODE_ORIGINAL;
  }
  if (value === E84_DEFECT_MODE_ORIGINAL || value === E84_DEFECT_MODE_FIXED) {
    return value;
  }
  throw new RangeError(`未知 E84 缺陷模式: ${value}`);
}

export function getE84AttackVsTableValue(
  tableName,
  column,
  level,
  tables = E84_MAINHAND_TABLES,
) {
  if (!E84_ATTACK_TABLE_NAMES.has(tableName)) {
    throw new RangeError(`未知 E84 attack_vs 表: ${tableName}`);
  }
  if (!Number.isInteger(Number(column)) || Number(column) < 0 || Number(column) > 32) {
    throw new RangeError(`E84 ${tableName} 技能列越界: ${column}`);
  }
  const clampedLevel = e84ClampInteger(level, 1, 200, 'E84 攻击者等级');
  const row = tables[tableName]?.[Math.trunc(clampedLevel) - 1];
  if (!row) {
    throw new RangeError(`E84 ${tableName} 缺少等级行: ${level}`);
  }
  return row[Number(column)];
}

export function getE84ProbabilityTableValue(
  tableName,
  classIndex,
  level,
  tables = E84_MAINHAND_TABLES,
) {
  if (!E84_PROBABILITY_TABLE_NAMES.has(tableName)) {
    throw new RangeError(`未知 E84 概率表: ${tableName}`);
  }
  if (!Number.isInteger(Number(classIndex)) || Number(classIndex) < 0 || Number(classIndex) > 7) {
    throw new RangeError(`E84 ${tableName} 职业列越界: ${classIndex}`);
  }
  const clampedLevel = e84ClampInteger(level, 1, 200, 'E84 防御者等级');
  const row = tables[tableName]?.[Math.trunc(clampedLevel) - 1];
  if (!row) {
    throw new RangeError(`E84 ${tableName} 缺少等级行: ${level}`);
  }
  return row[Number(classIndex)];
}

export function getE84StatBonusColumnValue(column, statValue) {
  const columnIndex = Number(column);
  if (
    !Number.isInteger(columnIndex)
    || columnIndex < 0
    || columnIndex >= E84_STAT_BONUS_COLUMNS.length
  ) {
    throw new RangeError(`E84 stat_bonus 列越界: ${column}`);
  }
  const clampedStat = Math.trunc(
    e84ClampInteger(statValue, 1, 255, 'E84 stat_bonus 属性值'),
  );
  const rows = GAYAX_CHARACTER_INIT.tables.statBonus;
  const row = rows.find((entry) => Number(entry?.stat) === clampedStat)
    ?? rows[clampedStat - 1]
    ?? null;
  const value = Number(
    row?.[E84_STAT_BONUS_COLUMNS[columnIndex]],
  );
  if (!Number.isFinite(value)) {
    throw new RangeError(`E84 stat_bonus 缺少属性行: ${statValue}`);
  }
  return value;
}

export function getE84SkillBonusColumnValue(column, rowIndex) {
  const columnIndex = Number(column);
  if (
    !Number.isInteger(columnIndex)
    || columnIndex < 0
    || columnIndex >= E84_SKILL_BONUS_COLUMNS.length
  ) {
    throw new RangeError(`E84 skill_bonus 列越界: ${column}`);
  }
  const clampedRow = Math.trunc(
    e84ClampInteger(rowIndex, 0, 33, 'E84 skill_bonus 行'),
  );
  const rows = GAYAX_CHARACTER_INIT.tables.skillBonus;
  if (clampedRow >= rows.length) {
    throw new RangeError(
      `E84 skill_bonus 行 ${clampedRow} 超出已装载表范围 0..${rows.length - 1}`,
    );
  }
  const value = Number(
    rows[clampedRow]?.[E84_SKILL_BONUS_COLUMNS[columnIndex]],
  );
  if (!Number.isFinite(value)) {
    throw new RangeError(`E84 skill_bonus 缺少行: ${rowIndex}`);
  }
  return value;
}

export function resolveE84StrengthRowIndex(
  attackerLevel,
  targetLevel,
  tables = E84_MAINHAND_TABLES,
) {
  const clampedAttackerLevel = Math.trunc(
    e84ClampInteger(attackerLevel, 1, 100, 'E84 攻击者等级'),
  );
  const clampedTargetLevel = Math.trunc(
    e84ClampInteger(targetLevel, 1, 200, 'E84 目标等级'),
  );
  const row = tables.strength?.[clampedAttackerLevel - 1];
  if (!row) {
    throw new RangeError(`E84 strength 表缺少等级行: ${attackerLevel}`);
  }
  for (let index = 0; index < 4; index += 1) {
    if (
      clampedTargetLevel >= row[index * 2]
      && clampedTargetLevel <= row[index * 2 + 1]
    ) {
      return index;
    }
  }
  return -1;
}

export function resolveE84PvxBalance(
  attacker,
  defender,
  column = 2,
  { tables = E84_MAINHAND_TABLES } = {},
) {
  if (!attacker || !defender) return 0;
  const attackerKind = e84ActorKind(attacker);
  const defenderKind = e84ActorKind(defender);
  const columnIndex = Number(column);
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex > 5) {
    throw new RangeError(`E84 PVX 平衡列越界: ${column}`);
  }
  if (
    attackerKind === 2
    && (
      defenderKind === 4
      || defenderKind === 0x18
      || defenderKind === 0x16
    )
  ) {
    const rowIndex = resolveE84StrengthRowIndex(
      attacker.level ?? 1,
      defender.level ?? 1,
      tables,
    );
    if (rowIndex === -1) return 0;
    const row = tables.strength_mod?.[rowIndex];
    if (!row) {
      throw new RangeError(`E84 strength_mod 缺少区间行: ${rowIndex}`);
    }
    return row[columnIndex];
  }
  if (attackerKind === 2 && defenderKind === 2) {
    const factionGroup = Number(attacker.factionGroup);
    if (!factionGroup) return 0;
    const row = tables.war_balance_mod?.[factionGroup - 1];
    if (!row) {
      throw new RangeError(`E84 阵营组越界: ${attacker.factionGroup}`);
    }
    return row[columnIndex];
  }
  return 100;
}

export function e84NumberRoll(minimum, maximum, randomValue) {
  let minimumValue = e84FiniteNumber(minimum, 'E84 伤害下界');
  let maximumValue = e84FiniteNumber(maximum, 'E84 伤害上界');
  const external = e84FiniteNumber(randomValue, 'E84 外部随机值');
  if (minimumValue > maximumValue) {
    const previousMinimum = minimumValue;
    minimumValue = maximumValue;
    maximumValue = previousMinimum;
  }
  return Math.trunc(
    (external * (maximumValue - minimumValue + 1)) / E84_NUMBER_MODULUS
    + minimumValue,
  );
}

export function createE84Number1To100Stream({
  cursor = 0,
  table = E84_RANDOM_1_TO_100_TABLE,
} = {}) {
  if (
    !Array.isArray(table)
    || table.length !== E84_RANDOM_1_TO_100_CYCLE
    || table.some((value) => !Number.isInteger(value) || value < 1 || value > 100)
  ) {
    throw new RangeError('E84 number1_100 表必须是 1000 项 1..100 整数');
  }
  const normalizeCursor = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      throw new RangeError('E84 number1_100 游标必须是有限数值');
    }
    return ((Math.trunc(numeric) % table.length) + table.length) % table.length;
  };
  const initial = normalizeCursor(cursor);
  let position = initial;
  let consumed = 0;
  return {
    get cursor() {
      return position;
    },
    get consumed() {
      return consumed;
    },
    peek() {
      return table[position];
    },
    next() {
      const value = table[position];
      position = (position + 1) % table.length;
      consumed += 1;
      return value;
    },
    reset(nextCursor = initial) {
      position = normalizeCursor(nextCursor);
      consumed = 0;
      return this;
    },
  };
}

function e84NormalizeNumber1To100Source(source, label = 'E84 number1_100') {
  if (source === undefined || source === null) return null;
  let read;
  if (typeof source === 'function') {
    read = () => source();
  } else if (typeof source.next === 'function') {
    read = () => source.next();
  } else if (Array.isArray(source)) {
    const values = [...source];
    read = () => values.shift();
  } else {
    throw new RangeError(`${label}必须是函数、数组或带 next() 的流`);
  }
  return () => {
    const raw = read();
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      throw new RangeError(`${label}必须返回 1..100 的整数`);
    }
    return value;
  };
}

function e84SharedNumber1To100Stream(randomFunction) {
  if (typeof randomFunction !== 'function') {
    return createE84Number1To100Stream();
  }
  let stream = E84_DEFAULT_NUMBER_1_TO_100_STREAMS.get(randomFunction);
  if (!stream) {
    stream = createE84Number1To100Stream();
    E84_DEFAULT_NUMBER_1_TO_100_STREAMS.set(randomFunction, stream);
  }
  return stream;
}

function e84NormalizeExternalNumberSource(source) {
  if (typeof source === 'function') {
    return () => {
      const value = source();
      if (!Number.isFinite(value) || value < 0 || value >= 1) {
        throw new RangeError('随机源必须返回 [0, 1) 内的数');
      }
      return Math.trunc(value * E84_NUMBER_MODULUS);
    };
  }
  if (source && typeof source.next === 'function') {
    return () => {
      const value = source.next();
      if (!Number.isFinite(value) || value < 0 || value >= 1) {
        throw new RangeError('随机流必须返回 [0, 1) 内的数');
      }
      return Math.trunc(value * E84_NUMBER_MODULUS);
    };
  }
  const values = Array.isArray(source) ? [...source] : null;
  return () => {
    const value = values ? values.shift() : source;
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError('随机源必须提供 [0, 1) 内的数');
    }
    return Math.trunc(value * E84_NUMBER_MODULUS);
  };
}

function e84NormalizeDirectNumberRollSource(source) {
  if (typeof source === 'function') return source;
  if (source && typeof source.next === 'function') return () => source.next();
  const values = Array.isArray(source) ? [...source] : null;
  return () => (values ? values.shift() : source);
}

export function resolveE84FinalMeleeDamage(
  attacker,
  defender,
  rawDamage,
  critical = false,
  { tables = E84_MAINHAND_TABLES, balanceOverride = null } = {},
) {
  const damage = e84FiniteNumber(rawDamage, 'E84 原始伤害');
  const armor = e84FiniteNumber(defender?.armor, 'E84 护甲');
  const armorTerm = Math.fround(
    Math.pow(0.013 * armor + 1.0, 0.225)
      * ((armor + 1000) / E84_F32_ARMOR_DENOMINATOR),
  );
  const extraMitigation = e84FiniteNumber(
    defender?.extraMitigation,
    'E84 额外减伤',
  );
  let mitigation = E84_F32_ONE;
  if (extraMitigation !== 0) {
    const clampedMitigation = Math.max(extraMitigation, -99);
    mitigation = Math.fround(100 / (clampedMitigation + 100));
  }
  const balance = balanceOverride === null || balanceOverride === undefined
    ? resolveE84PvxBalance(attacker, defender, 2, { tables })
    : e84FiniteNumber(balanceOverride, 'E84 PVX 平衡覆盖');
  let value = (
    (damage / armorTerm)
      * mitigation
      * balance
  ) * E84_F32_PERCENT;
  if (critical) {
    const criticalAdjust = e84FiniteNumber(
      attacker?.critAdjust,
      'E84 暴击调整',
    );
    value *= (criticalAdjust + 200) / E84_F32_DAMAGE_PERCENT;
  }
  return Math.trunc(value);
}

export function resolveE84SiegeAdjust(
  attacker,
  attackableObjectResult,
  mode,
) {
  if (!attacker) return 1;
  if (e84FiniteNumber(attacker.siegeFlagE8d, 'E84 攻城标记') === 0) {
    if (attackableObjectResult === 1) {
      if (mode === 1) return 0.05;
      if (mode === 2) return 0.1;
    }
    return 1;
  }
  return attackableObjectResult === 2 ? 0.25 : 1;
}

export function resolveE84SpawnDirection(defender, attacker) {
  const deltaX = Math.fround(
    e84FiniteNumber(attacker?.x, 'E84 攻击者 x')
      - e84FiniteNumber(defender?.x, 'E84 防御者 x'),
  );
  const deltaZ = Math.fround(
    e84FiniteNumber(attacker?.z, 'E84 攻击者 z')
      - e84FiniteNumber(defender?.z, 'E84 防御者 z'),
  );
  const angle = Math.atan2(deltaX, deltaZ);
  const raw = Math.trunc(E84_F32_HALF + (128 * angle) / 3.14159265);
  const shifted = raw + 256;
  const divisor = shifted < 0 ? raw + 511 : shifted;
  return shifted + (divisor >> 8) * -256;
}

export function resolveE84AttackerMiss(
  attacker,
  defender,
  skillLevel = 0,
  param4 = 0,
  roll,
  { tables = E84_MAINHAND_TABLES } = {},
) {
  let base = Math.fround(
    e84ClampInteger(
      e84FiniteNumber(attacker?.missAdjust, 'E84 miss 调整'),
      -99,
      200,
      'E84 miss 调整',
    ),
  );
  if (e84ActorKind(attacker) === 2) {
    base = Math.fround(
      base + Math.fround(e84FiniteNumber(attacker?.missExtra, 'E84 miss 额外项')),
    );
  }
  const attackTable = getE84AttackVsTableValue(
    'attack_vs_miss',
    Number(skillLevel) + 2,
    attacker?.level ?? 1,
    tables,
  );
  const attackStat = getE84StatBonusColumnValue(
    12,
    attacker?.stat58 ?? 1,
  );
  const attackTerm = Math.fround(
    E84_F32_PERCENT
      * (attackTable * attackStat)
      * (base + 100 + e84FiniteNumber(param4, 'E84 miss 参数'))
      * E84_F32_PERCENT,
  );
  const defenseRaw = getE84ProbabilityTableValue(
    'miss_prob',
    Number(defender?.class ?? 1) - 1,
    defender?.level ?? 1,
    tables,
  ) * getE84StatBonusColumnValue(13, defender?.stat58 ?? 1);
  const defenseTerm = Math.fround(
    defenseRaw / E84_F32_DAMAGE_PERCENT
      + Math.fround(e84FiniteNumber(defender?.addMissTerm, 'E84 额外 miss 项')),
  );
  const balance = resolveE84PvxBalance(attacker, defender, 0, { tables });
  const pressure = (attackTerm / defenseTerm)
    * E84_F32_DAMAGE_PERCENT
    * (balance * E84_F32_PERCENT);
  const threshold = e84ClampComputedThreshold(
    E84_F32_DAMAGE_PERCENT - pressure,
    1,
    99,
    'E84 miss 阈值',
  );
  const numericRoll = Number(roll);
  if (!Number.isInteger(numericRoll) || numericRoll < 1 || numericRoll > 100) {
    throw new RangeError('E84 miss roll 必须是 1..100 的整数');
  }
  return {
    base,
    attackTable,
    attackTerm,
    defenseRaw,
    defenseTerm,
    balance,
    threshold,
    roll: numericRoll,
    missed: numericRoll <= threshold,
  };
}

export function resolveE84DefenderBlur(
  attacker,
  defender,
  roll,
  { tables = E84_MAINHAND_TABLES } = {},
) {
  if (e84FiniteNumber(defender?.blurPoints, 'E84 blur 点数') < 1) {
    return { threshold: null, roll: null, code: 0, consumed: 0 };
  }
  const balance = resolveE84PvxBalance(attacker, defender, 1, { tables });
  const threshold = e84ClampComputedThreshold(
    E84_F32_PERCENT
      * (e84FiniteNumber(defender.blurPoints, 'E84 blur 点数') * balance),
    1,
    99,
    'E84 blur 阈值',
  );
  const numericRoll = Number(roll);
  if (!Number.isInteger(numericRoll) || numericRoll < 1 || numericRoll > 100) {
    throw new RangeError('E84 blur roll 必须是 1..100 的整数');
  }
  return {
    balance,
    threshold,
    roll: numericRoll,
    code: threshold < numericRoll ? 0 : 5,
    consumed: 1,
  };
}

function e84ResolveSequentialRollSource(source, label) {
  let read;
  if (typeof source === 'function') {
    read = () => source();
  } else if (source && typeof source.next === 'function') {
    read = () => source.next();
  } else if (Array.isArray(source)) {
    const values = [...source];
    read = () => values.shift();
  } else if (source !== undefined && source !== null) {
    let available = true;
    read = () => {
      if (!available) return undefined;
      available = false;
      return source;
    };
  } else {
    read = () => undefined;
  }
  return () => {
    const value = Number(read());
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      throw new RangeError(`${label}必须提供 1..100 的整数`);
    }
    return value;
  };
}

function e84IsDualWielding(defender) {
  const blockHitType = Number(defender?.blockHitType) || 0;
  return blockHitType >= 2 && blockHitType <= 7;
}

function e84ProtectSkillBonus(defender, column, rawRowIndex) {
  const defenderKind = e84ActorKind(defender);
  const rowIndex = Math.trunc(rawRowIndex);
  if (defenderKind === 2 || defenderKind === 0x16) {
    return getE84SkillBonusColumnValue(column, rowIndex);
  }
  if (defenderKind === 4 || defenderKind === 0x18) {
    return getE84SkillBonusColumnValue(column + 5, rowIndex);
  }
  return 1;
}

function e84ProtectAttackContext({
  attacker,
  defender,
  skillLevel,
  param4,
  tables,
  attackTableName,
  attackStatColumn,
  defenseTableName,
  defenseStatColumn,
  defenderSkill,
  skillBonus,
  addModeOneBonus,
}) {
  let base = Math.fround(
    e84ClampInteger(
      e84FiniteNumber(attacker?.missAdjust, 'E84 防御命中调整'),
      -99,
      200,
      'E84 防御命中调整',
    ),
  );
  if (addModeOneBonus && e84ActorKind(attacker) === 2
    && attacker?.modeRaw === 1) {
    base = Math.fround(base + E84_F32_PARRY_BASE_BONUS);
  }
  if (e84ActorKind(attacker) === 2) {
    base = Math.fround(
      base
        + Math.fround(e84FiniteNumber(attacker?.missExtra, 'E84 防御额外项')),
    );
  }
  const attackTable = getE84AttackVsTableValue(
    attackTableName,
    Number(skillLevel) + 2,
    attacker?.level ?? 1,
    tables,
  );
  const attackStat = getE84StatBonusColumnValue(
    attackStatColumn,
    attacker?.stat58 ?? 1,
  );
  const attackTerm = Math.fround(
    E84_F32_PERCENT
      * (attackTable * attackStat)
      * (base + 100 + e84FiniteNumber(param4, 'E84 防御参数'))
      * E84_F32_PERCENT,
  );
  const defenseRaw = getE84ProbabilityTableValue(
    defenseTableName,
    Number(defender?.class ?? 1) - 1,
    defender?.level ?? 1,
    tables,
  ) * getE84StatBonusColumnValue(
    defenseStatColumn,
    defender?.stat58 ?? 1,
  );
  const denominator = Math.fround(
    E84_F32_PERCENT
      * (defenseRaw * skillBonus)
      * E84_F32_PERCENT,
  );
  const threshold = e84ClampComputedThreshold(
    E84_F32_DAMAGE_PERCENT
      - (attackTerm / denominator) * E84_F32_DAMAGE_PERCENT,
    1,
    99,
    'E84 防御阈值',
  );
  return {
    base,
    attackTable,
    attackTerm,
    defenseRaw,
    defenderSkill,
    skillBonus,
    denominator,
    threshold,
  };
}

export function resolveE84DefenderProtectParry(
  attacker,
  defender,
  skillLevel = 0,
  param4 = 0,
  rollOrNext,
  { tables = E84_MAINHAND_TABLES } = {},
) {
  const defenderSkill = e84FiniteNumber(
    defender?.parrySkillLevel,
    'E84 parry 技能等级',
  );
  const skillBonus = e84ProtectSkillBonus(
    defender,
    4,
    Math.trunc(2 + defenderSkill),
  );
  const context = e84ProtectAttackContext({
    attacker,
    defender,
    skillLevel,
    param4,
    tables,
    attackTableName: 'attack_vs_parry',
    attackStatColumn: 8,
    defenseTableName: 'parry_prob',
    defenseStatColumn: 9,
    defenderSkill,
    skillBonus,
    addModeOneBonus: true,
  });
  const drawOne = e84ResolveSequentialRollSource(
    rollOrNext,
    'E84 parry roll',
  );
  const rolls = [drawOne()];
  let success = rolls[0] <= context.threshold;
  if (e84IsDualWielding(defender)) {
    const secondRoll = drawOne();
    rolls.push(secondRoll);
    success = success || secondRoll <= context.threshold;
  }
  return {
    ...context,
    rolls,
    code: success ? 2 : 0,
  };
}

export function resolveE84DefenderProtectEvade(
  attacker,
  defender,
  skillLevel = 0,
  param4 = 0,
  rollOrNext,
  {
    tables = E84_MAINHAND_TABLES,
    defectMode = E84_DEFECT_MODE_ORIGINAL,
  } = {},
) {
  const mode = e84ResolveDefectMode(defectMode);
  const defenderSkill = e84FiniteNumber(
    defender?.evadeSkillLevel,
    'E84 evade 技能等级',
  );
  const skillBonus = e84ProtectSkillBonus(defender, 5, defenderSkill + 2);
  const context = e84ProtectAttackContext({
    attacker,
    defender,
    skillLevel,
    param4,
    tables,
    attackTableName: mode === E84_DEFECT_MODE_FIXED
      ? 'attack_vs_evade'
      : 'attack_vs_parry',
    attackStatColumn: 10,
    defenseTableName: 'evade_prob',
    defenseStatColumn: 11,
    defenderSkill,
    skillBonus,
    addModeOneBonus: false,
  });
  const drawOne = e84ResolveSequentialRollSource(
    rollOrNext,
    'E84 evade roll',
  );
  const roll = drawOne();
  return {
    ...context,
    attackTableName: mode === E84_DEFECT_MODE_FIXED
      ? 'attack_vs_evade'
      : 'attack_vs_parry',
    defectMode: mode,
    roll,
    code: roll <= context.threshold ? 3 : 0,
    consumed: 1,
  };
}

export function resolveE84DefenderProtectBlock(
  attacker,
  defender,
  skillLevel = 0,
  param4 = 0,
  rollOrNext,
  { tables = E84_MAINHAND_TABLES } = {},
) {
  const defenderSkill = e84FiniteNumber(
    defender?.blockSkillLevel,
    'E84 block 技能等级',
  );
  const skillBonus = e84ProtectSkillBonus(defender, 3, defenderSkill + 2);
  const context = e84ProtectAttackContext({
    attacker,
    defender,
    skillLevel,
    param4,
    tables,
    attackTableName: 'attack_vs_block',
    attackStatColumn: 6,
    defenseTableName: 'block_prob',
    defenseStatColumn: 7,
    defenderSkill,
    skillBonus,
    addModeOneBonus: true,
  });
  const drawOne = e84ResolveSequentialRollSource(
    rollOrNext,
    'E84 block roll',
  );
  const roll = drawOne();
  return {
    ...context,
    roll,
    code: roll <= context.threshold ? 4 : 0,
    consumed: 1,
  };
}

export function resolveE84DefenderProtectVsAttacker(
  attacker,
  defender,
  skillLevel = 0,
  param4 = 0,
  nextRoll,
  { tables = E84_MAINHAND_TABLES, defectMode = E84_DEFECT_MODE_ORIGINAL } = {},
) {
  const mode = e84ResolveDefectMode(defectMode);
  const drawOne = e84ResolveSequentialRollSource(
    nextRoll,
    'E84 protect number1_100 roll',
  );
  let direction = resolveE84SpawnDirection(defender, attacker);
  const heading = e84FiniteNumber(defender?.heading, 'E84 防御朝向');
  if (heading > 192 && direction < 64) direction += 256;
  const difference = heading - direction;
  const rolls = [];
  const trackedRoll = () => {
    const value = drawOne();
    rolls.push(value);
    return value;
  };
  const parryHitType = Number(defender?.parryHitType) || 0;
  if (
    parryHitType > 1
    && parryHitType < 7
    && difference > -32
    && difference < 32
  ) {
    const parry = resolveE84DefenderProtectParry(
      attacker,
      defender,
      skillLevel,
      param4,
      trackedRoll,
      { tables },
    );
    if (parry.code !== 0) {
      return {
        direction,
        difference,
        code: 2,
        rolls,
        detail: parry,
        defectMode: mode,
      };
    }
  }
  const evade = resolveE84DefenderProtectEvade(
    attacker,
    defender,
    skillLevel,
    param4,
    trackedRoll,
    { tables, defectMode: mode },
  );
  if (evade.code !== 0) {
    return {
      direction,
      difference,
      code: 3,
      rolls,
      detail: evade,
        defectMode: mode,
    };
  }
  if (
    defender?.blockHitType === 10
    && difference > -64
    && difference < 64
  ) {
    const block = resolveE84DefenderProtectBlock(
      attacker,
      defender,
      skillLevel,
      param4,
      trackedRoll,
      { tables },
    );
    if (block.code !== 0) {
      return {
        direction,
        difference,
        code: 4,
        rolls,
        detail: block,
        defectMode: mode,
      };
    }
  }
  return {
    direction,
    difference,
    code: 0,
    rolls,
    defectMode: mode,
  };
}

export function resolveE84SpawnAdjustDamage(
  spawn,
  getSpawnDamage,
  { defectMode = E84_DEFECT_MODE_ORIGINAL } = {},
) {
  if (!spawn) return null;
  if (typeof getSpawnDamage !== 'function') {
    throw new RangeError('E84 spawn damage 回调必须是函数');
  }
  const mode = e84ResolveDefectMode(defectMode);
  const calls = [];
  const result = {
    min194: 0,
    max198: 0,
    min1a4: 0,
    max1a8: 0,
  };
  const readDamage = (slot, wantMax) => {
    calls.push([slot, wantMax]);
    const value = Number(getSpawnDamage(spawn, slot, wantMax));
    if (!Number.isFinite(value)) {
      throw new RangeError('E84 spawn damage 回调必须返回有限数值');
    }
    return value;
  };
  const applyMinimumFloor = (maximum, currentMinimum) => {
    const floor = Math.trunc(E84_F32_MINIMUM_DAMAGE_RATIO * maximum);
    return floor < currentMinimum ? floor : currentMinimum;
  };
  const modeRaw = spawn.modeRaw;
  if (modeRaw === 0) {
    result.max198 = readDamage(1, 1);
    result.min194 = readDamage(1, 0);
    result.min194 = applyMinimumFloor(result.max198, result.min194);
    if (spawn.class === 3) {
      result.min1a4 = readDamage(0, 0);
      result.max1a8 = readDamage(0, 1);
      result.min1a4 = applyMinimumFloor(result.max1a8, result.min1a4);
    }
  } else if (modeRaw === 1) {
    result.min194 = readDamage(2, 0);
    result.max198 = readDamage(2, 1);
    result.min194 = applyMinimumFloor(result.max198, result.min194);
  } else if (modeRaw === 2) {
    result.min194 = readDamage(3, 0);
    result.max198 = mode === E84_DEFECT_MODE_FIXED
      ? readDamage(3, 1)
      : readDamage(3, 0);
    result.min194 = applyMinimumFloor(result.max198, result.min194);
  }
  return { defectMode: mode, calls, ...result };
}

export function resolveE84PrimaryMeleeAttack({
  attacker,
  defender,
  weaponSkillId,
  critRoll,
  rawDamageRoll,
  ones,
  attackableObjectResult = 0,
  tables = E84_MAINHAND_TABLES,
  defectMode = E84_DEFECT_MODE_ORIGINAL,
  balanceOverride = null,
} = {}) {
  requireObject(attacker, '攻击者');
  requireObject(defender, '防御者');
  const mode = e84ResolveDefectMode(defectMode);
  const numericCritRoll = Number(critRoll);
  if (!Number.isInteger(numericCritRoll) || numericCritRoll < 1 || numericCritRoll > 100) {
    throw new RangeError('E84 critRoll 必须是 1..100 的整数');
  }
  const numericRawDamageRoll = e84FiniteNumber(
    rawDamageRoll,
    'E84 rawDamageRoll',
  );
  const nextOne = e84ResolveSequentialRollSource(
    ones,
    'E84 primary number1_100 roll',
  );
  let onesConsumed = 0;
  const consumeOne = () => {
    const value = nextOne();
    onesConsumed += 1;
    return value;
  };
  const critRate = e84FiniteNumber(
    attacker.critRateE80,
    'E84 暴击率',
  );
  const criticalThreshold = critRate + 5;
  const critical = numericCritRoll <= criticalThreshold;
  const rawDamage = e84NumberRoll(
    attacker.rawMin,
    attacker.rawMax,
    numericRawDamageRoll,
  );
  const evaluated = resolveE84FinalMeleeDamage(
    attacker,
    defender,
    rawDamage,
    critical,
    { tables, balanceOverride },
  );
  const siegeMultiplier = resolveE84SiegeAdjust(
    attacker,
    attackableObjectResult,
    2,
  );
  const damage = Math.trunc(
    Math.fround(evaluated) * Math.fround(siegeMultiplier),
  );
  const baseResult = {
    critical,
    critRoll: numericCritRoll,
    criticalThreshold,
    defectMode: mode,
    rawDamageRoll: numericRawDamageRoll,
    rawDamage,
    evaluatedDamage: evaluated,
    siegeMultiplier,
    numberConsumed: 2,
  };
  if (damage < 1) {
    return {
      ...baseResult,
      stage: 'damage',
      damage: 0,
      reason: 1,
      onesConsumed,
    };
  }
  if (weaponSkillId === 0) {
    return {
      ...baseResult,
      stage: 'weapon_skill',
      damage: 0,
      reason: 1,
      onesConsumed,
    };
  }
  const flags = Number(defender.flags) || 0;
  if (
    (flags & 0x3000) === 0
    && e84FiniteNumber(defender.blurPoints, 'E84 blur 点数') > 0
  ) {
    const blur = resolveE84DefenderBlur(
      attacker,
      defender,
      consumeOne(),
      { tables },
    );
    if (blur.code !== 0) {
      return {
        ...baseResult,
        stage: 'blur',
        damage: 0,
        reason: blur.code,
        blur,
        onesConsumed,
      };
    }
  }
  const skillLevel = e84FiniteNumber(
    attacker.currentWeaponSkillLevel,
    'E84 当前武器技能等级',
  );
  const miss = resolveE84AttackerMiss(
    attacker,
    defender,
    skillLevel,
    0,
    consumeOne(),
    { tables },
  );
  if (miss.missed) {
    return {
      ...baseResult,
      stage: 'miss',
      damage: 0,
      reason: 1,
      miss,
      onesConsumed,
    };
  }
  let protect = null;
  if ((flags & 0x3001) === 0) {
    protect = resolveE84DefenderProtectVsAttacker(
      attacker,
      defender,
      skillLevel,
      0,
      consumeOne,
      { tables, defectMode: mode },
    );
    if (protect.code !== 0) {
      return {
        ...baseResult,
        stage: 'protect',
        damage: 0,
        reason: protect.code,
        miss,
        protect,
        onesConsumed,
      };
    }
  }
  return {
    ...baseResult,
    stage: 'hit',
    damage,
    reason: critical ? 0x0f : 0,
    miss,
    protect,
    onesConsumed,
  };
}

function resolveBasicAttackRange(attacker, target) {
  const formulaDetails = describeAttackableDistance(attacker, target);
  const rawExplicit = attacker.attackRange ?? attacker.range;
  const explicitRange = rawExplicit === null
    || rawExplicit === undefined
    || rawExplicit === ''
    ? null
    : Number(rawExplicit);
  const useFormula = hasActorRangeMetadata(attacker)
    || hasActorRangeMetadata(target)
    || explicitRange === null
    || !Number.isFinite(explicitRange);
  if (useFormula) {
    return {
      range: formulaDetails.value,
      source: formulaDetails.source,
      details: formulaDetails,
    };
  }
  const range = Math.max(0, explicitRange);
  return {
    range,
    source: 'explicit-actor-range',
    details: {
      ...formulaDetails,
      value: range,
      source: 'explicit-actor-range',
      formulaSource: formulaDetails.source,
      formulaValue: formulaDetails.value,
    },
  };
}

function e84LegacyActorKind(actor, fallback) {
  if (actor?.kind !== undefined && actor?.kind !== null && actor?.kind !== '') {
    const numericKind = Number(actor.kind);
    if (Number.isFinite(numericKind)) return numericKind & 0xfffe;
  }
  if (
    actor?.isMob === true
    || actor?.mobId !== undefined
    || actor?.entityType === 'mob'
    || actor?.category === 'mob'
    || /^mob[:/-]/i.test(String(actor?.id ?? ''))
  ) {
    return 4;
  }
  if (
    actor?.isPlayer === true
    || actor?.raceId !== undefined
    || actor?.classId !== undefined
    || actor?.characterId !== undefined
    || actor?.playerId !== undefined
    || actor?.connection !== undefined
  ) {
    return 2;
  }
  return fallback;
}

function e84LegacyActorLevel(actor) {
  const selected = Number(actor?.selectedLevel);
  if (Number.isFinite(selected) && selected >= 1) {
    return Math.max(1, Math.round(selected));
  }
  const rawLevel = actor?.level;
  if (rawLevel && typeof rawLevel === 'object') {
    const minimum = Number(rawLevel.min);
    if (Number.isFinite(minimum) && minimum >= 1) {
      return Math.round(minimum);
    }
  }
  const numeric = Number(rawLevel);
  return Number.isFinite(numeric) && numeric >= 1 ? Math.round(numeric) : 1;
}

function e84LegacyActorRawStat(actor, explicitKeys, statKey, mobKey) {
  for (const key of explicitKeys) {
    const value = Number(actor?.[key]);
    if (Number.isFinite(value)) return value;
  }
  const fromCharacter = Number(actor?.stats?.[statKey]);
  if (Number.isFinite(fromCharacter)) return fromCharacter;
  if (actor?.mobId !== undefined) {
    const mob = getMob(actor.mobId);
    const fromMob = Number(mob?.stats?.[mobKey]);
    if (Number.isFinite(fromMob)) return fromMob;
  }
  return 1;
}

function e84LegacyActorHeading(actor) {
  const explicit = Number(actor?.heading);
  if (Number.isFinite(explicit)) return explicit;
  const spawnHeading = Number(actor?.sourceHeading?.spawnGroup);
  if (Number.isFinite(spawnHeading)) return spawnHeading;
  const npcHeading = Number(actor?.sourceHeading?.npcSpawn);
  return Number.isFinite(npcHeading) ? npcHeading : 0;
}

function e84LegacyActorPositionZ(actor) {
  const y = Number(actor?.y);
  if (Number.isFinite(y)) return y;
  const z = Number(actor?.z);
  return Number.isFinite(z) ? z : 0;
}

function e84BuildPrimaryAdapters({
  attacker,
  target,
  attackableObjectResult = 0,
  balanceOverride = null,
}) {
  const attackerKind = e84LegacyActorKind(attacker, 2);
  const targetKind = e84LegacyActorKind(
    target,
    attackerKind === 4 ? 2 : 4,
  );
  const rawMin = finiteNumberOr(
    attacker.rawMin ?? attacker.attackMin ?? attacker.minDamage,
    1,
  );
  const rawMax = Math.max(
    rawMin,
    finiteNumberOr(
      attacker.rawMax ?? attacker.attackMax ?? attacker.maxDamage,
      rawMin,
    ),
  );
  const critRateE80 = finiteNumberOr(
    attacker.critRateE80 ?? attacker.criticalChanceMod ?? attacker.criticalProbMod,
    0,
  );
  const critAdjust = finiteNumberOr(
    attacker.critAdjust
      ?? attacker.criticalAdjust
      ?? attacker.criticalDamageAdjust,
    0,
  );
  const currentWeaponSkillLevel = finiteNumberOr(
    attacker.currentWeaponSkillLevel ?? attacker.weaponSkillLevel,
    0,
  );
  const explicitWeaponSkillId =
    attacker.weaponSkillId
    ?? attacker.currentWeaponSkillId;
  const weaponSkillId = explicitWeaponSkillId === undefined
    || explicitWeaponSkillId === null
      ? 1
      : Number(explicitWeaponSkillId);
  const legacyExplicitAdjust = attacker.meleeDamageAdjust
    ?? target.meleeDamageAdjust
    ?? attacker.difficulty
    ?? attacker.pveDifficulty
    ?? target.difficulty
    ?? target.pveDifficulty;
  const resolvedBalanceOverride = balanceOverride !== null
    && balanceOverride !== undefined
    ? finiteNumberOr(balanceOverride, null)
    : legacyExplicitAdjust === undefined
      || legacyExplicitAdjust === null
      || legacyExplicitAdjust === ''
      ? null
      : resolveMeleeDamageAdjust(attacker, target);
  const rawResistValue = finiteNumberOr(
    target.extraMitigation !== undefined
      ? null
      : target.resistValue
        ?? target.rawResistValue
        ?? target.physicalResist
        ?? target.resistMod,
    0,
  );
  const legacyClampedResist = rawResistValue === 0
    ? 0
    : clamp(rawResistValue, RESIST_VALUE_MIN, RESIST_VALUE_MAX);
  const extraMitigation = target.extraMitigation !== undefined
    ? finiteNumberOr(target.extraMitigation, 0)
    : legacyClampedResist;
  return {
    adapterAttacker: {
      kind: attackerKind,
      class: Number(attacker.class ?? attacker.classId) || 1,
      level: e84LegacyActorLevel(attacker),
      stat58: e84LegacyActorRawStat(
        attacker,
        ['stat58', 'dex'],
        'DEX',
        'dex',
      ),
      stat4c: e84LegacyActorRawStat(
        attacker,
        ['stat4c', 'str'],
        'STR',
        'str',
      ),
      missAdjust: finiteNumberOr(attacker.missAdjust, 0),
      missExtra: finiteNumberOr(attacker.missExtra, 0),
      modeRaw: finiteNumberOr(attacker.modeRaw, 0),
      critAdjust,
      critRateE80,
      rawMin,
      rawMax,
      currentWeaponSkillLevel,
      siegeFlagE8d: finiteNumberOr(attacker.siegeFlagE8d, 0),
      factionGroup: Number(attacker.factionGroup) || 0,
      x: finiteNumberOr(attacker.x, 0),
      z: e84LegacyActorPositionZ(attacker),
    },
    adapterTarget: {
      kind: targetKind,
      class: Number(target.class ?? target.classId) || 1,
      level: e84LegacyActorLevel(target),
      stat58: e84LegacyActorRawStat(
        target,
        ['stat58', 'dex'],
        'DEX',
        'dex',
      ),
      addMissTerm: finiteNumberOr(target.addMissTerm, 0),
      parrySkillLevel: finiteNumberOr(
        target.parrySkillLevel ?? target.parrySkill,
        0,
      ),
      evadeSkillLevel: finiteNumberOr(
        target.evadeSkillLevel ?? target.evadeSkill,
        0,
      ),
      blockSkillLevel: finiteNumberOr(
        target.blockSkillLevel ?? target.blockSkill,
        0,
      ),
      flags: finiteNumberOr(target.flags, 0),
      blurPoints: finiteNumberOr(target.blurPoints, 0),
      parryHitType: finiteNumberOr(target.parryHitType, 0),
      blockHitType: finiteNumberOr(target.blockHitType, 0),
      heading: e84LegacyActorHeading(target),
      armor: targetEffectiveCurrentAc(target),
      extraMitigation,
      factionGroup: Number(target.factionGroup) || 0,
      x: finiteNumberOr(target.x, 0),
      z: e84LegacyActorPositionZ(target),
    },
    attackerKind,
    targetKind,
    critRateE80,
    critAdjust,
    currentWeaponSkillLevel,
    weaponSkillId,
    resolvedBalanceOverride,
    rawResistValue,
    legacyClampedResist,
    extraMitigation,
    legacyExplicitAdjust,
    attackableObjectResult,
  };
}

function e84ResolveBasicRandomSources({
  attacker,
  random,
  combatRandom,
  random1_100,
  criticalRoll,
  rawDamageRoll,
  ones,
}) {
  let number1To100Read;
  const explicitOnes = combatRandom?.number1_100 ?? random1_100;
  if (explicitOnes !== undefined && explicitOnes !== null) {
    number1To100Read = e84NormalizeNumber1To100Source(
      explicitOnes,
      'E84 combatRandom.number1_100',
    );
  } else {
    const stream = e84SharedNumber1To100Stream(random);
    number1To100Read = () => stream.next();
  }
  const explicitCritical = criticalRoll ?? attacker?.criticalRoll;
  let resolvedCriticalRoll;
  if (explicitCritical !== undefined && explicitCritical !== null) {
    resolvedCriticalRoll = Number(explicitCritical);
  } else {
    resolvedCriticalRoll = number1To100Read();
  }
  if (
    !Number.isInteger(resolvedCriticalRoll)
    || resolvedCriticalRoll < 1
    || resolvedCriticalRoll > 100
  ) {
    throw new RangeError('E84 暴击 roll 必须是 1..100 的整数');
  }

  let remainingOneRead;
  if (ones !== undefined && ones !== null) {
    remainingOneRead = e84NormalizeNumber1To100Source(ones, 'E84 ones');
  } else {
    remainingOneRead = number1To100Read;
  }
  const remainingOnes = () => remainingOneRead();

  let resolvedRawDamageRoll;
  if (rawDamageRoll !== undefined && rawDamageRoll !== null) {
    resolvedRawDamageRoll = Number(rawDamageRoll);
  } else if (combatRandom?.number !== undefined && combatRandom?.number !== null) {
    const readNumber = e84NormalizeDirectNumberRollSource(combatRandom.number);
    resolvedRawDamageRoll = readNumber();
  } else if (typeof random !== 'function') {
    const readNumber = e84NormalizeExternalNumberSource(random);
    resolvedRawDamageRoll = readNumber();
  } else {
    const readNumber = e84NormalizeExternalNumberSource(random);
    resolvedRawDamageRoll = readNumber();
  }
  if (!Number.isFinite(resolvedRawDamageRoll)) {
    throw new RangeError('E84 rawDamageRoll 必须是有限数值');
  }
  return {
    criticalRoll: resolvedCriticalRoll,
    rawDamageRoll: resolvedRawDamageRoll,
    ones: remainingOnes,
  };
}

export function resolveBasicAttack({
  attacker,
  target,
  now = Date.now(),
  random = attacker?.random ?? Math.random,
  combatRandom = null,
  random1_100 = null,
  criticalRoll = null,
  critRoll = null,
  rawDamageRoll = null,
  ones = null,
  defectMode = E84_DEFECT_MODE_ORIGINAL,
  attackableObjectResult = 0,
  balanceOverride = null,
  tables = E84_MAINHAND_TABLES,
} = {}) {
  requireObject(attacker, '攻击者');
  requireObject(target, '目标');
  if (!Number.isFinite(Number(now))) {
    throw new RangeError('攻击时间无效');
  }
  const cooldownMs = Math.max(
    0,
    Number(
      attacker.cooldownMs
      ?? attacker.attackDelayMs
      ?? DEFAULT_ATTACK_DELAY_MS,
    ) || DEFAULT_ATTACK_DELAY_MS,
  );
  const rangeResolution = resolveBasicAttackRange(attacker, target);
  const { range } = rangeResolution;
  const rawLastAttackAt = attacker.lastAttackAt ?? attacker.lastAttackTime;
  const lastAttackAt =
    rawLastAttackAt === null
    || rawLastAttackAt === undefined
    || rawLastAttackAt === ''
      ? null
      : Number(rawLastAttackAt);
  const remainingCooldownMs = Number.isFinite(lastAttackAt)
    ? Math.max(0, cooldownMs - (Number(now) - lastAttackAt))
    : 0;
  if (remainingCooldownMs > 0) {
    return {
      ok: false,
      accepted: false,
      hit: false,
      damage: 0,
      code: 'ON_COOLDOWN',
      message: '攻击尚未冷却',
      remainingCooldownMs,
      cooldownMs,
      range,
      rangeSource: rangeResolution.source,
      rangeDetails: rangeResolution.details,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const distance = resolveDistance(attacker, target);
  if (distance === null) {
    return {
      ok: false,
      accepted: false,
      hit: false,
      damage: 0,
      code: 'POSITION_REQUIRED',
      message: '必须提供双方坐标或 distance',
      cooldownMs,
      range,
      rangeSource: rangeResolution.source,
      rangeDetails: rangeResolution.details,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  if (distance > range) {
    return {
      ok: false,
      accepted: false,
      hit: false,
      damage: 0,
      code: 'OUT_OF_RANGE',
      message: '目标超出攻击距离',
      distance: round(distance, 3),
      range,
      rangeSource: rangeResolution.source,
      rangeDetails: rangeResolution.details,
      cooldownMs,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  if (target.attackable === false || target.hostile === false) {
    return {
      ok: false,
      accepted: false,
      hit: false,
      damage: 0,
      code: 'TARGET_NOT_HOSTILE',
      message: '该目标不可攻击',
      distance: round(distance, 3),
      range,
      rangeSource: rangeResolution.source,
      rangeDetails: rangeResolution.details,
      cooldownMs,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const hpBefore = targetCurrentHp(target);
  if (hpBefore <= 0) {
    return {
      ok: false,
      accepted: false,
      hit: false,
      damage: 0,
      code: 'TARGET_DEFEATED',
      message: '目标已经被击败',
      targetHpBefore: hpBefore,
      targetHpAfter: 0,
      distance: round(distance, 3),
      range,
      rangeSource: rangeResolution.source,
      rangeDetails: rangeResolution.details,
      cooldownMs,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }

  const adapter = e84BuildPrimaryAdapters({
    attacker,
    target,
    attackableObjectResult,
    balanceOverride,
  });
  const primaryRandom = e84ResolveBasicRandomSources({
    attacker,
    random,
    combatRandom,
    random1_100,
    criticalRoll: criticalRoll ?? critRoll,
    rawDamageRoll,
    ones,
  });
  const primary = resolveE84PrimaryMeleeAttack({
    attacker: adapter.adapterAttacker,
    defender: adapter.adapterTarget,
    weaponSkillId: adapter.weaponSkillId,
    critRoll: primaryRandom.criticalRoll,
    rawDamageRoll: primaryRandom.rawDamageRoll,
    ones: primaryRandom.ones,
    attackableObjectResult: adapter.attackableObjectResult,
    tables,
    defectMode,
    balanceOverride: adapter.resolvedBalanceOverride,
  });
  const criticalChanceMod = finiteNumberOr(
    attacker.critRateE80
      ?? attacker.criticalChanceMod
      ?? attacker.criticalProbMod,
    0,
  );
  const criticalChancePercent = clamp(
    BASE_CRITICAL_CHANCE_PERCENT + criticalChanceMod,
    0,
    100,
  );
  const criticalMultiplier =
    (BASE_CRITICAL_ADJUST + adapter.critAdjust) / 100;
  const currentAc = adapter.adapterTarget.armor;
  const defenseFactor = Math.fround(
    Math.pow(0.013 * currentAc + 1.0, 0.225)
      * ((currentAc + 1000) / E84_F32_ARMOR_DENOMINATOR),
  );
  const resistanceFactor = adapter.extraMitigation === 0
    ? 1
    : Math.fround(100 / (Math.max(adapter.extraMitigation, -99) + 100));
  const finalBalance = adapter.resolvedBalanceOverride
    ?? resolveE84PvxBalance(
      adapter.adapterAttacker,
      adapter.adapterTarget,
      2,
      { tables },
    );
  const missRoll = primary.miss?.roll ?? null;
  const resultCodes = {
    damage: 'DAMAGE_REDUCED_TO_ZERO',
    weapon_skill: 'E84_WEAPON_SKILL_ZERO',
    blur: 'E84_BLUR',
    miss: 'ATTACK_MISSED',
    protect: primary.protect?.code === 2
      ? 'E84_PARRY'
      : primary.protect?.code === 3
        ? 'E84_EVADE'
        : 'E84_BLOCK',
  };
  const commonResult = {
    ok: true,
    accepted: true,
    critical: primary.critical,
    criticalChanceMod,
    criticalChancePercent,
    criticalAdjust: adapter.critAdjust,
    criticalMultiplier,
    damageRoll: primary.rawDamageRoll,
    damageValue: primary.rawDamage,
    rawDamage: primary.rawDamage,
    preDefenseDamage: primary.rawDamage,
    currentAC: currentAc,
    defenseFactor: round(defenseFactor, 6),
    meleeDamageAdjust: finalBalance,
    resistValue: target.extraMitigation !== undefined
      ? adapter.extraMitigation
      : adapter.rawResistValue,
    resistanceFactor: round(resistanceFactor, 6),
    stage: primary.stage,
    reason: primary.reason,
    combatRuleSource: E84_MAINHAND_SOURCE,
    defectMode: primary.defectMode,
    numberConsumed: primary.numberConsumed,
    onesConsumed: primary.onesConsumed,
    rawDamageRoll: primary.rawDamageRoll,
    evaluatedDamage: primary.evaluatedDamage,
    siegeMultiplier: primary.siegeMultiplier,
    e84: primary,
    adapterDiagnostics: {
      legacyActorKind: true,
      rawDamageRangeSource: attacker.rawMin !== undefined
        || attacker.rawMax !== undefined
          ? 'explicit-e84-range'
          : 'legacy-attack-range',
      weaponSkillFallbackApplied:
        (attacker.weaponSkillId === undefined || attacker.weaponSkillId === null)
        && (
          attacker.currentWeaponSkillId === undefined
          || attacker.currentWeaponSkillId === null
        ),
      legacyBalanceOverride: adapter.legacyExplicitAdjust !== undefined
        && adapter.legacyExplicitAdjust !== null
        && adapter.legacyExplicitAdjust !== '',
      legacyResistClamped: adapter.rawResistValue !== adapter.legacyClampedResist,
      legacyYAsZ: Number.isFinite(Number(attacker.y))
        || Number.isFinite(Number(target.y)),
    },
    targetHpBefore: hpBefore,
    distance: round(distance, 3),
    range,
    rangeSource: rangeResolution.source,
    rangeDetails: rangeResolution.details,
    cooldownMs,
    nextAttackAt: Number(now) + cooldownMs,
    missRoll,
    criticalRoll: primary.critRoll,
    source: GAMEPLAY_RULES_SOURCE,
  };
  if (primary.stage !== 'hit') {
    return {
      ...commonResult,
      hit: false,
      critical: primary.critical,
      damage: 0,
      rolledDamage: 0,
      targetHpAfter: hpBefore,
      defeated: false,
      code: resultCodes[primary.stage] ?? 'E84_ATTACK_FAILED',
      armorReduction: round(1 - 1 / defenseFactor, 4),
    };
  }
  const appliedDamage = Math.min(
    Math.round(hpBefore),
    primary.damage,
  );
  const targetHpAfter = Math.max(0, hpBefore - appliedDamage);
  return {
    ...commonResult,
    hit: true,
    damage: appliedDamage,
    rolledDamage: primary.damage,
    targetHpAfter,
    defeated: targetHpAfter <= 0,
    armorReduction: round(1 - 1 / defenseFactor, 4),
  };
}

function e99SpellbookArtIds(spellbook) {
  if (!spellbook) return [];
  if (Array.isArray(spellbook)) {
    const directIds = [];
    for (const raw of spellbook) {
      if (typeof raw === 'number' || typeof raw === 'string') {
        directIds.push(raw);
      } else if (raw && typeof raw === 'object') {
        const candidates = Array.isArray(raw.spellIds)
          ? raw.spellIds
          : Array.isArray(raw.artIds)
            ? raw.artIds
            : Array.isArray(raw.spells)
              ? raw.spells
              : [raw.artId ?? raw.spellId];
        directIds.push(...candidates);
      }
    }
    return directIds
      .map(Number)
      .filter((artId) => Number.isSafeInteger(artId) && artId > 0);
  }
  if (typeof spellbook !== 'object' || !Array.isArray(spellbook.slots)) {
    return [];
  }
  const artIds = [];
  for (const slot of spellbook.slots) {
    const candidates = Array.isArray(slot?.spellIds)
      ? slot.spellIds
      : Array.isArray(slot?.artIds)
        ? slot.artIds
        : Array.isArray(slot?.spells)
          ? slot.spells
          : [slot?.artId ?? slot?.spellId];
    for (const candidate of candidates) {
      const artId = Number(candidate);
      if (Number.isSafeInteger(artId) && artId > 0) artIds.push(artId);
    }
  }
  return artIds;
}

function e99SelectionFailure(code, reason, extra = {}) {
  return {
    ok: false,
    resolved: false,
    code,
    reason,
    ...extra,
    source: E99_SKILL_RUNTIME_SOURCE,
  };
}

export function resolveE99ArtSelection({
  skillId,
  skillLevel,
  artId = null,
  spellbook = null,
  hasExplicitArt = artId !== undefined && artId !== null && artId !== '',
} = {}) {
  const normalizedSkillId = Number(skillId);
  const normalizedSkillLevel = Number(skillLevel);
  if (!Number.isSafeInteger(normalizedSkillId)
    || !Number.isFinite(normalizedSkillLevel)) {
    return e99SelectionFailure(
      'ART_SELECTION_INVALID',
      'invalid-skill-selection',
      { skillId: normalizedSkillId, skillLevel: normalizedSkillLevel },
    );
  }
  const scribedArtIds = e99SpellbookArtIds(spellbook);
  const scribedSet = new Set(scribedArtIds);
  if (hasExplicitArt) {
    const normalizedArtId = Number(artId);
    if (
      !Number.isSafeInteger(normalizedArtId)
      || normalizedArtId < 1
      || normalizedArtId > E99_MAX_ART_ID
    ) {
      return e99SelectionFailure('ART_NOT_FOUND', 'invalid-art-id', {
        requestedArtId: artId,
        skillId: normalizedSkillId,
        skillLevel: normalizedSkillLevel,
      });
    }
    const row = getE99SkillArtRow(normalizedArtId);
    if (!row) {
      return e99SelectionFailure('ART_NOT_FOUND', 'art-not-found', {
        requestedArtId: normalizedArtId,
        skillId: normalizedSkillId,
        skillLevel: normalizedSkillLevel,
      });
    }
    if (row.skillId !== normalizedSkillId) {
      return e99SelectionFailure('ART_SKILL_MISMATCH', 'skill-mismatch', {
        requestedArtId: normalizedArtId,
        row,
        skillId: normalizedSkillId,
        skillLevel: normalizedSkillLevel,
      });
    }
    if (
      !isE99WhitelistedArt(row)
      || row.state !== E99_ART_STATE_ACTIVE
      || row.effect1 !== 31
      || row.selection !== E99_ART_EFFECT_31_SELECTION_RANGE
      || row.tarDir !== 0
    ) {
      return e99SelectionFailure(
        'SKILL_EFFECT_UNRESOLVED',
        'art-record-outside-e99-whitelist',
        {
          requestedArtId: normalizedArtId,
          row,
          skillId: normalizedSkillId,
          skillLevel: normalizedSkillLevel,
          guessedDamageApplied: false,
        },
      );
    }
    if (!scribedSet.has(normalizedArtId)) {
      return e99SelectionFailure('ART_NOT_SCRIBED', 'art-not-scribed', {
        requestedArtId: normalizedArtId,
        row,
        skillId: normalizedSkillId,
        skillLevel: normalizedSkillLevel,
      });
    }
    if (row.minSkillValue > normalizedSkillLevel) {
      return e99SelectionFailure(
        'ART_LEVEL_INCOMPATIBLE',
        'level-incompatible',
        {
          requestedArtId: normalizedArtId,
          row,
          skillId: normalizedSkillId,
          skillLevel: normalizedSkillLevel,
          requiredSkillLevel: row.minSkillValue,
        },
      );
    }
    return {
      ok: true,
      resolved: true,
      code: null,
      reason: null,
      artId: normalizedArtId,
      skillId: normalizedSkillId,
      skillLevel: normalizedSkillLevel,
      requestedArtId: normalizedArtId,
      source: 'explicit',
      row,
      candidates: [normalizedArtId],
      scribedArtIds,
    };
  }

  const uniqueScribedIds = Array.from(scribedSet);
  const rows = uniqueScribedIds
    .map((candidateId) => getE99SkillArtRow(candidateId))
    .filter((row) => row && row.skillId === normalizedSkillId);
  const whitelistedRows = rows.filter((row) => isE99WhitelistedArt(row));
  const eligibleRows = whitelistedRows.filter((row) => (
    row.minSkillValue <= normalizedSkillLevel
  ));
  if (eligibleRows.length === 0) {
    if (whitelistedRows.length > 0) {
      return e99SelectionFailure(
        'ART_LEVEL_INCOMPATIBLE',
        'level-incompatible',
        {
          skillId: normalizedSkillId,
          skillLevel: normalizedSkillLevel,
          candidates: whitelistedRows.map((row) => row.artId),
          minimumRequiredSkillLevel: Math.min(
            ...whitelistedRows.map((row) => row.minSkillValue),
          ),
        },
      );
    }
    if (rows.length > 0) {
      return e99SelectionFailure(
        'SKILL_EFFECT_UNRESOLVED',
        'scribed-art-outside-e99-whitelist',
        {
          skillId: normalizedSkillId,
          skillLevel: normalizedSkillLevel,
          candidates: rows.map((row) => row.artId),
          guessedDamageApplied: false,
        },
      );
    }
    return e99SelectionFailure('ART_NOT_SCRIBED', 'art-not-scribed', {
      skillId: normalizedSkillId,
      skillLevel: normalizedSkillLevel,
      candidates: [],
      scribedArtIds,
    });
  }
  const selected = [...eligibleRows].sort((left, right) => (
    right.minSkillValue - left.minSkillValue || right.artId - left.artId
  ))[0];
  return {
    ok: true,
    resolved: true,
    code: null,
    reason: null,
    artId: selected.artId,
    skillId: normalizedSkillId,
    skillLevel: normalizedSkillLevel,
    requestedArtId: null,
    source: 'spellbook',
    row: selected,
    candidates: whitelistedRows.map((row) => row.artId).sort((a, b) => a - b),
    scribedArtIds,
  };
}

function e99NormalizeEquippedEntry(row, resolver) {
  if (!row || typeof row !== 'object') return null;
  const rawSlot = row.equippedSlot
    ?? row.equipped_slot
    ?? row.slot
    ?? row.slotName
    ?? (row.equipped === true ? row.slotName : null)
    ?? null;
  const slot = typeof rawSlot === 'string' && rawSlot.trim()
    ? rawSlot.trim()
    : null;
  const embeddedItem = row.item && typeof row.item === 'object'
    ? row.item
    : null;
  const rawItemId = row.itemId
    ?? row.item_id
    ?? row.itemKey
    ?? row.item_key
    ?? embeddedItem?.id;
  const numericItemId = Number(rawItemId);
  const itemId = Number.isSafeInteger(numericItemId) && numericItemId > 0
    ? numericItemId
    : null;
  const item = embeddedItem
    ?? (itemId === null ? null : (resolver(itemId) ?? getItem(itemId)))
    ?? (row.weaponType ? row : null);
  if (!slot && itemId === null && !item) return null;
  return {
    slot,
    itemId,
    item,
    raw: row,
  };
}

function e99CollectEquippedWeapons({
  attacker,
  inventory,
  equipped,
  derivedEquipped,
  itemDefinitions,
}) {
  const resolver = normalizeItemResolver(itemDefinitions);
  const bySlot = new Map();
  const addRows = (rows) => {
    for (const row of Array.isArray(rows) ? rows : []) {
      const entry = e99NormalizeEquippedEntry(row, resolver);
      if (!entry || !entry.slot || !WEAPON_SLOTS.has(entry.slot)) continue;
      if (!bySlot.has(entry.slot)) bySlot.set(entry.slot, entry);
    }
  };
  addRows(inventory);
  addRows(attacker?.equipped);
  addRows(equipped);
  addRows(derivedEquipped);
  return bySlot;
}

function e99SlotGroup(slot) {
  for (let group = 0; group < E99_ACTIVE_WEAPON_GROUP_SLOTS.length; group += 1) {
    if (E99_ACTIVE_WEAPON_GROUP_SLOTS[group].includes(slot)) return group;
  }
  return null;
}

function e99ParseActiveWeaponOption(activeWeapon) {
  const result = {
    present: activeWeapon !== undefined && activeWeapon !== null
      && activeWeapon !== '',
    group: null,
    groupInvalid: false,
    slot: null,
    itemId: null,
    weapon: null,
  };
  if (!result.present) return result;
  if (typeof activeWeapon === 'string') {
    const trimmed = activeWeapon.trim();
    if (WEAPON_SLOTS.has(trimmed)) {
      result.slot = trimmed;
      result.group = e99SlotGroup(trimmed);
      return result;
    }
    const numeric = Number(trimmed);
    if (!Number.isSafeInteger(numeric)) {
      return result;
    }
    if (numeric >= 0 && numeric <= 2) {
      result.group = numeric;
    } else if (numeric > 0) {
      result.itemId = numeric;
    }
    return result;
  }
  if (typeof activeWeapon === 'number') {
    if (activeWeapon >= 0 && activeWeapon <= 2 && Number.isInteger(activeWeapon)) {
      result.group = activeWeapon;
    } else if (Number.isSafeInteger(activeWeapon) && activeWeapon > 0) {
      result.itemId = activeWeapon;
    } else {
      result.groupInvalid = true;
    }
    return result;
  }
  if (typeof activeWeapon !== 'object') {
    result.groupInvalid = true;
    return result;
  }
  const rawGroup = activeWeapon.activeWeaponGroup
    ?? activeWeapon.weaponGroup
    ?? activeWeapon.group;
  if (rawGroup !== undefined && rawGroup !== null && rawGroup !== '') {
    const group = Number(rawGroup);
    if (Number.isSafeInteger(group) && group >= 0 && group <= 2) {
      result.group = group;
    } else {
      result.groupInvalid = true;
    }
  }
  const rawSlot = activeWeapon.slot
    ?? activeWeapon.equippedSlot
    ?? activeWeapon.slotName;
  if (typeof rawSlot === 'string' && WEAPON_SLOTS.has(rawSlot.trim())) {
    result.slot = rawSlot.trim();
    if (result.group === null) result.group = e99SlotGroup(result.slot);
  }
  const rawItemId = activeWeapon.itemId
    ?? activeWeapon.item_id
    ?? activeWeapon.item?.id;
  const numericItemId = Number(rawItemId);
  if (Number.isSafeInteger(numericItemId) && numericItemId > 0) {
    result.itemId = numericItemId;
  }
  result.weapon = activeWeapon;
  return result;
}

function e99RequiredWeaponTypeAllowed(requiredMask, category) {
  const mask = Number(requiredMask);
  if (!Number.isSafeInteger(mask) || mask < 0) return false;
  if (mask === 0) return true;
  if (!Number.isSafeInteger(category) || category < 1 || category > 30) {
    return false;
  }
  return ((mask >>> (category - 1)) & 1) === 1;
}

function e99CurrentWeaponSkillLevel(attacker, learnedEntries, weaponSkillId) {
  const explicitLevel = attacker?.currentWeaponSkillLevel
    ?? attacker?.weaponSkillLevel;
  if (explicitLevel !== undefined && explicitLevel !== null && explicitLevel !== '') {
    return Math.max(0, finiteNumberOr(explicitLevel, 0));
  }
  const levels = attacker?.weaponSkillLevels;
  if (levels && typeof levels === 'object') {
    const direct = levels[weaponSkillId] ?? levels[String(weaponSkillId)];
    if (direct !== undefined && direct !== null && direct !== '') {
      return Math.max(0, finiteNumberOr(direct, 0));
    }
  }
  const learned = learnedEntries.find((entry) => entry.id === weaponSkillId);
  return learned ? Math.max(0, learned.level) : 0;
}

function resolveE99CastWeapon({
  attacker,
  inventory,
  equipped,
  derivedEquipped,
  itemDefinitions,
  activeWeaponGroup,
  activeWeapon,
  learnedEntries,
  row,
}) {
  const bySlot = e99CollectEquippedWeapons({
    attacker,
    inventory,
    equipped,
    derivedEquipped,
    itemDefinitions,
  });
  const active = e99ParseActiveWeaponOption(activeWeapon);
  let explicitGroup = null;
  let groupInvalid = active.groupInvalid;
  if (
    activeWeaponGroup !== undefined
    && activeWeaponGroup !== null
    && activeWeaponGroup !== ''
  ) {
    const numericGroup = Number(activeWeaponGroup);
    if (Number.isSafeInteger(numericGroup) && numericGroup >= 0 && numericGroup <= 2) {
      explicitGroup = numericGroup;
    } else {
      groupInvalid = true;
    }
  }
  if (explicitGroup === null) explicitGroup = active.group;

  let activeSlot = active.slot;
  if (!activeSlot && active.itemId !== null) {
    const found = Array.from(bySlot.values())
      .find((entry) => entry.itemId === active.itemId);
    activeSlot = found?.slot ?? null;
  }
  if (active.weapon && !activeSlot && active.weapon.itemId !== undefined) {
    const found = Array.from(bySlot.values())
      .find((entry) => entry.itemId === active.itemId);
    activeSlot = found?.slot ?? null;
  }

  let group = explicitGroup;
  if (group === null) {
    if (bySlot.has('weapon_2hand')) {
      group = 1;
    } else if (bySlot.has('weapon_range') || bySlot.has('weapon_ammo')) {
      group = 2;
    } else if (bySlot.has('weapon_R') || bySlot.has('weapon_L')) {
      group = 0;
    }
  }

  if (!activeSlot && group !== null) {
    const priorities = E99_ACTIVE_WEAPON_SLOT_PRIORITY[group] ?? [];
    activeSlot = priorities.find((slot) => bySlot.has(slot)) ?? null;
  }

  const explicitWeapon = active.weapon
    && typeof active.weapon === 'object'
    && !Array.isArray(active.weapon)
    ? active.weapon
    : null;
  let entry = activeSlot ? bySlot.get(activeSlot) : null;
  if (!entry && explicitWeapon && activeSlot) {
    const embeddedItem = explicitWeapon.item && typeof explicitWeapon.item === 'object'
      ? explicitWeapon.item
      : (explicitWeapon.weaponType ? explicitWeapon : null);
    entry = {
      slot: activeSlot,
      itemId: active.itemId,
      item: embeddedItem,
      raw: explicitWeapon,
    };
  }
  const activeItem = explicitWeapon?.item && typeof explicitWeapon.item === 'object'
    ? explicitWeapon.item
    : (entry?.item ?? null);
  const weaponType = explicitWeapon?.weaponType
    ?? explicitWeapon?.weapon_type
    ?? activeItem?.weaponType
    ?? entry?.raw?.weaponType
    ?? null;
  const category = e99WeaponCategory(
    weaponType,
    explicitWeapon?.weaponCategory
      ?? explicitWeapon?.categoryIndex
      ?? activeItem?.weaponCategory
      ?? entry?.raw?.weaponCategory,
  );
  const itemAttackRangeRaw = finiteNumberOr(
    explicitWeapon?.attackRange ?? activeItem?.attackRange,
    null,
  );
  const itemAttackRange = itemAttackRangeRaw !== null
    && itemAttackRangeRaw >= 0
    ? itemAttackRangeRaw
    : null;
  const weaponSummary = {
    requestedGroup: activeWeaponGroup ?? active.group ?? null,
    group,
    slot: activeSlot,
    itemId: entry?.itemId ?? active.itemId,
    weaponType,
    category,
    attackRange: itemAttackRange,
    requiredMask: row.reqItem1,
    requiredSlot: row.reqItem1Slot,
    requiredWeaponTypes: Object.freeze(['1hsword', '1hblade']),
    knownTypeMask: E99_ART_REQUIRED_WEAPON_TYPE_MASK,
  };
  const missing = (reason, message) => ({
    ok: false,
    code: 'REQUIRED_EQUIPMENT_MISSING',
    reason,
    message,
    weapon: weaponSummary,
  });
  if (groupInvalid) {
    return missing('INVALID_ACTIVE_WEAPON_GROUP', '当前主动武器组无效');
  }
  if (!entry || !activeSlot || !WEAPON_SLOTS.has(activeSlot)) {
    return missing('NO_ACTIVE_WEAPON', '没有满足技能的主动武器');
  }
  if (row.reqItem1Slot === 1 && !(group === 0 && activeSlot === 'weapon_R')) {
    return missing(
      'REQUIRED_WEAPON_SLOT_MISSING',
      '该技能要求主动武器组 0 的 weapon_R 槽位',
    );
  }
  if (category === null) {
    return missing('WEAPON_TYPE_UNKNOWN', '无法解析主动武器的 weaponType');
  }
  if (!e99RequiredWeaponTypeAllowed(row.reqItem1, category)) {
    return missing(
      'REQUIRED_WEAPON_TYPE_MISMATCH',
      `该技能要求 1hsword 或 1hblade，当前 weaponType=${weaponType ?? 'unknown'}`,
    );
  }
  const explicitSkillIdRaw = attacker?.weaponSkillId
    ?? attacker?.currentWeaponSkillId;
  const hasExplicitSkillId = explicitSkillIdRaw !== undefined
    && explicitSkillIdRaw !== null
    && explicitSkillIdRaw !== '';
  weaponSummary.explicitWeaponSkillId = hasExplicitSkillId;
  const weaponSkillId = hasExplicitSkillId
    ? Number(explicitSkillIdRaw)
    : getE99IndexWeaponSkillId(category);
  if (!Number.isSafeInteger(weaponSkillId) || weaponSkillId < 0) {
    return missing('WEAPON_SKILL_UNRESOLVED', '无法解析当前武器技能');
  }
  const currentWeaponSkillLevel = e99CurrentWeaponSkillLevel(
    attacker,
    learnedEntries,
    weaponSkillId,
  );
  return {
    ok: true,
    code: null,
    group,
    slot: activeSlot,
    itemId: weaponSummary.itemId,
    weaponType,
    category,
    itemAttackRange,
    item: activeItem,
    raw: entry.raw,
    weaponSkillId,
    currentWeaponSkillLevel,
    explicitWeaponSkillId: hasExplicitSkillId,
    weapon: weaponSummary,
  };
}

function e99BuildEffectiveAttacker({
  character,
  context,
  attacker,
  target,
  inventory,
  equipped,
  itemDefinitions,
}) {
  const attackerEquipped = Array.isArray(attacker?.equipped)
    ? attacker.equipped
    : [];
  const explicitInventory = Array.isArray(inventory) ? inventory : [];
  const inventoryForStats = explicitInventory.length > 0
    ? explicitInventory
    : attackerEquipped.length > 0
      ? attackerEquipped
      : Array.isArray(equipped)
        ? equipped
        : [];
  let derived = null;
  try {
    derived = resolveCombatStats(
      character,
      inventoryForStats,
      itemDefinitions,
    );
  } catch {
    derived = null;
  }
  const effective = { ...attacker };
  if (
    effective.classId === undefined
    && effective.class === undefined
  ) {
    effective.classId = context.classId;
  }
  if (
    effective.level === undefined
    || effective.level === null
    || effective.level === ''
  ) {
    effective.level = context.level;
  }
  if (
    (!effective.stats || typeof effective.stats !== 'object')
    && derived?.stats
  ) {
    effective.stats = derived.stats;
  }
  const hasAttackMin = effective.rawMin !== undefined
    || effective.attackMin !== undefined
    || effective.minDamage !== undefined;
  const hasAttackMax = effective.rawMax !== undefined
    || effective.attackMax !== undefined
    || effective.maxDamage !== undefined;
  if (!hasAttackMin && derived) {
    effective.attackMin = derived.attackMin;
    effective.minDamage = derived.minDamage;
  }
  if (!hasAttackMax && derived) {
    effective.attackMax = derived.attackMax;
    effective.maxDamage = derived.maxDamage;
  }
  if (effective.model === undefined && derived) {
    effective.model = derived.model
      ?? character?.model
      ?? character?.initialState?.model
      ?? null;
  }
  if (effective.height === undefined) {
    effective.height = derived?.height
      ?? character?.height
      ?? character?.initialState?.height;
  }
  if (effective.weaponAttackRange === undefined) {
    effective.weaponAttackRange = derived?.weaponAttackRange;
  }
  if (effective.mp === undefined && effective.currentMp === undefined) {
    effective.mp = character?.mp
      ?? character?.initialState?.resources?.mp
      ?? 0;
  }
  if (effective.sp === undefined && effective.currentSp === undefined) {
    effective.sp = character?.sp
      ?? character?.initialState?.resources?.sp
      ?? 0;
  }
  return {
    attacker: effective,
    derivedCombatStats: derived,
    derivedEquipped: derived?.equipped ?? [],
  };
}

function e99CastModifiers(attacker) {
  const mpModifier = finiteNumberOr(
    attacker?.mpCostModifier
      ?? attacker?.mpCastCostModifier
      ?? attacker?.modifiers?.mpCost
      ?? attacker?.modifiers?.mp,
    0,
  );
  const spModifier = finiteNumberOr(
    attacker?.spCostModifier
      ?? attacker?.spCastCostModifier
      ?? attacker?.modifiers?.spCost
      ?? attacker?.modifiers?.sp,
    0,
  );
  const castingModifier = (
    finiteNumberOr(
      attacker?.castingModifier1
        ?? attacker?.castingTimeModifierA
        ?? attacker?.castingTimeModifier
        ?? attacker?.castTimeModifier
        ?? attacker?.castingModifier,
      0,
    )
    + finiteNumberOr(
      attacker?.castingModifier2
        ?? attacker?.castingTimeModifierB
        ?? attacker?.castingExtraModifier,
      0,
    )
  );
  return { mpModifier, spModifier, castingModifier };
}

function e99ResourceValue(attacker, key) {
  if (key === 'mp') {
    return Math.max(
      0,
      finiteNumberOr(
        attacker?.mp ?? attacker?.currentMp,
        0,
      ),
    );
  }
  return Math.max(
    0,
    finiteNumberOr(
      attacker?.sp ?? attacker?.currentSp ?? attacker?.vp,
      0,
    ),
  );
}

function resolveSkillEffect(skill) {
  const override = ART_SKILL_EFFECTS[Number(skill?.id)];
  if (!override) return null;
  return {
    ...override,
    temporary: false,
    mappingFound: true,
  };
}

function cooldownUntil(attacker, artId, skillId) {
  const source =
    attacker?.skillCooldowns
    ?? attacker?.cooldowns
    ?? attacker?.cooldownUntil
    ?? null;
  if (!source || typeof source !== 'object') {
    return {
      readyAt: 0,
      lookupKey: null,
      canonicalKey: artId,
      source: 'none',
    };
  }
  const artKey = String(artId);
  const skillKey = String(skillId);
  const hasArtKey = Object.hasOwn(source, artKey);
  const lookupKey = hasArtKey ? artKey : skillKey;
  const value = Number(source[lookupKey] ?? 0);
  return {
    readyAt: Number.isFinite(value) && value > 0 ? value : 0,
    lookupKey: Object.hasOwn(source, lookupKey) ? lookupKey : null,
    canonicalKey: artId,
    source: hasArtKey ? 'art' : (Object.hasOwn(source, skillKey) ? 'skill-adapter' : 'none'),
  };
}

export function prepareSkillCast({
  character,
  attacker,
  target = null,
  skill: skillOrId,
  learnedSkills = null,
  now = Date.now(),
  artId = null,
  inventory = [],
  itemDefinitions = null,
  equipped = null,
  activeWeaponGroup = null,
  activeWeapon = null,
} = {}) {
  const context = normalizeCharacterContext(character);
  requireObject(attacker, '施法者');
  if (!Number.isFinite(Number(now))) {
    throw new RangeError('施法时间无效');
  }
  const skill = typeof skillOrId === 'object' && skillOrId !== null
    ? (getSkill(skillOrId.id) ?? skillOrId)
    : getSkill(skillOrId);
  const requirement = skillRequirementFailure(skill, context);
  if (requirement) {
    return {
      ok: false,
      accepted: false,
      code: requirement.code,
      message: requirement.message,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const learned = normalizeLearnedSkillEntries(learnedSkills, character);
  const learnedEntry = learned.find((entry) => entry.id === Number(skill.id));
  if (!learnedEntry) {
    return {
      ok: false,
      accepted: false,
      code: 'SKILL_NOT_LEARNED',
      message: '尚未学会该技能',
      skillId: Number(skill.id),
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const runtime = getSkillRuntimeState(skill);
  const effect = resolveSkillEffect(skill);
  const artGroup = getE99WhitelistedArtGroup(Number(skill.id));
  if (!runtime.castable || !effect || !artGroup || !runtime.artIds) {
    return {
      ok: false,
      accepted: false,
      code: 'SKILL_EFFECT_UNRESOLVED',
      message: runtime.category === 'passive'
        ? '被动技能不能主动施放'
        : runtime.category === 'skill-family'
          ? '该技能系谱没有独立的主动效果映射，不能直接施放'
          : '该技能目前无法施放',
      skillId: Number(skill.id),
      skillName: skill.name,
      skillCategory: runtime.category,
      effectStatus: runtime.effectStatus,
      attributeEffectStatus: runtime.attributeEffectStatus,
      source: GAMEPLAY_RULES_SOURCE,
      diagnostics: {
        runtime,
        guessedDamageApplied: false,
        randomConsumed: 0,
      },
    };
  }
  const skillLevel = learnedEntry.level;

  const spellbook = character?.initialState?.spellbook
    ?? character?.spellbook
    ?? attacker?.spellbook
    ?? null;
  const artSelection = resolveE99ArtSelection({
    skillId: Number(skill.id),
    skillLevel,
    artId,
    spellbook,
  });
  if (!artSelection.ok) {
    const message = artSelection.code === 'ART_NOT_FOUND'
      ? 'Art 不存在或编号超出 1..60000'
      : artSelection.code === 'ART_SKILL_MISMATCH'
        ? 'Art 与当前技能不匹配'
        : artSelection.code === 'ART_NOT_SCRIBED'
          ? '该 Art 尚未抄写进角色法术书'
          : artSelection.code === 'ART_LEVEL_INCOMPATIBLE'
            ? `技能等级不足，最低需要 ${artSelection.minimumRequiredSkillLevel ?? artSelection.requiredSkillLevel ?? artGroup.minSkillValues[0]}`
            : '该 Art 效果尚未闭合，禁止猜测伤害';
    return {
      ok: false,
      accepted: false,
      code: artSelection.code,
      message,
      skillId: Number(skill.id),
      skillName: skill.name,
      skillLevel,
      requestedArtId: artSelection.requestedArtId ?? null,
      artSelection,
      effectStatus: artSelection.code === 'SKILL_EFFECT_UNRESOLVED'
        ? 'UNRESOLVED_ART_RECORD'
        : 'UNRESOLVED_ART_SELECTION',
      source: GAMEPLAY_RULES_SOURCE,
      diagnostics: {
        runtime,
        artSelection,
        guessedDamageApplied: false,
        randomConsumed: 0,
      },
    };
  }

  const actorSetup = e99BuildEffectiveAttacker({
    character,
    context,
    attacker,
    target,
    inventory,
    equipped,
    itemDefinitions,
  });
  const weaponResolution = resolveE99CastWeapon({
    attacker: actorSetup.attacker,
    inventory,
    equipped,
    derivedEquipped: actorSetup.derivedEquipped,
    itemDefinitions,
    activeWeaponGroup,
    activeWeapon,
    learnedEntries: learned,
    row: artSelection.row,
  });
  if (!weaponResolution.ok) {
    return {
      ok: false,
      accepted: false,
      code: weaponResolution.code,
      message: weaponResolution.message,
      skillId: Number(skill.id),
      skillName: skill.name,
      skillLevel,
      artId: artSelection.artId,
      weapon: weaponResolution.weapon,
      diagnostics: {
        runtime,
        artSelection,
        weapon: weaponResolution,
        guessedDamageApplied: false,
        randomConsumed: 0,
      },
      source: GAMEPLAY_RULES_SOURCE,
    };
  }

  const rangeAttacker = { ...actorSetup.attacker };
  if (
    !Object.hasOwn(attacker, 'weaponAttackRange')
    && weaponResolution.itemAttackRange !== null
  ) {
    rangeAttacker.weaponAttackRange = weaponResolution.itemAttackRange;
  }
  const combatAttacker = {
    ...rangeAttacker,
    weaponSkillId: weaponResolution.weaponSkillId,
    currentWeaponSkillLevel: weaponResolution.currentWeaponSkillLevel,
  };
  const modifiers = e99CastModifiers(combatAttacker);
  const mpCost = resolveE99CastCost(
    artSelection.row.mpCost,
    modifiers.mpModifier,
  );
  const spCost = resolveE99CastCost(
    artSelection.row.spCost,
    modifiers.spModifier,
  );
  const mpBefore = e99ResourceValue(combatAttacker, 'mp');
  const spBefore = e99ResourceValue(combatAttacker, 'sp');
  const castingTimeTicks = resolveE99CastingAdjust(
    artSelection.row.castingTime,
    modifiers.castingModifier,
  );
  const timing = resolveE99ArtTiming(
    artSelection.row,
    combatAttacker,
  );
  if (!target || typeof target !== 'object' || Array.isArray(target)) {
    return {
      ok: false,
      accepted: false,
      code: 'TARGET_REQUIRED',
      message: '攻击技能必须指定目标',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const cooldown = cooldownUntil(attacker, artSelection.artId, skill.id);
  const readyAt = cooldown.readyAt;
  if (readyAt > Number(now)) {
    return {
      ok: false,
      accepted: false,
      code: 'ON_COOLDOWN',
      message: '技能尚未冷却',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      remainingCooldownMs: readyAt - Number(now),
      cooldownMs: timing.cooldownMs,
      cooldownTicks: timing.cooldownTicks,
      cooldownKey: artSelection.artId,
      cooldownLookupKey: cooldown.lookupKey,
      cooldownSource: cooldown.source,
      nextReadyAt: readyAt,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  if (mpBefore < mpCost) {
    return {
      ok: false,
      accepted: false,
      code: 'INSUFFICIENT_MP',
      message: `法力不足，需要 ${mpCost} MP`,
      skillId: Number(skill.id),
      artId: artSelection.artId,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  if (spBefore < spCost) {
    return {
      ok: false,
      accepted: false,
      code: 'INSUFFICIENT_SP',
      message: `耐力不足，需要 ${spCost} SP`,
      skillId: Number(skill.id),
      artId: artSelection.artId,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const mpAfter = Math.max(0, mpBefore - mpCost);
  const spAfter = Math.max(0, spBefore - spCost);
  const nextReadyAt = Number(now) + timing.cooldownMs;
  const nextDowntimeAt = Number(now) + timing.downtimeMs;

  const attackerPosition = e99ActorPosition(combatAttacker);
  const targetPosition = e99ActorPosition(target);
  if (!attackerPosition || !targetPosition) {
    return {
      ok: false,
      accepted: false,
      code: 'POSITION_REQUIRED',
      message: '必须提供施法者与目标的坐标',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const explicitDistance = finiteNumberOr(
    combatAttacker.distance,
    finiteNumberOr(target.distance, null),
  );
  const distance = explicitDistance !== null
    ? Math.max(0, explicitDistance)
    : Math.hypot(
      targetPosition.x - attackerPosition.x,
      targetPosition.z - attackerPosition.z,
    );
  const rangeResolution = e99DescribeArtRange(
    rangeAttacker,
    target,
    artSelection.row.range,
  );
  if (distance > rangeResolution.rangeRaw) {
    return {
      ok: false,
      accepted: false,
      code: 'OUT_OF_RANGE',
      message: '目标超出技能施放距离',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      distance: round(distance, 3),
      distanceRaw: distance,
      range: rangeResolution.range,
      rangeRaw: rangeResolution.rangeRaw,
      rangeSource: rangeResolution.source,
      rangeDetails: rangeResolution.details,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const directionResolution = resolveE99DirectionCheck({
    attackerPosition,
    targetPosition,
    heading: e84LegacyActorHeading(combatAttacker),
    myDir: artSelection.row.myDir,
  });
  if (!directionResolution.ok) {
    return {
      ok: false,
      accepted: false,
      code: 'OUT_OF_DIRECTION',
      message: '目标不在技能允许的朝向范围内',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      direction: directionResolution,
      distance: round(distance, 3),
      range: rangeResolution.range,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }

  if (target.attackable === false || target.hostile === false) {
    return {
      ok: false,
      accepted: false,
      code: 'TARGET_NOT_HOSTILE',
      message: '该目标不可攻击',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const hpBefore = targetCurrentHp(target);
  if (hpBefore <= 0) {
    return {
      ok: false,
      accepted: false,
      code: 'TARGET_DEFEATED',
      message: '目标已经被击败',
      skillId: Number(skill.id),
      artId: artSelection.artId,
      targetHpBefore: hpBefore,
      targetHpAfter: 0,
      mpBefore,
      mpCost,
      spBefore,
      spCost,
      source: GAMEPLAY_RULES_SOURCE,
    };
  }
  const damageBase = {
    min: Number(combatAttacker.attackMin ?? combatAttacker.minDamage ?? 1),
    max: Number(combatAttacker.attackMax ?? combatAttacker.maxDamage ?? 1),
  };
  const preparedEffect = {
    ...effect,
    effectiveCooldownMs: timing.cooldownMs,
    effectiveDowntimeMs: timing.downtimeMs,
    effectiveCastingTimeTicks: castingTimeTicks,
    artifactRange: rangeResolution.range,
    artifactRangeRaw: rangeResolution.rangeRaw,
  };
  return {
    ok: true,
    accepted: true,
    kind: 'damage',
    artBacked: true,
    skill,
    effect: preparedEffect,
    target,
    attacker: combatAttacker,
    skillLevel,
    artId: artSelection.artId,
    artRow: artSelection.row,
    artSelection,
    hpBefore,
    baseRange: damageBase,
    distance: round(distance, 3),
    distanceRaw: distance,
    range: rangeResolution.range,
    rangeRaw: rangeResolution.rangeRaw,
    rangeSource: rangeResolution.source,
    rangeDetails: rangeResolution.details,
    direction: directionResolution,
    weapon: weaponResolution.weapon,
    weaponSkillId: weaponResolution.weaponSkillId,
    currentWeaponSkillLevel: weaponResolution.currentWeaponSkillLevel,
    mpBefore,
    mpCost,
    mpAfter,
    spBefore,
    spCost,
    spAfter,
    spDebited: false,
    castingTimeTicks,
    castingTimeMs: castingTimeTicks * E99_ART_TICK_MS,
    cooldownTicks: timing.cooldownTicks,
    cooldownMs: timing.cooldownMs,
    downtimeTicks: timing.downtimeTicks,
    downtimeMs: timing.downtimeMs,
    cooldownKey: artSelection.artId,
    cooldownLookupKey: cooldown.lookupKey,
    cooldownSource: cooldown.source,
    nextReadyAt,
    nextDowntimeAt,
    source: GAMEPLAY_RULES_SOURCE,
    skillRuntimeSource: E99_SKILL_RUNTIME_SOURCE,
    diagnostics: {
      temporaryEffectMapping: false,
      mappingFound: true,
      evidenceLevel: 'A/B',
      artSelection,
      weapon: weaponResolution.weapon,
      modifiers,
      castingTimeBase: artSelection.row.castingTime,
      timing,
      cooldown,
      range: rangeResolution,
      direction: directionResolution,
      recordLength: E99_ART_RECORD_LENGTH,
      archiveRawSha256: E99_SKILL_ART_IDENTITY.raw.sha256,
      spDebited: false,
      randomConsumed: 0,
    },
  };
}

function e99NormalizeRollSourceOption(source, label) {
  if (source === undefined || source === null) return null;
  let read;
  if (typeof source === 'number') {
    let available = true;
    read = () => {
      if (!available) return undefined;
      available = false;
      return source;
    };
  } else if (typeof source === 'function') {
    read = () => source();
  } else if (typeof source.next === 'function') {
    read = () => source.next();
  } else if (Array.isArray(source)) {
    const values = [...source];
    read = () => values.shift();
  } else {
    throw new RangeError(`${label}必须是函数、数组或带 next() 的流`);
  }
  return () => {
    const value = Number(read());
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      throw new RangeError(`${label}必须返回 1..100 的整数`);
    }
    return value;
  };
}

function e99NormalizeExplicitArtRoll(value, label) {
  const roll = Number(value);
  if (!Number.isInteger(roll) || roll < 1 || roll > 100) {
    throw new RangeError(`${label}必须是 1..100 的整数`);
  }
  return roll;
}

function e99BuildCastOutcome(prepared, adapter, outcome) {
  const rolledDamage = Math.max(0, finiteNumberOr(outcome.rolledDamage, 0));
  const damage = Math.max(0, finiteNumberOr(outcome.damage, 0));
  const hit = outcome.hit === true;
  const critical = outcome.critical === true;
  const targetHpBefore = prepared.hpBefore;
  const targetHpAfter = Math.max(0, targetHpBefore - damage);
  const currentAc = adapter.adapterTarget.armor;
  const defenseFactor = Math.fround(
    Math.pow(0.013 * currentAc + 1.0, 0.225)
      * ((currentAc + 1000) / E84_F32_ARMOR_DENOMINATOR),
  );
  const extraMitigation = adapter.extraMitigation;
  const resistanceFactor = extraMitigation === 0
    ? 1
    : Math.fround(100 / (Math.max(extraMitigation, -99) + 100));
  const counters = outcome.counters ?? {};
  const number1To100Consumed = counters.number1To100Consumed ?? 0;
  const externalNumberConsumed = counters.externalNumberConsumed ?? 0;
  const totalNumberConsumed = number1To100Consumed + externalNumberConsumed;
  const direct = outcome.direct ?? null;
  const reason = hit
    ? (critical ? 0x0f : 0)
    : finiteNumberOr(outcome.reason, 1);
  const criticalRoll = outcome.criticalRoll ?? null;
  const criticalThreshold = outcome.criticalThreshold ?? null;
  return {
    ok: true,
    accepted: true,
    kind: 'damage',
    artBacked: true,
    hit,
    stage: outcome.stage,
    reason,
    code: outcome.code ?? null,
    skillId: Number(prepared.skill.id),
    skillName: prepared.skill.name,
    skillLevel: prepared.skillLevel,
    artId: prepared.artId,
    damage,
    rolledDamage,
    rawDamage: direct?.rawDamage ?? 0,
    preDefenseDamage: direct?.rawDamage ?? 0,
    evaluatedDamage: outcome.evaluatedDamage ?? 0,
    damageRoll: direct?.damageRoll ?? null,
    artDamageRoll: direct?.damageRoll ?? null,
    randomRoll: direct?.damageRoll ?? null,
    critical,
    criticalRoll,
    critRoll: criticalRoll,
    criticalThreshold,
    critRateE80: adapter.critRateE80,
    critAdjust: adapter.critAdjust,
    targetHpBefore,
    targetHpAfter,
    defeated: targetHpAfter <= 0,
    currentAC: currentAc,
    defenseFactor: round(defenseFactor, 6),
    armorReduction: round(clamp(1 - 1 / defenseFactor, 0, 1), 4),
    resistValue: prepared.target?.extraMitigation !== undefined
      ? extraMitigation
      : adapter.rawResistValue,
    resistanceFactor: round(resistanceFactor, 6),
    meleeDamageAdjust: outcome.balance ?? adapter.resolvedBalanceOverride,
    siegeMultiplier: outcome.siegeMultiplier ?? 1,
    distance: prepared.distance,
    distanceRaw: prepared.distanceRaw,
    range: prepared.range,
    rangeRaw: prepared.rangeRaw,
    rangeSource: prepared.rangeSource,
    rangeDetails: prepared.rangeDetails,
    direction: prepared.direction,
    weapon: prepared.weapon,
    weaponSkillId: prepared.weaponSkillId,
    currentWeaponSkillLevel: prepared.currentWeaponSkillLevel,
    mpBefore: prepared.mpBefore,
    mpCost: prepared.mpCost,
    mpAfter: prepared.mpAfter,
    spBefore: prepared.spBefore,
    spCost: prepared.spCost,
    spAfter: prepared.spAfter,
    spDebited: false,
    castingTimeTicks: prepared.castingTimeTicks,
    castingTimeMs: prepared.castingTimeMs,
    cooldownTicks: prepared.cooldownTicks,
    cooldownMs: prepared.cooldownMs,
    downtimeTicks: prepared.downtimeTicks,
    downtimeMs: prepared.downtimeMs,
    nextReadyAt: prepared.nextReadyAt,
    nextDowntimeAt: prepared.nextDowntimeAt,
    blur: outcome.blur ?? null,
    blurRoll: outcome.blur?.roll ?? null,
    miss: outcome.miss ?? null,
    missRoll: outcome.miss?.roll ?? null,
    protect: outcome.protect ?? null,
    protectRolls: outcome.protect?.rolls ?? [],
    numberConsumed: totalNumberConsumed,
    number1_100Consumed: number1To100Consumed,
    onesConsumed: number1To100Consumed,
    externalNumberConsumed,
    defenseMetadata: {
      stage: 'magic_full_resist',
      branch: 'style-2-weapon',
      style: prepared.artRow.style,
      vsResist: prepared.artRow.vsResist,
      successRate: prepared.artRow.successRate,
    },
    e84: {
      stage: outcome.stage,
      reason,
      critical,
      critRoll: criticalRoll,
      criticalThreshold,
      rawDamageRoll: direct?.damageRoll ?? null,
      rawDamage: direct?.rawDamage ?? 0,
      evaluatedDamage: outcome.evaluatedDamage ?? 0,
      damage,
      blur: outcome.blur ?? null,
      miss: outcome.miss ?? null,
      protect: outcome.protect ?? null,
      numberConsumed: totalNumberConsumed,
      onesConsumed: number1To100Consumed,
      defectMode: outcome.defectMode,
    },
    source: GAMEPLAY_RULES_SOURCE,
    skillRuntimeSource: E99_SKILL_RUNTIME_SOURCE,
    combatRuleSource: E84_MAINHAND_SOURCE,
    diagnostics: {
      temporaryEffectMapping: false,
      mappingFound: true,
      effectKind: 'damage',
      effectId: 31,
      evidenceLevel: 'A/B',
      artId: prepared.artId,
      skillLevel: prepared.skillLevel,
      effectFixedValue: direct?.effectFixedValue ?? null,
      directDamage: direct,
      weaponSkillExplicit: prepared.diagnostics?.weapon
        ? prepared.diagnostics.weapon.explicitWeaponSkillId === true
        : false,
      defectMode: outcome.defectMode,
      spDebited: false,
      randomOrder: [
        'blur(number1_100)',
        'miss(number1_100)',
        'protect(number1_100)',
        'critical(number external)',
        'direct_raw(number1_100)',
      ],
    },
  };
}

export function resolvePreparedSkillCast(
  prepared,
  {
    random = null,
    combatRandom = null,
    number1_100 = null,
    ones = null,
    criticalRoll = null,
    critRoll = null,
    artDamageRoll = null,
    rawDamageRoll = null,
    damageRoll = null,
    attackableObjectResult = 0,
    balanceOverride = null,
    tables = E84_MAINHAND_TABLES,
    defectMode = E84_DEFECT_MODE_ORIGINAL,
  } = {},
) {
  if (!prepared || prepared.ok !== true) return prepared;
  if (!prepared.artBacked || prepared.kind !== 'damage') {
    return {
      ...prepared,
      ok: false,
      accepted: false,
      hit: false,
      damage: 0,
      code: 'SKILL_EFFECT_UNRESOLVED',
      message: '该技能运行时路径尚未闭合',
      source: GAMEPLAY_RULES_SOURCE,
      diagnostics: {
        ...(prepared.diagnostics ?? {}),
        guessedDamageApplied: false,
        randomConsumed: 0,
      },
    };
  }
  const mode = e84ResolveDefectMode(defectMode);
  const randomSource = random
    ?? prepared.attacker?.random
    ?? Math.random;
  const adapterInput = {
    ...prepared.attacker,
    currentWeaponSkillLevel: prepared.currentWeaponSkillLevel,
    weaponSkillId: prepared.weaponSkillId,
  };
  const adapter = e84BuildPrimaryAdapters({
    attacker: adapterInput,
    target: prepared.target,
    attackableObjectResult,
    balanceOverride,
  });
  if (adapter.weaponSkillId === 0) {
    return e99BuildCastOutcome(prepared, adapter, {
      stage: 'weapon_skill',
      reason: 1,
      code: 'E84_WEAPON_SKILL_ZERO',
      hit: false,
      defectMode: mode,
      counters: {
        number1To100Consumed: 0,
        externalNumberConsumed: 0,
      },
    });
  }

  const explicitOnes = number1_100
    ?? ones
    ?? combatRandom?.number1_100
    ?? combatRandom?.ones;
  let nextOne;
  if (explicitOnes !== undefined && explicitOnes !== null) {
    nextOne = e99NormalizeRollSourceOption(
      explicitOnes,
      'E99 number1_100',
    );
  } else {
    const stream = e84SharedNumber1To100Stream(randomSource);
    nextOne = () => stream.next();
  }
  const counters = {
    number1To100Consumed: 0,
    externalNumberConsumed: 0,
  };
  const consumeOne = () => {
    const value = nextOne();
    counters.number1To100Consumed += 1;
    return value;
  };
  const targetFlags = adapter.adapterTarget.flags;
  const skillLevelForDefense = adapter.currentWeaponSkillLevel;
  const successRate = prepared.artRow.successRate;

  let blur = null;
  if (
    (targetFlags & E99_DEFENSE_FLAG_BLUR_MASK) === 0
    && adapter.adapterTarget.blurPoints > 0
  ) {
    blur = resolveE84DefenderBlur(
      adapter.adapterAttacker,
      adapter.adapterTarget,
      consumeOne(),
      { tables },
    );
    if (blur.code !== 0) {
      return e99BuildCastOutcome(prepared, adapter, {
        stage: 'blur',
        reason: blur.code,
        code: 'E84_BLUR',
        hit: false,
        blur,
        defectMode: mode,
        counters,
      });
    }
  }

  const miss = resolveE84AttackerMiss(
    adapter.adapterAttacker,
    adapter.adapterTarget,
    skillLevelForDefense,
    successRate,
    consumeOne(),
    { tables },
  );
  if (miss.missed) {
    return e99BuildCastOutcome(prepared, adapter, {
      stage: 'miss',
      reason: 1,
      code: 'ATTACK_MISSED',
      hit: false,
      blur,
      miss,
      defectMode: mode,
      counters,
    });
  }

  let protect = null;
  if ((targetFlags & E99_DEFENSE_FLAG_PROTECT_MASK) === 0) {
    protect = resolveE84DefenderProtectVsAttacker(
      adapter.adapterAttacker,
      adapter.adapterTarget,
      skillLevelForDefense,
      successRate,
      consumeOne,
      { tables, defectMode: mode },
    );
    if (protect.code !== 0) {
      const protectCode = protect.code === 2
        ? 'E84_PARRY'
        : protect.code === 3
          ? 'E84_EVADE'
          : 'E84_BLOCK';
      return e99BuildCastOutcome(prepared, adapter, {
        stage: 'protect',
        reason: protect.code,
        code: protectCode,
        hit: false,
        blur,
        miss,
        protect,
        defectMode: mode,
        counters,
      });
    }
  }

  const explicitCritical = criticalRoll
    ?? critRoll
    ?? combatRandom?.criticalRoll
    ?? combatRandom?.critRoll;
  let resolvedCriticalRoll;
  if (explicitCritical !== undefined && explicitCritical !== null) {
    resolvedCriticalRoll = e99NormalizeExplicitArtRoll(
      explicitCritical,
      'E99 暴击 roll',
    );
  } else {
    const readExternal = e84NormalizeExternalNumberSource(randomSource);
    resolvedCriticalRoll = e84NumberRoll(1, 100, readExternal());
    counters.externalNumberConsumed += 1;
  }
  const criticalThreshold = adapter.critRateE80 + 5;
  const critical = resolvedCriticalRoll <= criticalThreshold;

  const explicitDamageRoll = artDamageRoll
    ?? damageRoll
    ?? rawDamageRoll
    ?? combatRandom?.artDamageRoll
    ?? combatRandom?.damageRoll;
  const resolvedDamageRoll = explicitDamageRoll !== undefined
    && explicitDamageRoll !== null
    ? e99NormalizeExplicitArtRoll(
      explicitDamageRoll,
      'E99 Art 直伤 roll',
    )
    : consumeOne();
  const direct = resolveE99DirectDamage({
    row: prepared.artRow,
    skillLevel: prepared.skillLevel,
    rawMin: adapter.adapterAttacker.rawMin,
    rawMax: adapter.adapterAttacker.rawMax,
    damageRoll: resolvedDamageRoll,
  });
  const evaluatedUnfloored = resolveE84FinalMeleeDamage(
    adapter.adapterAttacker,
    adapter.adapterTarget,
    direct.rawDamage,
    critical,
    {
      tables,
      balanceOverride: adapter.resolvedBalanceOverride,
    },
  );
  const evaluatedDamage = Math.max(0, evaluatedUnfloored);
  const siegeMultiplier = resolveE84SiegeAdjust(
    adapter.adapterAttacker,
    attackableObjectResult,
    1,
  );
  const rolledDamage = Math.trunc(
    Math.fround(evaluatedDamage) * Math.fround(siegeMultiplier),
  );
  if (rolledDamage < 1) {
    return e99BuildCastOutcome(prepared, adapter, {
      stage: 'damage',
      reason: 1,
      code: 'E84_DAMAGE_REDUCED_TO_ZERO',
      hit: false,
      critical,
      criticalRoll: resolvedCriticalRoll,
      criticalThreshold,
      direct,
      evaluatedDamage,
      siegeMultiplier,
      blur,
      miss,
      protect,
      defectMode: mode,
      counters,
    });
  }
  const appliedDamage = Math.min(
    Math.trunc(prepared.hpBefore),
    rolledDamage,
  );
  return e99BuildCastOutcome(prepared, adapter, {
    stage: 'hit',
    reason: critical ? 0x0f : 0,
    hit: true,
    critical,
    criticalRoll: resolvedCriticalRoll,
    criticalThreshold,
    direct,
    damage: appliedDamage,
    rolledDamage,
    evaluatedDamage,
    siegeMultiplier,
    blur,
    miss,
    protect,
    defectMode: mode,
    counters,
  });
}

export function castSkill({
  random = null,
  combatRandom = null,
  number1_100 = null,
  ones = null,
  criticalRoll = null,
  critRoll = null,
  artDamageRoll = null,
  rawDamageRoll = null,
  damageRoll = null,
  attackableObjectResult = 0,
  balanceOverride = null,
  tables = E84_MAINHAND_TABLES,
  defectMode = E84_DEFECT_MODE_ORIGINAL,
  ...options
} = {}) {
  const prepared = prepareSkillCast(options);
  return resolvePreparedSkillCast(prepared, {
    random: random ?? options.attacker?.random ?? Math.random,
    combatRandom,
    number1_100,
    ones,
    criticalRoll,
    critRoll,
    artDamageRoll,
    rawDamageRoll,
    damageRoll,
    attackableObjectResult,
    balanceOverride,
    tables,
    defectMode,
  });
}

export function splitExperienceReward({
  totalXp = 0,
  skillExpPortion = DEFAULT_SKILL_EXP_PORTION,
} = {}) {
  const normalizedTotalXp = Math.max(
    0,
    Math.trunc(finiteNumberOr(totalXp, 0)),
  );
  const normalizedSkillExpPortion = clamp(
    Math.trunc(finiteNumberOr(skillExpPortion, DEFAULT_SKILL_EXP_PORTION)),
    0,
    100,
  );
  const portionProduct32 = Math.imul(
    normalizedSkillExpPortion,
    normalizedTotalXp,
  );
  const skillXp = Math.trunc(
    portionProduct32 * E83_SKILL_PORTION_RATE_F32
      + E83_SKILL_PORTION_HALF,
  );
  const xp = normalizedTotalXp - skillXp;
  return {
    totalXp: normalizedTotalXp,
    xp,
    levelXp: xp,
    skillXp,
    skillExpPortion: normalizedSkillExpPortion,
  };
}

function e83NpcGiveExperience(level, expMod) {
  const growth = Math.pow(
    EXP_GROWTH_PER_LEVEL * (level - 1) + 1,
    EXP_GROWTH_EXPONENT,
  );
  return Math.max(
    0,
    Math.trunc(
      growth
      * PLAYER_PROPER_EXP_BASE
      * expMod
      * E83_NPC_EXP_PERCENT_SCALE,
    ),
  );
}

function e83PlayerProperExperience(level) {
  const growth = Math.pow(
    EXP_GROWTH_PER_LEVEL * (level - 1) + 1,
    EXP_GROWTH_EXPONENT,
  );
  return Math.max(
    0,
    Math.trunc(growth * PLAYER_PROPER_EXP_BASE),
  );
}

function e83CorrectSingleKillExperience(rawXp, properXp) {
  if (rawXp <= properXp) {
    return {
      correctedXp: rawXp,
      experienceCorrection:
        rawXp < properXp ? 'raw-below-proper' : 'none',
    };
  }
  const highXp = Math.trunc(E83_SINGLE_HIGH_MULTIPLIER_F32 * properXp);
  const lowXp = properXp + Math.trunc(
    E83_SINGLE_LOW_MULTIPLIER_F32 * (rawXp - properXp),
  );
  const cutoffXp = Math.trunc(E83_SINGLE_CUTOFF_MULTIPLIER_F32 * properXp);
  if (rawXp >= cutoffXp) {
    return {
      correctedXp: highXp,
      experienceCorrection: 'capped-1.2x-proper',
    };
  }
  return {
    correctedXp: lowXp,
    experienceCorrection: 'half-excess-over-proper',
  };
}

export function experienceProgress({
  level = 1,
  xp = 0,
  xpTable = GAYAX_CONTENT.levelTables.expGuideline,
} = {}) {
  const safeLevel = Math.max(1, Math.trunc(finiteNumberOr(level, 1)));
  const safeXp = Math.max(0, Math.trunc(finiteNumberOr(xp, 0)));
  const table = Array.isArray(xpTable) ? xpTable : [];
  const maxTableLevel = table.reduce(
    (maximum, row) => Math.max(maximum, Math.trunc(Number(row?.level) || 0)),
    0,
  );
  const effectiveMaxLevel = maxTableLevel > 0
    ? Math.min(PLAYER_MAX_LEVEL, maxTableLevel)
    : PLAYER_MAX_LEVEL;
  if (safeLevel >= effectiveMaxLevel) {
    return {
      level: safeLevel,
      xp: safeXp,
      xpInLevel: 0,
      xpRequired: 0,
      xpRemaining: 0,
      xpPercent: 100,
      levelCapReached: true,
      effectiveMaxLevel,
      source: 'imports/gayax-content.json:levelTables.expGuideline',
    };
  }
  const row = findLevelRow(table, safeLevel);
  const required = xpRequiredFor(row, null);
  if (required === null || required <= 0) {
    return {
      level: safeLevel,
      xp: safeXp,
      xpInLevel: safeXp,
      xpRequired: 0,
      xpRemaining: 0,
      xpPercent: 0,
      levelCapReached: false,
      effectiveMaxLevel,
      source: 'imports/gayax-content.json:levelTables.expGuideline',
      dataAvailable: false,
    };
  }
  return {
    level: safeLevel,
    xp: safeXp,
    xpInLevel: safeXp,
    xpRequired: required,
    xpRemaining: Math.max(0, required - safeXp),
    xpPercent: round(clamp((safeXp / required) * 100, 0, 100), 2),
    levelCapReached: false,
    effectiveMaxLevel,
    source: 'imports/gayax-content.json:levelTables.expGuideline',
  };
}

export function normalizeSkillExpTable(
  skillTable = GAYAX_LEGACY_PROGRESSION_TABLES.skillDef,
) {
  return (Array.isArray(skillTable) ? skillTable : [])
    .map((row) => {
      const level = Math.trunc(Number(row?.level));
      const point = Number(row?.point);
      const sum = Math.trunc(Number(row?.sum));
      if (
        !Number.isSafeInteger(level)
        || level < 0
        || level > SKILL_EXP_MAX_LEVEL
        || !Number.isSafeInteger(point)
        || !Number.isSafeInteger(sum)
        || sum < 0
      ) {
        return null;
      }
      return {
        level,
        point: point >>> 0,
        sum,
      };
    })
    .filter(Boolean)
    .sort((left, right) => left.level - right.level);
}

export function getLoadedSkillRequirements(
  skillTable = GAYAX_LEGACY_PROGRESSION_TABLES.skillDef,
) {
  const rowsByLevel = new Map(
    normalizeSkillExpTable(skillTable)
      .map((row) => [row.level, row.point]),
  );
  const requirements = [];
  for (let level = 1; level <= SKILL_EXP_MAX_LEVEL; level += 1) {
    if (!rowsByLevel.has(level)) {
      throw new RangeError(`skill_exp 缺少等级 ${level} 的需求行`);
    }
    requirements.push(rowsByLevel.get(level));
  }
  return requirements;
}

export const SKILL_EXP_REQUIREMENT_TABLE = Object.freeze(
  getLoadedSkillRequirements(),
);

function normalizeLoadedSkillRequirements(loadedRequirements) {
  if (
    !Array.isArray(loadedRequirements)
    || loadedRequirements.length !== SKILL_EXP_MAX_LEVEL
  ) {
    throw new RangeError(
      `loadedRequirements 必须包含 ${SKILL_EXP_MAX_LEVEL} 行`,
    );
  }
  return loadedRequirements.map((value, index) => {
    const requirement = Number(value);
    if (!Number.isSafeInteger(requirement)) {
      throw new RangeError(`loadedRequirements[${index}] 必须是整数`);
    }
    return requirement >>> 0;
  });
}

export function resolveSkillRequirement({
  totalSkillLevel,
  loadedRequirements = SKILL_EXP_REQUIREMENT_TABLE,
} = {}) {
  if (!Number.isInteger(totalSkillLevel)) {
    throw new RangeError('totalSkillLevel 必须是整数');
  }
  const requirements = loadedRequirements === SKILL_EXP_REQUIREMENT_TABLE
    ? loadedRequirements
    : normalizeLoadedSkillRequirements(loadedRequirements);
  const rowNumber = clamp(
    totalSkillLevel + 1,
    1,
    SKILL_EXP_MAX_LEVEL,
  );
  return {
    totalSkillLevel,
    rowNumber,
    requirement: requirements[rowNumber - 1],
  };
}

function defaultSkillRequirementForLevel(totalSkillLevel) {
  return resolveSkillRequirement({ totalSkillLevel }).requirement;
}

export function applySkillExperience(
  state,
  amount,
  requirementForLevel = defaultSkillRequirementForLevel,
) {
  requireObject(state, '技能经验状态');
  for (const field of [
    'totalSkillLevel',
    'availableSkillPoints',
    'skillExp',
    'reqSkillExp',
  ]) {
    if (!Number.isInteger(state[field])) {
      throw new RangeError(`${field} 必须是整数`);
    }
  }
  if (!Number.isInteger(amount)) {
    throw new RangeError('amount 必须是整数');
  }
  if (typeof requirementForLevel !== 'function') {
    throw new RangeError('requirementForLevel 必须是函数');
  }
  const requirementAt = (level) => {
    const requirement = requirementForLevel(level);
    if (!Number.isInteger(requirement) || requirement < 0) {
      throw new RangeError(`requirement(${level}) 必须是非负整数`);
    }
    return requirement;
  };
  if (state.totalSkillLevel > SKILL_EXP_MAX_LEVEL - 1) {
    return {
      ...state,
      skillExp: 0,
      reqSkillExp: 0,
    };
  }
  if (state.skillExp + amount < state.reqSkillExp) {
    return {
      ...state,
      skillExp: state.skillExp + amount,
    };
  }
  let remaining = amount;
  let currentSkillExp = state.skillExp;
  let totalSkillLevel = state.totalSkillLevel;
  let availableSkillPoints = state.availableSkillPoints;
  let reqSkillExp = state.reqSkillExp;
  let experience = 0;
  while (totalSkillLevel <= SKILL_EXP_MAX_LEVEL - 1) {
    const needed = reqSkillExp - currentSkillExp;
    remaining -= needed;
    totalSkillLevel += 1;
    availableSkillPoints += 1;
    currentSkillExp = 0;
    experience = 0;
    reqSkillExp = requirementAt(totalSkillLevel);
    if (remaining < reqSkillExp) {
      experience = remaining;
      remaining = 0;
      break;
    }
  }
  if (totalSkillLevel > SKILL_EXP_MAX_LEVEL - 1) {
    return {
      ...state,
      totalSkillLevel: SKILL_EXP_MAX_LEVEL,
      availableSkillPoints,
      skillExp: 0,
      reqSkillExp: 0,
      overflowDiscarded: remaining + experience,
    };
  }
  return {
    ...state,
    totalSkillLevel,
    availableSkillPoints,
    skillExp: experience,
    reqSkillExp,
    overflowDiscarded: 0,
  };
}

export function skillExperienceProgress({
  skillXp = 0,
  skillTable = GAYAX_LEGACY_PROGRESSION_TABLES.skillDef,
} = {}) {
  const safeTotal = Math.max(
    0,
    Math.trunc(finiteNumberOr(skillXp, 0)),
  );
  const rows = normalizeSkillExpTable(skillTable)
    .filter((row) => row.level >= 1 && row.point > 0);
  if (rows.length === 0) {
    const fallbackRequired = 21;
    return {
      skillXp: safeTotal,
      skillLevel: 1,
      skillLevelCap: 1,
      totalSkillLevel: 0,
      skillExp: safeTotal,
      skillXpInLevel: safeTotal,
      skillXpRequired: fallbackRequired,
      skillXpTotalRequired: fallbackRequired,
      skillXpRemaining: Math.max(0, fallbackRequired - safeTotal),
      skillXpPercent: round(
        clamp((safeTotal / fallbackRequired) * 100, 0, 100),
        2,
      ),
      skillLevelCapReached: false,
      derivedMastery: true,
      source: 'character-init-default-required_skillexp',
    };
  }
  let currentRow = rows[0];
  for (const row of rows) {
    if (row.sum <= safeTotal) {
      currentRow = row;
    } else {
      break;
    }
  }
  const targetTotal = currentRow.sum + currentRow.point;
  const levelCapReached = safeTotal >= targetTotal;
  if (levelCapReached) {
    return {
      skillXp: safeTotal,
      skillLevel: currentRow.level,
      skillLevelCap: rows.at(-1).level,
      totalSkillLevel: Math.max(0, currentRow.level - 1),
      skillExp: 0,
      skillXpInLevel: 0,
      skillXpRequired: 0,
      skillXpTotalRequired: targetTotal,
      skillXpRemaining: 0,
      skillXpPercent: 100,
      skillLevelCapReached: currentRow.level >= rows.at(-1).level,
      derivedMastery: true,
      source: 'derived:imports/gayax-content.json:legacyProgressionTables.skillDef',
    };
  }
  const inLevel = safeTotal - currentRow.sum;
  return {
    skillXp: safeTotal,
    skillLevel: currentRow.level,
    skillLevelCap: rows.at(-1).level,
    totalSkillLevel: Math.max(0, currentRow.level - 1),
    skillExp: inLevel,
    skillXpInLevel: inLevel,
    skillXpRequired: currentRow.point,
    skillXpTotalRequired: targetTotal,
    skillXpRemaining: Math.max(0, currentRow.point - inLevel),
    skillXpPercent: round(
      clamp((inLevel / currentRow.point) * 100, 0, 100),
      2,
    ),
    skillLevelCapReached: false,
    derivedMastery: true,
    source: 'derived:imports/gayax-content.json:legacyProgressionTables.skillDef',
  };
}

export function resolveKillRewards({
  mob: mobOrId,
  playerLevel = 1,
  random = Math.random,
  mobLevel = null,
  expMultiply = DEFAULT_EXP_MULTIPLY,
  campExpMod = null,
  zoneExpMod = 0,
  skillExpPortion = DEFAULT_SKILL_EXP_PORTION,
  experiencePenaltyActive = false,
} = {}) {
  const mob = typeof mobOrId === 'object' && mobOrId !== null
    ? mobOrId
    : getMob(mobOrId);
  if (!mob) {
    throw new RangeError(`未知 Mob: ${mobOrId}`);
  }
  if (typeof random !== 'function') {
    throw new RangeError('随机源必须是函数');
  }
  const normalizedPlayerLevel = Math.max(
    1,
    Math.trunc(Number(playerLevel) || 1),
  );
  const minLevel = Math.max(
    1,
    Math.round(
      Number(
        mobLevel
        ?? mob.selectedLevel
        ?? mob.level?.min
        ?? mob.level,
      ) || 1,
    ),
  );
  const expMod = Number(mob.expMod);
  const safeExpMod = Number.isFinite(expMod) ? Math.max(0, expMod) : 0;
  const rawXp = e83NpcGiveExperience(minLevel, safeExpMod);
  const properXp = e83PlayerProperExperience(normalizedPlayerLevel);
  const correction = e83CorrectSingleKillExperience(rawXp, properXp);
  let correctedXp = correction.correctedXp;
  const experienceCorrection = correction.experienceCorrection;
  if (experiencePenaltyActive) {
    correctedXp = Math.trunc(E83_PENALTY_MULTIPLIER_F32 * correctedXp);
  }
  const normalizedExpMultiply = Math.max(
    0,
    finiteNumberOr(expMultiply, DEFAULT_EXP_MULTIPLY),
  );
  const multipliedXp = Math.max(
    0,
    Math.trunc(
      correctedXp * normalizedExpMultiply * E83_PERCENT_SCALE_F32,
    ),
  );
  const baseXp = normalizedPlayerLevel <= LOW_LEVEL_EXP_BONUS_CAP
    ? multipliedXp * LOW_LEVEL_EXP_MULTIPLIER
    : multipliedXp;
  const normalizedCampExpMod = Math.max(
    0,
    finiteNumberOr(
      campExpMod ?? mob.campExpMod,
      0,
    ),
  );
  const normalizedZoneExpMod = Math.max(
    0,
    finiteNumberOr(zoneExpMod, 0),
  );
  const campBonusXp = normalizedCampExpMod > 0
    ? Math.trunc(
        normalizedCampExpMod * baseXp * E83_PERCENT_SCALE_F32,
      )
    : 0;
  const zoneBonusXp = normalizedZoneExpMod > 0
    ? Math.trunc(
        normalizedZoneExpMod * baseXp * E83_PERCENT_SCALE_F32,
      )
    : 0;
  const totalXp = Math.max(0, baseXp + campBonusXp + zoneBonusXp);
  const split = splitExperienceReward({
    totalXp,
    skillExpPortion,
  });
  const { xp, skillXp } = split;
  const normalizedSkillExpPortion = split.skillExpPortion;
  const rawMoney = Number(mob.money);
  const gold = Number.isFinite(rawMoney) ? Math.max(0, Math.round(rawMoney)) : 0;
  const drops = [];
  const skippedDrops = [];
  for (const drop of Array.isArray(mob.drops) ? mob.drops : []) {
    const itemId = Number(drop.itemId);
    const probability = Number(drop.probability);
    if (!Number.isSafeInteger(itemId) || itemId < 1 || !getItem(itemId)) {
      skippedDrops.push({
        ...drop,
        reason: 'UNKNOWN_ITEM',
      });
      continue;
    }
    if (!Number.isFinite(probability) || probability <= 0) {
      skippedDrops.push({
        ...drop,
        reason: 'INVALID_PROBABILITY',
      });
      continue;
    }
    const normalizedProbability = clamp(probability, 0, 100);
    const roll = unitRandom(random);
    if (
      normalizedProbability >= 100
      || roll < normalizedProbability / 100
    ) {
      drops.push({
        itemId,
        itemKey: String(itemId),
        quantity: 1,
        dropSlot: Number.isSafeInteger(Number(drop.slot)) ? Number(drop.slot) : null,
        probability: normalizedProbability,
        roll: round(roll, 6),
      });
    }
  }
  return {
    ok: true,
    mobId: Number(mob.id),
    mobName: mob.name,
    playerLevel: normalizedPlayerLevel,
    xp,
    levelXp: xp,
    skillXp,
    totalXp,
    baseXp,
    rawXp,
    properXp,
    correctedXp,
    campBonusXp,
    zoneBonusXp,
    gold,
    drops,
    skippedDrops,
    source: GAMEPLAY_RULES_SOURCE,
    diagnostics: {
      mobLevel: minLevel,
      mobMinLevel: minLevel,
      expMod: safeExpMod,
      rawXp,
      properXp,
      correctedXp,
      experienceCorrection,
      experiencePenaltyActive: Boolean(experiencePenaltyActive),
      expMultiply: normalizedExpMultiply,
      lowLevelBonusApplied:
        normalizedPlayerLevel <= LOW_LEVEL_EXP_BONUS_CAP,
      campExpMod: normalizedCampExpMod,
      zoneExpMod: normalizedZoneExpMod,
      skillExpPortion: normalizedSkillExpPortion,
      experienceFormula:
        'npc_give_experience -> player_proper_experience -> calc_exp_in_condition_single -> spawn_get_level_skill_experience_single',
      growthFormulaPrecision:
        'x87 RC=3 truncation with f64 npc/proper curve constants and explicit f32 stores',
      campExpModSemantics: 'web-replica-temporary-field',
      dropProbabilityInterpretation:
        'percentage in [0,100]; each slot rolled independently',
      originalDropFormulaKnown: false,
      originalKillExperienceFormulaKnown: true,
      originalSingleKillExperienceSliceImplemented: true,
      originalPartyAndWarExperienceImplemented: false,
    },
  };
}

function findLevelRow(table, level) {
  if (!Array.isArray(table)) return null;
  return table.find((row) => Number(row?.level) === Number(level)) ?? null;
}

function xpRequiredFor(row, fallback = 0) {
  if (!row) return fallback;
  const value = Number(row.levelup_exp ?? row.xp ?? row.requiredXp);
  return Number.isFinite(value) && value > 0 ? Math.trunc(value) : null;
}

function resourceValueForRow(row, classRef, keys) {
  for (const key of keys) {
    const value = Number(row?.[key]);
    if (Number.isFinite(value)) return Math.round(value);
  }
  return null;
}

function recomputeResourcesAtLevel(character, level, combatStats, tables) {
  const classKeys = [combatStats.legacyClassKey, combatStats.classKey].filter(Boolean);
  try {
    const computed = computeResourcePool({
      level,
      classId: combatStats.classId,
      raceRow: combatStats.stats,
      hpRows: tables.hp,
      mpRows: tables.mp,
      spRows: tables.sp,
      statBonusRows: GAYAX_CHARACTER_INIT.tables.statBonus,
      skillBonusRows: GAYAX_CHARACTER_INIT.tables.skillBonus,
    });
    return {
      maxHp: Math.max(1, computed.values.hp + combatStats.flatResourceBonus.hp),
      maxMp: Math.max(0, computed.values.mp + combatStats.flatResourceBonus.mp),
      maxSp: Math.max(0, computed.values.sp + combatStats.flatResourceBonus.sp),
      factors: computed.factors,
    };
  } catch {
    const hpRow = findLevelRow(tables.hp, level);
    const mpRow = findLevelRow(tables.mp, level);
    const spRow = findLevelRow(tables.sp, level);
    const maxHp = resourceValueForRow(hpRow, { key: classKeys[0] }, classKeys);
    const maxMp = resourceValueForRow(mpRow, { key: classKeys[0] }, classKeys);
    const maxSp = resourceValueForRow(spRow, { key: classKeys[0] }, classKeys);
    if (maxHp === null || maxMp === null || maxSp === null) {
      throw new RangeError(`等级 ${level} 缺少 HP/MP/SP 成长数据`);
    }
    return {
      maxHp: Math.max(
        1,
        maxHp + (combatStats.flatResourceBonus.hp || 0),
      ),
      maxMp: Math.max(
        0,
        maxMp + (combatStats.flatResourceBonus.mp || 0),
      ),
      maxSp: Math.max(
        0,
        maxSp + (combatStats.flatResourceBonus.sp || 0),
      ),
      factors: {
        fallback: 'direct-class-column',
        level,
      },
    };
  }
}

export function applyXpAndLevels({
  character,
  xpGain,
  skillXpGain = 0,
  skillExpPortion = DEFAULT_SKILL_EXP_PORTION,
  xpTable = GAYAX_CONTENT.levelTables.expGuideline,
  skillTable = GAYAX_LEGACY_PROGRESSION_TABLES.skillDef,
  hpTable = GAYAX_CONTENT.levelTables.hp,
  mpTable = GAYAX_CONTENT.levelTables.mp,
  spTable = GAYAX_CONTENT.levelTables.sp,
  inventory = null,
  itemDefinitions = null,
} = {}) {
  requireObject(character, '角色');
  const gain = finiteInteger(xpGain, '经验增量', { min: 0 });
  const rawStartLevel = finiteInteger(
    character.level,
    '角色等级',
    { min: 1, fallback: 1 },
  );
  const startLevel = Math.min(PLAYER_MAX_LEVEL, rawStartLevel);
  const startXp = finiteInteger(character.xp, '当前经验', { min: 0, fallback: 0 });
  const safeSkillXpGain = finiteInteger(
    skillXpGain,
    '技能经验增量',
    { min: 0, fallback: 0 },
  );
  const startSkillXp = finiteInteger(
    character.skillXp ?? character.skillexp,
    '当前技能经验',
    { min: 0, fallback: 0 },
  );
  const skillXp = Math.min(
    Number.MAX_SAFE_INTEGER,
    startSkillXp + safeSkillXpGain,
  );
  const normalizedSkillExpPortion = clamp(
    finiteNumberOr(skillExpPortion, DEFAULT_SKILL_EXP_PORTION),
    0,
    100,
  );
  const skillExperience = skillExperienceProgress({
    skillXp,
    skillTable,
  });
  if (!Array.isArray(xpTable)) {
    throw new RangeError('经验表必须是行数组');
  }
  const maxTableLevel = xpTable.reduce(
    (maximum, row) => Math.max(maximum, Math.trunc(Number(row?.level) || 0)),
    0,
  );
  const maxLevel = maxTableLevel > 0
    ? Math.min(PLAYER_MAX_LEVEL, maxTableLevel)
    : PLAYER_MAX_LEVEL;
  let level = startLevel;
  let remainingXp = level >= PLAYER_MAX_LEVEL ? 0 : startXp + gain;
  let totalXpProcessed = 0;
  const levelUps = [];
  while (true) {
    if (level >= maxLevel || level >= PLAYER_MAX_LEVEL) {
      break;
    }
    const row = findLevelRow(xpTable, level);
    const required = xpRequiredFor(row, Number.POSITIVE_INFINITY);
    if (required === null || !Number.isFinite(required) || required <= 0) {
      break;
    }
    if (remainingXp < required) {
      break;
    }
    const from = level;
    remainingXp -= required;
    totalXpProcessed += required;
    level += 1;
    if (level >= PLAYER_MAX_LEVEL) {
      remainingXp = 0;
    }
    levelUps.push({
      from,
      to: level,
      xpRequired: required,
      xpSpent: required,
      xpRemainder: remainingXp,
    });
    if (level >= PLAYER_MAX_LEVEL) {
      break;
    }
  }

  const effectiveInventory =
    inventory
    ?? character.inventory
    ?? character.initialState?.inventory
    ?? [];
  const currentCombat = getCharacterCombatStats({
    character,
    inventory: effectiveInventory,
    itemDefinitions,
  });
  if (levelUps.length === 0) {
    const maxHp = Number.isFinite(Number(character.maxHp))
      ? Math.max(1, Math.round(Number(character.maxHp)))
      : currentCombat.maxHp;
    const maxMp = Number.isFinite(Number(character.maxMp))
      ? Math.max(0, Math.round(Number(character.maxMp)))
      : currentCombat.maxMp;
    const maxSp = Number.isFinite(Number(character.maxSp))
      ? Math.max(0, Math.round(Number(character.maxSp)))
      : currentCombat.maxSp;
    const hp = clamp(Math.max(0, Math.round(Number(character.hp ?? maxHp))), 0, maxHp);
    const mp = clamp(Math.max(0, Math.round(Number(character.mp ?? maxMp))), 0, maxMp);
    const sp = clamp(Math.max(0, Math.round(Number(character.sp ?? maxSp))), 0, maxSp);
    const xpProgress = experienceProgress({
      level,
      xp: remainingXp,
      xpTable,
    });
    return {
      ok: true,
      level,
      xp: remainingXp,
      xpRequired: xpProgress.xpRequired,
      xpPercent: xpProgress.xpPercent,
      xpProgress,
      xpGain: gain,
      skillXp,
      skillXpGain: safeSkillXpGain,
      skillXpPortion: normalizedSkillExpPortion,
      skillLevel: skillExperience.skillLevel,
      totalSkillLevel: skillExperience.totalSkillLevel,
      skillXpInLevel: skillExperience.skillXpInLevel,
      skillXpRequired: skillExperience.skillXpRequired,
      skillXpPercent: skillExperience.skillXpPercent,
      skillExperience,
      xpDiscardedAtCap: startLevel >= PLAYER_MAX_LEVEL
        ? startXp + gain
        : Math.max(0, startXp + gain - remainingXp),
      leveledUp: false,
      levelsGained: 0,
      levelUps: [],
      totalXpProcessed: 0,
      skillPointsAwarded: 0,
      resources: { hp, mp, sp, maxHp, maxMp, maxSp },
      source: GAMEPLAY_RULES_SOURCE,
      diagnostics: {
        levelCapReached: level >= maxLevel || level >= PLAYER_MAX_LEVEL,
        playerLevelCap: PLAYER_MAX_LEVEL,
        effectiveMaxLevel: maxLevel,
        skillPointRule: 'original-player-level-up-awards-no-skill-point',
        originalAutoSkillUnlockApplied: false,
        skillExperiencePersistence: 'character-wide-pool',
        skillExperienceSource: skillExperience.source,
        tables: {
          xp: xpTable === GAYAX_CONTENT.levelTables.expGuideline
            ? 'imports/gayax-content.json:levelTables.expGuideline'
            : 'injected-xp-table',
          hp: 'gayax-levelBases',
          mp: 'gayax-levelBases',
          sp: 'gayax-levelBases',
        },
      },
    };
  }

  const resources = recomputeResourcesAtLevel(
    character,
    level,
    currentCombat,
    {
      hp: hpTable,
      mp: mpTable,
      sp: spTable,
    },
  );
  const xpProgress = experienceProgress({
    level,
    xp: remainingXp,
    xpTable,
  });
  return {
    ok: true,
    level,
    xp: remainingXp,
    xpRequired: xpProgress.xpRequired,
    xpPercent: xpProgress.xpPercent,
    xpProgress,
    xpGain: gain,
    skillXp,
    skillXpGain: safeSkillXpGain,
    skillXpPortion: normalizedSkillExpPortion,
    skillLevel: skillExperience.skillLevel,
    totalSkillLevel: skillExperience.totalSkillLevel,
    skillXpInLevel: skillExperience.skillXpInLevel,
    skillXpRequired: skillExperience.skillXpRequired,
    skillXpPercent: skillExperience.skillXpPercent,
    skillExperience,
    xpDiscardedAtCap: level >= PLAYER_MAX_LEVEL
      ? Math.max(0, startXp + gain - totalXpProcessed)
      : 0,
    leveledUp: true,
    levelsGained: levelUps.length,
    levelUps,
    totalXpProcessed,
    skillPointsAwarded: 0,
    resources: {
      hp: resources.maxHp,
      mp: resources.maxMp,
      sp: resources.maxSp,
      maxHp: resources.maxHp,
      maxMp: resources.maxMp,
      maxSp: resources.maxSp,
    },
    source: GAMEPLAY_RULES_SOURCE,
    diagnostics: {
      tables: {
        xp: xpTable === GAYAX_CONTENT.levelTables.expGuideline
          ? 'imports/gayax-content.json:levelTables.expGuideline'
          : 'injected-xp-table',
        hp: 'gayax-levelBases',
        mp: 'gayax-levelBases',
        sp: 'gayax-levelBases',
      },
      resourceFactors: resources.factors,
      playerLevelCap: PLAYER_MAX_LEVEL,
      effectiveMaxLevel: maxLevel,
      fullRestoreOnLevelUp: true,
      skillPointRule: 'original-player-level-up-awards-no-skill-point',
      originalAutoSkillUnlockApplied: false,
      skillExperiencePersistence: 'character-wide-pool',
      skillExperienceSource: skillExperience.source,
    },
  };
}
