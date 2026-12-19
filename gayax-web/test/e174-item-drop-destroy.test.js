import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACTION_ENTRY_SPECS,
  ARTIFACT_DIRECTORY_RELATIVE,
  ARTIFACT_NAMES,
  CLIENT_BUILDER_SPECS,
  CLIENT_BYTE_ANCHOR_SPECS,
  CLIENT_CALL_SITE_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  CORRECTIONS,
  EVIDENCE_DOCUMENT_SCHEMA,
  FIXED_TIMESTAMP,
  INPUT_SPECS,
  ISSUE,
  ITEM_TABLE_SPEC,
  MANIFEST_DOCUMENT_SCHEMA,
  MODEL_CONSTANTS,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  ROUTES,
  SCHEMA_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  SERVER_BYTE_ANCHOR_SPECS,
  SERVER_FUNCTION_SPECS,
  SERVER_STRING_SPECS,
  STATUS,
  STRING_SPECS,
  TEST_RELATIVE,
  WORK_ITEM,
  assertAllAssertionsPassed,
  assertBundleInvariants,
  checkClientAnchor,
  checkServerAnchor,
  checkServerSpan,
  createBundle,
  filePin,
  modelActionDispatch,
  modelCheckSlotItemAttribute,
  modelDestroyExecution,
  modelExpectations,
  modelPickGroundEntryGate,
  modelSaveRequest,
  modelSlotValidator,
  modelTakeDispatch,
  parseCliArgs,
  parsePe32,
  runCli,
  runE174Models,
  sha256,
  stableJson,
  verifyE174Evidence,
  verifyE174OutputArtifacts,
  writeE174Artifacts,
} from '../scripts/verify-e174-item-drop-destroy.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const scriptPath = path.resolve(
  testDirectory,
  '..',
  'scripts',
  'verify-e174-item-drop-destroy.mjs',
);

