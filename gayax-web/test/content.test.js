import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  GAYAX_CHARACTER_SCHEMA,
  GAYAX_CHARACTER_REFERENCE,
  GAYAX_GOODS,
  GAYAX_GROWTH_TABLES,
  GAYAX_LEGACY_PROGRESSION_TABLES,
  GAYAX_LEVEL_TABLES,
  GAYAX_MOB_DEFINITIONS,
  GAYAX_NPC_SAY_DEFINITIONS,
  GAYAX_PLAYABLE_ZONE_IDS,
  GAYAX_SKILL_DEFINITIONS,
  GAYAX_SPAWN_GROUPS,
  contentSummary,
  getItem,
  getLevelRow,
  getMob,
  getNpcSay,
  getPortal,
  getSkill,
  getZone,
  getZoneData,
  hasBaseRecord,
  listGoodsByMerchant,
  listPortals,
  listSpawnGroups,
  searchItems,
} from '../src/game-data.js';
import { WORLDS, canOccupy, moveWithCollision } from '../src/worlds.js';

test('可进入世界来自原服务端 Zone 列表与客户端 zones.txt 的交集', () => {
  assert.equal(GAYAX_PLAYABLE_ZONE_IDS.length, 17);
  assert.equal(WORLDS.size, 17);
  assert.ok(WORLDS.has('120'));
  assert.ok(WORLDS.has('520'));
  assert.ok(WORLDS.has('599'));
  assert.equal(WORLDS.has('frostwater'), false);
  assert.equal(WORLDS.has('cloudferry'), false);
  assert.equal(WORLDS.get('120').name, '肯塔城堡');
  assert.equal(WORLDS.get('120').width, 1040);
  assert.equal(WORLDS.get('120').height, 2250);
  assert.deepEqual(WORLDS.get('120').spawn, { x: 585, y: 1890 });
  assert.equal(WORLDS.get('120').spawnSource, 'server-zonedata:origin');
  assert.deepEqual(WORLDS.get('120').obstacles, []);
  assert.equal(WORLDS.get('120').original.zoneId, '120');
  assert.equal(WORLDS.get('120').original.coordinateSpace, 'zone-local');
  assert.equal(getZoneData(120).bounds.minX, -3577.4);
  assert.equal(getZoneData(120).origin.z, 40);
});

