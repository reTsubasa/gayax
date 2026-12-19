import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MODEL_RANGE_DATA_META,
  MODEL_RANGE_RAW_ROWS,
} from './model-range-data.js';

export const MODEL_RANGE_SOURCE = 'zoned-model-dat-x86';
export const MODEL_RANGE_EVIDENCE = Object.freeze({
  modelTable:
    'Lang/936/dats/model.dat: uint32 count, uint32 reserved, then count records of uint32 num/attack/struck',
  modelDivisors:
    'get_model_attack_range/get_model_struck_range: trunc(model.dat attack/struck / 20); missing model_num2idx returns 7',
  attackableDistance:
    'get_attackable_distance (0x0808f93b..0x0808f958): f32 stores at attackerPart, targetPart and total with floors 3 and 5.5242719650268555; null spawn returns 15',
});

export const MODEL_RANGE_DIVISOR = 20;
export const MODEL_RANGE_LOOKUP_FALLBACK = 7;
export const ATTACKABLE_DISTANCE_EMPTY_FALLBACK = 15;
export const ATTACKABLE_DISTANCE_MIN = Math.fround(5.524271965);
export const ATTACKABLE_DISTANCE_TARGET_MIN = 3;
export const DEFAULT_ACTOR_HEIGHT = 100;

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MODEL_DAT_PATH = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'dats',
  'model.dat',
);

function toBuffer(source) {
  if (typeof source === 'string') {
    return fs.readFileSync(source);
  }
  if (Buffer.isBuffer(source)) {
    return source;
  }
  if (source instanceof Uint8Array) {
    return Buffer.from(source.buffer, source.byteOffset, source.byteLength);
  }
  if (source instanceof ArrayBuffer) {
    return Buffer.from(source);
  }
  throw new TypeError('model.dat 来源必须是 Buffer、Uint8Array、ArrayBuffer 或路径');
}

export function parseModelDat(source = MODEL_DAT_PATH) {
  const buffer = toBuffer(source);
  if (buffer.length < 8) {
    throw new RangeError('model.dat 头部不足 8 字节');
  }
  const count = buffer.readUInt32LE(0);
  const reserved = buffer.readUInt32LE(4);
  const requiredBytes = 8 + count * 12;
  if (requiredBytes > buffer.length) {
    throw new RangeError(
      `model.dat 记录不完整: 需要 ${requiredBytes} 字节，实际 ${buffer.length} 字节`,
    );
  }
  const rows = [];
  const byModel = new Map();
  for (let index = 0; index < count; index += 1) {
    const offset = 8 + index * 12;
    const model = buffer.readUInt32LE(offset);
    const attackRaw = buffer.readUInt32LE(offset + 4);
    const struckRaw = buffer.readUInt32LE(offset + 8);
    const row = buildRangeRow(model, attackRaw, struckRaw);
    rows.push(row);
    byModel.set(model, row);
  }
  return Object.freeze({
    source: typeof source === 'string' ? source : MODEL_DAT_PATH,
    byteLength: buffer.length,
    count,
    reserved,
    trailingBytes: buffer.length - requiredBytes,
    rows: Object.freeze(rows),
    byModel,
  });
}

function buildRangeRow(model, attackRaw, struckRaw) {
  return Object.freeze({
    model,
    attackRaw,
    struckRaw,
    attackRange: Math.trunc(attackRaw / MODEL_RANGE_DIVISOR),
    struckRange: Math.trunc(struckRaw / MODEL_RANGE_DIVISOR),
  });
}

function createEmbeddedRangeTable() {
  const rows = [];
  const byModel = new Map();
  for (const [model, attackRaw, struckRaw] of MODEL_RANGE_RAW_ROWS) {
    const row = buildRangeRow(model, attackRaw, struckRaw);
    rows.push(row);
    byModel.set(model, row);
  }
  return Object.freeze({
    source: MODEL_DAT_PATH,
    sha256: MODEL_RANGE_DATA_META.sha256,
    byteLength: MODEL_RANGE_DATA_META.byteLength,
    count: MODEL_RANGE_DATA_META.count,
    reserved: MODEL_RANGE_DATA_META.reserved,
    trailingBytes: MODEL_RANGE_DATA_META.trailingBytes,
    rows: Object.freeze(rows),
    byModel,
  });
}

export const MODEL_RANGE_TABLE = createEmbeddedRangeTable();

function lookupModelRow(modelValue, table = MODEL_RANGE_TABLE) {
  if (modelValue === null || modelValue === undefined || modelValue === '') {
    return null;
  }
  const model = Number(modelValue);
  if (!Number.isSafeInteger(model)) {
    return null;
  }
  return table.byModel.get(model) ?? null;
}

export function getModelRangeRecord(modelValue, table = MODEL_RANGE_TABLE) {
  const row = lookupModelRow(modelValue, table);
  if (row) {
    return {
      ...row,
      found: true,
      source: MODEL_RANGE_SOURCE,
      fallbackApplied: false,
    };
  }
  return {
    model: Number.isFinite(Number(modelValue)) ? Number(modelValue) : null,
    attackRaw: null,
    struckRaw: null,
    attackRange: MODEL_RANGE_LOOKUP_FALLBACK,
    struckRange: MODEL_RANGE_LOOKUP_FALLBACK,
    found: false,
    source: MODEL_RANGE_SOURCE,
    fallbackApplied: true,
  };
}