const EXPECTED_AREA_COUNTS = Object.freeze({
  'client.action': 13,
  'client.anchor': 29,
  'client.callsite': 2,
  'client.keymap': 10,
  'client.pe': 4,
  'client.span': 20,
  contract: 4,
  dependency: 36,
  'elf.anchor': 64,
  'elf.calls': 14,
  'elf.decode': 51,
  'elf.header': 4,
  'elf.span': 102,
  'elf.string': 26,
  'elf.symbol': 51,
  'model.action': 8,
  'model.attribute': 9,
  'model.audit': 2,
  'model.destroy': 9,
  'model.drop': 8,
  'model.gate': 13,
  'model.packet': 9,
  'model.pick': 30,
  'model.save': 2,
  'model.slot': 27,
  'model.take': 28,
  'model.trade': 6,
  'table.item': 7,
});

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function copyBaseline(target) {
  fs.cpSync(baselineArtifactDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
}

function loadDocuments(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')),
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

let temporaryRoot;
let baselineArtifactDirectory;
let baselineEvidence;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e174-'));
  baselineArtifactDirectory = path.join(temporaryRoot, 'artifact-baseline');
  baselineEvidence = verifyE174Evidence();
  baselineWritten = writeE174Artifacts({
    outputDirectory: baselineArtifactDirectory,
  });
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e174-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E174 固定身份、17 输入、588 断言与 Item census', () => {
  assert.equal(WORK_ITEM, 'E174');
  assert.equal(ISSUE, null);
  assert.equal(ROUND_INDEX, 155);
  assert.equal(ROUND_DATE, '2026-12-20');
  assert.equal(FIXED_TIMESTAMP, '2026-12-20T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.deepEqual(ROUTES, ['RR-16-U02', 'RR-16-U05', 'RR-16-U06']);
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e174-item-drop-destroy',
  );
  assert.equal(
    ARTIFACT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e174-item-drop-destroy/artifact',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e174-item-drop-destroy.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e174-item-drop-destroy.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-155-RR-16-U02-U05-U06-E174-手持物DropDestroyPickTake静态合同.md',
  );
  assert.deepEqual(ARTIFACT_NAMES, [
    'contract.json',
    'evidence.json',
    'manifest.json',
    'residuals.json',
    'schema.json',
  ]);
  assert.deepEqual(CONTENT_ARTIFACT_NAMES, [
    'contract.json',
    'evidence.json',
    'residuals.json',
    'schema.json',
  ]);

  assert.equal(INPUT_SPECS.length, 17);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), [
    'client_bin',
    'zoned',
    'item_frm',
    'item_myd',
    'strdef',
    'legacy_mysql_helper',
    'e161_script',
    'e106_evidence',
    'e106_report',
    'e109_evidence',
    'e109_report',
    'e118_evidence',
    'e118_report',
    'e102_contract',
    'e102_evidence',
    'e102_report',
    'w052b_report',
  ]);
  assert.equal(new Set(INPUT_SPECS.map((spec) => spec.logicalPath)).size, 17);
  assert.equal(
    INPUT_SPECS.reduce((total, spec) => total + spec.bytes, 0),
    19_812_138,
  );
  assert.equal(
    INPUT_SPECS.reduce((total, spec) => total + spec.lines, 0),
    89_910,
  );

  assert.deepEqual(
    CLIENT_BUILDER_SPECS.map((spec) => [
      spec.id,
      spec.opcode,
      spec.declaredLength,
      spec.wireBytes,
      spec.payloadBytes,
    ]),
    [
      ['pick', 0x8013, 10, 14, 6],
      ['take', 0x8030, 8, 12, 4],
      ['drop', 0x8029, 6, 10, 2],
      ['destroy', 0x802f, 6, 10, 2],
    ],
  );
  assert.equal(CLIENT_CALL_SITE_SPECS.length, 10);
  assert.equal(ACTION_ENTRY_SPECS.length, 6);
  assert.equal(SERVER_FUNCTION_SPECS.length, 51);
  assert.equal(CLIENT_BYTE_ANCHOR_SPECS.length, 29);
  assert.equal(SERVER_BYTE_ANCHOR_SPECS.length, 64);
  assert.equal(STRING_SPECS.length, 17);
  assert.equal(SERVER_STRING_SPECS.length, 8);
  assert.equal(CORRECTIONS.length, 5);
  assert.equal(RESIDUALS.length, 13);

  assert.equal(ITEM_TABLE_SPEC.recordLength, 882);
  assert.equal(ITEM_TABLE_SPEC.columnCount, 97);
  assert.equal(ITEM_TABLE_SPEC.rowCount, 11_761);
  assert.equal(ITEM_TABLE_SPEC.noDropRows, 315);
  assert.deepEqual(ITEM_TABLE_SPEC.noDropByCategory, {
    accessory: 2,
    armor: 215,
    scroll: 12,
    weapon: 86,
  });
  assert.deepEqual(ITEM_TABLE_SPEC.featureRows, {
    crafted: 3403,
    disposable: 354,
    lore: 694,
    no_drop: 315,
    no_rent: 21,
    nopick: 29,
    stackable: 1297,
    throwable: 0,
  });

  assert.deepEqual(READONLY_BOUNDARY, {
    staticOnly: true,
    runtimeClaim: false,
    liveCapture: false,
    networkAccess: false,
    sourceBinaryExecuted: false,
    databaseAccessed: false,
    serviceStartedOrStopped: false,
    guiUsed: false,
    productCodeModified: false,
    existingEvidenceModified: false,
    liveServerClaimed: false,
    productionEquivalentClaimed: false,
    gitHistoryModified: false,
    sharedIndexesModified: false,
    subagentsUsed: 1,
  });

  assert.equal(baselineEvidence.verification.assertionsCount, 588);
  assert.equal(baselineEvidence.verification.staticAssertions, 437);
  assert.equal(baselineEvidence.verification.modelAssertions, 151);
  assert.equal(baselineEvidence.verification.passedAssertions, 588);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 588);
  assert.deepEqual(baselineEvidence.verification.failedAssertionIds, []);
  assert.deepEqual(
    baselineEvidence.verification.areas,
    EXPECTED_AREA_COUNTS,
  );
});