test('真实文本表与 MySQL 表提供物品、怪物和技能定义', () => {
  assert.equal(getItem(1001).name, '刀');
  assert.equal(getItem(1003).name, '长剑');
  assert.equal(getMob(1).name, '百年小鸡');
  assert.ok(getSkill(2001));
  assert.equal(GAYAX_SKILL_DEFINITIONS.length, 65);
  assert.equal(GAYAX_NPC_SAY_DEFINITIONS.length, 21);
  assert.equal(getNpcSay(1).events.idle[0].lineId, 1101);
  assert.equal(getNpcSay(1001).events.idle[0].text, '便宜点卖给你，来看看吧。');
  assert.equal(getNpcSay(1001).events.idle[1].text, '今天打折！');
  assert.equal(getNpcSay(1005).events.idle[0].text, null);
  assert.equal(hasBaseRecord(1001), true);
  assert.equal(hasBaseRecord(98850), true);
  assert.deepEqual(searchItems('长剑', 1), [{ id: 1003, name: '长剑' }]);

  const knife = getItem(1001);
  assert.equal(knife.category, 'weapon');
  assert.equal(knife.compatibleLevel, 20);
  assert.equal(knife.cost, 3790);
  assert.deepEqual(knife.weaponDamage, { min: 17, max: 21 });
  assert.equal(knife.equipmentSlotMask, 3);
  assert.equal(knife.attributeMask, 0);
  assert.equal(knife.englishName, 'Knife');
  assert.equal(knife.sourceName, '나이프');

  const mob = getMob(1);
  assert.deepEqual(mob.level, { min: 40, max: 42 });
  assert.equal(mob.resources.hp, 90);
  assert.deepEqual(mob.handDamage, { min: 99, max: 109 });
  assert.equal(mob.drops.length, 11);
  assert.equal(mob.drops[0].itemId, 20578);

  const skill = getSkill(53);
  assert.equal(skill.name, '运动');
  assert.equal(skill.nameId, 2468);
  assert.equal(skill.iconId, 262482);
  assert.deepEqual(skill.classLabels, ['all']);
  assert.deepEqual(skill.classes.knight, {
    minLearnLevel: 20,
    maxSkillLevel: 8,
    sourceDescription: '신체를 단련하고 뜻대로 사용하는 방법을 익히는 계열. SP 회복속도를 높여주어 더욱 많은 기술을 사용할 수 있도록 해준다.',
  });
  assert.equal(skill.classes.warlock.minLearnLevel, 20);
  assert.equal(skill.classes.warlock.maxSkillLevel, 6);
  assert.equal(skill.classes.mystic.minLearnLevel, 0);
  assert.equal(getNpcSay(1).description, '게레니아 가드');
  assert.equal(getNpcSay(1).events.battle[2].lineId, 1403);
  assert.equal(getNpcSay(1).events.battle[2].probability, 25);
  assert.equal(getNpcSay(1).idleAnimations[0].animationId, 0);

  const summary = contentSummary();
  assert.equal(summary.items, 10059);
  assert.equal(summary.itemDefinitions, 11761);
  assert.equal(summary.mobs, 4348);
  assert.equal(summary.mobDefinitions, 4350);
  assert.equal(summary.skillDefinitions, 65);
  assert.equal(summary.npcSayDefinitions, 21);
  assert.equal(summary.goods, 2783);
  assert.equal(summary.portals, 42);
  assert.equal(summary.spawnGroups, 16629);
  assert.equal(summary.baseRecords, 11761);
  assert.ok(summary.baseItemOverlap >= 10055);
  assert.ok(summary.baseMobOverlap >= 2110);
  assert.equal(getZone('199').name, '北海之国');
  assert.equal(getLevelRow('hp', 1).knight, 218);
  assert.equal(getLevelRow('mp', 1).knight, 50);
  assert.equal(getLevelRow('expGuideline', 1).levelup_exp, 12);
  assert.equal(getLevelRow('expGuideline', 101).levelup_exp, null);
  assert.equal(getLevelRow('expGuideline', 107).level, 107);
  assert.equal(getLevelRow('expGuideline', 107).levelup_exp, null);
  assert.equal(getLevelRow('expGuideline', 200).levelup_exp, null);
  assert.equal(GAYAX_LEVEL_TABLES.expGuideline.length, 200);
  assert.equal(GAYAX_GROWTH_TABLES.hpRegen.length, 200);
  assert.equal(GAYAX_GROWTH_TABLES.warExp[0].war_record_exp, 500);
  assert.equal(GAYAX_GROWTH_TABLES.skillExp.length, 1000);
  assert.equal(GAYAX_GROWTH_TABLES.skillPoint[29].skill_point, 1000);
  assert.equal(GAYAX_LEGACY_PROGRESSION_TABLES.levelDef.length, 100);
  assert.equal(GAYAX_LEGACY_PROGRESSION_TABLES.levelDef[99].point, 4294967296);
  assert.equal(GAYAX_LEGACY_PROGRESSION_TABLES.warlevelDef.length, 201);
  assert.equal(GAYAX_LEGACY_PROGRESSION_TABLES.warlevelDef[4].sum, 1857);
  assert.equal(GAYAX_LEGACY_PROGRESSION_TABLES.skillDef.length, 1001);
  assert.equal(GAYAX_LEGACY_PROGRESSION_TABLES.skillDef[1000].sum, 1625356374279);
  assert.deepEqual(GAYAX_CHARACTER_SCHEMA, {
    tableCount: 47,
    insertCount: 0,
    mysqlServerVersion: '3.23.57-Max-log',
    hasCharacterBaseStatusTable: false,
  });
  assert.equal(GAYAX_CHARACTER_REFERENCE.races.length, 8);
  assert.equal(GAYAX_CHARACTER_REFERENCE.classes.length, 8);
  assert.deepEqual(GAYAX_CHARACTER_REFERENCE.races[0], {
    index: 0,
    key: 'woden',
    name: '蛮族',
    lookcodeNames: ['蛮族'],
    appearanceBlocks: [
      { prefix: 'M', name: '蛮族', records: 4 },
      { prefix: 'W', name: '蛮族', records: 4 },
    ],
    appearanceRecordCount: 8,
  });
  assert.equal(GAYAX_CHARACTER_REFERENCE.classes[2].key, 'slaughter');
  assert.equal(GAYAX_CHARACTER_REFERENCE.classes[2].name, '狂战士');
  assert.equal(GAYAX_CHARACTER_REFERENCE.classes[2].lookcodeName, '野蛮人');
  assert.deepEqual(
    GAYAX_CHARACTER_REFERENCE.sourceDescriptionOrder.races.map((entry) => entry.identifier),
    [
      'CHARMSG_PELITHIAN',
      'CHARMSG_WODEN',
      'CHARMSG_TITAN',
      'CHARMSG_CYCLOPS',
      'CHARMSG_GNOME',
      'CHARMSG_DWARF',
      'CHARMSG_ELF',
      'CHARMSG_HALFLING',
    ],
  );
});

