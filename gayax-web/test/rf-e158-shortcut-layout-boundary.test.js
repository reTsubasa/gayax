import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  CALL_ANCHORS,
  CONTROL_FLOW_ANCHORS,
  CORRECTIONS,
  DEPENDENCY_SPECS,
  DOCUMENT_SCHEMAS,
  E158_RESIDUALS,
  EVIDENCE_STATUS,
  FAILURE_FALLBACK_RULES,
  FINDINGS,
  FIXED_TIMESTAMP,
  IMPLEMENTATION_REQUIREMENTS,
  INPUT_SPECS,
  LAYOUT_SPEC,
  OUTPUT_DIRECTORY_RELATIVE,
  OUTPUT_NAMES,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  ROUTE_STATUS_PROPOSAL,
  RAW_ANCHORS,
  SCHEMA_VERSION,
  SCRIPT_RELATIVE_PATH,
  SERVER_FUNCTION_SPANS,
  SQL_STRING_ANCHORS,
  TEST_RELATIVE_PATH,
  auditShortcutLayout,
  createE158Bundle,
  createPlayerMemory,
  defaultReportPath,
  defaultTestPath,
  defaultZonedPath,
  e118BaseOffset,
  memoryReadBytes,
  modelCraftSkillRead,
  modelDoUpDeletePlayerShortcut,
  modelDoUpPlayerShortcut,
  modelDoUpPlayerShortcutItem,
  modelSendPlayerShortcut,
  modelWeightDelta,
  outputDirectoryForRun,
  parseCliArgs,
  readItemsWeight,
  readPlayerShortcutModel,
  readShortcutEntryState,
  runCli,
  savePlayerCraftskillModel,
  savePlayerShortcutModel,
  sha256,
  shortcutEntryOffset,
  shortcutFieldOffset,
  stableJson,
  verifyE158Evidence,
  verifyE158OutputArtifacts,
  writeCanonicalShortcutEntry,
  writeE158Artifacts,
  writeItemsWeight,
} from '../scripts/verify-e158-shortcut-layout-boundary.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');
const scriptPath = path.join(webRoot, 'scripts', 'verify-e158-shortcut-layout-boundary.mjs');
const testPath = path.join(webRoot, 'test', 'rf-e158-shortcut-layout-boundary.test.js');

const expectedAreas = Object.freeze({
  'binary.anchor.raw': 61,
  'binary.anchor.sql': 11,
  'binary.call': 18,
  'binary.control-flow': 17,
  'binary.span': 15,
  'finding.correction': 1,
  general: 2,
  'identity.dependency': 3,
  'identity.input': 1,
  'identity.report': 2,
  layout: 116,
  model: 18,
});

function lineCount(text) {
  return text.split('\n').length - 1;
}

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

