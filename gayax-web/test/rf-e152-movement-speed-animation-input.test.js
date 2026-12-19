import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACCEPTANCE_MATRIX,
  ARTIFACT_NAMES,
  CLIENT_ANCHORS,
  CLIENT_FUNCTION_SPANS,
  CONTENT_ARTIFACT_NAMES,
  DOCUMENT_SCHEMAS,
  EXACT_PACKET_HEX,
  FIXED_TIMESTAMP,
  INPUT_SPECS,
  ISSUE,
  MANIFEST_NAME,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  ROUTE,
  ROUND_DATE,
  ROUND_INDEX,
  SCHEMA_ID,
  SCRIPT_RELATIVE,
  SERVER_ANCHORS,
  SERVER_FUNCTION_SPANS,
  STATUS,
  TEST_RELATIVE,
  WORK_ITEM,
  applyMappedKeyState,
  buildJumpEmoteFrame,
  buildPlayerItemsWeightFrame,
  buildSpawnSpeedFrame,
  computeHpSpeedInput,
  computeServerTimecode,
  computeSlotWeight,
  computeWeightPenalty,
  createRecorder,
  defaultOutputDirectory,
  defaultServerRoot,
  deriveSpawnHpPercent,
  modelAnimationSpeedWrite,
  modelClientSpawnUpdate,
  modelFixedStatueRewrite,
  modelHierarchySelector,
  modelJumpFrameAndSendBoundary,
  modelSpawnCalPureVithpTable,
  modelSpawnChangeModspeed,
  modelSpaceInputState,
  modelWeightThresholdChange,
  modelWeightThresholdState,
  parseCliArgs,
  parseCommonFrame,
  resolveInputFile,
  resolveKeydownAction,
  resolveKeyupAction,
  resolvePureVithpClassIndex,
  resolveSlotWeightLookupPlan,
  runCli,
  sha256,
  stableJson,
  verifyE152Evidence,
  verifyE152Models,
  verifyE152OutputArtifacts,
  verifySourceStaticEvidence,
  writeE152Artifacts,
} from '../scripts/verify-e152-movement-speed-animation-input.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e152-movement-speed-animation-input.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'rf-e152-movement-speed-animation-input.test.js',
);

const expectedAreaCounts = Object.freeze({
  'binary.anchor.client': 29,
  'binary.anchor.server': 32,
  'binary.calls.client': 17,
  'binary.calls.server': 33,
  'binary.span': 1,
  'binary.span.client': 21,
  'binary.span.server': 32,
  'boundary.readonly': 1,
  'client.keymap': 7,
  'client.pe': 6,
  'client.protocol': 1,
  'fact.animation': 3,
  'fact.protocol': 1,
  'fact.speed': 5,
  'identity.input': 20,
  'model.animation': 2,
  'model.hp': 2,
  'model.keymap': 3,
  'model.protocol': 4,
  'model.rewrite': 1,
  'model.space': 3,
  'model.spawnUpdate': 2,
  'model.speed': 5,
  'model.weight': 4,
  'server.elf': 8,
});

function directoryHashes(directory) {
  return Object.fromEntries(
    fs.readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [
        entry.name,
        sha256(fs.readFileSync(path.join(directory, entry.name))),
      ]),
  );
}

function inputHashes({ serverRoot = defaultServerRoot() } = {}) {
  return Object.fromEntries(
    INPUT_SPECS.map((spec) => [
      spec.id,
      sha256(fs.readFileSync(resolveInputFile(spec, { serverRoot }))),
    ]),
  );
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, { recursive: true, errorOnExist: true });
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

async function withAsyncEnvironment(overrides, callback) {
  const previous = new Map(
    Object.keys(overrides).map((key) => [key, process.env[key]]),
  );
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await callback();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineEvidence;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e152-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyE152Evidence();
  baselineWritten = writeE152Artifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E152 固定身份、20 个冻结输入与 243/217/26 断言 census', () => {
  assert.equal(WORK_ITEM, 'E152');
  assert.equal(ISSUE, 126);
  assert.equal(ROUND_INDEX, 129);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(ROUTE, 'RR-03+RR-05+RR-11+RR-16');
  assert.equal(STATUS, 'static-evidence-closed-runtime-open');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e152-movement-speed-animation-input',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e152-movement-speed-animation-input.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/rf-e152-movement-speed-animation-input.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-129-RR-03-RR-05-RR-11-RR-16-E152-移动速度修正链动画步频与Space最终输入生产者静态闭环.md',
  );
  assert.equal(SCHEMA_ID, 'gayax-e152-movement-speed-animation-input-v1');
  assert.equal(MANIFEST_NAME, 'manifest.json');
  assert.deepEqual(ARTIFACT_NAMES, [
    'source-identity.json',
    'speed-contract-and-fixtures.json',
    'animation-rate-boundary.json',
    'space-input-state-machine.json',
    'protocol-send-boundary.json',
    'call-graph-and-cadence.json',
    'residual-acceptance-matrix.json',
    'evidence.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_ARTIFACT_NAMES, [
    'source-identity.json',
    'speed-contract-and-fixtures.json',
    'animation-rate-boundary.json',
    'space-input-state-machine.json',
    'protocol-send-boundary.json',
    'call-graph-and-cadence.json',
    'residual-acceptance-matrix.json',
    'evidence.json',
  ]);
  assert.deepEqual(DOCUMENT_SCHEMAS, {
    sourceIdentity:
      'gayax-e152-movement-speed-animation-input-v1-source-identity',
    speedContract:
      'gayax-e152-movement-speed-animation-input-v1-speed-contract-and-fixtures',
    animationRate:
      'gayax-e152-movement-speed-animation-input-v1-animation-rate-boundary',
    spaceInput:
      'gayax-e152-movement-speed-animation-input-v1-space-input-state-machine',
    protocolSend:
      'gayax-e152-movement-speed-animation-input-v1-protocol-send-boundary',
    callGraph:
      'gayax-e152-movement-speed-animation-input-v1-call-graph-and-cadence',
    residuals:
      'gayax-e152-movement-speed-animation-input-v1-residual-acceptance-matrix',
    evidence:
      'gayax-e152-movement-speed-animation-input-v1-evidence',
    manifest:
      'gayax-e152-movement-speed-animation-input-v1-manifest',
  });

  assert.equal(INPUT_SPECS.length, 20);
  assert.deepEqual(INPUT_SPECS[0], {
    id: 'client',
    role: 'canonical-client-pe32',
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    lines: 19_324,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    binary: true,
    external: false,
  });
  assert.equal(INPUT_SPECS[1].id, 'zoned');
  assert.equal(INPUT_SPECS[1].external, true);
  assert.equal(INPUT_SPECS[2].id, 'hp_run_speed');
  assert.equal(INPUT_SPECS[19].id, 'e148_report');
  assert.equal(
    INPUT_SPECS[19].sha256,
    '35cef030566c4a629d6d5a77b6bf2b920364ae542a151a2775e82d6b23540e5b',
  );

  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.verification.staticAssertions, 217);
  assert.equal(baselineEvidence.verification.modelAssertions, 26);
  assert.equal(baselineEvidence.verification.assertionsCount, 243);
  assert.equal(baselineEvidence.verification.passedAssertions, 243);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 243);
  assert.deepEqual(baselineEvidence.verification.areas, expectedAreaCounts);
  assert.equal(baselineEvidence.assertions.length, 243);
  assert.equal(
    new Set(baselineEvidence.assertions.map((entry) => entry.id)).size,
    243,
  );
  assert.ok(
    baselineEvidence.assertions.every((entry) => entry.passed === true),
  );
  assert.equal(baselineEvidence.staticEvidence.dependencies.length, 20);

  assert.deepEqual(
    RESIDUALS.map((entry) => entry.id),
    Array.from(
      { length: 10 },
      (_, index) => `E152-R${String(index + 1).padStart(2, '0')}`,
    ),
  );
  assert.ok(RESIDUALS.every((entry) => entry.status === 'open'));
  assert.equal(ACCEPTANCE_MATRIX.length, 10);
  assert.ok(
    ACCEPTANCE_MATRIX.every((entry) =>
      entry.status === 'open'
      && entry.staticContractClosed === true
      && entry.runtimeAcceptanceOpen === true
    ),
  );
});

