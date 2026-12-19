import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  BYTE_ANCHOR_SPECS,
  CALL_EDGE_SPECS,
  CONSTANT_SPECS,
  CONTENT_ARTIFACT_NAMES,
  CONTRACT_DOCUMENT_SCHEMA,
  E153_HITPOINT_CORRECTION,
  E170_ERROR_CODES,
  EFFECT0_ITEMS,
  EFFECT40_ITEMS,
  ELEMENTAL_HEAL_ITEMS,
  EVIDENCE_DOCUMENT_SCHEMA,
  FIXED_TIMESTAMP,
  FUNCTION_SPECS,
  INPUT_SPECS,
  ISSUE,
  MANIFEST_DOCUMENT_SCHEMA,
  MODEL_CONSTANTS,
  OUTPUT_DIRECTORY_RELATIVE,
  READONLY_BOUNDARY,
  REPORT_RELATIVE,
  RESET_SKILL_ITEMS,
  RESIDUALS,
  RESIDUALS_DOCUMENT_SCHEMA,
  ROUND_DATE,
  ROUND_INDEX,
  SCHEMA_DOCUMENT_SCHEMA,
  SCRIPT_RELATIVE,
  SECTION_SPECS,
  STATUS,
  STRING_SPECS,
  TABLE_SPECS,
  TARGET_ART_SPECS,
  TARGET_INVENTORY_ITEMS,
  TARGET_ITEM_SPECS,
  TEST_RELATIVE,
  TEXT_CENSUS_SPEC,
  WORK_ITEM,
  ZONE_TARGET_SPEC,
  assertAllAssertionsPassed,
  assertBundleInvariants,
  artZoneTypeFromDatabase,
  filePin,
  modelArtZoneGate,
  modelDiceRoll,
  modelEffect40SummonHorse,
  modelExpectations,
  modelGeneralHitpoint,
  modelHealdmg,
  modelItemConsumption,
  modelItemProcCategoryGate,
  modelResetskill,
  parseCliArgs,
  runCli,
  runE170Models,
  sha256,
  stableJson,
  verifyInventoryEffectsEvidence,
  verifyInventoryEffectsOutputArtifacts,
  writeInventoryEffectsArtifacts,
} from '../scripts/verify-e170-inventory-effects-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(testDirectory, '..');
const scriptPath = path.join(
  webRoot,
  'scripts',
  'verify-e170-inventory-effects-static.mjs',
);
const testPath = path.join(
  webRoot,
  'test',
  'e170-inventory-effects-static.test.js',
);

const EXPECTED_AREA_COUNTS = Object.freeze({
  dependency: 20,
  'elf.anchor': 66,
  'elf.call': 64,
  'elf.constant': 9,
  'elf.decode': 27,
  'elf.header': 6,
  'elf.program-header': 3,
  'elf.section': 6,
  'elf.span': 27,
  'elf.string': 2,
  'elf.symbol': 7,
  'model.consumption': 21,
  'model.dice': 8,
  'model.effect40': 2,
  'model.gate': 16,
  'model.healdmg': 28,
  'model.hitpoint': 6,
  'model.manaburn': 8,
  'model.resetskill': 14,
  'model.resist': 9,
  'table.art': 28,
  'table.geometry': 6,
  'table.identity': 3,
  'table.item': 29,
  'table.schema': 3,
  'table.zoneData': 5,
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

function loadDocuments(directory) {
  return Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')),
    ]),
  );
}

