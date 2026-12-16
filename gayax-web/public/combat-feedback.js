import { magicFrameVisualStyle } from './magic-assets.js';

export const COMBAT_FEEDBACK_PROVENANCE = Object.freeze({
  source: 'web-replica-temporary',
  visualKind: 'temporary-web-vfx',
  originalAssetStatus: 'MAGIC_GRS_NOT_RUNTIME_INTEGRATED',
  note:
    '临时 Web 战斗表现层；技能特效按技能分类映射，尚未接入原版 magic.grs / magic_png.grs 精确动画序列。',
});

export const COMBAT_FLOAT_CAPACITY = 24;
export const COMBAT_VFX_CAPACITY = 16;
export const COMBAT_FX_CAPACITY = COMBAT_FLOAT_CAPACITY + COMBAT_VFX_CAPACITY;

const SKILL_VFX_RULES = Object.freeze({
  18: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  19: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  20: Object.freeze({ style: 'projectile-impact', tone: 'fire', label: '火焰投射与命中爆点' }),
  22: Object.freeze({ style: 'projectile-impact', tone: 'water', label: '水流投射与命中爆点' }),
  23: Object.freeze({ style: 'projectile-impact', tone: 'wind', label: '疾风投射与命中爆点' }),
  24: Object.freeze({ style: 'projectile-impact', tone: 'earth', label: '大地投射与命中爆点' }),
  26: Object.freeze({ style: 'heal-aura', tone: 'heal', label: '治疗光环' }),
  27: Object.freeze({ style: 'heal-aura', tone: 'heal', label: '治疗光环' }),
  32: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  34: Object.freeze({ style: 'projectile-impact', tone: 'nature', label: '自然投射与命中爆点' }),
  35: Object.freeze({ style: 'projectile-impact', tone: 'arcane', label: '奥术投射与命中爆点' }),
  39: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  41: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  42: Object.freeze({ style: 'projectile-impact', tone: 'song', label: '音律投射与命中爆点' }),
  43: Object.freeze({ style: 'heal-aura', tone: 'heal', label: '治疗光环' }),
  45: Object.freeze({ style: 'projectile-impact', tone: 'song', label: '音律投射与命中爆点' }),
  46: Object.freeze({ style: 'projectile-impact', tone: 'song', label: '音律投射与命中爆点' }),
  54: Object.freeze({ style: 'projectile-impact', tone: 'nature', label: '自然投射与命中爆点' }),
  55: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  56: Object.freeze({ style: 'projectile-impact', tone: 'holy', label: '圣光投射与命中爆点' }),
  59: Object.freeze({ style: 'projectile-impact', tone: 'holy', label: '圣光投射与命中爆点' }),
  60: Object.freeze({ style: 'melee-slash', tone: 'physical', label: '近战斩击' }),
  63: Object.freeze({ style: 'heal-aura', tone: 'heal', label: '治疗光环' }),
});

const TONE_LABELS = Object.freeze({
  arcane: '奥术',
  earth: '大地',
  fire: '火焰',
  heal: '治疗',
  holy: '圣光',
  nature: '自然',
  physical: '近战',
  song: '音律',
  water: '水流',
  wind: '疾风',
});

const FLOAT_JITTER = Object.freeze([-16, 12, -6, 20, 2, -22, 16, -10]);
const VFX_TYPES = new Set(['slash', 'projectile', 'burst', 'heal-aura']);
const VFX_DEFAULT_DURATION = Object.freeze({
  slash: 380,
  projectile: 280,
  burst: 480,
  'heal-aura': 980,
});

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function finiteNumber(value, fallback = null) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function nonNegativeAmount(value) {
  const number = finiteNumber(value, 0);
  return Math.max(0, Math.round(number));
}

function normalizeActorId(value) {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'bigint') {
    return value;
  }
  return null;
}

function sameActorId(left, right) {
  if (left === null || left === undefined || right === null || right === undefined) {
    return false;
  }
  return String(left) === String(right);
}

