import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  RF_W048_EVIDENCE,
  RF_W048_SCHEMA,
  reduceCombatResourceFeedback,
} from '../public/combat-resource-feedback.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const W047_CONTRACT_PATH = path.join(
  webRoot,
  'output',
  'forward-rf-w047-skill-effect-runtime',
  'skill-effect-runtime-contract.json',
);

function createState(overrides = {}) {
  return {
    selfId: 10,
    self: {
      id: 10,
      name: '施法者',
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      sp: 40,
      maxSp: 40,
    },
    playerInfo: {
      id: 10,
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      sp: 40,
      maxSp: 40,
    },
    target: {
      id: 20,
      name: '目标',
      hp: 500,
      maxHp: 500,
    },
    ...overrides,
  };
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  for (const nested of Object.values(value)) deepFreeze(nested);
  return Object.freeze(value);
}

test('RF-W048 证据边界固定为 E151/RF-W047 语义适配而非 wire 或 HUD 1:1', () => {
  assert.equal(RF_W048_SCHEMA, 'gayax-rf-w048-combat-resource-feedback-v1');
  assert.deepEqual(RF_W048_EVIDENCE.evidence, ['E151', 'RF-W047']);
  assert.equal(RF_W048_EVIDENCE.originalWireClaim, false);
  assert.equal(RF_W048_EVIDENCE.originalHudClaim, false);
  assert.equal(RF_W048_EVIDENCE.runtimeParityClaim, false);
  assert.deepEqual(RF_W048_EVIDENCE.residualIds, [
    'RF-W048-R01',
    'RF-W048-R02',
    'RF-W048-R03',
    'RF-W048-R04',
    'RF-W048-R05',
  ]);
});

test('自身施法命中 peer 时更新目标 HP 并同步自身 MP/SP，不修改输入', () => {
  const input = deepFreeze(createState());
  const before = structuredClone(input);
  const payload = deepFreeze({
    kind: 'skill',
    attackerId: 10,
    targetId: 20,
    hit: true,
    damage: 17,
    targetHp: 483,
    targetMaxHp: 500,
    mpBefore: 50,
    mpCost: 0,
    mpAfter: 50,
    spBefore: 40,
    spCost: 7,
    spAfter: 33,
    spDebited: true,
  });

  const result = reduceCombatResourceFeedback(input, payload);
  assert.equal(result.schema, RF_W048_SCHEMA);
  assert.equal(result.diagnostics.attackerIsSelf, true);
  assert.equal(result.diagnostics.targetIsSelf, false);
  assert.equal(result.diagnostics.peerResourcesIgnored, false);
  assert.equal(result.state.target.hp, 483);
  assert.equal(result.state.target.maxHp, 500);
  assert.equal(result.state.self.hp, 100);
  assert.equal(result.state.self.mp, 50);
  assert.equal(result.state.self.sp, 33);
  assert.equal(result.state.playerInfo.sp, 33);
  assert.equal(result.state.self.name, '施法者');
  assert.equal(result.state.target.name, '目标');
  assert.equal(Object.isFrozen(result.state), true);
  assert.deepEqual(input, before);
});

test('peer 攻击自身时只更新 HP，忽略攻击者 MP/SP', () => {
  const input = deepFreeze(createState());
  const result = reduceCombatResourceFeedback(input, {
    kind: 'basic',
    attackerId: 20,
    targetId: 10,
    hit: true,
    damage: 33,
    targetHp: 67,
    targetMaxHp: 100,
    mpBefore: 50,
    mpAfter: 42,
    spBefore: 40,
    spAfter: 31,
  });

  assert.equal(result.state.self.hp, 67);
  assert.equal(result.state.playerInfo.hp, 67);
  assert.equal(result.state.self.mp, 50);
  assert.equal(result.state.self.sp, 40);
  assert.equal(result.state.playerInfo.mp, 50);
  assert.equal(result.state.playerInfo.sp, 40);
  assert.equal(result.diagnostics.peerResourcesIgnored, true);
  assert.equal(result.diagnostics.selfResourcesApplied, false);
  assert.ok(
    result.diagnostics.reasons.some(({ code }) => (
      code === 'non-self-resources-ignored'
    )),
  );
});