test('E174 151 个确定性模型与关键状态边界', () => {
  const models = runE174Models();
  const expectations = modelExpectations(models);
  assert.equal(expectations.length, 151);
  assert.equal(new Set(expectations.map((entry) => entry.id)).size, 151);
  assert.equal(baselineEvidence.modelEvidence.expectationCount, 151);
  for (const expectation of expectations) {
    assert.deepEqual(
      expectation.actual,
      expectation.expected,
      expectation.id,
    );
  }

  assert.deepEqual(MODEL_CONSTANTS.pickGroundDistanceError, {
    arg: 0x10,
    code: 0x81,
  });
  assert.equal(MODEL_CONSTANTS.pickGroundSpawnTypeMask, 0x0a);
  assert.equal(MODEL_CONSTANTS.pickGroundDistance, 100);

  assert.deepEqual(
    modelPickGroundEntryGate({
      distance2: 100,
      spawnTypeMasked: 0x0a,
    }),
    { allowed: true, error: null, reason: null },
  );
  assert.deepEqual(
    modelPickGroundEntryGate({
      distance2: 100.01,
      spawnTypeMasked: 0x0a,
    }),
    {
      allowed: false,
      error: { arg: 0x10, code: 0x81 },
      reason: 'distance-greater-than-100',
    },
  );
  assert.equal(
    modelPickGroundEntryGate({
      distance2: Number.NaN,
      spawnTypeMasked: 0x0a,
    }).allowed,
    true,
  );
  assert.deepEqual(modelSlotValidator(6, 5), {
    mutated: true,
    original: 5,
    result: 1,
    slotNoAfter: 4,
  });

  const outerNoDrop = {
    attribute: 2,
    category: 1,
    innerCount: 0,
  };
  assert.equal(
    modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: outerNoDrop,
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    1,
  );
  assert.equal(
    modelCheckSlotItemAttribute({
      bagInnerItems: [],
      mask: 2,
      outerItem: { ...outerNoDrop, attribute: 0 },
      slotNo: 0,
      slotType: 5,
      spawnTypeMasked: 2,
    }),
    0,
  );

  assert.equal(
    modelDestroyExecution({
      deleteCount: 1,
      spawn: { flags170: 0, state184: 2, substate188: 13 },
    }).outcome,
    'success',
  );
  assert.equal(
    modelDestroyExecution({
      deleteCount: 0,
    }).outcome,
    'delete-returned-zero-after-audit',
  );
  assert.equal(
    modelDestroyExecution({
      attributeCheck: 1,
      deleteCount: 1,
    }).outcome,
    'success',
  );
  assert.equal(
    modelTakeDispatch({
      casting: true,
      slotType: 6,
      slotIndex: 5,
    }).response?.slotIndex,
    4,
  );
  assert.equal(
    modelSaveRequest({
      currentPulse: 0,
      dirtyFlags: 0,
      pulse: 1234,
    }).nextPulse,
    1234,
  );
  assert.deepEqual(models.dropFlowCases.success.dbLog, {
    action: 0x04,
    cause: 0x0b,
    object: 'held-instance-id',
    objectType: 2,
  });
  assert.deepEqual(
    modelDestroyExecution({ deleteCount: 1 }).dbLog,
    {
      action: 0x04,
      cause: 0x0f,
      object: 'held-instance-id',
      objectType: 2,
      queryOk: true,
      returnValue: 0,
    },
  );
  assert.equal(modelActionDispatch(0x300b).builder, null);
  assert.equal(
    modelActionDispatch(0x300c, {
      playerGate9c56Nonzero: true,
      playerSpawnPresent: true,
    }).builder,
    'destroy',
  );
  assert.equal(models.packetCases.pick.hex, '8cb30a0013803412cdab05ff2211');
  assert.equal(models.packetCases.queryPickNoDrop.hex, '8cb30800f600785644332211');
});