let temporaryRoot;
let baselineOutputDirectory;
let baselineEvidence;
let baselineWritten;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e170-'));
  baselineOutputDirectory = path.join(temporaryRoot, 'output-baseline');
  baselineEvidence = verifyInventoryEffectsEvidence();
  baselineWritten = writeInventoryEffectsArtifacts({
    outputDirectory: baselineOutputDirectory,
  });
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e170-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E170 固定身份、19 输入、26/23 行与 423 断言 census', () => {
  assert.equal(WORK_ITEM, 'E170');
  assert.equal(ISSUE, null);
  assert.equal(ROUND_INDEX, 152);
  assert.equal(ROUND_DATE, '2026-12-19');
  assert.equal(FIXED_TIMESTAMP, '2026-12-19T00:00:00.000Z');
  assert.equal(STATUS, 'B-partial');
  assert.equal(
    OUTPUT_DIRECTORY_RELATIVE,
    'gayax-web/output/reverse-e170-inventory-effects-static',
  );
  assert.equal(
    SCRIPT_RELATIVE,
    'gayax-web/scripts/verify-e170-inventory-effects-static.mjs',
  );
  assert.equal(
    TEST_RELATIVE,
    'gayax-web/test/e170-inventory-effects-static.test.js',
  );
  assert.equal(
    REPORT_RELATIVE,
    'Gayax逆向知识库/06-分析轮次/2026-12-19-152-RR-11-E170-背包物品效果施放与区门消耗状态机静态闭环.md',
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
  assert.equal(INPUT_SPECS.length, 19);
  assert.deepEqual(INPUT_SPECS.map((spec) => spec.id), [
    'zoned',
    'item_frm',
    'item_myd',
    'zonedata_frm',
    'zonedata_myd',
    'art_frm',
    'art_myd',
    'legacy_mysql_helper',
    'e153_script',
    'e153_contract',
    'e153_evidence',
    'e153_residuals',
    'e153_report',
    'e164_script',
    'e164_contract',
    'e164_evidence',
    'e164_residuals',
    'e164_report',
    'e161_script',
  ]);
  assert.equal(
    INPUT_SPECS.reduce((total, spec) => total + spec.bytes, 0),
    19_358_235,
  );
  assert.equal(
    INPUT_SPECS.reduce((total, spec) => total + spec.lines, 0),
    117_605,
  );

  assert.equal(SECTION_SPECS.length, 6);
  assert.equal(FUNCTION_SPECS.length, 27);
  assert.equal(CONSTANT_SPECS.length, 9);
  assert.equal(STRING_SPECS.length, 2);
  assert.equal(BYTE_ANCHOR_SPECS.length, 66);
  assert.equal(CALL_EDGE_SPECS.length, 63);
  assert.equal(RESIDUALS.length, 7);
  assert.equal(TEXT_CENSUS_SPEC.textFunctionCount, 2_982);
  assert.equal(TEXT_CENSUS_SPEC.instructionCount, 301_102);
  assert.equal(TEXT_CENSUS_SPEC.directCallCount, 19_014);

  assert.deepEqual(TABLE_SPECS.item.stateCounts, { 255: 11_761 });
  assert.deepEqual(TABLE_SPECS.zoneData.stateCounts, { 255: 55 });
  assert.deepEqual(TABLE_SPECS.art.stateCounts, { 253: 2_155, 255: 1_734 });
  assert.equal(ZONE_TARGET_SPEC.totalRows, 55);
  assert.equal(ZONE_TARGET_SPEC.oddRowsSorted.length, 12);

  assert.equal(TARGET_INVENTORY_ITEMS.length, 26);
  assert.equal(TARGET_ITEM_SPECS.length, 26);
  assert.equal(EFFECT0_ITEMS.length, 7);
  assert.equal(ELEMENTAL_HEAL_ITEMS.length, 6);
  assert.equal(RESET_SKILL_ITEMS.length, 2);
  assert.equal(EFFECT40_ITEMS.length, 11);
  assert.equal(TARGET_ART_SPECS.length, 23);
  assert.equal(new Set(TARGET_ART_SPECS.map((row) => row.artId)).size, 23);
  assert.equal(TARGET_ITEM_SPECS.find((row) => row.itemId === 1983).chargeMaxCounter, -1);
  assert.equal(
    TARGET_ITEM_SPECS.find((row) => row.itemId === 1983).nameEn,
    'War Cry of Battlefield',
  );
  assert.ok(
    TARGET_ART_SPECS.filter((row) => row.group === 'effect0-firework')
      .every((row) => row.animations.start === 176),
  );
  assert.ok(
    TARGET_ART_SPECS.filter((row) => row.group === 'effect40-buff23')
      .every(
        (row) =>
          row.animations.start === 113
          && row.animations.charge === 114
          && row.animations.cast === 176,
      ),
  );

  assert.deepEqual(READONLY_BOUNDARY, {
    sourceBinaryExecuted: false,
    networkUsed: false,
    sshUsed: false,
    databaseAccessed: false,
    serviceStartedOrStopped: false,
    guiUsed: false,
    productCodeModified: false,
    existingEvidenceModified: false,
    sharedIndexesModified: false,
    gitHistoryModified: false,
    issueModified: false,
    subagentsSpawned: true,
  });

  assert.equal(baselineEvidence.verification.assertionsCount, 423);
  assert.equal(baselineEvidence.verification.staticAssertions, 311);
  assert.equal(baselineEvidence.verification.modelAssertions, 112);
  assert.equal(baselineEvidence.verification.passedAssertions, 423);
  assert.equal(baselineEvidence.verification.failedAssertions, 0);
  assert.equal(baselineEvidence.verification.uniqueAssertionIds, 423);
  assert.deepEqual(baselineEvidence.verification.failedAssertionIds, []);
  assert.deepEqual(
    baselineEvidence.verification.areas,
    EXPECTED_AREA_COUNTS,
  );
  assert.equal(
    Object.values(baselineEvidence.verification.areas).reduce(
      (total, count) => total + count,
      0,
    ),
    423,
  );

  assert.deepEqual(MODEL_CONSTANTS, {
    f32OneHundredth: Math.fround(0.01),
    f32Half: Math.fround(0.5),
    f32TwoHundredths: Math.fround(0.02),
    f64TwoPow31: 2_147_483_648,
    f64HateFactor: 0.7,
    f64Half: 0.5,
  });
  assert.equal(E153_HITPOINT_CORRECTION.fixture.correctedResult, 1);
  assert.match(E153_HITPOINT_CORRECTION.correctedFormula, /interpolated/);
});