test('自身治疗自身同步 HP/MP/SP；peer 治疗自身不得写回 peer 资源', () => {
  const selfHeal = reduceCombatResourceFeedback(createState(), {
    kind: 'skill',
    attackerId: 10,
    targetId: 10,
    effectKind: 'heal',
    targetHp: 77,
    targetMaxHp: 100,
    mpAfter: 44,
    spAfter: 35,
  });
  assert.equal(selfHeal.state.self.hp, 77);
  assert.equal(selfHeal.state.playerInfo.hp, 77);
  assert.equal(selfHeal.state.self.mp, 44);
  assert.equal(selfHeal.state.self.sp, 35);
  assert.equal(selfHeal.diagnostics.targetIsSelf, true);

  const peerHeal = reduceCombatResourceFeedback(createState(), {
    kind: 'skill',
    attackerId: 20,
    targetId: 10,
    effectKind: 'heal',
    targetHp: 70,
    targetMaxHp: 100,
    mpAfter: 1,
    spAfter: 2,
  });
  assert.equal(peerHeal.state.self.hp, 70);
  assert.equal(peerHeal.state.self.mp, 50);
  assert.equal(peerHeal.state.self.sp, 40);
  assert.equal(peerHeal.diagnostics.peerResourcesIgnored, true);
});

test('未命中与派发失败仍按绝对 after 值同步自身资源', () => {
  const miss = reduceCombatResourceFeedback(createState(), {
    kind: 'skill',
    attackerId: 10,
    targetId: 20,
    hit: false,
    damage: 0,
    mpBefore: 50,
    mpCost: 30,
    mpAfter: 20,
    spBefore: 40,
    spCost: 40,
    spAfter: 0,
    spDebited: true,
  });
  assert.equal(miss.state.target.hp, 500);
  assert.equal(miss.state.self.mp, 20);
  assert.equal(miss.state.self.sp, 0);
  assert.equal(miss.state.playerInfo.mp, 20);
  assert.equal(miss.state.playerInfo.sp, 0);
  assert.equal(miss.diagnostics.selfResourcesApplied, true);
});

test('最终资源与最大值按 [0,max] 钳制，max 可随事件同步', () => {
  const result = reduceCombatResourceFeedback(createState(), {
    kind: 'skill',
    attackerId: 10,
    targetId: 20,
    hit: true,
    targetHp: 999,
    targetMaxHp: 120,
    maxMp: 80,
    mpAfter: 95,
    maxSp: 20,
    spAfter: -5,
  });
  assert.equal(result.state.target.maxHp, 120);
  assert.equal(result.state.target.hp, 120);
  assert.equal(result.state.self.maxMp, 80);
  assert.equal(result.state.self.mp, 80);
  assert.equal(result.state.playerInfo.maxMp, 80);
  assert.equal(result.state.playerInfo.mp, 80);
  assert.equal(result.state.self.maxSp, 20);
  assert.equal(result.state.self.sp, 0);
  assert.equal(result.state.playerInfo.maxSp, 20);
  assert.equal(result.state.playerInfo.sp, 0);

  const maxOnly = reduceCombatResourceFeedback(createState(), {
    attackerId: 10,
    targetId: 20,
    targetMaxHp: 75,
    maxSp: 10,
  });
  assert.equal(maxOnly.state.target.maxHp, 75);
  assert.equal(maxOnly.state.target.hp, 75);
  assert.equal(maxOnly.state.self.maxSp, 10);
  assert.equal(maxOnly.state.self.sp, 10);
  assert.equal(maxOnly.state.playerInfo.sp, 10);
});

test('同一事件重复消费幂等，不会二次扣减资源', () => {
  const payload = {
    kind: 'skill',
    attackerId: 10,
    targetId: 20,
    targetHp: 483,
    targetMaxHp: 500,
    mpAfter: 50,
    spAfter: 33,
  };
  const first = reduceCombatResourceFeedback(createState(), payload);
  const second = reduceCombatResourceFeedback(first.state, payload);
  assert.deepEqual(second.state, first.state);
  assert.equal(second.state.self.sp, 33);
  assert.equal(second.state.target.hp, 483);
});

