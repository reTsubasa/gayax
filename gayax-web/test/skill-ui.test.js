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
  const fire = resolveSkillPresentation(20, { runtimeCatalog, effects });
  assert.equal(fire.castable, true);
  assert.equal(fire.glyph, '法');
  assert.equal(fire.castLabel, '施放');
  assert.equal(fire.statusLabel, '主动 · 临时效果映射');
  assert.equal(fire.effect.mpCost, 10);

  const heal = resolveSkillPresentation(26, { runtimeCatalog, effects });
  assert.equal(heal.castable, true);
  assert.equal(heal.glyph, '愈');
});

test('被动、系谱与未确认技能不显示施放按钮文案', () => {
  const passive = resolveSkillPresentation(53, { runtimeCatalog, effects });
  assert.equal(passive.castable, false);
  assert.equal(passive.glyph, '被');
  assert.equal(passive.castLabel, null);
  assert.equal(passive.statusLabel, '被动技巧 · 属性效果未接入');

  const family = resolveSkillPresentation(57, { runtimeCatalog, effects });
  assert.equal(family.castable, false);
  assert.equal(family.glyph, '系');
  assert.equal(family.castLabel, null);
  assert.match(family.detailLabel, /没有独立施放效果/);

  const unresolved = resolveSkillPresentation(62, { runtimeCatalog, effects });
  assert.equal(unresolved.castable, false);
  assert.equal(unresolved.glyph, '待');
  assert.equal(unresolved.castLabel, null);
  assert.match(unresolved.detailLabel, /不应用默认伤害/);
});

test('快捷栏过滤不可施放技能，只保留前五个已映射主动技能', () => {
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
    ],
    { runtimeCatalog, effects, limit: 5 },
  );
  assert.deepEqual(
    selected.map((entry) => entry.skillId),
    [19, 20, 39, 41, 56],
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
  assert.equal(result.detailLabel, '仅学习记录，不猜测属性公式或主动伤害');
});