test('PE/ELF 静态身份、21/32 spans、关键 anchor 与 HP 表 BSS 布局', () => {
  const evidence = baselineEvidence;
  const staticEvidence = evidence.staticEvidence;
  const client = staticEvidence.client;
  const server = staticEvidence.server;

  assert.equal(SERVER_FUNCTION_SPANS.length, 32);
  assert.equal(CLIENT_FUNCTION_SPANS.length, 21);
  assert.equal(SERVER_ANCHORS.length, 32);
  assert.equal(CLIENT_ANCHORS.length, 29);
  assert.equal(staticEvidence.spans.server.length, 32);
  assert.equal(staticEvidence.spans.client.length, 21);
  assert.equal(staticEvidence.anchors.server.length, 32);
  assert.equal(staticEvidence.anchors.client.length, 29);
  assert.equal(staticEvidence.calls.server.length, 33);
  assert.equal(staticEvidence.calls.client.length, 17);

  assert.deepEqual(
    {
      machine: client.pe.machine,
      optionalMagic: client.pe.optionalMagic,
      imageBase: client.pe.imageBase,
      entryPoint: client.pe.entryPoint,
      entryPointRva: client.pe.entryPointRva,
      sectionCount: client.pe.sectionCount,
    },
    {
      machine: 0x014c,
      optionalMagic: 0x10b,
      imageBase: '0x00400000',
      entryPoint: '0x00595bd0',
      entryPointRva: '0x00195bd0',
      sectionCount: 5,
    },
  );
  assert.deepEqual(
    client.pe.sections.map((section) => section.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );
  assert.deepEqual(client.constants, {
    speedNormalization: {
      address: '0x0066e900',
      hex: '0ad7233c',
      float32: 0.009999999776482582,
    },
    coordinateScale: {
      address: '0x0066ea40',
      hex: '0000a041',
      float32: 20,
    },
  });
  assert.deepEqual(
    staticEvidence.spans.client.find(
      (entry) => entry.id === 'spawn_update_parser',
    ),
    {
      id: 'spawn_update_parser',
      role:
        'spawn+0x56 speed default/write, 20x coordinate scaling, and model initialization entry',
      address: '0x004466b0',
      size: 2062,
      instructionCount: 600,
      invalidCount: 0,
      exactBoundary: true,
      sha256:
        'fe40d4d37bd45d192f7044836831981fc38802396b865793756dba0bbe81fdaa',
      directCalls: [
        { callsite: '0x0044674b', target: '0x00408a00' },
        { callsite: '0x00446a24', target: '0x00410750' },
        { callsite: '0x00446a40', target: '0x004a3610' },
        { callsite: '0x00446a76', target: '0x00513900' },
        { callsite: '0x00446b38', target: '0x0040a0d0' },
        { callsite: '0x00446b53', target: '0x00516730' },
        { callsite: '0x00446bd9', target: '0x004ad830' },
        { callsite: '0x00446c34', target: '0x005c1da0' },
        { callsite: '0x00446c50', target: '0x005b84a0' },
        { callsite: '0x00446c58', target: '0x005b87c0' },
        { callsite: '0x00446c75', target: '0x005b82a0' },
        { callsite: '0x00446cad', target: '0x00411ea0' },
        { callsite: '0x00446d08', target: '0x00403d90' },
        { callsite: '0x00446d41', target: '0x004031f0' },
        { callsite: '0x00446d48', target: '0x00450340' },
        { callsite: '0x00446e9c', target: '0x004107c0' },
        { callsite: '0x00446eaf', target: '0x0040e440' },
      ],
    },
  );
  assert.deepEqual(
    staticEvidence.anchors.client.filter((entry) =>
      [
        'spawn_speed_default_100',
        'spawn_speed_write_0xfc',
        'spawn_coordinate_scale_20',
      ].includes(entry.id)
    ),
    [
      {
        id: 'spawn_speed_default_100',
        address: '0x00446911',
        size: 21,
        hex: '668b5656663bd3668b46088b6f107505ba64000000',
      },
      {
        id: 'spawn_speed_write_0xfc',
        address: '0x00446933',
        size: 8,
        hex: '66899428fc000000',
      },
      {
        id: 'spawn_coordinate_scale_20',
        address: '0x00446783',
        size: 6,
        hex: 'd80d40ea6600',
      },
    ],
  );
  assert.ok(
    staticEvidence.calls.client.some((entry) =>
      entry.callerId === 'spawn_update_parser'
      && entry.callsite === '0x00446b38'
      && entry.target === '0x0040a0d0'
    ),
  );
  assert.deepEqual(
    client.keymap.source.rows.map((row) => [
      row.index,
      row.modifier,
      row.key,
    ]).slice(6, 8),
    [
      [6, 0, 0x56],
      [7, 0, 0x20],
    ],
  );
  assert.deepEqual(
    client.keymap.postRows.slice(6, 8).map((row) => [
      row.index,
      row.key,
      row.actionHex,
      row.name,
    ]),
    [
      [6, 0x56, '0x2028', 'Jump'],
      [7, 0x20, '0x200b', 'Run'],
    ],
  );
  assert.deepEqual(
    client.keymap.postRows
      .filter((row) => [34, 40].includes(row.index))
      .map((row) => [row.index, row.modifier]),
    [
      [34, 0xf000],
      [40, 0xf000],
    ],
  );
  assert.equal(
    client.keymap.source.sha256,
    '576ae5348967228f4bc66abcb906d7805c19b9d5261e847eca0a56cfc23c5c36',
  );
  assert.equal(
    client.keymap.runtimePre.sha256,
    '37cb0653d81e9dafd453f903e23eb4f2760c7cd4dce55b76ed966d387328e02e',
  );
  assert.equal(
    client.keymap.runtimePost.sha256,
    '45b06de3486825f3b7b3bc043ba834274219f3504477fdc3dfaae91d8b050081',
  );

  assert.deepEqual(server.elf.hpTableLayout, {
    address: '0x083b8500',
    capacityDwords: 200,
    capacityBytes: 800,
    dataSection: {
      address: '0x08167000',
      end: '0x08179ea0',
    },
    bssSection: {
      address: '0x0817a1c0',
      end: '0x1fdcecc0',
      type: 8,
    },
    containedInData: false,
    containedInBss: true,
    elfFileOffset: -1,
    runtimeInitializedFromFileTable: true,
    getterGlobalOperandHex: 'b800853b088b040289c05dc3',
  });
  assert.deepEqual(
    {
      definedFunctions: server.functionCensus.definedFunctions,
      textFunctions: server.functionCensus.textFunctions,
      initFunctions: server.functionCensus.initFunctions,
      finiFunctions: server.functionCensus.finiFunctions,
      nonzeroFunctions: server.functionCensus.nonzeroFunctions,
      uniqueFunctionSpans: server.functionCensus.uniqueFunctionSpans,
      instructionCount: server.functionCensus.instructionCount,
      invalidInstructionCount:
        server.functionCensus.invalidInstructionCount,
      exactBoundaryFailures:
        server.functionCensus.exactBoundaryFailures,
      directCalls: server.functionCensus.directCalls,
      uniqueDirectTargets: server.functionCensus.uniqueDirectTargets,
    },
    {
      definedFunctions: 2992,
      textFunctions: 2990,
      initFunctions: 1,
      finiFunctions: 1,
      nonzeroFunctions: 2982,
      uniqueFunctionSpans: 2981,
      instructionCount: 301086,
      invalidInstructionCount: 0,
      exactBoundaryFailures: 0,
      directCalls: 19012,
      uniqueDirectTargets: 2725,
    },
  );
  assert.equal(
    sha256(server.functionCensus.uniqueDirectTargetHex.join('\n')),
    '0a66d3a5bd8c74b0e371804658db685f020f0b063e75cac89c06294f483e18cb',
  );
  assert.deepEqual(staticEvidence.hpRunSpeed.model.runs, [
    { start: 1, end: 10, pc: 50, npc: 30 },
    { start: 11, end: 20, pc: 70, npc: 50 },
    { start: 21, end: 30, pc: 84, npc: 70 },
    { start: 31, end: 40, pc: 100, npc: 83 },
    { start: 41, end: 100, pc: 100, npc: 100 },
  ]);
  assert.equal(staticEvidence.facts.animation.kfTempoConsumerFound, false);
  assert.equal(staticEvidence.facts.animation.playbackRateProven, false);
  assert.equal(staticEvidence.corrections.length, 16);
});

test('速度、重量、纯 VitHP、重写、动画、Space 与协议模型边界', () => {
  const postRows = baselineEvidence.staticEvidence.client.keymap.postRows;
  const hpModel = baselineEvidence.staticEvidence.hpRunSpeed.model;

  assert.deepEqual(
    modelClientSpawnUpdate({
      payloadSpeed: 0,
      payloadX: 1.5,
      payloadY: -2.25,
      payloadZ: 10,
    }),
    {
      rawSpeedWord: 0,
      defaultApplied: true,
      fieldWrites: { 'spawn+0xfc': 100 },
      coordinateScale: 20,
      coordinates: {
        'entity+0x0c': 30,
        'entity+0x10': -45,
        'entity+0x14': 200,
      },
      coordinateWriteOrder: [
        'entity+0x0c',
        'entity+0x10',
        'entity+0x14',
      ],
    },
  );
  assert.equal(
    modelClientSpawnUpdate({
      payloadSpeed: 120,
      payloadX: -0.5,
      payloadY: 0.25,
      payloadZ: 0,
    }).fieldWrites['spawn+0xfc'],
    120,
  );

  assert.equal(resolveKeydownAction(postRows, 0x20, 0).actionHex, '0x200b');
  assert.equal(resolveKeydownAction(postRows, 0x57, 0).name, 'Forward');
  assert.equal(resolveKeydownAction(postRows, 0x57, 1), null);
  assert.equal(resolveKeyupAction(postRows, 0x57, 0).actionHex, '0x4004');
  assert.equal(resolveKeyupAction(postRows, 0x20, 0), null);
  const stateBuffer = Buffer.alloc(16);
  assert.deepEqual(applyMappedKeyState(stateBuffer, 0x20, true), {
    skipped: false,
    byteIndex: 4,
    mask: 1,
  });
  assert.equal(applyMappedKeyState(stateBuffer, 0x14, true).skipped, true);
  assert.equal(applyMappedKeyState(stateBuffer, 0x5f, true).skipped, true);
  assert.deepEqual(
    modelSpaceInputState({
      map: postRows,
      events: [
        { type: 'keydown', key: 0x20, modifier: 0 },
        { type: 'keydown', key: 0x57, modifier: 1 },
        { type: 'keyup', key: 0x57, modifier: 0 },
      ],
    }).outcomes.map((entry) => entry.actionHex),
    ['0x200b', '0x0000', '0x4004'],
  );

  const slot = {
    cleared: true,
    type: 2,
    plus5b0: 1,
    f0: 0,
    plus5a0: 1,
  };
  const jumpSame = modelJumpFrameAndSendBoundary({
    pressed: 1,
    localId: 2,
    selectedId: 2,
    targetFlags: 0x10000,
    slot,
  });
  assert.equal(jumpSame.outcome, 'built-and-sent');
  assert.equal(jumpSame.gates.targetLookupSkipped, true);
  assert.equal(jumpSame.frameHex, EXACT_PACKET_HEX.jumpSelf);
  assert.equal(jumpSame.slotAfter.plus5a0After, 5);
  const jumpCross = modelJumpFrameAndSendBoundary({
    pressed: 1,
    localId: 2,
    selectedId: 3,
    targetFlags: 0x10000,
    slot,
  });
  assert.equal(jumpCross.outcome, 'rejected-target-flag');
  const jumpUninitialized = modelJumpFrameAndSendBoundary({
    pressed: 1,
    localId: 2,
    selectedId: 3,
    slot,
    transportPresent: false,
  });
  assert.equal(
    jumpUninitialized.outcome,
    'built-and-sent-with-uninitialized-timecode',
  );
  assert.equal(jumpUninitialized.frame, null);
  assert.deepEqual(jumpUninitialized.frameShape.uninitializedRanges, [
    { offset: 6, bytes: 2, field: 'timecode' },
  ]);
  assert.equal(
    modelJumpFrameAndSendBoundary({
      pressed: 0,
      localId: 2,
      selectedId: 3,
      slot,
    }).outcome,
    'rejected-not-pressed',
  );
  assert.equal(
    modelJumpFrameAndSendBoundary({
      pressed: 1,
      localId: 2,
      selectedId: 3,
      localFlags: 0x1,
      slot,
    }).outcome,
    'rejected-local-flags',
  );

  assert.deepEqual(
    computeHpSpeedInput({
      hpPercent: 5,
      classIndex: 0,
      table: hpModel,
    }),
    {
      rawClass: 0,
      clampedClass: 0,
      rawHpPercent: 5,
      index: 8,
      capacityDwords: 200,
      inBounds: true,
      value: 50,
      fault: null,
    },
  );
  assert.equal(
    computeHpSpeedInput({
      hpPercent: 100,
      classIndex: 10,
      table: hpModel,
    }).fault,
    'out-of-bounds-hp-run-speed-table',
  );
  assert.equal(computeWeightPenalty({ strength: 100, weight: 150 }).penalty, -50);
  assert.equal(computeWeightPenalty({ strength: 100, weight: 99 }).penalty, 0);
  assert.equal(computeWeightPenalty({ strength: 0, weight: 10 }).penalty, null);
  assert.equal(
    resolvePureVithpClassIndex({ normalizedType: 0x18, spawn30: 9 }),
    1,
  );
  assert.equal(
    modelSpawnCalPureVithpTable({
      classConstant: 12345,
      hpTableValue: 7,
      statsBonusValue: 11,
      normalizedType: 0x18,
      spawn30: 9,
    }).value,
    95,
  );
  const wrappedPure = modelSpawnCalPureVithpTable({
    classConstant: 10000,
    hpTableValue: 0x40000000,
    statsBonusValue: 4,
  });
  assert.equal(wrappedPure.productWrapped, true);
  assert.equal(wrappedPure.value, 0);
  assert.equal(deriveSpawnHpPercent({ currentHp: 50, maxPureHp: 200 }).hpPercent, 25);
  assert.equal(deriveSpawnHpPercent({ currentHp: 0, maxPureHp: 100 }).hpPercent, 1);
  assert.equal(deriveSpawnHpPercent({ currentHp: 310, maxPureHp: 300 }).hpPercent, 100);

  const pcBroadcast = modelSpawnChangeModspeed({
    spawnType: 2,
    spawnId: 2,
    context: { pcBase: 100, pcState: 7 },
    speedMod: 20,
    weightPenalty: -50,
    hpPercent: 5,
    oldRaw: 0,
    hpTable: hpModel,
  });
  assert.equal(pcBroadcast.outcome, 'pc-broadcast');
  assert.equal(pcBroadcast.rawAfter, 20);
  assert.equal(
    pcBroadcast.frame.toString('hex'),
    '8cb308005800341202001400',
  );
  assert.equal(
    modelSpawnChangeModspeed({
      spawnType: 2,
      spawnId: 2,
      context: { pcBase: 100 },
      speedMod: 200,
      hpPercent: 100,
      oldRaw: 0,
      hpTable: hpModel,
    }).rawStoredBeforeBroadcast,
    300,
  );
  assert.equal(
    modelSpawnChangeModspeed({
      spawnType: 2,
      spawnId: 2,
      context: { pcBase: 100 },
      speedMod: 200,
      hpPercent: 100,
      oldRaw: 0,
      hpTable: hpModel,
    }).clampedAfter,
    255,
  );
  const npcRewrite = modelSpawnChangeModspeed({
    spawnType: 0x18,
    spawnId: 9,
    context: { npcBase: 70, npcState: 9 },
    speedMod: 10,
    weightPenalty: -50,
    hpPercent: 100,
    oldRaw: 0,
    hpTable: hpModel,
  });
  assert.equal(npcRewrite.outcome, 'npc-recomputed');
  assert.equal(npcRewrite.weightPenalty, 0);
  assert.equal(npcRewrite.rawAfter, 80);
  assert.equal(npcRewrite.broadcast, false);
  assert.equal(
    modelSpawnChangeModspeed({
      spawnType: 0x16,
      context: { pcBase: 100 },
      hpPercent: 100,
      oldRaw: 0,
      hpTable: hpModel,
    }).outcome,
    'hp-table-out-of-bounds',
  );

  const animationZero = modelAnimationSpeedWrite({
    scaleWord: 0,
    modelRoot5cBefore: -9,
    model1118Before: 1,
    spawn14YBefore: 2,
  });
  assert.equal(animationZero.applied, false);
  assert.deepEqual(animationZero.writes, {});
  const animationRounded = modelAnimationSpeedWrite({
    scaleWord: 333,
    model1118Before: 1.1,
    modelRoot5cBefore: -9,
    spawn14YBefore: 0.25,
  });
  assert.equal(animationRounded.scale, 3.3299999237060547);
  assert.equal(animationRounded.model1118After, 3.6630001068115234);
  assert.equal(animationRounded.spawn14YAfter, 3.9130001068115234);
  assert.deepEqual(modelHierarchySelector(0), {
    rawSelectorWord: 0,
    selector: 0,
    target: 0x005a4e96,
    inJumpTable: true,
  });
  assert.equal(modelHierarchySelector(7 * 1024).target, 0x005a508f);

  assert.equal(modelWeightThresholdState({ weight: 99, strength: 100 }).state, 0);
  assert.equal(modelWeightThresholdState({ weight: 100, strength: 100 }).state, 1);
  assert.equal(modelWeightThresholdState({ weight: 200, strength: 100 }).state, 2);
  assert.deepEqual(
    modelWeightThresholdChange({
      direction: 'inc',
      oldWeight: 99,
      delta: 1,
      strength: 100,
    }).warnings,
    [0x84],
  );
  assert.deepEqual(
    modelWeightThresholdChange({
      direction: 'dec',
      oldWeight: 200,
      delta: -100,
      strength: 100,
    }).warnings,
    [],
  );
  assert.deepEqual(resolveSlotWeightLookupPlan(3), {
    slotTypeNo: 3,
    ownRecordLookup: 'get_slot_pointer',
    contentIdTableOffset: 0x742,
    contentIdSlotStrideBytes: 20,
  });
  assert.equal(resolveSlotWeightLookupPlan(6).contentIdTableOffset, 0x5c6);
  assert.equal(resolveSlotWeightLookupPlan(8).contentIdTableOffset, 0x68a);
  assert.equal(
    computeSlotWeight({ occupied: false, slotTypeNo: 3 }).value,
    -1,
  );
  const filledSlot = computeSlotWeight({
    occupied: true,
    slotTypeNo: 3,
    ownCount: 10,
    ownDefinition: {
      weightAt34: 5,
      contentModeAt26: 2,
      contentCountAt8c: 2,
      discountAt8d: 40,
    },
    contentItems: [
      { present: true, count: 2, weightAt34: 3 },
      { present: true, count: 1, weightAt34: 8 },
      { present: true, count: 99, weightAt34: 99 },
    ],
  });
  assert.equal(filledSlot.value, 58.400001525878906);
  assert.equal(filledSlot.scannedContents, 2);
  assert.equal(
    modelFixedStatueRewrite({
      mobRunSpeed: 120,
      positionTypeRaw: 0,
      announce: true,
      announceBaseSpeed: 120,
      speedModifier: 15,
      weightPenalty: -50,
      hpDelta: -10,
    }).subtractionErasedByAnnounce,
    true,
  );

  assert.deepEqual(computeServerTimecode({ seconds: 123, microseconds: 123456 }), {
    secondsModulo600: 123,
    usecTicks: 12,
    raw: 12312,
    lowU16: 0x3018,
  });
  assert.equal(
    computeServerTimecode({ seconds: -1, microseconds: 120000 }).lowU16,
    65448,
  );
  assert.equal(
    buildSpawnSpeedFrame({
      spawnId: 2,
      speed: 100,
      timecode: 0x1234,
    }).toString('hex'),
    EXACT_PACKET_HEX.changeSpawnSpeed,
  );
  assert.equal(
    buildPlayerItemsWeightFrame({
      weight: 123.5,
      state: 2,
      padding: [0x0a, 0x0b, 0x0c],
      timecode: 0x1234,
    }).toString('hex'),
    EXACT_PACKET_HEX.playerItemsWeight,
  );
  assert.equal(
    buildJumpEmoteFrame({
      localId: 2,
      selectedId: 3,
      timecode: 0x1234,
    }).toString('hex'),
    EXACT_PACKET_HEX.jumpCrossTarget,
  );
  const parsedSpeed = parseCommonFrame(
    Buffer.from(EXACT_PACKET_HEX.changeSpawnSpeed, 'hex'),
  );
  assert.equal(parsedSpeed.opcodeHex, '0x0058');
  assert.equal(parsedSpeed.payloadHex, '02006400');
  assert.throws(
    () => parseCommonFrame(Buffer.alloc(7)),
    /at least 8 bytes/u,
  );

  const socketPlain = Buffer.from(
    Array.from({ length: 516 }, (_, index) => (index * 7 + 1) & 0xff),
  );
  const socketMask = Buffer.from([0xaa, 0x55, 0x13]);
  const socketSuccess = baselineEvidence.modelEvidence.protocolFixtures.socket.success;
  assert.equal(socketSuccess.sleepCount, 1);
  assert.equal(socketSuccess.wouldBlock, false);
  assert.equal(socketSuccess.enqueued, false);
  assert.equal(socketSuccess.sendBufferHex.length, 516 * 2);
  assert.equal(
    socketSuccess.sendBufferHex.slice(512 * 2),
    socketPlain.subarray(512).toString('hex'),
  );
  const socketWouldBlock = baselineEvidence.modelEvidence.protocolFixtures.socket.wouldBlock;
  assert.equal(socketWouldBlock.enqueued, true);
  assert.equal(socketWouldBlock.bufferRestored, true);
  assert.equal(socketWouldBlock.restoredPrefixBytes, 16);
  assert.equal(socketWouldBlock.sleepCount, 2);
  assert.equal(socketWouldBlock.retryPlainHex, socketPlain.subarray(0, 16).toString('hex'));
  assert.equal(
    baselineEvidence.modelEvidence.protocolFixtures.socket.waitBypass.sleepCount,
    0,
  );
  assert.equal(
    baselineEvidence.modelEvidence.protocolFixtures.socket.full.enqueued,
    false,
  );
  assert.deepEqual(
    baselineEvidence.modelEvidence.protocolFixtures.queue.wrap,
    {
      returnValue: 0,
      index: 0,
      writeIndex: 0,
      readIndex: 2,
      full: 0,
      wrapped: true,
      fullReached: false,
      droppedOldest: false,
      capacitySlots: 150000,
      before: { writeIndex: 149999, readIndex: 2, full: 0 },
      after: { writeIndex: 0, readIndex: 2, full: 0 },
      nullLog: false,
    },
  );
  assert.equal(
    baselineEvidence.modelEvidence.protocolFixtures.queue.reachRead.full,
    1,
  );
  assert.equal(
    baselineEvidence.modelEvidence.protocolFixtures.queue.wasFull.droppedOldest,
    true,
  );
  assert.equal(
    baselineEvidence.modelEvidence.protocolFixtures.queue.null.returnValue,
    -1,
  );
});

test('九文件 exact-set 双写稳定、canonical JSON 与 manifest 自排除', () => {
  assert.equal(
    baselineWritten.status,
    'written-double-write-readback-verified',
  );
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 9);
  assert.deepEqual(
    fs.readdirSync(baselineOutputDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    Object.keys(baselineWritten.filePins).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );

  const parsed = {};
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    const text = buffer.toString('utf8');
    assert.equal(text.includes('\r'), false, name);
    assert.equal(text.endsWith('\n'), true, name);
    parsed[name] = JSON.parse(text);
    assert.equal(stableJson(parsed[name]), text, name);
    const pin = baselineWritten.filePins[name];
    assert.equal(pin.bytes, buffer.length, name);
    assert.equal(pin.sha256, sha256(buffer), name);
  }

  const manifest = parsed[MANIFEST_NAME];
  assert.equal(manifest.schema, DOCUMENT_SCHEMAS.manifest);
  assert.equal(manifest.workItem, WORK_ITEM);
  assert.equal(manifest.issue, ISSUE);
  assert.equal(manifest.round, ROUND_INDEX);
  assert.equal(manifest.date, ROUND_DATE);
  assert.equal(manifest.generatedAt, FIXED_TIMESTAMP);
  assert.equal(manifest.status, STATUS);
  assert.equal(manifest.staticOnly, true);
  assert.equal(manifest.runtimeClaim, false);
  assert.equal(manifest.selfExcluded, MANIFEST_NAME);
  assert.equal(Object.hasOwn(manifest, 'manifestSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'selfSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'manifestHash'), false);
  assert.deepEqual(manifest.expectedFiles, ARTIFACT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, MANIFEST_NAME), false);
  assert.deepEqual(manifest.evidenceSummary, {
    anchors: 61,
    assertionsFailed: 0,
    assertionsPassed: 243,
    assertionsTotal: 243,
    clientAnchors: 29,
    clientCalls: 17,
    clientSpans: 21,
    directCalls: 50,
    exactPacketFixtures: 4,
    inputs: 20,
    modelAssertions: 26,
    residualsOpen: 10,
    residualsTotal: 10,
    serverAnchors: 32,
    serverCalls: 33,
    serverSpans: 32,
    spans: 53,
    staticAssertions: 217,
    uniqueAssertionIds: 243,
  });
  assert.equal(manifest.inputs.count, 20);
  assert.equal(manifest.inputs.exactIdentities.length, 20);
  assert.deepEqual(
    manifest.inputs.exactIdentities[0],
    {
      id: 'client',
      role: 'canonical-client-pe32',
      logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
      bytes: 4_337_664,
      lines: 19_324,
      sha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    },
  );
  assert.deepEqual(manifest.deliverables, {
    report: { logicalPath: REPORT_RELATIVE, outputSetMember: false },
    script: { logicalPath: SCRIPT_RELATIVE, outputSetMember: false },
    test: { logicalPath: TEST_RELATIVE, outputSetMember: false },
  });
  assert.deepEqual(manifest.readbackContract, {
    deterministic: true,
    fixedTimestamp: FIXED_TIMESTAMP,
    canonicalJsonKeys: 'recursive-ascending',
    jsonIndent: 2,
    trailingLf: true,
    exactSet: ARTIFACT_NAMES,
    manifestIncludesSelfHash: false,
    manifestsOnlyContentFiles: true,
    sameRunDoubleWrite: true,
    readbackPasses: 2,
    liveByteReadback: true,
    rejectsExtraEntries: true,
    rejectsMissingEntries: true,
    rejectsDirectoriesAndNonRegularEntries: true,
    rejectsSymlinksAndJunctions: true,
  });
  assert.deepEqual(manifest.readonlyBoundary, READONLY_BOUNDARY);

  const scriptBuffer = fs.readFileSync(scriptPath);
  assert.deepEqual(manifest.script, {
    path: SCRIPT_RELATIVE,
    bytes: scriptBuffer.length,
    lines: scriptBuffer.toString('utf8').split('\n').length - 1,
    sha256: sha256(scriptBuffer),
  });
  for (const name of CONTENT_ARTIFACT_NAMES) {
    const output = manifest.outputs[name];
    assert.equal(output.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    assert.equal(output.bytes, baselineWritten.filePins[name].bytes);
    assert.equal(output.lines, baselineWritten.filePins[name].lines);
    assert.equal(output.sha256, baselineWritten.filePins[name].sha256);
  }
  const manifestHash = sha256(Buffer.from(stableJson(manifest), 'utf8'));
  for (const name of CONTENT_ARTIFACT_NAMES) {
    assert.equal(
      fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8')
        .includes(manifestHash),
      false,
      name,
    );
  }

  assert.equal(
    parsed['source-identity.json'].schema,
    DOCUMENT_SCHEMAS.sourceIdentity,
  );
  assert.equal(parsed['source-identity.json'].dependencies.length, 20);
  assert.equal(parsed['source-identity.json'].spans.server.length, 32);
  assert.equal(parsed['source-identity.json'].spans.client.length, 21);
  assert.equal(parsed['source-identity.json'].anchors.client.length, 29);
  assert.equal(parsed['source-identity.json'].calls.server.length, 33);
  assert.equal(
    parsed['source-identity.json'].server.elf.hpTableLayout.elfFileOffset,
    -1,
  );
  assert.equal(
    parsed['speed-contract-and-fixtures.json'].clientSpawnUpdate.span.size,
    2062,
  );
  assert.equal(
    parsed['speed-contract-and-fixtures.json'].clientSpawnUpdate.fixtures.length,
    2,
  );
  assert.equal(
    parsed['animation-rate-boundary.json'].boundary.playbackRateProven,
    false,
  );
  assert.equal(
    parsed['space-input-state-machine.json'].exactJumpFrameHex.jumpSelf,
    EXACT_PACKET_HEX.jumpSelf,
  );
  assert.equal(
    parsed['protocol-send-boundary.json'].calls.server.length,
    15,
  );
  assert.ok(
    parsed['protocol-send-boundary.json'].calls.server.every(
      (entry) => entry.matched === true,
    ),
  );
  assert.equal(
    parsed['call-graph-and-cadence.json'].cadence.rewriteCallCount,
    13,
  );
  assert.deepEqual(
    parsed['call-graph-and-cadence.json'].residualIds,
    ['E152-R03', 'E152-R04', 'E152-R06', 'E152-R08'],
  );
  assert.equal(parsed['residual-acceptance-matrix.json'].allOpen, true);
  assert.equal(parsed['residual-acceptance-matrix.json'].counts.total, 10);
  assert.equal(parsed['residual-acceptance-matrix.json'].counts.open, 10);
  assert.equal(parsed['residual-acceptance-matrix.json'].counts.closed, 0);
  assert.equal(
    parsed['residual-acceptance-matrix.json'].acceptanceMatrix.length,
    10,
  );
  assert.equal(parsed['evidence.json'].verification.assertionsCount, 243);
  assert.equal(parsed['evidence.json'].verification.assertions.length, 243);
  assert.equal(
    parsed['evidence.json'].binaryEvidence.spans.server.length,
    32,
  );
  assert.equal(
    parsed['evidence.json'].binaryEvidence.spans.client.length,
    21,
  );

  const verified = verifyE152OutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 9);
  assert.equal(verified.verification.assertions, 243);
  assert.equal(verified.verification.failedAssertions, 0);
  assert.deepEqual(
    directoryHashes(baselineOutputDirectory),
    Object.fromEntries(
      Object.entries(baselineWritten.filePins).map(([name, pin]) => [
        name,
        pin.sha256,
      ]),
    ),
  );
});

