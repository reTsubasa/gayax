import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  BYTE_ANCHORS,
  CONSTANT_SPECS,
  CONTENT_ARTIFACT_NAMES,
  DIRECT_CALL_EDGES,
  Elf32Image,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  GROUP3C_CENSUS_SPEC,
  INBOUND_CALL_SPECS,
  INPUT_SPECS,
  ISSUE,
  OUTPUT_DIRECTORY_RELATIVE,
  PATHFINDING_MODEL_CONSTANTS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  ROUND_DATE,
  ROUND_INDEX,
  SCRIPT_RELATIVE,
  SECTION_SPECS,
  STATUS,
  TEST_RELATIVE,
  WORK_ITEM,
  assertAllAssertionsPassed,
  countLines,
  decodeInstruction,
  filePin,
  modelEventEffectGroup3c,
  modelGetPath,
  modelGetPathOnRail,
  modelMakeSpawngroupRespawn,
  modelOptimizeSpawnPath,
  modelPathKillSpawn,
  modelPathQueue,
  modelPatrolStep,
  modelPrevPatrolWait,
  modelRepopCheck,
  modelSpawnGetNewGoalPoint,
  modelTmapPreflight,
  modelExpectations,
  parseCliArgs,
  planPathQueueDrain,
  runCli,
  runE161Models,
  sha256,
  stableJson,
  verifyMobRailPathPatrolEvidence,
  verifyMobRailPathPatrolOutputArtifacts,
  writeMobRailPathPatrolArtifacts,
} from '../scripts/verify-e161-mob-rail-path-patrol-residuals.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e161-mob-rail-path-patrol-residuals.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'e161-mob-rail-path-patrol-residuals.test.js',
);

const expectedAreas = Object.freeze({
  dependency: 12,
  'elf.anchor': 53,
  'elf.call': 117,
  'elf.constant': 5,
  'elf.decode': 35,
  'elf.dynamic-symbol': 4,
  'elf.group3c-census': 8,
  'elf.header': 5,
  'elf.inbound': 17,
  'elf.program-header': 3,
  'elf.section': 10,
  'elf.span': 35,
  'elf.symbol': 6,
  'model.getpath': 9,
  'model.groupLifecycle': 14,
  'model.optimize': 6,
  'model.patrol': 12,
  'model.queue': 3,
  'model.rail': 9,
  'model.tmapKill': 4,
  'model.worker': 13,
});

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function copyBaseline(target) {
  fs.cpSync(baselineOutputDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineEvidence;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e161-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyMobRailPathPatrolEvidence();
  baselineWritten = writeMobRailPathPatrolArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E161 固定身份、11 输入与 310+70=380 断言 census', () => {
  assert.equal(WORK_ITEM, 'E161');
  assert.equal(ISSUE, '#146');
  assert.equal(ROUND_INDEX, 137);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e161-mob-rail-path-patrol-residuals',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e161-mob-rail-path-patrol-residuals.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e161-mob-rail-path-patrol-residuals.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-137-RR-11-E161-怪物rail寻路越界清理与巡逻重生所有权静态闭环.md',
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
  assert.equal(INPUT_SPECS.length, 11);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), [
    'zoned',
    'e104_script',
    'e104_evidence',
    'e104_contract',
    'e104_residuals',
    'e104_report',
    'e154_script',
    'e154_report',
    'e110_script',
    'e110_report',
    'patrol_nodes',
  ]);
  assert.equal(FUNCTION_SPECS.length, 35);
  assert.equal(SECTION_SPECS.length, 10);
  assert.equal(CONSTANT_SPECS.length, 5);
  assert.equal(BYTE_ANCHORS.length, 53);
  assert.equal(DIRECT_CALL_EDGES.length, 117);
  assert.equal(INBOUND_CALL_SPECS.length, 17);
  assert.equal(RESIDUALS.length, 8);
  assert.equal(READONLY_BOUNDARY.sourceBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.networkUsed, false);
  assert.equal(READONLY_BOUNDARY.productCodeModified, false);

  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.verification.staticAssertions, 310);
  assert.equal(baselineEvidence.verification.modelAssertions, 70);
  assert.equal(baselineEvidence.verification.assertionsCount, 380);
  assert.equal(baselineEvidence.verification.passedAssertions, 380);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 380);
  assert.deepEqual(baselineEvidence.verification.failedAssertionIds, []);
  assert.deepEqual(baselineEvidence.verification.areas, expectedAreas);
  assert.equal(
    new Set(baselineEvidence.verification.assertions.map((entry) => entry.id)).size,
    380,
  );
  assert.ok(
    baselineEvidence.verification.assertions.every((entry) => entry.pass === true),
  );
  assert.equal(assertAllAssertionsPassed(baselineEvidence.verification.assertions), true);

  assert.equal(baselineWritten.mode, 'write');
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.deepEqual(baselineWritten.exactFiles, [...ARTIFACT_NAMES]);
});

