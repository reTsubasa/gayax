import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseLegacyFrm,
  readLegacyTable,
  readLegacyTableBuffers,
} from '../scripts/legacy-mysql.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tableRoot = path.join(projectRoot, 'imports', 'gayax-server', 'mysql', 'NewWorld');

function readTable(name) {
  return readLegacyTable(
    path.join(tableRoot, `${name}.frm`),
    path.join(tableRoot, `${name}.MYD`),
  );
}

test('MySQL 5.0 FRM 解析列类型、枚举标签与固定行宽', () => {
  const item = readTable('Item');
  assert.equal(item.frmVersion, 9);
  assert.equal(item.mysqlVersionId, 50015);
  assert.equal(item.recordLength, 882);
  assert.equal(item.columns.length, 97);
  assert.equal(item.physicalRowCount, 11761);
  assert.equal(item.rows.length, 11761);

  const category = item.columns.find((column) => column.name === 'category');
  assert.equal(category.type, 'enum');
  assert.deepEqual(category.intervalLabels.slice(0, 5), [
    'armor',
    'bag',
    'foods',
    'weapon',
    'accessory',
  ]);

  const knife = item.rows.find((row) => row.ItemID === 1001);
  assert.equal(knife.cost, 3790);
  assert.equal(knife.weapon_damage_min, 17);
  assert.equal(knife.weapon_damage_max, 21);
  assert.equal(knife.engname, 'Knife');
  assert.equal(knife.nativename, '나이프');
});

test('MySQL MYD 行布局适用于 Mob、SpawnGroup 与 NPCSpawn', () => {
  const mob = readTable('Mob');
  assert.equal(mob.recordLength, 1990);
  assert.equal(mob.columns.length, 124);
  assert.equal(mob.rows.length, 4350);
  const sample = mob.rows.find((row) => row.MobID === 1);
  assert.equal(sample.level_min, 40);
  assert.equal(sample.HP, 90);
  assert.equal(sample.hand_damage_min, 99);

  const groups = readTable('SpawnGroup');
  assert.equal(groups.recordLength, 46);
  assert.equal(groups.rows.length, 32069);
  const spawn = groups.rows.find((row) => row.SpawnGroupID === 1200062);
  assert.equal(spawn.ZoneID, 120);
  assert.equal(spawn.respawnsec, 333);

  const links = readTable('NPCSpawn');
  assert.equal(links.recordLength, 77);
  assert.equal(links.rows.length, 107559);
  assert.ok(links.rows.some((row) => row.SpawnGroupID === 1200062 && row.MobID === 50067));
});

test('损坏的 FRM 文件被拒绝', () => {
  assert.throws(() => parseLegacyFrm(Buffer.from('not a mysql frm')));
});

test('MYD 活跃行过滤默认保持 0xff，允许 Art 显式纳入 0xfd 并校验状态范围', () => {
  const artSourceRoot = path.join(
    projectRoot,
    'imports',
    'gayax-combat-art',
    'source',
  );
  const frmBuffer = fs.readFileSync(path.join(artSourceRoot, 'Art.frm'));
  const dataBuffer = fs.readFileSync(path.join(artSourceRoot, 'Art.MYD'));
  const defaultTable = readLegacyTableBuffers(frmBuffer, dataBuffer);
  assert.equal(defaultTable.physicalRowCount, 3889);
  assert.equal(defaultTable.rows.length, 1734);

  const allActiveStates = readLegacyTableBuffers(frmBuffer, dataBuffer, {
    activeStates: [0xff, 0xfd],
  });
  assert.equal(allActiveStates.rows.length, 3889);
  assert.ok(allActiveStates.rows.some((row) => row.ArtID === 31));

  assert.throws(
    () => readLegacyTableBuffers(frmBuffer, dataBuffer, { activeStates: [] }),
    RangeError,
  );
  assert.throws(
    () => readLegacyTableBuffers(frmBuffer, dataBuffer, { activeStates: [256] }),
    RangeError,
  );
});
