import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { deriveCharacterAppearance } from '../src/character-appearance.js';
import {
  LOOKCODE_BASE_COMPOSITION_RULE,
  LOOKCODE_PRESET_ARCHIVE_SOURCE,
  buildBaseLookcodePreset,
  getLookcodePresetArchive,
  getLookcodePresetBlock,
  selectClassLookcodeBlock,
  selectRaceLookcodeBlock,
} from '../src/lookcode-presets.js';
import { importLookcodePresets } from '../scripts/import-gayax-lookcode-presets.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(projectRoot, 'imports', 'gayax-lookcode-presets.json');
const manifestPath = path.join(
  projectRoot,
  'imports',
  'gayax-lookcode-presets.manifest.json',
);
const sourcePath = path.join(
  projectRoot,
  'imports',
  'gayax-client',
  'lang',
  '936',
  'lookcode.txt',
);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

test('lookcode.txt 73 条记录被确定归档为 19 个块且清单哈希一致', () => {
  const archive = getLookcodePresetArchive();
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const archiveBytes = fs.readFileSync(archivePath);
  const sourceBytes = fs.readFileSync(sourcePath);

  assert.equal(archive.schema, 1);
  assert.equal(archive.kind, 'gayax-lookcode-presets');
  assert.equal(archive.recordCount, 73);
  assert.equal(archive.blockCount, 19);
  assert.equal(archive.classRecordCount, 36);
  assert.equal(archive.raceRecordCount, 37);
  assert.equal(archive.blocks.length, 19);
  assert.equal(manifest.outputBytes, archiveBytes.length);
  assert.equal(manifest.outputSha256, sha256(archiveBytes));
  assert.equal(manifest.source.sha256, sha256(sourceBytes));
  assert.equal(archive.sourceSha256, manifest.source.sha256);
  assert.equal(
    archiveBytes.toString('utf8'),
    `${JSON.stringify(archive, null, 2)}\n`,
  );

  assert.deepEqual(
    archive.blocks.filter((block) => block.kind === 'class')
      .map((block) => [block.index, block.recordCount]),
    [
      [0, 7],
      [1, 5],
      [2, 7],
      [3, 5],
      [4, 6],
      [5, 6],
      [6, 0],
      [7, 0],
    ],
  );
  assert.deepEqual(
    archive.blocks.filter((block) => block.kind === 'race')
      .map((block) => block.id),
    [
      'race:M:0',
      'race:W:0',
      'race:M:1',
      'race:W:1',
      'race:M:2',
      'race:W:2',
      'race:B:3',
      'race:B:4',
      'race:B:5',
      'race:B:6',
      'race:B:7',
    ],
  );
  assert.ok(archive.blocks.every((block) => block.reservedNonzeroSlots.length === 0));
});

test('重复导入 lookcode 预设完全确定，块查询返回独立副本', () => {
  const before = fs.readFileSync(archivePath);
  const manifestBefore = fs.readFileSync(manifestPath);
  importLookcodePresets();
  assert.deepEqual(fs.readFileSync(archivePath), before);
  assert.deepEqual(fs.readFileSync(manifestPath), manifestBefore);

  const block = getLookcodePresetBlock('class:0');
  assert.equal(block.label, '骑士');
  assert.equal(block.words[17], 731348992);
  assert.equal(block.words[19], 76185600);
  block.words[17] = 0;
  block.nonzeroSlots.push(31);
  assert.equal(getLookcodePresetBlock('class:0').words[17], 731348992);
  assert.equal(getLookcodePresetBlock('class:0').nonzeroSlots.includes(31), false);
  assert.equal(getLookcodePresetBlock('missing'), null);
});

test('种族性别块选择保留精确匹配、B 中性回退与显式缺口诊断', () => {
  const exact = selectRaceLookcodeBlock({ raceId: 1, genderId: 1 });
  assert.equal(exact.block.id, 'race:M:0');
  assert.equal(exact.block.label, '蛮族');
  assert.deepEqual(exact.block.nonzeroSlots, [18, 19, 20, 21]);
  assert.equal(exact.block.words[19], 21037056);
  assert.equal(exact.selectionMode, 'exact');
  assert.equal(exact.warning, null);
  assert.equal(
    selectRaceLookcodeBlock({ raceId: 1, genderId: 2 }).block.id,
    'race:W:0',
  );
  const neutralFallback = selectRaceLookcodeBlock({ raceId: 4, genderId: 1 });
  assert.equal(neutralFallback.block.id, 'race:B:3');
  assert.equal(neutralFallback.selectionMode, 'neutral-b-fallback');
  assert.equal(neutralFallback.warning, 'RACE_BLOCK_NEUTRAL_FALLBACK');
  assert.deepEqual(selectRaceLookcodeBlock({ raceId: 1, genderId: 3 }), {
    block: null,
    selectionMode: 'unresolved',
    warning: 'RACE_GENDER_BLOCK_MISSING',
  });
  assert.equal(
    selectRaceLookcodeBlock({ raceId: 99, genderId: 1 }).warning,
    'INVALID_RACE_OR_GENDER',
  );
  assert.equal(selectClassLookcodeBlock({ classId: 6 }).block.id, 'class:5');
  assert.equal(
    selectClassLookcodeBlock({ classId: 7 }).block.nonzeroSlots.length,
    0,
  );
  assert.equal(
    selectClassLookcodeBlock({ classId: 99 }).warning,
    'CLASS_BLOCK_MISSING',
  );
});

