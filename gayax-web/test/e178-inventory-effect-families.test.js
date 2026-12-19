import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import test, { after, before } from 'node:test';

import {
  ALL_TARGET_EFFECT_IDS,
  ARTIFACT_NAMES,
  BUFF_EFFECT_IDS,
  BUFF_EFFECT_TABLE_SPEC,
  BYTE_ANCHOR_SPECS,
  CALL_EDGE_SPECS,
  CLIENT_BYTE_ANCHOR_SPECS,
  CLIENT_BUILDER_SPEC,
  CLIENT_FUNCTION_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  DIRECT_EFFECT_IDS,
  DIRECT_EFFECT_TABLE_SPEC,
  E178_ERROR_CODES,
  E178ContractError,
  EVIDENCE_DOCUMENT_SCHEMA,
  EXCLUDED_PROC_CATEGORY_4,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  INPUT_SPECS,
  IS_BUFF_EFFECT_TABLE_SPEC,
  ISSUE,
  MANIFEST_DOCUMENT_SCHEMA,
  MODEL_CONSTANTS,
  OUTPUT_DIRECTORY,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  SCHEMA_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  SECONDARY_ELF_SPECS,
  SECONDARY_SECTION_NAMES,
  STATUS,
  TABLE_SPECS,
  TARGET_ART_SPECS,
  TARGET_FAMILY_COUNTS,
  TARGET_ITEM_SPECS,
  TEST_RELATIVE,
  WORK_ITEM,
  assertBundleInvariants,
  filePin,
  modelArtIdCast,
  modelAttributeBuff,
  modelCastDispatch,
  modelClientItemCastBuilder,
  modelDirectArtSlots,
  modelEffect40Gate,
  modelEffectRoute,
  modelExpectations,
  modelProcCategory,
  modelSaveBuffResult,
  modelStatusBuff,
  parseCliArgs,
  runCli,
  runE178Models,
  sha256,
  stableJson,
  verifyE178Evidence,
  verifyE178OutputArtifacts,
  writeE178Artifacts,
} from '../scripts/verify-e178-inventory-effect-families.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.resolve(repoRoot, ...SCRIPT_RELATIVE.split('/'));
const testPath = path.resolve(repoRoot, ...TEST_RELATIVE.split('/'));
const reportPath = path.resolve(repoRoot, ...REPORT_RELATIVE.split('/'));

const expectedAreas = {
  'client.anchor': 9,
  'client.dispatch': 2,
  'client.header': 1,
  'client.span': 2,
  dependency: 30,
  'elf.anchor': 31,
  'elf.call': 71,
  'elf.dispatch': 33,
  'elf.header': 1,
  'elf.span': 39,
  'model.art-id': 1,
  'model.attribute': 1,
  'model.client-builder': 1,
  'model.direct': 1,
  'model.effect40': 1,
  'model.family': 1,
  'model.route': 1,
  'model.save': 1,
  'model.status-buff': 1,
  'secondary.elf': 6,
  'table.art': 25,
  'table.census': 3,
  'table.item': 37,
  'table.schema': 2,
};

function loadDocuments(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')),
    ]),
  );
}

function loadFiles(directory) {
  return new Map(
    ARTIFACT_NAMES.map((name) => [
      name,
      fs.readFileSync(path.join(directory, name)),
    ]),
  );
}

function pinDirectory(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      filePin(fs.readFileSync(path.join(directory, name))),
    ]),
  );
}

function removeDirectoryLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

const directoryLinks = [];

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  directoryLinks.push(linkPath);
}

let temporaryRoot;
let baselineDirectory;
let baselineWritten;
let baselineDocuments;
let baselineEvidence;

function temporaryDirectory(name) {
  return path.join(temporaryRoot, name);
}