test('E174 客户端分支器、服务端锚点、Item 表与残余边界一致', () => {
  const evidence = baselineEvidence;
  const client = evidence.staticEvidence.client;
  const server = evidence.staticEvidence.server;
  const item = evidence.staticEvidence.tables.item;

  assert.deepEqual(
    client.builders.map((entry) => [
      entry.id,
      entry.address,
      entry.opcode,
      entry.wireBytes,
    ]),
    [
      ['pick', '0x00450bd0', '0x8013', 14],
      ['take', '0x00450c50', '0x8030', 12],
      ['drop', '0x00450cd0', '0x8029', 10],
      ['destroy', '0x00452320', '0x802f', 10],
    ],
  );
  assert.deepEqual(
    Object.fromEntries(
      ['drop', 'destroy', 'pick', 'take'].map((builder) => [
        builder,
        client.callSites.filter((entry) => entry.builder === builder).length,
      ]),
    ),
    { drop: 1, destroy: 1, pick: 6, take: 2 },
  );
  assert.equal(client.keymap.sourceRows, 47);
  assert.equal(client.keymap.runtimeRows, 78);
  assert.equal(client.keymap.conflict.row39.action, '0x300b');
  assert.equal(client.keymap.conflict.row39.name, 'Destroy');
  assert.equal(client.keymap.conflict.row40.action, '0x3015');
  assert.equal(client.keymap.conflict.row40.name, 'Screenshot');
  assert.equal(client.keymap.conflict.heldDestroyCommand, '0x300c');
  assert.equal(client.keymap.conflict.status, 'open');
  assert.equal(
    client.actionDispatch.chain.action0x300c.builder,
    'destroy',
  );
  assert.deepEqual(
    client.actionDispatch.chain.action0x3015.promptStringIds,
    [0x331, 0x330],
  );
  assert.equal(client.actionDispatch.chain.action0x302b.extraArg, 12);
  assert.equal(client.actionDispatch.chain.action0x302e.builder, null);
  assert.deepEqual(client.pe.textSection, {
    fileOffset: 4096,
    rawSize: 2_543_616,
    sha256: '20329a5dc5f17011d95a4ad85d8aebcc904eedc89989a193f3b009a6d3b16826',
    virtualAddress: '0x00401000',
    virtualSize: 2_541_922,
  });

  assert.deepEqual(
    {
      sectionHeaderCount: server.header.sectionHeaderCount,
      symbolCount: server.header.symbolCount,
      textFunctionSymbolCount: server.header.textFunctionSymbolCount,
      type: server.header.type,
    },
    {
      sectionHeaderCount: 29,
      symbolCount: 3862,
      textFunctionSymbolCount: 2982,
      type: 2,
    },
  );
  assert.equal(server.functions.length, 51);
  assert.equal(server.anchors.length, 64);
  assert.equal(server.calls.length, 14);
  assert.ok(server.calls.every((entry) => entry.matched));
  assert.ok(server.functions.every((entry) => entry.matched));
  assert.equal(server.strings.length, 8);
  assert.equal(evidence.staticEvidence.strings.length, 17);

  assert.deepEqual(item.geometry, {
    columnCount: 97,
    physicalRows: 11_761,
    recordLength: 882,
    rowCount: 11_761,
    stateCounts: { 255: 11_761 },
  });
  assert.equal(item.noDropRows, 315);
  assert.deepEqual(item.noDropByCategory, {
    accessory: 2,
    armor: 215,
    scroll: 12,
    weapon: 86,
  });
  assert.deepEqual(item.featureRows, ITEM_TABLE_SPEC.featureRows);

  assert.deepEqual(
    evidence.staticEvidence.corrections.map((entry) => entry.id),
    ['E174-C01', 'E174-C02', 'E174-C03', 'E174-C04', 'E174-C05'],
  );
  assert.deepEqual(
    RESIDUALS.map((entry) => entry.id),
    Array.from({ length: 13 }, (_, index) =>
      `E174-R${String(index + 1).padStart(2, '0')}`),
  );
  assert.match(RESIDUALS[0].question, /0x300b/);
  assert.match(RESIDUALS[0].question, /0x300c/);
  assert.match(RESIDUALS[2].question, /no_drop/);
});

