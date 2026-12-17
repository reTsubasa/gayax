import { magicFrameVisualStyle } from './magic-assets.js';

export const COMBAT_FEEDBACK_PROVENANCE = Object.freeze({
  source: 'web-replica-temporary',
  visualKind: 'temporary-web-vfx',
  originalAssetStatus: 'MAGIC_GRS_NOT_RUNTIME_INTEGRATED',
  note:
    '临时 Web 战斗表现层；技能特效按技能分类映射，尚未接入原版 magic.grs / magic_png.grs 精确动画序列。',
});

export const ART_COMBAT_FEEDBACK_PROVENANCE = Object.freeze({
  source: 'gayax-combat-art',
  visualKind: 'original-art-stage-png-and-wav',
  originalAssetStatus: 'ART_STAGE_PNG_AND_WAV_INTEGRATED',
  note:
    '按服务端 500ms 脉冲与客户端 Art visual 起点/持续时间播放原版 magic PNG 帧与 sounds.grs WAV；start/charge/end 阶段基线仍显式标注 Web fallback，无 Art 时回退到临时 VFX。',
});

export const COMBAT_FLOAT_CAPACITY = 24;
export const COMBAT_VFX_CAPACITY = 16;
export const COMBAT_FX_CAPACITY = COMBAT_FLOAT_CAPACITY + COMBAT_VFX_CAPACITY;
export const COMBAT_FEEDBACK_READABILITY_MODE = 'web-replica-readable-vfx-v3';
export const WEB_COMBAT_FEEDBACK_TIMELINE_MS = 320;
export const WEB_COMBAT_FACTOR_PROVENANCE = 'web-readable-accelerated-art-timeline';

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
const FLOAT_HEAD_CLEARANCE_PX = 66;
const FLOAT_VIEWPORT_MARGIN_X = 92;
const FLOAT_VIEWPORT_MARGIN_TOP = 110;
const FLOAT_VIEWPORT_MARGIN_BOTTOM = 68;
const VFX_VIEWPORT_MARGIN_X = 96;
const VFX_VIEWPORT_MARGIN_TOP = 110;
const VFX_VIEWPORT_MARGIN_BOTTOM = 122;
const PROJECTILE_VIEWPORT_MARGIN = 64;
const ART_VISUAL_MAX_DURATION_MS = 30000;
const ART_TIMING_MAX_MS = 60000;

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

function isMissReason(value) {
  const token = normalizeText(value, 80).toLowerCase();
  if (!token) return false;
  return token === '未命中'
    || /\bmiss(?:ed)?\b/.test(token)
    || /落空|未命中/.test(token);
}

