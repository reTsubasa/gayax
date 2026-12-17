import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  ART_COMBAT_FEEDBACK_PROVENANCE,
  buildCombatFeedback,
  COMBAT_FEEDBACK_PROVENANCE,
  COMBAT_FEEDBACK_READABILITY_MODE,
  COMBAT_FLOAT_CAPACITY,
  COMBAT_VFX_CAPACITY,
  createCombatFeedbackRuntime,
} from '../public/combat-feedback.js';
import { resolveMagicAssetVisual } from '../public/magic-assets.js';
import { buildCombatArtPlan } from '../src/combat-art.js';
import { magicAssetSummary } from '../src/magic-assets.js';
import { GAMEPLAY_RULES } from '../src/gameplay-engine.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

function createStyle() {
  const values = new Map();
  return {
    setProperty(name, value) {
      values.set(name, String(value));
    },
    removeProperty(name) {
      values.delete(name);
    },
    getPropertyValue(name) {
      return values.get(name) ?? '';
    },
  };
}

function createFloatElement() {
  const value = { textContent: '' };
  const badge = { textContent: '' };
  const element = {
    dataset: { active: 'false' },
    style: createStyle(),
    querySelector(selector) {
      if (selector === '.combat-float-value') return value;
      if (selector === '.combat-float-badge') return badge;
      return null;
    },
  };
  return { element, value, badge };
}

function createVfxElement() {
  return {
    element: {
      dataset: { active: 'false' },
      style: createStyle(),
      querySelector() {
        return null;
      },
    },
  };
}

function createFakeLayer({
  floats = 2,
  vfx = 2,
  width = 0,
  height = 0,
} = {}) {
  const floatEntries = Array.from({ length: floats }, createFloatElement);
  const vfxEntries = Array.from({ length: vfx }, createVfxElement);
  return {
    floats: floatEntries,
    vfx: vfxEntries,
    dataset: {},
    clientWidth: width,
    clientHeight: height,
    querySelectorAll(selector) {
      if (selector === '[data-combat-slot="float"]') {
        return floatEntries.map((entry) => entry.element);
      }
      if (selector === '[data-combat-slot="vfx"]') {
        return vfxEntries.map((entry) => entry.element);
      }
      return [];
    },
  };
}

function createScheduler() {
  let nextId = 1;
  const jobs = new Map();
  return {
    jobs,
    setTimeout(callback, delay) {
      const id = nextId;
      nextId += 1;
      jobs.set(id, { callback, delay, cancelled: false });
      return id;
    },
    clearTimeout(id) {
      const job = jobs.get(id);
      if (job) job.cancelled = true;
    },
    fire(id) {
      const job = jobs.get(id);
      if (!job || job.cancelled) return false;
      job.cancelled = true;
      job.callback();
      return true;
    },
    fireAll() {
      for (const [id, job] of Array.from(jobs.entries())) {
        if (!job.cancelled) {
          job.cancelled = true;
          jobs.delete(id);
          job.callback();
        }
      }
    },
  };
}

function createSyntheticArtPlan(skillId, { hitAtMs = 780 } = {}) {
  return {
    ok: true,
    artId: 8000 + skillId,
    skillId,
    selectionSource: 'combat-feedback-test-fixture',
    name: `测试技能${skillId}`,
    timeline: {
      hitAtMs,
      hitAtSource: 'combat-feedback-test-fixture',
    },
    stages: [
      {
        name: 'start',
        delayMs: 0,
        delaySource: 'combat-feedback-test-fixture',
        anchor: 'self',
        vfxType: 'burst',
        soundId: 404,
        sound: {
          status: 'resolved',
          url: '/api/combat-art/sounds/fire_cast1.wav',
        },
        visuals: [{
          slot: 1,
          status: 'resolved',
          visualId: 65,
          durationMs: 520,
          frameDurationMs: 160,
          start: 0,
          end: 1,
        }],
      },
      {
        name: 'hit',
        delayMs: hitAtMs,
        delaySource: 'combat-feedback-test-fixture',
        anchor: 'target',
        vfxType: 'burst',
        soundId: 445,
        sound: {
          status: 'resolved',
          url: '/api/combat-art/sounds/fire_hit2.wav',
        },
        visuals: [{
          slot: 1,
          status: 'resolved',
          visualId: 27,
          durationMs: 860,
          frameDurationMs: 140,
          start: 0,
          end: 2,
        }],
      },
    ],
  };
}

test('玩家受到致命攻击标记阵亡，普攻击杀目标仍标记击杀', () => {
  const payload = {
    kind: 'basic',
    attackerId: 'mob-7',
    attackerName: '荒原狼',
    targetId: 'self',
    targetName: '旅者',
    hit: true,
    critical: true,
    damage: 46.4,
    defeated: true,
    targetHp: 0,
    targetMaxHp: 100,
  };
  const snapshot = structuredClone(payload);
  const spec = buildCombatFeedback(payload, { selfId: 'self' });

  assert.deepEqual(payload, snapshot, '纯函数不得修改服务端载荷');
  assert.equal(spec.eventType, 'damage');
  assert.deepEqual(spec.tags, ['damage', 'critical', 'defeat', 'player-hit']);
  assert.equal(spec.outcome, 'defeat');
  assert.equal(spec.mode, 'basic');
  assert.equal(spec.playerHit, true);
  assert.equal(spec.missed, false);
  assert.equal(spec.dodged, false);
  assert.equal(spec.playerDefeated, true);
  assert.equal(spec.targetDefeated, false);
  assert.equal(spec.degraded, false);
  assert.equal(spec.damage, 46);
  assert.deepEqual(spec.float, {
    actorId: 'self',
    targetId: 'self',
    attackerId: 'mob-7',
    role: 'player-hit',
    tone: 'defeat',
    text: '-46',
    badge: '阵亡 · 暴击',
    amount: 46,
    durationMs: 1280,
  });
  assert.equal(spec.floats.length, 1);
  assert.equal(spec.floats[0], spec.float);
  assert.equal(spec.skillVfx, null);
  assert.equal(spec.vfx.length, 1);
  assert.equal(spec.vfx[0].type, 'slash');
  assert.equal(spec.vfx[0].actorId, 'self');
  assert.equal(spec.vfx[0].fromId, 'mob-7');
  assert.equal(spec.vfx[0].tone, 'defeat');
  assert.equal(spec.provenance, COMBAT_FEEDBACK_PROVENANCE);
  assert.equal(spec.provenance.source, 'web-replica-temporary');
  assert.equal(
    spec.provenance.originalAssetStatus,
    'MAGIC_GRS_NOT_RUNTIME_INTEGRATED',
  );
  assert.match(spec.provenance.note, /magic\.grs/);

  const kill = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'self',
    attackerName: '旅者',
    targetId: 'mob-7',
    targetName: '荒原狼',
    hit: true,
    critical: true,
    damage: 52,
    defeated: true,
  }, { selfId: 'self' });
  assert.deepEqual(kill.tags, ['damage', 'critical', 'kill']);
  assert.equal(kill.outcome, 'kill');
  assert.equal(kill.playerDefeated, false);
  assert.equal(kill.targetDefeated, true);
  assert.equal(kill.float.tone, 'kill');
  assert.equal(kill.float.badge, '击杀 · 暴击');
  assert.equal(kill.float.role, 'target');
  assert.equal(kill.vfx[0].tone, 'kill');
});

