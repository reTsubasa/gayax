import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  BYTE_ANCHOR_SPECS,
  CALL_EDGE_SPECS,
  CLIENT_DISPATCH_SPECS,
  CLIENT_DATA_SPECS,
  CLIENT_FUNCTION_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  E176_ERROR_CODES,
  E176ContractError,
  EVIDENCE_DOCUMENT_SCHEMA,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  GRS_CENSUS_SPEC,
  INPUT_SPECS,
  ISSUE,
  MANIFEST_DOCUMENT_SCHEMA,
  MODEL_CONSTANTS,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  SCHEMA_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  STAGE_APPLY_TARGETS,
  STAGE_SELECTOR_TARGETS,
  STATUS,
  TABLE_SPECS,
  TARGET_ART_SPECS,
  TARGET_GRS_SPECS,
  TARGET_ITEM_SPECS,
  TARGET_PAIRS,
  TEST_RELATIVE,
  WORK_ITEM,
  assertBundleInvariants,
  filePin,
  modelAreaCastZeroRadiusBaseline,
  modelCastClockWindow,
  modelEffectRadius,
  modelFireworkTimelineRow,
  modelTargetDispatch,
  modelVisualIdGate,
  parseCliArgs,
  rawVisualTickToF32Seconds,
  runCli,
  runE176Models,
  sha256,
  stableJson,
  verifyFireworkTimelineEvidence,
  verifyFireworkTimelineOutputArtifacts,
  writeFireworkTimelineArtifacts,
} from '../scripts/verify-e176-firework-effect0-timeline-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.resolve(repoRoot, ...SCRIPT_RELATIVE.split('/'));
const testPath = path.resolve(repoRoot, ...TEST_RELATIVE.split('/'));
const expectedAreas = {
  'art.dat': 1,
  'client.anchor': 10,
  'client.constant': 2,
  'client.data': 8,
  'client.dispatch': 4,
  'client.header': 1,
  'client.selector': 1,
  'client.span': 7,
  dependency: 21,
  'elf.anchor': 11,
  'elf.call': 35,
  'elf.header': 1,
  'elf.span': 25,
  'grs.ap176': 7,
  'grs.binding': 1,
  'grs.census': 2,
  'model.cast-clock': 1,
  'model.gate': 1,
  'model.timeline': 7,
  'table.art': 8,
  'table.item': 7,
  'table.schema': 2,
};