export function getModelAttackRange(modelValue, table = MODEL_RANGE_TABLE) {
  return lookupModelRow(modelValue, table)?.attackRange
    ?? MODEL_RANGE_LOOKUP_FALLBACK;
}

export function getModelStruckRange(modelValue, table = MODEL_RANGE_TABLE) {
  return lookupModelRow(modelValue, table)?.struckRange
    ?? MODEL_RANGE_LOOKUP_FALLBACK;
}

function finiteNonNegative(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
}

function actorModel(actor) {
  if (typeof actor === 'number' || typeof actor === 'string') {
    return actor;
  }
  if (!actor || typeof actor !== 'object') {
    return null;
  }
  return actor.model ?? null;
}

function actorHeight(actor) {
  if (!actor || typeof actor !== 'object') {
    return {
      value: DEFAULT_ACTOR_HEIGHT,
      fallbackApplied: true,
    };
  }
  const value = finiteNonNegative(actor.height);
  return value === null
    ? { value: DEFAULT_ACTOR_HEIGHT, fallbackApplied: true }
    : { value, fallbackApplied: false };
}

function actorWeaponRange(actor) {
  if (!actor || typeof actor !== 'object') {
    return 0;
  }
  return finiteNonNegative(
    actor.weaponAttackRange
    ?? actor.weaponRange
    ?? actor.weaponAttack,
  ) ?? 0;
}

function actorModelMetadataPresent(actor) {
  if (typeof actor === 'number' || typeof actor === 'string') {
    return true;
  }
  if (!actor || typeof actor !== 'object') {
    return false;
  }
  return Object.hasOwn(actor, 'model')
    || Object.hasOwn(actor, 'height')
    || Object.hasOwn(actor, 'weaponAttackRange')
    || Object.hasOwn(actor, 'weaponRange')
    || Object.hasOwn(actor, 'weaponAttack');
}

export function hasActorRangeMetadata(actor) {
  return actorModelMetadataPresent(actor);
}

export function describeAttackableDistance(attacker, target) {
  if (attacker === null || attacker === undefined
    || target === null || target === undefined) {
    return {
      value: ATTACKABLE_DISTANCE_EMPTY_FALLBACK,
      source: MODEL_RANGE_SOURCE,
      emptyEntityFallback: true,
      minFallbackApplied: false,
      modelAttackRange: MODEL_RANGE_LOOKUP_FALLBACK,
      targetStruckRange: MODEL_RANGE_LOOKUP_FALLBACK,
      weaponAttackRange: 0,
      attackerHeight: DEFAULT_ACTOR_HEIGHT,
      targetHeight: DEFAULT_ACTOR_HEIGHT,
      attackerPart: ATTACKABLE_DISTANCE_EMPTY_FALLBACK,
      targetPart: 0,
      rawTotal: ATTACKABLE_DISTANCE_EMPTY_FALLBACK,
      fallbackReasons: ['EMPTY_ENTITY_FALLBACK_15'],
    };
  }

  const attackerModel = actorModel(attacker);
  const targetModel = actorModel(target);
  const attackerModelRange = getModelAttackRange(attackerModel);
  const targetStruckRange = getModelStruckRange(targetModel);
  const attackerHeightInfo = actorHeight(attacker);
  const targetHeightInfo = actorHeight(target);
  const weaponAttackRange = actorWeaponRange(attacker);
  const attackerPart = Math.fround(
    Math.fround(attackerModelRange + weaponAttackRange)
      * attackerHeightInfo.value
      / 100,
  );
  const targetRawPart = Math.fround(
    targetHeightInfo.value * targetStruckRange / 100,
  );
  const targetPart = Math.fround(Math.max(
    ATTACKABLE_DISTANCE_TARGET_MIN,
    targetRawPart,
  ));
  const rawTotal = Math.fround(attackerPart + targetPart);
  const value = Math.max(ATTACKABLE_DISTANCE_MIN, rawTotal);
  const fallbackReasons = [];
  if (lookupModelRow(attackerModel) === null) {
    fallbackReasons.push('ATTACKER_MODEL_LOOKUP_FALLBACK_7');
  }
  if (lookupModelRow(targetModel) === null) {
    fallbackReasons.push('TARGET_MODEL_LOOKUP_FALLBACK_7');
  }
  if (attackerHeightInfo.fallbackApplied) {
    fallbackReasons.push('ATTACKER_HEIGHT_FALLBACK_100');
  }
  if (targetHeightInfo.fallbackApplied) {
    fallbackReasons.push('TARGET_HEIGHT_FALLBACK_100');
  }
  if (rawTotal < ATTACKABLE_DISTANCE_MIN) {
    fallbackReasons.push('ATTACKABLE_DISTANCE_FLOOR_5_524271965');
  }
  return {
    value,
    source: MODEL_RANGE_SOURCE,
    emptyEntityFallback: false,
    minFallbackApplied: rawTotal < ATTACKABLE_DISTANCE_MIN,
    attackerModel,
    targetModel,
    modelAttackRange: attackerModelRange,
    targetStruckRange,
    weaponAttackRange,
    attackerHeight: attackerHeightInfo.value,
    targetHeight: targetHeightInfo.value,
    attackerPart,
    targetRawPart,
    targetPart,
    rawTotal,
    fallbackReasons,
  };
}

export function getAttackableDistance(attacker, target) {
  return describeAttackableDistance(attacker, target).value;
}

export const resolveAttackableDistance = getAttackableDistance;