function copyBaseline(name) {
  const target = temporaryDirectory(name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function diskBundle(overrides = {}) {
  return {
    evidence: baselineEvidence,
    schemaDocument: baselineDocuments['schema.json'],
    contractDocument: baselineDocuments['contract.json'],
    evidenceDocument: baselineDocuments['evidence.json'],
    residualsDocument: baselineDocuments['residuals.json'],
    manifest: baselineDocuments['manifest.json'],
    files: loadFiles(baselineDirectory),
    ...overrides,
  };
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e178-'));
  baselineDirectory = temporaryDirectory('output-baseline');
  baselineWritten = writeE178Artifacts({
    outputDirectory: baselineDirectory,
  });
  baselineDocuments = loadDocuments(baselineDirectory);
  baselineEvidence = baselineDocuments['evidence.json'];
});

after(() => {
  if (!temporaryRoot || !fs.existsSync(temporaryRoot)) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedParent = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedParent
    || !path.basename(resolvedRoot).startsWith('gayax-e178-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  for (const linkPath of directoryLinks) {
    try {
      fs.lstatSync(linkPath);
      removeDirectoryLink(linkPath);
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
  fs.rmSync(resolvedRoot, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
  assert.equal(fs.existsSync(resolvedRoot), false);
});

test('E178 固定身份、29 项输入与 301 项断言 census 闭合', () => {
  assert.equal(WORK_ITEM, 'E178');
  assert.equal(ISSUE, 173);
  assert.equal(ROUND_INDEX, 161);
  assert.equal(ROUND_DATE, '2026-12-20');
  assert.equal(FIXED_TIMESTAMP, '2026-12-20T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e178-inventory-effect-families',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e178-inventory-effect-families.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e178-inventory-effect-families.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-161-RR-11-E178-背包物品剩余效果族与Buff运行态静态取证.md',
  );
  assert.deepEqual(ARTIFACT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_ARTIFACT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
  ]);
  assert.equal(INPUT_SPECS.length, 29);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, 29);
  assert.equal(
    new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size,
    29,
  );
  assert.deepEqual(
    INPUT_SPECS.reduce(
      (totals, spec) => ({
        bytes: totals.bytes + spec.bytes,
        lines: totals.lines + spec.lines,
      }),
      { bytes: 0, lines: 0 },
    ),
    { bytes: 28_624_384, lines: 208_609 },
  );
  assert.equal(TARGET_ITEM_SPECS.length, 37);
  assert.equal(TARGET_ART_SPECS.length, 24);
  assert.equal(Object.values(TARGET_FAMILY_COUNTS).reduce((a, b) => a + b, 0), 37);
  assert.equal(
    EXCLUDED_PROC_CATEGORY_4.flatMap((group) => group.itemIds).length,
    51,
  );
  assert.equal(FUNCTION_SPECS.length, 39);
  assert.equal(BYTE_ANCHOR_SPECS.length, 31);
  assert.equal(CALL_EDGE_SPECS.length, 71);
  assert.equal(SECONDARY_ELF_SPECS.length, 3);
  assert.equal(SECONDARY_SECTION_NAMES.length, 29);
  assert.equal(CLIENT_FUNCTION_SPECS.length, 2);
  assert.equal(CLIENT_BYTE_ANCHOR_SPECS.length, 9);
  assert.equal(IS_BUFF_EFFECT_TABLE_SPEC.entries.length, 15);
  assert.equal(DIRECT_EFFECT_TABLE_SPEC.directEntries.length, 2);
  assert.equal(BUFF_EFFECT_TABLE_SPEC.entries.length, 14);
  assert.deepEqual(
    ALL_TARGET_EFFECT_IDS,
    [...new Set([...BUFF_EFFECT_IDS, ...DIRECT_EFFECT_IDS])].sort((a, b) => a - b),
  );
  assert.deepEqual(
    RESIDUALS.map((entry) => entry.id),
    Array.from(
      { length: 9 },
      (_, index) => `E178-R${String(index + 1).padStart(2, '0')}`,
    ),
  );
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));
  assert.equal(READONLY_BOUNDARY.mode, 'strict-readonly-static-forensics');
  for (const [key, value] of Object.entries(READONLY_BOUNDARY)) {
    if (key === 'mode') continue;
    assert.equal(value, false, key);
  }

  const { verification } = baselineEvidence;
  assert.equal(verification.assertionsCount, 301);
  assert.equal(verification.passedAssertions, 301);
  assert.equal(verification.failedAssertions, 0);
  assert.equal(verification.uniqueAssertionIds, 301);
  assert.equal(verification.staticAssertions, 292);
  assert.equal(verification.modelAssertions, 9);
  assert.deepEqual(verification.failedAssertionIds, []);
  assert.deepEqual(verification.areas, expectedAreas);
  assert.equal(verification.assertions.length, 301);
  assert.ok(verification.assertions.every((entry) => entry.pass === true));
  assert.equal(baselineEvidence.status, 'static-item-art-elf-pe-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
});

test('E178 effect24 纠偏、死哨兵、保存地址与全部确定性模型闭合', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(modelProcCategory), [0, 0, 1, 2, 3, 4]);
  assert.throws(
    () => modelProcCategory(6),
    (error) =>
      error instanceof E178ContractError
      && error.code === E178_ERROR_CODES.INVALID_MODEL_INPUT,
  );
  assert.throws(() => modelProcCategory(1.5), /must be an integer/);
  assert.deepEqual(
    [-25501, -25500, -25499, -1, 0, 65535].map(modelArtIdCast),
    [40035, 40036, 40037, 65535, 0, 65535],
  );
  assert.throws(() => modelArtIdCast('1'), /must be an integer/);
  assert.throws(
    () => modelEffectRoute(1.5),
    /effectId must be an integer/,
  );

  assert.deepEqual(modelEffectRoute(1), {
    kind: 'direct',
    effectId: 1,
    isBuff: false,
    handler: 'do_direct_effect_healdmg',
    dispatch: 'do_direct_effect',
  });
  assert.deepEqual(modelEffectRoute(24), {
    kind: 'direct',
    effectId: 24,
    isBuff: false,
    handler: 'do_direct_effect_manaburn',
    dispatch: 'do_direct_effect',
  });
  assert.equal(modelEffectRoute(40).kind, 'buff');
  assert.equal(modelEffectRoute(0).kind, 'none');
  assert.equal(modelEffectRoute(999).kind, 'unknown');

  const negativeSpawn = modelCastDispatch({
    mintime: 6000,
    effectId: 40,
    effectTime: 0,
    spawnResult: -1,
  });
  assert.equal(negativeSpawn.handlerInvoked, true);
  assert.equal(negativeSpawn.handlerGatePass, false);
  assert.equal(negativeSpawn.deadSentinelSkip, false);
  assert.equal(
    modelCastDispatch({
      mintime: 0,
      effectId: 24,
      effectTime: 0,
    }).handler,
    'do_direct_effect_manaburn',
  );
  assert.equal(
    modelCastDispatch({
      mintime: 0,
      effectId: 1,
      effectTime: 5,
    }).dispatch,
    'do_direct_effect_delayed',
  );
  assert.throws(
    () =>
      modelCastDispatch({
        mintime: 0,
        effectId: 40,
        spawnResult: 0,
      }),
    /nonzero mintime/,
  );
  assert.throws(
    () =>
      modelCastDispatch({
        mintime: 6000,
        effectId: 40,
        spawnResult: 16,
      }),
    /spawnResult/,
  );

  assert.deepEqual(
    modelSaveBuffResult({
      hasCaster: true,
      casterKind: 0x17,
      effectIndex: 3,
      statusSlot: 15,
    }),
    {
      accepted: true,
      reason: null,
      kind: 'player',
      normalizedKind: 0x16,
      managerFieldOffset: 0x14,
      u16Offset: 0x496,
      u32Offset: 0x4a4,
    },
  );
  assert.deepEqual(
    modelSaveBuffResult({
      hasCaster: true,
      casterKind: 4,
      effectIndex: 2,
      statusSlot: 3,
    }),
    {
      accepted: true,
      reason: null,
      kind: 'npc',
      normalizedKind: 4,
      managerFieldOffset: 0x14,
      u16Offset: 0x138,
      u32Offset: 0x144,
    },
  );
  assert.equal(
    modelSaveBuffResult({
      hasCaster: true,
      casterKind: 2,
      effectIndex: 0,
      statusSlot: -1,
    }).reason,
    'status-slot-out-of-range',
  );
  assert.equal(
    modelSaveBuffResult({
      hasCaster: true,
      casterKind: 0x18,
      effectIndex: 0,
      statusSlot: 16,
    }).kind,
    'npc',
  );
  assert.equal(
    modelSaveBuffResult({
      hasCaster: true,
      casterKind: 2,
      managerPresent: false,
      effectIndex: 0,
      statusSlot: 0,
    }).reason,
    'null-manager',
  );
  assert.equal(
    modelSaveBuffResult({
      hasCaster: true,
      casterKind: 9,
      effectIndex: 0,
      statusSlot: 0,
    }).reason,
    'unsupported-caster-kind',
  );

  const strength = modelAttributeBuff({
    effectId: 2,
    currentRaw: 250,
    amount: 10,
  });
  assert.equal(strength.newRaw, 260);
  assert.equal(strength.newDerived, 255);
  assert.equal(strength.notifications.length, 3);
  const mentalNpc = modelAttributeBuff({
    effectId: 5,
    currentRaw: 100,
    amount: 20,
    isPlayer: false,
  });
  assert.deepEqual(mentalNpc.notifications, []);
  assert.equal(mentalNpc.npcMemoryHook, true);
  assert.throws(
    () => modelAttributeBuff({ effectId: 99, currentRaw: 0, amount: 0 }),
    /unsupported attribute effect/,
  );

  assert.deepEqual(
    modelStatusBuff({
      effectId: 17,
      amount: 10,
      saveOk: true,
    }),
    {
      effectId: 17,
      earlyReturn: false,
      amount: 10,
      writeBeforeSave: { offset: 0xb98, delta: 10 },
      writeAfterSave: null,
      saveCalled: true,
      preSaveScalingHook: null,
      notifications: ['spawn_change_modspeed:1'],
      npcMemoryHook: false,
    },
  );
  assert.equal(
    modelStatusBuff({ effectId: 17, amount: 0, saveOk: true }).earlyReturn,
    true,
  );
  assert.equal(
    modelStatusBuff({
      effectId: 21,
      amount: 40,
      saveOk: true,
      hostile: true,
    }).preSaveScalingHook,
    'adjust_pvx_balance:2',
  );
  assert.equal(
    modelStatusBuff({
      effectId: 23,
      amount: 5,
      saveOk: true,
      isPlayer: false,
    }).npcMemoryHook,
    true,
  );
  assert.deepEqual(
    modelStatusBuff({ effectId: 60, amount: 15, saveOk: true })
      .writeAfterSave,
    { offset: 0xbf4, delta: 15 },
  );
  assert.equal(
    modelStatusBuff({ effectId: 60, amount: 15, saveOk: false })
      .writeAfterSave,
    null,
  );

  assert.equal(
    modelEffect40Gate({
      hasCaster: false,
      hasVictim: true,
      hasArt: true,
      effectIndex: 0,
      statusSlot: 0,
      effectMin: 101,
      effectMax: 145,
      summonResult: null,
    }).reason,
    'null-caster',
  );
  assert.equal(
    modelEffect40Gate({
      hasCaster: true,
      hasVictim: true,
      hasArt: true,
      effectIndex: 0,
      statusSlot: 0,
      effectMin: 0,
      effectMax: 145,
      summonResult: null,
    }).reason,
    'zero-effect-min',
  );
  assert.equal(
    modelEffect40Gate({
      hasCaster: true,
      hasVictim: true,
      hasArt: true,
      effectIndex: 0,
      statusSlot: 0,
      effectMin: 101,
      effectMax: 145,
      summonResult: 0,
    }).saveCalled,
    false,
  );
  assert.equal(
    modelEffect40Gate({
      hasCaster: true,
      hasVictim: true,
      hasArt: true,
      effectIndex: 0,
      statusSlot: 0,
      effectMin: 101,
      effectMax: 145,
      summonResult: 1,
    }).savedValue,
    145,
  );

  assert.deepEqual(modelDirectArtSlots(4672).map((row) => row.effectId), [1, 24]);
  assert.equal(modelDirectArtSlots(4672)[1].handler, 'do_direct_effect_manaburn');
  assert.deepEqual(
    modelClientItemCastBuilder(),
    {
      functionId: 'item_cast_packet_builder',
      address: 0x004536e0,
      magic: 0xb38c,
      payloadBytes: 8,
      wireBytes: 12,
      opcode: 0x8335,
      timecodeOffset: 6,
      categoryOffset: 8,
      slotOffset: 10,
      producerBoundary: 'event-or-hotkey-case-to-packet-builder-only',
      inventoryUiProducerStatus: 'open',
    },
  );

  const models = runE178Models();
  assert.deepEqual(models.familyCounts, TARGET_FAMILY_COUNTS);
  assert.equal(models.routeFixtures.length, 6);
  assert.equal(models.saveFixtures.length, 8);
  assert.equal(models.attributeFixtures.length, 8);
  assert.equal(models.statusBuffFixtures.length, 8);
  assert.equal(models.effect40Fixtures.length, 4);
  assert.equal(models.directFixtures.length, 3);
  const expectations = modelExpectations(models);
  assert.equal(expectations.length, 9);
  assert.ok(
    expectations.every((entry) =>
      isDeepStrictEqual(entry.actual, entry.expected),
    ),
  );
});