function hex8(value) {
  return `0x${(Number(value) >>> 0).toString(16).padStart(8, '0')}`;
}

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
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e176-'));
  baselineDirectory = temporaryDirectory('output-baseline');
  baselineWritten = writeFireworkTimelineArtifacts({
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
    || !path.basename(resolvedRoot).startsWith('gayax-e176-')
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

test('E176 固定身份、20 项输入与 163 项断言 census 闭合', () => {
  assert.equal(WORK_ITEM, 'E176');
  assert.equal(ISSUE, 169);
  assert.equal(ROUND_INDEX, 156);
  assert.equal(ROUND_DATE, '2026-12-20');
  assert.equal(FIXED_TIMESTAMP, '2026-12-20T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e176-firework-effect0-timeline-static',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e176-firework-effect0-timeline-static.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e176-firework-effect0-timeline-static.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-156-RR-11-E176-effect0烟花动画时间轴与事件目标取证.md',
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
  assert.equal(INPUT_SPECS.length, 20);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, 20);
  assert.equal(
    new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size,
    20,
  );
  assert.equal(TARGET_PAIRS.length, 7);
  assert.equal(TARGET_ITEM_SPECS.length, 7);
  assert.equal(TARGET_ART_SPECS.length, 7);
  assert.equal(TARGET_GRS_SPECS.length, 7);
  assert.equal(GRS_CENSUS_SPEC.totalFiles, 102);
  assert.equal(FUNCTION_SPECS.length, 25);
  assert.equal(BYTE_ANCHOR_SPECS.length, 11);
  assert.equal(CALL_EDGE_SPECS.length, 35);
  assert.equal(CLIENT_FUNCTION_SPECS.length, 7);
  assert.equal(CLIENT_DATA_SPECS.length, 8);
  assert.equal(CLIENT_DISPATCH_SPECS.length, 4);
  assert.deepEqual(
    RESIDUALS.map((entry) => entry.id),
    Array.from(
      { length: 9 },
      (_, index) => `E176-R${String(index + 1).padStart(2, '0')}`,
    ),
  );
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));
  assert.equal(READONLY_BOUNDARY.mode, 'strict-readonly-static-forensics');
  for (const [key, value] of Object.entries(READONLY_BOUNDARY)) {
    if (key === 'mode') continue;
    assert.equal(value, false, key);
  }

  const { verification } = baselineEvidence;
  assert.equal(verification.assertionsCount, 163);
  assert.equal(verification.passedAssertions, 163);
  assert.equal(verification.failedAssertions, 0);
  assert.equal(verification.uniqueAssertionIds, 163);
  assert.equal(verification.staticAssertions, 154);
  assert.equal(verification.modelAssertions, 9);
  assert.deepEqual(verification.failedAssertionIds, []);
  assert.deepEqual(verification.areas, expectedAreas);
  assert.equal(verification.assertions.length, 163);
  assert.ok(verification.assertions.every((entry) => entry.pass === true));
  assert.equal(baselineEvidence.status, 'static-table-elf-pe-grs-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
});

test('E176 七行原始 tick 模型、0.1f 换算与 500–1000ms 开放 cast 窗口', () => {
  const models = runE176Models();
  assert.equal(models.rows.length, 7);
  assert.deepEqual(models.constants, MODEL_CONSTANTS);
  assert.equal(MODEL_CONSTANTS.heartbeatPulseTicks, 5);
  assert.equal(MODEL_CONSTANTS.fireworkCastingTimeTicks, 10);
  assert.equal(MODEL_CONSTANTS.requiredCastPulses, 2);
  assert.deepEqual(MODEL_CONSTANTS.castCompletionWindowMs, [500, 1000]);
  assert.equal(MODEL_CONSTANTS.rawTickScaleF32, Math.fround(0.1));
  assert.equal(MODEL_CONSTANTS.minValidClientVisualId, 1);
  assert.equal(MODEL_CONSTANTS.maxValidClientVisualId, 299);
  assert.equal(MODEL_CONSTANTS.clientVisualSlotLimit, 10);

  for (const rawTick of [5, 21, 100, 154, 155, 156, 157, 158, 159, 160, 161, 162, 200]) {
    assert.equal(
      rawVisualTickToF32Seconds(rawTick),
      Math.fround(rawTick * Math.fround(0.1)),
    );
  }
  assert.throws(
    () => rawVisualTickToF32Seconds(0x10000),
    (error) =>
      error instanceof E176ContractError
      && error.code === E176_ERROR_CODES.INVALID_MODEL_INPUT,
  );
  assert.throws(() => modelVisualIdGate(1.5), /must be an integer/);
  assert.throws(() => modelEffectRadius([]), /four slots/);
  assert.throws(
    () => modelCastClockWindow({ castingTime: -1 }),
    /non-negative/,
  );
  assert.throws(
    () => modelAreaCastZeroRadiusBaseline(Number.POSITIVE_INFINITY),
    /must be finite/,
  );

  assert.deepEqual(
    models.stageGateFixtures.map(({ actual }) => actual),
    [false, true, true, false],
  );
  assert.deepEqual(
    [0, 1, 299, 300].map((visualId) => modelVisualIdGate(visualId)),
    [
      { visualId: 0, admitted: false, zeroBypassed: true, range: [1, 299] },
      { visualId: 1, admitted: true, zeroBypassed: false, range: [1, 299] },
      { visualId: 299, admitted: true, zeroBypassed: false, range: [1, 299] },
      { visualId: 300, admitted: false, zeroBypassed: false, range: [1, 299] },
    ],
  );

  assert.deepEqual(models.castClockFixtures.map((entry) => ({
    castingTimeTicks: entry.castingTimeTicks,
    requiredPulses: entry.requiredPulses,
    pulseTimesMs: entry.pulseTimesMs,
    nominalPulseCompletionMs: entry.nominalPulseCompletionMs,
    completionWindowMs: entry.completionWindowMs,
    fixedCompletionClaim: entry.fixedCompletionClaim,
    runtimePhaseStatus: entry.runtimePhaseStatus,
  })), [
    {
      castingTimeTicks: 0,
      requiredPulses: 0,
      pulseTimesMs: [],
      nominalPulseCompletionMs: 0,
      completionWindowMs: [0, 0],
      fixedCompletionClaim: false,
      runtimePhaseStatus: 'open',
    },
    {
      castingTimeTicks: 10,
      requiredPulses: 2,
      pulseTimesMs: [500, 1000],
      nominalPulseCompletionMs: 1000,
      completionWindowMs: [500, 1000],
      fixedCompletionClaim: false,
      runtimePhaseStatus: 'open',
    },
    {
      castingTimeTicks: 11,
      requiredPulses: 3,
      pulseTimesMs: [500, 1000, 1500],
      nominalPulseCompletionMs: 1500,
      completionWindowMs: [1000, 1500],
      fixedCompletionClaim: false,
      runtimePhaseStatus: 'open',
    },
  ]);

  assert.deepEqual(
    modelTargetDispatch({ bulletVisual: 0, selection: 1 }),
    {
      path: 'area-default',
      callee: 'area_cast_art',
      selectionEvaluated: true,
      runtimeTargetStatus: 'open',
    },
  );
  assert.equal(
    modelTargetDispatch({ bulletVisual: 0, selection: 2 }).callee,
    'group_cast_art',
  );
  assert.equal(
    modelTargetDispatch({ bulletVisual: 0, selection: 3 }).callee,
    'area_cast_art_except_me',
  );
  assert.equal(
    modelTargetDispatch({ bulletVisual: 0, selection: 5 }).callee,
    'groupselect_cast_art',
  );
  assert.equal(
    modelTargetDispatch({ bulletVisual: 1, selection: 1 }).path,
    'bullet',
  );
  assert.deepEqual(
    modelEffectRadius([1, 2, 3, 4].map(() => ({ radius: 0 }))),
    { radii: [0, 0, 0, 0], maxRadius: 0, zeroRadius: true },
  );
  assert.deepEqual(modelAreaCastZeroRadiusBaseline(0), {
    maxRadius: 0,
    staticBaseline:
      'area_cast_art-uses-caster-self-single-target-and-returns-1',
    staticReturnWhenZero: 1,
    runtimeObjectSelection: 'open',
  });
  assert.deepEqual(modelAreaCastZeroRadiusBaseline(10), {
    maxRadius: 10,
    staticBaseline: 'open-radius-branch',
    staticReturnWhenZero: null,
    runtimeObjectSelection: 'open',
  });

  for (const [index, target] of TARGET_PAIRS.entries()) {
    const row = models.rows[index];
    assert.equal(row.artId, target.artId);
    assert.equal(row.stages.length, 2);
    for (const [stageIndex, stage] of row.stages.entries()) {
      assert.equal(stage.visualId, target.hitVisuals[stageIndex]);
      assert.equal(stage.rawStartTick, target.startTicks[stageIndex]);
      assert.equal(stage.rawEndTick, target.endTicks[stageIndex]);
      assert.equal(stage.startSecondsF32, Math.fround(
        target.startTicks[stageIndex] * Math.fround(0.1),
      ));
      assert.equal(stage.endSecondsF32, Math.fround(
        target.endTicks[stageIndex] * Math.fround(0.1),
      ));
      assert.equal(stage.durationClaimed, false);
      assert.equal(stage.endBoundaryExclusive, null);
      assert.equal(stage.lifecycleStatus, 'open');
      assert.equal(stage.visualGate.admitted, true);
    }
    assert.equal(row.dispatch.callee, 'area_cast_art');
    assert.equal(row.areaZeroRadiusBaseline.staticReturnWhenZero, 1);
    assert.deepEqual(row.castClock.completionWindowMs, [500, 1000]);
    assert.equal(row.castClock.fixedCompletionClaim, false);
    assert.equal(row.mappingClaim, 'raw-timing-only-runtime-playback-open');
  }
});

test('E176 Item/Art 七行、102 GRS、25 ELF span 与 7 PE span 冻结证据闭合', () => {
  const randomRow = TARGET_ART_SPECS[0];
  assert.equal(
    modelFireworkTimelineRow(randomRow).stages[0].visualId,
    TARGET_PAIRS[0].hitVisuals[0],
  );
  const staticEvidence = baselineEvidence.staticEvidence;
  const itemRows = staticEvidence.tables.item.targetRows;
  const artRows = staticEvidence.tables.art.targetRows;
  assert.equal(itemRows.length, 7);
  assert.equal(artRows.length, 7);
  for (const [index, row] of itemRows.entries()) {
    const expected = TARGET_ITEM_SPECS[index];
    assert.equal(row.id, expected.itemId);
    assert.equal(row.pass, true);
    assert.equal(isDeepStrictEqual(row.actual, expected), true);
    assert.deepEqual(row.labels, {
      category: 'scroll',
      procCategory: 'inventory',
    });
    assert.equal(row.actual.category, 9);
    assert.equal(row.actual.procCategory, 4);
    assert.equal(row.actual.chargeMaxCounter, 1);
    assert.equal(row.actual.procSkill, 0);
    assert.deepEqual(
      [row.actual.artId1, row.actual.artId2, row.actual.artId3],
      [0, 0, 0],
    );
  }
  for (const [index, row] of artRows.entries()) {
    const expected = TARGET_ART_SPECS[index];
    assert.equal(row.id, expected.artId);
    assert.equal(row.pass, true);
    assert.equal(isDeepStrictEqual(row.actual, expected), true);
    assert.deepEqual(row.labels, {
      aimType: 'spawn',
      selection: 'self',
      hostile: 'FALSE',
      target: 'Mobile',
      vsResist: 'wind',
      style: 'magic',
      zoneType: 'outdoor',
    });
    assert.ok(
      row.actual.effects.every(
        (effect) =>
          effect.effect === 0
          && effect.min === 0
          && effect.max === 0
          && effect.radius === 0,
      ),
    );
    assert.ok(
      row.actual.components.every(
        (entry) => entry.component === 0 && entry.consume === 0,
      ),
    );
    assert.deepEqual(row.actual.animations, {
      start: 176,
      charge: 0,
      cast: 0,
      end: 0,
    });
    assert.deepEqual(row.actual.sounds, {
      start: 0,
      charge: 0,
      cast: 0,
      hit: 463,
      end: 0,
    });
  }
  assert.equal(staticEvidence.tables.art.targetRows.every(
    (row) =>
      row.actual.visuals.hit.slice(0, 2).every((visual) => visual >= 1)
      && row.actual.visuals.hit.slice(2).every((visual) => visual === 0),
  ), true);
  assert.deepEqual(staticEvidence.tables.item.keyOffsets, TABLE_SPECS.item.keyOffsets);
  assert.deepEqual(staticEvidence.tables.art.keyOffsets, TABLE_SPECS.art.keyOffsets);

  const grs = staticEvidence.grs;
  assert.equal(grs.totalFiles, 102);
  assert.deepEqual(grs.classCounts, GRS_CENSUS_SPEC.classCounts);
  assert.deepEqual(grs.apHits, [...GRS_CENSUS_SPEC.ap176Files].sort());
  assert.equal(grs.apHits.includes('p0023.grs'), false);
  assert.equal(grs.targets.length, 7);
  assert.equal(grs.correlationOnly, true);
  assert.equal(grs.runtimeResolverStatus, 'open');
  for (const [index, spec] of TARGET_GRS_SPECS.entries()) {
    const observed = grs.targets[index];
    assert.equal(observed.file, spec.file);
    assert.equal(observed.entry, spec.entry);
    assert.equal(observed.fileBytes, spec.fileBytes);
    assert.equal(observed.fileSha256, spec.fileSha256);
    assert.equal(observed.rawEntrySha256, spec.rawEntrySha256);
    assert.equal(observed.decodedSha256, spec.decodedSha256);
    assert.equal(observed.version, '4.2.1.0');
    assert.equal(observed.sequenceName, 'Cast_SE_1');
    assert.equal(observed.duration, spec.duration);
    assert.equal(observed.tracks, spec.tracks);
    assert.equal(observed.blocks, spec.blocks);
    assert.deepEqual(observed.typeCounts, spec.typeCounts);
    assert.deepEqual(observed.stopTimes, spec.stopTimes);
    assert.deepEqual(observed.textKeys, spec.textKeys);
    assert.deepEqual(observed.startTimes, [0]);
    assert.equal(observed.parsedBytes, spec.size);
  }
  assert.deepEqual(
    staticEvidence.grs.targets.find((entry) => entry.file === 'p0016.grs')
      .textKeys,
    [
      { time: 0, text: 'start' },
      { time: 1.8333333730697632, text: 'end' },
    ],
  );

  assert.deepEqual(staticEvidence.artDat, {
    inputs: ['art_dat_client', 'art_dat_spell'],
    bytes: 11_416_272,
    sha256:
      '76209c55725cf465e5ffd7dd699c678c656d4c236a2eb7cd6b71e0bb068e015a',
    byteIdentical: true,
    literalAp176Present: false,
    literalCastSequencePresent: false,
    runtimeResolverStatus: 'open',
  });

  const elf = staticEvidence.elf;
  assert.deepEqual(elf.header, {
    type: 2,
    machine: 3,
    entry: '0x0804a250',
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    symbolCount: 3862,
  });
  assert.equal(elf.spans.length, 25);
  assert.equal(elf.anchors.length, 11);
  assert.equal(elf.calls.length, 35);
  assert.ok(elf.spans.every((entry) => entry.pass));
  assert.ok(elf.anchors.every((entry) => entry.pass));
  assert.ok(elf.calls.every((entry) => entry.pass));
  assert.equal(
    elf.calls.filter(
      (entry) =>
        entry.caller === 'DoUpItemCast'
        && entry.targetName === 'make_cast',
    ).length,
    1,
  );
  assert.equal(
    elf.anchors.find((entry) => entry.id === 'DoUpItemCast.zeroComponent.cmp')
      .bytes,
    '80b87801000000',
  );

  const client = staticEvidence.client;
  assert.equal(client.spans.length, 7);
  assert.equal(client.data.length, 8);
  assert.equal(client.constants.length, 2);
  assert.equal(client.anchors.length, 10);
  assert.equal(client.dispatch.length, 4);
  assert.equal(
    client.spans.find((entry) => entry.id === 'dispatch_45c380')
      .invalidCount,
    25,
  );
  assert.ok(client.spans.every((entry) => entry.pass));
  assert.ok(client.data.every((entry) => entry.pass));
  assert.ok(client.constants.every((entry) => entry.pass));
  assert.ok(client.anchors.every((entry) => entry.pass));
  assert.deepEqual(client.constants, [
    {
      id: 'f32_raw_tick_scale',
      address: '0x0066e9bc',
      rawHex: 'cdcccc3d',
      value: 0.10000000149011612,
      pass: true,
    },
    {
      id: 'f32_zero',
      address: '0x0066e904',
      rawHex: '00000000',
      value: 0,
      pass: true,
    },
  ]);
  assert.deepEqual(
    client.dispatch.map((entry) => ({
      opcode: entry.opcode,
      name: entry.name,
      observedTag: entry.observedTag,
      observedWrapper: entry.observedWrapper,
      handlerCallSite: entry.handlerCallSite,
      observedHandler: entry.observedHandler,
      pass: entry.pass,
    })),
    [
      {
        opcode: '0x000b',
        name: 'DoStartCastMsg',
        observedTag: 4,
        observedWrapper: '0x0045c40c',
        handlerCallSite: '0x0045c416',
        observedHandler: '0x0046bef0',
        pass: true,
      },
      {
        opcode: '0x000c',
        name: 'DoCastHit',
        observedTag: 5,
        observedWrapper: '0x0045c428',
        handlerCallSite: '0x0045c456',
        observedHandler: '0x0046c4a0',
        pass: true,
      },
      {
        opcode: '0x0050',
        name: 'DoCasterHit',
        observedTag: 18,
        observedWrapper: '0x0045c5d6',
        handlerCallSite: '0x0045c603',
        observedHandler: '0x0046c4a0',
        pass: true,
      },
      {
        opcode: '0x0116',
        name: 'DoCastEnd',
        observedTag: 22,
        observedWrapper: '0x0045f35b',
        handlerCallSite: '0x0045f365',
        observedHandler: '0x0046dba0',
        pass: true,
      },
    ],
  );
  assert.deepEqual(
    client.selector.firstTableTargets,
    STAGE_SELECTOR_TARGETS.map(hex8),
  );
  assert.deepEqual(
    client.selector.stageTableTargets,
    STAGE_APPLY_TARGETS.map(hex8),
  );
  assert.equal(client.selector.stageCount, 6);
  assert.equal(client.selector.lifecycleStatus, 'open');
  assert.equal(
    client.anchors.find((entry) => entry.id === 'timeline.visualMaxCompare')
      .bytes,
    '663d2c01',
  );
  assert.equal(
    client.anchors.find((entry) => entry.id === 'slot_dispatch.callA')
      .directTarget,
    '0x004a06e0',
  );
});

test('E176 五文件 canonical bundle、manifest 自排除、双写与不变量', () => {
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
  assert.equal(baselineWritten.verification.assertions, 163);
  assert.equal(baselineWritten.verification.passedAssertions, 163);
  assert.equal(baselineWritten.verification.failedAssertions, 0);
  assert.equal(baselineWritten.evidenceSummary.targetPairs, 7);
  assert.equal(baselineWritten.evidenceSummary.grsFiles, 102);
  assert.equal(baselineWritten.evidenceSummary.ap176Packages, 7);
  assert.equal(baselineWritten.evidenceSummary.serverFunctionSpans, 25);
  assert.equal(baselineWritten.evidenceSummary.serverDirectCalls, 35);
  assert.equal(baselineWritten.evidenceSummary.clientFunctionSpans, 7);
  assert.equal(baselineWritten.evidenceSummary.clientDispatchEntries, 4);
  assert.deepEqual(baselineWritten.timingBoundary, {
    castCompletionWindowMs: [500, 1000],
    fixedCompletionClaim: false,
    rawTickScaleF32: Math.fround(0.1),
    visualLifecycle: 'open',
    playbackClaimed: false,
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
    frozenInputs: 20,
    targetPairs: 7,
    targetItemRows: 7,
    targetArtRows: 7,
    serverFunctionSpans: 25,
    serverByteAnchors: 11,
    serverDirectCalls: 35,
    clientFunctionSpans: 7,
    clientDataTables: 8,
    clientConstants: 2,
    clientAnchors: 10,
    clientDispatchEntries: 4,
    characterGrsFiles: 102,
    ap176Packages: 7,
    modelExpectations: 7,
    residuals: 9,
  });
  assert.equal(documents['schema.json'].assertionContract.assertionsCount, 163);
  assert.equal(documents['schema.json'].assertionContract.failedAssertions, 0);
  assert.equal(documents['schema.json'].timingContract.fixedCompletionClaim, false);
  assert.equal(documents['schema.json'].timingContract.endBoundaryExclusive, null);
  assert.equal(documents['schema.json'].timingContract.visualObjectLifecycle, 'open');
  assert.equal(documents['schema.json'].timingContract.playbackClaimed, false);
  assert.equal(documents['contract.json'].timelineRows.length, 7);
  assert.ok(
    documents['contract.json'].timelineRows.every(
      (row) =>
        row.castClockWindowMs[0] === 500
        && row.castClockWindowMs[1] === 1000
        && row.dispatchCallee === 'area_cast_art'
        && row.runtimeLifecycle === 'open',
    ),
  );
  assert.deepEqual(
    documents['contract.json'].explicitNonClaims.length,
    6,
  );
  assert.match(
    documents['contract.json'].explicitNonClaims[0],
    /No claim that casting finishes at exactly 1000 ms/u,
  );
  assert.match(
    documents['contract.json'].explicitNonClaims[1],
    /hitvisualend/u,
  );
  assert.equal(documents['residuals.json'].allOpen, true);
  assert.deepEqual(documents['residuals.json'].counts, {
    total: 9,
    open: 9,
    closed: 0,
  });
  assert.deepEqual(documents['residuals.json'].openIds, [
    'E176-R01',
    'E176-R02',
    'E176-R03',
    'E176-R04',
    'E176-R05',
    'E176-R06',
    'E176-R07',
    'E176-R08',
    'E176-R09',
  ]);

  const manifest = documents['manifest.json'];
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.issue, 169);
  assert.equal(manifest.workItem, 'E176');
  assert.equal(manifest.round, 156);
  assert.equal(manifest.generatedAt, FIXED_TIMESTAMP);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.equal(manifest.inputs.count, 20);
  assert.equal(manifest.script.sha256, filePin(fs.readFileSync(scriptPath)).sha256);
  assert.equal(manifest.evidenceSummary.assertionsTotal, 163);
  assert.equal(manifest.evidenceSummary.assertionsPassed, 163);
  assert.equal(manifest.evidenceSummary.assertionsFailed, 0);
  assert.equal(manifest.timelineSummary.fixedCompletionClaim, false);
  assert.equal(manifest.timelineSummary.runtimePlaybackClaimed, false);
  assert.equal(manifest.readbackContract.deterministic, true);
  assert.equal(manifest.readbackContract.sameRunDoubleWrite, true);
  assert.equal(manifest.readbackContract.rejectsSymlinksAndJunctions, true);
  assert.equal(manifest.deliverables.script.logicalPath, SCRIPT_RELATIVE);
  assert.equal(manifest.deliverables.test.logicalPath, TEST_RELATIVE);
  assert.equal(manifest.deliverables.report.logicalPath, REPORT_RELATIVE);
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const pin = filePin(fs.readFileSync(path.join(baselineDirectory, name)));
    assert.equal(manifest.outputs[name].path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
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
    /manifest self-exclusion mismatch/,
  );
  const wrongResiduals = structuredClone(documents['residuals.json']);
  wrongResiduals.allOpen = false;
  assert.throws(
    () =>
      assertBundleInvariants(
        diskBundle({ residualsDocument: wrongResiduals }),
      ),
    /residuals must all stay open/,
  );
  const wrongEvidence = structuredClone(baselineEvidence);
  wrongEvidence.verification.failedAssertions = 1;
  assert.throws(
    () => assertBundleInvariants(diskBundle({ evidence: wrongEvidence })),
    /assertion census mismatch/,
  );
});

