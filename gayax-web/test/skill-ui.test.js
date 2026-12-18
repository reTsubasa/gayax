import assert from 'node:assert/strict';
import test from 'node:test';

import { GAMEPLAY_RULES } from '../src/gameplay-engine.js';
import {
  resolveSkillPresentation,
  selectActionBarSkills,
} from '../public/skill-ui.js';

const runtimeCatalog = GAMEPLAY_RULES.skillRuntime;
const effects = GAMEPLAY_RULES.skillEffects;

test('已显式映射的主动技能保持原快捷栏展示与施放入口', () => {
  const skill59 = resolveSkillPresentation(59, { runtimeCatalog, effects });
  assert.equal(skill59.castable, true);
  assert.equal(skill59.glyph, '技');
  assert.equal(skill59.castLabel, '施放');
  assert.equal(skill59.statusLabel, '主动技能');
  assert.equal(skill59.detailLabel, '消耗 0 MP · 冷却 20.0 秒');
  assert.equal(skill59.effect.mpCost, 0);
  assert.equal(skill59.effect.spCost, 8);
  assert.equal(skill59.effect.cooldownMs, 20_000);

  const skill60 = resolveSkillPresentation(60, { runtimeCatalog, effects });
  assert.equal(skill60.castable, true);
  assert.equal(skill60.glyph, '技');
  assert.equal(skill60.detailLabel, '消耗 0 MP · 冷却 15.0 秒');
  assert.equal(skill60.effect.mpCost, 0);
  assert.equal(skill60.effect.spCost, 7);
  assert.equal(skill60.effect.cooldownMs, 15_000);

  const legacyFire = resolveSkillPresentation(20, { runtimeCatalog, effects });
  assert.equal(legacyFire.castable, false);
  assert.equal(legacyFire.castLabel, null);
  assert.equal(legacyFire.effect, null);

  const legacyHeal = resolveSkillPresentation(26, { runtimeCatalog, effects });
  assert.equal(legacyHeal.castable, false);
  assert.equal(legacyHeal.castLabel, null);
});

test('被动、系谱与未确认技能不显示施放按钮文案', () => {
  const passive = resolveSkillPresentation(53, { runtimeCatalog, effects });
  assert.equal(passive.castable, false);
  assert.equal(passive.glyph, '被');
  assert.equal(passive.castLabel, null);
  assert.equal(passive.statusLabel, '被动技能');

  const family = resolveSkillPresentation(57, { runtimeCatalog, effects });
  assert.equal(family.castable, false);
  assert.equal(family.glyph, '系');
  assert.equal(family.castLabel, null);
  assert.equal(family.statusLabel, '技能系谱');
  assert.equal(family.detailLabel, '技能系谱条目');

  const unresolved = resolveSkillPresentation(62, { runtimeCatalog, effects });
  assert.equal(unresolved.castable, false);
  assert.equal(unresolved.glyph, '技');
  assert.equal(unresolved.castLabel, null);
  assert.equal(unresolved.detailLabel, '尚未开放');
});

test('快捷栏过滤不可施放技能，只保留已映射的 59/60', () => {
  const selected = selectActionBarSkills(
    [
      { skillId: 7, level: 1 },
      { skillId: 13, level: 1 },
      { skillId: 19, level: 1 },
      { skillId: 20, level: 1 },
      { skillId: 39, level: 1 },
      { skillId: 41, level: 1 },
      { skillId: 56, level: 1 },
      { skillId: 59, level: 1 },
      { skillId: 60, level: 12 },
    ],
    { runtimeCatalog, effects, limit: 5 },
  );
  assert.deepEqual(
    selected.map((entry) => entry.skillId),
    [59, 60],
  );
  assert.ok(selected.every((entry) => entry.presentation.castable));
});

test('即使错误附带效果数据，非主动分类也绝不被 UI 当成可施放技能', () => {
  const result = resolveSkillPresentation(7, {
    runtimeCatalog,
    effects: {
      ...effects,
      7: { kind: 'damage', mpCost: 5, cooldownMs: 1500, range: 115 },
    },
  });
  assert.equal(result.castable, false);
  assert.equal(result.castLabel, null);
  assert.equal(result.detailLabel, '掌握后生效');
});

test('玩家技能文案不暴露逆向审计术语，内部证据仍可保留', () => {
  const active = resolveSkillPresentation(59, { runtimeCatalog, effects });
  const passive = resolveSkillPresentation(53, { runtimeCatalog, effects });
  const visibleText = [
    active.statusLabel,
    active.detailLabel,
    active.castLabel,
    passive.statusLabel,
    passive.detailLabel,
  ].filter(Boolean).join(' ');
  assert.doesNotMatch(
    visibleText,
    /原版|临时|证据|待确认|未接入|不猜测|web-replica-temporary/i,
  );
  assert.equal(active.runtime.evidenceLevel, 'A/B');
});
