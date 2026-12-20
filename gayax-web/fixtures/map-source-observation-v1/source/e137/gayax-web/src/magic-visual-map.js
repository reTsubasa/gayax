export const MAGIC_VISUAL_PROVENANCE = Object.freeze({
  confidence: 'B-inferred',
  evidence: 'visual-similarity',
  source: 'client-grs-magic-png-resources',
  skillIdMapping: 'not-evidenced',
  note:
    '候选帧由 magic_png.grs 缩略图目视相似度选择；尚未由技能表、脚本或反汇编证实 SkillID→magic ID。'
    + '无匹配资源时继续回退临时 CSS 特效。',
});

const EFFECT_STYLES = Object.freeze([
  'slash',
  'projectile',
  'burst',
  'heal-aura',
]);

function preset(id, label, candidates) {
  const normalized = {};
  for (const style of EFFECT_STYLES) {
    const candidate = candidates[style] ?? candidates.burst;
    normalized[style] = Object.freeze({
      stem: candidate.stem,
      note: candidate.note,
    });
  }
  return Object.freeze({
    id,
    label,
    candidates: Object.freeze(normalized),
  });
}

export const MAGIC_VISUAL_PRESETS = Object.freeze({
  physical: preset('physical', '近战物理', {
    slash: { stem: '0003', note: '6 帧旋转星环，作为斩击候选' },
    projectile: { stem: '0203', note: '白蓝箭矢/投射物轮廓' },
    burst: { stem: '0068', note: '金色爆发纹理' },
    'heal-aura': { stem: '0003', note: '无实证治疗资源时借用星环' },
  }),
  fire: preset('fire', '火焰', {
    slash: { stem: '0065', note: '橙色爆发环' },
    projectile: { stem: '0176', note: '橙红火焰纹理' },
    burst: { stem: '0074', note: '4 帧红橙环与火花' },
    'heal-aura': { stem: '0074', note: '非治疗语义，仅作帧资源降级' },
  }),
  water: preset('water', '水流/冰霜', {
    slash: { stem: '0052', note: '6 帧蓝环与火花' },
    projectile: { stem: '0052', note: '6 帧蓝环与火花' },
    burst: { stem: '0052', note: '6 帧蓝环与火花' },
    'heal-aura': { stem: '0052', note: '蓝环候选' },
  }),
  wind: preset('wind', '疾风', {
    slash: { stem: '0080', note: '6 帧绿色环状轨迹' },
    projectile: { stem: '0080', note: '6 帧绿色环状轨迹' },
    burst: { stem: '0075', note: '6 帧绿环与火花' },
    'heal-aura': { stem: '0075', note: '绿色光环候选' },
  }),
  earth: preset('earth', '大地', {
    slash: { stem: '0015', note: '土色纹理，2 帧' },
    projectile: { stem: '0016', note: '土色纹理，2 帧' },
    burst: { stem: '0068', note: '金色爆发纹理' },
    'heal-aura': { stem: '0015', note: '土色环候选' },
  }),
  nature: preset('nature', '自然', {
    slash: { stem: '0069', note: '绿色光环' },
    projectile: { stem: '0069', note: '绿色光环' },
    burst: { stem: '0069', note: '绿色光环' },
    'heal-aura': { stem: '0069', note: '绿色光环' },
  }),
  arcane: preset('arcane', '奥术', {
    slash: { stem: '0079', note: '6 帧紫色环与火花' },
    projectile: { stem: '0079', note: '6 帧紫色环与火花' },
    burst: { stem: '0079', note: '6 帧紫色环与火花' },
    'heal-aura': { stem: '0079', note: '紫色光环候选' },
  }),
  holy: preset('holy', '圣光', {
    slash: { stem: '0068', note: '金色爆发纹理' },
    projectile: { stem: '0068', note: '金色爆发纹理' },
    burst: { stem: '0068', note: '金色爆发纹理' },
    'heal-aura': { stem: '0093', note: '6 帧黄绿光环候选' },
  }),
  heal: preset('heal', '治疗', {
    slash: { stem: '0093', note: '6 帧黄绿光环候选' },
    projectile: { stem: '0093', note: '6 帧黄绿光环候选' },
    burst: { stem: '0093', note: '6 帧黄绿光环候选' },
    'heal-aura': { stem: '0093', note: '6 帧黄绿光环候选' },
  }),
  song: preset('song', '音律', {
    slash: { stem: '0080', note: '绿色环状轨迹，仅目视借用' },
    projectile: { stem: '0079', note: '紫色光环，仅目视借用' },
    burst: { stem: '0075', note: '绿环与火花，仅目视借用' },
    'heal-aura': { stem: '0093', note: '黄绿光环，仅目视借用' },
  }),
});

export const MAGIC_TONE_ALIASES = Object.freeze({
  critical: 'physical',
  damage: 'physical',
  dodge: 'physical',
  kill: 'physical',
  ice: 'water',
  lightning: 'wind',
  light: 'holy',
});

export const MAGIC_VISUAL_MAPPINGS = Object.freeze({
  provenance: MAGIC_VISUAL_PROVENANCE,
  toneAliases: MAGIC_TONE_ALIASES,
  presets: MAGIC_VISUAL_PRESETS,
});