test('E161 输入身份与冻结 pin 全部精确匹配', () => {
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.id)).size, INPUT_SPECS.length);
  assert.equal(
    new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size,
    INPUT_SPECS.length,
  );
  for (const spec of INPUT_SPECS) {
    const absolute =
      spec.absolutePath
      ?? path.join(repoRoot, ...spec.logicalPath.split('/'));
    const buffer = fs.readFileSync(absolute);
    assert.equal(buffer.length, spec.bytes, spec.id);
    assert.equal(countLines(buffer), spec.lines, spec.id);
    assert.equal(sha256(buffer), spec.sha256, spec.id);
    const observed = baselineEvidence.inputs.find((entry) => entry.id === spec.id);
    assert.deepEqual(observed, {
      id: spec.id,
      role: spec.role,
      logicalPath: spec.logicalPath,
      bytes: spec.bytes,
      lines: spec.lines,
      sha256: spec.sha256,
    });
  }
  assert.equal(TEST_RELATIVE.endsWith(path.basename(testPath)), true);
});

test('E161 ELF 头、段、节、符号、常量与字节锚点闭环', () => {
  const staticEvidence = baselineEvidence.staticEvidence;
  assert.deepEqual(staticEvidence.elfHeader, {
    type: 2,
    machine: 3,
    entry: '0x0804a250',
    programHeaderCount: 6,
    sectionHeaderCount: 29,
    sectionHeaderStringIndex: 26,
    symbolCount: 3862,
  });
  assert.equal(staticEvidence.programHeaders.filter((header) => header.type === 1).length, 2);
  assert.equal(staticEvidence.sections.length, 10);
  assert.deepEqual(
    staticEvidence.sections.map((section) => section.name),
    ['.text', '.rodata', '.data', '.dynamic', '.dynsym', '.dynstr', '.symtab', '.strtab', '.got', '.plt'],
  );
  assert.equal(staticEvidence.symbols.total, 3862);
  assert.equal(staticEvidence.symbols.textFunctions, 2982);
  assert.equal(staticEvidence.symbols.decodedTextFunctions, 2982);
  assert.equal(staticEvidence.symbols.instructions, 301102);
  assert.equal(staticEvidence.symbols.decodeErrors.length, 0);
  assert.equal(staticEvidence.spans.length, 35);
  assert.equal(staticEvidence.constants.length, 5);
  assert.equal(staticEvidence.anchors.length, 53);
  assert.equal(staticEvidence.dynamicSymbols.entries, 147);
  assert.equal(staticEvidence.dynamicSymbols.names.length, 146);
  assert.equal(staticEvidence.dynamicSymbols.pthreadCreatePresent, false);
  assert.deepEqual(
    staticEvidence.dynamicSymbols.requiredImports,
    [
      { name: 'usleep', present: true },
      { name: 'pthread_mutex_lock', present: true },
      { name: 'pthread_mutex_unlock', present: true },
      { name: 'pthread_mutex_destroy', present: true },
    ],
  );
  for (const constant of staticEvidence.constants) {
    const spec = CONSTANT_SPECS.find((entry) => entry.id === constant.id);
    assert.equal(constant.bytesHex, spec.bytesHex);
    assert.equal(constant.value, spec.value);
  }
  for (const anchor of staticEvidence.anchors) {
    assert.equal(anchor.bytesHex, anchor.expectedBytesHex, anchor.id);
  }
  assert.ok(staticEvidence.spans.every((span) => span.spanSha256 === span.expectedSpanSha256));
  assert.ok(staticEvidence.spans.every((span) => span.decodeError === null));
  assert.ok(staticEvidence.spans.every((span) => span.instructionCount > 0));
});