function inputHashes({ zonedPath = defaultZonedPath() } = {}) {
  return {
    zoned: sha256(fs.readFileSync(zonedPath)),
    dependencies: Object.fromEntries(
      DEPENDENCY_SPECS.map((spec) => [
        spec.id,
        sha256(
          fs.readFileSync(
            path.join(repoRoot, ...spec.logicalPath.split('/')),
          ),
        ),
      ]),
    ),
  };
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

async function withEnvironment(overrides, callback) {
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
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e158-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyE158Evidence();
  baselineWritten = writeE158Artifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E158 固定身份、布局/锚点 census 与 265 断言台账', () => {
  assert.equal(ROUND.date, '2026-12-19');
  assert.equal(ROUND.index, 136);
  assert.equal(ROUND.evidenceId, 'E158');
  assert.equal(ROUND.issue, 140);
  assert.equal(ROUND.routeKey, 'R136E158');
  assert.deepEqual(ROUND.primaryRoutes, ['RR-16']);
  assert.equal(ROUND.status, 'B-partial');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(EVIDENCE_STATUS, 'static-and-model-verified');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e158-shortcut-layout-boundary',
  );
  assert.equal(
    SCRIPT_RELATIVE_PATH,
    'gayax-web/scripts/verify-e158-shortcut-layout-boundary.mjs',
  );
  assert.equal(
    TEST_RELATIVE_PATH,
    'gayax-web/test/rf-e158-shortcut-layout-boundary.test.js',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-136-RR-16-E158-快捷栏独立结构边界与跨槽别名纠偏静态闭环.md',
  );
  assert.deepEqual(OUTPUT_NAMES, [
    'schema.json',
    'contract.json',
    'evidence.json',
    'residuals.json',
    'manifest.json',
  ]);
  assert.deepEqual(DOCUMENT_SCHEMAS, {
    schema: 'gayax-e158-shortcut-layout-boundary-v1-schema',
    contract: 'gayax-e158-shortcut-layout-boundary-v1-contract',
    evidence: 'gayax-e158-shortcut-layout-boundary-v1-evidence',
    residuals: 'gayax-e158-shortcut-layout-boundary-v1-residuals',
    manifest: 'gayax-e158-shortcut-layout-boundary-v1-manifest',
  });

  assert.equal(INPUT_SPECS.length, 1);
  assert.equal(DEPENDENCY_SPECS.length, 3);
  assert.equal(SERVER_FUNCTION_SPANS.length, 15);
  assert.equal(RAW_ANCHORS.length, 61);
  assert.equal(SQL_STRING_ANCHORS.length, 11);
  assert.equal(CONTROL_FLOW_ANCHORS.length, 17);
  assert.equal(CALL_ANCHORS.length, 18);
  assert.equal(E158_RESIDUALS.length, 6);
  assert.equal(FINDINGS.length, 6);
  assert.equal(CORRECTIONS.length, 3);
  assert.equal(IMPLEMENTATION_REQUIREMENTS.length, 6);
  assert.equal(FAILURE_FALLBACK_RULES.length, 4);

  assert.equal(baselineEvidence.status, 'static-and-model-verified');
  assert.equal(baselineEvidence.staticOnly, true);
  assert.equal(baselineEvidence.runtimeClaim, false);
  assert.equal(baselineEvidence.verification.assertionsCount, 265);
  assert.equal(baselineEvidence.verification.staticAssertions, 247);
  assert.equal(baselineEvidence.verification.modelAssertions, 18);
  assert.equal(baselineEvidence.verification.passedAssertions, 265);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 265);
  assert.deepEqual(baselineEvidence.verification.areas, expectedAreas);
  assert.equal(baselineEvidence.assertions.length, 265);
  assert.ok(baselineEvidence.assertions.every((entry) => entry.pass === true));
  assert.equal(
    new Set(baselineEvidence.assertions.map((entry) => entry.id)).size,
    265,
  );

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
  assert.equal(ROUTE_STATUS_PROPOSAL.proposedStatus, 'B-partial');
  assert.equal(ROUTE_STATUS_PROPOSAL.sharedLedgerTouched, false);
});