test('E170 112 个确定性模型期望、边界门与 fail-closed 错误', () => {
  const models = runE170Models();
  const expectations = modelExpectations(models);
  assert.equal(expectations.length, 112);
  assert.equal(new Set(expectations.map((entry) => entry.id)).size, 112);
  for (const expectation of expectations) {
    assert.deepEqual(
      expectation.actual,
      expectation.expected,
      expectation.id,
    );
  }
  assert.equal(baselineEvidence.modelEvidence.expectationCount, 112);
  assert.deepEqual(
    baselineEvidence.modelEvidence.models.hitpointCases.correctionFixture,
    { legacy: 0, corrected: 1 },
  );
  assert.equal(
    models.consumptionCases.unlimited1983.chargeAfterWord,
    0xffff,
  );
  assert.equal(models.consumptionCases.byte255IsNotSentinel.chargeAfterWord, 254);
  assert.equal(models.gateCases.packetSeven.allowed, true);
  assert.equal(models.gateCases.packetEight.allowed, false);
  assert.equal(models.healdmgCases.hostileKill.damageAfterSiege, -225);
  assert.equal(models.effect40EarlyReturn.reason, 'minimum-zero-early-return');

  assert.deepEqual(
    modelItemProcCategoryGate({ itemProcCategoryRaw: 4, packetCategory: 5 }),
    {
      raw: 4,
      runtime: 3,
      packetCategory: 5,
      packetGatePassed: true,
      runtimeGatePassed: true,
      allowed: true,
      rule: 'runtime-3-requires-packet-5..7',
    },
  );
  assert.equal(
    modelItemProcCategoryGate({
      itemProcCategoryRaw: 4,
      packetCategory: 4,
    }).allowed,
    false,
  );
  assert.deepEqual(
    modelArtZoneGate({ artZonetypeRaw: 3, zoneType: 5 }),
    {
      rawZonetype: 3,
      runtimeZonetype: 2,
      zoneType: 5,
      zoneTypeBit0: 1,
      allowed: false,
      badArt: 0x17,
      rule: 'outdoor-runtime-2-requires-even-zone-type',
    },
  );
  assert.throws(
    () => artZoneTypeFromDatabase(4),
    (error) => error.code === E170_ERROR_CODES.ART_ZONE_TYPE_INVALID,
  );

  assert.equal(
    modelItemConsumption({
      itemCategory: 9,
      chargeRaw: 1,
      stackCount: 1,
      packetCategory: 5,
      slot: 2,
      shortcutIdentity: 3,
      hasSession: true,
    }).recordCleared,
    true,
  );
  assert.throws(
    () =>
      modelItemConsumption({
        itemCategory: 9,
        chargeRaw: 1,
        stackCount: 1,
        packetCategory: 4,
      }),
    (error) =>
      error.code === E170_ERROR_CODES.SCROLL_PACKET_CATEGORY_UNMAPPED,
  );
  assert.equal(
    modelItemConsumption({
      itemCategory: 13,
      chargeRaw: 0x00ff,
      packetCategory: 5,
      slot: 0,
      hasSession: true,
    }).saved,
    true,
  );
  assert.equal(
    modelItemConsumption({
      itemCategory: 13,
      chargeRaw: -1,
      packetCategory: 5,
      slot: 0,
      hasSession: true,
    }).saved,
    false,
  );

  assert.equal(
    modelGeneralHitpoint({ tableValue: 100, stat: 40, amount: 15, minSkillValue: 2, min: -25, max: 10 }),
    1,
  );
  assert.throws(
    () => modelGeneralHitpoint({ tableValue: 100, stat: 40 }),
    (error) =>
      error.code === E170_ERROR_CODES.HITPOINT_INTERPOLATED_REQUIRED,
  );
  assert.equal(modelDiceRoll({ n: 1, sides: 2, rolls: [0x20000000] }), 2);
  assert.equal(modelDiceRoll({ n: 1, sides: 2, rolls: [0x60000000] }), 2);
  assert.throws(
    () => modelDiceRoll({ n: 1, sides: 6 }),
    (error) => error.code === E170_ERROR_CODES.DICE_ROLLS_REQUIRED,
  );

  assert.deepEqual(
    modelHealdmg({ mode: 4, victimCurrentHp: 10, victimMaxHp: 10, artHostile: 1, baseDamage: -1 }),
    {
      applied: false,
      gatePassed: false,
      chainEntered: false,
      reason: 'mode-out-of-range',
      trace: [],
      calls: [],
    },
  );
  assert.equal(
    modelResetskill({
      victimRawKind: 3,
      sessionExists: true,
      skillPointsBase: 5,
    }).applied,
    true,
  );
  assert.equal(
    modelResetskill({
      victimRawKind: 2,
      sessionExists: false,
      skillPointsBase: 5,
    }).gatePassed,
    false,
  );
  assert.throws(
    () =>
      modelEffect40SummonHorse({
        casterPresent: true,
        victimPresent: true,
        artPresent: true,
        index: 0,
        extra: 2,
        min: 113,
      }),
    (error) =>
      error.code === E170_ERROR_CODES.EFFECT40_BUFF23_UNCLOSED,
  );
});