test('E178 Item/Art 37→24 映射、51 排除行与 Art 全零 effect_time 闭合', () => {
  const tables = baselineEvidence.staticEvidence.tables;
  assert.deepEqual(tables.item.keyOffsets, TABLE_SPECS.item.keyOffsets);
  assert.deepEqual(tables.art.keyOffsets, TABLE_SPECS.art.keyOffsets);
  assert.equal(tables.item.targetRows.length, 37);
  assert.equal(tables.art.targetRows.length, 24);
  assert.equal(tables.item.targetRows.every((row) => row.pass), true);
  assert.equal(tables.art.targetRows.every((row) => row.pass), true);
  assert.equal(tables.art.effectTimesAllZero, true);
  assert.ok(
    tables.art.targetRows.every((row) =>
      row.actual.effects.every((effect) => effect.time === 0),
    ),
  );

  for (const [index, spec] of TARGET_ITEM_SPECS.entries()) {
    const row = tables.item.targetRows[index];
    assert.equal(row.id, spec.itemId);
    assert.equal(isDeepStrictEqual(row.actual, spec), true);
    assert.equal(row.actual.procCategory, 4);
    assert.equal(row.actual.procSkill, 0);
    assert.deepEqual(
      [row.actual.artId1, row.actual.artId2, row.actual.artId3],
      [0, 0, 0],
    );
    assert.equal(row.actual.artId, (row.actual.rawArtId & 0xffff) >>> 0);
  }
  assert.deepEqual(
    Object.fromEntries(
      tables.item.targetRows.map((row) => [row.id, row.actual.family]),
    )[2042],
    'attribute-buff-three-slot',
  );
  assert.deepEqual(
    [2042, 2043, 2044].map((id) => {
      const row = tables.item.targetRows.find((entry) => entry.id === id);
      return [row.actual.rawArtId, row.actual.artId];
    }),
    [
      [-25501, 40035],
      [-25500, 40036],
      [-25499, 40037],
    ],
  );
  assert.equal(
    new Set(tables.item.targetRows.map((row) => row.actual.artId)).size,
    24,
  );

  const census = tables.item.procCategory4Census;
  assert.equal(census.count, 88);
  assert.equal(census.targetCount, 37);
  assert.equal(census.excludedCount, 51);
  assert.deepEqual(census.excludedFamilyCounts, {
    'return-scrolls': 34,
    'node-scrolls': 6,
    'proc-shields': 2,
    fireworks: 7,
    'reset-skill': 2,
  });
  assert.equal(census.procCategory4Ids.length, 88);
  assert.equal(new Set(census.procCategory4Ids).size, 88);
  assert.ok(census.excludedRows.every((row) => !TARGET_ITEM_SPECS.some((spec) => spec.itemId === row.itemId)));

  for (const [index, spec] of TARGET_ART_SPECS.entries()) {
    const row = tables.art.targetRows[index];
    assert.equal(row.id, spec.artId);
    assert.equal(isDeepStrictEqual(row.actual, spec), true);
  }
  const art4672 = tables.art.targetRows.find((row) => row.id === 4672).actual;
  assert.deepEqual(
    art4672.effects.slice(0, 2),
    [
      { effect: 1, min: -1416, max: -1578, radius: 0, time: 0 },
      { effect: 24, min: -39, max: -42, radius: 0, time: 0 },
    ],
  );
  assert.deepEqual(art4672.bulletVisuals, [0, 0, 0, 0]);
  assert.deepEqual(
    tables.art.targetRows.find((row) => row.id === 832).actual.bulletVisuals,
    [2, 0, 0, 0],
  );
});

