import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseLegacyFrm,
  readLegacyTable,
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