test('布局 0..99、macro99/craftskill 边界与 E118 数值地址纠偏', () => {
  const layout = auditShortcutLayout();
  assert.equal(layout.entries.length, 100);
  assert.equal(layout.leafRegionCount, 705);
  assert.equal(layout.totalLeafBytes, 0x3720);
  assert.equal(layout.windowBytes, 0x3720);
  assert.equal(layout.overlapCount, 0);
  assert.equal(layout.gapCount, 0);
  assert.equal(layout.outOfBoundsCount, 0);
  assert.equal(layout.crossSlotOverlapCount, 0);
  assert.equal(layout.craftOverlapCount, 0);
  for (let macro = 0; macro < 100; macro += 1) {
    const entry = layout.entries[macro];
    assert.equal(entry.base, 0xb9d8 + macro * 0x8c);
    assert.equal(entry.endExclusive, entry.base + 0x8c);
    assert.equal(shortcutEntryOffset(macro), entry.base);
    assert.equal(shortcutFieldOffset(macro, 'mainId'), entry.base + 0x00);
    assert.equal(shortcutFieldOffset(macro, 'mainText'), entry.base + 0x02);
    assert.equal(shortcutFieldOffset(macro, 'itemId'), entry.base + 0x84);
    assert.equal(shortcutFieldOffset(macro, 'itemType'), entry.base + 0x88);
    assert.equal(shortcutFieldOffset(macro, 'itemIndex'), entry.base + 0x89);
  }
  assert.equal(e118BaseOffset(0), 0xb9d0);
  assert.equal(layout.entries[0].e118Base, 0xb9d0);
  assert.equal(layout.entries[99].base, 0xeffc);
  assert.deepEqual(layout.boundaryFacts.macro99, {
    base: 0xeffc,
    mainId: [0xeffc, 0xeffe],
    mainText: [0xeffe, 0xf07e],
    padding82: [0xf07e, 0xf080],
    itemId: [0xf080, 0xf084],
    itemType: [0xf084, 0xf085],
    itemIndex: [0xf085, 0xf086],
    padding8a: [0xf086, 0xf088],
  });
  assert.deepEqual(layout.boundaryFacts.shortcutTailPaddingRange, [0xf088, 0xf08c]);
  assert.deepEqual(layout.boundaryFacts.craftSkillLevelsRange, [0xf08c, 0xf0a0]);
  assert.deepEqual(layout.boundaryFacts.craftSkillExpRange, [0xf0a0, 0xf0f0]);
  assert.equal(layout.boundaryFacts.hypotheticalMacro100Base, 0xf088);
  for (const entry of layout.e118Cases) {
    assert.equal(entry.baseDeltaBytes, 8);
    assert.ok(Object.values(entry.numericParity).every(Boolean));
    if (entry.macro < 99) {
      assert.equal(entry.itemIdToNextTrueBase, 8);
      assert.equal(entry.itemIdToNextE118Base, 0);
    }
  }

  const staticEvidence = baselineEvidence.binaryEvidence;
  assert.equal(staticEvidence.spans.length, 15);
  assert.equal(staticEvidence.rawAnchors.length, 61);
  assert.equal(staticEvidence.sqlAnchors.length, 11);
  assert.equal(staticEvidence.branches.length, 17);
  assert.equal(staticEvidence.calls.length, 18);
  assert.ok(staticEvidence.spans.every((entry) => entry.exactSymbol === true));
  assert.ok(staticEvidence.rawAnchors.every((entry) => entry.matched === true));
  assert.ok(staticEvidence.sqlAnchors.every((entry) => entry.matched === true));
  assert.ok(staticEvidence.branches.every((entry) => entry.matched === true));
  assert.ok(staticEvidence.calls.every((entry) => entry.matched === true));
});

