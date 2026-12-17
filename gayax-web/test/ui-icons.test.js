import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeUiIconCode,
  UI_ICON_CELL_PIXELS,
  UI_ICON_COLUMNS,
  UI_ICON_GROUPS,
  UI_ICON_ROWS,
  UI_ICON_SHEET_SPECS,
} from '../public/ui-icons.js';
import {
  GAYAX_CONTENT,
  GAYAX_SKILL_DEFINITIONS,
  getItem,
  getSkill,
} from '../src/game-data.js';
import { parsePngHeader } from '../src/client-map-format.js';
import { importGayaxUiIcons } from '../scripts/import-gayax-ui-icons.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

test('原版 UI 图标编码按 0x00GGSSRC 解析为正确图集与 32px 单元', () => {
  assert.equal(UI_ICON_GROUPS.length, 4);
  assert.equal(UI_ICON_SHEET_SPECS.length, 13);
  assert.equal(UI_ICON_COLUMNS, 10);
  assert.equal(UI_ICON_ROWS, 10);
  assert.equal(UI_ICON_CELL_PIXELS, 32);

  const examples = [
    [getItem(1206).icon, {
      group: 3,
      groupKey: 'weapon',
      sheet: 1,
      row: 0,
      column: 0,
      fileName: 'wepon01.png',
      backgroundPosition: '0% 0%',
    }],
    [getItem(1249).icon, {
      group: 3,
      groupKey: 'weapon',
      sheet: 2,
      row: 9,
      column: 7,
      fileName: 'wepon02.PNG',
      backgroundPosition: '77.7778% 100%',
    }],
    [getItem(1237).icon, {
      group: 2,
      groupKey: 'armor',
      sheet: 1,
      row: 0,
      column: 2,
      fileName: 'armor01.png',
      backgroundPosition: '22.2222% 0%',
    }],
    [getItem(1250).icon, {
      group: 1,
      groupKey: 'item',
      sheet: 1,
      row: 1,
      column: 9,
      fileName: 'item01.png',
      backgroundPosition: '100% 11.1111%',
    }],
    [getSkill(19).iconId, {
      group: 4,
      groupKey: 'skill',
      sheet: 1,
      row: 1,
      column: 8,
      fileName: 'spell01.png',
      backgroundPosition: '88.8889% 11.1111%',
    }],
    [getSkill(1).iconId, {
      group: 4,
      groupKey: 'skill',
      sheet: 1,
      row: 0,
      column: 0,
      fileName: 'spell01.png',
      backgroundPosition: '0% 0%',
    }],
  ];

  for (const [rawCode, expected] of examples) {
    const decoded = decodeUiIconCode(rawCode);
    assert.ok(decoded, `应解析图标 ${rawCode}`);
    for (const [key, value] of Object.entries(expected)) {
      assert.equal(decoded[key], value, `${rawCode} ${key}`);
    }
    assert.equal(decoded.backgroundSize, '1000% 1000%');
    assert.equal(decoded.atlasWidth, 320);
    assert.equal(decoded.atlasHeight, 320);
    assert.equal(decoded.url, `/api/ui-icons/atlases/${decoded.fileName}`);
  }

  assert.equal(decodeUiIconCode(String(getItem(1206).icon)).fileName, 'wepon01.png');
  assert.equal(decodeUiIconCode('0x40118').fileName, 'spell01.png');
});

test('无图标占位、未知组/页与越界行列都返回 null，不误映到 row0 col0', () => {
  for (const invalid of [
    null,
    undefined,
    '',
    0,
    '0x0',
    0x10000,
    0x00010001,
    0x050100,
    0x030000,
    0x030300,
    0x030400,
    0x01010a,
    0x0101a0,
    0x01000000,
    -1,
    Number.NaN,
  ]) {
    assert.equal(decodeUiIconCode(invalid), null, String(invalid));
  }
});