test('E161 直接调用、精确入边与 path_thread 无静态启动者', () => {
  const staticEvidence = baselineEvidence.staticEvidence;
  assert.equal(staticEvidence.calls.length, 117);
  assert.ok(staticEvidence.calls.every((call) => call.pass === true));
  assert.equal(staticEvidence.inboundCalls.length, 17);
  assert.ok(
    staticEvidence.inboundCalls.every((entry) =>
      JSON.stringify(entry.actual) === JSON.stringify(entry.expected),
    ),
  );
  const inbound = Object.fromEntries(
    staticEvidence.inboundCalls.map((entry) => [entry.target, entry.actual]),
  );
  assert.deepEqual(inbound.path_singlequeue_function, [
    { source: 'perform_pathfinding', site: '0x081277b1' },
  ]);
  assert.deepEqual(inbound.path_thread_function, []);
  assert.deepEqual(inbound.init_path_queue, []);
  assert.deepEqual(inbound.is_path_queue_empty, []);
  assert.deepEqual(inbound.get_path_on_rail, [
    { source: 'get_path', site: '0x0812706d' },
    { source: 'path_singlequeue_function', site: '0x0812724b' },
    { source: 'path_thread_function', site: '0x0812743f' },
  ]);
  assert.deepEqual(inbound.heartbeat, [
    { source: 'game_loop', site: '0x0805f8f4' },
    { source: 'old_game_loop', site: '0x0805fc77' },
    { source: 'old_game_loop', site: '0x0806038c' },
  ]);
  assert.equal(staticEvidence.mutexDestroyCalls.length, 3);
  assert.deepEqual(
    staticEvidence.mutexDestroyCalls.map((call) => call.site).sort(),
    ['0x08063916', '0x08063926', '0x08063936'],
  );
  assert.ok(
    staticEvidence.mutexDestroyCalls.every((call) => call.source === 'free_all_objects'),
  );
});

test('E161 group+0x3c 全 text census 与四命中所有权', () => {
  const census = baselineEvidence.staticEvidence.group3cCensus;
  assert.equal(census.allHits.length, 234);
  assert.equal(new Set(census.allHits.map((hit) => hit.va)).size, 234);
  assert.equal(census.groupHits.length, 4);
  assert.deepEqual(census.groupHits, GROUP3C_CENSUS_SPEC.groupHits);
  assert.equal(census.otherHitCount, 230);
  assert.equal(census.otherFunctionCount, 117);
  assert.equal(census.orderedHash, GROUP3C_CENSUS_SPEC.orderedHash);
  assert.equal(census.otherHash, GROUP3C_CENSUS_SPEC.otherHash);
  assert.deepEqual(
    census.groupHits.map((hit) => hit.function),
    [
      'read_spawngroup_table',
      'tick_spawngroup_repop_check',
      'interpret_and_execute_eventeffect',
      'interpret_and_execute_eventeffect',
    ],
  );
});