test('输出目录门禁拒绝缺失、额外、目录、根/叶 junction、文件根与篡改', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  assert.throws(
    () => verifyE152OutputArtifacts({
      outputDirectory: missingDirectory,
    }),
    /output directory is missing/u,
  );

  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyE152OutputArtifacts({ outputDirectory: fileRoot }),
    /output path is not a directory/u,
  );

  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'source-identity.json'));
  assert.throws(
    () => verifyE152OutputArtifacts({ outputDirectory: missing }),
    /missing output entries: source-identity\.json/u,
  );

  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE152OutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );

  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residual-acceptance-matrix.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residual-acceptance-matrix.json'));
  assert.throws(
    () => verifyE152OutputArtifacts({ outputDirectory: directoryEntry }),
    /non-regular output entries: residual-acceptance-matrix\.json/u,
  );

  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifyE152OutputArtifacts({ outputDirectory: linkedRoot }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }

  const linkedLeaf = path.join(temporaryRoot, 'output-linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeaf);
  const leafPath = path.join(linkedLeaf, 'call-graph-and-cadence.json');
  fs.unlinkSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'output-leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    assert.throws(
      () => verifyE152OutputArtifacts({ outputDirectory: linkedLeaf }),
      /non-regular output entries: call-graph-and-cadence\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }

  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(
    path.join(tamperedContent, 'protocol-send-boundary.json'),
    '\n',
  );
  assert.throws(
    () => verifyE152OutputArtifacts({
      outputDirectory: tamperedContent,
    }),
    /protocol-send-boundary\.json byte mismatch/u,
  );

  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, MANIFEST_NAME), '\n');
  assert.throws(
    () => verifyE152OutputArtifacts({ outputDirectory: tamperedManifest }),
    /manifest\.json byte mismatch/u,
  );

  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeE152Artifacts({ outputDirectory: writeExtra }),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);
});