test('原版 Item 与 Skill 表全部非占位图标都能解码到已归档图集', () => {
  let itemIconCount = 0;
  for (const item of GAYAX_CONTENT.itemDefinitions) {
    if (!item.icon || item.icon === 0x10000) continue;
    const decoded = decodeUiIconCode(item.icon);
    assert.ok(decoded, `物品 ${item.id} 的图标 ${item.icon} 应可解码`);
    itemIconCount += 1;
  }
  assert.equal(itemIconCount, 10907);

  assert.equal(GAYAX_SKILL_DEFINITIONS.length, 65);
  for (const skill of GAYAX_SKILL_DEFINITIONS) {
    const decoded = decodeUiIconCode(skill.iconId);
    assert.ok(decoded, `技能 ${skill.id} 的图标 ${skill.iconId} 应可解码`);
  }
});

test('uidata.grs 导入器确定性归档原版图标图集并记录来源哈希', () => {
  const outputRoot = fs.mkdtempSync(
    path.join(projectRoot, '.ui-icons-import-test-'),
  );
  try {
    const first = importGayaxUiIcons({ clientDir, outputRoot });
    const { metadata, manifest } = first;
    assert.equal(metadata.schema, 1);
    assert.equal(metadata.status, 'ready');
    assert.equal(metadata.source, 'client-grs-ui-icon-atlases');
    assert.equal(metadata.encoding.format, '0x00GGSSRC');
    assert.deepEqual(metadata.encoding.noIconCodes, ['0x0', '0x10000']);
    assert.equal(metadata.summary.groups, 4);
    assert.equal(metadata.summary.atlases, 13);
    assert.equal(metadata.summary.cells, 1300);
    assert.equal(
      metadata.sourceArchive.path,
      'Resource/Lang/936/uidata.grs',
    );
    assert.equal(metadata.sourceArchive.bytes, 15916169);
    assert.equal(
      metadata.sourceArchive.sha256,
      'ff67e6787650aec446bf2dc0575e66e12a6ab5270ed846579f5e87417d5b4c9c',
    );
    assert.equal(metadata.atlases.length, 13);

    const archiveRoot = path.join(
      outputRoot,
      'imports',
      'gayax-ui-icons',
      'atlases',
    );
    for (const atlas of metadata.atlases) {
      const outputPath = path.join(outputRoot, atlas.output);
      assert.equal(fs.existsSync(outputPath), true, atlas.fileName);
      const bytes = fs.readFileSync(outputPath);
      assert.equal(bytes.length, atlas.bytes, atlas.fileName);
      assert.equal(sha256(bytes), atlas.sha256, atlas.fileName);
      assert.equal(atlas.sourcePackage, 'Resource/Lang/936/uidata.grs');
      assert.equal(atlas.sourceEntryName, `/${atlas.fileName}`);
      const header = parsePngHeader(bytes, atlas.fileName);
      assert.equal(header.width, 320);
      assert.equal(header.height, 320);
      assert.equal(atlas.columns, 10);
      assert.equal(atlas.rows, 10);
      assert.equal(atlas.cellPixels, 32);
      assert.equal(atlas.url, `/api/ui-icons/atlases/${atlas.fileName}`);
    }
    assert.equal(
      fs.existsSync(path.join(archiveRoot, 'item03.PNG')),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(archiveRoot, 'wepon02.PNG')),
      true,
    );
    assert.equal(
      metadata.atlases.find((entry) => entry.fileName === 'item01.png').bytes,
      103250,
    );
    assert.equal(
      metadata.atlases.find((entry) => entry.fileName === 'wepon02.PNG').bytes,
      75284,
    );

    assert.equal(manifest.output, 'imports/gayax-ui-icons.json');
    const metadataPath = path.join(outputRoot, manifest.output);
    const persisted = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    assert.deepEqual(persisted, metadata);
    assert.equal(manifest.outputBytes, fs.statSync(metadataPath).size);
    assert.equal(manifest.outputSha256, sha256(fs.readFileSync(metadataPath)));

    const second = importGayaxUiIcons({ clientDir, outputRoot });
    assert.deepEqual(second.metadata, metadata);
    assert.equal(second.manifest.changed, false);
  } finally {
    fs.rmSync(outputRoot, { recursive: true, force: true });
  }
});