test('畸形字段、未解析最大值与无效 ID 全部 fail-closed', () => {
  const input = deepFreeze(createState());
  const invalid = reduceCombatResourceFeedback(input, {
    kind: 'skill',
    attackerId: 0,
    targetId: '',
    targetHp: '67',
    targetMaxHp: -1,
    mpAfter: Number.NaN,
    spAfter: Number.POSITIVE_INFINITY,
    maxMp: -10,
    maxSp: '40',
  });
  assert.strictEqual(invalid.state, input);
  const codes = invalid.diagnostics.reasons.map(({ code }) => code);
  assert.ok(codes.includes('attacker-id-invalid'));
  assert.ok(codes.includes('target-id-invalid'));
  assert.ok(codes.includes('target-hp-requires-valid-target-id'));
  assert.ok(codes.includes('non-self-resources-ignored'));

  const missingMaximum = reduceCombatResourceFeedback({
    selfId: 10,
    self: { id: 10, hp: 10, mp: 10, sp: 10 },
    playerInfo: null,
    target: null,
  }, {
    attackerId: 10,
    targetId: 20,
    mpAfter: 4,
    spAfter: 5,
  });
  assert.equal(missingMaximum.state.self.mp, 10);
  assert.equal(missingMaximum.state.self.sp, 10);
  assert.deepEqual(
    missingMaximum.diagnostics.reasons
      .filter(({ code }) => code === 'maximum-unresolved')
      .map(({ detail }) => detail)
      .sort(),
    ['self.mp', 'self.sp'],
  );

  const targetMissing = reduceCombatResourceFeedback(createState({
    target: null,
  }), {
    attackerId: 10,
    targetId: 20,
    targetHp: 10,
    targetMaxHp: 100,
  });
  assert.equal(targetMissing.state.self.hp, 100);
  assert.ok(
    targetMissing.diagnostics.reasons.some(({ code }) => (
      code === 'target-state-missing'
    )),
  );

  const badPayload = reduceCombatResourceFeedback(input, null);
  assert.strictEqual(badPayload.state, input);
  assert.deepEqual(
    badPayload.diagnostics.reasons.map(({ code }) => code),
    ['invalid-payload'],
  );
});

test('W047 primaryHit 运行向量接入后精确得到 SP 33 与目标 HP 483', () => {
  const contract = JSON.parse(fs.readFileSync(W047_CONTRACT_PATH, 'utf8'));
  const vector = contract.runtimeVectors.primaryHit;
  const result = reduceCombatResourceFeedback(createState({
    self: {
      id: 10,
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      sp: vector.spBefore,
      maxSp: 50,
    },
    playerInfo: {
      id: 10,
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      sp: vector.spBefore,
      maxSp: 50,
    },
  }), {
    kind: 'skill',
    attackerId: 10,
    targetId: 20,
    hit: vector.hit,
    damage: vector.damage,
    targetHp: vector.targetHpAfter,
    targetMaxHp: vector.targetHpBefore,
    spBefore: vector.spBefore,
    spCost: vector.spCost,
    spAfter: vector.spAfter,
    spDebited: true,
  });
  assert.equal(result.state.self.sp, vector.spAfter);
  assert.equal(result.state.self.sp, 33);
  assert.equal(result.state.playerInfo.sp, 33);
  assert.equal(result.state.target.hp, 483);
});

test('game-app 在 handleCombatEvent 单点接线 reducer 并保留表现与清理链路', () => {
  const source = fs.readFileSync(
    path.join(webRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const start = source.indexOf('function handleCombatEvent(');
  const end = source.indexOf('\nfunction handleCombatReward(', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);

  assert.match(
    source,
    /import\s*\{\s*reduceCombatResourceFeedback\s*\}\s*from\s*['"]\.\/combat-resource-feedback\.js['"]/u,
  );
  assert.equal(
    (block.match(/\breduceCombatResourceFeedback\s*\(/gu) ?? []).length,
    1,
  );
  assert.match(
    block,
    /reduceCombatResourceFeedback\s*\(\s*\{[\s\S]*?selfId:\s*state\.selfId[\s\S]*?playerInfo:\s*state\.playerInfo[\s\S]*?\}\s*,\s*payload\s*\)/u,
  );
  assert.match(block, /resourceFields\s*=\s*\[[\s\S]*?['"]sp['"]/u);
  assert.match(block, /resourceReduction\.applied\[field\]/u);
  assert.doesNotMatch(block, /(?:payload|event|combatEvent)\.mpAfter\b/u);
  assert.doesNotMatch(block, /playerInfo\.mp\s*=\s*payload/u);
  assert.match(block, /combatFeedback\.play\(feedback\)/u);
  assert.match(block, /triggerPlayerDamageFeedback\s*\(/u);
  assert.match(block, /appendCombatMessage\s*\(/u);
  assert.match(block, /triggerActorAnimation\(\s*actor\s*,\s*['"]death['"]\s*\)/u);
  assert.match(block, /state\.pendingCombat\s*=\s*null\s*;/u);
  assert.match(block, /updateHud\(\)\s*;/u);
});