test('E178 zoned 39 span、31 锚点、71 调用、三 ELF 缺名与客户端 E102 对齐闭合', () => {
  const staticEvidence = baselineEvidence.staticEvidence;
  const elf = staticEvidence.elf;
  assert.deepEqual(elf.header, {
    type: 2,
    machine: 3,
    entry: '0x0804a250',
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    symbolCount: 3862,
  });
  assert.equal(elf.spans.length, 39);
  assert.equal(elf.anchors.length, 31);
  assert.equal(elf.calls.length, 71);
  assert.ok(elf.spans.every((entry) => entry.pass));
  assert.ok(elf.anchors.every((entry) => entry.pass));
  assert.ok(elf.calls.every((entry) => entry.pass));
  assert.equal(
    elf.spans.find((entry) => entry.name === 'cast_art').address,
    '0x0809fc54',
  );
  assert.equal(
    elf.spans.find((entry) => entry.name === 'do_direct_effect_manaburn')
      .address,
    '0x080e96d8',
  );

  assert.deepEqual(
    elf.dispatch.isBuffEffect.rows.find((row) => row.effectId === 24),
    {
      effectId: 24,
      tableIndex: 22,
      observed: '0x0809dd18',
      expected: '0x0809dd18',
      meaning: 'false',
      pass: true,
    },
  );
  assert.deepEqual(
    elf.dispatch.directEffect.directRows.map((row) => ({
      effectId: row.effectId,
      observedCase: row.observedCase,
      handler: row.handlerAddressObserved,
      handlerName: row.handlerName,
      pass: row.pass,
    })),
    [
      {
        effectId: 1,
        observedCase: '0x080eeaf4',
        handler: '0x080e9220',
        handlerName: 'do_direct_effect_healdmg',
        pass: true,
      },
      {
        effectId: 24,
        observedCase: '0x080eeb34',
        handler: '0x080e96d8',
        handlerName: 'do_direct_effect_manaburn',
        pass: true,
      },
    ],
  );
  assert.ok(
    elf.dispatch.directEffect.genericRows.every(
      (row) => row.observed === '0x080eefbe' && row.pass,
    ),
  );
  assert.deepEqual(elf.dispatch.buffEffect.nonBuffCase, {
    effectId: 24,
    tableIndex: 22,
    target: 0x0810b661,
    meaning: 'epilogue-no-handler',
    observed: '0x0810b661',
    expected: '0x0810b661',
    pass: true,
  });
  assert.equal(
    elf.calls.find(
      (entry) =>
        entry.caller === 'do_direct_effect'
        && entry.targetName === 'do_direct_effect_manaburn',
    ).targetAddress,
    '0x080e96d8',
  );

  assert.equal(staticEvidence.secondaryElfs.rows.length, 3);
  assert.equal(staticEvidence.secondaryElfs.tokenNames.length, 39);
  assert.equal(staticEvidence.secondaryElfs.allTokenAbsent, true);
  for (const row of staticEvidence.secondaryElfs.rows) {
    assert.equal(row.sectionHeaderCount, 29);
    assert.deepEqual(row.sectionNames, [...SECONDARY_SECTION_NAMES]);
    assert.equal(row.e178TokenCensus.tokenCount, 39);
    assert.equal(row.e178TokenCensus.hitCount, 0);
    assert.equal(row.e178TokenCensus.absenceDoesNotProveNoIndirectRoute, true);
    assert.equal(row.pass, true);
  }
  assert.deepEqual(
    staticEvidence.secondaryElfs.rows.map((row) => row.id),
    ['gamed', 'accountd_on_zoned', 'accountd_account'],
  );

  const client = staticEvidence.client;
  assert.equal(client.imageBase, '0x00400000');
  assert.equal(client.entryPoint, '0x00595bd0');
  assert.equal(client.sectionCount, 5);
  assert.equal(client.spans.length, 2);
  assert.equal(client.anchors.length, 9);
  assert.ok(client.spans.every((entry) => entry.pass));
  assert.ok(client.anchors.every((entry) => entry.pass));
  assert.equal(
    client.spans.find((entry) => entry.id === 'item_cast_event_case')
      .instructions,
    92,
  );
  assert.equal(
    client.spans.find((entry) => entry.id === 'item_cast_packet_builder')
      .instructions,
    27,
  );
  assert.equal(client.dispatch.eventCase.callTarget, '0x004536e0');
  assert.equal(client.dispatch.eventCase.pass, true);
  assert.equal(client.dispatch.eventCase.inventoryUiProducerStatus, 'open');
  assert.equal(client.dispatch.packetBuilder.e102AlignmentPass, true);
  assert.equal(client.dispatch.packetBuilder.spanPass, true);
  assert.equal(client.dispatch.packetBuilder.magic, CLIENT_BUILDER_SPEC.magic);
  assert.equal(client.dispatch.packetBuilder.opcode, CLIENT_BUILDER_SPEC.opcode);
  assert.equal(client.dispatch.packetBuilder.wireBytes, 12);
  assert.equal(
    client.anchors.find((entry) => entry.id === 'eventCase.callBuilder')
      .directTarget,
    '0x004536e0',
  );
  assert.equal(
    client.anchors.find((entry) => entry.id === 'builder.slot').bytes,
    '66894c240e',
  );
});

