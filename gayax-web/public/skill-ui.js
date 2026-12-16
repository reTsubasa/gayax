function normalizeSkillId(value) {
  const skillId = Number(value);
  return Number.isSafeInteger(skillId) && skillId > 0 ? skillId : null;
}

function normalizeLearnedSkillEntries(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      const skillId = normalizeSkillId(
        entry && typeof entry === 'object' ? entry.skillId ?? entry.id : entry,
      );
      if (skillId === null) return null;
      const level = Number(
        entry && typeof entry === 'object' ? entry.level ?? 1 : 1,
      );
      return {
        skillId,
        level: Number.isSafeInteger(level) && level > 0 ? level : 1,
      };
    })
    .filter(Boolean);
}

function fallbackRuntime(effect) {
  if (effect) {
    return {
      category: 'active',
      castable: true,
      effectStatus: 'MAPPED_TEMPORARY',
      evidenceLevel: 'web-replica-temporary',
      evidenceNote: '服务端显式提供了临时主动效果映射。',
    };
  }
  return {
    category: 'unresolved',
    castable: false,
    effectStatus: 'UNRESOLVED',
    evidenceLevel: 'B-inferred',
    evidenceNote: '没有显式主动效果映射，暂不可施放。',
  };
}

export function resolveSkillPresentation(skillIdValue, {
  runtimeCatalog = {},
  effects = {},
} = {}) {
  const skillId = normalizeSkillId(skillIdValue);
  if (skillId === null) {
    return {
      skillId: null,
      runtime: fallbackRuntime(null),
      effect: null,
      castable: false,
      glyph: '待',
      statusLabel: '无效技能',
      detailLabel: '技能编号无效',
      castLabel: null,
    };
  }
  const key = String(skillId);
  const effect = effects?.[key] ?? null;
  const runtime = runtimeCatalog?.[key] ?? fallbackRuntime(effect);
  const castable = Boolean(runtime.castable && effect);

  if (castable) {
    const glyph = effect.kind === 'heal' ? '愈' : effect.kind === 'magic' ? '法' : '技';
    return {
      skillId,
      runtime,
      effect,
      castable: true,
      glyph,
      statusLabel: '主动 · 临时效果映射',
      detailLabel: `消耗 ${effect.mpCost} MP · 冷却 ${(effect.cooldownMs / 1000).toFixed(1)} 秒`,
      castLabel: '施放',
    };
  }

  const presentationByCategory = {
    passive: {
      glyph: '被',
      statusLabel: '被动技巧 · 属性效果未接入',
      detailLabel: '仅学习记录，不猜测属性公式或主动伤害',
      castLabel: null,
    },
    'skill-family': {
      glyph: '系',
      statusLabel: '技能系谱 · 仅学习记录',
      detailLabel: '技能系谱没有独立施放效果',
      castLabel: null,
    },
    'unresolved-active': {
      glyph: '待',
      statusLabel: '原版效果待确认',
      detailLabel: '暂不可施放，不应用默认伤害',
      castLabel: null,
    },
    'system-only': {
      glyph: '锁',
      statusLabel: '系统专用 · 不开放',
      detailLabel: '不能学习或施放',
      castLabel: null,
    },
    unresolved: {
      glyph: '待',
      statusLabel: '效果待确认',
      detailLabel: '暂不可施放，不应用默认伤害',
      castLabel: null,
    },
  };
  const presentation = presentationByCategory[runtime.category]
    ?? presentationByCategory.unresolved;
  return {
    skillId,
    runtime,
    effect,
    castable: false,
    ...presentation,
  };
}

export function selectActionBarSkills(rawLearnedSkills, {
  runtimeCatalog = {},
  effects = {},
  limit = 5,
} = {}) {
  const normalizedLimit = Number.isSafeInteger(Number(limit))
    ? Math.max(0, Number(limit))
    : 5;
  return normalizeLearnedSkillEntries(rawLearnedSkills)
    .map((entry) => ({
      ...entry,
      presentation: resolveSkillPresentation(entry.skillId, {
        runtimeCatalog,
        effects,
      }),
    }))
    .filter((entry) => entry.presentation.castable)
    .slice(0, normalizedLimit);
}