test('NPCSay 中文文本与商品目录保持原版引用和缺失边界', () => {
  assert.equal(GAYAX_GOODS.length, 2783);
  assert.equal(listGoodsByMerchant(21).length, 24);
  assert.equal(listGoodsByMerchant(147).length, 36);
  assert.deepEqual(listGoodsByMerchant(21)[0], {
    id: 251,
    merchantId: 21,
    itemId: 1224,
    flag: 0,
    quantity: 100,
  });
  const copied = listGoodsByMerchant(21);
  copied[0].itemId = 1;
  assert.equal(listGoodsByMerchant(21)[0].itemId, 1224);

  const positiveSlots = [];
  for (const npcSay of GAYAX_NPC_SAY_DEFINITIONS) {
    for (const slots of Object.values(npcSay.events)) {
      for (const slot of slots) {
        if (slot.probability > 0) {
          positiveSlots.push({ sayId: npcSay.id, ...slot });
        }
      }
    }
  }
  const resolved = positiveSlots.filter((slot) => (
    typeof slot.text === 'string' && slot.text.trim().length > 0
  ));
  const missing = positiveSlots
    .filter((slot) => !(typeof slot.text === 'string' && slot.text.trim().length > 0))
    .map((slot) => slot.lineId);
  assert.equal(positiveSlots.length, 100);
  assert.equal(resolved.length, 99);
  assert.deepEqual(missing, [1005101]);

  const manifest = JSON.parse(readFileSync(
    new URL('../imports/gayax-content.manifest.json', import.meta.url),
    'utf8',
  ));
  assert.equal(
    manifest.inputs.stringNpcSay.path,
    'imports/gayax-server/lang/936/string_npcsay.txt',
  );
  assert.match(manifest.inputs.stringNpcSay.sha256, /^[a-f0-9]{64}$/);
  assert.equal(manifest.counts.npcSayResolvedPositiveSlots, 99);
  assert.deepEqual(manifest.npcSayText.missingPositiveLineIds, [1005101]);
});

test('真实传送点、刷怪组与怪点关联保持服务端坐标和引用完整性', () => {
  const portal = getPortal(1);
  assert.equal(portal.name, '哈尔克传送点');
  assert.equal(portal.zoneId, 102);
  assert.equal(listPortals(120).length, 1);

  const groups = listSpawnGroups('120');
  assert.equal(groups.length, 82);
  assert.ok(groups.filter((group) => group.mobs.length > 0).length >= 70);
  assert.ok(groups.every((group) => group.zoneId === 120));
  for (const group of groups) {
    assert.ok(group.localX >= 0 && group.localX <= 1040);
    assert.ok(group.localY >= 0 && group.localY <= 2250);
    assert.ok(group.mobs.every((link) => getMob(link.mobId) !== null));
  }

  const mobIds = new Set(GAYAX_MOB_DEFINITIONS.map((mob) => mob.id));
  let linkCount = 0;
  for (const group of GAYAX_SPAWN_GROUPS) {
    const zone = getZoneData(group.zoneId);
    assert.ok(group.localX >= 0 && group.localX <= zone.bounds.width);
    assert.ok(group.localY >= 0 && group.localY <= zone.bounds.height);
    for (const link of group.mobs) {
      assert.equal(mobIds.has(link.mobId), true);
      linkCount += 1;
    }
  }
  assert.equal(linkCount, 56549);
});

test('真实 Zone 边界参与权威移动碰撞', () => {
  const world = WORLDS.get('120');
  assert.equal(canOccupy(world, 500, 500, 18), true);
  assert.equal(canOccupy(world, 10, 10, 18), false);
  const inside = moveWithCollision(world, 585, 1890, 20, -10, 18);
  assert.deepEqual(inside, { x: 605, y: 1880 });
  const blocked = moveWithCollision(world, 18, 18, -30, -30, 18);
  assert.deepEqual(blocked, { x: 18, y: 18 });
});

