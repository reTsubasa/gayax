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
import { buildInventoryUsePlan } from '../src/item-use.js';

const EXPECTED_USABLE_IDS = [
  1689, 1690, 1691, 1692, 1693, 1694,
  1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003,
  2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011,
  2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019,
  2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027,
  2028, 2029,
];

const EXPECTED_UNRESOLVED_EFFECT_IDS = [
  1669, 1670, 1671, 1731, 1732, 1733, 1734, 1735,
  1736, 1737, 1738, 1739, 1749, 1756, 1757, 1758,
  1759, 1760, 1761, 1957, 1958, 1984, 1985, 1986,
  1987, 2042, 2043, 2044, 41048, 41050, 41052, 50261,
];

const EXPECTED_REJECTED_OTHER_IDS = [
  1740, 1741, 1742, 1743, 1744, 1745, 1746, 1747,
  1748, 1750, 1983, 41049, 41051, 41053,
];

const inventoryProcItems = GAYAX_ITEMS
  .map((entry) => getItem(entry.id))
  .filter((item) => item?.proc?.category === 'inventory')
  .sort((left, right) => Number(left.id) - Number(right.id));

test('86 个背包法术物品的可用/未闭环/拒绝分类保持固定', () => {
  const usable = [];
  const unresolved = [];
  const rejected = [];

  for (const item of inventoryProcItems) {
    const plan = buildInventoryUsePlan({ itemId: item.id, item });
    const artId = Number(item.proc.id) & 0xffff;
    const row = getCombatArtRecord(artId)?.row;
    assert.ok(row, `缺少 Art ${artId}（物品 ${item.id}）`);

    if (plan.ok) {
      assert.equal(plan.kind, 'teleport-scroll');
      assert.equal(Number(row.effect1), 19);
      assert.equal(plan.artId, artId);
      assert.equal(plan.mpCost, Number(row.mpcost));
      assert.equal(plan.spCost, Number(row.spcost));
      assert.equal(
        plan.castingTimeMs,
        Number(row.castingtime) * ART_TIMING_TICK_MS,
      );
      assert.equal(
        plan.cooldownMs,
        Number(row.recastingtime) * ART_TIMING_TICK_MS,
      );
      usable.push(Number(item.id));
    } else if (plan.code === 'ITEM_CAST_EFFECT_UNRESOLVED') {
      assert.equal(item.category, 'scroll');
      assert.notEqual(Number(row.effect1), 19);
      assert.equal(plan.effect1, Number(row.effect1) || null);
      unresolved.push(Number(item.id));
    } else {
      assert.equal(plan.code, 'ITEM_NOT_USABLE');
      assert.notEqual(item.category, 'scroll');
      rejected.push(Number(item.id));
    }
  }

  assert.equal(inventoryProcItems.length, 86);
  assert.deepEqual(usable, EXPECTED_USABLE_IDS);
  assert.deepEqual(unresolved, EXPECTED_UNRESOLVED_EFFECT_IDS);
  assert.deepEqual(rejected, EXPECTED_REJECTED_OTHER_IDS);
  assert.equal(
    usable.length + unresolved.length + rejected.length,
    inventoryProcItems.length,
  );
});

test('40 张可用传送卷轴均指向可玩世界且本地落点在 Zone 界内', () => {
  const playableZoneIds = new Set(GAYAX_PLAYABLE_ZONE_IDS.map(String));
  const targets = new Set();

  for (const itemId of EXPECTED_USABLE_IDS) {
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
