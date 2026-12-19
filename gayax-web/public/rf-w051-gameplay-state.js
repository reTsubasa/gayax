export const RF_W051_SCHEMA = 'gayax-rf-w051-gameplay-state-v1';

export const RF_W051_EVIDENCE = Object.freeze({
  playerLevelCap: 100,
  skillCostSource: 'E99 Art.MYD/FRM Skill 59/60 whitelist',
  cooldownKeySource: 'RF-W022/RF-W047 server ArtID cooldown commit',
  resourceAuthority: 'E151/RF-W048 absolute self/peer combat resources',
  rejectionBoundary:
    'RF-W022/RF-W047 pre-commit rejection versus post-commit dispatch failure',
  shortcutCompatibility:
    'E102 modifier/keyup rules with the existing Web Digit1..Digit0 mapping',
});

export const RF_W051_PENDING_COMBAT_TTL_MS = 5_000;
export const RF_W051_PLAYER_MAX_LEVEL = 100;
export const RF_W051_MAX_COOLDOWN_HORIZON_MS = 86_400_000;

export const RF_W051_RESOURCE_FIELDS = Object.freeze([
  'hp',
  'maxHp',
  'mp',
  'maxMp',
  'sp',
  'maxSp',
]);

export const RF_W051_EXPERIENCE_FIELDS = Object.freeze([
  'level',
  'xp',
  'xpRequired',
  'xpInLevel',
  'xpRemaining',
  'xpPercent',
  'skillXp',
  'skillXpPortion',
  'skillLevel',
  'skillLevelCap',
  'skillXpInLevel',
  'skillXpRequired',
  'skillXpTotalRequired',
  'skillXpRemaining',
  'skillXpPercent',
]);

export const RF_W051_PRE_COMMIT_COMBAT_ERRORS = Object.freeze([
  'PLAYER_DEAD',
  'INVALID_SKILL',
  'SKILL_NOT_FOUND',
  'SKILL_NOT_AVAILABLE',
  'SKILL_EFFECT_UNRESOLVED',
  'ON_COOLDOWN',
  'INSUFFICIENT_MP',
  'INSUFFICIENT_SP',
  'TARGET_REQUIRED',
  'TARGET_NOT_HOSTILE',
  'TARGET_DEFEATED',
  'OUT_OF_RANGE',
  'OUT_OF_DIRECTION',
  'POSITION_REQUIRED',
  'ART_NOT_FOUND',
  'ART_SKILL_MISMATCH',
  'ART_NOT_SCRIBED',
  'ART_LEVEL_INCOMPATIBLE',
  'ART_SELECTION_INVALID',
]);

export const RF_W051_POST_COMMIT_COMBAT_ERRORS = Object.freeze([
  'MOB_NOT_FOUND',
  'SKILL_DISPATCH_FAILED',
  'RF_W047_EFFECT_NOT_MODELED',
  'RF_W047_EFFECT_UNKNOWN',
]);

const ALWAYS_POST_COMMIT_COMBAT_ERRORS = new Set([
  'SKILL_DISPATCH_FAILED',
  'RF_W047_EFFECT_NOT_MODELED',
  'RF_W047_EFFECT_UNKNOWN',
]);

const UNRELATED_ERROR_CODES = new Set([
  'BINARY_UNSUPPORTED',
  'MESSAGE_TOO_LARGE',
  'INVALID_JSON',
  'INVALID_ENVELOPE',
  'STALE_SEQUENCE',
  'UNKNOWN_MESSAGE',
  'STALE_INPUT',
  'INVALID_INPUT',
  'INVALID_CHAT',
  'CHAT_RATE_LIMITED',
  'NPC_ACTION_FAILED',
  'SHOP_UNAVAILABLE',
  'QUEST_UNAVAILABLE',
  'REFRESH_FAILED',
  'TRAVEL_FAILED',
]);

const UNRELATED_ERROR_PREFIXES = Object.freeze([
  'MERCHANT_',
  'OFFER_',
  'SHOP_',
  'QUEST_',
  'TRAVEL_GATE_',
  'ITEM_NOT_',
  'INVALID_INVENTORY_',
  'INVALID_ITEM_QUANTITY',
]);

const RESOURCE_SPECS = Object.freeze([
  Object.freeze({
    current: 'hp',
    maximum: 'maxHp',
    minimumMaximum: 1,
    fallbackMaximum: 1,
  }),
  Object.freeze({
    current: 'mp',
    maximum: 'maxMp',
    minimumMaximum: 0,
    fallbackMaximum: 0,
  }),
  Object.freeze({
    current: 'sp',
    maximum: 'maxSp',
    minimumMaximum: 0,
    fallbackMaximum: 0,
  }),
]);