function isExplicitMiss(payload) {
  if (payload.miss === true || payload.missed === true) return true;
  return ['outcome', 'result', 'reason'].some((field) => (
    isMissReason(payload[field])
  ));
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

function safeArtSoundUrl(value) {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  return /^\/api\/combat-art\/sounds\/[A-Za-z0-9_]+\.wav$/.test(url)
    ? url
    : null;
}

function safeArtVisual(visual) {
  if (!isRecord(visual)) return null;
  const visualId = finiteNumber(visual.visualId, null);
  if (!Number.isInteger(visualId) || visualId <= 0) return null;
  const frameDurationMs = finiteNumber(visual.frameDurationMs, null);
  return {
    visualId,
    slot: finiteNumber(visual.slot, 0),
    status: visual.status === 'resolved' ? 'resolved' : 'missing',
    startMs: Math.max(0, Math.min(30000, Math.round(
      finiteNumber(visual.startMs, 0),
    ))),
    durationMs: Math.max(120, Math.min(30000, Math.round(
      finiteNumber(visual.durationMs, 300),
    ))),
    frameDurationMs: frameDurationMs === null
      ? 120
      : Math.max(60, Math.min(500, Math.round(frameDurationMs))),
  };
}

function attachArtVisual(entry, visualResolver, context) {
  if (typeof visualResolver !== 'function') return;
  let visual;
  try {
    visual = visualResolver({
      visualId: context.visualId,
      effectType: entry.type,
      style: entry.type,
      tone: entry.tone,
      impactTone: entry.tone,
      frameDurationMs: context.frameDurationMs,
      timingSource: 'web-replica-art-stage',
      artId: context.artId,
      stage: context.stage,
    });
  } catch {
    visual = null;
  }
  if (!visual || typeof visual !== 'object' || typeof visual.then === 'function') {
    return;
  }
  entry.magicAsset = {
    ...visual,
    frameDurationMs: context.frameDurationMs,
    loop: false,
    timingSource: 'web-replica-art-stage',
  };
}

function buildArtFeedback(
  artPlan,
  {
    attackerId,
    targetId,
    tone,
    visualResolver,
  } = {},
) {
  const stages = Array.isArray(artPlan.stages) ? artPlan.stages : [];
  const fallbackTone = safeCssToken(tone, 'arcane');
  const vfx = [];
  const audio = [];
  for (const stage of stages) {
    if (!isRecord(stage)) continue;
    const delayMs = artDelayValue(stage.delayMs, 0);
    const soundUrl = safeArtSoundUrl(stage.sound?.url);
    if (soundUrl && stage.sound?.status === 'resolved') {
      audio.push({
        url: soundUrl,
        delayMs,
        stage: normalizeText(stage.name, 24),
        soundId: finiteNumber(stage.soundId, null),
        volume: 1,
        source: 'gayax-combat-art',
      });
    }
    if (!Array.isArray(stage.visuals)) continue;
    for (const rawVisual of stage.visuals) {
      const visual = safeArtVisual(rawVisual);
      if (!visual || visual.status !== 'resolved') continue;
      const anchor = normalizeText(stage.anchor, 24).toLowerCase();
      const vfxType = safeCssToken(
        stage.vfxType,
        stage.name === 'hit' || stage.name === 'end'
          ? 'burst'
          : stage.name === 'bullet'
            ? 'projectile'
            : 'burst',
      );
      const isProjectile = vfxType === 'projectile'
        || anchor === 'projectile';
      const onTarget = anchor === 'target';
      const actorId = isProjectile || onTarget ? targetId : attackerId;
      const entry = buildVfxEntry(vfxType, {
        actorId,
        fromId: attackerId,
        toId: isProjectile || onTarget ? targetId : attackerId,
        tone: fallbackTone,
        delayMs,
        durationMs: visual.durationMs,
      });
      entry.source = 'gayax-combat-art';
      entry.art = {
        artId: finiteNumber(artPlan.artId, null),
        stage: normalizeText(stage.name, 24),
        visualId: visual.visualId,
        visualSlot: visual.slot,
        start: finiteNumber(rawVisual.start, 0),
        end: finiteNumber(rawVisual.end, 0),
        startMs: visual.startMs,
        delaySource: normalizeText(stage.delaySource, 40),
      };
      attachArtVisual(entry, visualResolver, {
        artId: artPlan.artId,
        stage: stage.name,
        visualId: visual.visualId,
        frameDurationMs: visual.frameDurationMs,
      });
      vfx.push(entry);
    }
  }
  return { vfx, audio };
}

function summarizeArtPlan(artPlan, vfx, audio) {
  return {
    artId: artPlan.artId,
    skillId: artPlan.skillId,
    selectionSource: artPlan.selectionSource ?? null,
    name: artPlan.name ?? null,
    hitAtMs: artDelayValue(artPlan.timeline?.hitAtMs, 0),
    stageTiming: artPlan.timeline?.hitAtSource ?? 'web-replica-ordered-fallback',
    visualCount: vfx.length,
    audioCount: audio.length,
    resolvedVisualCount: (artPlan.stages ?? [])
      .flatMap((stage) => stage.visuals ?? [])
      .filter((visual) => visual.status === 'resolved')
      .length,
    resolvedSoundCount: (artPlan.stages ?? [])
      .filter((stage) => stage.sound?.status === 'resolved')
      .length,
  };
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
  const isMiss = !isHeal
    && payload.hit !== true
    && isExplicitMiss(payload);
  const isDodge = !isHeal && !isMiss && payload.hit === false;
  const critical = !isHeal && !isMiss && !isDodge && payload.critical === true;
  const defeated = payload.defeated === true
    && !isHeal
    && !isMiss
    && !isDodge;
  const attackerIsSelf = sameActorId(attackerId, selfId);
  const targetIsSelf = sameActorId(targetId, selfId);
  const playerHit = targetIsSelf && !attackerIsSelf && !isHeal;
  const playerDefeated = defeated && targetIsSelf;
  const targetDefeated = defeated && !targetIsSelf;
  const artPlan = (
    isRecord(payload.artPlan)
    && payload.artPlan.ok === true
    && payload.hit !== false
    && !isMiss
  )
    ? payload.artPlan
    : null;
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
  let outcome = 'damage';
  if (isHeal) {
    tags.push('heal');
    outcome = 'heal';
  } else if (isMiss) {
    tags.push('miss');
    if (isSkill) tags.push('skill');
    outcome = 'miss';
  } else if (isDodge) {
    tags.push('dodge');
    if (isSkill) tags.push('skill');
    outcome = 'dodge';
  } else {
    tags.push(isSkill ? 'skill-damage' : 'damage');
    if (playerDefeated) outcome = 'defeat';
    else if (targetDefeated) outcome = 'kill';
    else if (critical) outcome = 'critical';
  }
  if (critical) tags.push('critical');
  if (defeated) tags.push(playerDefeated ? 'defeat' : 'kill');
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
  } else if (isMiss) {
    tone = 'miss';
    text = '未命中';
    durationMs = 860;
  } else if (isDodge) {
    tone = 'dodge';
    text = '闪避';
    durationMs = 860;
  } else if (playerDefeated) {
    tone = 'defeat';
    badge = critical ? '阵亡 · 暴击' : '阵亡';
    durationMs = 1280;
  } else if (targetDefeated) {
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
  } else if (isMiss || isDodge) {
    vfx.push(buildVfxEntry('slash', {
      actorId: targetActorId,
      fromId: attackerId,
      tone: isMiss ? 'miss' : 'dodge',
      durationMs: 300,
    }));
  } else if (isSkill) {
    const impactTone = playerDefeated
      ? 'defeat'
      : targetDefeated
        ? 'kill'
        : critical
          ? 'critical'
          : skillVfx.tone;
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
    const impactTone = playerDefeated
      ? 'defeat'
      : targetDefeated
        ? 'kill'
        : critical
          ? 'critical'
          : 'physical';
    vfx.push(buildVfxEntry('slash', {
      actorId: targetActorId,
      fromId: attackerId,
      tone: impactTone,
      durationMs: critical ? 420 : 360,
    }));
  }
  attachMagicVisuals(vfx, magicVisualResolver, {
    style: skillVfx?.style ?? null,
    tone: skillVfx?.tone
      ?? (isMiss ? 'miss' : isDodge ? 'dodge' : isHeal ? 'heal' : 'physical'),
    skillId,
    skillName,
  });

  const artFeedback = artPlan
    ? buildArtFeedback(artPlan, {
        attackerId,
        targetId,
        tone: playerDefeated
          ? 'defeat'
          : targetDefeated
            ? 'kill'
            : critical
              ? 'critical'
              : skillVfx?.tone ?? (isHeal ? 'heal' : 'arcane'),
        visualResolver: magicVisualResolver,
      })
    : { vfx: [], audio: [] };
  if (artFeedback.vfx.length > 0) {
    vfx.splice(0, vfx.length, ...artFeedback.vfx);
  }
  if (artPlan) {
    const hitDelayMs = artDelayValue(artPlan.timeline?.hitAtMs, 0);
    if (hitDelayMs > 0) {
      float.delayMs = hitDelayMs;
    }
  }

  const artVisuals = artPlan
    ? (Array.isArray(artPlan.stages) ? artPlan.stages : [])
      .flatMap((stage) => (
        Array.isArray(stage?.visuals) ? stage.visuals : []
      ))
    : [];
  const hasUnresolvedArtVisuals = artVisuals.some((visual) => (
    visual?.status !== 'resolved'
  ));
  const degraded = artPlan
    ? artFeedback.vfx.length === 0 || hasUnresolvedArtVisuals
    : (
        attackerId === null
        || targetId === null
        || mode === 'unknown'
        || (isSkill && skillId === null && !skillName)
        || Boolean(skillVfx?.inferred)
      );
  const artProvenance = artFeedback.vfx.length > 0
    ? ART_COMBAT_FEEDBACK_PROVENANCE
    : COMBAT_FEEDBACK_PROVENANCE;

  return {
    eventType: tags[0],
    tags,
    outcome,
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
    missed: isMiss,
    dodged: isDodge,
    defeated,
    playerDefeated,
    targetDefeated,
    playerHit,
    float,
    floats: [float],
    skillVfx,
    vfx,
    ...(artPlan
      ? {
          art: summarizeArtPlan(artPlan, artFeedback.vfx, artFeedback.audio),
          audio: artFeedback.audio,
        }
      : {}),
    provenance: artProvenance,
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

function clampCoordinate(value, minimum, maximum) {
  if (maximum < minimum) return (minimum + maximum) / 2;
  return Math.max(minimum, Math.min(maximum, value));
}

function layerViewport(layer) {
  const windowWidth = finiteNumber(globalThis.innerWidth, 0);
  const windowHeight = finiteNumber(globalThis.innerHeight, 0);
  if (windowWidth > 0 && windowHeight > 0) {
    return { width: windowWidth, height: windowHeight };
  }
  const width = finiteNumber(layer?.clientWidth, 0);
  const height = finiteNumber(layer?.clientHeight, 0);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

function clampPointToViewport(
  point,
  viewport,
  {
    marginX,
    marginTop,
    marginBottom,
  },
) {
  if (!viewport) return { x: point.x, y: point.y };
  const x = clampCoordinate(
    point.x,
    marginX,
    viewport.width - marginX,
  );
  const y = clampCoordinate(
    point.y,
    marginTop,
    viewport.height - marginBottom,
  );
  return { x, y };
}

function delayValue(value, fallback = 0) {
  const number = finiteNumber(value, fallback);
  return Math.max(0, Math.min(2000, Math.round(number)));
}

function artDelayValue(value, fallback = 0) {
  const number = finiteNumber(value, fallback);
  return Math.max(0, Math.min(ART_TIMING_MAX_MS, Math.round(number)));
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
    loop: asset.loop !== false,
    source: typeof asset.provenance?.source === 'string'
      ? asset.provenance.source
      : 'client-grs-magic-png-resources',
  };
}

export function createCombatFeedbackRuntime({
  layer = null,
  projectActor = null,
  playSound = null,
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
  const soundPlayer = typeof playSound === 'function' ? playSound : null;
  const audioTimers = new Set();
  let audioGeneration = 0;

  function makeSlot(element, kind) {
    return {
      element,
      kind,
      active: false,
      reserved: false,
      pendingPhase: null,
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
  if (layer?.dataset) {
    layer.dataset.readability = COMBAT_FEEDBACK_READABILITY_MODE;
  }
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
      if (!pool[index].reserved) {
        if (cursorKey === 'float') floatCursor = (index + 1) % pool.length;
        else vfxCursor = (index + 1) % pool.length;
        return pool[index];
      }
    }
    const index = start % pool.length;
    if (cursorKey === 'float') floatCursor = (index + 1) % pool.length;
    else vfxCursor = (index + 1) % pool.length;
    const reused = pool[index];
    resetSlot(reused);
    return reused;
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
    slot.reserved = false;
    slot.pendingPhase = null;
    const { element } = slot;
    element.dataset.active = 'false';
    delete element.dataset.pending;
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
    delete element.dataset.artId;
    delete element.dataset.artStage;
    delete element.dataset.artVisualId;
    delete element.dataset.artVisualSlot;
    delete element.dataset.originalDelayMs;
    delete element.dataset.webDelayMs;
    delete element.dataset.timingMode;
    if (slot.kind === 'float') {
      if (slot.valueElement) slot.valueElement.textContent = '';
      if (slot.badgeElement) slot.badgeElement.textContent = '';
      removeCssVariable(element, '--combat-x');
      removeCssVariable(element, '--combat-y');
      removeCssVariable(element, '--combat-duration');
      removeCssVariable(element, '--combat-delay');
    } else {
      for (const variable of VFX_CSS_VARIABLES) {
        removeCssVariable(element, variable);
      }
    }
    if (resetPhase) slot.phaseCount = 0;
  }

  function reserveSlot(slot) {
    releaseTimer(slot);
    releaseFrameTimer(slot);
    slot.token += 1;
    slot.active = false;
    slot.reserved = true;
    slot.pendingPhase = slot.phaseCount % 2 === 0 ? 'a' : 'b';
    slot.phaseCount += 1;
    slot.element.dataset.active = 'false';
    slot.element.dataset.phase = slot.pendingPhase;
    return slot.token;
  }

  function activateSlot(slot, totalDurationMs, reservedToken = null) {
    releaseTimer(slot);
    releaseFrameTimer(slot);
    if (reservedToken === null) {
      slot.token += 1;
    } else if (slot.token !== reservedToken) {
      return null;
    }
    const token = slot.token;
    const phase = reservedToken === null
      ? null
      : slot.pendingPhase;
    slot.pendingPhase = null;
    if (phase === null) {
      const nextPhase = slot.phaseCount % 2 === 0 ? 'a' : 'b';
      slot.phaseCount += 1;
      slot.element.dataset.phase = nextPhase;
    } else {
      slot.element.dataset.phase = phase;
    }
    slot.active = true;
    slot.reserved = true;
    slot.element.dataset.active = 'true';
    delete slot.element.dataset.pending;
    slot.timer = setTimer(() => {
      if (slot.token !== token) return;
      slot.timer = null;
      resetSlot(slot);
    }, Math.max(16, Math.round(totalDurationMs)));
    return token;
  }

  function visualTimelineScale(spec, floats, effects) {
    let latestOriginalMs = 0;
    for (const float of floats) {
      if (!isRecord(float)) continue;
      latestOriginalMs = Math.max(
        latestOriginalMs,
        artDelayValue(float.delayMs, 0),
      );
    }
    for (const effect of effects) {
      if (!isRecord(effect) || !isRecord(effect.art)) continue;
      latestOriginalMs = Math.max(
        latestOriginalMs,
        artDelayValue(effect.delayMs, 0)
          + artDelayValue(effect.art.startMs, 0),
      );
    }
    if (latestOriginalMs <= WEB_COMBAT_FEEDBACK_TIMELINE_MS) return 1;
    return WEB_COMBAT_FEEDBACK_TIMELINE_MS / latestOriginalMs;
  }

  function webVisualDelay(originalDelayMs, scale) {
    const original = artDelayValue(originalDelayMs, 0);
    if (original <= 0) return 0;
    return Math.min(
      WEB_COMBAT_FEEDBACK_TIMELINE_MS,
      Math.max(1, Math.round(original * scale)),
    );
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
    const lastFrameIndex = magicAsset.frames.length - 1;
    const scheduleNext = () => {
      if (slot.token !== token || !slot.active) return;
      if (frameIndex >= lastFrameIndex) {
        if (!magicAsset.loop) {
          slot.frameTimer = null;
          return;
        }
        frameIndex = 0;
      } else {
        frameIndex += 1;
      }
      applyMagicFrame(slot, magicAsset, frameIndex);
      if (!magicAsset.loop && frameIndex >= lastFrameIndex) {
        slot.frameTimer = null;
        return;
      }
      slot.frameTimer = setTimer(scheduleNext, magicAsset.frameDurationMs);
    };
    const initialDelay = Math.max(0, Number(delayMs) || 0)
      + magicAsset.frameDurationMs;
    slot.frameTimer = setTimer(scheduleNext, initialDelay);
  }

  function populateFloatSlot(slot, spec, float, projected, viewport) {
    const durationMs = clampDuration(float.durationMs, 950, 250, 5000);
    const originalDelayMs = artDelayValue(float.delayMs, 0);
    const delayMs = 0;
    const jitter = FLOAT_JITTER[floatSequence % FLOAT_JITTER.length];
    floatSequence += 1;
    const actorId = float.actorId ?? spec.targetId ?? spec.attackerId;
    const { element } = slot;
    const positioned = clampPointToViewport(
      {
        x: projected.x + jitter,
        y: projected.y - FLOAT_HEAD_CLEARANCE_PX,
      },
      viewport,
      {
        marginX: FLOAT_VIEWPORT_MARGIN_X,
        marginTop: FLOAT_VIEWPORT_MARGIN_TOP,
        marginBottom: FLOAT_VIEWPORT_MARGIN_BOTTOM,
      },
    );
    element.dataset.tone = safeCssToken(float.tone, 'damage');
    element.dataset.actorId = actorId === null || actorId === undefined
      ? ''
      : String(actorId);
    element.dataset.visualSource =
      spec.provenance?.source ?? COMBAT_FEEDBACK_PROVENANCE.source;
    element.dataset.readability = COMBAT_FEEDBACK_READABILITY_MODE;
    element.dataset.originalDelayMs = String(originalDelayMs);
    element.dataset.webDelayMs = '0';
    element.dataset.timingMode = originalDelayMs > 0
      ? WEB_COMBAT_FACTOR_PROVENANCE
      : 'original-timing';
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
      `${positioned.x.toFixed(1)}px`,
    );
    setCssVariable(element, '--combat-y', `${positioned.y.toFixed(1)}px`);
    setCssVariable(element, '--combat-duration', `${durationMs}ms`);
    setCssVariable(element, '--combat-delay', `${delayMs}ms`);
    reserveSlot(slot);
    activateSlot(slot, durationMs + 80, slot.token);
  }

  function populateVfxSlot(
    slot,
    spec,
    effect,
    initialProjected,
    resolveProjected,
    viewport,
    timelineScale,
  ) {
    const type = safeCssToken(effect.type, 'burst');
    const durationMs = clampDuration(
      effect.durationMs,
      VFX_DEFAULT_DURATION[type] ?? 400,
      120,
      ART_VISUAL_MAX_DURATION_MS,
    );
    const originalDelayMs = effect.art
      ? artDelayValue(
          artDelayValue(effect.delayMs, 0)
          + artDelayValue(effect.art.startMs, 0),
          0,
        )
      : delayValue(effect.delayMs, 0);
    const delayMs = webVisualDelay(originalDelayMs, timelineScale);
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
    delete element.dataset.artId;
    delete element.dataset.artStage;
    delete element.dataset.artVisualId;
    delete element.dataset.artVisualSlot;
    if (isRecord(effect.art)) {
      const artId = finiteNumber(effect.art.artId, null);
      const visualId = finiteNumber(effect.art.visualId, null);
      const visualSlot = finiteNumber(effect.art.visualSlot, null);
      if (artId !== null) element.dataset.artId = String(artId);
      if (typeof effect.art.stage === 'string' && effect.art.stage.trim()) {
        element.dataset.artStage = effect.art.stage.trim().slice(0, 24);
      }
      if (visualId !== null) element.dataset.artVisualId = String(visualId);
      if (visualSlot !== null) {
        element.dataset.artVisualSlot = String(visualSlot);
      }
    }
    const magicAsset = safeMagicAsset(effect.magicAsset);
    element.dataset.visualSource = magicAsset
      ? magicAsset.source
      : spec.provenance?.source ?? COMBAT_FEEDBACK_PROVENANCE.source;
    element.dataset.readability = COMBAT_FEEDBACK_READABILITY_MODE;
    element.dataset.originalDelayMs = String(originalDelayMs);
    element.dataset.webDelayMs = String(delayMs);
    element.dataset.timingMode = originalDelayMs > delayMs
      ? WEB_COMBAT_FACTOR_PROVENANCE
      : 'original-timing';
    for (const variable of VFX_CSS_VARIABLES) {
      removeCssVariable(element, variable);
    }
    const positionAt = (projected) => {
      if (type === 'projectile') {
        const from = clampPointToViewport(
          projected.from,
          viewport,
          {
            marginX: PROJECTILE_VIEWPORT_MARGIN,
            marginTop: PROJECTILE_VIEWPORT_MARGIN,
            marginBottom: PROJECTILE_VIEWPORT_MARGIN,
          },
        );
        const to = clampPointToViewport(
          projected.to,
          viewport,
          {
            marginX: PROJECTILE_VIEWPORT_MARGIN,
            marginTop: PROJECTILE_VIEWPORT_MARGIN,
            marginBottom: PROJECTILE_VIEWPORT_MARGIN,
          },
        );
        const angle = Math.atan2(to.y - from.y, to.x - from.x)
          * 180 / Math.PI;
        setCssVariable(element, '--fx-from-x', `${from.x.toFixed(1)}px`);
        setCssVariable(element, '--fx-from-y', `${from.y.toFixed(1)}px`);
        setCssVariable(element, '--fx-to-x', `${to.x.toFixed(1)}px`);
        setCssVariable(element, '--fx-to-y', `${to.y.toFixed(1)}px`);
        setCssVariable(element, '--fx-angle', `${angle.toFixed(1)}deg`);
        return;
      }
      const positioned = clampPointToViewport(
        { x: projected.x, y: projected.y },
        viewport,
        {
          marginX: VFX_VIEWPORT_MARGIN_X,
          marginTop: VFX_VIEWPORT_MARGIN_TOP,
          marginBottom: VFX_VIEWPORT_MARGIN_BOTTOM,
        },
      );
      const x = positioned.x;
      const y = positioned.y;
      const verticalOffset = type === 'heal-aura'
        ? 26
        : type === 'slash'
          ? 22
          : 18;
      setCssVariable(element, '--fx-x', `${x.toFixed(1)}px`);
      setCssVariable(element, '--fx-y', `${(y + verticalOffset).toFixed(1)}px`);
      const origin = projected.origin;
      const angle = origin
        ? Math.atan2(y - origin.y, x - origin.x) * 180 / Math.PI
        : -28;
      setCssVariable(element, '--fx-angle', `${angle.toFixed(1)}deg`);
    };
    positionAt(initialProjected);
    setCssVariable(element, '--fx-delay', '0ms');
    setCssVariable(element, '--fx-duration', `${durationMs}ms`);
    const token = reserveSlot(slot);
    const reveal = () => {
      if (slot.token !== token) return;
      const latestProjected = resolveProjected?.();
      if (latestProjected) positionAt(latestProjected);
      const activeToken = activateSlot(
        slot,
        durationMs + 80,
        token,
      );
      if (activeToken === null) return;
      if (magicAsset) {
        startMagicFrameSequence(slot, magicAsset, activeToken, 0);
      }
    };
    if (delayMs > 0) {
      slot.element.dataset.pending = 'true';
      slot.timer = setTimer(reveal, delayMs);
    } else {
      reveal();
    }
  }

  function normalizeAudioCue(rawCue) {
    if (!isRecord(rawCue)) return null;
    const url = safeArtSoundUrl(rawCue.url);
    if (!url) return null;
    const rawSoundId = finiteNumber(rawCue.soundId, null);
    const rawVolume = finiteNumber(rawCue.volume, 1);
    return {
      url,
      delayMs: artDelayValue(rawCue.delayMs, 0),
      stage: normalizeText(rawCue.stage, 24),
      soundId: Number.isSafeInteger(rawSoundId) ? rawSoundId : null,
      volume: Math.max(0, Math.min(1, rawVolume)),
      source: safeCssToken(rawCue.source, 'gayax-combat-art'),
    };
  }

  function scheduleAudioCue(rawCue, timelineScale = 1) {
    if (!soundPlayer) return;
    const cue = normalizeAudioCue(rawCue);
    if (!cue) return;
    const generation = audioGeneration;
    const scheduledDelayMs = webVisualDelay(cue.delayMs, timelineScale);
    let timer = null;
    let fired = false;
    const run = () => {
      fired = true;
      if (timer !== null && timer !== undefined) audioTimers.delete(timer);
      if (generation !== audioGeneration) return;
      try {
        const playback = soundPlayer({ ...cue });
        if (playback && typeof playback.catch === 'function') {
          playback.catch(() => {});
        } else if (playback && typeof playback.then === 'function') {
          playback.then(() => {}, () => {});
        }
      } catch {
      }
    };
    timer = setTimer(run, scheduledDelayMs);
    if (!fired && timer !== null && timer !== undefined) {
      audioTimers.add(timer);
    }
  }

  function play(spec) {
    const result = { floats: 0, vfx: 0, skipped: 0 };
    if (!isRecord(spec)) return result;

    const floats = Array.isArray(spec.floats)
      ? spec.floats
      : isRecord(spec.float)
        ? [spec.float]
        : [];
    const effects = Array.isArray(spec.vfx) ? spec.vfx : [];
    const timelineScale = visualTimelineScale(spec, floats, effects);

    if (Array.isArray(spec.audio)) {
      for (const cue of spec.audio) {
        scheduleAudioCue(cue, timelineScale);
      }
    }
    if (!layer) return result;
    const viewport = layerViewport(layer);

    if (typeof spec.provenance?.source === 'string') {
      layer.dataset.visualSource = spec.provenance.source;
    }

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
      populateFloatSlot(slot, spec, float, projected, viewport);
      result.floats += 1;
    }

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
        const resolveProjected = () => {
          const from = project(effect.fromId ?? spec.attackerId);
          const to = project(
            effect.toId ?? effect.actorId ?? spec.targetId ?? spec.attackerId,
          );
          if (!from || !to) return null;
          return {
            x: to.x,
            y: to.y,
            from: { x: from.x, y: from.y + 20 },
            to: { x: to.x, y: to.y + 20 },
          };
        };
        const projected = resolveProjected();
        if (!projected) {
          result.skipped += 1;
          continue;
        }
        const slot = pickSlot(vfxSlots, 'vfx');
        if (!slot) {
          result.skipped += 1;
          continue;
        }
        populateVfxSlot(
          slot,
          spec,
          effect,
          projected,
          resolveProjected,
          viewport,
          timelineScale,
        );
      } else {
        const actorId = effect.actorId ?? spec.targetId ?? spec.attackerId;
        const resolveProjected = () => {
          const target = project(actorId);
          if (!target) return null;
          const from = project(effect.fromId ?? spec.attackerId);
          return {
            x: target.x,
            y: target.y,
            origin: from,
          };
        };
        const projected = resolveProjected();
        if (!projected) {
          result.skipped += 1;
          continue;
        }
        const slot = pickSlot(vfxSlots, 'vfx');
        if (!slot) {
          result.skipped += 1;
          continue;
        }
        populateVfxSlot(
          slot,
          spec,
          effect,
          projected,
          resolveProjected,
          viewport,
          timelineScale,
        );
      }
      result.vfx += 1;
    }
    return result;
  }

  function clear() {
    audioGeneration += 1;
    for (const timer of audioTimers) {
      try {
        clearTimer(timer);
      } catch {
      }
    }
    audioTimers.clear();
    floatCursor = 0;
    vfxCursor = 0;
    floatSequence = 0;
    for (const slot of floatSlots) resetSlot(slot, { resetPhase: true });
    for (const slot of vfxSlots) resetSlot(slot, { resetPhase: true });
    if (layer?.dataset) delete layer.dataset.visualSource;
    if (layer?.dataset) layer.dataset.readability = COMBAT_FEEDBACK_READABILITY_MODE;
  }

  function snapshot() {
    return {
      readability: COMBAT_FEEDBACK_READABILITY_MODE,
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
