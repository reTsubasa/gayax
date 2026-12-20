import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';

import {
  ATTACKABLE_DISTANCE_EMPTY_FALLBACK,
  ATTACKABLE_DISTANCE_MIN,
  MODEL_DAT_PATH,
  MODEL_RANGE_DIVISOR,
  MODEL_RANGE_LOOKUP_FALLBACK,
  MODEL_RANGE_SOURCE,
  MODEL_RANGE_TABLE,
  describeAttackableDistance,
  getAttackableDistance,
  getModelAttackRange,
  getModelRangeRecord,
  getModelStruckRange,
  hasActorRangeMetadata,
  parseModelDat,
  resolveAttackableDistance,
} from '../src/model-ranges.js';

function assertClose(actual, expected, epsilon = 1e-12) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `期望 ${expected}，实际 ${actual}`,
  );
}

test('真实 model.dat 按 offset 8 的 12 字节记录解析并锁定原始文件', () => {
  const bytes = fs.readFileSync(MODEL_DAT_PATH);
  assert.equal(bytes.length, 1692);
  assert.equal(
    createHash('sha256').update(bytes).digest('hex').toUpperCase(),
    'AAEE4315D9408CF1CD31D27DFBDBAABFF9210340033ABF2D4EBD5682B65BE7EB',
  );

  const parsed = parseModelDat(bytes);
  assert.equal(parsed.byteLength, 1692);
  assert.equal(parsed.count, 131);
  assert.equal(parsed.reserved, 0);
  assert.equal(parsed.trailingBytes, 112);
  assert.equal(parsed.rows.length, 131);
  assert.deepEqual(parsed.rows[0], {
    model: 1,
    attackRaw: 120,
    struckRaw: 40,
    attackRange: 6,
    struckRange: 2,
  });
  assert.equal(MODEL_RANGE_TABLE.rows.length, 131);
  assert.equal(MODEL_RANGE_TABLE.byModel.size, 131);
  assert.equal(MODEL_RANGE_TABLE.byteLength, 1692);
  assert.equal(
    MODEL_RANGE_TABLE.sha256.toUpperCase(),
    'AAEE4315D9408CF1CD31D27DFBDBAABFF9210340033ABF2D4EBD5682B65BE7EB',
  );
  assert.deepEqual(MODEL_RANGE_TABLE.rows, parsed.rows);
  assert.equal(Object.isFrozen(MODEL_RANGE_TABLE), true);
  assert.equal(Object.isFrozen(MODEL_RANGE_TABLE.rows), true);
});

test('解析器使用 Math.trunc(/20) 且拒绝截断头部与不完整记录', () => {
  const synthetic = Buffer.alloc(8 + 2 * 12 + 4);
  synthetic.writeUInt32LE(2, 0);
  synthetic.writeUInt32LE(7, 4);
  synthetic.writeUInt32LE(42, 8);
  synthetic.writeUInt32LE(399, 12);
  synthetic.writeUInt32LE(419, 16);
  synthetic.writeUInt32LE(43, 20);
  synthetic.writeUInt32LE(40, 24);
  synthetic.writeUInt32LE(59, 28);

  const parsed = parseModelDat(synthetic);
  assert.equal(parsed.count, 2);
  assert.equal(parsed.reserved, 7);
  assert.equal(parsed.trailingBytes, 4);
  assert.deepEqual(parsed.rows, [
    {
      model: 42,
      attackRaw: 399,
      struckRaw: 419,
      attackRange: 19,
      struckRange: 20,
    },
    {
      model: 43,
      attackRaw: 40,
      struckRaw: 59,
      attackRange: 2,
      struckRange: 2,
    },
  ]);
  assert.equal(MODEL_RANGE_DIVISOR, 20);

  assert.throws(() => parseModelDat(Buffer.alloc(7)), /头部不足 8 字节/);
  const incomplete = Buffer.alloc(8);
  incomplete.writeUInt32LE(1, 0);
  assert.throws(() => parseModelDat(incomplete), /记录不完整/);
});

test('model.dat 金样本攻击与受击整数范围与 x86 查表一致', () => {
  const expected = [
    [1, 6, 2],
    [19, 6, 2],
    [1006, 11, 6],
    [1010, 27, 24],
    [1099, 130, 110],
  ];
  for (const [model, attackRange, struckRange] of expected) {
    assert.equal(getModelAttackRange(model), attackRange, `model ${model} attack`);
    assert.equal(getModelStruckRange(model), struckRange, `model ${model} struck`);
    assert.deepEqual(getModelRangeRecord(model), {
      ...MODEL_RANGE_TABLE.byModel.get(model),
      found: true,
      source: MODEL_RANGE_SOURCE,
      fallbackApplied: false,
    });
  }
});