function normalizeText(value, maxLength = 80) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function safeSkillId(value) {
  const number = finiteNumber(value, null);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function toneLabel(tone) {
  return TONE_LABELS[tone] ?? '奥术';
}

function resolveSkillVfx({ skillId, skillName, effectKind, kind }) {
  const normalizedEffect = normalizeText(effectKind).toLowerCase();
  const normalizedKind = normalizeText(kind).toLowerCase();
  if (normalizedEffect === 'heal' || normalizedKind === 'heal') {
    return {
      style: 'heal-aura',
      tone: 'heal',
      label: '治疗光环',
      inferred: false,
    };
  }

  const rule = skillId !== null ? SKILL_VFX_RULES[skillId] : null;
  if (rule) {
    return { ...rule, inferred: false };
  }

  const name = skillName.toLowerCase();
  if (/治|愈|恢复|回复|保佑|守卫|赐福|再生/.test(name)) {
    return { style: 'heal-aura', tone: 'heal', label: '治疗光环', inferred: true };
  }
  if (/歌|音|曲|号角|旋律/.test(name)) {
    return {
      style: 'projectile-impact',
      tone: 'song',
      label: '音律投射与命中爆点',
      inferred: true,
    };
  }

  const elementMatchers = [
    ['fire', /火|焰|炎|焚|熔|燃/],
    ['water', /水|冰|霜|潮|浪/],
    ['wind', /风|雷|电|飓/],
    ['earth', /地|土|岩|石|震/],
    ['nature', /自然|藤|木|林|德鲁伊|兽/],
    ['holy', /阳|圣|光|天赐|神|佑/],
  ];
  for (const [tone, pattern] of elementMatchers) {
    if (pattern.test(name)) {
      return {
        style: 'projectile-impact',
        tone,
        label: `${toneLabel(tone)}投射与命中爆点`,
        inferred: true,
      };
    }
  }
  if (/斩|劈|猛击|重击|狂战|愤怒|呐喊|临界|近战|拳|踢|盾击/.test(name)) {
    return {
      style: 'melee-slash',
      tone: 'physical',
      label: '近战斩击',
      inferred: true,
    };
  }
  if (normalizedEffect === 'magic') {
    return {
      style: 'projectile-impact',
      tone: 'arcane',
      label: '奥术投射与命中爆点',
      inferred: true,
    };
  }
  return {
    style: 'projectile-impact',
    tone: 'arcane',
    label: '奥术投射与命中爆点',
    inferred: true,
  };
}

function uniqueActors(actorIds) {
  const seen = new Set();
  const unique = [];
  for (const actorId of actorIds) {
    const key = actorId === null || actorId === undefined
      ? '__missing__'
      : String(actorId);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(actorId);
  }
  return unique;
}

function buildVfxEntry(type, {
  actorId = null,
  fromId = null,
  toId = null,
  tone = 'physical',
  delayMs = 0,
  durationMs = VFX_DEFAULT_DURATION[type],
} = {}) {
  return {
    type,
    actorId,
    fromId,
    toId,
    tone,
    delayMs,
    durationMs,
    source: COMBAT_FEEDBACK_PROVENANCE.source,
  };
}

function attachMagicVisuals(vfx, resolver, context) {
  if (typeof resolver !== 'function') return;
  for (const entry of vfx) {
    const descriptor = {
      effectType: entry.type,
      style: context.style ?? entry.type,
      tone: context.tone ?? entry.tone,
      impactTone: entry.tone,
      skillId: context.skillId,
      skillName: context.skillName,
    };
    let visual = null;
    try {
      visual = resolver(descriptor);
    } catch {
      visual = null;
    }
    if (!visual || typeof visual !== 'object' || typeof visual.then === 'function') {
      continue;
    }
    entry.magicAsset = visual;
  }
}

export function buildCombatFeedback(payload, options = {}) {
  if (!isRecord(payload)) return null;
  const safeOptions = isRecord(options) ? options : {};
  const magicVisualResolver = typeof safeOptions.magicVisualResolver === 'function'
    ? safeOptions.magicVisualResolver
    : null;
  const attackerId = normalizeActorId(payload.attackerId);
  const targetId = normalizeActorId(payload.targetId);
  const selfId = normalizeActorId(safeOptions.selfId);
  const attackerName = normalizeText(payload.attackerName) || '未知单位';
  const targetName = normalizeText(payload.targetName) || '目标';
  const kindRaw = normalizeText(payload.kind).toLowerCase();
  const effectKindRaw = normalizeText(payload.effectKind).toLowerCase();
  const skillName = normalizeText(payload.skillName);
  const skillId = safeSkillId(payload.skillId);
  const isSkill = kindRaw === 'skill';
  const isHeal = effectKindRaw === 'heal' || kindRaw === 'heal';
  const isDodge = !isHeal && payload.hit === false;
  const critical = !isHeal && !isDodge && payload.critical === true;
  const defeated = payload.defeated === true;
  const attackerIsSelf = sameActorId(attackerId, selfId);
  const targetIsSelf = sameActorId(targetId, selfId);
  const playerHit = targetIsSelf && !attackerIsSelf && !isHeal;
  const damage = isHeal ? 0 : nonNegativeAmount(payload.damage);
  const heal = isHeal ? nonNegativeAmount(payload.heal) : 0;
  const targetActorId = targetId ?? attackerId;
  const mode = isHeal
    ? 'heal'
    : isSkill
      ? 'skill'
      : kindRaw === 'basic'
        ? 'basic'
        : 'unknown';

  const tags = [];
  if (isHeal) {
    tags.push('heal');
  } else if (isDodge) {
    tags.push('dodge');
    if (isSkill) tags.push('skill');
  } else {
    tags.push(isSkill ? 'skill-damage' : 'damage');
  }
  if (critical) tags.push('critical');
  if (defeated) tags.push('kill');
  if (playerHit) tags.push('player-hit');

  const skillVfx = isSkill || isHeal
    ? resolveSkillVfx({
      skillId,
      skillName,
      effectKind: effectKindRaw,
      kind: kindRaw,
    })
    : null;

  let tone = 'damage';
  let text = `-${damage}`;
  let badge = '';
  let durationMs = 950;
  if (isHeal) {
    tone = 'heal';
    text = `+${heal}`;
    badge = '治疗';
    durationMs = 1050;
  } else if (isDodge) {
    tone = 'dodge';
    text = '闪避';
    durationMs = 860;
  } else if (defeated) {
    tone = 'kill';
    badge = critical ? '击杀 · 暴击' : '击杀';
    durationMs = 1280;
  } else if (critical) {
    tone = 'critical';
    badge = skillName ? `暴击 · ${skillName}` : '暴击';
    durationMs = 1120;
  } else if (isSkill) {
    badge = skillName || '技能';
  }

  const amount = isHeal ? heal : damage;
  const float = {
    actorId: targetActorId,
    targetId,
    attackerId,
    role: playerHit ? 'player-hit' : isHeal ? 'heal-target' : 'target',
    tone,
    text,
    badge,
    amount,
    durationMs,
  };

  const vfx = [];
  if (isHeal) {
    const anchors = uniqueActors([targetId, attackerId]);
    if (anchors.length === 0) anchors.push(null);
    anchors.forEach((actorId, index) => {
      vfx.push(buildVfxEntry('heal-aura', {
        actorId,
        fromId: attackerId,
        toId: targetId,
        tone: 'heal',
        delayMs: index * 55,
        durationMs: 980,
      }));
    });
  } else if (isDodge) {
    vfx.push(buildVfxEntry('slash', {
      actorId: targetActorId,
      fromId: attackerId,
      tone: 'dodge',
      durationMs: 300,
    }));
  } else if (isSkill) {
    const impactTone = defeated ? 'kill' : critical ? 'critical' : skillVfx.tone;
    if (skillVfx.style === 'melee-slash') {
      vfx.push(buildVfxEntry('slash', {
        actorId: targetActorId,
        fromId: attackerId,
        tone: impactTone,
        durationMs: critical ? 420 : 380,
      }));
    } else {
      vfx.push(buildVfxEntry('projectile', {
        fromId: attackerId,
        toId: targetActorId,
        actorId: targetActorId,
        tone: impactTone,
        durationMs: 280,
      }));
      vfx.push(buildVfxEntry('burst', {
        actorId: targetActorId,
        fromId: attackerId,
        tone: impactTone,
        delayMs: 230,
        durationMs: 480,
      }));
    }
  } else {
    const impactTone = defeated ? 'kill' : critical ? 'critical' : 'physical';
    vfx.push(buildVfxEntry('slash', {
      actorId: targetActorId,
      fromId: attackerId,
      tone: impactTone,
      durationMs: critical ? 420 : 360,
    }));
  }
  attachMagicVisuals(vfx, magicVisualResolver, {
    style: skillVfx?.style ?? null,
    tone: skillVfx?.tone ?? (isDodge ? 'dodge' : isHeal ? 'heal' : 'physical'),
    skillId,
    skillName,
  });

  const degraded = (
    attackerId === null
    || targetId === null
    || mode === 'unknown'
    || (isSkill && skillId === null && !skillName)
    || Boolean(skillVfx?.inferred)
  );

  return {
    eventType: tags[0],
    tags,
    mode,
    degraded,
    attackerId,
    targetId,
    attackerName,
    targetName,
    skillId,
    skillName,
    damage,
    heal,
    critical,
    dodged: isDodge,
    defeated,
    playerHit,
    float,
    floats: [float],
    skillVfx,
    vfx,
    provenance: COMBAT_FEEDBACK_PROVENANCE,
  };
}

function safeCssToken(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const token = value.trim().toLowerCase();
  return /^[a-z0-9_-]+$/.test(token) ? token : fallback;
}

function clampDuration(value, fallback, minimum, maximum) {
  const number = finiteNumber(value, fallback);
  return Math.max(minimum, Math.min(maximum, Math.round(number)));
}

function delayValue(value, fallback = 0) {
  const number = finiteNumber(value, fallback);
  return Math.max(0, Math.min(2000, Math.round(number)));
}

function setCssVariable(element, name, value) {
  if (!element?.style?.setProperty) return;
  element.style.setProperty(name, value);
}

function removeCssVariable(element, name) {
  if (!element?.style?.removeProperty) return;
  element.style.removeProperty(name);
}

const VFX_CSS_VARIABLES = Object.freeze([
  '--fx-x',
  '--fx-y',
  '--fx-from-x',
  '--fx-from-y',
  '--fx-to-x',
  '--fx-to-y',
  '--fx-angle',
  '--fx-delay',
  '--fx-duration',
  '--fx-magic-image',
  '--fx-magic-size',
  '--fx-magic-position',
  '--fx-magic-blend',
]);

function safePositiveInteger(value) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

function safeMagicCrop(entry, width, height) {
  if (!entry || typeof entry !== 'object') return null;
  const x = Number(entry.x);
  const y = Number(entry.y);
  const cropWidth = safePositiveInteger(entry.width);
  const cropHeight = safePositiveInteger(entry.height);
  const column = Number(entry.column);
  const row = Number(entry.row);
  const columns = safePositiveInteger(entry.columns);
  const rows = safePositiveInteger(entry.rows);
  if (
    !Number.isInteger(x)
    || !Number.isInteger(y)
    || !cropWidth
    || !cropHeight
    || !Number.isInteger(column)
    || !Number.isInteger(row)
    || !columns
    || !rows
    || x < 0
    || y < 0
    || column < 0
    || row < 0
    || column >= columns
    || row >= rows
    || (width && x + cropWidth > width)
    || (height && y + cropHeight > height)
  ) {
    return null;
  }
  return {
    x,
    y,
    width: cropWidth,
    height: cropHeight,
    column,
    row,
    columns,
    rows,
  };
}

function safeMagicFrame(entry) {
  const rawUrl = typeof entry === 'string'
    ? entry.trim()
    : typeof entry?.url === 'string'
      ? entry.url.trim()
      : '';
  const match = /^\/api\/magic-assets\/textures\/([a-z0-9]+_\d{2}\.png)$/.exec(rawUrl);
  if (!match) return null;
  if (typeof entry === 'object' && entry.safe === false) return null;
  const width = typeof entry === 'object'
    ? safePositiveInteger(entry.width)
    : null;
  const height = typeof entry === 'object'
    ? safePositiveInteger(entry.height)
    : null;
  return {
    url: rawUrl,
    fileName: match[1],
    width,
    height,
    crop: safeMagicCrop(entry?.crop, width, height),
    blendMode: entry?.blendMode === 'screen' ? 'screen' : 'normal',
    safe: true,
  };
}

function safeMagicAsset(asset) {
  if (!asset || typeof asset !== 'object') return null;
  const rawFrames = Array.isArray(asset.frames) && asset.frames.length > 0
    ? asset.frames
    : [
      asset.url
      ?? asset.primaryFrameUrl,
    ];
  const seen = new Set();
  const frames = [];
  for (const entry of rawFrames) {
    const frame = safeMagicFrame(entry);
    if (!frame || seen.has(frame.url)) continue;
    seen.add(frame.url);
    frames.push(frame);
  }
  if (frames.length === 0) return null;
  const requestedDuration = Number(asset.frameDurationMs);
  const frameDurationMs = Number.isFinite(requestedDuration)
    ? Math.min(500, Math.max(60, Math.round(requestedDuration)))
    : 120;
  return {
    url: frames[0].url,
    fileName: frames[0].fileName,
    frames,
    frameDurationMs,
    source: typeof asset.provenance?.source === 'string'
      ? asset.provenance.source
      : 'client-grs-magic-png-resources',
  };
}

export function createCombatFeedbackRuntime({
  layer = null,
  projectActor = null,
  setTimeout: scheduleTimeout = null,
  clearTimeout: cancelTimeout = null,
} = {}) {
  const floatElements = layer?.querySelectorAll
    ? Array.from(layer.querySelectorAll('[data-combat-slot="float"]'))
    : [];
  const vfxElements = layer?.querySelectorAll
    ? Array.from(layer.querySelectorAll('[data-combat-slot="vfx"]'))
    : [];
  const projector = typeof projectActor === 'function' ? projectActor : () => null;
  const setTimer = typeof scheduleTimeout === 'function'
    ? scheduleTimeout
    : (callback, delay) => globalThis.setTimeout(callback, delay);
  const clearTimer = typeof cancelTimeout === 'function'
    ? cancelTimeout
    : (timer) => globalThis.clearTimeout(timer);

  function makeSlot(element, kind) {
    return {
      element,
      kind,
      active: false,
      token: 0,
      timer: null,
      frameTimer: null,
      frameIndex: 0,
      phaseCount: 0,
      valueElement: kind === 'float'
        ? element.querySelector?.('.combat-float-value') ?? null
        : null,
      badgeElement: kind === 'float'
        ? element.querySelector?.('.combat-float-badge') ?? null
        : null,
    };
  }

  const floatSlots = floatElements.map((element) => makeSlot(element, 'float'));
  const vfxSlots = vfxElements.map((element) => makeSlot(element, 'vfx'));
  let floatCursor = 0;
  let vfxCursor = 0;
  let floatSequence = 0;

  function project(actorId) {
    if (actorId === null || actorId === undefined) return null;
    let projected;
    try {
      projected = projector(actorId);
    } catch {
      return null;
    }
    if (!projected || typeof projected !== 'object' || projected.visible === false) {
      return null;
    }
    const x = finiteNumber(projected.x, null);
    const y = finiteNumber(projected.y, null);
    if (x === null || y === null) return null;
    return { x, y };
  }

  function pickSlot(pool, cursorKey) {
    if (pool.length === 0) return null;
    const start = cursorKey === 'float' ? floatCursor : vfxCursor;
    for (let offset = 0; offset < pool.length; offset += 1) {
      const index = (start + offset) % pool.length;
      if (!pool[index].active) {
        if (cursorKey === 'float') floatCursor = (index + 1) % pool.length;
        else vfxCursor = (index + 1) % pool.length;
        return pool[index];
      }
    }
    const index = start % pool.length;
    if (cursorKey === 'float') floatCursor = (index + 1) % pool.length;
    else vfxCursor = (index + 1) % pool.length;
    return pool[index];
  }

  function releaseTimer(slot) {
    if (slot.timer === null) return;
    clearTimer(slot.timer);
    slot.timer = null;
  }

  function releaseFrameTimer(slot) {
    if (slot.frameTimer === null) return;
    clearTimer(slot.frameTimer);
    slot.frameTimer = null;
  }

  function resetSlot(slot, { resetPhase = false } = {}) {
    releaseTimer(slot);
    releaseFrameTimer(slot);
    slot.token += 1;
    slot.frameIndex = 0;
    slot.active = false;
    const { element } = slot;
    element.dataset.active = 'false';
    element.dataset.phase = 'a';
    delete element.dataset.actorId;
    delete element.dataset.fromId;
    delete element.dataset.skillId;
    delete element.dataset.tone;
    delete element.dataset.vfx;
    delete element.dataset.visualSource;
    delete element.dataset.magicAsset;
    delete element.dataset.magicFrameIndex;
    delete element.dataset.magicBlend;
    delete element.dataset.magicCrop;
    if (slot.kind === 'float') {
      if (slot.valueElement) slot.valueElement.textContent = '';
      if (slot.badgeElement) slot.badgeElement.textContent = '';
      removeCssVariable(element, '--combat-x');
      removeCssVariable(element, '--combat-y');
      removeCssVariable(element, '--combat-duration');
    } else {
      for (const variable of VFX_CSS_VARIABLES) {
        removeCssVariable(element, variable);
      }
    }
    if (resetPhase) slot.phaseCount = 0;
  }

  function activateSlot(slot, totalDurationMs) {
    releaseTimer(slot);
    releaseFrameTimer(slot);
    slot.token += 1;
    const token = slot.token;
    const phase = slot.phaseCount % 2 === 0 ? 'a' : 'b';
    slot.phaseCount += 1;
    slot.active = true;
    slot.element.dataset.active = 'true';
    slot.element.dataset.phase = phase;
    slot.timer = setTimer(() => {
      if (slot.token !== token) return;
      slot.timer = null;
      resetSlot(slot);
    }, Math.max(16, Math.round(totalDurationMs)));
    return token;
  }

  function applyMagicFrame(slot, magicAsset, frameIndex) {
    const frame = magicAsset.frames[frameIndex];
    const visualStyle = magicFrameVisualStyle(frame);
    slot.frameIndex = frameIndex;
    slot.element.dataset.magicAsset = frame.fileName;
    slot.element.dataset.magicFrameIndex = String(frameIndex);
    slot.element.dataset.magicBlend = visualStyle.blendMode;
    if (frame.crop) {
      slot.element.dataset.magicCrop = [
        frame.crop.x,
        frame.crop.y,
        frame.crop.width,
        frame.crop.height,
      ].join(',');
    } else {
      delete slot.element.dataset.magicCrop;
    }
    setCssVariable(slot.element, '--fx-magic-image', `url("${frame.url}")`);
    setCssVariable(slot.element, '--fx-magic-size', visualStyle.backgroundSize);
    setCssVariable(
      slot.element,
      '--fx-magic-position',
      visualStyle.backgroundPosition,
    );
    setCssVariable(slot.element, '--fx-magic-blend', visualStyle.blendMode);
  }

  function startMagicFrameSequence(slot, magicAsset, token, delayMs) {
    releaseFrameTimer(slot);
    applyMagicFrame(slot, magicAsset, 0);
    if (magicAsset.frames.length < 2) return;

    let frameIndex = 0;
    const scheduleNext = () => {
      if (slot.token !== token || !slot.active) return;
      frameIndex = (frameIndex + 1) % magicAsset.frames.length;
      applyMagicFrame(slot, magicAsset, frameIndex);
      slot.frameTimer = setTimer(scheduleNext, magicAsset.frameDurationMs);
    };
    const initialDelay = Math.max(0, Number(delayMs) || 0)
      + magicAsset.frameDurationMs;
    slot.frameTimer = setTimer(scheduleNext, initialDelay);
  }

  function populateFloatSlot(slot, spec, float, projected) {
    const durationMs = clampDuration(float.durationMs, 950, 250, 5000);
    const jitter = FLOAT_JITTER[floatSequence % FLOAT_JITTER.length];
    floatSequence += 1;
    const actorId = float.actorId ?? spec.targetId ?? spec.attackerId;
    const { element } = slot;
    element.dataset.tone = safeCssToken(float.tone, 'damage');
    element.dataset.actorId = actorId === null || actorId === undefined
      ? ''
      : String(actorId);
    element.dataset.visualSource =
      spec.provenance?.source ?? COMBAT_FEEDBACK_PROVENANCE.source;
    if (slot.valueElement) {
      slot.valueElement.textContent = typeof float.text === 'string'
        ? float.text
        : String(float.text ?? '');
    }
    if (slot.badgeElement) {
      slot.badgeElement.textContent = typeof float.badge === 'string'
        ? float.badge
        : String(float.badge ?? '');
    }
    setCssVariable(
      element,
      '--combat-x',
      `${(projected.x + jitter).toFixed(1)}px`,
    );
    setCssVariable(element, '--combat-y', `${(projected.y - 12).toFixed(1)}px`);
    setCssVariable(element, '--combat-duration', `${durationMs}ms`);
    activateSlot(slot, durationMs + 80);
  }

  function populateVfxSlot(slot, spec, effect, projected) {
    const type = safeCssToken(effect.type, 'burst');
    const durationMs = clampDuration(
      effect.durationMs,
      VFX_DEFAULT_DURATION[type] ?? 400,
      120,
      3000,
    );
    const delayMs = delayValue(effect.delayMs, 0);
    const { element } = slot;
    const actorId = effect.actorId ?? spec.targetId ?? spec.attackerId;
    element.dataset.vfx = type;
    element.dataset.tone = safeCssToken(
      effect.tone,
      type === 'heal-aura' ? 'heal' : 'physical',
    );
    element.dataset.actorId = actorId === null || actorId === undefined
      ? ''
      : String(actorId);
    element.dataset.fromId = effect.fromId === null || effect.fromId === undefined
      ? ''
      : String(effect.fromId);
    delete element.dataset.skillId;
    if (spec.skillId !== null && spec.skillId !== undefined) {
      element.dataset.skillId = String(spec.skillId);
    }
    delete element.dataset.magicAsset;
    delete element.dataset.magicFrameIndex;
    delete element.dataset.magicBlend;
    delete element.dataset.magicCrop;
    const magicAsset = safeMagicAsset(effect.magicAsset);
    element.dataset.visualSource = magicAsset
      ? magicAsset.source
      : spec.provenance?.source ?? COMBAT_FEEDBACK_PROVENANCE.source;
    for (const variable of VFX_CSS_VARIABLES) {
      removeCssVariable(element, variable);
    }
    const x = projected.x;
    const y = projected.y;
    if (type === 'projectile') {
      const from = projected.from;
      const to = projected.to;
      const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
      setCssVariable(element, '--fx-from-x', `${from.x.toFixed(1)}px`);
      setCssVariable(element, '--fx-from-y', `${from.y.toFixed(1)}px`);
      setCssVariable(element, '--fx-to-x', `${to.x.toFixed(1)}px`);
      setCssVariable(element, '--fx-to-y', `${to.y.toFixed(1)}px`);
      setCssVariable(element, '--fx-angle', `${angle.toFixed(1)}deg`);
    } else {
      const verticalOffset = type === 'heal-aura' ? 26 : type === 'slash' ? 22 : 18;
      setCssVariable(element, '--fx-x', `${x.toFixed(1)}px`);
      setCssVariable(element, '--fx-y', `${(y + verticalOffset).toFixed(1)}px`);
      const origin = projected.origin;
      const angle = origin
        ? Math.atan2(y - origin.y, x - origin.x) * 180 / Math.PI
        : -28;
      setCssVariable(element, '--fx-angle', `${angle.toFixed(1)}deg`);
    }
    setCssVariable(element, '--fx-delay', `${delayMs}ms`);
    setCssVariable(element, '--fx-duration', `${durationMs}ms`);
    const token = activateSlot(slot, delayMs + durationMs + 80);
    if (magicAsset) {
      startMagicFrameSequence(slot, magicAsset, token, delayMs);
    }
  }

  function play(spec) {
    const result = { floats: 0, vfx: 0, skipped: 0 };
    if (!layer || !isRecord(spec)) return result;

    if (typeof spec.provenance?.source === 'string') {
      layer.dataset.visualSource = spec.provenance.source;
    }

    const floats = Array.isArray(spec.floats)
      ? spec.floats
      : isRecord(spec.float)
        ? [spec.float]
        : [];
    for (const float of floats) {
      if (!isRecord(float)) {
        result.skipped += 1;
        continue;
      }
      const actorId = float.actorId ?? spec.targetId ?? spec.attackerId;
      const projected = project(actorId);
      if (!projected) {
        result.skipped += 1;
        continue;
      }
      const slot = pickSlot(floatSlots, 'float');
      if (!slot) {
        result.skipped += 1;
        continue;
      }
      populateFloatSlot(slot, spec, float, projected);
      result.floats += 1;
    }

    const effects = Array.isArray(spec.vfx) ? spec.vfx : [];
    for (const effect of effects) {
      if (!isRecord(effect)) {
        result.skipped += 1;
        continue;
      }
      const type = safeCssToken(effect.type, '');
      if (!VFX_TYPES.has(type)) {
        result.skipped += 1;
        continue;
      }

      if (type === 'projectile') {
        const from = project(effect.fromId ?? spec.attackerId);
        const to = project(
          effect.toId ?? effect.actorId ?? spec.targetId ?? spec.attackerId,
        );
        if (!from || !to) {
          result.skipped += 1;
          continue;
        }
        const slot = pickSlot(vfxSlots, 'vfx');
        if (!slot) {
          result.skipped += 1;
          continue;
        }
        populateVfxSlot(slot, spec, effect, {
          x: to.x,
          y: to.y,
          from: { x: from.x, y: from.y + 20 },
          to: { x: to.x, y: to.y + 20 },
        });
      } else {
        const actorId = effect.actorId ?? spec.targetId ?? spec.attackerId;
        const projected = project(actorId);
        if (!projected) {
          result.skipped += 1;
          continue;
        }
        const from = project(effect.fromId ?? spec.attackerId);
        const slot = pickSlot(vfxSlots, 'vfx');
        if (!slot) {
          result.skipped += 1;
          continue;
        }
        populateVfxSlot(slot, spec, effect, {
          x: projected.x,
          y: projected.y,
          origin: from,
        });
      }
      result.vfx += 1;
    }
    return result;
  }

  function clear() {
    floatCursor = 0;
    vfxCursor = 0;
    floatSequence = 0;
    for (const slot of floatSlots) resetSlot(slot, { resetPhase: true });
    for (const slot of vfxSlots) resetSlot(slot, { resetPhase: true });
    if (layer?.dataset) delete layer.dataset.visualSource;
  }

  function snapshot() {
    return {
      capacity: {
        floats: floatSlots.length,
        vfx: vfxSlots.length,
        total: floatSlots.length + vfxSlots.length,
      },
      active: {
        floats: floatSlots.filter((slot) => slot.active).length,
        vfx: vfxSlots.filter((slot) => slot.active).length,
      },
    };
  }

  clear();
  return { play, clear, destroy: clear, snapshot };
}