test('E174 五文件 canonical JSON、manifest 自排除与只读 verify', () => {
  const entries = fs
    .readdirSync(baselineArtifactDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  assert.deepEqual(
    entries.map((entry) => entry.name),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.ok(entries.every((entry) => entry.isFile()));

  const documents = loadDocuments(baselineArtifactDirectory);
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineArtifactDirectory, name));
    const raw = buffer.toString('utf8');
    assert.equal(stableJson(JSON.parse(raw)), raw, name);
    assert.deepEqual(baselineWritten.filePins[name], filePin(buffer));
    assert.equal(filePin(buffer).sha256, sha256(buffer));
  }
  assert.equal(documents['schema.json'].schema, SCHEMA_DOCUMENT_SCHEMA);
  assert.equal(documents['contract.json'].schema, CONTRACT_DOCUMENT_SCHEMA);
  assert.equal(documents['evidence.json'].schema, EVIDENCE_DOCUMENT_SCHEMA);
  assert.equal(documents['residuals.json'].schema, RESIDUALS_DOCUMENT_SCHEMA);
  assert.equal(documents['manifest.json'].schema, MANIFEST_DOCUMENT_SCHEMA);

  const residuals = documents['residuals.json'];
  assert.equal(residuals.allOpen, true);
  assert.equal(residuals.counts.total, 13);
  assert.equal(residuals.counts.open, 13);
  assert.ok(residuals.residuals.every((entry) => entry.status === 'open'));
  assert.deepEqual(residuals.openIds, RESIDUALS.map((entry) => entry.id));

  const contract = documents['contract.json'];
  assert.equal(contract.status, 'B-partial');
  assert.equal(contract.routes.length, 3);
  assert.equal(
    contract.destroyContract.noDropContract.checkSlotItemAttributeCalled,
    false,
  );
  assert.match(
    contract.pickContract.gates.lootQueryOnly,
    /DoQueryPickNoDrop/,
  );
  assert.match(contract.pickContract.gates.lootType12, /skips/);
  assert.match(
    contract.pickContract.inheritedEntryGates.ground,
    /0x0a/,
  );
  assert.match(
    contract.persistenceAndAudit.requestSavePlayerItem.behavior,
    /does not synchronously write DB/,
  );
  assert.deepEqual(contract.persistenceAndAudit.dbLog.drop, {
    action: 0x04,
    cause: 0x0b,
    object: 'held instance ID',
    objectType: 2,
  });
  assert.deepEqual(contract.persistenceAndAudit.dbLog.destroy, {
    action: 0x04,
    cause: 0x0f,
    object: 'held instance ID',
    objectType: 2,
  });
  assert.equal(
    contract.clientRouting.keymap.observedConflict.status,
    'open',
  );
  assert.equal(contract.functionInventory.length, 51);
  assert.equal(contract.clientBuilderInventory.length, 4);
  assert.equal(contract.reviewBlockers.length, 13);
  assert.ok(contract.reviewBlockers.every((entry) => entry.status === 'open'));

  const evidenceDocument = documents['evidence.json'];
  assert.equal(evidenceDocument.verification.assertionsCount, 588);
  assert.equal(evidenceDocument.verification.failedAssertions, 0);
  assert.equal(evidenceDocument.modelEvidence.expectationCount, 151);
  assert.equal(evidenceDocument.staticEvidence.tables.item.noDropRows, 315);
  assert.equal(
    evidenceDocument.staticEvidence.server.functions.length,
    51,
  );

  const manifest = documents['manifest.json'];
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.issue, null);
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(
    manifest.script.sha256,
    filePin(fs.readFileSync(scriptPath)).sha256,
  );
  assert.equal(manifest.inputs.count, 17);
  assert.equal(manifest.evidenceSummary.assertionsTotal, 588);
  assert.equal(manifest.evidenceSummary.assertionsFailed, 0);
  assert.equal(manifest.evidenceSummary.residualsOpen, 13);
  assert.equal(manifest.contractSummary.destroyChecksNoDrop, false);
  assert.equal(manifest.evidenceSummary.noDropRows, 315);
  assert.equal(manifest.contractSummary.webCompatibilityEquivalent, false);
  assert.equal(manifest.deliverables.test.logicalPath, TEST_RELATIVE);
  assert.equal(manifest.deliverables.report.logicalPath, REPORT_RELATIVE);
  assert.equal(
    documents['schema.json'].inventoryContract.modelFixtures,
    151,
  );
  assert.equal(
    documents['schema.json'].inventoryContract.itemNoDropRows,
    315,
  );

  const schemaBefore = fs.readFileSync(
    path.join(baselineArtifactDirectory, 'schema.json'),
  );
  const statBefore = fs.statSync(
    path.join(baselineArtifactDirectory, 'schema.json'),
  );
  let verifyText = '';
  const cliVerify = runCli([], {
    outputDirectory: baselineArtifactDirectory,
    stdout: (text) => {
      verifyText += text;
    },
    stderr: () => {},
  });
  assert.equal(cliVerify.exitCode, 0);
  assert.equal(cliVerify.mode, 'verify');
  assert.equal(cliVerify.noArg, true);
  assert.equal(cliVerify.exactFileCount, 5);
  assert.equal(cliVerify.verification.assertions, 588);
  assert.equal(cliVerify.contractSummary.residualsOpen, 13);
  assert.match(verifyText, /"noArg":true/);
  assert.deepEqual(
    fs.readFileSync(path.join(baselineArtifactDirectory, 'schema.json')),
    schemaBefore,
  );
  assert.equal(
    fs.statSync(path.join(baselineArtifactDirectory, 'schema.json')).mtimeMs,
    statBefore.mtimeMs,
  );
});