test('E170 FRM/MYD 原始行、Zone 分布、SQL 与动画边界证据一致', () => {
  const staticEvidence = baselineEvidence.staticEvidence;
  assert.deepEqual(staticEvidence.symbols, {
    total: 3_862,
    textFunctions: 2_982,
    decodedTextFunctions: 2_982,
    instructions: 301_102,
    directCalls: 19_014,
    decodeErrors: [],
  });
  assert.equal(staticEvidence.constants.length, 9);
  assert.equal(staticEvidence.strings.length, 2);
  assert.equal(
    staticEvidence.constants.find((entry) => entry.id === 'f32_two_hundredths_random')
      .value,
    Math.fround(0.02),
  );
  assert.equal(
    staticEvidence.strings.find((entry) => entry.id === 'read_itembase_sql')
      .tokenMatches['proc_category-1'],
    true,
  );
  assert.equal(
    staticEvidence.strings.find((entry) => entry.id === 'read_art_sql')
      .tokenMatches['zonetype-1'],
    true,
  );
  assert.equal(staticEvidence.tables.item.physicalRows, 11_761);
  assert.equal(staticEvidence.tables.item.activeRows, 11_761);
  assert.equal(staticEvidence.tables.item.targetItems.length, 26);
  assert.equal(staticEvidence.tables.zoneData.activeRows, 55);
  assert.deepEqual(staticEvidence.tables.zoneData.typeCounts, {
    0: 43,
    1: 2,
    5: 10,
  });
  assert.deepEqual(staticEvidence.tables.zoneData.typeOneIdsPhysical, [
    120,
    520,
  ]);
  assert.equal(
    staticEvidence.tables.zoneData.idsHash,
    ZONE_TARGET_SPEC.idsHash,
  );
  assert.equal(
    staticEvidence.tables.zoneData.typedHash,
    ZONE_TARGET_SPEC.typedHash,
  );
  assert.equal(staticEvidence.tables.art.activeRows, 3_889);
  assert.equal(staticEvidence.tables.art.targetArts.length, 23);
  assert.ok(staticEvidence.targetRows.items.every((entry) => entry.pass));
  assert.ok(staticEvidence.targetRows.arts.every((entry) => entry.pass));

  const firework = staticEvidence.targetRows.arts
    .filter((entry) => entry.expected.group === 'effect0-firework')
    .map((entry) => entry.actual);
  assert.equal(firework.length, 7);
  assert.ok(firework.every((row) => row.animations.start === 176));
  assert.ok(
    firework.every((row) => row.animations.charge === 0)
      && firework.every((row) => row.animations.cast === 0)
      && firework.every((row) => row.animations.end === 0),
  );
  assert.deepEqual(staticEvidence.targetRows.animations.effect0StartAnimation176, {
    artIds: [10051, 10052, 10053, 10054, 10055, 10056, 10057],
    rawId: 176,
    status: 'raw-id-pinned-runtime-mapping-open',
    playbackClaimed: false,
  });
  assert.equal(
    staticEvidence.targetRows.animations.effect40CastAnimation176.rawStartAnimation,
    113,
  );
  assert.equal(
    staticEvidence.targetRows.animations.effect40CastAnimation176.rawCastAnimation,
    176,
  );
  assert.equal(
    staticEvidence.targetRows.animations.effect40CastAnimation176.runtimeLifecycle,
    'fail-closed',
  );
});