test('E161 纯 Node x86 解码器支持 8/16-bit operand 与 ModRM 位移', () => {
  const movIndexed = Buffer.from('c744103c00000000', 'hex');
  const decoded = decodeInstruction(movIndexed, 0x0804_8000);
  assert.equal(decoded.mnemonic, 'mov');
  assert.equal(decoded.size, 8);
  assert.equal(decoded.memory.displacement, 0x3c);
  assert.equal(decoded.memory.base, 'eax');
  assert.equal(decoded.memory.index, 'edx');
  assert.deepEqual(decoded.operands, ['[eax+edx+0x0000003c]', '0x00000000']);

  const movWordIndexed = Buffer.from('66c780480b00000000', 'hex');
  const wordDecoded = decodeInstruction(movWordIndexed, 0x0804_8000);
  assert.equal(wordDecoded.size, 9);
  assert.equal(wordDecoded.memory.displacement, 0xb48);
  assert.equal(wordDecoded.immediate, 0);
  assert.deepEqual(wordDecoded.operands, ['[eax+0x00000b48]', '0x0000']);

  const movUnsignedByte = decodeInstruction(
    Buffer.from('c6804d0b000001', 'hex'),
    0x0804_8000,
  );
  assert.equal(movUnsignedByte.size, 7);
  assert.equal(movUnsignedByte.memory.displacement, 0xb4d);
  assert.equal(movUnsignedByte.operands[1], '0x01');

  const movWordImmediate = decodeInstruction(
    Buffer.from('66b83412', 'hex'),
    0x0804_8000,
  );
  assert.equal(movWordImmediate.size, 4);
  assert.deepEqual(movWordImmediate.operands, ['ax', '0x1234']);

  assert.throws(
    () => decodeInstruction(Buffer.from([0xd6]), 0x0804_8000),
    /unsupported opcode 0xd6/,
  );
  assert.throws(
    () => decodeInstruction(Buffer.from([0xe8, 0x00, 0x00]), 0x0804_8000),
    RangeError,
  );
});