test('无参/--verify 读取 exact output 且不改写任何输入或输出', async () => {
  const beforeInputs = inputHashes();
  const beforeOutputs = directoryHashes(baselineOutputDirectory);

  const defaultStdout = [];
  const defaultStderr = [];
  const defaultResult = await runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => defaultStdout.push(value),
    stderr: (value) => defaultStderr.push(value),
  });
  assert.equal(defaultResult.mode, 'verify');
  assert.equal(defaultResult.exitCode, 0);
  assert.equal(defaultResult.noArg, true);
  assert.equal(defaultResult.status, 'verified');
  assert.equal(defaultResult.exactFileCount, 9);
  assert.equal(defaultResult.verification.assertions, 243);
  assert.equal(defaultResult.verification.staticAssertions, 217);
  assert.equal(defaultResult.verification.modelAssertions, 26);
  assert.equal(defaultResult.verification.failedAssertions, 0);
  assert.deepEqual(defaultStderr, []);
  assert.equal(JSON.parse(defaultStdout.join('')).noArg, true);

  const verifyStdout = [];
  const verifyStderr = [];
  const verifyResult = await runCli(['--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => verifyStdout.push(value),
    stderr: (value) => verifyStderr.push(value),
  });
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.noArg, false);
  assert.equal(verifyResult.status, 'verified');
  assert.deepEqual(verifyStderr, []);
  assert.equal(JSON.parse(verifyStdout.join('')).noArg, false);

  assert.deepEqual(inputHashes(), beforeInputs);
  assert.deepEqual(directoryHashes(baselineOutputDirectory), beforeOutputs);
  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'liveCapture',
    'networkAccess',
    'sshAccess',
    'dbAccess',
    'vmOrGuiInvocation',
    'serviceStartStop',
    'injectionOrCapture',
    'originalCodeExecution',
    'productCodeModified',
    'sharedRoutesModified',
    'sharedScorecardModified',
    'originalAssetsModified',
    'gitMutated',
    'githubMutated',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
  assert.equal(READONLY_BOUNDARY.syntheticModelExecution, true);
});