test('E174 CLI 参数、两次 --write stdout 与文件哈希稳定', () => {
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
  assert.throws(() => parseCliArgs('--verify'), /argv must be an array/);
  assert.throws(() => parseCliArgs(['--bogus']), /unknown or positional/);
  assert.throws(() => parseCliArgs(['positional']), /unknown or positional/);
  assert.throws(() => parseCliArgs(['--verify', '--verify']), /duplicate/);
  assert.throws(
    () => parseCliArgs(['--verify', '--write']),
    /cannot be combined/,
  );
  assert.throws(
    () => parseCliArgs(['--help', '--verify']),
    /cannot be combined/,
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
  assert.match(helpOutput, /--write/);
  assert.match(helpOutput, /artifact\//);
  assert.match(helpOutput, /No arguments/);

  for (const { args, message } of [
    { args: ['--bogus'], message: /unknown or positional/ },
    { args: ['--verify', '--write'], message: /cannot be combined/ },
    { args: ['--help', '--write'], message: /cannot be combined/ },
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

  const cliWriteDirectory = path.join(temporaryRoot, 'cli-double-write');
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
  assert.equal(first.doubleWriteStable, true);
  assert.equal(first.readbackPasses, 2);
  assert.equal(first.verification.assertions, 588);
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
  assert.equal(second.doubleWriteStable, true);
  assert.equal(secondStdout, firstStdout);
  assert.deepEqual(pinDirectory(cliWriteDirectory), firstPins);
  assert.deepEqual(loadDocuments(cliWriteDirectory), loadDocuments(baselineArtifactDirectory));
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
});

test('E174 缺失、额外、目录、junction 与不安全写目标均拒绝', () => {
  const missingDirectory = path.join(temporaryRoot, 'missing-output');
  assert.throws(
    () =>
      verifyE174OutputArtifacts({ outputDirectory: missingDirectory }),
    /artifact directory is missing/,
  );

  const missingFile = path.join(temporaryRoot, 'missing-file-output');
  copyBaseline(missingFile);
  fs.unlinkSync(path.join(missingFile, 'schema.json'));
  assert.throws(
    () => verifyE174OutputArtifacts({ outputDirectory: missingFile }),
    /missing artifact entries: schema\.json/,
  );

  const extra = path.join(temporaryRoot, 'extra-output');
  copyBaseline(extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyE174OutputArtifacts({ outputDirectory: extra }),
    /unexpected artifact entries: extra\.txt/,
  );

  const nested = path.join(temporaryRoot, 'nested-output');
  copyBaseline(nested);
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () => verifyE174OutputArtifacts({ outputDirectory: nested }),
    /non-regular artifact entries: subdir/,
  );

  const linkedEntry = path.join(temporaryRoot, 'linked-entry-output');
  copyBaseline(linkedEntry);
  const linkTarget = path.join(temporaryRoot, 'entry-link-target');
  fs.mkdirSync(linkTarget);
  fs.writeFileSync(path.join(linkTarget, 'placeholder.txt'), 'x');
  fs.rmSync(path.join(linkedEntry, 'residuals.json'));
  createDirectoryLink(linkTarget, path.join(linkedEntry, 'residuals.json'));
  assert.throws(
    () => verifyE174OutputArtifacts({ outputDirectory: linkedEntry }),
    /non-regular artifact entries: residuals\.json/,
  );

  const rootLinkTarget = path.join(temporaryRoot, 'root-link-target');
  const rootLinkPath = path.join(temporaryRoot, 'root-link-output');
  fs.mkdirSync(rootLinkTarget);
  createDirectoryLink(rootLinkTarget, rootLinkPath);
  assert.throws(
    () => verifyE174OutputArtifacts({ outputDirectory: rootLinkPath }),
    /symlink-or-junction/,
  );
  assert.throws(
    () => writeE174Artifacts({ outputDirectory: rootLinkPath }),
    /symlink-or-junction/,
  );
  assert.deepEqual(fs.readdirSync(rootLinkTarget), []);

  const unsafeExtra = path.join(temporaryRoot, 'unsafe-extra-output');
  fs.mkdirSync(unsafeExtra);
  fs.writeFileSync(path.join(unsafeExtra, 'keep.txt'), 'keep');
  assert.throws(
    () => writeE174Artifacts({ outputDirectory: unsafeExtra }),
    /unexpected artifact entries: keep\.txt/,
  );
  assert.deepEqual(fs.readdirSync(unsafeExtra), ['keep.txt']);

  const unsafeNested = path.join(temporaryRoot, 'unsafe-nested-output');
  fs.mkdirSync(path.join(unsafeNested, 'nested'), { recursive: true });
  assert.throws(
    () => writeE174Artifacts({ outputDirectory: unsafeNested }),
    /non-regular artifact entries: nested/,
  );
  assert.deepEqual(fs.readdirSync(unsafeNested), ['nested']);

  const unsafeFile = path.join(temporaryRoot, 'unsafe-file-output');
  fs.writeFileSync(unsafeFile, 'not-a-directory');
  assert.throws(
    () => writeE174Artifacts({ outputDirectory: unsafeFile }),
    /path is not a directory/,
  );
  assert.equal(fs.readFileSync(unsafeFile, 'utf8'), 'not-a-directory');
});

test('E174 篡改产物、客户端锚点、服务端锚点与 span 均拒绝', () => {
  const tampered = path.join(temporaryRoot, 'tampered-output');
  copyBaseline(tampered);
  const evidencePath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(evidencePath);
  fs.writeFileSync(evidencePath, Buffer.concat([original, Buffer.from(' ')]));
  assert.throws(
    () => verifyE174OutputArtifacts({ outputDirectory: tampered }),
    /evidence\.json byte mismatch/,
  );
  const repaired = writeE174Artifacts({ outputDirectory: tampered });
  assert.equal(repaired.mode, 'write');
  assert.equal(repaired.exactFileCount, 5);
  assert.deepEqual(
    fs.readFileSync(evidencePath),
    fs.readFileSync(path.join(baselineArtifactDirectory, 'evidence.json')),
  );
  assert.equal(
    verifyE174OutputArtifacts({ outputDirectory: tampered }).exactFileCount,
    5,
  );

  const clientSpec = INPUT_SPECS.find((spec) => spec.id === 'client_bin');
  const clientBuffer = fs.readFileSync(clientSpec.filePath);
  const clientPe = parsePe32(clientBuffer);
  const clientAnchor = CLIENT_BYTE_ANCHOR_SPECS[0];
  assert.equal(
    checkClientAnchor(clientBuffer, clientAnchor, clientPe).matched,
    true,
  );
  const clientTampered = Buffer.from(clientBuffer);
  const clientOffset = clientPe.mapVirtual(clientAnchor.address, 1);
  clientTampered[clientOffset] ^= 0xff;
  assert.equal(
    checkClientAnchor(
      clientTampered,
      clientAnchor,
      parsePe32(clientTampered),
    ).matched,
    false,
  );

  const serverSpec = INPUT_SPECS.find((spec) => spec.id === 'zoned');
  const serverBuffer = fs.readFileSync(serverSpec.filePath);
  const serverSpan = SERVER_FUNCTION_SPECS[0];
  assert.equal(checkServerSpan(serverBuffer, serverSpan).matched, true);
  const spanTampered = Buffer.from(serverBuffer);
  spanTampered[serverSpan.address - 0x08048000] ^= 0xff;
  assert.equal(checkServerSpan(spanTampered, serverSpan).matched, false);

  const serverAnchor = SERVER_BYTE_ANCHOR_SPECS[0];
  assert.equal(checkServerAnchor(serverBuffer, serverAnchor).matched, true);
  const anchorTampered = Buffer.from(serverBuffer);
  anchorTampered[serverAnchor.address - 0x08048000] ^= 0xff;
  assert.equal(
    checkServerAnchor(anchorTampered, serverAnchor).matched,
    false,
  );

  const wrongAssertions = baselineEvidence.verification.assertions.map(
    (entry) => (entry.pass ? { ...entry, pass: false } : entry),
  );
  assert.throws(
    () => assertAllAssertionsPassed(wrongAssertions),
    /assertion gate failed:/,
  );
  assert.throws(() => assertAllAssertionsPassed(null), /assertions必须是数组/);

  const badBundle = {
    manifest: baselineEvidence.verification,
    files: new Map(),
    evidence: baselineEvidence,
    residualsDocument: {},
    schemaDocument: {},
    contractDocument: {},
  };
  assert.throws(
    () => assertBundleInvariants(badBundle),
    /E174 manifest root declaration mismatch/,
  );

  const bundle = createBundle();
  bundle.manifest.workItem = 'E999';
  assert.throws(
    () => assertBundleInvariants(bundle),
    /E174 manifest root declaration mismatch/,
  );
});