test('E161 确定性模型覆盖全部 70 条 fixture 与关键分支', () => {
  const models = runE161Models();
  const expectations = modelExpectations(models);
  assert.equal(expectations.length, 70);
  assert.deepEqual(
    expectations.filter((entry) => entry[1] !== true).map((entry) => entry[0]),
    [],
  );

  assert.deepEqual(
    modelOptimizeSpawnPath({
      path: [{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, { x: 7, y: 8, z: 9 }],
      currentPoint: { x: 0, y: 0, z: 0 },
      closestPoint: { x: 10, y: 11, z: 12 },
      closestPointResult: 0,
    }).path,
    [{ x: 10, y: 11, z: 12 }, { x: 7, y: 8, z: 9 }],
  );
  assert.equal(
    modelGetPathOnRail({
      startPoint: { x: 0, y: 0, z: 0 },
      goalPoint: { x: 1, y: 2, z: 3 },
      pathFindSucceeded: true,
      pathFindNodes: Array.from({ length: 200 }, () => ({ x: 0, y: 0, z: 0 })),
    }).pathLength,
    200,
  );
  assert.equal(
    modelGetPath({
      pulse: 20,
      lastRequestPulse: 0,
      targetPoint: { x: 10, y: 20, z: 30 },
      cachedTarget: { x: 0, y: 0, z: 0 },
      currentPosition: { x: 0, y: 0, z: 0 },
      activePathNode: { x: 10, y: 20, z: 30 },
      queueCount: 5000,
      railResult: 4,
    }).result,
    4,
  );
  assert.deepEqual(
    modelPathQueue({
      capacity: 2,
      initialItems: [1, 2],
      enqueue: [3],
      dequeueCount: 1,
    }),
    {
      capacity: 2,
      dequeued: [2],
      overwritten: [1],
      remaining: [3],
      count: 1,
      full: false,
    },
  );
  assert.equal(planPathQueueDrain({ accumulated: 49, queueCount: 4000 }).action, 'dequeue');
  assert.equal(planPathQueueDrain({ accumulated: 50, queueCount: 4000 }).action, 'stop-budget');
  assert.equal(models.worker.threadRailZero.states['1'], 2);
  assert.equal(models.worker.threadRailZero.processed[0].mutexLocked, true);
  assert.equal(models.patrol.prevAtZero.b4a, 0);
  assert.equal(models.patrol.prevAtZero.reversal, true);
  assert.equal(models.patrol.nextAtLast.b4a, 3);
  assert.equal(models.patrol.nextAtLast.reversal, true);
  assert.equal(modelPrevPatrolWait({
    nodes: [{ wait: 12 }],
    index: 0,
    distance: 30.517578125,
  }).value, 5);
  assert.equal(modelSpawnGetNewGoalPoint({
    type: 4,
    hasPatrol: true,
    reverseFlag: true,
  }).call, 'get_prev_patrol_node');
  assert.deepEqual(
    modelEventEffectGroup3c({
      groups: [{ id: 1, block3c: 0 }, { id: 2, block3c: 0 }],
      effectType: 0x0c,
      lowId: 1,
      highId: 1,
    }).groups.map((group) => group.block3c),
    [1, 0],
  );
  assert.equal(modelMakeSpawngroupRespawn({
    group: { block3c: 1 },
    now: 77,
  }).block3cPreserved, 1);
  assert.equal(modelRepopCheck({
    now: 100,
    isEventActive: true,
    group: {
      active2c: 0,
      interval28: 100,
      lastTime30: 0,
      block3c: 0,
      kind4: 1,
      kind0c: 0,
      linkmobResult: 0x10002,
    },
  }).active2c, 2);
  assert.equal(modelPathKillSpawn({ typeWord: 5 }).maskedType, 4);
  assert.equal(modelTmapPreflight({
    startX: 0,
    startY: 0,
    goalX: 10,
    goalY: 10,
    width: 10,
    height: 10,
  }).inBounds, false);
  assert.equal(PATHFINDING_MODEL_CONSTANTS.queueCapacity, 5000);
});

test('E161 模型拒绝非法输入与不可达空巡逻递归', () => {
  assert.throws(() => modelPatrolStep({ index: 0, length: 0, nodes: [] }), /empty patrol/);
  assert.throws(() => modelPatrolStep({ index: 1, length: 1, nodes: [{ wait: 1 }] }), /index/);
  assert.throws(() => modelPrevPatrolWait({ nodes: [], distance: 0, randomValue: 16 }), /between 0 and 15/);
  assert.throws(() => modelPathQueue({ capacity: 1, initialItems: [1, 2] }), /exceeds capacity/);
  assert.throws(() => modelPathKillSpawn({ typeWord: 0x10000 }), /16-bit/);
  assert.throws(() => modelGetPath({
    pulse: 0x10000,
    lastRequestPulse: 0,
    targetPoint: { x: 0, y: 0, z: 0 },
    cachedTarget: { x: 0, y: 0, z: 0 },
    currentPosition: { x: 0, y: 0, z: 0 },
    activePathNode: { x: 0, y: 0, z: 0 },
  }), /16-bit/);
});

test('E161 五文件 exact-set、canonical JSON、manifest 与双写一致', () => {
  const entries = fs.readdirSync(baselineOutputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  assert.deepEqual(entries.map((entry) => entry.name), [...ARTIFACT_NAMES].sort());
  assert.ok(entries.every((entry) => entry.isFile()));

  const documents = {};
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    const raw = buffer.toString('utf8');
    const parsed = JSON.parse(raw);
    assert.equal(stableJson(parsed), raw, name);
    documents[name] = parsed;
    assert.deepEqual(baselineWritten.filePins[name], filePin(buffer));
    assert.equal(filePin(buffer).sha256, sha256(buffer));
  }
  assert.equal(documents['schema.json'].verification === undefined, true);
  assert.equal(documents['residuals.json'].allOpen, true);
  assert.equal(documents['residuals.json'].counts.total, 8);
  assert.equal(documents['residuals.json'].counts.open, 8);
  assert.equal(documents['evidence.json'].verification.assertionsCount, 380);
  assert.equal(documents['manifest.json'].selfExcluded, 'manifest.json');
  assert.deepEqual(Object.keys(documents['manifest.json'].outputs).sort(), [...CONTENT_ARTIFACT_NAMES].sort());
  assert.equal(documents['manifest.json'].script.sha256, filePin(fs.readFileSync(scriptPath)).sha256);
  assert.equal(
    documents['schema.json'].assertionContract.assertionsCount,
    baselineEvidence.verification.assertionsCount,
  );

  const cliVerify = runCli([], {
    outputDirectory: baselineOutputDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(cliVerify.exitCode, 0);
  assert.equal(cliVerify.mode, 'verify');
  assert.equal(cliVerify.noArg, true);
  assert.equal(cliVerify.exactFileCount, 5);
  assert.equal(cliVerify.verification.assertions, 380);
});

test('E161 CLI help/verify/write/未知与冲突参数', () => {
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
  assert.throws(() => parseCliArgs(['--bogus']), /unknown or positional/);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate/);
  assert.throws(() => parseCliArgs(['--verify', '--write']), /cannot be combined/);
  assert.throws(() => parseCliArgs(['--help', '--verify']), /cannot be combined/);

  let helpOutput = '';
  const help = runCli(['--help'], {
    stdout: (text) => {
      helpOutput += text;
    },
    stderr: () => {},
  });
  assert.equal(help.exitCode, 0);
  assert.match(helpOutput, /--write/);

  const errors = [
    { args: ['--bogus'], message: /unknown or positional/ },
    { args: ['--verify', '--write'], message: /cannot be combined/ },
    { args: ['--help', '--write'], message: /cannot be combined/ },
  ];
  for (const { args, message } of errors) {
    let errorText = '';
    const result = runCli(
      args,
      {
        stdout: () => {},
        stderr: (text) => {
          errorText += text;
        },
      },
    );
    assert.equal(result.exitCode, 1);
    assert.match(errorText, message);
  }

  const cliWriteDirectory = path.join(temporaryRoot, 'output-cli-write');
  const cliWrite = runCli(['--write'], {
    outputDirectory: cliWriteDirectory,
    stdout: () => {},
    stderr: () => {},
  });
  assert.equal(cliWrite.exitCode, 0);
  assert.equal(cliWrite.mode, 'write');
  assert.equal(cliWrite.doubleWriteStable, true);
  assert.equal(cliWrite.readbackPasses, 2);
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
});

test('E161 输出缺失、额外条目、目录与字节篡改均被拒绝', () => {
  const missing = path.join(temporaryRoot, 'missing-output');
  assert.throws(
    () => verifyMobRailPathPatrolOutputArtifacts({ outputDirectory: missing }),
    /missing:.*manifest\.json|missing:.*schema\.json|directory is missing/,
  );

  const extra = path.join(temporaryRoot, 'extra-output');
  copyBaseline(extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyMobRailPathPatrolOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/,
  );

  const nested = path.join(temporaryRoot, 'nested-output');
  copyBaseline(nested);
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () => verifyMobRailPathPatrolOutputArtifacts({ outputDirectory: nested }),
    /non-regular output entries: subdir/,
  );

  const linkTarget = path.join(temporaryRoot, 'output-link-target');
  const linkPath = path.join(temporaryRoot, 'output-link');
  fs.mkdirSync(linkTarget);
  createDirectoryLink(linkTarget, linkPath);
  assert.throws(
    () => verifyMobRailPathPatrolOutputArtifacts({ outputDirectory: linkPath }),
    /symlink-or-junction/,
  );

  const tampered = path.join(temporaryRoot, 'tampered-output');
  copyBaseline(tampered);
  const evidencePath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(evidencePath);
  fs.writeFileSync(
    evidencePath,
    Buffer.concat([original, Buffer.from(' ')]),
  );
  assert.throws(
    () => verifyMobRailPathPatrolOutputArtifacts({ outputDirectory: tampered }),
    /evidence\.json byte mismatch/,
  );
});

test('E161 assertAllAssertionsPassed 对非数组、单失败与多失败抛错', () => {
  assert.throws(() => assertAllAssertionsPassed(null), /assertions必须是数组/);
  assert.throws(
    () => assertAllAssertionsPassed([
      { id: 'a', pass: true },
      { id: 'b', pass: false },
      { id: 'c', pass: false },
    ]),
    /assertion gate failed: b, c/,
  );
  assert.equal(assertAllAssertionsPassed([{ id: 'ok', pass: true }]), true);
});