test('缺失或非法 model_num2idx 回退整数 7，空实体回退 15', () => {
  for (const model of [null, undefined, '', 99999, 'bad']) {
    assert.equal(getModelAttackRange(model), MODEL_RANGE_LOOKUP_FALLBACK);
    assert.equal(getModelStruckRange(model), MODEL_RANGE_LOOKUP_FALLBACK);
    const record = getModelRangeRecord(model);
    assert.equal(record.found, false);
    assert.equal(record.fallbackApplied, true);
    assert.equal(record.attackRange, 7);
    assert.equal(record.struckRange, 7);
  }
  assert.equal(MODEL_RANGE_LOOKUP_FALLBACK, 7);

  for (const [attacker, target] of [
    [null, { model: 1006, height: 100 }],
    [{ model: 1006, height: 100 }, undefined],
    [null, null],
  ]) {
    const details = describeAttackableDistance(attacker, target);
    assert.equal(details.value, ATTACKABLE_DISTANCE_EMPTY_FALLBACK);
    assert.equal(details.value, 15);
    assert.equal(details.emptyEntityFallback, true);
    assert.deepEqual(details.fallbackReasons, ['EMPTY_ENTITY_FALLBACK_15']);
  }
});

test('攻击距离直接使用 raw height 百分比并按原版三处 f32 store 结算', () => {
  const rawHeight = describeAttackableDistance(
    { model: 1006, height: 200, weaponAttackRange: 0 },
    { model: 1, height: 100 },
  );
  assert.equal(rawHeight.attackerPart, 22);
  assert.equal(rawHeight.targetPart, 3);
  assert.equal(rawHeight.rawTotal, 25);
  assert.equal(rawHeight.value, 25);
  assert.equal(rawHeight.minFallbackApplied, false);

  const fractional = describeAttackableDistance(
    { model: 1006, height: 121, weaponAttackRange: 3 },
    { model: 1010, height: 37 },
  );
  assert.equal(fractional.modelAttackRange, 11);
  assert.equal(fractional.targetStruckRange, 24);
  assert.equal(fractional.attackerPart, Math.fround(16.94));
  assert.equal(fractional.targetRawPart, Math.fround(8.88));
  assert.equal(fractional.targetPart, Math.fround(8.88));
  assert.equal(
    fractional.rawTotal,
    Math.fround(Math.fround(16.94) + Math.fround(8.88)),
  );
  assert.equal(fractional.value, fractional.rawTotal);
  assert.equal(fractional.minFallbackApplied, false);
});

test('玩家默认剑与蜈蚣原版样本按完整浮点公式结算', () => {
  const playerSword = describeAttackableDistance(
    { model: null, height: 100, weaponAttackRange: 100 },
    { model: 1027, height: 90 },
  );
  assert.equal(playerSword.modelAttackRange, 7);
  assert.equal(playerSword.targetStruckRange, 4);
  assertClose(playerSword.attackerPart, 107);
  assert.equal(playerSword.targetPart, Math.fround(3.6));
  assert.equal(
    playerSword.value,
    Math.fround(107 + Math.fround(3.6)),
  );
  assert.deepEqual(playerSword.fallbackReasons, [
    'ATTACKER_MODEL_LOOKUP_FALLBACK_7',
  ]);

  const ant = describeAttackableDistance(
    { model: 1027, height: 90 },
    { model: null, height: 100 },
  );
  assert.equal(ant.modelAttackRange, 6);
  assert.equal(ant.targetStruckRange, 7);
  assert.equal(ant.attackerPart, Math.fround(5.4));
  assertClose(ant.targetPart, 7);
  const antDistance = Math.fround(Math.fround(5.4) + 7);
  assert.equal(ant.value, antDistance);
  assert.equal(getAttackableDistance({ model: 1027, height: 90 }, {
    model: null,
    height: 100,
  }), antDistance);
  assert.equal(resolveAttackableDistance, getAttackableDistance);
});

test('目标受击带下限 3、总距离下限 5.524271965 与缺失字段诊断', () => {
  const targetFloor = describeAttackableDistance(
    { model: 1006, height: 100 },
    { model: 1, height: 100 },
  );
  assert.equal(targetFloor.targetPart, 3);
  assert.equal(targetFloor.value, 14);

  const totalFloor = describeAttackableDistance(
    { model: 1006, height: 0 },
    { model: 1, height: 0 },
  );
  assert.equal(totalFloor.attackerPart, 0);
  assert.equal(totalFloor.targetPart, 3);
  assert.equal(totalFloor.rawTotal, 3);
  assert.equal(totalFloor.value, ATTACKABLE_DISTANCE_MIN);
  assert.equal(totalFloor.minFallbackApplied, true);
  assert.ok(
    totalFloor.fallbackReasons.includes('ATTACKABLE_DISTANCE_FLOOR_5_524271965'),
  );

  const missing = describeAttackableDistance({}, {});
  assert.equal(missing.value, 14);
  assert.equal(missing.attackerHeight, 100);
  assert.equal(missing.targetHeight, 100);
  assert.deepEqual(missing.fallbackReasons, [
    'ATTACKER_MODEL_LOOKUP_FALLBACK_7',
    'TARGET_MODEL_LOOKUP_FALLBACK_7',
    'ATTACKER_HEIGHT_FALLBACK_100',
    'TARGET_HEIGHT_FALLBACK_100',
  ]);
  assert.equal(hasActorRangeMetadata({}), false);
  assert.equal(hasActorRangeMetadata({ model: null }), true);
  assert.equal(hasActorRangeMetadata({ height: 100 }), true);
  assert.equal(hasActorRangeMetadata({ weaponAttackRange: 0 }), true);
  assert.equal(hasActorRangeMetadata(1006), true);
});