test('显式未命中与无原因 hit:false 保持语义区分', () => {
  const miss = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'mob-3',
    attackerName: '荒原狼',
    targetId: 'self',
    targetName: '旅者',
    hit: false,
    miss: true,
    reason: 'attack missed',
    critical: true,
    defeated: true,
    damage: 19,
  }, { selfId: 'self' });
  assert.deepEqual(miss.tags, ['miss', 'player-hit']);
  assert.equal(miss.eventType, 'miss');
  assert.equal(miss.outcome, 'miss');
  assert.equal(miss.mode, 'basic');
  assert.equal(miss.missed, true);
  assert.equal(miss.dodged, false);
  assert.equal(miss.critical, false);
  assert.equal(miss.defeated, false);
  assert.equal(miss.playerDefeated, false);
  assert.equal(miss.damage, 19);
  assert.equal(miss.degraded, false);
  assert.equal(miss.float.tone, 'miss');
  assert.equal(miss.float.text, '未命中');
  assert.equal(miss.float.badge, '');
  assert.equal(miss.float.durationMs, 860);
  assert.equal(miss.vfx.length, 1);
  assert.equal(miss.vfx[0].type, 'slash');
  assert.equal(miss.vfx[0].tone, 'miss');
  assert.equal(miss.vfx[0].actorId, 'self');

  const missedAlias = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-2',
    missed: true,
    damage: 12,
  });
  assert.equal(missedAlias.outcome, 'miss');
  assert.equal(missedAlias.float.text, '未命中');
  assert.equal(missedAlias.vfx[0].tone, 'miss');

  const reasonMiss = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-2',
    hit: false,
    reason: 'MISS',
    damage: 0,
  });
  assert.deepEqual(reasonMiss.tags, ['miss']);
  assert.equal(reasonMiss.missed, true);
  assert.equal(reasonMiss.dodged, false);

  const dodge = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-2',
    hit: false,
    damage: 0,
  });
  assert.deepEqual(dodge.tags, ['dodge']);
  assert.equal(dodge.outcome, 'dodge');
  assert.equal(dodge.missed, false);
  assert.equal(dodge.dodged, true);
  assert.equal(dodge.float.tone, 'dodge');
  assert.equal(dodge.float.text, '闪避');

  const authoritativeHit = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-2',
    hit: true,
    miss: true,
    damage: 14,
  });
  assert.deepEqual(authoritativeHit.tags, ['damage']);
  assert.equal(authoritativeHit.outcome, 'damage');
  assert.equal(authoritativeHit.missed, false);
  assert.equal(authoritativeHit.float.text, '-14');

  const artPlan = createSyntheticArtPlan(20);
  const missedSkill = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '舞动的火花',
    effectKind: 'magic',
    hit: false,
    miss: true,
    damage: 0,
    artPlan,
  }, {
    magicVisualResolver: (descriptor) => resolveMagicAssetVisual(
      descriptor,
      magicAssetSummary(),
    ),
  });
  assert.deepEqual(missedSkill.tags, ['miss', 'skill']);
  assert.equal(missedSkill.outcome, 'miss');
  assert.equal(missedSkill.degraded, false);
  assert.equal(Object.hasOwn(missedSkill, 'art'), false);
  assert.equal(Object.hasOwn(missedSkill, 'audio'), false);
  assert.equal(Object.hasOwn(missedSkill.float, 'delayMs'), false);
  assert.deepEqual(missedSkill.vfx.map((entry) => entry.tone), ['miss']);
  assert.equal(missedSkill.vfx[0].art, undefined);
});

test('技能按 effectKind / kind / skillId / skillName 映射临时 VFX', () => {
  const fireBolt = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '火控制',
    effectKind: 'damage',
    hit: true,
    damage: 77,
  });
  assert.deepEqual(fireBolt.tags, ['skill-damage']);
  assert.equal(fireBolt.mode, 'skill');
  assert.equal(fireBolt.degraded, false);
  assert.equal(fireBolt.outcome, 'damage');
  assert.equal(fireBolt.missed, false);
  assert.equal(fireBolt.playerDefeated, false);
  assert.equal(fireBolt.targetDefeated, false);
  assert.deepEqual(fireBolt.skillVfx, {
    style: 'projectile-impact',
    tone: 'fire',
    label: '火焰投射与命中爆点',
    inferred: false,
  });
  assert.equal(fireBolt.float.badge, '火控制');
  assert.deepEqual(fireBolt.vfx.map((entry) => entry.type), ['projectile', 'burst']);
  assert.equal(fireBolt.vfx[0].fromId, 'p-1');
  assert.equal(fireBolt.vfx[0].toId, 'm-2');
  assert.equal(fireBolt.vfx[0].tone, 'fire');
  assert.equal(fireBolt.vfx[1].actorId, 'm-2');
  assert.equal(fireBolt.vfx[1].delayMs, 230);
  assert.ok(fireBolt.vfx.every((entry) => entry.source === 'web-replica-temporary'));

  const melee = buildCombatFeedback({
    kind: 'skill',
    attackerId: 10,
    targetId: 11,
    skillId: 19,
    skillName: '单手攻击',
    effectKind: 'damage',
    damage: 31,
  });
  assert.equal(melee.skillVfx.style, 'melee-slash');
  assert.equal(melee.skillVfx.tone, 'physical');
  assert.deepEqual(melee.vfx.map((entry) => entry.type), ['slash']);
  assert.equal(melee.attackerId, 10, '数值 Actor ID 必须保持原类型供投影查询');
  assert.equal(melee.vfx[0].tone, 'physical');

  const inferred = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 999,
    skillName: '烈焰新星',
    effectKind: 'magic',
    damage: 12,
  });
  assert.equal(inferred.skillVfx.style, 'projectile-impact');
  assert.equal(inferred.skillVfx.tone, 'fire');
  assert.equal(inferred.skillVfx.inferred, true);
  assert.equal(inferred.degraded, true);
});

test('治疗显示施法者与目标光环，闪避与无效事件安全降级', () => {
  const heal = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'healer',
    attackerName: '祭司',
    targetId: 'ally',
    targetName: '盟友',
    skillId: 26,
    skillName: '水医治',
    effectKind: 'heal',
    hit: true,
    heal: 36.6,
    damage: 0,
  });
  assert.deepEqual(heal.tags, ['heal']);
  assert.equal(heal.outcome, 'heal');
  assert.equal(heal.mode, 'heal');
  assert.equal(heal.heal, 37);
  assert.equal(heal.float.actorId, 'ally');
  assert.equal(heal.float.text, '+37');
  assert.equal(heal.float.tone, 'heal');
  assert.equal(heal.float.badge, '治疗');
  assert.equal(heal.skillVfx.style, 'heal-aura');
  assert.deepEqual(heal.vfx.map((entry) => entry.actorId), ['ally', 'healer']);
  assert.ok(heal.vfx.every((entry) => entry.type === 'heal-aura'));

  const selfHeal = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'self',
    targetId: 'self',
    skillId: 27,
    skillName: '保佑',
    effectKind: 'heal',
    heal: 18,
  });
  assert.equal(selfHeal.vfx.length, 1);
  assert.equal(selfHeal.vfx[0].actorId, 'self');

  const dodge = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'mob-3',
    targetId: 'self',
    hit: false,
    damage: 0,
  }, { selfId: 'self' });
  assert.deepEqual(dodge.tags, ['dodge', 'player-hit']);
  assert.equal(dodge.outcome, 'dodge');
  assert.equal(dodge.missed, false);
  assert.equal(dodge.dodged, true);
  assert.equal(dodge.float.tone, 'dodge');
  assert.equal(dodge.float.text, '闪避');
  assert.equal(dodge.float.actorId, 'self');
  assert.equal(dodge.vfx[0].type, 'slash');
  assert.equal(dodge.vfx[0].tone, 'dodge');

  assert.equal(buildCombatFeedback(null), null);
  assert.equal(buildCombatFeedback('not-an-event'), null);
  assert.equal(buildCombatFeedback([]), null);

  const degraded = buildCombatFeedback({});
  assert.equal(degraded.degraded, true);
  assert.deepEqual(degraded.tags, ['damage']);
  assert.equal(degraded.float.text, '-0');
  assert.equal(degraded.provenance.source, 'web-replica-temporary');

  const badDamage = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'a',
    targetId: 'b',
    damage: 'not-a-number',
    hit: true,
  });
  assert.equal(badDamage.damage, 0);
  assert.equal(badDamage.float.text, '-0');

  const zeroId = buildCombatFeedback({
    kind: 'basic',
    attackerId: 0,
    targetId: 1,
    damage: 1,
    hit: true,
  });
  assert.equal(zeroId.degraded, false);
  assert.equal(zeroId.attackerId, 0);
});