test('确定性模型：宏边界、部分写、三类 DB 哨兵、发送与 craftskill/weight 邻接', () => {
  const guardMemory = createPlayerMemory(0x6b);
  for (const result of [
    modelDoUpPlayerShortcut({ macroId: 100, initialMemory: guardMemory }),
    modelDoUpPlayerShortcutItem({ macroId: 100, initialMemory: guardMemory }),
    modelDoUpDeletePlayerShortcut({ macroId: 100, initialMemory: guardMemory }),
  ]) {
    assert.equal(result.accepted, false);
    assert.equal(result.reason, 'macro-out-of-range');
    assert.equal(result.sent, false);
    assert.equal(result.saveRequested, false);
    assert.ok(result.memory.equals(guardMemory));
  }

  const shortcutMemory = createPlayerMemory();
  writeCanonicalShortcutEntry(shortcutMemory, 99, {
    mainId: 0x1111,
    mainText: Buffer.alloc(128, 0x41),
    itemId: 0x4433_2211,
    itemType: 0x55,
    itemIndex: 0x66,
  });
  const updated = modelDoUpPlayerShortcut({
    macroId: 99,
    mainId: 0x2222,
    text: Buffer.from('MACRO-99'),
    initialMemory: shortcutMemory,
  });
  assert.equal(updated.accepted, true);
  assert.equal(updated.sent, true);
  assert.equal(updated.saveRequested, true);
  assert.equal(readShortcutEntryState(updated.memory, 99).mainId, 0x2222);
  assert.equal(
    readShortcutEntryState(updated.memory, 99).mainText
      .toString('latin1')
      .startsWith('MACRO-99'),
    true,
  );
  assert.deepEqual(
    memoryReadBytes(updated.memory, 0xf08c, 0x64),
    memoryReadBytes(shortcutMemory, 0xf08c, 0x64),
  );

  const itemMemory = createPlayerMemory();
  writeCanonicalShortcutEntry(itemMemory, 99, {
    mainId: 0x7777,
    mainText: Buffer.alloc(128, 0xaa),
    itemId: 0x4433_2211,
    itemType: 0x55,
    itemIndex: 0x66,
  });
  const negative = modelDoUpPlayerShortcutItem({
    macroId: 99,
    mainId: 0x1111,
    itemType: 0x10,
    itemIndex: 0x20,
    lookupIndex: -2,
    initialMemory: itemMemory,
  });
  assert.equal(negative.partialWrite, true);
  assert.equal(negative.sent, false);
  assert.equal(negative.saveRequested, false);
  assert.equal(readShortcutEntryState(negative.memory, 99).itemId, 0x4433_2211);
  const success = modelDoUpPlayerShortcutItem({
    macroId: 99,
    mainId: 0x1111,
    itemType: 0x10,
    itemIndex: 0x20,
    lookupIndex: 8,
    itemInstance: { instanceId: 0xdead_beef, boundMacroIndex: 0 },
    initialMemory: itemMemory,
  });
  assert.equal(readShortcutEntryState(success.memory, 99).itemId, 0xdead_beef);
  assert.equal(success.itemInstanceAfter.boundMacroIndex, 100);
  assert.throws(
    () => modelDoUpPlayerShortcutItem({
      macroId: 0,
      lookupIndex: 0,
      itemInstance: null,
    }),
    /without a null check/u,
  );

  const deleteResult = modelDoUpDeletePlayerShortcut({
    macroId: 99,
    itemInstance: { instanceId: 1, boundMacroIndex: 99 },
    initialMemory: itemMemory,
  });
  assert.equal(deleteResult.itemMismatch, true);
  assert.equal(deleteResult.itemInstanceAfter.boundMacroIndex, 0);
  assert.equal(readShortcutEntryState(deleteResult.memory, 99).mainId, 0);
  assert.equal(readShortcutEntryState(deleteResult.memory, 99).itemId, 0);
  assert.equal(deleteResult.sendPayload.text, null);

  const sendMemory = createPlayerMemory();
  writeCanonicalShortcutEntry(sendMemory, 0, {
    mainId: 1,
    mainText: Buffer.from('ZERO'),
    itemId: 0x1234,
    itemType: 1,
    itemIndex: 2,
  });
  writeCanonicalShortcutEntry(sendMemory, 99, {
    mainId: 0x303,
    mainText: Buffer.from('NINETY-NINE'),
    itemId: 0xaabb_ccdd,
    itemType: 0xee,
    itemIndex: 0xff,
  });
  const standard = modelSendPlayerShortcut(sendMemory);
  const variant97 = modelSendPlayerShortcut(sendMemory, { variant: '97' });
  assert.deepEqual(standard.frames.map((frame) => frame.macro), [0, 99]);
  assert.equal(standard.sourcePacketZeroBytes, 0x94);
  assert.equal(standard.frames[1].sourceBase, 0xeffc);
  assert.equal(standard.frames[1].textSource, 0xeffe);
  assert.equal(Object.hasOwn(standard.frames[1], 'itemId'), false);
  assert.equal(variant97.sourcePacketZeroBytes, 0x9c);
  assert.equal(variant97.frames[1].itemIdSource, 0xf080);
  assert.equal(variant97.frames[1].itemType, 0xee);
  assert.equal(variant97.frames[1].itemIndex, 0xff);

  const sentinelBytes = Uint8Array.from({ length: 128 }, (_, index) => index);
  const read = readPlayerShortcutModel([
    { macroId: '-2', mainId: '1' },
    { macroId: '100', mainId: '2' },
    { macroId: '0', mainId: '4369', itemId: '305419896', slotType: '85', slotIndex: '102' },
    { macroId: '1', mainId: '65535', textBytes: sentinelBytes },
    { macroId: '2', mainId: '65534', itemId: '3735928559', slotType: '18', slotIndex: '52' },
    { macroId: '99', mainId: '65534', itemId: '4294967295', slotType: '254', slotIndex: '253' },
  ]);
  assert.equal(read.rejected.length, 2);
  assert.deepEqual(read.applied.map((row) => row.macro), [0, 1, 2, 99]);
  assert.equal(readShortcutEntryState(read.memory, 1).mainText.equals(Buffer.from(sentinelBytes)), true);
  assert.equal(readShortcutEntryState(read.memory, 99).itemId, 0xffff_ffff);
  const save = savePlayerShortcutModel(read.memory, { charId: 9, serverId: 2 });
  assert.equal(save.deleteFirst, true);
  assert.equal(save.transactionProtected, false);
  assert.equal(save.nonZeroCount, 4);
  assert.equal(save.deleteStatement, 'delete from ICharShortcut where CharID=9 and ServerID=2');
  assert.equal(save.rows[1].textBytes.length, 128);
  assert.match(save.insertStatements[1], /String=0x00010203/u);
  assert.match(save.insertStatements[2], /ItemId = 3735928559, SlotType = 18, SlotIdx = 52/u);
  assert.equal(readPlayerShortcutModel(Array.from({ length: 101 }, (_, index) => ({
    macroId: index < 100 ? String(index) : '42',
    mainId: '0',
  }))).droppedRows, 1);

  const craftSeed = createPlayerMemory(0xa5);
  const craftZero = modelCraftSkillRead([], { initialMemory: craftSeed });
  assert.equal(craftZero.initializedToZero, true);
  assert.deepEqual(craftZero.levels, Array(20).fill(0));
  assert.deepEqual(craftZero.exps, Array(20).fill(0));
  const craftRow = [Array.from({ length: 40 }, (_, index) => index)];
  const craft = modelCraftSkillRead(craftRow, { initialMemory: craftSeed });
  assert.deepEqual(craft.levels, Array.from({ length: 20 }, (_, index) => index * 2));
  assert.deepEqual(craft.exps, Array.from({ length: 20 }, (_, index) => index * 2 + 1));
  const craftSave = savePlayerCraftskillModel(craft.memory, { charId: 1, serverId: 1 });
  assert.deepEqual(craftSave.loopRange, [0, 19]);
  assert.match(craftSave.statement, /^update ICharCraftSkill set cs01Level=0,cs01Exp=1,/u);
  assert.match(craftSave.statement, /cs20Level=38,cs20Exp=39 where CharID=1 and ServerID=1$/u);

  const weightMemory = createPlayerMemory(0x5a);
  writeItemsWeight(weightMemory, 12.5);
  assert.equal(readItemsWeight(weightMemory), 12.5);
  const weightInc = modelWeightDelta(weightMemory, 0.25, 'inc');
  const weightDec = modelWeightDelta(weightInc.memory, 0.5, 'dec');
  assert.equal(weightInc.after, 12.75);
  assert.equal(weightDec.after, 12.25);
  assert.equal(readItemsWeight(weightMemory), 12.5);
  assert.deepEqual(
    memoryReadBytes(weightDec.memory, LAYOUT_SPEC.itemsWeight.offset + 4, 4),
    Buffer.from([0x5a, 0x5a, 0x5a, 0x5a]),
  );
});