test('客户端源码将原版图标接入背包、当前装备、快捷栏与技能列表', () => {
  const gameApp = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const itemCard = fs.readFileSync(
    path.join(projectRoot, 'public', 'item-card.js'),
    'utf8',
  );
  assert.match(gameApp, /import\s*\{\s*decodeUiIconCode\s*\}\s*from\s*'\.\/ui-icons\.js'/);
  assert.match(gameApp, /api\('\/api\/ui-icons\/manifest'\)/);
  assert.match(gameApp, /function resolveGameIcon\(iconCode\)/);
  assert.match(gameApp, /manifest\?\.status !== 'ready'/);
  assert.match(gameApp, /manifest\.atlases\.some\(/);
  assert.match(gameApp, /refreshOpenUiIconViews/);
  assert.match(
    gameApp,
    /function refreshOpenUiIconViews\(\)[\s\S]*?renderActionBar\(\)/,
  );
  assert.match(gameApp, /function createGameIconElement\(iconCode/);
  assert.match(gameApp, /icon\.style\.backgroundPosition = resolved\.backgroundPosition/);
  assert.match(gameApp, /icon\.style\.backgroundSize = resolved\.backgroundSize/);
  assert.match(gameApp, /iconFactory:\s*\(iconCode, options\) => createGameIconElement/);
  assert.match(gameApp, /createGameItemCardTile/);
  assert.match(itemCard, /iconFactory\(model\.icon, \{ label: model\.name \}\)/);
  assert.match(itemCard, /item-card-tile-icon/);
  assert.match(gameApp, /character-equipment-section/);
  assert.match(gameApp, /ensureCharacterInventoryLoaded/);
  assert.match(gameApp, /\/api\/inventory\?characterId=/);
  assert.match(gameApp, /iconId: skillIconIdFor\(entry\.skillId\)/);
  assert.match(gameApp, /createSkillGlyphElement\(entry\.skillId/);
  assert.match(gameApp, /createSkillGlyphElement\(skillId/);
  assert.match(gameApp, /state\.skillIcons\.set/);
});

test('装备与背包权威快照写入会作废旧异步读取', () => {
  const gameApp = fs.readFileSync(
    path.join(projectRoot, 'public', 'game-app.js'),
    'utf8',
  );
  const commitSource = gameApp.match(
    /function commitInventorySnapshot\(items\)[\s\S]*?\n\}/,
  )?.[0] ?? '';
  assert.ok(commitSource);
  assert.match(commitSource, /state\.inventoryLoadSeq \+= 1/);
  assert.match(commitSource, /state\.inventoryLoadingSeq \+= 1/);
  assert.match(commitSource, /state\.inventoryLoadPromise = null/);
  assert.match(commitSource, /state\.inventoryLoadKey = ''/);
  assert.match(commitSource, /state\.inventoryLoadError = null/);
  assert.match(commitSource, /state\.inventoryCache = Array\.isArray\(items\)/);
  assert.match(
    gameApp,
    /function createInventoryMutationToken\(\)[\s\S]*?state\.inventoryMutationSeq/,
  );
  assert.match(
    gameApp,
    /function isCurrentInventoryMutation\(token\)[\s\S]*?token\.sequence === state\.inventoryMutationSeq/,
  );

  const equipSource = gameApp.match(
    /async function equipInventoryItem\([\s\S]*?\n\}\n\nasync function unequipInventorySlot/,
  )?.[0] ?? '';
  assert.ok(equipSource);
  assert.match(equipSource, /const mutation = createInventoryMutationToken\(\)/);
  assert.match(equipSource, /if \(!isCurrentInventoryMutation\(mutation\)\)/);
  assert.match(equipSource, /const items = commitInventorySnapshot\(result\.items\)/);
  const unequipSource = gameApp.match(
    /async function unequipInventorySlot\([\s\S]*?\n\}\n\nfunction renderInventoryDrawer/,
  )?.[0] ?? '';
  assert.ok(unequipSource);
  assert.match(unequipSource, /const mutation = createInventoryMutationToken\(\)/);
  assert.match(unequipSource, /if \(!isCurrentInventoryMutation\(mutation\)\)/);
  assert.match(
    unequipSource,
    /const items = commitInventorySnapshot\(result\.items\)/,
  );
  const reloadSource = gameApp.match(
    /async function reloadInventoryDrawer\([\s\S]*?\n\}\n\nfunction edgeKindLabel/,
  )?.[0] ?? '';
  assert.ok(reloadSource);
  assert.match(reloadSource, /const items = commitInventorySnapshot\(result\.items\)/);
});