test('反馈运行时使用固定槽位并在计时结束后释放', () => {
  const layer = createFakeLayer({ floats: 2, vfx: 2 });
  const scheduler = createScheduler();
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: () => ({ visible: true, x: 120, y: 80 }),
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });

  assert.deepEqual(runtime.snapshot(), {
    readability: COMBAT_FEEDBACK_READABILITY_MODE,
    capacity: { floats: 2, vfx: 2, total: 4 },
    active: { floats: 0, vfx: 0 },
  });

  const spec = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-1',
    hit: true,
    damage: 25,
  });
  assert.deepEqual(runtime.play(spec), { floats: 1, vfx: 1, skipped: 0 });

  const float = layer.floats[0];
  assert.equal(float.element.dataset.active, 'true');
  assert.equal(float.element.dataset.tone, 'damage');
  assert.equal(float.element.dataset.phase, 'a');
  assert.equal(float.element.dataset.actorId, 'm-1');
  assert.equal(float.element.dataset.visualSource, 'web-replica-temporary');
  assert.equal(float.value.textContent, '-25');
  assert.equal(float.badge.textContent, '');
  assert.match(float.element.style.getPropertyValue('--combat-x'), /^-?\d+\.\dpx$/);
  assert.match(float.element.style.getPropertyValue('--combat-y'), /^-?\d+\.\dpx$/);
  assert.equal(float.element.style.getPropertyValue('--combat-duration'), '950ms');

  const vfx = layer.vfx[0];
  assert.equal(vfx.element.dataset.active, 'true');
  assert.equal(vfx.element.dataset.vfx, 'slash');
  assert.equal(vfx.element.dataset.tone, 'physical');
  assert.equal(vfx.element.dataset.phase, 'a');
  assert.equal(vfx.element.dataset.actorId, 'm-1');
  assert.equal(vfx.element.style.getPropertyValue('--fx-duration'), '360ms');
  assert.deepEqual(runtime.snapshot().active, { floats: 1, vfx: 1 });

  scheduler.fireAll();
  assert.equal(float.element.dataset.active, 'false');
  assert.equal(float.value.textContent, '');
  assert.equal(vfx.element.dataset.active, 'false');
  assert.deepEqual(runtime.snapshot().active, { floats: 0, vfx: 0 });
});

test('运行时播放阵亡与未命中 tone，并在槽位复用时切换动画相位', () => {
  const layer = createFakeLayer({ floats: 1, vfx: 1 });
  const scheduler = createScheduler();
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: () => ({ visible: true, x: 160, y: 100 }),
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });
  const defeat = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'mob-1',
    targetId: 'self',
    hit: true,
    critical: true,
    damage: 31,
    defeated: true,
  }, { selfId: 'self' });
  const miss = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'mob-1',
    hit: false,
    missed: true,
  });

  assert.deepEqual(runtime.play(defeat), { floats: 1, vfx: 1, skipped: 0 });
  assert.equal(layer.floats[0].element.dataset.tone, 'defeat');
  assert.equal(layer.floats[0].value.textContent, '-31');
  assert.equal(layer.floats[0].badge.textContent, '阵亡 · 暴击');
  assert.equal(layer.vfx[0].element.dataset.tone, 'defeat');
  assert.equal(layer.floats[0].element.dataset.phase, 'a');
  assert.equal(layer.vfx[0].element.dataset.phase, 'a');
  const firstJobs = Array.from(scheduler.jobs.keys());

  assert.deepEqual(runtime.play(miss), { floats: 1, vfx: 1, skipped: 0 });
  assert.equal(layer.floats[0].element.dataset.tone, 'miss');
  assert.equal(layer.floats[0].value.textContent, '未命中');
  assert.equal(layer.floats[0].badge.textContent, '');
  assert.equal(layer.vfx[0].element.dataset.tone, 'miss');
  assert.equal(layer.floats[0].element.dataset.phase, 'b');
  assert.equal(layer.vfx[0].element.dataset.phase, 'b');
  assert.ok(firstJobs.every((id) => scheduler.jobs.get(id).cancelled));

  runtime.clear();
  assert.deepEqual(runtime.snapshot().active, { floats: 0, vfx: 0 });
  assert.equal(layer.floats[0].element.dataset.tone, undefined);
  assert.equal(layer.vfx[0].element.dataset.tone, undefined);
});

test('槽位耗尽时复用旧槽并切换动画相位，clear() 清理全部计时器', () => {
  const layer = createFakeLayer({ floats: 1, vfx: 1 });
  const scheduler = createScheduler();
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: () => ({ visible: true, x: 150, y: 90 }),
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });
  const first = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-1',
    damage: 11,
    hit: true,
  });
  const second = buildCombatFeedback({
    kind: 'basic',
    attackerId: 'p-1',
    targetId: 'm-1',
    critical: true,
    damage: 22,
    hit: true,
  });
  const skill = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-1',
    skillId: 20,
    skillName: '火控制',
    effectKind: 'damage',
    damage: 33,
    hit: true,
  });

  runtime.play(first);
  assert.equal(layer.floats[0].element.dataset.phase, 'a');
  assert.equal(layer.vfx[0].element.dataset.phase, 'a');
  runtime.play(skill);
  assert.equal(layer.vfx[0].element.dataset.skillId, '20');
  const skillFloatPhase = layer.floats[0].element.dataset.phase;
  const skillVfxPhase = layer.vfx[0].element.dataset.phase;
  const firstJobs = Array.from(scheduler.jobs.keys());

  runtime.play(second);
  assert.notEqual(layer.floats[0].element.dataset.phase, skillFloatPhase);
  assert.notEqual(layer.vfx[0].element.dataset.phase, skillVfxPhase);
  assert.equal(layer.floats[0].value.textContent, '-22');
  assert.equal(layer.floats[0].badge.textContent, '暴击');
  assert.equal(
    Object.hasOwn(layer.vfx[0].element.dataset, 'skillId'),
    false,
    '普通攻击复用技能 VFX 槽时不得残留旧 skillId',
  );
  assert.ok(firstJobs.every((id) => scheduler.jobs.get(id).cancelled));
  assert.deepEqual(runtime.snapshot().active, { floats: 1, vfx: 1 });

  const secondJobs = Array.from(scheduler.jobs.entries())
    .filter(([, job]) => !job.cancelled)
    .map(([id]) => id);
  runtime.clear();
  assert.deepEqual(runtime.snapshot().active, { floats: 0, vfx: 0 });
  assert.equal(layer.floats[0].value.textContent, '');
  assert.equal(layer.vfx[0].element.dataset.active, 'false');
  assert.equal(
    layer.vfx[0].element.style.getPropertyValue('--fx-duration'),
    '',
  );
  assert.ok(secondJobs.every((id) => scheduler.jobs.get(id).cancelled));
  assert.ok(secondJobs.every((id) => scheduler.fire(id) === false));
});