test('五文件 exact set、schema 对齐、manifest 自排除与双写回读稳定', () => {
  assert.equal(baselineWritten.mode, 'write');
  assert.equal(baselineWritten.status, 'written-double-write-readback-verified');
  assert.equal(baselineWritten.exactFileCount, 5);
  assert.equal(baselineWritten.doubleWriteStable, true);
  assert.equal(baselineWritten.readbackPasses, 2);
  assert.deepEqual(
    fs.readdirSync(baselineOutputDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  const parsed = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      JSON.parse(
        fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8'),
      ),
    ]),
  );
  for (const name of OUTPUT_NAMES) {
    const text = fs.readFileSync(
      path.join(baselineOutputDirectory, name),
      'utf8',
    );
    assert.equal(stableJson(parsed[name]), text);
  }
  assert.equal(parsed['schema.json'].schema, DOCUMENT_SCHEMAS.schema);
  for (const name of OUTPUT_NAMES) {
    assert.deepEqual(
      Object.keys(parsed[name]),
      parsed['schema.json'].profiles[name],
      name,
    );
  }
  assert.equal(parsed['contract.json'].schema, DOCUMENT_SCHEMAS.contract);
  assert.equal(parsed['contract.json'].layoutContract.entries.length, 100);
  assert.equal(parsed['contract.json'].layoutContract.overlapCount, 0);
  assert.equal(parsed['evidence.json'].schema, DOCUMENT_SCHEMAS.evidence);
  assert.equal(parsed['evidence.json'].verification.assertionsCount, 265);
  assert.equal(parsed['residuals.json'].schema, DOCUMENT_SCHEMAS.residuals);
  assert.equal(parsed['residuals.json'].counts.total, 6);
  assert.equal(parsed['residuals.json'].counts.blocked, 6);
  assert.equal(parsed['residuals.json'].counts.closed, 0);

  const manifest = parsed['manifest.json'];
  assert.equal(manifest.schema, DOCUMENT_SCHEMAS.manifest);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(Object.hasOwn(manifest, 'selfSha256'), false);
  assert.equal(Object.hasOwn(manifest, 'manifestHash'), false);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, OUTPUT_NAMES.slice(0, 4));
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    OUTPUT_NAMES.slice(0, 4).sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.equal(manifest.inputs.count, 4);
  assert.equal(manifest.evidenceSummary.assertionsTotal, 265);
  assert.equal(manifest.evidenceSummary.staticAssertions, 247);
  assert.equal(manifest.evidenceSummary.modelAssertions, 18);

  const scriptBuffer = fs.readFileSync(scriptPath);
  const testBuffer = fs.readFileSync(testPath);
  const reportBuffer = fs.readFileSync(defaultReportPath);
  assert.deepEqual(manifest.script, {
    logicalPath: SCRIPT_RELATIVE_PATH,
    bytes: scriptBuffer.length,
    lines: lineCount(scriptBuffer.toString('utf8')),
    sha256: sha256(scriptBuffer),
  });
  assert.deepEqual(manifest.test, {
    logicalPath: TEST_RELATIVE_PATH,
    bytes: testBuffer.length,
    lines: lineCount(testBuffer.toString('utf8')),
    sha256: sha256(testBuffer),
  });
  assert.deepEqual(manifest.report, baselineEvidence.report);
  assert.equal(manifest.report.sha256, sha256(reportBuffer));
  assert.equal(manifest.report.bytes, reportBuffer.length);

  for (const name of OUTPUT_NAMES.slice(0, 4)) {
    const pin = manifest.outputs[name];
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
    assert.equal(pin.path, `${OUTPUT_DIRECTORY_RELATIVE}/${name}`);
    assert.equal(pin.bytes, buffer.length);
    assert.equal(pin.lines, lineCount(buffer.toString('utf8')));
    assert.equal(pin.sha256, sha256(buffer));
    assert.equal(
      fs.readFileSync(path.join(baselineOutputDirectory, name), 'utf8')
        .includes(sha256(fs.readFileSync(path.join(baselineOutputDirectory, 'manifest.json')))),
      false,
      name,
    );
  }
  const verified = verifyE158OutputArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
  assert.equal(verified.mode, 'verify');
  assert.equal(verified.status, 'verified');
  assert.equal(verified.exactFileCount, 5);
  assert.equal(verified.verification.assertions, 265);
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