test('E178 五文件 canonical bundle、manifest 自排除、双写与不变量闭合', () => {
  assert.equal(baselineWritten.mode, 'write');
  assert.equal(
    baselineWritten.status,
    'written-double-write-readback-verified',
  );
  assert.equal(baselineWritten.outputDirectory, baselineDirectory);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.deepEqual(baselineWritten.exactFiles, ARTIFACT_NAMES);
  assert.equal(baselineWritten.verification.assertions, 301);
  assert.equal(baselineWritten.verification.passedAssertions, 301);
  assert.equal(baselineWritten.verification.failedAssertions, 0);
  assert.equal(baselineWritten.evidenceSummary.procCategory4Rows, 88);
  assert.equal(baselineWritten.evidenceSummary.targetItemRows, 37);
  assert.equal(baselineWritten.evidenceSummary.targetArtRows, 24);
  assert.equal(baselineWritten.evidenceSummary.excludedProcCategory4Rows, 51);
  assert.equal(baselineWritten.evidenceSummary.serverFunctionSpans, 39);
  assert.equal(baselineWritten.evidenceSummary.serverDirectCalls, 71);
  assert.equal(baselineWritten.evidenceSummary.secondaryElfs, 3);
  assert.equal(baselineWritten.evidenceSummary.clientFunctionSpans, 2);
  assert.equal(baselineWritten.evidenceSummary.clientAnchors, 9);
  assert.deepEqual(baselineWritten.runtimeBoundary, {
    effect24IsBuff: false,
    effect24Route: 'do_direct_effect',
    effect24Handler: 'do_direct_effect_manaburn',
    deadStatusSlotSentinel: 0xff,
    spawnResultDomain: [-1, ...Array.from({ length: 16 }, (_, i) => i)],
    handlerGateDomain: [0, 16],
    rawMintimeIsRuntimeMilliseconds: false,
    inventoryUiProducerStatus: 'open',
    runtimeLifecycleStatus: 'open',
    runtimeClaimed: false,
  });

  const entries = fs
    .readdirSync(baselineDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  assert.deepEqual(entries.map((entry) => entry.name), [...ARTIFACT_NAMES].sort());
  assert.ok(entries.every((entry) => entry.isFile()));
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineDirectory, name));
    const raw = buffer.toString('utf8');
    assert.equal(stableJson(JSON.parse(raw)), raw, name);
    assert.deepEqual(baselineWritten.filePins[name], filePin(buffer));
    assert.equal(filePin(buffer).sha256, sha256(buffer));
  }

  const documents = baselineDocuments;
  assert.equal(documents['schema.json'].schema, SCHEMA_DOCUMENT_SCHEMA);
  assert.equal(documents['contract.json'].schema, CONTRACT_DOCUMENT_SCHEMA);
  assert.equal(documents['evidence.json'].schema, EVIDENCE_DOCUMENT_SCHEMA);
  assert.equal(documents['residuals.json'].schema, RESIDUALS_DOCUMENT_SCHEMA);
  assert.equal(documents['manifest.json'].schema, MANIFEST_DOCUMENT_SCHEMA);
  assert.equal(documents['schema.json'].status, 'B-partial');
  assert.equal(documents['schema.json'].staticOnly, true);
  assert.equal(documents['schema.json'].runtimeClaim, false);
  assert.deepEqual(documents['schema.json'].inventoryContract, {
    frozenInputs: 29,
    procCategory4Rows: 88,
    procCategory4ExcludedRows: 51,
    targetItemRows: 37,
    targetArtRows: 24,
    families: TARGET_FAMILY_COUNTS,
    serverFunctionSpans: 39,
    serverByteAnchors: 31,
    serverDirectCalls: 71,
    secondaryElfs: 3,
    clientFunctionSpans: 2,
    clientAnchors: 9,
    modelExpectations: 9,
    residuals: 9,
  });
  assert.equal(documents['schema.json'].assertionContract.assertionsCount, 301);
  assert.equal(documents['schema.json'].runtimeDispatchContract.effect24IsBuff, false);
  assert.equal(
    documents['schema.json'].runtimeDispatchContract.effect24Route,
    'do_direct_effect',
  );
  assert.equal(documents['schema.json'].clientContract.inventoryUiProducerStatus, 'open');
  assert.equal(documents['contract.json'].itemToArtMatrix.length, 37);
  assert.equal(documents['contract.json'].targetArtRows.length, 24);
  assert.equal(documents['contract.json'].procCategory4Census.excluded, 51);
  assert.equal(documents['contract.json'].explicitNonClaims.length, 7);
  assert.match(
    documents['contract.json'].explicitNonClaims[1],
    /raw Art mintime\/maxtime/u,
  );
  assert.equal(documents['residuals.json'].allOpen, true);
  assert.deepEqual(documents['residuals.json'].counts, {
    total: 9,
    open: 9,
    closed: 0,
  });

  const manifest = documents['manifest.json'];
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.workItem, 'E178');
  assert.equal(manifest.issue, 173);
  assert.equal(manifest.round, 161);
  assert.equal(manifest.generatedAt, FIXED_TIMESTAMP);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.equal(manifest.inputs.count, 29);
  assert.equal(manifest.inputs.exactIdentities.length, 29);
  assert.equal(manifest.script.sha256, filePin(fs.readFileSync(scriptPath)).sha256);
  assert.equal(manifest.evidenceSummary.assertionsTotal, 301);
  assert.equal(manifest.evidenceSummary.assertionsPassed, 301);
  assert.equal(manifest.evidenceSummary.assertionsFailed, 0);
  assert.equal(manifest.readbackContract.manifestIncludesSelfHash, false);
  assert.equal(manifest.readbackContract.sameRunDoubleWrite, true);
  assert.equal(manifest.readbackContract.rejectsSymlinksAndJunctions, true);
  assert.equal(manifest.deliverables.script.logicalPath, SCRIPT_RELATIVE);
  assert.equal(manifest.deliverables.test.logicalPath, TEST_RELATIVE);
  assert.equal(manifest.deliverables.report.logicalPath, REPORT_RELATIVE);
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const pin = filePin(fs.readFileSync(path.join(baselineDirectory, name)));
    assert.equal(
      manifest.outputs[name].path,
      `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
    );
    assert.deepEqual(
      {
        bytes: manifest.outputs[name].bytes,
        lines: manifest.outputs[name].lines,
        sha256: manifest.outputs[name].sha256,
      },
      pin,
    );
  }

  assert.doesNotThrow(() => assertBundleInvariants(diskBundle()));
  const wrongManifest = structuredClone(manifest);
  wrongManifest.selfExcluded = 'schema.json';
  assert.throws(
    () => assertBundleInvariants(diskBundle({ manifest: wrongManifest })),
    /manifest self-exclusion mismatch/u,
  );
  const wrongResiduals = structuredClone(documents['residuals.json']);
  wrongResiduals.allOpen = false;
  assert.throws(
    () =>
      assertBundleInvariants(
        diskBundle({ residualsDocument: wrongResiduals }),
      ),
    /residuals must all stay open/u,
  );
  const wrongEvidence = structuredClone(baselineEvidence);
  wrongEvidence.verification.failedAssertions = 1;
  assert.throws(
    () => assertBundleInvariants(diskBundle({ evidence: wrongEvidence })),
    /assertion census mismatch/u,
  );
  const missingFile = diskBundle();
  missingFile.files.delete('schema.json');
  assert.throws(
    () => assertBundleInvariants(missingFile),
    /exact file set mismatch/u,
  );
});

test('E178 CLI 无参等价 verify，并拒绝未知、重复与冲突参数', () => {
  assert.deepEqual(parseCliArgs([]), {
    mode: 'verify',
    noArg: true,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--verify']), {
    mode: 'verify',
    noArg: false,
    verify: true,
    write: false,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--write']), {
    mode: 'write',
    noArg: false,
    verify: false,
    write: true,
    help: false,
  });
  assert.deepEqual(parseCliArgs(['--help']), {
    mode: 'help',
    noArg: false,
    verify: false,
    write: false,
    help: true,
  });
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/u);
  assert.throws(() => parseCliArgs(['--bogus']), /unknown or positional/u);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate/u);
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--write']),
    /cannot be combined/u,
  );

  let helpOutput = '';
  const help = runCli(['--help'], {
    stdout: (text) => {
      helpOutput += text;
    },
    stderr: () => {},
  });
  assert.equal(help.exitCode, 0);
  assert.equal(help.mode, 'help');
  assert.match(helpOutput, /--write/u);
  assert.match(helpOutput, /five-file E178/u);
  assert.match(helpOutput, /No arguments: identical to --verify/u);

  const cliWriteDirectory = temporaryDirectory('cli-double-write');
  let firstStdout = '';
  const first = runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (text) => {
      firstStdout += text;
    },
    stderr: () => {},
  });
  assert.equal(first.exitCode, 0);
  assert.equal(first.mode, 'write');
  assert.equal(first.status, 'written-double-write-readback-verified');
  assert.equal(first.doubleWriteStable, true);
  assert.equal(first.readbackPasses, 2);
  assert.equal(first.verification.assertions, 301);
  const firstPins = pinDirectory(cliWriteDirectory);

  let secondStdout = '';
  const second = runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (text) => {
      secondStdout += text;
    },
    stderr: () => {},
  });
  assert.equal(second.exitCode, 0);
  assert.equal(second.mode, 'write');
  assert.equal(secondStdout, firstStdout);
  assert.deepEqual(pinDirectory(cliWriteDirectory), firstPins);
  assert.deepEqual(loadDocuments(cliWriteDirectory), baselineDocuments);

  let noArgStdout = '';
  let noArgStderr = '';
  const noArg = runCli([], {
    outputDirectory: cliWriteDirectory,
    stdout: (text) => {
      noArgStdout += text;
    },
    stderr: (text) => {
      noArgStderr += text;
    },
  });
  assert.equal(noArg.exitCode, 0);
  assert.equal(noArg.mode, 'verify');
  assert.equal(noArg.noArg, true);
  assert.equal(noArgStderr, '');
  const parsed = JSON.parse(noArgStdout);
  assert.equal(noArgStdout, stableJson(parsed, 0));
  assert.equal(parsed.mode, 'verify');
  assert.equal(parsed.noArg, true);
  assert.equal(parsed.exactFileCount, 5);
  assert.equal(parsed.verification.assertions, 301);
  assert.equal(parsed.verification.failedAssertions, 0);
  assert.deepEqual(parsed.filePins, baselineWritten.filePins);
  assert.equal(parsed.runtimeBoundary.effect24Handler, 'do_direct_effect_manaburn');

  for (const { args, message } of [
    { args: ['--bogus'], message: /unknown or positional/u },
    { args: ['--verify', '--write'], message: /cannot be combined/u },
    { args: ['--help', '--write'], message: /cannot be combined/u },
  ]) {
    let errorText = '';
    const result = runCli(args, {
      stdout: () => {},
      stderr: (text) => {
        errorText += text;
      },
    });
    assert.equal(result.exitCode, 1);
    assert.match(errorText, message);
  }

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directHelp.status, 0);
  assert.equal(directHelp.stderr, '');
  assert.match(directHelp.stdout, /Usage: node/u);
  assert.match(directHelp.stdout, /No arguments: identical to --verify/u);

  const directError = spawnSync(process.execPath, [scriptPath, '--unknown'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directError.status, 1);
  assert.equal(directError.stdout, '');
  assert.match(directError.stderr, /unknown or positional argument/u);
});

test('E178 缺失、额外、目录、文件根、junction 与篡改均拒绝', () => {
  assert.throws(
    () =>
      verifyE178OutputArtifacts({
        outputDirectory: temporaryDirectory('does-not-exist'),
      }),
    /output directory is missing/u,
  );

  const missingFile = copyBaseline('missing-file-output');
  fs.unlinkSync(path.join(missingFile, 'schema.json'));
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: missingFile }),
    /missing output entries: schema\.json/u,
  );

  const extra = copyBaseline('extra-output');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const nested = copyBaseline('nested-output');
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: nested }),
    /non-regular output entries: subdir/u,
  );

  const rootFile = temporaryDirectory('root-file-output');
  fs.writeFileSync(rootFile, 'not-a-directory');
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: rootFile }),
    /output path is not a directory/u,
  );
  assert.throws(
    () => writeE178Artifacts({ outputDirectory: rootFile }),
    /output path is not a directory/u,
  );
  assert.equal(fs.readFileSync(rootFile, 'utf8'), 'not-a-directory');

  const linkTarget = temporaryDirectory('root-link-target');
  const rootLink = temporaryDirectory('root-link');
  fs.mkdirSync(linkTarget);
  createDirectoryLink(linkTarget, rootLink);
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: rootLink }),
    /symlink-or-junction/u,
  );
  assert.throws(
    () => writeE178Artifacts({ outputDirectory: rootLink }),
    /symlink-or-junction/u,
  );
  assert.deepEqual(fs.readdirSync(linkTarget), []);

  const leafOutput = copyBaseline('leaf-link-output');
  const leafTarget = temporaryDirectory('leaf-link-target');
  fs.mkdirSync(leafTarget);
  const schemaPath = path.join(leafOutput, 'schema.json');
  fs.unlinkSync(schemaPath);
  createDirectoryLink(leafTarget, schemaPath);
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: leafOutput }),
    /non-regular output entries: schema\.json/u,
  );

  const unsafeExtra = temporaryDirectory('unsafe-extra-output');
  fs.mkdirSync(unsafeExtra);
  fs.writeFileSync(path.join(unsafeExtra, 'keep.txt'), 'keep');
  assert.throws(
    () => writeE178Artifacts({ outputDirectory: unsafeExtra }),
    /unexpected output entries: keep\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(unsafeExtra), ['keep.txt']);

  const unsafeNested = temporaryDirectory('unsafe-nested-output');
  fs.mkdirSync(path.join(unsafeNested, 'nested'), { recursive: true });
  assert.throws(
    () => writeE178Artifacts({ outputDirectory: unsafeNested }),
    /non-regular output entries: nested/u,
  );
  assert.deepEqual(fs.readdirSync(unsafeNested), ['nested']);

  const tampered = copyBaseline('tampered-output');
  const evidencePath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(evidencePath);
  fs.writeFileSync(evidencePath, Buffer.concat([original, Buffer.from(' ')]));
  assert.throws(
    () => verifyE178OutputArtifacts({ outputDirectory: tampered }),
    /evidence\.json byte mismatch/u,
  );
  const repaired = writeE178Artifacts({ outputDirectory: tampered });
  assert.equal(repaired.mode, 'write');
  assert.equal(repaired.exactFileCount, 5);
  assert.deepEqual(fs.readFileSync(evidencePath), original);
  assert.equal(
    verifyE178OutputArtifacts({ outputDirectory: tampered }).exactFileCount,
    5,
  );
});

test('E178 临时目录隔离、静态只读实现与已交付输出闭合', () => {
  const resolvedTempRoot = path.resolve(temporaryRoot);
  assert.equal(path.dirname(resolvedTempRoot), path.resolve(os.tmpdir()));
  assert.match(path.basename(resolvedTempRoot), /^gayax-e178-/u);
  assert.ok(
    !path
      .resolve(baselineDirectory)
      .startsWith(`${path.resolve(repoRoot)}${path.sep}`),
  );
  assert.ok(fs.existsSync(baselineDirectory));
  assert.ok(directoryLinks.length >= 2);

  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|http|https|net|tls|dgram|dns)['"]/u,
  );
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(
    scriptText,
    /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync)/u,
  );
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(scriptPath\)/u);
  assert.ok(fs.existsSync(testPath));
  assert.ok(fs.existsSync(reportPath));
  assert.equal(typeof verifyE178Evidence, 'function');

  const delivered = verifyE178OutputArtifacts();
  assert.equal(delivered.mode, 'verify');
  assert.equal(delivered.outputDirectory, OUTPUT_DIRECTORY);
  assert.equal(delivered.exactFileCount, 5);
  assert.equal(delivered.verification.assertions, 301);
  assert.equal(delivered.verification.failedAssertions, 0);
  assert.deepEqual(delivered.filePins, baselineWritten.filePins);
  assert.deepEqual(
    fs.readdirSync(OUTPUT_DIRECTORY).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
});
