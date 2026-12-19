import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ART_TIMING_TICK_MS,
  getCombatArtRecord,
} from '../src/combat-art.js';
import {
  GAYAX_ITEMS,
  GAYAX_PLAYABLE_ZONE_IDS,
  getItem,
  getZone,
} from '../src/game-data.js';
import {
  buildInventoryUsePlan,
  canUseInventoryItem,
} from '../src/item-use.js';

const EXPECTED_TELEPORT_SCROLL_IDS = [
  1689, 1690, 1691, 1692, 1693, 1694,
  1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003,
  2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011,
  2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019,
  2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027,
  2028, 2029,
];
const EXPECTED_RESET_SKILL_SCROLL_IDS = [1984, 50261];
const EXPECTED_USABLE_IDS = [
  ...EXPECTED_TELEPORT_SCROLL_IDS,
  ...EXPECTED_RESET_SKILL_SCROLL_IDS,
].sort((left, right) => left - right);

const EXPECTED_UNRESOLVED_EFFECT_IDS = [
  1669, 1670, 1671,
  1731, 1732, 1733, 1734, 1735, 1736, 1737, 1738, 1739,
  1740, 1741, 1742, 1743, 1744, 1745, 1746, 1747, 1748, 1749, 1750,
  1756, 1757, 1758, 1759, 1760, 1761,
  1957, 1958, 1983, 1985, 1986, 1987,
  2042, 2043, 2044,
  41048, 41049, 41050, 41051, 41052, 41053,
];

const EXPECTED_NON_SCROLL_FAIL_CLOSED_IDS = [
  1740, 1741, 1742, 1743, 1744, 1745, 1746, 1747,
  1748, 1750, 1983, 41049, 41051, 41053,
];

const inventoryProcItems = GAYAX_ITEMS
  .map((entry) => getItem(entry.id))
  .filter((item) => item?.proc?.category === 'inventory')
  .sort((left, right) => Number(left.id) - Number(right.id));

test('86 个背包法术物品的可用/未闭环分类保持固定', () => {
  const usable = [];
  const unresolved = [];
  const other = [];

  for (const item of inventoryProcItems) {
    const plan = buildInventoryUsePlan({
      itemId: item.id,
      item,
      currentZoneId: '399',
    });
    const artId = Number(item.proc.id) & 0xffff;
    const row = getCombatArtRecord(artId)?.row;
    assert.ok(row, `缺少 Art ${artId}（物品 ${item.id}）`);

    if (plan.ok) {
      assert.equal(plan.artId, artId);
      assert.equal(plan.itemId, item.id);
      assert.equal(plan.mpCost, Number(row.mpcost));
      assert.equal(plan.spCost, Number(row.spcost));
      assert.equal(
        plan.castingTimeMs,
        Number(row.castingtime) * ART_TIMING_TICK_MS,
      );
      if (plan.kind === 'teleport-scroll') {
        assert.equal(Number(row.effect1), 19);
        assert.equal(plan.effectKind, 'teleport');
        assert.equal(plan.effect.effect1, 19);
        assert.equal(
          plan.cooldownMs,
          Number(row.recastingtime) * ART_TIMING_TICK_MS,
        );
      } else {
        assert.equal(plan.kind, 'reset-skill-scroll');
        assert.equal(plan.effectKind, 'reset-skill');
        assert.equal(Number(row.effect1), 109);
        assert.equal(plan.effect.effect1, 109);
        assert.equal(plan.effect.target, 'self-player');
        assert.equal(plan.effect.skillEntryCount, 80);
        assert.deepEqual(plan.effect.learnedSkillsAfter, []);
        assert.equal(plan.effect.skillPoints, 'preserved');
        assert.equal(plan.effect.goldCost, 0);
        assert.equal(plan.charge, 1);
        assert.equal(plan.mpCost, 0);
        assert.equal(plan.spCost, 0);
        assert.equal(plan.cooldownMs, 0);
      }
      assert.equal(canUseInventoryItem(item), true);
      usable.push(Number(item.id));
    } else if (plan.code === 'ITEM_CAST_EFFECT_UNRESOLVED') {
      assert.equal(item.proc.category, 'inventory');
      assert.notEqual(Number(row.effect1), 19);
      assert.notEqual(Number(row.effect1), 109);
      assert.equal(plan.effect1, Number(row.effect1) || null);
      assert.equal(canUseInventoryItem(item), false);
      unresolved.push(Number(item.id));
    } else {
      other.push(Number(item.id));
    }
  }

  assert.equal(inventoryProcItems.length, 86);
  assert.deepEqual(usable, EXPECTED_USABLE_IDS);
  assert.deepEqual(unresolved, EXPECTED_UNRESOLVED_EFFECT_IDS);
  assert.deepEqual(other, []);
  assert.equal(
    usable.length + unresolved.length + other.length,
    inventoryProcItems.length,
  );
});