test('E176 CLI 无参数等价 verify，并拒绝未知、重复、冲突参数', () => {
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
  assert.equal(parseCliArgs(['--help']).mode, 'help');
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/);
  assert.throws(() => parseCliArgs(['--bogus']), /unknown or positional/);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate/);
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /cannot be combined/,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--write']),
    /cannot be combined/,
  );

  let stdout = '';
  let stderr = '';
  const noArg = runCli([], {
    outputDirectory: baselineDirectory,
    stdout: (text) => {
      stdout += text;
    },
    stderr: (text) => {
      stderr += text;
    },
  });
  assert.equal(noArg.exitCode, 0);
  assert.equal(noArg.mode, 'verify');
  assert.equal(noArg.noArg, true);
  assert.equal(stderr, '');
  const parsed = JSON.parse(stdout);
  assert.equal(stdout, stableJson(parsed, 0));
  assert.equal(parsed.mode, 'verify');
  assert.equal(parsed.noArg, true);
  assert.equal(parsed.exactFileCount, 5);
  assert.equal(parsed.verification.assertions, 163);
  assert.equal(parsed.verification.failedAssertions, 0);
  assert.deepEqual(parsed.filePins, baselineWritten.filePins);
  assert.equal(parsed.timingBoundary.fixedCompletionClaim, false);

  const badCli = runCli(['--bogus'], {
    outputDirectory: baselineDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(badCli.exitCode, 1);
  assert.equal(badCli.mode, 'error');
  assert.match(badCli.error, /unknown or positional argument/);

  const missingCli = runCli(['--verify'], {
    outputDirectory: temporaryDirectory('cli-missing'),
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(missingCli.exitCode, 1);
  assert.equal(missingCli.mode, 'error');
  assert.match(missingCli.error, /output directory is missing/);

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

test('E176 缺失、额外、目录、文件根、junction 与篡改均拒绝', () => {
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({
        outputDirectory: temporaryDirectory('does-not-exist'),
      }),
    /output directory is missing/,
  );

  const missingFile = copyBaseline('missing-file-output');
  fs.unlinkSync(path.join(missingFile, 'schema.json'));
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({
        outputDirectory: missingFile,
      }),
    /missing output entries: schema\.json/,
  );

  const extra = copyBaseline('extra-output');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/,
  );

  const nested = copyBaseline('nested-output');
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({ outputDirectory: nested }),
    /non-regular output entries: subdir/,
  );

  const rootFile = temporaryDirectory('root-file-output');
  fs.writeFileSync(rootFile, 'not-a-directory');
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({ outputDirectory: rootFile }),
    /output path is not a directory/,
  );
  assert.equal(fs.readFileSync(rootFile, 'utf8'), 'not-a-directory');

  const linkTarget = temporaryDirectory('root-link-target');
  const rootLink = temporaryDirectory('root-link');
  fs.mkdirSync(linkTarget);
  createDirectoryLink(linkTarget, rootLink);
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({ outputDirectory: rootLink }),
    /symlink-or-junction/,
  );

  const leafOutput = copyBaseline('leaf-link-output');
  const leafTarget = temporaryDirectory('leaf-link-target');
  fs.mkdirSync(leafTarget);
  const schemaPath = path.join(leafOutput, 'schema.json');
  fs.unlinkSync(schemaPath);
  createDirectoryLink(leafTarget, schemaPath);
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({
        outputDirectory: leafOutput,
      }),
    /non-regular output entries: schema\.json/,
  );

  const tampered = copyBaseline('tampered-output');
  const evidencePath = path.join(tampered, 'evidence.json');
  fs.appendFileSync(evidencePath, '\n');
  assert.throws(
    () =>
      verifyFireworkTimelineOutputArtifacts({
        outputDirectory: tampered,
      }),
    /evidence\.json byte mismatch/,
  );
});

test('E176 临时目录隔离且静态只读实现无网络、执行或产品写回', () => {
  const resolvedTempRoot = path.resolve(temporaryRoot);
  assert.equal(path.dirname(resolvedTempRoot), path.resolve(os.tmpdir()));
  assert.match(path.basename(resolvedTempRoot), /^gayax-e176-/u);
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
  assert.equal(typeof verifyFireworkTimelineEvidence, 'function');
});
