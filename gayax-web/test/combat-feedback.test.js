import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildCombatFeedback,
  COMBAT_FEEDBACK_PROVENANCE,
  COMBAT_FLOAT_CAPACITY,
  COMBAT_VFX_CAPACITY,
  createCombatFeedbackRuntime,
} from '../public/combat-feedback.js';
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

function createFakeLayer({ floats = 2, vfx = 2 } = {}) {
  const floatEntries = Array.from({ length: floats }, createFloatElement);
  const vfxEntries = Array.from({ length: vfx }, createVfxElement);
  return {
    floats: floatEntries,
    vfx: vfxEntries,
    dataset: {},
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

test('普通攻击、暴击、击杀与玩家受击生成完整事件规格', () => {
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
  assert.deepEqual(spec.tags, ['damage', 'critical', 'kill', 'player-hit']);
  assert.equal(spec.mode, 'basic');
  assert.equal(spec.playerHit, true);
  assert.equal(spec.degraded, false);
  assert.equal(spec.damage, 46);
  assert.deepEqual(spec.float, {
    actorId: 'self',
    targetId: 'self',
    attackerId: 'mob-7',
    role: 'player-hit',
    tone: 'kill',
    text: '-46',
    badge: '击杀 · 暴击',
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
  assert.equal(spec.vfx[0].tone, 'kill');
  assert.equal(spec.provenance, COMBAT_FEEDBACK_PROVENANCE);
  assert.equal(spec.provenance.source, 'web-replica-temporary');
  assert.equal(
    spec.provenance.originalAssetStatus,
    'MAGIC_GRS_NOT_RUNTIME_INTEGRATED',
  );
  assert.match(spec.provenance.note, /magic\.grs/);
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
  assert.equal(burst.style.getPropertyValue('--fx-delay'), '230ms');
  assert.equal(burst.style.getPropertyValue('--fx-x'), '280.0px');
  assert.equal(burst.style.getPropertyValue('--fx-y'), '138.0px');
  assert.equal(layer.floats[0].element.dataset.tone, 'damage');
  assert.equal(layer.floats[0].badge.textContent, '火控制');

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
  assert.match(gameCss, /\.combat-float\s*\{[^}]*transform:/);
  assert.match(gameCss, /\.combat-vfx\[data-vfx="projectile"\]/);
  assert.match(gameCss, /\.combat-vfx\[data-vfx="heal-aura"\]/);
  assert.match(gameCss, /\.player-damage-flash\.is-active-alt/);

  assert.match(gameApp, /from '\.\/combat-feedback\.js'/);
  assert.match(gameApp, /createCombatFeedbackRuntime\(\{/);
  assert.match(
    gameApp,
    /projectActor: \(actorId\) => state\.renderer\?\.projectActor\?\.\(actorId\)/,
  );
  assert.match(gameApp, /const feedback = buildCombatFeedback\(payload/);
  assert.match(gameApp, /if \(feedback\) combatFeedback\.play\(feedback\);/);
  assert.doesNotMatch(gameApp, /offsetWidth/);
  const feedbackBlock = gameApp.slice(
    gameApp.indexOf('function triggerPlayerDamageFeedback'),
    gameApp.indexOf('function stopDeathCountdown'),
  );
  assert.match(feedbackBlock, /is-active-alt/);
  assert.match(feedbackBlock, /is-hit-alt/);
  assert.doesNotMatch(feedbackBlock, /updateNameplates/);
  assert.ok(
    (gameApp.match(/combatFeedback\.clear\(\);/g) ?? []).length >= 2,
    '切图与退出清理必须调用 combatFeedback.clear()',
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
    gameCss,
    /\.combat-vfx\[data-magic-asset\]::before\s*\{[^}]*background-position:\s*var\(--fx-magic-position,\s*center\);[^}]*background-size:\s*var\(--fx-magic-size,\s*contain\);[^}]*mix-blend-mode:\s*var\(--fx-magic-blend,\s*normal\);/s,
  );
  assert.match(
    gameCss,
    /\.combat-vfx\[data-magic-asset\]\[data-magic-blend="screen"\]::before\s*\{[^}]*filter:[\s\S]*?brightness\(1\.35\)[\s\S]*?saturate\(1\.25\)/,
  );
  assert.match(
    gameCss,
    /\.combat-fx-layer:has\([\s\S]*?\.combat-vfx\[data-active="true"\]\[data-magic-blend="screen"\][\s\S]*?\)\s*\{[^}]*mix-blend-mode:\s*screen;/,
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