test('E170 effect109 重置技能卷轴 1984/50261 的 Art 与计时合同固定', () => {
  const cases = [
    { itemId: 1984, artId: 10101 },
    { itemId: 50261, artId: 10102 },
  ];

  for (const expected of cases) {
    const item = getItem(expected.itemId);
    const plan = buildInventoryUsePlan({ itemId: item.id, item });
    const artRecord = getCombatArtRecord(expected.artId);
    const row = artRecord?.row;
    assert.ok(row, `缺少 Art ${expected.artId}`);
    assert.equal(item.proc.category, 'inventory');
    assert.equal(Number(item.proc.maxCharge), 1);
    assert.equal(plan.ok, true, JSON.stringify(plan));
    assert.equal(plan.kind, 'reset-skill-scroll');
    assert.equal(plan.artId, expected.artId);
    assert.equal(Number(row.effect1), 109);
    assert.equal(Number(row.castingtime), 30);
    assert.equal(plan.castingTimeMs, 30 * ART_TIMING_TICK_MS);
    assert.equal(plan.cooldownMs, 0);
    assert.equal(plan.mpCost, 0);
    assert.equal(plan.spCost, 0);
    assert.equal(plan.effect.effect1, 109);
    assert.equal(plan.effect.target, 'self-player');
    assert.equal(plan.effect.skillEntryCount, 80);
    assert.deepEqual(plan.effect.learnedSkillsAfter, []);
    assert.equal(plan.effect.skillPoints, 'preserved');
    assert.equal(plan.effect.goldCost, 0);
    assert.deepEqual(
      plan.effect.preserved,
      ['level', 'exp', 'hp', 'mp', 'sp', 'gold'],
    );
  }
});

test('effect0 烟花与非卷轴背包法术物品保持 fail-closed', () => {
  const firecrackerIds = [1756, 1757, 1758, 1759, 1760, 1761, 1957];
  for (const itemId of firecrackerIds) {
    const item = getItem(itemId);
    const plan = buildInventoryUsePlan({ itemId, item });
    assert.equal(item.category, 'scroll');
    assert.equal(plan.ok, false);
    assert.equal(plan.code, 'ITEM_CAST_EFFECT_UNRESOLVED');
    assert.equal(plan.effect1, null);
    assert.equal(canUseInventoryItem(item), false);
  }

  for (const itemId of EXPECTED_NON_SCROLL_FAIL_CLOSED_IDS) {
    const item = getItem(itemId);
    assert.notEqual(item.category, 'scroll');
    assert.equal(item.proc.category, 'inventory');
    const plan = buildInventoryUsePlan({ itemId, item });
    assert.equal(plan.ok, false);
    assert.equal(plan.code, 'ITEM_CAST_EFFECT_UNRESOLVED');
    assert.equal(canUseInventoryItem(item), false);
  }
});

test('40 张可用传送卷轴均指向可玩世界且本地落点在 Zone 界内', () => {
  const playableZoneIds = new Set(GAYAX_PLAYABLE_ZONE_IDS.map(String));
  const targets = new Set();

  for (const itemId of EXPECTED_TELEPORT_SCROLL_IDS) {
    const item = getItem(itemId);
    const plan = buildInventoryUsePlan({ itemId, item });
    assert.equal(plan.ok, true, `物品 ${itemId} 应可生成传送计划`);
    targets.add(plan.targetWorldId);
    assert.equal(
      playableZoneIds.has(plan.targetWorldId),
      true,
      `物品 ${itemId} 目标世界 ${plan.targetWorldId} 不在可玩世界`,
    );

    const bounds = getZone(plan.targetWorldId)?.server?.bounds;
    assert.ok(bounds, `缺少目标世界 ${plan.targetWorldId} 的 server.bounds`);
    assert.ok(
      plan.arrival.x >= 0
        && plan.arrival.y >= 0
        && plan.arrival.x <= bounds.width
        && plan.arrival.y <= bounds.height,
      `物品 ${itemId} 落点 (${plan.arrival.x}, ${plan.arrival.y}) 超出 `
        + `Zone ${plan.targetWorldId} 本地边界 ${bounds.width}x${bounds.height}`,
    );
  }

  assert.deepEqual(
    [...targets].sort(),
    ['120', '199', '220', '299', '320', '399', '499'],
  );
});

test('三国目标与旧版/新版卷轴的 Art 数值及落点固定', () => {
  const cases = [
    {
      itemId: 1996,
      artId: 40001,
      targetWorldId: '199',
      cast: 60,
      recast: 20,
      arrival: { x: 1033, y: 12998 },
    },
    {
      itemId: 2012,
      artId: 40017,
      targetWorldId: '299',
      cast: 60,
      recast: 20,
      arrival: { x: 8592, y: 3818 },
    },
    {
      itemId: 2019,
      artId: 40024,
      targetWorldId: '399',
      cast: 60,
      recast: 20,
      arrival: { x: 3803, y: 1386 },
    },
    {
      itemId: 1692,
      artId: 10364,
      targetWorldId: '299',
      cast: 90,
      recast: 0,
      arrival: { x: 5560, y: 6060 },
    },
  ];

  for (const expected of cases) {
    const item = getItem(expected.itemId);
    const plan = buildInventoryUsePlan({
      itemId: expected.itemId,
      item,
    });
    const row = getCombatArtRecord(expected.artId)?.row;
    assert.ok(row, `缺少 Art ${expected.artId}`);
    assert.equal(plan.ok, true, JSON.stringify(plan));
    assert.equal(plan.itemId, expected.itemId);
    assert.equal(plan.artId, expected.artId);
    assert.equal(plan.targetWorldId, expected.targetWorldId);
    assert.equal(Number(row.castingtime), expected.cast);
    assert.equal(Number(row.recastingtime), expected.recast);
    assert.equal(plan.mpCost, Number(row.mpcost));
    assert.equal(plan.spCost, Number(row.spcost));
    assert.equal(plan.castingTimeMs, expected.cast * ART_TIMING_TICK_MS);
    assert.equal(plan.cooldownMs, expected.recast * ART_TIMING_TICK_MS);
    assert.deepEqual(
      { x: plan.arrival.x, y: plan.arrival.y },
      expected.arrival,
    );
  }
});