test('投射物从施法者投影飞向目标投影，未知/缺失投影不抛错', () => {
  const layer = createFakeLayer({ floats: 2, vfx: 2 });
  const scheduler = createScheduler();
  const positions = {
    'p-1': { visible: true, x: 100, y: 200 },
    'm-2': { visible: true, x: 280, y: 120 },
  };
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: (actorId) => {
      if (actorId === 'broken') throw new Error('projector failed');
      return positions[actorId] ?? null;
    },
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });

  const fireSkill = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '火控制',
    effectKind: 'damage',
    damage: 52,
  });
  assert.deepEqual(runtime.play(fireSkill), { floats: 1, vfx: 2, skipped: 0 });
  const projectile = layer.vfx[0].element;
  const burst = layer.vfx[1].element;
  assert.equal(projectile.dataset.vfx, 'projectile');
  assert.equal(projectile.dataset.phase, 'a');
  assert.equal(projectile.style.getPropertyValue('--fx-from-x'), '100.0px');
  assert.equal(projectile.style.getPropertyValue('--fx-from-y'), '220.0px');
  assert.equal(projectile.style.getPropertyValue('--fx-to-x'), '280.0px');
  assert.equal(projectile.style.getPropertyValue('--fx-to-y'), '140.0px');
  assert.match(projectile.style.getPropertyValue('--fx-angle'), /^-?\d+\.\ddeg$/);
  assert.equal(projectile.style.getPropertyValue('--fx-duration'), '280ms');
  assert.equal(burst.dataset.vfx, 'burst');
  assert.equal(burst.dataset.active, 'false');
  assert.equal(burst.dataset.pending, 'true');
  assert.equal(burst.dataset.originalDelayMs, '230');
  assert.equal(burst.dataset.webDelayMs, '230');
  assert.equal(burst.style.getPropertyValue('--fx-delay'), '0ms');
  assert.equal(burst.style.getPropertyValue('--fx-x'), '280.0px');
  assert.equal(burst.style.getPropertyValue('--fx-y'), '138.0px');
  assert.equal(layer.floats[0].element.dataset.tone, 'damage');
  assert.equal(layer.floats[0].badge.textContent, '火控制');
  positions['m-2'] = { visible: true, x: 340, y: 160 };
  const burstReveal = Array.from(scheduler.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 230
  ));
  assert.ok(burstReveal, '延迟命中爆点应在真正显示前等待而不是空激活');
  assert.equal(scheduler.fire(burstReveal[0]), true);
  assert.equal(burst.dataset.active, 'true');
  assert.equal(burst.dataset.pending, undefined);
  assert.equal(
    burst.style.getPropertyValue('--fx-x'),
    '340.0px',
    '延迟特效真正显示时必须按目标最新投影重定位',
  );

  assert.deepEqual(runtime.play({}), { floats: 0, vfx: 0, skipped: 0 });
  const missing = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'broken',
    targetId: 'missing',
    skillId: 20,
    damage: 5,
  });
  assert.deepEqual(runtime.play(missing), { floats: 0, vfx: 0, skipped: 3 });
  assert.deepEqual(
    runtime.play({
      floats: [{}],
      vfx: [{ type: 'not-a-vfx' }],
    }),
    { floats: 0, vfx: 0, skipped: 2 },
  );
});

test('伤害跳字避让名字牌，屏边施法起手特效锚定到可视区', () => {
  const layer = createFakeLayer({
    floats: 2,
    vfx: 4,
    width: 760,
    height: 520,
  });
  const scheduler = createScheduler();
  const positions = {
    'p-1': { visible: true, x: 720, y: 546.7 },
    'm-2': { visible: true, x: 175.6, y: 403.4 },
  };
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: (actorId) => positions[actorId] ?? null,
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });
  const manifest = magicAssetSummary();
  const artPlan = buildCombatArtPlan({
    skillId: 20,
    classId: 6,
    skillLevel: 1,
  });
  const spec = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    attackerName: '法师',
    targetId: 'm-2',
    targetName: '荒原狼',
    skillId: 20,
    skillName: '舞动的火花',
    effectKind: 'damage',
    hit: true,
    damage: 20,
    artPlan,
  }, {
    magicVisualResolver: (descriptor) => resolveMagicAssetVisual(
      descriptor,
      manifest,
    ),
  });

  assert.deepEqual(runtime.play(spec), { floats: 1, vfx: 3, skipped: 0 });
  assert.equal(
    layer.floats[0].element.style.getPropertyValue('--combat-y'),
    '337.4px',
    '跳字必须位于名字牌上方，而不是与名字牌重叠',
  );
  assert.equal(
    layer.vfx[0].element.style.getPropertyValue('--fx-y'),
    '416.0px',
    '屏边施法者的 start 特效必须回收到可视区内',
  );
  assert.equal(
    layer.vfx[1].element.style.getPropertyValue('--fx-y'),
    '416.0px',
    '屏边施法者的 charge 特效必须回收到可视区内',
  );
  assert.equal(
    layer.vfx[2].element.style.getPropertyValue('--fx-y'),
    '416.0px',
    '目标已在可视区时命中爆点保持原投影位置',
  );
  assert.equal(layer.dataset.readability, COMBAT_FEEDBACK_READABILITY_MODE);
  assert.equal(
    layer.floats[0].element.dataset.readability,
    COMBAT_FEEDBACK_READABILITY_MODE,
  );
  assert.equal(
    layer.vfx[2].element.dataset.readability,
    COMBAT_FEEDBACK_READABILITY_MODE,
  );
  assert.equal(
    runtime.snapshot().readability,
    COMBAT_FEEDBACK_READABILITY_MODE,
  );
  runtime.clear();
});

test('Art 31 反馈按原版阶段生成 PNG VFX、WAV 音效与命中延迟跳字', () => {
  const manifest = magicAssetSummary();
  const magicVisualResolver = (descriptor) => resolveMagicAssetVisual(
    descriptor,
    manifest,
  );
  const artPlan = buildCombatArtPlan({
    skillId: 20,
    classId: 6,
    skillLevel: 1,
  });
  assert.equal(artPlan.ok, true);
  const spec = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    attackerName: '法师',
    targetId: 'm-2',
    targetName: '狼',
    skillId: 20,
    skillName: '舞动的火花',
    effectKind: 'damage',
    hit: true,
    damage: 77,
    artPlan,
  }, { magicVisualResolver });

  assert.equal(spec.provenance, ART_COMBAT_FEEDBACK_PROVENANCE);
  assert.equal(spec.provenance.source, 'gayax-combat-art');
  assert.equal(spec.float.delayMs, 2500);
  assert.equal(spec.float.text, '-77');
  assert.deepEqual(spec.art, {
    artId: 31,
    skillId: 20,
    selectionSource: 'default-class',
    name: '舞动的火花',
    hitAtMs: 2500,
    stageTiming: 'server-500ms-pulse-upper-bound',
    visualCount: 3,
    audioCount: 2,
    resolvedVisualCount: 3,
    resolvedSoundCount: 2,
  });
  assert.deepEqual(spec.audio, [
    {
      url: '/api/combat-art/sounds/fire_cast1.wav',
      delayMs: 350,
      stage: 'charge',
      soundId: 404,
      volume: 1,
      source: 'gayax-combat-art',
    },
    {
      url: '/api/combat-art/sounds/fire_hit2.wav',
      delayMs: 2500,
      stage: 'hit',
      soundId: 445,
      volume: 1,
      source: 'gayax-combat-art',
    },
  ]);
  assert.deepEqual(
    spec.vfx.map((entry) => ({
      type: entry.type,
      actorId: entry.actorId,
      delayMs: entry.delayMs,
      startMs: entry.art.startMs,
      durationMs: entry.durationMs,
      artStage: entry.art.stage,
      visualId: entry.art.visualId,
      frames: entry.magicAsset.frames.map((frame) => frame.fileName),
    })),
    [
      {
        type: 'burst',
        actorId: 'p-1',
        delayMs: 0,
        startMs: 400,
        durationMs: 2000,
        artStage: 'start',
        visualId: 65,
        frames: ['0065_00.png'],
      },
      {
        type: 'burst',
        actorId: 'p-1',
        delayMs: 350,
        startMs: 400,
        durationMs: 4800,
        artStage: 'charge',
        visualId: 26,
        frames: ['0026_00.png'],
      },
      {
        type: 'burst',
        actorId: 'm-2',
        delayMs: 2500,
        startMs: 400,
        durationMs: 2600,
        artStage: 'hit',
        visualId: 27,
        frames: ['0027_00.png', '0027_01.png', '0027_02.png'],
      },
    ],
  );
  assert.ok(spec.vfx.every((entry) => entry.source === 'gayax-combat-art'));
  assert.ok(spec.vfx.every((entry) => entry.magicAsset.loop === false));

  const miss = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '舞动的火花',
    effectKind: 'damage',
    hit: false,
    damage: 0,
    artPlan,
  }, { magicVisualResolver });
  assert.equal(Object.hasOwn(miss, 'art'), false);
  assert.equal(Object.hasOwn(miss, 'audio'), false);
  assert.equal(Object.hasOwn(miss.float, 'delayMs'), false);
  assert.equal(miss.provenance, COMBAT_FEEDBACK_PROVENANCE);
  assert.deepEqual(miss.vfx.map((entry) => entry.tone), ['dodge']);
  assert.equal(miss.vfx[0].art, undefined);
});

