import {
  formatSkillActionDetail,
  formatSkillCooldownLabel,
  formatSkillCostLabel,
} from './rf-w051-gameplay-state.js';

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
      statusLabel: '主动技能',
      detailLabel: `消耗 ${effect.mpCost} MP · 冷却 ${(effect.cooldownMs / 1000).toFixed(1)} 秒`,
      costLabel: formatSkillCostLabel(effect),
      cooldownLabel: formatSkillCooldownLabel(effect),
      actionDetailLabel: formatSkillActionDetail(effect),
      castLabel: '施放',
    };
  }

  const presentationByCategory = {
    passive: {
      glyph: '被',
      statusLabel: '被动技能',
      detailLabel: '掌握后生效',
      castLabel: null,
    },
    'skill-family': {
      glyph: '系',
      statusLabel: '技能系谱',
      detailLabel: '技能系谱条目',
      castLabel: null,
    },
    'unresolved-active': {
      glyph: '技',
      statusLabel: '主动技能',
      detailLabel: '尚未开放',
      castLabel: null,
    },
    'system-only': {
      glyph: '锁',
      statusLabel: '系统技能',
      detailLabel: '暂不可学习或施放',
      castLabel: null,
    },
    unresolved: {
      glyph: '技',
      statusLabel: '未开放技能',
      detailLabel: '效果尚未开放',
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