test('输出与输入 fail-closed：缺失、额外、目录、junction、篡改与脚本注入边界', () => {
  const missingDirectory = path.join(temporaryRoot, 'does-not-exist');
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: missingDirectory }),
    /output directory is missing/u,
  );
  const fileRoot = path.join(temporaryRoot, 'output-is-a-file');
  fs.writeFileSync(fileRoot, 'x');
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: fileRoot }),
    /output path is not a directory/u,
  );
  const missing = path.join(temporaryRoot, 'output-missing');
  copyDirectory(baselineOutputDirectory, missing);
  fs.unlinkSync(path.join(missing, 'schema.json'));
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: missing }),
    /missing output entries: schema\.json/u,
  );
  const extra = path.join(temporaryRoot, 'output-extra');
  copyDirectory(baselineOutputDirectory, extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/u,
  );
  const directoryEntry = path.join(temporaryRoot, 'output-directory-entry');
  copyDirectory(baselineOutputDirectory, directoryEntry);
  fs.unlinkSync(path.join(directoryEntry, 'residuals.json'));
  fs.mkdirSync(path.join(directoryEntry, 'residuals.json'));
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: directoryEntry }),
    /non-regular output entries: residuals\.json/u,
  );
  const linkedRoot = path.join(temporaryRoot, 'output-linked-root');
  createDirectoryLink(baselineOutputDirectory, linkedRoot);
  try {
    assert.throws(
      () => verifyE158OutputArtifacts({ outputDirectory: linkedRoot }),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedRoot);
  }
  const linkedLeaf = path.join(temporaryRoot, 'output-linked-leaf');
  copyDirectory(baselineOutputDirectory, linkedLeaf);
  const leafPath = path.join(linkedLeaf, 'contract.json');
  fs.unlinkSync(leafPath);
  const leafTarget = path.join(temporaryRoot, 'output-leaf-target');
  fs.mkdirSync(leafTarget);
  createDirectoryLink(leafTarget, leafPath);
  try {
    assert.throws(
      () => verifyE158OutputArtifacts({ outputDirectory: linkedLeaf }),
      /non-regular output entries: contract\.json/u,
    );
  } finally {
    removeLink(leafPath);
  }
  const tamperedContent = path.join(temporaryRoot, 'output-tampered-content');
  copyDirectory(baselineOutputDirectory, tamperedContent);
  fs.appendFileSync(path.join(tamperedContent, 'evidence.json'), '\n');
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: tamperedContent }),
    /evidence\.json byte mismatch/u,
  );
  const tamperedManifest = path.join(temporaryRoot, 'output-tampered-manifest');
  copyDirectory(baselineOutputDirectory, tamperedManifest);
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifyE158OutputArtifacts({ outputDirectory: tamperedManifest }),
    /manifest\.json byte mismatch/u,
  );
  const writeExtra = path.join(temporaryRoot, 'output-write-extra');
  fs.mkdirSync(writeExtra);
  fs.writeFileSync(path.join(writeExtra, 'extra.txt'), 'x');
  assert.throws(
    () => writeE158Artifacts({ outputDirectory: writeExtra }),
    /unexpected output entries: extra\.txt/u,
  );
  assert.deepEqual(fs.readdirSync(writeExtra), ['extra.txt']);

  const zonedBuffer = fs.readFileSync(defaultZonedPath());
  const tamperedZoned = path.join(temporaryRoot, 'zoned-tampered');
  const changedZoned = Buffer.from(zonedBuffer);
  changedZoned[1000] ^= 1;
  fs.writeFileSync(tamperedZoned, changedZoned);
  assert.throws(
    () => verifyE158Evidence({ zonedPath: tamperedZoned }),
    /zoned sha256 mismatch/u,
  );
  const truncatedZoned = path.join(temporaryRoot, 'zoned-truncated');
  fs.writeFileSync(truncatedZoned, zonedBuffer.subarray(0, 100));
  assert.throws(
    () => verifyE158Evidence({ zonedPath: truncatedZoned }),
    /zoned byte mismatch/u,
  );
  const dependencyPath = path.join(
    repoRoot,
    ...DEPENDENCY_SPECS[0].logicalPath.split('/'),
  );
  const changedDependency = Buffer.from(fs.readFileSync(dependencyPath));
  changedDependency[100] ^= 1;
  const tamperedDependency = path.join(temporaryRoot, 'e118-tampered.json');
  fs.writeFileSync(tamperedDependency, changedDependency);
  assert.throws(
    () => verifyE158Evidence({
      dependencyOverrides: { e118_evidence: tamperedDependency },
    }),
    /e118_evidence sha256 mismatch/u,
  );
  assert.throws(
    () => verifyE158Evidence({
      reportPath: path.join(temporaryRoot, 'missing-report.md'),
    }),
    /E158 assertion failure/u,
  );
  const directoryAsInput = path.join(temporaryRoot, 'zoned-dir');
  fs.mkdirSync(directoryAsInput);
  assert.throws(
    () => verifyE158Evidence({ zonedPath: directoryAsInput }),
    /zoned is not a regular file/u,
  );
});