test('全部 23 个主动技能均有非降级 VFX 契约并可消费独立 Art 阶段', () => {
  const expectedSkillVfx = {
    18: ['melee-slash', 'physical'],
    19: ['melee-slash', 'physical'],
    20: ['projectile-impact', 'fire'],
    22: ['projectile-impact', 'water'],
    23: ['projectile-impact', 'wind'],
    24: ['projectile-impact', 'earth'],
    26: ['heal-aura', 'heal'],
    27: ['heal-aura', 'heal'],
    32: ['melee-slash', 'physical'],
    34: ['projectile-impact', 'nature'],
    35: ['projectile-impact', 'arcane'],
    39: ['melee-slash', 'physical'],
    41: ['melee-slash', 'physical'],
    42: ['projectile-impact', 'song'],
    43: ['heal-aura', 'heal'],
    45: ['projectile-impact', 'song'],
    46: ['projectile-impact', 'song'],
    54: ['projectile-impact', 'nature'],
    55: ['melee-slash', 'physical'],
    56: ['projectile-impact', 'holy'],
    59: ['projectile-impact', 'holy'],
    60: ['melee-slash', 'physical'],
    63: ['heal-aura', 'heal'],
  };
  const activeSkillIds = Object.values(GAMEPLAY_RULES.skillRuntime)
    .filter((entry) => entry.category === 'active' && entry.castable)
    .map((entry) => entry.skillId)
    .sort((left, right) => left - right);
  const effectSkillIds = Object.keys(GAMEPLAY_RULES.skillEffects)
    .map(Number)
    .sort((left, right) => left - right);
  assert.equal(activeSkillIds.length, 23);
  assert.deepEqual(effectSkillIds, activeSkillIds);
  assert.deepEqual(
    Object.keys(expectedSkillVfx).map(Number).sort((left, right) => left - right),
    activeSkillIds,
  );

  const manifest = magicAssetSummary();
  const magicVisualResolver = (descriptor) => resolveMagicAssetVisual(
    descriptor,
    manifest,
  );
  for (const skillId of activeSkillIds) {
    const effect = GAMEPLAY_RULES.skillEffects[String(skillId)];
    const [style, tone] = expectedSkillVfx[skillId];
    const isHeal = effect.kind === 'heal';
    const skillName = `技能-${skillId}`;
    const payload = {
      kind: 'skill',
      attackerId: 'caster-1',
      attackerName: '施法者',
      targetId: 'target-1',
      targetName: '训练目标',
      skillId,
      skillName,
      effectKind: effect.kind,
      hit: true,
      critical: false,
      damage: isHeal ? 0 : 40,
      heal: isHeal ? 28 : 0,
    };

    const temporary = buildCombatFeedback(payload);
    assert.equal(temporary.mode, isHeal ? 'heal' : 'skill');
    assert.equal(temporary.outcome, isHeal ? 'heal' : 'damage');
    assert.deepEqual(temporary.tags, [isHeal ? 'heal' : 'skill-damage']);
    assert.equal(temporary.degraded, false, `skill ${skillId} 不应降级`);
    assert.equal(temporary.provenance, COMBAT_FEEDBACK_PROVENANCE);
    assert.equal(temporary.skillVfx.style, style, `skill ${skillId} style`);
    assert.equal(temporary.skillVfx.tone, tone, `skill ${skillId} tone`);
    assert.equal(temporary.skillVfx.inferred, false);
    assert.ok(temporary.skillVfx.label.length > 0);
    if (style === 'melee-slash') {
      assert.deepEqual(temporary.vfx.map((entry) => entry.type), ['slash']);
    } else if (style === 'heal-aura') {
      assert.deepEqual(
        temporary.vfx.map((entry) => entry.type),
        ['heal-aura', 'heal-aura'],
      );
    } else {
      assert.deepEqual(
        temporary.vfx.map((entry) => entry.type),
        ['projectile', 'burst'],
      );
    }
    assert.ok(
      temporary.vfx.every((entry) => entry.source === 'web-replica-temporary'),
    );
    const fallbackWithAssets = buildCombatFeedback(payload, {
      magicVisualResolver,
    });
    assert.equal(fallbackWithAssets.provenance, COMBAT_FEEDBACK_PROVENANCE);
    assert.ok(
      fallbackWithAssets.vfx.every((entry) => (
        entry.magicAsset?.frames?.length > 0
        && entry.magicAsset.provenance?.confidence === 'B-inferred'
      )),
      `skill ${skillId} 无 Art 时也必须解析到原版候选 PNG`,
    );

    const hitAtMs = 640 + (skillId % 7) * 20;
    const withArt = buildCombatFeedback({
      ...payload,
      artPlan: createSyntheticArtPlan(skillId, { hitAtMs }),
    }, { magicVisualResolver });
    assert.equal(withArt.art.skillId, skillId);
    assert.equal(withArt.art.artId, 8000 + skillId);
    assert.equal(withArt.art.hitAtMs, hitAtMs);
    assert.equal(withArt.art.visualCount, 2);
    assert.equal(withArt.art.resolvedVisualCount, 2);
    assert.equal(withArt.art.audioCount, 2);
    assert.equal(withArt.art.resolvedSoundCount, 2);
    assert.equal(withArt.float.delayMs, hitAtMs);
    assert.equal(withArt.audio.length, 2);
    assert.equal(withArt.degraded, false);
    assert.equal(withArt.provenance, ART_COMBAT_FEEDBACK_PROVENANCE);
    assert.deepEqual(
      withArt.vfx.map((entry) => entry.art.stage),
      ['start', 'hit'],
    );
    assert.deepEqual(
      withArt.vfx.map((entry) => entry.tone),
      [tone, tone],
    );
    assert.ok(
      withArt.vfx.every((entry) => (
        entry.source === 'gayax-combat-art'
        && entry.magicAsset?.frames?.length > 0
      )),
      `skill ${skillId} Art 视觉未解析`,
    );
  }
});

test('缺失 Art visual 保留临时 VFX 并明确降级证据', () => {
  const manifest = magicAssetSummary();
  const magicVisualResolver = (descriptor) => resolveMagicAssetVisual(
    descriptor,
    manifest,
  );
  const artPlan = buildCombatArtPlan({
    artId: 3151,
    skillId: 80,
    classId: 1,
    skillLevel: 9,
  });
  assert.equal(artPlan.ok, true);
  assert.equal(artPlan.unresolved[0].visualId, 108);

  const spec = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 80,
    skillName: '魔法技能初始化',
    effectKind: 'magic',
    hit: true,
    damage: 12,
    artPlan,
  }, { magicVisualResolver });

  assert.equal(spec.degraded, true);
  assert.equal(spec.provenance, COMBAT_FEEDBACK_PROVENANCE);
  assert.equal(spec.provenance.source, 'web-replica-temporary');
  assert.equal(spec.art.visualCount, 0);
  assert.equal(spec.art.resolvedVisualCount, 0);
  assert.ok(spec.vfx.length > 0);
  assert.ok(spec.vfx.every((entry) => entry.art === undefined));
  assert.ok(spec.vfx.every((entry) => entry.source !== 'gayax-combat-art'));
});