test('E170 五文件 exact-set、canonical JSON、manifest 自排除与双写稳定', () => {
  const entries = fs
    .readdirSync(baselineOutputDirectory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  assert.deepEqual(
    entries.map((entry) => entry.name),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.ok(entries.every((entry) => entry.isFile()));

  const documents = loadDocuments(baselineOutputDirectory);
  for (const name of ARTIFACT_NAMES) {
    const buffer = fs.readFileSync(path.join(baselineOutputDirectory, name));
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
  assert.equal(documents['residuals.json'].allOpen, true);
  assert.equal(documents['residuals.json'].counts.total, 7);
  assert.equal(documents['residuals.json'].counts.open, 7);
  assert.deepEqual(documents['residuals.json'].openIds, [
    'E170-R01',
    'E170-R02',
    'E170-R03',
    'E170-R04',
    'E170-R05',
    'E170-R06',
    'E170-R07',
  ]);
  const r02 = documents['residuals.json'].residuals.find(
    (entry) => entry.id === 'E170-R02',
  );
  assert.match(r02.question, /startanimation=176/);
  assert.match(r02.blocker, /raw IDs only/);
  assert.match(r02.blocker, /500\/1000\/2100/);
  assert.equal(documents['evidence.json'].verification.assertionsCount, 423);
  assert.equal(documents['contract.json'].functionInventory.length, 27);
  assert.equal(
    documents['contract.json'].animationBoundary.effect0FireworkStartAnimation
      .clientMappingStatus,
    'open',
  );
  assert.equal(
    documents['contract.json'].animationBoundary.effect0FireworkStartAnimation
      .clientAssetResolver,
    null,
  );
  assert.equal(
    documents['contract.json'].animationBoundary.timelineStages.status,
    'open',
  );
  assert.equal(
    documents['contract.json'].animationBoundary.eventAndTargetModel
      .runtimeEventPlaybackStatus,
    'open',
  );
  assert.deepEqual(
    documents['contract.json'].reviewBlockers.map((entry) => entry.status),
    ['open', 'open', 'open'],
  );
  assert.equal(
    documents['contract.json'].effectDispatchAndGates.targetGroups
      .effect40Buff23.runtimeLifecycle,
    'fail-closed',
  );
  assert.match(
    documents['contract.json'].tableNormalization.itemProcRouting,
    /item_proc_id/,
  );
  assert.match(
    documents['contract.json'].consumptionStateMachine.unlimitedSentinel,
    /0x00ff/,
  );
  assert.match(
    documents['contract.json'].numericModels.hitpointCorrection.correctedFormula,
    /interpolated/,
  );

  const manifest = documents['manifest.json'];
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.equal(manifest.issue, null);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    [...CONTENT_ARTIFACT_NAMES].sort(),
  );
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.equal(
    manifest.script.sha256,
    filePin(fs.readFileSync(scriptPath)).sha256,
  );
  assert.equal(manifest.evidenceSummary.itemRows, 11_761);
  assert.equal(manifest.evidenceSummary.zoneDataRows, 55);
  assert.equal(manifest.evidenceSummary.artRows, 3_889);
  assert.equal(manifest.evidenceSummary.targetItems, 26);
  assert.equal(manifest.evidenceSummary.targetArts, 23);
  assert.equal(manifest.evidenceSummary.constants, 9);
  assert.equal(manifest.animationSummary.playbackClaimed, false);
  assert.equal(manifest.animationSummary.timeline500_1000_2100Ms, 'open');
  assert.equal(manifest.animationSummary.eventTargetRuntime, 'open');
  assert.equal(
    manifest.deliverables.test.logicalPath,
    TEST_RELATIVE,
  );
  assert.equal(
    manifest.deliverables.report.logicalPath,
    REPORT_RELATIVE,
  );
  assert.equal(
    documents['schema.json'].assertionContract.assertionsCount,
    baselineEvidence.verification.assertionsCount,
  );
  assert.equal(
    documents['schema.json'].inventoryContract.targetItemRows,
    26,
  );
  assert.equal(
    documents['schema.json'].inventoryContract.targetArtRows,
    23,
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
  assert.equal(cliVerify.verification.assertions, 423);
  assert.equal(cliVerify.animationBoundary.clientMapping, 'open');
});

test('E170 CLI help/verify/write 与未知、重复、冲突参数', () => {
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
  assert.match(helpOutput, /--write/);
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
  assert.equal(cliWrite.verification.assertions, 423);
  assert.equal(cliWrite.animationBoundary.playbackClaimed, false);
  assert.deepEqual(
    fs.readdirSync(cliWriteDirectory).sort(),
    [...ARTIFACT_NAMES].sort(),
  );
  assert.deepEqual(
    loadDocuments(cliWriteDirectory),
    loadDocuments(baselineOutputDirectory),
  );
});

test('E170 缺失、额外、目录、junction 与字节篡改均拒绝', () => {
  const missingDirectory = path.join(temporaryRoot, 'missing-output');
  assert.throws(
    () =>
      verifyInventoryEffectsOutputArtifacts({
        outputDirectory: missingDirectory,
      }),
    /directory is missing/,
  );

  const missingFile = path.join(temporaryRoot, 'missing-file-output');
  copyBaseline(missingFile);
  fs.unlinkSync(path.join(missingFile, 'schema.json'));
  assert.throws(
    () =>
      verifyInventoryEffectsOutputArtifacts({ outputDirectory: missingFile }),
    /missing output entries: schema\.json/,
  );

  const extra = path.join(temporaryRoot, 'extra-output');
  copyBaseline(extra);
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'x');
  assert.throws(
    () => verifyInventoryEffectsOutputArtifacts({ outputDirectory: extra }),
    /unexpected output entries: extra\.txt/,
  );

  const nested = path.join(temporaryRoot, 'nested-output');
  copyBaseline(nested);
  fs.mkdirSync(path.join(nested, 'subdir'));
  assert.throws(
    () => verifyInventoryEffectsOutputArtifacts({ outputDirectory: nested }),
    /non-regular output entries: subdir/,
  );

  const linkTarget = path.join(temporaryRoot, 'output-link-target');
  const linkPath = path.join(temporaryRoot, 'output-link');
  fs.mkdirSync(linkTarget);
  createDirectoryLink(linkTarget, linkPath);
  assert.throws(
    () =>
      verifyInventoryEffectsOutputArtifacts({ outputDirectory: linkPath }),
    /symlink-or-junction/,
  );
  assert.throws(
    () => writeInventoryEffectsArtifacts({ outputDirectory: linkPath }),
    /symlink-or-junction/,
  );
  assert.deepEqual(fs.readdirSync(linkTarget), []);

  const tampered = path.join(temporaryRoot, 'tampered-output');
  copyBaseline(tampered);
  const evidencePath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(evidencePath);
  fs.writeFileSync(evidencePath, Buffer.concat([original, Buffer.from(' ')]));
  assert.throws(
    () =>
      verifyInventoryEffectsOutputArtifacts({ outputDirectory: tampered }),
    /evidence\.json byte mismatch/,
  );
  const repaired = writeInventoryEffectsArtifacts({
    outputDirectory: tampered,
  });
  assert.equal(repaired.mode, 'write');
  assert.equal(repaired.exactFileCount, 5);
  assert.deepEqual(
    fs.readFileSync(evidencePath),
    fs.readFileSync(path.join(baselineOutputDirectory, 'evidence.json')),
  );
  assert.equal(
    verifyInventoryEffectsOutputArtifacts({ outputDirectory: tampered })
      .exactFileCount,
    5,
  );
});

test('E170 写前后 preflight 拒绝不安全目标且不覆盖现有条目', () => {
  const unsafeExtra = path.join(temporaryRoot, 'unsafe-extra-output');
  fs.mkdirSync(unsafeExtra);
  fs.writeFileSync(path.join(unsafeExtra, 'keep.txt'), 'keep');
  assert.throws(
    () =>
      writeInventoryEffectsArtifacts({ outputDirectory: unsafeExtra }),
    /unexpected output entries: keep\.txt/,
  );
  assert.deepEqual(fs.readdirSync(unsafeExtra), ['keep.txt']);

  const unsafeDirectory = path.join(temporaryRoot, 'unsafe-subdir-output');
  fs.mkdirSync(path.join(unsafeDirectory, 'nested'), { recursive: true });
  assert.throws(
    () =>
      writeInventoryEffectsArtifacts({ outputDirectory: unsafeDirectory }),
    /non-regular output entries: nested/,
  );
  assert.deepEqual(fs.readdirSync(unsafeDirectory), ['nested']);

  const unsafeFile = path.join(temporaryRoot, 'unsafe-file-output');
  fs.writeFileSync(unsafeFile, 'not-a-directory');
  assert.throws(
    () => writeInventoryEffectsArtifacts({ outputDirectory: unsafeFile }),
    /path is not a directory/,
  );
  assert.equal(fs.readFileSync(unsafeFile, 'utf8'), 'not-a-directory');

  const wrongAssertions = baselineEvidence.verification.assertions.map(
    (entry) => (entry.pass ? { ...entry, pass: false } : entry),
  );
  assert.throws(
    () => assertAllAssertionsPassed(wrongAssertions),
    /assertion gate failed:/,
  );
  assert.throws(() => assertAllAssertionsPassed(null), /assertions必须是数组/);

  const bundle = {
    manifest: baselineEvidence.verification,
    files: new Map(),
    evidence: baselineEvidence,
    residualsDocument: {
      counts: { total: 7, open: 7 },
      allOpen: true,
      residuals: [],
    },
    schemaDocument: {},
    contractDocument: {},
  };
  assert.throws(
    () => assertBundleInvariants(bundle),
    /E170 manifest root declaration mismatch/,
  );
});