test('CLI 参数、帮助、错误通道、direct-execution 与环境变量覆盖', async () => {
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
  assert.throws(
    () => parseCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /--verify cannot be combined with --write/u,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /--help cannot be combined/u,
  );
  assert.throws(
    () => parseCliArgs(['--verify', '--verify']),
    /duplicate argument: --verify/u,
  );

  const helpOutput = [];
  const helpErrors = [];
  const absentDirectory = path.join(temporaryRoot, 'help-must-not-touch');
  const help = await runCli(['--help'], {
    outputDirectory: absentDirectory,
    stdout: (value) => helpOutput.push(value),
    stderr: (value) => helpErrors.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(helpErrors, []);
  const helpText = helpOutput.join('');
  assert.match(helpText, /--verify/u);
  assert.match(helpText, /--write/u);
  assert.match(helpText, /No arguments/u);
  assert.match(helpText, /GAYAX_E152_OUTPUT_DIR/u);
  assert.match(helpText, /GAYAX_E152_SERVER_ROOT/u);
  assert.equal(fs.existsSync(absentDirectory), false);

  const errorStdout = [];
  const errorStderr = [];
  const badArgs = await runCli(['--write', '--verify'], {
    outputDirectory: baselineOutputDirectory,
    stdout: (value) => errorStdout.push(value),
    stderr: (value) => errorStderr.push(value),
  });
  assert.equal(badArgs.mode, 'error');
  assert.equal(badArgs.exitCode, 1);
  assert.deepEqual(errorStdout, []);
  assert.deepEqual(errorStderr, ['--verify cannot be combined with --write\n']);

  const missingOutput = await runCli(['--verify'], {
    outputDirectory: absentDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(missingOutput.mode, 'error');
  assert.equal(missingOutput.exitCode, 1);
  assert.match(missingOutput.error, /output directory is missing/u);

  const cliWriteDirectory = path.join(temporaryRoot, 'cli-write');
  const cliWriteStdout = [];
  const cliWriteStderr = [];
  const cliWrite = await runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: (value) => cliWriteStdout.push(value),
    stderr: (value) => cliWriteStderr.push(value),
  });
  assert.equal(cliWrite.mode, 'write');
  assert.equal(cliWrite.exitCode, 0);
  assert.equal(cliWrite.noArg, false);
  assert.equal(cliWrite.status, 'written-double-write-readback-verified');
  assert.equal(cliWrite.doubleWriteStable, true);
  assert.equal(cliWrite.readbackPasses, 2);
  assert.equal(cliWrite.exactFileCount, 9);
  assert.deepEqual(cliWriteStderr, []);
  assert.equal(JSON.parse(cliWriteStdout.join('')).mode, 'write');
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );

  const directHelp = spawnSync(process.execPath, [scriptPath, '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directHelp.status, 0);
  assert.equal(directHelp.stderr, '');
  assert.match(directHelp.stdout, /Usage: node/u);

  const directError = spawnSync(process.execPath, [scriptPath, '--unknown'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(directError.status, 1);
  assert.equal(directError.stdout, '');
  assert.match(directError.stderr, /unknown or positional argument/u);

  const envOutput = path.join(temporaryRoot, 'env-output');
  const envServerRoot = path.join(temporaryRoot, 'env-server-root');
  fs.mkdirSync(envServerRoot);
  for (const spec of INPUT_SPECS.filter((entry) => entry.external)) {
    fs.copyFileSync(
      resolveInputFile(spec),
      path.join(envServerRoot, spec.serverBasename),
    );
  }
  await withAsyncEnvironment(
    {
      GAYAX_E152_OUTPUT_DIR: envOutput,
      GAYAX_E152_SERVER_ROOT: envServerRoot,
    },
    async () => {
      assert.equal(defaultOutputDirectory(), path.resolve(envOutput));
      assert.equal(defaultServerRoot(), path.resolve(envServerRoot));
      const envWrite = await runCli(['--write'], {
        stdout: () => {},
        stderr: () => {},
      });
      assert.equal(envWrite.mode, 'write');
      assert.equal(envWrite.exitCode, 0);
      assert.equal(envWrite.outputDirectory, path.resolve(envOutput));
      assert.equal(envWrite.exactFileCount, 9);
      assert.equal(envWrite.verification.assertions, 243);
      const envVerify = await runCli([], {
        stdout: () => {},
        stderr: () => {},
      });
      assert.equal(envVerify.mode, 'verify');
      assert.equal(envVerify.exitCode, 0);
      assert.equal(envVerify.noArg, true);
      assert.equal(envVerify.status, 'verified');
    },
  );
  assert.equal(fs.existsSync(absentDirectory), false);

  const envDirect = spawnSync(process.execPath, [scriptPath, '--verify'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E152_OUTPUT_DIR: envOutput,
      GAYAX_E152_SERVER_ROOT: envServerRoot,
    },
  });
  assert.equal(envDirect.status, 0);
  assert.equal(envDirect.stderr, '');
  const envDirectResult = JSON.parse(envDirect.stdout);
  assert.equal(envDirectResult.mode, 'verify');
  assert.equal(envDirectResult.noArg, false);
  assert.equal(envDirectResult.exactFileCount, 9);
});

test('静态只读实现边界：仅 Node builtins、无动态加载与唯一写入点', () => {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const imports = [...scriptText.matchAll(/^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu)]
    .map((match) => match[1]);
  assert.deepEqual(imports.sort(), [
    'node:crypto',
    'node:fs',
    'node:path',
    'node:url',
    'node:util',
  ]);
  assert.doesNotMatch(scriptText, /import\s*\(/u);
  assert.doesNotMatch(scriptText, /createRequire\s*\(/u);
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(scriptText, /from\s+['"]node:child_process['"]/u);
  assert.doesNotMatch(
    scriptText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );
  assert.equal((scriptText.match(/fs\.writeFileSync/gu) ?? []).length, 1);
  assert.equal((scriptText.match(/fs\.mkdirSync/gu) ?? []).length, 1);
  assert.doesNotMatch(
    scriptText,
    /fs\.(?:rmSync|unlinkSync|renameSync|copyFileSync)/u,
  );
  assert.match(scriptText, /function isDirectExecution\(\)/u);
  assert.match(scriptText, /realpathSync\.native\(scriptPath\)/u);
  assert.match(scriptText, /GAYAX_E152_OUTPUT_DIR/u);
  assert.match(scriptText, /GAYAX_E152_SERVER_ROOT/u);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.equal(testText.includes('\r'), false);
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );

  const recorder = createRecorder();
  const staticEvidence = verifySourceStaticEvidence(recorder);
  const staticSummary = recorder.summary();
  assert.equal(staticSummary.total, 217);
  assert.equal(staticSummary.passed, 217);
  assert.equal(staticSummary.failed, 0);
  const modelEvidence = verifyE152Models(recorder, { staticEvidence });
  const totalSummary = recorder.summary();
  assert.equal(totalSummary.total, 243);
  assert.equal(totalSummary.passed, 243);
  assert.equal(totalSummary.failed, 0);
  assert.equal(totalSummary.uniqueIds, 243);
  assert.equal(modelEvidence.clientSpawnUpdateFixtures.length, 2);
  assert.deepEqual(
    Object.keys(modelEvidence.protocolFixtures.exactHex).sort(),
    [
      'changeSpawnSpeed',
      'jumpCrossTarget',
      'jumpSelf',
      'playerItemsWeight',
    ],
  );
});