test('Art 运行时压缩为可读时间线、立即显示跳字并调度重投影 VFX 与 WAV', () => {
  const layer = createFakeLayer({ floats: 2, vfx: 4 });
  const scheduler = createScheduler();
  const played = [];
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: (actorId) => (
      actorId === 'p-1'
        ? { visible: true, x: 100, y: 200 }
        : { visible: true, x: 280, y: 120 }
    ),
    playSound: (cue) => {
      played.push(cue);
    },
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });
  const manifest = magicAssetSummary();
  const artPlan = buildCombatArtPlan({
    skillId: 20,
    classId: 6,
    skillLevel: 1,
  });
  const spec = buildCombatFeedback({
    kind: 'skill',
    attackerId: 'p-1',
    targetId: 'm-2',
    skillId: 20,
    skillName: '舞动的火花',
    effectKind: 'damage',
    hit: true,
    damage: 77,
    artPlan,
  }, {
    magicVisualResolver: (descriptor) => resolveMagicAssetVisual(
      descriptor,
      manifest,
    ),
  });

  assert.deepEqual(runtime.play(spec), { floats: 1, vfx: 3, skipped: 0 });
  const float = layer.floats[0].element;
  assert.equal(float.dataset.active, 'true');
  assert.equal(float.dataset.originalDelayMs, '2500');
  assert.equal(float.dataset.webDelayMs, '0');
  assert.equal(float.style.getPropertyValue('--combat-delay'), '0ms');
  assert.equal(float.style.getPropertyValue('--combat-duration'), '950ms');
  assert.ok(
    Array.from(scheduler.jobs.values()).some(
      (job) => !job.cancelled && job.delay === 1030,
    ),
  );

  const startVfx = layer.vfx[0].element;
  const chargeVfx = layer.vfx[1].element;
  const hitVfx = layer.vfx[2].element;
  assert.equal(startVfx.dataset.artStage, 'start');
  assert.equal(startVfx.dataset.artVisualId, '65');
  assert.equal(startVfx.dataset.active, 'false');
  assert.equal(startVfx.dataset.pending, 'true');
  assert.equal(startVfx.dataset.originalDelayMs, '400');
  assert.equal(startVfx.dataset.webDelayMs, '44');
  assert.equal(startVfx.style.getPropertyValue('--fx-delay'), '0ms');
  assert.equal(startVfx.style.getPropertyValue('--fx-duration'), '2000ms');
  assert.equal(chargeVfx.dataset.artStage, 'charge');
  assert.equal(chargeVfx.dataset.artVisualId, '26');
  assert.equal(chargeVfx.dataset.pending, 'true');
  assert.equal(chargeVfx.dataset.originalDelayMs, '750');
  assert.equal(chargeVfx.dataset.webDelayMs, '83');
  assert.equal(chargeVfx.style.getPropertyValue('--fx-delay'), '0ms');
  assert.equal(chargeVfx.style.getPropertyValue('--fx-duration'), '4800ms');
  assert.equal(hitVfx.dataset.artStage, 'hit');
  assert.equal(hitVfx.dataset.artVisualId, '27');
  assert.equal(hitVfx.dataset.pending, 'true');
  assert.equal(hitVfx.dataset.originalDelayMs, '2900');
  assert.equal(hitVfx.dataset.webDelayMs, '320');
  assert.equal(hitVfx.style.getPropertyValue('--fx-delay'), '0ms');
  assert.equal(hitVfx.style.getPropertyValue('--fx-duration'), '2600ms');
  assert.ok(
    Number(hitVfx.dataset.webDelayMs) <= 320,
    'Web 可读时间线必须把原版 2.9 秒命中拖到最迟 320ms 内',
  );

  const activationJobs = Array.from(scheduler.jobs.entries());
  const chargeAudio = activationJobs.find(([, job]) => (
    !job.cancelled && job.delay === 39
  ));
  const hitAudio = activationJobs.find(([, job]) => (
    !job.cancelled && job.delay === 276
  ));
  assert.ok(chargeAudio, '蓄力阶段 WAV 应按压缩时间线调度');
  assert.ok(hitAudio, '命中阶段 WAV 应按压缩时间线调度');
  assert.equal(scheduler.fire(hitAudio[0]), true);
  assert.deepEqual(played, [{
    url: '/api/combat-art/sounds/fire_hit2.wav',
    delayMs: 2500,
    stage: 'hit',
    soundId: 445,
    volume: 1,
    source: 'gayax-combat-art',
  }]);
  assert.equal(scheduler.fire(chargeAudio[0]), true);
  assert.equal(played.length, 2);
  assert.equal(played[1].url, '/api/combat-art/sounds/fire_cast1.wav');
  assert.equal(played[1].stage, 'charge');

  const pendingStart = activationJobs.find(([, job]) => (
    !job.cancelled && job.delay === 44
  ));
  const pendingCharge = activationJobs.find(([, job]) => (
    !job.cancelled && job.delay === 83
  ));
  const pendingHit = activationJobs.find(([, job]) => (
    !job.cancelled && job.delay === 320
  ));
  assert.ok(pendingStart && pendingCharge && pendingHit);
  assert.equal(scheduler.fire(pendingStart[0]), true);
  assert.equal(startVfx.dataset.active, 'true');
  assert.equal(scheduler.fire(pendingCharge[0]), true);
  assert.equal(chargeVfx.dataset.active, 'true');
  assert.equal(scheduler.fire(pendingHit[0]), true);
  assert.equal(hitVfx.dataset.active, 'true');
  assert.equal(hitVfx.dataset.phase, 'a');
  assert.equal(hitVfx.dataset.magicAsset, '0027_00.png');

  const hitFrameTimer = Array.from(scheduler.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 500
  ));
  assert.ok(
    hitFrameTimer,
    '命中 3 帧应在实际显示后按原版帧间隔推进',
  );
  assert.equal(scheduler.fire(hitFrameTimer[0]), true);
  assert.equal(hitVfx.dataset.magicFrameIndex, '1');
  assert.equal(hitVfx.dataset.magicAsset, '0027_01.png');
  const secondFrameTimer = Array.from(scheduler.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 500
  ));
  assert.ok(secondFrameTimer);
  assert.equal(scheduler.fire(secondFrameTimer[0]), true);
  assert.equal(hitVfx.dataset.magicFrameIndex, '2');
  assert.equal(hitVfx.dataset.magicAsset, '0027_02.png');
  assert.equal(
    Array.from(scheduler.jobs.values()).filter((job) => (
      !job.cancelled && job.delay === 500
    )).length,
    0,
    'loop=false 的 Art 帧序列到末帧后不得循环重排',
  );

  const activeJobsBeforeClear = Array.from(scheduler.jobs.entries())
    .filter(([, job]) => !job.cancelled)
    .map(([id]) => id);
  runtime.clear();
  assert.deepEqual(runtime.snapshot().active, { floats: 0, vfx: 0 });
  assert.equal(float.style.getPropertyValue('--combat-delay'), '');
  assert.equal(startVfx.dataset.artStage, undefined);
  assert.equal(Object.hasOwn(hitVfx.dataset, 'artId'), false);
  assert.ok(activeJobsBeforeClear.every((id) => scheduler.fire(id) === false));

  const throwingLayer = createFakeLayer({ floats: 1, vfx: 2 });
  const throwingScheduler = createScheduler();
  const throwingRuntime = createCombatFeedbackRuntime({
    layer: throwingLayer,
    projectActor: () => ({ visible: true, x: 100, y: 100 }),
    playSound: () => {
      throw new Error('blocked');
    },
    setTimeout: throwingScheduler.setTimeout,
    clearTimeout: throwingScheduler.clearTimeout,
  });
  const singleAudioSpec = {
    floats: [],
    vfx: [],
    audio: [{
      url: '/api/combat-art/sounds/fire_hit2.wav',
      delayMs: 0,
      stage: 'hit',
      soundId: 445,
      volume: 1,
      source: 'gayax-combat-art',
    }],
  };
  assert.deepEqual(
    throwingRuntime.play(singleAudioSpec),
    { floats: 0, vfx: 0, skipped: 0 },
  );
  const audioTimer = Array.from(throwingScheduler.jobs.keys())[0];
  assert.doesNotThrow(() => throwingScheduler.fire(audioTimer));
});