test('基础预设按种族/性别块后叠加职业显式槽，并保留来源追踪', () => {
  const knight = buildBaseLookcodePreset({ raceId: 1, classId: 1, genderId: 1 });
  assert.equal(knight.source, LOOKCODE_PRESET_ARCHIVE_SOURCE);
  assert.equal(knight.combinationRule, LOOKCODE_BASE_COMPOSITION_RULE);
  assert.equal(knight.combinationConfidence, 'B-inferred');
  assert.equal(knight.raceSelection.blockId, 'race:M:0');
  assert.equal(knight.classSelection.blockId, 'class:0');
  assert.equal(knight.lookcodes.length, 32);
  assert.deepEqual(knight.nonzeroSlotIndices, [0, 1, 17, 18, 19, 20, 21]);
  assert.equal(knight.lookcodes[17], 731348992);
  assert.equal(knight.lookcodes[18], 4882432);
  assert.equal(knight.lookcodes[19], 76185600);
  assert.equal(knight.lookcodes[21], 46825472);
  assert.equal(knight.provenance[19].source, 'class-overlay');
  assert.equal(knight.provenance[19].blockId, 'class:0');
  assert.equal(knight.provenance[19].word, 76185600);

  const genderMatched = buildBaseLookcodePreset({
    raceId: 1,
    classId: 7,
    genderId: 2,
  });
  assert.equal(genderMatched.raceSelection.blockId, 'race:W:0');
  assert.equal(genderMatched.lookcodes[19], 16859136);
  assert.equal(genderMatched.provenance[19].source, 'race');
  assert.deepEqual(genderMatched.unresolved.map((entry) => entry.code), [
    'LOOKCODE_PRESET_COMPOSITION_INFERRED',
  ]);

  const cyclopsMale = buildBaseLookcodePreset({
    raceId: 4,
    classId: 1,
    genderId: 1,
  });
  assert.equal(cyclopsMale.raceSelection.blockId, 'race:B:3');
  assert.equal(cyclopsMale.raceSelection.selectionMode, 'neutral-b-fallback');
  assert.ok(
    cyclopsMale.unresolved.some(
      (entry) => entry.code === 'RACE_BLOCK_NEUTRAL_FALLBACK',
    ),
  );

  const unresolved = buildBaseLookcodePreset({
    raceId: 1,
    classId: 7,
    genderId: 3,
  });
  assert.equal(unresolved.raceSelection.blockId, null);
  assert.ok(
    unresolved.unresolved.some(
      (entry) => entry.code === 'RACE_GENDER_BLOCK_MISSING',
    ),
  );
  assert.deepEqual(unresolved.nonzeroSlotIndices, []);
});

test('角色外观包携带基础预设诊断但明确尚未覆盖当前可见部件', () => {
  const appearance = deriveCharacterAppearance({
    character: {
      raceId: 1,
      classId: 1,
      genderId: 1,
    },
    inventory: [],
  });
  assert.ok(appearance);
  assert.equal(appearance.baseLookcodePreset.combinationConfidence, 'B-inferred');
  assert.equal(appearance.baseLookcodePreset.runtimeApplied, false);
  assert.equal(
    appearance.baseLookcodePreset.notAppliedReason,
    'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
  );
  assert.equal(appearance.baseLookcodePreset.lookcodes[19], 76185600);
  assert.equal(appearance.baseGroupsSource, 'web-replica-temporary');
  assert.ok(appearance.visibleGroups.includes('Robebody'));
  assert.ok(
    appearance.unresolved.some(
      (entry) => entry.code === 'LOOKCODE_BASE_PRESET_NOT_APPLIED_TO_RENDER',
    ),
  );
  assert.ok(
    appearance.unresolved.some(
      (entry) => entry.code === 'LOOKCODE_PRESET_COMPOSITION_INFERRED',
    ),
  );
});