const EXPERIENCE_FALLBACKS = Object.freeze({
  level: 1,
  xp: 0,
  xpRequired: null,
  xpInLevel: 0,
  xpRemaining: 0,
  xpPercent: 0,
  skillXp: 0,
  skillXpPortion: 40,
  skillLevel: 1,
  skillLevelCap: null,
  skillXpInLevel: 0,
  skillXpRequired: null,
  skillXpTotalRequired: null,
  skillXpRemaining: 0,
  skillXpPercent: 0,
});

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(record, key) {
  return Boolean(record) && Object.hasOwn(record, key);
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function boundedNumber(value, minimum, maximum) {
  const number = finiteNumber(value);
  if (number === null || number < minimum || number > maximum) return null;
  return number;
}

function safeInteger(value, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  const number = finiteNumber(value);
  if (
    number === null
    || !Number.isSafeInteger(number)
    || number < minimum
    || number > maximum
  ) {
    return null;
  }
  return number;
}

function cloneRecord(record) {
  return isRecord(record) ? { ...record } : {};
}

function formatCostNumber(value) {
  const number = finiteNumber(value);
  return number === null || number < 0 ? 0 : number;
}

export function formatSkillCostLabel(effect = {}) {
  const mpCost = formatCostNumber(effect?.mpCost);
  const spCost = formatCostNumber(effect?.spCost);
  const parts = [];
  if (mpCost > 0) parts.push(`${mpCost} MP`);
  if (spCost > 0) parts.push(`${spCost} SP`);
  return parts.length > 0 ? `消耗 ${parts.join(' + ')}` : '消耗 0';
}

export function formatSkillCooldownLabel(effect = {}) {
  const cooldownMs = Math.max(0, formatCostNumber(effect?.cooldownMs));
  return `冷却 ${(cooldownMs / 1000).toFixed(1)} 秒`;
}

export function formatSkillActionDetail(effect = {}) {
  return `${formatSkillCostLabel(effect)} · ${formatSkillCooldownLabel(effect)}`;
}

export function resolveSkillAvailability({
  skillId = null,
  presentation = null,
  effect = presentation?.effect ?? null,
  player = null,
  selectedTarget = null,
  selfId = null,
  cooldownReadyAt = 0,
  now = Date.now(),
  dead = false,
} = {}) {
  const safeNow = finiteNumber(now) ?? Date.now();
  const readyAt = Math.max(0, finiteNumber(cooldownReadyAt) ?? 0);
  const remainingMs = Math.max(0, readyAt - safeNow);
  const totalCooldownMs = Math.max(
    100,
    finiteNumber(effect?.cooldownMs) ?? 1_500,
  );
  const detailLabel = effect
    ? formatSkillActionDetail(effect)
    : presentation?.detailLabel ?? '该技能暂时无法施放';
  if (
    (presentation && !presentation.castable)
    || !effect
    || typeof effect !== 'object'
    || Array.isArray(effect)
  ) {
    return Object.freeze({
      skillId,
      available: false,
      reason: 'not-castable',
      label: '不可施放',
      message: presentation?.detailLabel || '该技能暂时无法施放',
      readyAt,
      remainingMs,
      totalCooldownMs,
      cooldownPercent: 0,
      costLabel: presentation?.costLabel ?? null,
      detailLabel,
    });
  }
  if (dead) {
    return Object.freeze({
      skillId,
      available: false,
      reason: 'dead',
      label: '已倒下',
      message: '角色已死亡，请等待复活',
      readyAt,
      remainingMs,
      totalCooldownMs,
      cooldownPercent: remainingMs > 0
        ? Math.min(100, (remainingMs / totalCooldownMs) * 100)
        : 0,
      costLabel: formatSkillCostLabel(effect),
      detailLabel,
    });
  }
  if (remainingMs > 0) {
    return Object.freeze({
      skillId,
      available: false,
      reason: 'cooldown',
      label: '冷却中',
      message: '技能尚在冷却',
      readyAt,
      remainingMs,
      totalCooldownMs,
      cooldownPercent: Math.min(100, (remainingMs / totalCooldownMs) * 100),
      costLabel: formatSkillCostLabel(effect),
      detailLabel,
    });
  }
  const mpCost = formatCostNumber(effect?.mpCost);
  const spCost = formatCostNumber(effect?.spCost);
  const mp = Math.max(0, finiteNumber(player?.mp) ?? 0);
  const sp = Math.max(0, finiteNumber(player?.sp) ?? 0);
  if (mp < mpCost) {
    return Object.freeze({
      skillId,
      available: false,
      reason: 'insufficient-mp',
      label: '法力不足',
      message: '法力不足',
      readyAt,
      remainingMs: 0,
      totalCooldownMs,
      cooldownPercent: 0,
      costLabel: formatSkillCostLabel(effect),
      detailLabel,
      mpCost,
      spCost,
      mp,
      sp,
    });
  }
  if (sp < spCost) {
    return Object.freeze({
      skillId,
      available: false,
      reason: 'insufficient-sp',
      label: '耐力不足',
      message: '耐力不足',
      readyAt,
      remainingMs: 0,
      totalCooldownMs,
      cooldownPercent: 0,
      costLabel: formatSkillCostLabel(effect),
      detailLabel,
      mpCost,
      spCost,
      mp,
      sp,
    });
  }
  const target = selectedTarget;
  const targetInvalid = target
    ? (
      String(target.id) === String(selfId ?? '')
      || target.entityKind !== 'mob'
      || target.dead === true
    )
    : true;
  if (effect?.kind !== 'heal' && targetInvalid) {
    return Object.freeze({
      skillId,
      available: false,
      reason: 'target-required',
      label: '需目标',
      message: '请先点击地图中的敌对生物',
      readyAt,
      remainingMs: 0,
      totalCooldownMs,
      cooldownPercent: 0,
      costLabel: formatSkillCostLabel(effect),
      detailLabel,
      mpCost,
      spCost,
      mp,
      sp,
    });
  }
  return Object.freeze({
    skillId,
    available: true,
    reason: null,
    label: '可施放',
    message: null,
    readyAt,
    remainingMs: 0,
    totalCooldownMs,
    cooldownPercent: 0,
    costLabel: formatSkillCostLabel(effect),
    detailLabel,
    mpCost,
    spCost,
    mp,
    sp,
  });
}

function experienceValue(field, rawValue) {
  if (field === 'level') {
    return safeInteger(rawValue, 1, RF_W051_PLAYER_MAX_LEVEL);
  }
  if (field === 'skillLevel' || field === 'skillLevelCap') {
    return safeInteger(rawValue, 1);
  }
  if (field === 'skillXpPortion') {
    return safeInteger(rawValue, 0, 100);
  }
  if (field === 'xpPercent' || field === 'skillXpPercent') {
    return boundedNumber(rawValue, 0, 100);
  }
  return safeInteger(rawValue, 0);
}

export function reconcileAuthoritativePlayer(
  currentPlayer = {},
  incomingPlayer = {},
) {
  const current = cloneRecord(currentPlayer);
  const reasons = [];
  const acceptedFields = [];
  const rejectedFields = [];
  if (!isRecord(incomingPlayer)) {
    return Object.freeze({
      schema: RF_W051_SCHEMA,
      ok: false,
      applied: false,
      fields: Object.freeze({}),
      player: current,
      diagnostics: Object.freeze({
        reasons: Object.freeze(['invalid-player-update']),
        acceptedFields: Object.freeze([]),
        rejectedFields: Object.freeze([]),
      }),
    });
  }
  const incoming = incomingPlayer;
  const fields = {};
  for (const spec of RESOURCE_SPECS) {
    const oldCurrent = boundedNumber(current[spec.current], 0, Number.MAX_SAFE_INTEGER);
    const oldMaximum = boundedNumber(
      current[spec.maximum],
      spec.minimumMaximum,
      Number.MAX_SAFE_INTEGER,
    );
    let nextMaximum = oldMaximum ?? spec.fallbackMaximum;
    let nextCurrent = oldCurrent === null
      ? 0
      : Math.max(0, Math.min(oldCurrent, nextMaximum));
    const hasCurrent = hasOwn(incoming, spec.current);
    const hasMaximum = hasOwn(incoming, spec.maximum);
    if (!hasCurrent && !hasMaximum) {
      fields[spec.current] = nextCurrent;
      fields[spec.maximum] = nextMaximum;
      continue;
    }
    const candidateCurrent = hasCurrent
      ? boundedNumber(incoming[spec.current], 0, Number.MAX_SAFE_INTEGER)
      : null;
    const candidateMaximum = hasMaximum
      ? boundedNumber(
        incoming[spec.maximum],
        spec.minimumMaximum,
        Number.MAX_SAFE_INTEGER,
      )
      : null;
    let valid = true;
    if (hasCurrent && candidateCurrent === null) {
      valid = false;
      rejectedFields.push(spec.current);
      reasons.push(`invalid-${spec.current}`);
    }
    if (hasMaximum && candidateMaximum === null) {
      valid = false;
      rejectedFields.push(spec.maximum);
      reasons.push(`invalid-${spec.maximum}`);
    }
    if (hasCurrent && hasMaximum && valid && candidateCurrent > candidateMaximum) {
      valid = false;
      rejectedFields.push(spec.current, spec.maximum);
      reasons.push(`${spec.current}-above-${spec.maximum}`);
    }
    if (!valid) {
      fields[spec.current] = nextCurrent;
      fields[spec.maximum] = nextMaximum;
      continue;
    }
    if (hasMaximum) {
      nextMaximum = candidateMaximum;
      acceptedFields.push(spec.maximum);
    }
    if (hasCurrent) {
      if (candidateCurrent > nextMaximum) {
        rejectedFields.push(spec.current);
        reasons.push(`${spec.current}-above-${spec.maximum}`);
      } else {
        nextCurrent = candidateCurrent;
        acceptedFields.push(spec.current);
      }
    } else if (nextCurrent > nextMaximum) {
      nextCurrent = nextMaximum;
      reasons.push(`${spec.current}-clamped-to-${spec.maximum}`);
      acceptedFields.push(spec.current);
    }
    fields[spec.current] = nextCurrent;
    fields[spec.maximum] = nextMaximum;
  }
  for (const field of RF_W051_EXPERIENCE_FIELDS) {
    const oldValue = experienceValue(field, current[field]);
    const fallback = oldValue ?? EXPERIENCE_FALLBACKS[field];
    if (!hasOwn(incoming, field)) {
      fields[field] = fallback;
      continue;
    }
    const nextValue = experienceValue(field, incoming[field]);
    if (nextValue === null) {
      rejectedFields.push(field);
      reasons.push(`invalid-${field}`);
      fields[field] = fallback;
      continue;
    }
    fields[field] = nextValue;
    acceptedFields.push(field);
  }
  const player = {
    ...current,
    ...incoming,
    ...fields,
  };
  return Object.freeze({
    schema: RF_W051_SCHEMA,
    ok: rejectedFields.length === 0,
    applied: acceptedFields.length > 0,
    fields: Object.freeze(fields),
    player,
    diagnostics: Object.freeze({
      reasons: Object.freeze(reasons),
      acceptedFields: Object.freeze(acceptedFields),
      rejectedFields: Object.freeze(rejectedFields),
    }),
  });
}

export function projectAuthoritativeExperience(player = {}) {
  const source = isRecord(player) ? player : {};
  const value = (field) => (
    experienceValue(field, source[field]) ?? EXPERIENCE_FALLBACKS[field]
  );
  return Object.freeze({
    schema: RF_W051_SCHEMA,
    level: value('level'),
    xp: value('xp'),
    xpRequired: value('xpRequired'),
    xpInLevel: value('xpInLevel'),
    xpRemaining: value('xpRemaining'),
    xpPercent: value('xpPercent'),
    skillXp: value('skillXp'),
    skillXpPortion: value('skillXpPortion'),
    skillLevel: value('skillLevel'),
    skillLevelCap: value('skillLevelCap'),
    skillXpInLevel: value('skillXpInLevel'),
    skillXpRequired: value('skillXpRequired'),
    skillXpTotalRequired: value('skillXpTotalRequired'),
    skillXpRemaining: value('skillXpRemaining'),
    skillXpPercent: value('skillXpPercent'),
    authoritative: true,
  });
}

export function normalizeCooldownKey(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? String(value) : null;
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return null;
  const numeric = Number(trimmed);
  return Number.isSafeInteger(numeric) ? String(numeric) : null;
}

export function createSkillCooldownState() {
  return Object.freeze({
    schema: RF_W051_SCHEMA,
    authoritative: Object.freeze({}),
    optimistic: Object.freeze({}),
    associations: Object.freeze({}),
  });
}

export function buildSkillArtAssociations({
  existing = {},
  effects = {},
  runtimeCatalog = {},
} = {}) {
  const associations = {};
  const add = (artValue, skillValue) => {
    const artKey = normalizeCooldownKey(artValue);
    const skillId = safeInteger(skillValue, 1);
    if (artKey === null || skillId === null) return;
    if (associations[artKey] && associations[artKey] !== skillId) return;
    associations[artKey] = skillId;
  };
  for (const [skillKey, effect] of Object.entries(
    isRecord(effects) ? effects : {},
  )) {
    const skillId = safeInteger(Number(skillKey), 1);
    if (skillId === null || !isRecord(effect)) continue;
    if (Array.isArray(effect.artIds)) {
      for (const artId of effect.artIds) add(artId, skillId);
    }
    if (effect.cooldownKey !== undefined) add(effect.cooldownKey, skillId);
  }
  for (const [skillKey, runtime] of Object.entries(
    isRecord(runtimeCatalog) ? runtimeCatalog : {},
  )) {
    const skillId = safeInteger(Number(skillKey), 1);
    if (skillId === null || !isRecord(runtime)) continue;
    if (Array.isArray(runtime.artIds)) {
      for (const artId of runtime.artIds) add(artId, skillId);
    }
    if (runtime.cooldownKey !== undefined) add(runtime.cooldownKey, skillId);
  }
  for (const [artKey, skillValue] of Object.entries(
    isRecord(existing) ? existing : {},
  )) {
    add(artKey, skillValue);
  }
  return Object.freeze(associations);
}

export function normalizeCooldownSnapshot(
  rawCooldowns,
  { now = Date.now() } = {},
) {
  const safeNow = finiteNumber(now) ?? Date.now();
  const reasons = [];
  if (!isRecord(rawCooldowns)) {
    return Object.freeze({
      valid: false,
      entries: Object.freeze({}),
      reasons: Object.freeze(['invalid-cooldown-map']),
    });
  }
  const entries = {};
  for (const [rawKey, rawReadyAt] of Object.entries(rawCooldowns).slice(0, 256)) {
    const key = normalizeCooldownKey(rawKey);
    if (key === null) {
      reasons.push('invalid-cooldown-key');
      continue;
    }
    const readyAt = finiteNumber(rawReadyAt);
    if (
      readyAt === null
      || readyAt > safeNow + RF_W051_MAX_COOLDOWN_HORIZON_MS
    ) {
      reasons.push('invalid-cooldown-ready-at');
      continue;
    }
    if (readyAt <= safeNow) {
      reasons.push('expired-cooldown');
      continue;
    }
    entries[key] = readyAt;
  }
  return Object.freeze({
    valid: true,
    entries: Object.freeze(entries),
    reasons: Object.freeze(reasons),
  });
}

function authoritativeReadyAtForSkill(
  authoritative,
  skillId,
  associations,
  now,
) {
  const numericSkillId = safeInteger(Number(skillId), 1);
  if (numericSkillId === null) return { readyAt: 0, key: null };
  let readyAt = 0;
  let key = null;
  for (const [cooldownKey, rawReadyAt] of Object.entries(authoritative ?? {})) {
    const mappedSkill = associations?.[cooldownKey]
      ?? (cooldownKey === String(numericSkillId) ? numericSkillId : null);
    const candidate = finiteNumber(rawReadyAt);
    if (
      mappedSkill !== numericSkillId
      || candidate === null
      || candidate <= now
      || candidate <= readyAt
    ) {
      continue;
    }
    readyAt = candidate;
    key = cooldownKey;
  }
  return { readyAt, key };
}

export function reconcileSkillCooldowns(
  currentState,
  rawCooldowns,
  { effects = {}, runtimeCatalog = {}, now = Date.now() } = {},
) {
  const safeNow = finiteNumber(now) ?? Date.now();
  const base = isRecord(currentState)
    ? currentState
    : createSkillCooldownState();
  const snapshot = normalizeCooldownSnapshot(rawCooldowns, { now: safeNow });
  if (!snapshot.valid) {
    return Object.freeze({
      state: base,
      applied: false,
      changed: false,
      activeBySkill: Object.freeze({}),
      diagnostics: Object.freeze({
        reasons: snapshot.reasons,
        entries: Object.freeze({}),
      }),
    });
  }
  const associations = buildSkillArtAssociations({
    existing: base.associations,
    effects,
    runtimeCatalog,
  });
  const optimistic = {};
  for (const [rawSkillId, entry] of Object.entries(base.optimistic ?? {})) {
    const skillId = safeInteger(Number(rawSkillId), 1);
    const readyAt = finiteNumber(entry?.readyAt);
    if (skillId === null || readyAt === null || readyAt <= safeNow) continue;
    const authoritative = authoritativeReadyAtForSkill(
      snapshot.entries,
      skillId,
      associations,
      safeNow,
    );
    if (authoritative.readyAt >= readyAt) continue;
    optimistic[String(skillId)] = Object.freeze({
      readyAt,
      startedAt: finiteNumber(entry?.startedAt) ?? safeNow,
    });
  }
  const activeBySkill = {};
  const skillIds = new Set();
  for (const key of Object.keys(snapshot.entries)) {
    const mapped = associations[key];
    if (mapped) skillIds.add(mapped);
  }
  for (const key of Object.keys(base.associations ?? {})) {
    const mapped = safeInteger(Number(base.associations[key]), 1);
    if (mapped) skillIds.add(mapped);
  }
  for (const skillId of skillIds) {
    const authoritative = authoritativeReadyAtForSkill(
      snapshot.entries,
      skillId,
      associations,
      safeNow,
    );
    if (authoritative.readyAt > safeNow) {
      activeBySkill[String(skillId)] = Object.freeze({
        readyAt: authoritative.readyAt,
        key: authoritative.key,
      });
    }
  }
  const state = Object.freeze({
    schema: RF_W051_SCHEMA,
    authoritative: snapshot.entries,
    optimistic: Object.freeze(optimistic),
    associations,
  });
  const changed = JSON.stringify({
    authoritative: base.authoritative,
    optimistic: base.optimistic,
    associations: base.associations,
  }) !== JSON.stringify({
    authoritative: state.authoritative,
    optimistic: state.optimistic,
    associations: state.associations,
  });
  return Object.freeze({
    state,
    applied: true,
    changed,
    activeBySkill: Object.freeze(activeBySkill),
    diagnostics: Object.freeze({
      reasons: snapshot.reasons,
      entries: snapshot.entries,
    }),
  });
}

export function effectiveSkillCooldown(
  state,
  skillId,
  { effects = {}, runtimeCatalog = {}, now = Date.now() } = {},
) {
  const safeNow = finiteNumber(now) ?? Date.now();
  const base = isRecord(state) ? state : createSkillCooldownState();
  const numericSkillId = safeInteger(Number(skillId), 1);
  if (numericSkillId === null) {
    return Object.freeze({
      readyAt: 0,
      remainingMs: 0,
      source: 'none',
      key: null,
    });
  }
  const associations = buildSkillArtAssociations({
    existing: base.associations,
    effects,
    runtimeCatalog,
  });
  const authoritative = authoritativeReadyAtForSkill(
    base.authoritative,
    numericSkillId,
    associations,
    safeNow,
  );
  const optimisticReadyAt = finiteNumber(
    base.optimistic?.[String(numericSkillId)]?.readyAt,
  ) ?? 0;
  if (authoritative.readyAt >= optimisticReadyAt && authoritative.readyAt > safeNow) {
    return Object.freeze({
      readyAt: authoritative.readyAt,
      remainingMs: authoritative.readyAt - safeNow,
      source: 'authoritative',
      key: authoritative.key,
    });
  }
  if (optimisticReadyAt > safeNow) {
    return Object.freeze({
      readyAt: optimisticReadyAt,
      remainingMs: optimisticReadyAt - safeNow,
      source: 'optimistic',
      key: String(numericSkillId),
    });
  }
  return Object.freeze({
    readyAt: 0,
    remainingMs: 0,
    source: 'none',
    key: null,
  });
}

export function beginOptimisticSkillCooldown(
  state,
  {
    skillId,
    effect = null,
    readyAt = null,
    now = Date.now(),
  } = {},
) {
  const base = isRecord(state) ? state : createSkillCooldownState();
  const numericSkillId = safeInteger(Number(skillId), 1);
  const safeNow = finiteNumber(now) ?? Date.now();
  const cooldownMs = Math.max(0, finiteNumber(effect?.cooldownMs) ?? 0);
  const resolvedReadyAt = finiteNumber(readyAt)
    ?? safeNow + cooldownMs;
  if (numericSkillId === null || resolvedReadyAt <= safeNow) {
    return Object.freeze({
      state: base,
      applied: false,
      reason: numericSkillId === null
        ? 'invalid-skill-id'
        : 'non-positive-cooldown',
    });
  }
  const existingReadyAt = finiteNumber(
    base.optimistic?.[String(numericSkillId)]?.readyAt,
  ) ?? 0;
  const optimistic = {
    ...(base.optimistic ?? {}),
    [String(numericSkillId)]: Object.freeze({
      readyAt: Math.max(existingReadyAt, resolvedReadyAt),
      startedAt: safeNow,
    }),
  };
  return Object.freeze({
    state: Object.freeze({
      schema: RF_W051_SCHEMA,
      authoritative: Object.freeze({ ...(base.authoritative ?? {}) }),
      optimistic: Object.freeze(optimistic),
      associations: Object.freeze({ ...(base.associations ?? {}) }),
    }),
    applied: true,
    reason: null,
  });
}

export function clearOptimisticSkillCooldown(state, skillId) {
  if (!isRecord(state)) return createSkillCooldownState();
  const numericSkillId = safeInteger(Number(skillId), 1);
  if (numericSkillId === null || !state.optimistic?.[String(numericSkillId)]) {
    return state;
  }
  const optimistic = { ...state.optimistic };
  delete optimistic[String(numericSkillId)];
  return Object.freeze({
    schema: RF_W051_SCHEMA,
    authoritative: Object.freeze({ ...(state.authoritative ?? {}) }),
    optimistic: Object.freeze(optimistic),
    associations: Object.freeze({ ...(state.associations ?? {}) }),
  });
}

export function clearAllOptimisticSkillCooldowns(state) {
  if (!isRecord(state)) return createSkillCooldownState();
  if (Object.keys(state.optimistic ?? {}).length === 0) return state;
  return Object.freeze({
    schema: RF_W051_SCHEMA,
    authoritative: Object.freeze({ ...(state.authoritative ?? {}) }),
    optimistic: Object.freeze({}),
    associations: Object.freeze({ ...(state.associations ?? {}) }),
  });
}

export function reconcileCombatCooldownEvent(
  state,
  payload = {},
  { effects = {}, runtimeCatalog = {}, now = Date.now() } = {},
) {
  const base = isRecord(state) ? state : createSkillCooldownState();
  const safeNow = finiteNumber(now) ?? Date.now();
  if (!isRecord(payload)) {
    return Object.freeze({
      state: base,
      applied: false,
      reasons: Object.freeze(['invalid-combat-event']),
    });
  }
  const skillId = safeInteger(Number(payload.skillId), 1);
  const cooldownKey = normalizeCooldownKey(
    payload.cooldownKey ?? payload.artId ?? skillId,
  );
  const rawReadyAt = payload.nextReadyAt !== undefined
    ? finiteNumber(payload.nextReadyAt)
    : (
      finiteNumber(payload.cooldownMs) !== null
        ? safeNow + Math.max(0, finiteNumber(payload.cooldownMs))
        : null
    );
  if (
    skillId === null
    || cooldownKey === null
    || rawReadyAt === null
    || rawReadyAt <= safeNow
    || rawReadyAt > safeNow + RF_W051_MAX_COOLDOWN_HORIZON_MS
  ) {
    return Object.freeze({
      state: base,
      applied: false,
      reasons: Object.freeze(['invalid-or-expired-cooldown-event']),
    });
  }
  const authoritative = {
    ...(base.authoritative ?? {}),
  };
  authoritative[cooldownKey] = Math.max(
    finiteNumber(authoritative[cooldownKey]) ?? 0,
    rawReadyAt,
  );
  const associations = buildSkillArtAssociations({
    existing: {
      ...(base.associations ?? {}),
      [cooldownKey]: skillId,
    },
    effects,
    runtimeCatalog,
  });
  const optimistic = { ...(base.optimistic ?? {}) };
  delete optimistic[String(skillId)];
  return Object.freeze({
    state: Object.freeze({
      schema: RF_W051_SCHEMA,
      authoritative: Object.freeze(authoritative),
      optimistic: Object.freeze(optimistic),
      associations,
    }),
    applied: true,
    reasons: Object.freeze([]),
    skillId,
    cooldownKey,
    readyAt: authoritative[cooldownKey],
  });
}

export function createPendingCombatRequest({
  type,
  skillId = null,
  targetId = null,
  range = null,
  requestId = null,
  now = Date.now(),
  ttlMs = RF_W051_PENDING_COMBAT_TTL_MS,
} = {}) {
  const normalizedType = type === 'skill' || type === 'basic' ? type : null;
  const normalizedSkillId = normalizedType === 'skill'
    ? safeInteger(Number(skillId), 1)
    : null;
  const safeNow = finiteNumber(now) ?? Date.now();
  const safeTtl = Math.max(1, finiteNumber(ttlMs) ?? RF_W051_PENDING_COMBAT_TTL_MS);
  if (
    normalizedType === null
    || (normalizedType === 'skill' && normalizedSkillId === null)
  ) {
    return null;
  }
  return Object.freeze({
    schema: RF_W051_SCHEMA,
    type: normalizedType,
    skillId: normalizedSkillId,
    targetId: targetId === null || targetId === undefined
      ? null
      : String(targetId),
    range: finiteNumber(range),
    requestId: typeof requestId === 'string' && requestId
      ? requestId
      : null,
    startedAt: safeNow,
    expiresAt: safeNow + safeTtl,
    serverCommitted: false,
    committedAt: null,
    authoritativeCooldownKey: null,
  });
}

export function isPendingCombatActive(pending, now = Date.now()) {
  if (!isRecord(pending)) return false;
  if (pending.type !== 'basic' && pending.type !== 'skill') return false;
  const safeNow = finiteNumber(now) ?? Date.now();
  const expiresAt = finiteNumber(pending.expiresAt);
  if (expiresAt === null) return false;
  return expiresAt > safeNow;
}

function pendingCombatKey(pending) {
  if (!isRecord(pending)) return '';
  if (pending.type === 'skill') {
    return `skill:${safeInteger(Number(pending.skillId), 1) ?? ''}`;
  }
  return `basic:${pending.targetId ?? ''}`;
}

export function beginPendingCombat(
  currentPending,
  candidate,
  { now = Date.now(), ttlMs = RF_W051_PENDING_COMBAT_TTL_MS } = {},
) {
  const safeNow = finiteNumber(now) ?? Date.now();
  const nextPending = createPendingCombatRequest({
    ...(isRecord(candidate) ? candidate : {}),
    now: safeNow,
    ttlMs,
  });
  if (!nextPending) {
    return Object.freeze({
      ok: false,
      pending: isPendingCombatActive(currentPending, safeNow) ? currentPending : null,
      staleCleared: !isPendingCombatActive(currentPending, safeNow),
      reason: 'invalid-pending-combat',
    });
  }
  const activeCurrent = isPendingCombatActive(currentPending, safeNow)
    ? currentPending
    : null;
  const staleCleared = Boolean(currentPending && !activeCurrent);
  if (!activeCurrent) {
    return Object.freeze({
      ok: true,
      pending: nextPending,
      staleCleared,
      reason: null,
    });
  }
  const sameRequest = pendingCombatKey(activeCurrent) === pendingCombatKey(nextPending);
  return Object.freeze({
    ok: false,
    pending: activeCurrent,
    staleCleared: false,
    reason: sameRequest
      ? (nextPending.type === 'skill' ? 'same-skill-in-flight' : 'same-action-in-flight')
      : 'combat-action-in-flight',
  });
}

export function pendingCombatMatchesEvent(pending, payload = {}) {
  if (!isRecord(pending) || !isRecord(payload)) return false;
  if (
    pending.requestId
    && payload.requestId
    && String(pending.requestId) !== String(payload.requestId)
  ) {
    return false;
  }
  if (pending.type === 'skill') {
    const eventKind = payload.kind
      ?? (payload.skillId !== undefined ? 'skill' : null);
    if (eventKind !== 'skill') return false;
    if (safeInteger(Number(payload.skillId), 1) !== Number(pending.skillId)) {
      return false;
    }
    if (
      pending.targetId !== null
      && payload.targetId !== undefined
      && String(payload.targetId) !== String(pending.targetId)
    ) {
      return false;
    }
    return true;
  }
  if (pending.type === 'basic') {
    return payload.kind === 'basic'
      && String(payload.targetId) === String(pending.targetId);
  }
  return false;
}

export function markPendingCombatCommitted(
  pending,
  { cooldownState, now = Date.now(), effects = {}, runtimeCatalog = {} } = {},
) {
  if (!isRecord(pending) || pending.type !== 'skill') {
    return Object.freeze({
      pending: isRecord(pending) ? pending : null,
      committed: false,
      reason: 'not-skill-request',
    });
  }
  const safeNow = finiteNumber(now) ?? Date.now();
  const associations = buildSkillArtAssociations({
    existing: cooldownState?.associations,
    effects,
    runtimeCatalog,
  });
  const authoritative = authoritativeReadyAtForSkill(
    cooldownState?.authoritative,
    pending.skillId,
    associations,
    safeNow,
  );
  if (!authoritative.key || authoritative.readyAt <= safeNow) {
    return Object.freeze({
      pending,
      committed: false,
      reason: 'no-matching-authoritative-cooldown',
    });
  }
  if (
    pending.serverCommitted
    && pending.authoritativeCooldownKey === authoritative.key
  ) {
    return Object.freeze({
      pending,
      committed: true,
      reason: 'already-committed',
    });
  }
  return Object.freeze({
    pending: Object.freeze({
      ...pending,
      serverCommitted: true,
      committedAt: safeNow,
      authoritativeCooldownKey: authoritative.key,
    }),
    committed: true,
    reason: 'authoritative-cooldown-active',
  });
}

function messageLooksUnrelatedToCombat(message) {
  const text = String(message ?? '');
  return /移动|跳跃|聊天|NPC|商店|任务|传送|背包/.test(text);
}

function looksLikeUnrelatedError(code) {
  if (UNRELATED_ERROR_CODES.has(code)) return true;
  return UNRELATED_ERROR_PREFIXES.some((prefix) => code.startsWith(prefix));
}

function looksLikeCombatErrorCode(code) {
  if (RF_W051_PRE_COMMIT_COMBAT_ERRORS.includes(code)) return true;
  if (RF_W051_POST_COMMIT_COMBAT_ERRORS.includes(code)) return true;
  if (code === 'RATE_LIMITED' || code === 'CAST_IN_PROGRESS') return true;
  return [
    'SKILL_',
    'ART_',
    'TARGET_',
    'OUT_OF_',
    'POSITION_',
    'INSUFFICIENT_',
    'RF_W047_',
  ].some((prefix) => code.startsWith(prefix));
}

function errorIdentityMatchesPending(pending, payload) {
  if (!isRecord(pending) || !isRecord(payload)) return false;
  if (
    pending.requestId
    && payload.requestId
    && String(pending.requestId) !== String(payload.requestId)
  ) {
    return false;
  }
  if (
    payload.skillId !== undefined
    && payload.skillId !== null
    && (
      pending.type !== 'skill'
      || Number(payload.skillId) !== Number(pending.skillId)
    )
  ) {
    return false;
  }
  if (
    payload.type !== undefined
    && payload.type !== null
    && String(payload.type) !== String(pending.type)
  ) {
    return false;
  }
  if (
    pending.targetId !== null
    && payload.targetId !== undefined
    && payload.targetId !== null
    && String(payload.targetId) !== String(pending.targetId)
  ) {
    return false;
  }
  return true;
}

function unmatchedCombatError(pending, cooldownState, reason) {
  return Object.freeze({
    matched: false,
    stage: null,
    reason,
    pending,
    cooldownState,
    action: Object.freeze({
      clearPending: false,
      rollbackCooldown: false,
      rollbackAttack: false,
      preserveCooldown: false,
      autoApproach: null,
    }),
  });
}

export function reduceCombatError({
  pending,
  payload = {},
  cooldownState,
  now = Date.now(),
  effects = {},
  runtimeCatalog = {},
} = {}) {
  const safeNow = finiteNumber(now) ?? Date.now();
  const safeCooldownState = isRecord(cooldownState)
    ? cooldownState
    : createSkillCooldownState();
  if (!isPendingCombatActive(pending, safeNow)) {
    return unmatchedCombatError(
      pending && isRecord(pending) ? null : pending,
      safeCooldownState,
      pending ? 'pending-combat-expired' : 'no-pending-combat',
    );
  }
  if (!isRecord(payload)) {
    return unmatchedCombatError(pending, safeCooldownState, 'invalid-error-payload');
  }
  const code = String(payload.code ?? '').trim();
  if (!code) {
    return unmatchedCombatError(pending, safeCooldownState, 'error-code-missing');
  }
  if (!errorIdentityMatchesPending(pending, payload)) {
    return unmatchedCombatError(pending, safeCooldownState, 'pending-identity-mismatch');
  }
  if (looksLikeUnrelatedError(code)) {
    return unmatchedCombatError(pending, safeCooldownState, 'unrelated-error-scope');
  }
  if (code === 'MOB_NOT_FOUND' && /NPC/i.test(String(payload.message ?? ''))) {
    return unmatchedCombatError(pending, safeCooldownState, 'npc-target-error');
  }
  if (code === 'RATE_LIMITED' && messageLooksUnrelatedToCombat(payload.message)) {
    return unmatchedCombatError(pending, safeCooldownState, 'non-combat-rate-limit');
  }
  if (pending.type === 'skill' && code === 'CAST_IN_PROGRESS') {
    return unmatchedCombatError(
      pending,
      safeCooldownState,
      'existing-cast-must-not-be-cleared',
    );
  }
  const postCommitByCode = ALWAYS_POST_COMMIT_COMBAT_ERRORS.has(code);
  const recognizedCombatCode = looksLikeCombatErrorCode(code);
  if (!recognizedCombatCode) {
    return unmatchedCombatError(pending, safeCooldownState, 'unclassified-error-code');
  }
  const stage = (
    pending.serverCommitted === true
    || (pending.type === 'skill' && postCommitByCode)
  )
    ? 'post-commit'
    : 'pre-commit';
  const outOfRange = stage === 'pre-commit' && code === 'OUT_OF_RANGE';
  if (stage === 'post-commit') {
    return Object.freeze({
      matched: true,
      stage,
      reason: pending.serverCommitted
        ? 'server-commit-already-observed'
        : 'post-commit-dispatch-failure-code',
      code,
      pending: null,
      cooldownState: safeCooldownState,
      action: Object.freeze({
        clearPending: true,
        rollbackCooldown: false,
        rollbackAttack: false,
        preserveCooldown: true,
        autoApproach: null,
      }),
    });
  }
  const nextCooldownState = pending.type === 'skill'
    ? clearOptimisticSkillCooldown(safeCooldownState, pending.skillId)
    : safeCooldownState;
  const autoApproach = outOfRange && pending.targetId !== null
    ? Object.freeze({
      targetId: pending.targetId,
      action: pending.type === 'skill' ? 'skill' : 'basic',
      skillId: pending.skillId,
      range: pending.range,
    })
    : null;
  return Object.freeze({
    matched: true,
    stage,
    reason: 'pre-commit-rejection',
    code,
    pending: null,
    cooldownState: nextCooldownState,
    action: Object.freeze({
      clearPending: true,
      rollbackCooldown: pending.type === 'skill',
      rollbackAttack: pending.type === 'basic',
      preserveCooldown: false,
      autoApproach,
    }),
  });
}

export function activeAuthoritativeCooldownKeys(
  state,
  now = Date.now(),
) {
  const safeNow = finiteNumber(now) ?? Date.now();
  return Object.freeze(
    Object.entries(isRecord(state?.authoritative) ? state.authoritative : {})
      .filter(([, readyAt]) => (
        finiteNumber(readyAt) !== null
        && finiteNumber(readyAt) > safeNow
      ))
      .map(([key]) => key)
      .sort(),
  );
}