test('无 loop 声明的旧多帧资源仍循环，clear() 取消尚未触发的音效', () => {
  const layer = createFakeLayer({ floats: 1, vfx: 1 });
  const scheduler = createScheduler();
  const played = [];
  const runtime = createCombatFeedbackRuntime({
    layer,
    projectActor: () => ({ visible: true, x: 120, y: 90 }),
    playSound: (cue) => {
      played.push(cue);
      return Promise.reject(new Error('autoplay blocked'));
    },
    setTimeout: scheduler.setTimeout,
    clearTimeout: scheduler.clearTimeout,
  });
  const result = runtime.play({
    floats: [],
    vfx: [{
      type: 'burst',
      actorId: 'm-1',
      tone: 'arcane',
      delayMs: 0,
      durationMs: 400,
      magicAsset: {
        frames: [
          { url: '/api/magic-assets/textures/0003_01.png', fileName: '0003_01.png' },
          { url: '/api/magic-assets/textures/0003_02.png', fileName: '0003_02.png' },
        ],
        frameDurationMs: 100,
      },
    }],
    audio: [{
      url: '/api/combat-art/sounds/fire_hit2.wav',
      delayMs: 200,
      stage: 'hit',
      soundId: 445,
      volume: 0.5,
      source: 'gayax-combat-art',
    }],
  });
  assert.deepEqual(result, { floats: 0, vfx: 1, skipped: 0 });
  const element = layer.vfx[0].element;
  assert.equal(element.dataset.magicAsset, '0003_01.png');
  const firstFrameTimer = Array.from(scheduler.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 100
  ));
  assert.ok(firstFrameTimer);
  assert.equal(scheduler.fire(firstFrameTimer[0]), true);
  assert.equal(element.dataset.magicAsset, '0003_02.png');
  const secondFrameTimer = Array.from(scheduler.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 100
  ));
  assert.ok(secondFrameTimer);
  assert.equal(scheduler.fire(secondFrameTimer[0]), true);
  assert.equal(element.dataset.magicAsset, '0003_01.png');

  const audioTimer = Array.from(scheduler.jobs.entries()).find(([, job]) => (
    !job.cancelled && job.delay === 200
  ));
  assert.ok(audioTimer);
  runtime.clear();
  assert.equal(scheduler.fire(audioTimer[0]), false);
  assert.deepEqual(played, []);
});