test('无参/--verify 只读回读；不修改输入和输出', async () => {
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
  assert.equal(defaultResult.exactFileCount, 5);
  assert.equal(defaultResult.verification.assertions, 265);
  assert.equal(defaultResult.verification.staticAssertions, 247);
  assert.equal(defaultResult.verification.modelAssertions, 18);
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
});

test('CLI 参数、帮助、错误通道、直接执行与环境变量覆盖', async () => {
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
  assert.throws(() => parseCliArgs(['--unknown']), /unknown or positional argument/u);
  assert.throws(() => parseCliArgs(['--verify', '--write']), /cannot be combined/u);
  assert.throws(() => parseCliArgs(['--help', '--verify']), /--help cannot be combined/u);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate argument/u);

  const absentDirectory = path.join(temporaryRoot, 'help-must-not-touch');
  const helpOutput = [];
  const helpErrors = [];
  const help = await runCli(['--help'], {
    outputDirectory: absentDirectory,
    stdout: (value) => helpOutput.push(value),
    stderr: (value) => helpErrors.push(value),
  });
  assert.equal(help.mode, 'help');
  assert.equal(help.exitCode, 0);
  assert.deepEqual(helpErrors, []);
  assert.match(helpOutput.join(''), /--verify/u);
  assert.match(helpOutput.join(''), /--write/u);
  assert.match(helpOutput.join(''), /GAYAX_E158_OUTPUT_DIR/u);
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
  assert.equal(cliWrite.doubleWriteStable, true);
  assert.equal(cliWrite.exactFileCount, 5);
  assert.deepEqual(cliWriteStderr, []);
  assert.equal(JSON.parse(cliWriteStdout.join('')).mode, 'write');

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
  const envZoned = path.join(temporaryRoot, 'env-zoned');
  fs.copyFileSync(defaultZonedPath(), envZoned);
  await withEnvironment(
    {
      GAYAX_E158_OUTPUT_DIR: envOutput,
      GAYAX_E158_ZONED_PATH: envZoned,
    },
    async () => {
      assert.equal(outputDirectoryForRun(), path.resolve(envOutput));
      assert.equal(defaultZonedPath(), path.resolve(envZoned));
      const envWrite = await runCli(['--write'], {
        stdout: () => {},
        stderr: () => {},
      });
      assert.equal(envWrite.mode, 'write');
      assert.equal(envWrite.exitCode, 0);
      assert.equal(envWrite.outputDirectory, path.resolve(envOutput));
      assert.equal(envWrite.exactFileCount, 5);
      const envVerify = await runCli([], {
        stdout: () => {},
        stderr: () => {},
      });
      assert.equal(envVerify.mode, 'verify');
      assert.equal(envVerify.exitCode, 0);
      assert.equal(envVerify.noArg, true);
    },
  );
  const envDirect = spawnSync(process.execPath, [scriptPath, '--verify'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E158_OUTPUT_DIR: envOutput,
      GAYAX_E158_ZONED_PATH: envZoned,
    },
  });
  assert.equal(envDirect.status, 0);
  assert.equal(envDirect.stderr, '');
  assert.equal(JSON.parse(envDirect.stdout).exactFileCount, 5);
  assert.equal(fs.existsSync(absentDirectory), false);
});

test('静态只读实现边界与测试文件 LF', () => {
  const scriptText = fs.readFileSync(scriptPath, 'utf8');
  const imports = [...scriptText.matchAll(
    /^import\s.+?\sfrom\s+['"]([^'"]+)['"];?/gmu,
  )].map((match) => match[1]);
  assert.deepEqual(imports.sort(), [
    'node:crypto',
    'node:fs',
    'node:os',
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
  assert.match(scriptText, /GAYAX_E158_OUTPUT_DIR/u);
  assert.match(scriptText, /GAYAX_E158_ZONED_PATH/u);

  const testText = fs.readFileSync(testPath, 'utf8');
  assert.equal(testText.includes('\r'), false);
  assert.doesNotMatch(
    testText,
    /from\s+['"][^'"]*(?:src\/|public\/|world-renderer|legacy-mysql)[^'"]*['"]/u,
  );

  const evidence = verifyE158Evidence();
  const bundle = createE158Bundle(evidence);
  assert.equal(bundle.files.size, 5);
  assert.equal(bundle.manifestDocument.selfExcluded, true);
  assert.equal(bundle.manifestDocument.outputs['manifest.json'], undefined);
});