test('UI 与源码契约保持固定容量、动效字段和无强制 reflow 清理', () => {
  const indexHtml = fs.readFileSync(
    path.join(projectRoot, 'public', 'index.html'),
    'utf8',
  );
  const gameCss = fs.readFileSync(
    path.join(projectRoot, 'public', 'game.css'),
    'utf8',
  );
  const gameApp = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );

  assert.match(
    indexHtml,
    /id="combatFxLayer"[^>]*aria-hidden="true"[^>]*data-source="web-replica-temporary"/,
  );
  assert.equal(
    (indexHtml.match(/data-combat-slot="float"/g) ?? []).length,
    COMBAT_FLOAT_CAPACITY,
  );
  assert.equal(
    (indexHtml.match(/data-combat-slot="vfx"/g) ?? []).length,
    COMBAT_VFX_CAPACITY,
  );

  for (const name of [
    'combat-float-damage-a',
    'combat-float-critical-a',
    'combat-float-dodge-a',
    'combat-float-heal-a',
    'combat-float-kill-a',
    'combat-float-miss-a',
    'combat-float-defeat-a',
    'combat-vfx-life-a',
    'combat-vfx-slash-a',
    'combat-vfx-projectile-a',
    'combat-vfx-burst-ring-a',
    'combat-vfx-heal-ring-a',
    'combat-vfx-heal-pillar-a',
  ]) {
    assert.match(gameCss, new RegExp(`@keyframes ${name}\\s*\\{`));
  }
  assert.match(gameCss, /\.combat-fx-layer\s*\{[^}]*pointer-events:\s*none;/);
  const combatLayerStart = gameCss.indexOf('.combat-fx-layer {');
  const combatLayerEnd = gameCss.indexOf('}', combatLayerStart);
  assert.ok(combatLayerStart >= 0 && combatLayerEnd > combatLayerStart);
  const combatLayerBlock = gameCss.slice(combatLayerStart, combatLayerEnd + 1);
  assert.match(combatLayerBlock, /z-index:\s*auto;/);
  assert.doesNotMatch(combatLayerBlock, /isolation\s*:\s*isolate;/);
  assert.doesNotMatch(combatLayerBlock, /contain\s*:/);
  assert.match(gameCss, /\.target-panel\s*\{[^}]*z-index:\s*18;/s);
  assert.doesNotMatch(
    gameCss.match(/\.target-panel\s*\{[^}]*\}/s)?.[0] ?? '',
    /backdrop-filter/,
  );
  assert.doesNotMatch(
    gameCss.match(/\.hud-character\s*\{[^}]*\}/s)?.[0] ?? '',
    /backdrop-filter/,
  );
  assert.doesNotMatch(
    gameCss.match(/\.action-slots\s*\{[^}]*\}/s)?.[0] ?? '',
    /backdrop-filter/,
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-magic-asset\]::after\s*\{[^}]*display:\s*none;/s,
  );
  assert.match(gameCss, /\.combat-vfx\s*\{[^}]*z-index:\s*8;/s);
  assert.match(gameCss, /\.combat-float\s*\{[^}]*z-index:\s*9;/s);
  assert.match(gameCss, /\.combat-float\s*\{[^}]*transform:/);
  assert.match(gameCss, /\.combat-vfx\[data-vfx="projectile"\]/);
  assert.match(gameCss, /\.combat-vfx\[data-vfx="heal-aura"\]/);
  assert.match(gameCss, /\.player-damage-flash\.is-active-alt/);
  assert.match(gameCss, /\.combat-float\[data-tone="miss"\]\s*\{/);
  assert.match(gameCss, /\.combat-float\[data-tone="defeat"\]\s*\{/);
  assert.match(gameCss, /\.combat-vfx\[data-tone="miss"\]\s*\{/);
  assert.match(gameCss, /\.combat-vfx\[data-tone="defeat"\]\s*\{/);
  assert.match(
    gameCss,
    /\.combat-float\[data-active="true"\]\[data-tone="miss"\]\[data-phase="a"\]/,
  );
  assert.match(
    gameCss,
    /\.combat-float\[data-active="true"\]\[data-tone="defeat"\]\[data-phase="a"\]/,
  );
  assert.match(gameCss, /\.player-damage-flash\[data-tone="miss"\]\s*\{/);
  assert.match(gameCss, /\.player-damage-flash\[data-tone="defeat"\]\s*\{/);
  assert.match(gameCss, /\.player-damage-flash\[data-tone="miss"\] span\s*\{/);
  assert.match(gameCss, /\.player-damage-flash\[data-tone="defeat"\] span\s*\{/);
  assert.equal(
    (gameCss.match(/animation-delay:\s*var\(--combat-delay,\s*0ms\);/g) ?? [])
      .length,
    2,
  );

  assert.match(gameApp, /from '\.\/combat-feedback\.js'/);
  assert.match(gameApp, /createCombatFeedbackRuntime\(\{/);
  assert.match(gameApp, /playSound: playCombatArtSound/);
  assert.match(gameApp, /new AudioConstructor\(url\)/);
  assert.match(
    gameApp,
    /projectActor: \(actorId\) => state\.renderer\?\.projectActor\?\.\(actorId\)/,
  );
  assert.match(gameApp, /const feedback = buildCombatFeedback\(payload/);
  assert.match(gameApp, /if \(feedback\) combatFeedback\.play\(feedback\);/);
  assert.match(gameApp, /missed: feedback\.missed/);
  assert.match(gameApp, /defeated: feedback\.defeated/);
  assert.match(gameApp, /function describeCombatEvent\(payload, feedback = null\)/);
  assert.match(gameApp, /你闪避了 \$\{attacker\} 的攻击/);
  assert.match(gameApp, /\$\{attacker\} 的攻击未命中你/);
  assert.equal(
    (gameApp.match(/appendCombatMessage\(describeCombatEvent\(payload, feedback\), tone\);/g) ?? [])
      .length,
    2,
  );
  assert.doesNotMatch(gameApp, /offsetWidth/);
  const feedbackBlock = gameApp.slice(
    gameApp.indexOf('function triggerPlayerDamageFeedback'),
    gameApp.indexOf('function stopDeathCountdown'),
  );
  assert.match(feedbackBlock, /is-active-alt/);
  assert.match(feedbackBlock, /is-hit-alt/);
  assert.match(feedbackBlock, /missed = false/);
  assert.match(feedbackBlock, /defeated = false/);
  assert.match(feedbackBlock, /layer\.dataset\.tone = tone/);
  assert.match(feedbackBlock, /is-miss-alt/);
  assert.match(feedbackBlock, /is-defeat-alt/);
  assert.doesNotMatch(feedbackBlock, /updateNameplates/);
  assert.ok(
    (gameApp.match(/combatFeedback\.clear\(\);/g) ?? []).length >= 2,
    '切图与退出清理必须调用 combatFeedback.clear()',
  );

  const mobileBlockStart = gameCss.indexOf('@media (max-width: 620px)');
  const mobileBlockEnd = gameCss.indexOf(
    '@media (orientation: landscape) and (max-height: 500px)',
  );
  assert.ok(mobileBlockStart >= 0 && mobileBlockEnd > mobileBlockStart);
  const mobileBlock = gameCss.slice(mobileBlockStart, mobileBlockEnd);
  assert.match(mobileBlock, /\.combat-float\s*\{[^}]*font-size:/s);
  assert.match(mobileBlock, /\.combat-vfx\s*\{[^}]*width:\s*4\.2rem;/s);
  assert.match(
    mobileBlock,
    /\.combat-vfx\[data-vfx="projectile"\]\[data-magic-asset\]\s*\{/,
  );
  assert.match(
    mobileBlock,
    /\.combat-vfx\[data-vfx="slash"\]\[data-magic-asset\]\s*\{/,
  );
  assert.match(
    mobileBlock,
    /\.combat-vfx\[data-vfx="burst"\]\[data-magic-asset\]\s*\{/,
  );
  assert.match(
    mobileBlock,
    /\.combat-vfx\[data-vfx="heal-aura"\]\[data-magic-asset\]\s*\{/,
  );
  assert.match(mobileBlock, /\.player-damage-flash span\s*\{[^}]*font-size:/s);
  assert.match(
    mobileBlock,
    /\.player-damage-flash\[data-tone="defeat"\] span\s*\{/,
  );

  const reducedMotionBlock = gameCss.slice(
    gameCss.indexOf('@media (prefers-reduced-motion: reduce)'),
  );
  assert.match(
    reducedMotionBlock,
    /\.combat-float\[data-active="true"\]\s*\{[^}]*opacity:\s*1\s*!important;[^}]*animation:\s*none\s*!important;/s,
  );
  assert.match(
    reducedMotionBlock,
    /\.combat-float\[data-active="true"\]\s+\.combat-float-value[\s\S]*?opacity:\s*1\s*!important;/,
  );
  assert.match(
    reducedMotionBlock,
    /\.combat-vfx\[data-active="true"\]\s*\{[^}]*opacity:\s*1\s*!important;[^}]*animation:\s*none\s*!important;/s,
  );
  assert.match(
    reducedMotionBlock,
    /\.combat-vfx\[data-active="true"\]::before,\s*\.combat-vfx\[data-active="true"\]::after\s*\{[^}]*opacity:\s*1\s*!important;[^}]*animation:\s*none\s*!important;/s,
  );
  assert.match(
    reducedMotionBlock,
    /\.player-damage-flash\.is-active,\s*\.player-damage-flash\.is-active-alt\s*\{[^}]*opacity:\s*1\s*!important;/s,
  );
  assert.match(
    reducedMotionBlock,
    /\.hud-character\.is-miss,\s*\.hud-character\.is-defeat,/s,
  );
  assert.match(
    reducedMotionBlock,
    /\.hud-character\.is-miss-alt,\s*\.hud-character\.is-defeat-alt\s*\{/s,
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-magic-asset\]::before\s*\{[^}]*background-position:\s*var\(--fx-magic-position,\s*center\);[^}]*background-size:\s*var\(--fx-magic-size,\s*contain\);[^}]*mix-blend-mode:\s*normal;/s,
  );
  const screenMagicStart = gameCss.indexOf(
    '.combat-vfx[data-magic-asset][data-magic-blend="screen"]::before {',
  );
  const screenMagicEnd = gameCss.indexOf('}', screenMagicStart);
  assert.ok(screenMagicStart >= 0 && screenMagicEnd > screenMagicStart);
  const screenMagicBlock = gameCss.slice(screenMagicStart, screenMagicEnd + 1);
  assert.match(
    gameCss,
    /\.combat-vfx\[data-magic-asset\]\[data-magic-blend="screen"\]::before\s*\{[^}]*filter:[\s\S]*?brightness\(1\.68\)[\s\S]*?saturate\(1\.46\)/,
  );
  assert.doesNotMatch(
    screenMagicBlock,
    /drop-shadow/,
    'screen 黑底原版帧不能再对整张不透明方图加 drop-shadow，否则会画出矩形光边',
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-magic-asset\]::after\s*\{[^}]*display:\s*none;/s,
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-vfx="slash"\]\[data-magic-asset\]::after\s*\{[^}]*border-top-color:\s*var\(--fx-color\);/s,
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-art-stage="cast"\],\s*\.combat-vfx\[data-art-stage="hit"\]\s*\{[^}]*width:\s*10\.8rem;/s,
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-active="true"\]\[data-magic-blend="screen"\]\s*\{[^}]*mix-blend-mode:\s*screen;/,
  );
  assert.doesNotMatch(
    gameCss,
    /\.combat-fx-layer:has\([\s\S]*?mix-blend-mode:\s*screen;/,
    'screen 混合只能作用于 VFX，不能把伤害跳字与整层反馈一起混合到场景中',
  );
});

test('游戏入口、脚本与样式禁用旧缓存，图片仍可短缓存', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    for (const pathname of [
      '/',
      '/index.html',
      '/game-app.js',
      '/game.css',
      '/workbench.html',
    ]) {
      const response = await fetch(`${baseUrl}${pathname}`);
      assert.equal(response.status, 200, pathname);
      assert.equal(response.headers.get('cache-control'), 'no-cache', pathname);
    }
    const image = await fetch(`${baseUrl}/favicon.svg`);
    assert.equal(image.status, 200);
    assert.equal(
      image.headers.get('cache-control'),
      'public, max-age=300',
    );
  } finally {
    await app.close();
  }
});
