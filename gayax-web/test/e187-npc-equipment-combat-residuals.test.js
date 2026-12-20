import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACCEPTANCE_VECTOR_SPECS,
  ARTIFACT_PURPOSES,
  CONSTANT_ANCHOR_SPECS,
  CONTENT_OUTPUT_NAMES,
  CORROBORATING_SYMBOL_PINS,
  E187Error,
  GENERATED_AT,
  IMPLEMENTATION_REQUIREMENT_SPECS,
  INPUT_PINS,
  NPC_DELTA_BYTE_MAP,
  NPC_SIGNED16_TRANSFER_MAP,
  NPC_U16_TRANSFER_MAP,
  OPCODE_ANCHOR_SPECS,
  OUTPUT_DIRECTORY,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PRIMARY_SYMBOL_PINS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  RESIDUAL_SPECS,
  ROUND,
  SCHEMA_VERSION,
  SCRIPT_RELATIVE_PATH,
  SPAWN_PIPELINE_SPECS,
  TEST_RELATIVE_PATH,
  WEAPON_CATEGORY_HITTYPE_MAP,
  assertNoHostPathLeaks,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  buildManifestDocument,
  canonicalize,
  clampDamageMinimum,
  collectSpawnPipeline,
  countLines,
  f32,
  inspectOutputDirectory,
  lookupItemRandomStatRow,
  modelActiveSlotAllowed,
  modelActiveWeaponAttackRange,
  modelArmorAc,
  modelAutoequipNpc,
  modelCraftBonus,
  modelEmptySlotHittype,
  modelEquipSpawnNpcRoll,
  modelFindVacantEquip,
  modelFirstCandidateGate,
  modelMobSampleDamageCache,
  modelNpcActiveWeaponTransition,
  modelNpcAdjustEquipItems,
  modelNpcDamage,
  modelNpcDelay,
  modelNpcEquipable,
  modelNpcVacantRecordIndex,
  modelNotifyFrame,
  modelNumber,
  modelOriginDelay,
  modelRandomStatSelection,
  modelSlotHittype,
  modelSpawnAdjustCurAc,
  modelSpawnAdjustDamage,
  modelSpawnAdjustDelay,
  modelSpawnAdjustHittype,
  modelWeaponDamage,
  parseCliArguments,
  parseCraftItemGradeTable,
  parseElf32Image,
  parseElf32SymbolTable,
  parseGameDatabase,
  parseItemRandomStatTable,
  parseStatBonusTable,
  rejectUnsafeOutputShape,
  resolveInputPath,
  resolveServerHomeDirectory,
  sha256,
  stableJson,
  verifyArtifactInvariants,
  verifyExpectedOutputs,
  verifyManifestDocument,
  verifyPinnedBuffer,
  verifyPinnedFiles,
  verifySymbolPins,
  weaponCategoryHittype,
  writeArtifactsAtomically,
} from '../scripts/verify-e187-npc-equipment-combat-residuals.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(repoRoot, ...SCRIPT_RELATIVE_PATH.split('/'));
const testPath = fileURLToPath(import.meta.url);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));
const defaultOutputDirectory = OUTPUT_DIRECTORY;

function bufferIdentity(buffer) {
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: countLines(text),
    sha256: sha256(buffer),
  };
}

function fileIdentity(filePath) {
  return bufferIdentity(fs.readFileSync(filePath));
}

function outputIdentities(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
  );
}

function runCli(args, outputDirectory, serverHomeDirectory = null) {
  const environment = { ...process.env };
  delete environment.GAYAX_E187_OUTPUT_DIR;
  delete environment.GAYAX_E187_SERVER_ROOT;
  if (outputDirectory) {
    environment.GAYAX_E187_OUTPUT_DIR = outputDirectory;
  }
  if (serverHomeDirectory) {
    environment.GAYAX_E187_SERVER_ROOT = serverHomeDirectory;
  }
  return spawnSync(process.execPath, [verifierPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: environment,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
}

function assertCliFailure(result, code) {
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`E187Error: ${code}`, 'u'));
}

function copyOutput(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, {
    recursive: true,
    errorOnExist: true,
  });
  return target;
}

function workspaceSiblingNoise(directory) {
  const parent = path.dirname(directory);
  const baseName = path.basename(directory);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e187-stage-')
    || entry.startsWith(`${baseName}.gayax-e187-backup-`)
  ));
}

function createDirectoryLink(target, linkPath) {
  fs.symlinkSync(
    target,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    try {
      fs.rmdirSync(linkPath);
    } catch {
      fs.rmSync(linkPath, { recursive: false, force: true });
    }
  }
}

function cloneDocuments() {
  return Object.fromEntries(
    CONTENT_OUTPUT_NAMES.map((name) => [
      name,
      structuredClone(baselineArtifacts.contentDocuments[name]),
    ]),
  );
}

function verifyCloned(documents) {
  return verifyArtifactInvariants({
    evidence: documents['evidence.json'],
    npcContract: documents['npc-equipment-active-weapon-contract.json'],
    combatContract: documents['combat-cache-contract.json'],
    outcomeMatrix: documents['combat-outcome-matrix.json'],
    implementation: documents['implementation-contract.json'],
    binaryAnchors: baselineArtifacts.binaryAnchors,
    database: baselineArtifacts.database,
    tables: baselineArtifacts.tables,
    fixtures: baselineArtifacts.fixtures,
  });
}

function assertInvariantFailure(mutator, expectedId) {
  const documents = cloneDocuments();
  mutator(documents);
  assert.throws(
    () => verifyCloned(documents),
    (error) => (
      error instanceof E187Error
      && error.code === 'artifact-invariant-failed'
      && error.message.includes(expectedId)
    ),
  );
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let baselineRun;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e187-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts({ rootDirectory: repoRoot });
  baselineRun = runCli(['--write'], baselineDirectory);
  assert.equal(baselineRun.status, 0, baselineRun.stderr);
  baselineHashes = outputIdentities(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e187-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E187 metadata, serialization, schemas and readonly boundary are exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(countLines(''), 0);
  assert.equal(countLines('one\ntwo\n'), 2);
  assert.equal(countLines('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');

  assert.equal(ROUND.evidenceId, 'E187');
  assert.equal(ROUND.round, 174);
  assert.equal(ROUND.issue, 190);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-16+RR-11+RR-09');
  assert.deepEqual(ROUND.routeIds, ['RR-16', 'RR-11', 'RR-09']);
  assert.deepEqual(ROUND.parentEvidenceIds, ['E109', 'E120', 'E128', 'E180']);
  assert.equal(ROUND.status, 'C-partial');
  assert.equal(ROUND.evidenceGrade, 'C');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'npc-equipment-active-weapon-contract.json',
    'combat-cache-contract.json',
    'combat-outcome-matrix.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, 6);
  assert.equal(Object.keys(ARTIFACT_PURPOSES).length, 6);
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e187-npc-equipment-combat-residuals',
  );
  assert.equal(
    SCRIPT_RELATIVE_PATH,
    'gayax-web/scripts/verify-e187-npc-equipment-combat-residuals.mjs',
  );
  assert.equal(
    TEST_RELATIVE_PATH,
    'gayax-web/test/e187-npc-equipment-combat-residuals.test.js',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/2026-12-20-174-RR-16-RR-11-RR-09-E187-NPC武器装配主动组伤害延迟命中选择与战斗结局残余合同.md',
  );

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  for (const key of [
    'verifierNetworkUsed',
    'verifierSshUsed',
    'verifierDatabaseUsed',
    'verifierServiceStartStop',
    'verifierGuiUsed',
    'verifierBrowserUsed',
    'verifierBinaryExecuted',
    'verifierClientExecuted',
    'verifierServerExecuted',
    'verifierGitWritePerformed',
    'verifierGitHubWritePerformed',
    'productCodeModifiedByVerifier',
    'existingEvidenceModifiedByVerifier',
    'sharedIndexModifiedByVerifier',
    'credentialsReadByVerifier',
    'credentialsRecordedInAnyOutput',
  ]) {
    assert.equal(READONLY_BOUNDARY[key], false, key);
  }
  const scriptText = fs.readFileSync(verifierPath, 'utf8');
  assert.doesNotMatch(
    scriptText,
    /from\s+['"](?:node:)?(?:child_process|http|https|net|tls|dgram|sqlite|playwright|ssh2)/u,
  );
  assert.doesNotMatch(scriptText, /\bfetch\s*\(/u);
  assert.doesNotMatch(scriptText, /\bssh\s/u);
});

test('E187 pins sixteen canonical inputs and rejects drift or unsafe shapes', () => {
  assert.equal(INPUT_PINS.length, 16);
  assert.equal(new Set(INPUT_PINS.map((entry) => entry.id)).size, 16);
  assert.equal(new Set(INPUT_PINS.map((entry) => entry.path)).size, 16);
  assert.equal(
    INPUT_PINS.filter((entry) => entry.storage === 'server-home').length,
    4,
  );
  assert.ok(INPUT_PINS.every((entry) => (
    entry.bytes > 0
    && entry.lines > 0
    && /^[a-f0-9]{64}$/u.test(entry.sha256)
  )));
  const pinned = verifyPinnedFiles({ rootDirectory: repoRoot });
  assert.equal(pinned.length, 16);
  assert.ok(pinned.every((entry) => entry.matched === true));
  assert.throws(
    () => verifyPinnedBuffer(INPUT_PINS[0], Buffer.from('drifted-byte\n')),
    (error) => (
      error instanceof E187Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('zoned')
    ),
  );

  const emptyRoot = path.join(temporaryRoot, 'empty-pin-root');
  const emptyServerHome = path.join(temporaryRoot, 'empty-server-home');
  fs.mkdirSync(emptyRoot);
  fs.mkdirSync(emptyServerHome);
  assert.throws(
    () => verifyPinnedFiles({
      rootDirectory: emptyRoot,
      serverHomeDirectory: emptyServerHome,
    }),
    (error) => error instanceof E187Error && error.code === 'input-missing',
  );
  const zonedPath = resolveInputPath(
    INPUT_PINS.find((entry) => entry.id === 'zoned'),
    emptyRoot,
    emptyServerHome,
  );
  fs.mkdirSync(path.dirname(zonedPath), { recursive: true });
  fs.mkdirSync(zonedPath);
  assert.throws(
    () => verifyPinnedFiles({
      rootDirectory: emptyRoot,
      serverHomeDirectory: emptyServerHome,
    }),
    (error) => (
      error instanceof E187Error
      && error.code === 'input-not-regular-file'
      && error.message.includes('zoned')
    ),
  );
});

test('E187 ELF symbols, raw opcode anchors and constant values match the canonical binary', () => {
  assert.equal(PRIMARY_SYMBOL_PINS.length, 33);
  assert.equal(CORROBORATING_SYMBOL_PINS.length, 13);
  assert.equal(CONSTANT_ANCHOR_SPECS.length, 5);
  assert.equal(OPCODE_ANCHOR_SPECS.length, 5);
  assert.equal(new Set(PRIMARY_SYMBOL_PINS.map((entry) => entry.name)).size, 33);
  assert.equal(new Set(CORROBORATING_SYMBOL_PINS.map((entry) => entry.name)).size, 13);
  assert.equal(baselineArtifacts.binaryAnchors.symbolPins.length, 46);

  const zonedBuffer = fs.readFileSync(
    resolveInputPath(INPUT_PINS.find((entry) => entry.id === 'zoned')),
  );
  const image = parseElf32Image(zonedBuffer);
  const symbols = parseElf32SymbolTable(image);
  assert.equal(image.machine, 3);
  assert.equal(symbols.get('get_active_weapon_attack_range').address, 0x0808f640);
  assert.equal(symbols.get('get_active_weapon_attack_range').size, 692);
  assert.equal(symbols.get('DoNotifySpawnDamage').address, 0x0808ecb4);
  assert.equal(symbols.get('DoNotifySpawnDamage').size, 141);
  assert.equal(symbols.get('add_spawn').address, 0x08088868);
  assert.equal(verifySymbolPins(image, symbols).length, 46);

  const anchors = baselineArtifacts.binaryAnchors;
  assert.deepEqual(anchors.floatValues, {
    hundred: 100,
    onePercent: f32(0.01),
    oneTenth: f32(0.1),
    minimumDamageRatio: f32(0.9),
    npcWeaponRatio: f32(0.02),
    rangeMultiplier: 20,
  });
  assert.equal(anchors.slotMasks.length, 22);
  assert.ok(anchors.slotMasks.every((mask, slot) => mask === 2 ** slot));
  assert.ok(
    anchors.opcodeAnchors.find((entry) => entry.id === 'range_group2_slot3_word_offset')
      .hex === '8b45f083c0060fb70048',
  );
  assert.ok(
    anchors.opcodeAnchors.find((entry) => entry.id === 'notify_queue_stride_532')
      .hex.includes('c1e00301d0d1e001d0'),
  );
  assert.throws(
    () => parseElf32Image(Buffer.from('not-elf')),
    (error) => error instanceof E187Error && error.code === 'elf-header-invalid',
  );
});

test('E187 parsers preserve canonical stat, random-stat and craft tables', () => {
  const tables = baselineArtifacts.tables;
  assert.equal(tables.statBonus.rowCount, 255);
  assert.equal(tables.statBonus.fieldCount, 32);
  assert.equal(tables.statBonus.fields[24], 'str_range_max_dam');
  assert.equal(tables.statBonus.fields[25], 'dex_range_min_dam');
  assert.equal(tables.statBonus.rows[79].values[24], 100);
  assert.equal(tables.statBonus.rows[99].values[24], 104);
  assert.equal(tables.statBonus.rows[109].values[25], 107);
  assert.equal(tables.statBonus.rows[254].values[24], 138);
  assert.equal(tables.statBonus.rows[254].values[25], 145);

  assert.equal(tables.itemRandomStat.rowCount, 90);
  assert.equal(tables.itemRandomStat.columnCount, 51);
  assert.equal(tables.itemRandomStat.candidateCount, 16);
  assert.deepEqual(tables.itemRandomStat.categories, [1, 4, 5]);
  assert.deepEqual(tables.itemRandomStat.perCategoryCounts, {
    1: 30,
    4: 30,
    5: 30,
  });
  assert.equal(tables.itemRandomStat.rows[0].targetLevel, 10);
  assert.equal(tables.itemRandomStat.rows[30].category, 4);
  assert.equal(tables.itemRandomStat.rows[89].targetLevel, 300);
  assert.equal(tables.itemRandomStat.rows[89].candidates[13].percentage, undefined);
  assert.equal(tables.itemRandomStat.rows[89].candidates[13].probability, 0);
  assert.equal(tables.itemRandomStat.rows[89].candidates[0].minimum, -15);
  assert.equal(tables.itemRandomStat.rows[89].candidates[0].maximum, 15);

  assert.equal(tables.craftItemGrade.rowCount, 10);
  assert.equal(tables.craftItemGrade.fieldCount, 7);
  assert.equal(tables.craftItemGrade.rowBytesInMemory, 28);
  assert.equal(tables.craftItemGrade.rows[0].label, 10);
  assert.equal(tables.craftItemGrade.rows[9].label, 100);
  assert.equal(tables.craftItemGrade.rows[9].values[0], 1.667);
  assert.equal(tables.craftItemGrade.rows[9].values[6], 0.667);

  assert.equal(parseStatBonusTable(fs.readFileSync(
    resolveInputPath(INPUT_PINS.find((entry) => entry.id === 'stat_bonus')),
  )).rowCount, 255);
  assert.equal(parseItemRandomStatTable(fs.readFileSync(
    resolveInputPath(INPUT_PINS.find((entry) => entry.id === 'item_random_stat')),
  )).rowCount, 90);
  assert.equal(parseCraftItemGradeTable(fs.readFileSync(
    resolveInputPath(INPUT_PINS.find((entry) => entry.id === 'craft_item_grade')),
  )).rowCount, 10);
});

test('E187 real Mob and Item snapshots preserve exact census and column offsets', () => {
  const database = baselineArtifacts.database;
  assert.equal(database.mob.physicalRowCount, 4_350);
  assert.equal(database.mob.activeRowCount, 4_350);
  assert.equal(database.mob.recordLength, 1_990);
  assert.equal(database.mob.columnCount, 124);
  assert.equal(database.mob.columnOffsets.active_weapon, 1834);
  assert.deepEqual(database.mob.activeWeaponCensus, {
    0: 4096,
    1: 233,
    2: 20,
    10: 1,
  });
  assert.deepEqual(database.mob.typeCensus, {
    1: 2824,
    2: 852,
    3: 241,
    5: 433,
  });
  assert.equal(database.item.physicalRowCount, 11_761);
  assert.equal(database.item.activeRowCount, 11_761);
  assert.equal(database.item.recordLength, 882);
  assert.equal(database.item.columnCount, 97);
  assert.equal(database.item.categoryCensus[1], 5_772);
  assert.equal(database.item.categoryCensus[4], 3_265);
  assert.equal(database.item.categoryCensus[5], 830);
  assert.equal(database.item.weaponTypeCensus[0], 6_568);
  assert.equal(database.item.weaponTypeCensus[15], 499);

  const buffers = new Map(
    INPUT_PINS
      .filter((entry) => ['mob_frm', 'mob_myd', 'item_frm', 'item_myd'].includes(entry.id))
      .map((entry) => [entry.id, fs.readFileSync(resolveInputPath(entry))]),
  );
  assert.deepEqual(parseGameDatabase(buffers), database);
});

test('E187 spawn announce pipeline resolves thirteen calls in exact order', () => {
  assert.equal(SPAWN_PIPELINE_SPECS.length, 13);
  const pipeline = baselineArtifacts.binaryAnchors.spawnPipeline;
  assert.equal(pipeline.length, 13);
  assert.deepEqual(
    pipeline.map((entry) => entry.name),
    [
      'make_spawn_npc',
      'add_spawn',
      'equip_spawn_npc',
      'spawn_adjust_basicstats',
      'spawn_adjust_cmaxhp',
      'spawn_adjust_cmaxmana',
      'spawn_adjust_cmaxstam',
      'spawn_adjust_curAC',
      'spawn_adjust_delay',
      'spawn_adjust_damage',
      'spawn_adjust_hittype',
      'spawn_change_modspeed',
      'spawn_set_dirty_all',
    ],
  );
  assert.deepEqual(
    pipeline.map((entry) => entry.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  );
  assert.equal(pipeline[0].callSite, '0x0808b9d6');
  assert.equal(pipeline[1].callSite, '0x0808b9ef');
  assert.equal(pipeline[12].callSite, '0x0808bb3a');

  const zonedBuffer = fs.readFileSync(
    resolveInputPath(INPUT_PINS.find((entry) => entry.id === 'zoned')),
  );
  const image = parseElf32Image(zonedBuffer);
  const symbols = parseElf32SymbolTable(image);
  assert.deepEqual(collectSpawnPipeline(image, symbols), pipeline);
});

test('E187 hittype and active-group adjustment vectors are deterministic', () => {
  assert.deepEqual(WEAPON_CATEGORY_HITTYPE_MAP, [
    2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 8, 8, 10, 11, 11, 0, 0, 0, 24, 25,
  ]);
  for (let category = 1; category <= 22; category += 1) {
    assert.equal(
      weaponCategoryHittype(category),
      WEAPON_CATEGORY_HITTYPE_MAP[category - 1],
    );
  }
  assert.equal(weaponCategoryHittype(0), 0);
  assert.equal(weaponCategoryHittype(23), 0);
  assert.equal(modelEmptySlotHittype({ kindRaw: 2, baseHittype: 0 }), 9);
  assert.equal(modelEmptySlotHittype({ kindRaw: 2, baseHittype: 1 }), 0);
  assert.equal(modelEmptySlotHittype({ kindRaw: 4, baseHittype: 0 }), 7);
  assert.equal(modelEmptySlotHittype({ kindRaw: 0x18, baseHittype: 0 }), 7);
  assert.equal(modelSlotHittype({
    kindRaw: 0x16,
    occupied: true,
    categoryRaw: 4,
  }), 0);

  const group0 = modelSpawnAdjustHittype({
    activeWeapon: 0,
    kindRaw: 2,
    baseHittype: 0,
    slots: {
      0: { occupied: true, categoryRaw: 5 },
      1: { occupied: true, categoryRaw: 3 },
    },
  });
  assert.deepEqual(group0.writes, [
    { offset: 0x1a0, value: 3, sourceSlot: 1 },
    { offset: 0x1b0, value: 4, sourceSlot: 0 },
  ]);
  const group1 = modelSpawnAdjustHittype({
    activeWeapon: 1,
    kindRaw: 2,
    slots: { 2: { occupied: true, categoryRaw: 12 } },
  });
  assert.deepEqual(group1.writes, [
    { offset: 0x1a0, value: 6, sourceSlot: 2 },
    { offset: 0x1b0, value: 0, sourceSlot: null },
  ]);
  const group2 = modelSpawnAdjustHittype({
    activeWeapon: 2,
    kindRaw: 4,
    slots: {
      3: { occupied: true, categoryRaw: 9 },
      4: { occupied: true, categoryRaw: 11 },
    },
  });
  assert.deepEqual(group2.writes, [
    { offset: 0x1a0, value: 5, sourceSlot: 3 },
    { offset: 0x1b0, value: 6, sourceSlot: 4 },
  ]);
  assert.equal(
    modelSpawnAdjustHittype({ activeWeapon: 10 }).preserved,
    true,
  );
});

test('E187 MobSample cache and NPC damage apply exact float32 constants', () => {
  const cache = modelMobSampleDamageCache({
    sampleDelay: 50,
    baseDelay: 100,
    sampleMin: 10,
    sampleMax: 20,
    baseMin: 20,
    baseMax: 40,
  });
  assert.equal(cache.delay, 50);
  assert.equal(cache.min, 1);
  assert.equal(cache.max, 4);
  assert.equal(cache.stores.min, 'runtime+0x6b4');
  assert.equal(cache.stores.max, 'runtime+0x6b8');
  assert.equal(cache.stores.delay, 'runtime+0x6bc');
  const fractional = modelMobSampleDamageCache({
    sampleDelay: 25,
    baseDelay: 80,
    sampleMin: 15,
    sampleMax: 19,
    baseMin: 33,
    baseMax: 37,
  });
  assert.equal(fractional.delay, 20);
  assert.equal(fractional.min, 0);
  assert.equal(fractional.max, 1);

  assert.deepEqual(modelNpcDamage({ runtimePresent: false }), {
    min: 0,
    max: 0,
    blockedByCategory: false,
    terms: null,
  });
  const empty = modelNpcDamage({
    occupied: false,
    baseMin: 10,
    baseMax: 20,
    level: 5,
    minStatBonus: 100,
    maxStatBonus: 100,
  });
  assert.equal(empty.min, 9);
  assert.equal(empty.max, 19);
  const weapon = modelNpcDamage({
    occupied: true,
    categoryRaw: 4,
    baseMin: 10,
    baseMax: 20,
    weaponMin: 100,
    weaponMax: 200,
    level: 5,
    minStatBonus: 100,
    maxStatBonus: 100,
  });
  assert.equal(weapon.min, 18);
  assert.equal(weapon.max, 38);
  assert.equal(weapon.terms.minWeaponTerm, 9);
  assert.equal(weapon.terms.maxWeaponTerm, 19);
  assert.equal(modelNpcDamage({
    occupied: true,
    categoryRaw: 15,
    baseMin: 10,
    baseMax: 20,
    level: 5,
  }).blockedByCategory, true);
});

test('E187 origin, NPC and adjusted delay matrices preserve asymmetries', () => {
  assert.equal(modelOriginDelay({
    kindRaw: 2,
    occupied: false,
    rawSkill: 0,
  }), 30);
  assert.equal(modelOriginDelay({
    kindRaw: 2,
    occupied: false,
    rawSkill: -1000,
  }), 40);
  assert.equal(modelOriginDelay({
    kindRaw: 2,
    occupied: true,
    categoryRaw: 4,
    delayByte: 37,
  }), 37);
  assert.equal(modelOriginDelay({
    kindRaw: 2,
    occupied: true,
    categoryRaw: 15,
    delayByte: 37,
  }), 10000);
  assert.equal(modelOriginDelay({
    kindRaw: 4,
    runtimePresent: true,
    npcCacheDelay: 52,
  }), 52);
  assert.equal(modelOriginDelay({
    kindRaw: 4,
    runtimePresent: false,
    npcCacheDelay: 52,
  }), 10000);
  assert.equal(modelOriginDelay({
    kindRaw: 0x16,
    occupied: true,
    delayByte: 37,
  }), 10000);
  assert.equal(modelNpcDelay({ emptyDelay: 52 }), 52);
  assert.equal(modelNpcDelay({
    occupied: true,
    categoryRaw: 4,
    delayByte: 37,
  }), 37);
  assert.equal(modelNpcDelay({
    occupied: true,
    categoryRaw: 0,
    delayByte: 37,
  }), 0);
  assert.throws(
    () => modelNpcDelay({ runtimePresent: false }),
    (error) => (
      error instanceof E187Error
      && error.code === 'npc-delay-null-runtime-unchecked'
    ),
  );

  const mode0 = modelSpawnAdjustDelay({
    activeWeapon: 0,
    modifierA: 10,
    modifierB: 15,
    originBySlot: { 0: 40, 1: 50 },
  });
  assert.equal(mode0.modifier, 25);
  assert.deepEqual(mode0.writes, [
    { offset: 0x19c, origin: 50, value: 40 },
    { offset: 0x1ac, origin: 40, value: 32 },
  ]);
  assert.equal(modelSpawnAdjustDelay({
    flag: 0x200,
    activeWeapon: 0,
    originBySlot: { 0: 40, 1: 50 },
  }).skipped, true);
  assert.equal(modelSpawnAdjustDelay({
    activeWeapon: 10,
  }).writes[0].value, 10000);
  assert.equal(modelSpawnAdjustDelay({
    activeWeapon: 1,
    modifierA: -200,
    originBySlot: { 2: 50 },
  }).modifier, -90);
});

test('E187 active range uses group2 slot3 only and rejects kind 0x18', () => {
  const records = [
    { itemId: 101, rangeU16: 1 },
    { itemId: 102, rangeU16: 2 },
    { itemId: 103, rangeU16: 3 },
    { itemId: 104, rangeU16: 4 },
    { itemId: 105, rangeU16: 9 },
  ];
  const itemBases = {
    101: { rangeU16: 1 },
    102: { rangeU16: 2 },
    103: { rangeU16: 3 },
    104: { rangeU16: 4 },
    105: { rangeU16: 9 },
  };
  const group0 = modelActiveWeaponAttackRange({
    spawnKindRaw: 2,
    activeWeapon: 0,
    slotWords: [1, 2],
    records,
    itemBases,
  });
  assert.equal(group0.range, 40);
  assert.deepEqual(group0.usedSlots, [0, 1]);
  const group1 = modelActiveWeaponAttackRange({
    spawnKindRaw: 2,
    activeWeapon: 1,
    slotWords: [0, 0, 3],
    records,
    itemBases,
  });
  assert.equal(group1.range, 60);
  const group2 = modelActiveWeaponAttackRange({
    spawnKindRaw: 2,
    activeWeapon: 2,
    slotWords: [0, 0, 0, 4, 5],
    records,
    itemBases,
  });
  assert.equal(group2.range, 80);
  assert.deepEqual(group2.usedSlots, [3]);
  assert.deepEqual(group2.slotLookups[0], {
    slot: 3,
    slotWord: 4,
    recordIndex: 3,
    itemId: 104,
    rangeUnits: 4,
    range: 80,
  });
  const npc = modelActiveWeaponAttackRange({
    spawnKindRaw: 4,
    activeWeapon: 2,
    slotWords: [0, 0, 0, 2, 5],
    records,
    itemBases,
  });
  assert.equal(npc.range, 40);
  assert.equal(npc.recordBaseOffset, 0x700);
  assert.equal(npc.slotWordOffset, 0x57c);
  assert.equal(modelActiveWeaponAttackRange({
    spawnKindRaw: 0x18,
    activeWeapon: 0,
    slotWords: [1, 2],
    records,
    itemBases,
  }).range, 0);
  assert.equal(modelActiveWeaponAttackRange({
    spawnKindRaw: 2,
    activeWeapon: 1,
    slotWords: [0, 0, 0],
    records,
    itemBases,
  }).range, 0);
});

test('E187 craft and feature formulas read the 84-byte slot-record container', () => {
  const craftTable = baselineArtifacts.tables.craftItemGrade;
  const neutral = modelCraftBonus({
    grade: 100,
    tierRaw: 40,
    column: 0,
    craftTable,
  });
  assert.equal(neutral.gradeAccepted, true);
  assert.equal(neutral.bonus, 0);
  assert.equal(modelCraftBonus({
    grade: 96,
    tierRaw: 40,
    column: 0,
    craftTable,
  }).bonus, 0);
  assert.equal(modelCraftBonus({
    grade: 112,
    tierRaw: 40,
    column: 0,
    craftTable,
  }).bonus, 0);
  assert.equal(modelCraftBonus({
    grade: 103,
    tierRaw: 0,
    column: 1,
    craftTable,
  }).clampedTier, 1);

  const slotRecord = {
    grade: 103,
    randomStats: [
      { keySigned16: -0x1592, valueSigned16: 20 },
      { keySigned16: -0x1591, valueSigned16: -20 },
    ],
  };
  const weapon = modelWeaponDamage({
    baseStat: 100,
    minimum: true,
    slotRecord,
    itemBase: { tierU16: 40 },
    craftTable,
  });
  assert.equal(weapon.matched, true);
  assert.equal(weapon.featureValue, -20);
  assert.equal(weapon.result, 85);
  const fallback = modelWeaponDamage({
    baseStat: 100,
    minimum: false,
    slotRecord,
    itemBase: { tierU16: 40 },
    craftTable,
  });
  assert.equal(fallback.matched, false);
  assert.equal(fallback.result, 105);
  const armor = modelArmorAc({
    baseStat: 100,
    slotRecord,
    itemBase: { tierU16: 40 },
    craftTable,
  });
  assert.equal(armor.matched, true);
  assert.equal(armor.featureValue, 20);
  assert.equal(armor.result, 125);
});

test('E187 spawn damage groups clamp minimum and group2 executes two minimum queries', () => {
  assert.equal(clampDamageMinimum(100, 100), 89);
  assert.equal(clampDamageMinimum(50, 100), 50);
  assert.equal(clampDamageMinimum(95, 100), 89);
  const group2 = modelSpawnAdjustDamage({
    kindRaw: 2,
    activeGroup: 2,
    notifyFlag: 1,
    sessionPresent: true,
    damageForSlot: () => 100,
  });
  assert.deepEqual(group2.queries, [
    { slot: 3, wantMax: false },
    { slot: 3, wantMax: false },
  ]);
  assert.equal(group2.fields[0x194], 89);
  assert.equal(group2.fields[0x198], 100);
  assert.equal(group2.fields[0x1a4], 0);
  assert.equal(group2.fields[0x1a8], 0);
  assert.equal(group2.notifyEligible, true);
  assert.equal(group2.writeSequence.filter((entry) => entry.phase === 'main-raw').length, 2);
  assert.equal(group2.writeSequence.at(-3).phase, 'main-clamp');

  const withOffhand = modelSpawnAdjustDamage({
    kindRaw: 2,
    activeGroup: 0,
    dualHandFlag: 3,
    damageForSlot: (slot, wantMax) => {
      if (slot === 1) return wantMax ? 61 : 45;
      return wantMax ? 55 : 20;
    },
  });
  assert.deepEqual(withOffhand.queries, [
    { slot: 1, wantMax: false },
    { slot: 1, wantMax: true },
    { slot: 0, wantMax: false },
    { slot: 0, wantMax: true },
  ]);
  assert.equal(withOffhand.fields[0x194], 45);
  assert.equal(withOffhand.fields[0x1a4], 20);
  assert.equal(modelSpawnAdjustDamage({
    kindRaw: 2,
    activeGroup: 0,
    notifyFlag: 0,
    sessionPresent: true,
    damageForSlot: (_, wantMax) => (wantMax ? 61 : 45),
  }).notifyEligible, false);
  assert.equal(modelSpawnAdjustDamage({
    kindRaw: 4,
    activeGroup: 0,
    notifyFlag: 1,
    sessionPresent: true,
    damageForSlot: () => 1,
  }).notifyEligible, false);
});

test('E187 notification frame preserves header, payload and 532-byte record stride', () => {
  const frame = modelNotifyFrame({
    damageFields: [100, 200, 300, 400],
    timecode: 0x1234,
    queueIndex: 3,
  });
  assert.equal(frame.wireHex, '8cb30c002f0134126400c8002c019001');
  assert.equal(frame.payloadHex, '6400c8002c019001');
  assert.equal(frame.wire.length, 16);
  assert.equal(frame.recordStride, 532);
  assert.equal(frame.passedSourceOffsetFromFieldArray, -8);
  assert.equal(frame.uninitializedPrefixBytesRead, 8);
  assert.equal(frame.headerOverwriteWireBytes, 8);
  assert.equal(frame.payloadWireOffset, 8);
  assert.equal(frame.queueRootAddress, '0x083fd6c0');
  assert.equal(frame.recordBaseAddress, '0x083fd6cc');
  assert.throws(
    () => modelNotifyFrame({ damageFields: [1, 2, 3] }),
    (error) => (
      error instanceof E187Error
      && error.code === 'notify-damage-fields-invalid'
    ),
  );
});

test('E187 random-stat lookup clamps levels and maps categories to thirty-row bands', () => {
  const table = baselineArtifacts.tables.itemRandomStat;
  assert.equal(lookupItemRandomStatRow({
    category: 1,
    level: 1,
    randomStatTable: table,
  }).rowIndex, 0);
  assert.equal(lookupItemRandomStatRow({
    category: 1,
    level: 1,
    randomStatTable: table,
  }).target, 10);
  assert.equal(lookupItemRandomStatRow({
    category: 1,
    level: 10,
    randomStatTable: table,
  }).rowIndex, 0);
  assert.equal(lookupItemRandomStatRow({
    category: 4,
    level: 300,
    randomStatTable: table,
  }).rowIndex, 59);
  assert.equal(lookupItemRandomStatRow({
    category: 5,
    level: 251,
    randomStatTable: table,
  }).rowIndex, 85);
  const clamped = lookupItemRandomStatRow({
    category: 5,
    level: 999,
    randomStatTable: table,
  });
  assert.equal(clamped.clampedLevel, 300);
  assert.equal(clamped.target, 300);
  assert.equal(clamped.rowIndex, 89);
  assert.equal(lookupItemRandomStatRow({
    category: 3,
    level: 10,
    randomStatTable: table,
  }).supported, false);
});

test('E187 random-stat selection caps at six picks and preserves special gates', () => {
  const row = {
    candidates: Array.from({ length: 16 }, (_, index) => ({
      probability: index === 13 ? 0 : 2000,
      minimum: index >= 13 ? -20 : -1,
      maximum: index >= 13 ? 20 : 1,
    })),
  };
  row.candidates[14].probability = 2000;
  row.candidates[15].probability = 2000;
  const capped = modelRandomStatSelection({
    category: 4,
    row,
    randomValues: Array(14).fill(0),
  });
  assert.equal(capped.acceptedCount, 6);
  assert.equal(capped.capReached, true);
  assert.equal(capped.accepted[0].keySigned16, -0x159f);
  assert.equal(capped.accepted[5].keySigned16, -0x159a);
  assert.equal(capped.accepted[0].keyOffset, 'slotRecord+0x1a');
  assert.equal(capped.accepted[0].valueOffset, 'slotRecord+0x2a');
  assert.equal(capped.randomValuesConsumed, 12);

  const transformed = modelRandomStatSelection({
    category: 4,
    itemWeaponCategoryRaw: 0x0f,
    row: {
      candidates: Array.from({ length: 16 }, (_, index) => ({
        probability: index === 13 ? 10000 : 0,
        minimum: 20,
        maximum: 20,
      })),
    },
    randomValues: [0, 0x3fffffff],
  });
  assert.equal(transformed.effectiveCategory, 1);
  assert.equal(transformed.acceptedCount, 1);
  assert.equal(transformed.accepted[0].keySigned16, -0x1592);
  assert.equal(transformed.accepted[0].value, 0);

  const automatic = modelRandomStatSelection({
    category: 5,
    row: {
      candidates: [
        { probability: 10001, minimum: -2, maximum: 2 },
        ...Array.from({ length: 15 }, () => ({
          probability: 0,
          minimum: 0,
          maximum: 0,
        })),
      ],
    },
    randomValues: [0x40000000],
  });
  assert.equal(automatic.randomValuesConsumed, 1);
  assert.equal(automatic.acceptedCount, 1);
  assert.equal(automatic.accepted[0].value, 0);

  assert.equal(modelRandomStatSelection({
    category: 1,
    row: {
      candidates: Array.from({ length: 16 }, () => ({
        probability: 0,
        minimum: 0,
        maximum: 0,
      })),
    },
    randomValues: [],
  }).acceptedCount, 0);
});

test('E187 number model swaps inverted bounds and truncates toward zero', () => {
  assert.deepEqual(modelNumber({ lower: 1, upper: 10000, randomValue: 0 }), {
    lower: 1,
    upper: 10000,
    randomValue: 0,
    result: 1,
  });
  assert.equal(modelNumber({
    lower: 1,
    upper: 10000,
    randomValue: 2_147_483_647,
  }).result, 10000);
  const inverted = modelNumber({
    lower: 10,
    upper: -10,
    randomValue: 1_073_741_824,
  });
  assert.equal(inverted.lower, -10);
  assert.equal(inverted.upper, 10);
  assert.equal(inverted.result, 0);
  assert.equal(modelNumber({
    lower: 20,
    upper: 20,
    randomValue: 0,
  }).result, 20);
});

test('E187 NPC equipment eligibility, vacancy and autoequip miss defect are explicit', () => {
  assert.deepEqual(modelNpcEquipable({
    itemLevel: 10,
    runtimeLevel: 10,
    bitflagMatch: 1,
    slotIntersectionCount: 1,
  }), { equipable: true, rejectionCode: null, branch: null });
  assert.equal(modelNpcEquipable({
    itemLevel: 11,
    runtimeLevel: 10,
    bitflagMatch: 1,
    slotIntersectionCount: 1,
  }).rejectionCode, 1);
  assert.equal(modelNpcEquipable({
    itemLevel: 10,
    runtimeLevel: 10,
    definitionBlock2c: 0x100,
    bitflagMatch: 1,
    slotIntersectionCount: 1,
  }).rejectionCode, 2);
  assert.equal(modelNpcEquipable({
    itemLevel: 10,
    runtimeLevel: 10,
    bitflagMatch: 0,
    slotIntersectionCount: 1,
  }).rejectionCode, 3);
  assert.equal(modelNpcEquipable({
    itemLevel: 10,
    runtimeLevel: 10,
    bitflagMatch: 1,
    slotIntersectionCount: 0,
  }).rejectionCode, 4);
  assert.equal(modelNpcEquipable({
    itemLevel: 10,
    runtimeLevel: 10,
    bitflagMatch: 1,
    slotIntersectionCount: 1,
    slotZeroWeaponRule: true,
    weaponTypeRaw: 9,
    npcSkill0x12: -1,
  }).rejectionCode, 5);

  assert.equal(modelFindVacantEquip({
    occupiedMask: (1 << 1) | (1 << 3),
    allowedMask: 0b1111,
  }).selectedSlot, 2);
  assert.equal(modelFindVacantEquip({
    occupiedMask: 0b1111,
    allowedMask: 0b1111,
  }).selectedSlot, -1);
  assert.deepEqual(modelNpcVacantRecordIndex(1), {
    slotWord: 1,
    recordIndex: 0,
    recordOffsetFromRuntime: 0x708,
    pcRecordOffsetFromRuntime: 0xd30,
  });
  assert.equal(modelNpcVacantRecordIndex(5).recordOffsetFromRuntime, 0x708 + 84 * 4);
  assert.deepEqual(modelFirstCandidateGate([false, true, true]), {
    candidateAvailable: [false, true, true],
    selected: null,
    laterCandidatesAttempted: false,
  });
  assert.equal(modelFirstCandidateGate([true, false]).selected, 0);
  const valid = modelAutoequipNpc({
    kindRaw: 4,
    findItypeIndex: 4,
    vacantSlot: 2,
    lookCode: 0x1a2b3c4d,
  });
  assert.equal(valid.writtenSlotWord, 5);
  assert.equal(valid.recordIndex, 4);
  assert.equal(valid.lookCodeOffset, 'spawn+0xc8');
  assert.equal(valid.copiesBytes, 84);
  assert.equal(valid.callsNpcAdjustEquipItemsAfterCopy, true);
  assert.equal(modelAutoequipNpc({
    kindRaw: 2,
    findItypeIndex: 0,
    vacantSlot: 0,
    lookCode: 0,
  }).handled, false);
  const miss = modelAutoequipNpc({
    kindRaw: 4,
    findItypeIndex: -1,
    vacantSlot: 0,
    lookCode: 0,
  });
  assert.equal(miss.staticDefect.unguardedInventoryMiss, true);
  assert.equal(miss.staticDefect.writtenSlotWord, 0);
  assert.equal(miss.staticDefect.copyDestinationOffsetFromRuntime, 0x6b4);
});

test('E187 equip_spawn_npc roll boundaries and million cap match E117 formula', () => {
  const below = modelEquipSpawnNpcRoll({
    roll: 3000,
    dropMultiply: 100,
    slotPpm: 3000,
    itemId: 1001,
    itemResolved: true,
  });
  assert.equal(below.scaledRoll, 3000);
  assert.equal(below.hit, true);
  const above = modelEquipSpawnNpcRoll({
    roll: 3001,
    dropMultiply: 100,
    slotPpm: 3000,
    itemId: 1001,
    itemResolved: true,
  });
  assert.equal(above.scaledRoll, 3001);
  assert.equal(above.hit, false);
  assert.equal(modelEquipSpawnNpcRoll({
    roll: 6000,
    dropMultiply: 200,
    slotPpm: 3000,
    itemId: 1001,
    itemResolved: true,
  }).scaledRoll, 3000);
  assert.equal(modelEquipSpawnNpcRoll({
    roll: 1_000_000,
    dropMultiply: 50,
    slotPpm: 1_000_000,
    itemId: 1001,
    itemResolved: true,
  }).scaledRoll, 1_000_000);
  assert.equal(modelEquipSpawnNpcRoll({
    roll: 1,
    dropMultiply: 100,
    slotPpm: 1_000_000,
    itemId: 5288,
    itemResolved: false,
  }).hit, false);
});

test('E187 NPC active weapon transition ignores casting and excludes group2', () => {
  const zeroToOne = modelNpcActiveWeaponTransition({
    oldActive: 0,
    newActive: 1,
    occupiedMask: (1 << 1) | (1 << 2),
    casting: true,
  });
  assert.equal(zeroToOne.applied, true);
  assert.equal(zeroToOne.activeAfter, 1);
  assert.deepEqual(zeroToOne.strip, [1]);
  assert.deepEqual(zeroToOne.wear, [2]);
  assert.equal(zeroToOne.castingInputIgnored, true);
  assert.equal(modelNpcActiveWeaponTransition({
    oldActive: 0,
    newActive: 1,
    occupiedMask: (1 << 0) | (1 << 1) | (1 << 2),
  }).applied, false);
  const oneToZero = modelNpcActiveWeaponTransition({
    oldActive: 1,
    newActive: 0,
    occupiedMask: 1 << 0,
    casting: true,
  });
  assert.equal(oneToZero.applied, true);
  assert.deepEqual(oneToZero.wear, [0]);
  assert.equal(modelNpcActiveWeaponTransition({
    oldActive: 1,
    newActive: 0,
    occupiedMask: (1 << 0) | (1 << 2),
  }).reason, 'slot2-occupied');
  assert.equal(modelNpcActiveWeaponTransition({
    oldActive: 2,
    newActive: 0,
    occupiedMask: (1 << 0) | (1 << 3),
  }).reason, 'active2-not-supported');
});

test('E187 npc_adjust_equip_items filters slots and accumulates mapped fields', () => {
  assert.equal(NPC_DELTA_BYTE_MAP[0x4c], 0x74);
  assert.equal(NPC_DELTA_BYTE_MAP[0x55], 0x8c);
  assert.equal(NPC_SIGNED16_TRANSFER_MAP[0x5a], 0xb6c);
  assert.equal(NPC_U16_TRANSFER_MAP[0x5e], 0xbb0);
  assert.equal(modelActiveSlotAllowed(1, 0), true);
  assert.equal(modelActiveSlotAllowed(1, 1), false);
  assert.equal(modelActiveSlotAllowed(2, 1), true);
  assert.equal(modelActiveSlotAllowed(4, 2), true);
  assert.equal(modelActiveSlotAllowed(5, 9), true);
  assert.equal(modelActiveSlotAllowed(21, 9), true);
  assert.equal(modelActiveSlotAllowed(22, 0), false);

  const adjusted = modelNpcAdjustEquipItems({
    activeWeapon: 0,
    entries: [
      {
        slot: 1,
        definitionByteFields: { 0x4c: 3, 0x4d: -2 },
        itemBaseFields: { 0x56: 120, 0x60: 500 },
        definitionByte26: 5,
        rawArmorU16: 20,
        categoryForArmor: 0,
      },
      {
        slot: 2,
        definitionByteFields: { 0x4c: 99 },
        itemBaseFields: { 0x56: 999 },
        definitionByte26: 1,
        categoryForArmor: 1,
        armorAcResolved: 44,
      },
      {
        slot: 5,
        definitionByteFields: { 0x55: 4 },
        itemBaseFields: { 0x5e: 300 },
        definitionByte26: 1,
        categoryForArmor: 1,
        armorAcResolved: 12,
      },
    ],
    initialFields: { curAC: 10 },
  });
  assert.deepEqual(adjusted.acceptedSlots, [1, 5]);
  assert.deepEqual(adjusted.skippedSlots, [2]);
  assert.equal(adjusted.fields[0x74], 3);
  assert.equal(adjusted.fields[0x84], -2);
  assert.equal(adjusted.fields[0xb64], 120);
  assert.equal(adjusted.fields[0xba8], 500);
  assert.equal(adjusted.fields[0x8c], 4);
  assert.equal(adjusted.fields[0xbb0], 300);
  assert.equal(adjusted.fields.curAC, 42);
  assert.equal(adjusted.rollbackOnUnequip, false);
  assert.equal(adjusted.armorContributions.length, 2);
});

test('E187 current AC formula and basic-stat notification gate are exact', () => {
  const player = modelSpawnAdjustCurAc({
    spawnKindRaw: 2,
    notifyFlag: 1,
    skillRaw: 10,
    baseAc: 20,
  });
  assert.deepEqual(player, {
    skill: 10,
    baseAc: 20,
    currentAc: 70,
    changed: true,
    notifySent: true,
    notifiedBasicStatId: 0x0b,
  });
  assert.equal(modelSpawnAdjustCurAc({
    spawnKindRaw: 2,
    notifyFlag: 0,
    skillRaw: 10,
    baseAc: 20,
  }).notifySent, false);
  const npc = modelSpawnAdjustCurAc({
    spawnKindRaw: 4,
    notifyFlag: 1,
    skillRaw: -5,
    baseAc: 20,
  });
  assert.equal(npc.skill, 0);
  assert.equal(npc.currentAc, 20);
  assert.equal(npc.notifySent, false);
});

test('E187 buildArtifacts closes 41 invariants, 5 content files and a self-excluding manifest', () => {
  assert.equal(baselineArtifacts.invariants.assertions.total, 41);
  assert.equal(baselineArtifacts.invariants.assertions.passed, 41);
  assert.equal(baselineArtifacts.invariants.assertions.failed, 0);
  assert.equal(baselineArtifacts.invariants.assertionIds.length, 41);
  assert.equal(baselineArtifacts.inputPins.length, 16);
  assert.equal(baselineArtifacts.totals.verifiedSymbolPins, 46);
  assert.equal(baselineArtifacts.totals.rawAnchors, 10);
  assert.equal(baselineArtifacts.totals.residualCount, 15);
  assert.equal(baselineArtifacts.totals.implementationRequirements, 16);
  assert.equal(baselineArtifacts.totals.acceptanceVectors, 20);

  assert.deepEqual(Object.keys(baselineArtifacts.contentDocuments), CONTENT_OUTPUT_NAMES);
  assert.equal(Object.keys(baselineArtifacts.contentDocuments).includes('manifest.json'), false);
  assert.equal(
    baselineArtifacts.contentDocuments['evidence.json'].readonlyBoundary.verifierStaticOnly,
    true,
  );
  assert.equal(
    baselineArtifacts.contentDocuments['implementation-contract.json'].residuals.length,
    15,
  );
  assert.equal(
    baselineArtifacts.contentDocuments['implementation-contract.json'].implementationRequirements.length,
    16,
  );

  const manifest = baselineArtifacts.manifestDocument;
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(manifest.files['manifest.json'], undefined);
  const verified = verifyManifestDocument(
    manifest,
    baselineArtifacts.contentDocuments,
    baselineArtifacts.invariants,
    baselineArtifacts.totals,
    baselineArtifacts.gates,
  );
  assert.deepEqual(verified, {
    checked: 5,
    matched: 5,
    manifestSelfExcluded: true,
  });

  const mutatedManifest = structuredClone(manifest);
  mutatedManifest.files['evidence.json'].sha256 = '0'.repeat(64);
  assert.throws(
    () => verifyManifestDocument(
      mutatedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => (
      error instanceof E187Error
      && error.code === 'manifest-mismatch'
      && error.message.includes('manifest-file-evidence.json')
    ),
  );
  const leakedManifest = structuredClone(manifest);
  leakedManifest.files['manifest.json'] = { sha256: 'f'.repeat(64) };
  assert.throws(
    () => verifyManifestDocument(
      leakedManifest,
      baselineArtifacts.contentDocuments,
      baselineArtifacts.invariants,
      baselineArtifacts.totals,
      baselineArtifacts.gates,
    ),
    (error) => error instanceof E187Error && error.code === 'manifest-mismatch',
  );
});

test('E187 artifact invariants reject mutations across every content document', () => {
  assertInvariantFailure((documents) => {
    documents['evidence.json'].totals.primarySymbolPins = 32;
  }, 'evidence-totals-consistency');
  assertInvariantFailure((documents) => {
    documents['evidence.json'].readonlyBoundary.verifierNetworkUsed = true;
  }, 'readonly-boundary');
  assertInvariantFailure((documents) => {
    documents['npc-equipment-active-weapon-contract.json']
      .containerReconciliation.dynamicOwner = '184-byte ItemBase';
  }, 'contract-record-layouts');
  assertInvariantFailure((documents) => {
    documents['combat-cache-contract.json']
      .rangeContract.groupSlots[2].slots = [4];
  }, 'range-group2-slot3');
  assertInvariantFailure((documents) => {
    documents['combat-outcome-matrix.json']
      .highlightedOutcomes.group2RangeSlot3Witness.range = 60;
  }, 'outcome-matrix-consistency');
  assertInvariantFailure((documents) => {
    documents['implementation-contract.json'].residuals[0].status = 'closed';
  }, 'residual-ledger');
  assertInvariantFailure((documents) => {
    documents['implementation-contract.json'].staticOnly = false;
  }, 'schema-implementation-contract.json');
});

test('E187 CLI supports help, verify and write modes and rejects unknown arguments', () => {
  assert.deepEqual(parseCliArguments([]), { mode: '--verify' });
  assert.deepEqual(parseCliArguments(['--write']), { mode: '--write' });
  assert.equal(assertSupportedArguments(['--help']), '--help');
  assert.throws(
    () => assertSupportedArguments(['--unknown']),
    (error) => error instanceof E187Error && error.code === 'unsupported-arguments',
  );
  const help = runCli(['--help']);
  assert.equal(help.status, 0, help.stderr);
  const helpJson = JSON.parse(help.stdout);
  assert.equal(helpJson.evidenceId, 'E187');
  assert.equal(helpJson.round, 174);
  assert.equal(helpJson.issue, 190);
  assert.equal(helpJson.defaultMode, 'readback');
  assert.equal(helpJson.readbackChecks, 6);
  assert.equal(helpJson.outputDirectory, OUTPUT_LOGICAL_ROOT);
  assert.equal(helpJson.report, REPORT_RELATIVE_PATH);
  assert.equal(helpJson.readonlyBoundary.runtimeClaim, false);

  const bad = runCli(['--bad']);
  assertCliFailure(bad, 'unsupported-arguments');
  const missing = runCli([], path.join(temporaryRoot, 'does-not-exist'));
  assertCliFailure(missing, 'readback-incomplete');
});

test('E187 CLI write is deterministic and default readback checks all six files', () => {
  const first = JSON.parse(baselineRun.stdout);
  assert.equal(first.mode, 'write');
  assert.equal(first.assertions.total, 41);
  assert.equal(first.assertions.passed, 41);
  assert.equal(first.readback.checked, 6);
  assert.equal(first.readback.matched, 6);
  assert.equal(first.readback.manifestSelfExcluded, true);
  assert.equal(first.staticOnly, true);
  assert.equal(first.runtimeClaim, false);
  assert.deepEqual(
    first.files,
    Object.fromEntries(
      OUTPUT_NAMES.map((name) => [
        name,
        {
          path: `${OUTPUT_LOGICAL_ROOT}/${name}`,
          ...baselineHashes[name],
        },
      ]),
    ),
  );

  const secondDirectory = copyOutput('second-write');
  const second = runCli(['--write'], secondDirectory);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(outputIdentities(secondDirectory), baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(secondDirectory), []);

  const readback = runCli([], secondDirectory);
  assert.equal(readback.status, 0, readback.stderr);
  const readbackJson = JSON.parse(readback.stdout);
  assert.equal(readbackJson.mode, 'readback');
  assert.equal(readbackJson.readback.checked, 6);
  assert.equal(readbackJson.readback.matched, 6);
  assert.deepEqual(readbackJson.files, first.files);

  const rebuilt = buildArtifacts({ rootDirectory: repoRoot });
  assert.deepEqual(rebuilt.expectedBuffers, baselineArtifacts.expectedBuffers);
  assert.deepEqual(verifyExpectedOutputs(
    secondDirectory,
    rebuilt.expectedTexts,
    rebuilt.expectedBuffers,
  ).matched, 6);
});

test('E187 output shape validation rejects missing, extra, link and nonregular entries', () => {
  assert.deepEqual(inspectOutputDirectory(path.join(temporaryRoot, 'absent')), {
    exists: false,
    directoryError: null,
    entries: [],
    unexpectedEntries: [],
    expectedNonRegularEntries: [],
    missingExpectedEntries: [...OUTPUT_NAMES],
  });
  assert.equal(
    inspectOutputDirectory(path.join(temporaryRoot, 'absent')).entries.length,
    0,
  );
  assert.throws(
    () => rejectUnsafeOutputShape({
      directoryError: 'output-directory-is-symlink-or-junction',
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
    }),
    (error) => (
      error instanceof E187Error
      && error.code === 'output-directory-is-symlink-or-junction'
    ),
  );
  assert.throws(
    () => rejectUnsafeOutputShape({
      directoryError: null,
      unexpectedEntries: ['extra.txt'],
      expectedNonRegularEntries: [],
    }),
    (error) => error instanceof E187Error && error.code === 'output-shape-violation',
  );

  const missing = copyOutput('missing-entry');
  fs.unlinkSync(path.join(missing, 'evidence.json'));
  assertCliFailure(runCli([], missing), 'readback-incomplete');

  const extra = copyOutput('extra-entry');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assertCliFailure(runCli([], extra), 'output-shape-violation');
  assert.throws(
    () => writeArtifactsAtomically(extra, baselineArtifacts),
    (error) => error instanceof E187Error && error.code === 'output-shape-violation',
  );
  assert.deepEqual(workspaceSiblingNoise(extra), []);

  const nonregular = copyOutput('nonregular-entry');
  fs.unlinkSync(path.join(nonregular, 'evidence.json'));
  fs.mkdirSync(path.join(nonregular, 'evidence.json'));
  assertCliFailure(runCli([], nonregular), 'output-shape-violation');

  const linkPath = path.join(temporaryRoot, 'linked-output');
  createDirectoryLink(baselineDirectory, linkPath);
  try {
    const linkedShape = inspectOutputDirectory(linkPath);
    assert.equal(
      linkedShape.directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assertCliFailure(
      runCli([], linkPath),
      'output-directory-is-symlink-or-junction',
    );
  } finally {
    removeLink(linkPath);
  }
});

test('E187 readback rejects tampering, secrets and host-path leakage', () => {
  const tampered = copyOutput('tampered-entry');
  const tamperedPath = path.join(tampered, 'evidence.json');
  const original = fs.readFileSync(tamperedPath, 'utf8');
  const parsed = JSON.parse(original);
  parsed.totals.mobRows = 1;
  fs.writeFileSync(tamperedPath, stableJson(parsed));
  assertCliFailure(runCli([], tampered), 'output-content-mismatch');

  const secret = copyOutput('secret-entry');
  fs.appendFileSync(
    path.join(secret, 'evidence.json'),
    '\nBearer abcdefghijklmnopqrstuvwxyz\n',
  );
  assertCliFailure(runCli([], secret), 'secret-pattern-detected');

  const hostPath = copyOutput('host-path-entry');
  fs.appendFileSync(
    path.join(hostPath, 'evidence.json'),
    '\nC:\\Users\\synthetic\\artifact.json\n',
  );
  assertCliFailure(runCli([], hostPath), 'host-path-leak');

  for (const secretText of [
    'Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    'mysql://user:supersecret@example.invalid/database',
  ]) {
    assert.throws(
      () => assertNoSecretPatterns(secretText, 'synthetic-secret'),
      (error) => (
        error instanceof E187Error && error.code === 'secret-pattern-detected'
      ),
    );
  }
  assert.doesNotThrow(() => assertNoSecretPatterns('static evidence only', 'safe'));
  for (const hostText of [
    'C:\\Users\\synthetic\\file',
    '/tmp/gayax-e187',
    'AppData/Local/Temp',
  ]) {
    assert.throws(
      () => assertNoHostPathLeaks(hostText, 'synthetic-host-path'),
      (error) => error instanceof E187Error && error.code === 'host-path-leak',
    );
  }
  assert.doesNotThrow(() => assertNoHostPathLeaks('server/home/game/newworld', 'safe'));
});

test('E187 pinned-copy build matches baseline and server root environment resolves logically', () => {
  const pinnedRepoRoot = path.join(temporaryRoot, 'pinned-copy-root');
  const pinnedServerHome = path.join(temporaryRoot, 'pinned-server-home');
  for (const inputPin of INPUT_PINS) {
    let destination;
    if (inputPin.storage === 'server-home') {
      destination = path.join(
        pinnedServerHome,
        ...inputPin.serverHomeRelative.split('/'),
      );
    } else {
      destination = path.join(
        pinnedRepoRoot,
        ...inputPin.path.split('/'),
      );
    }
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(resolveInputPath(inputPin, repoRoot), destination);
  }
  const copiedPins = verifyPinnedFiles({
    rootDirectory: pinnedRepoRoot,
    serverHomeDirectory: pinnedServerHome,
  });
  assert.equal(copiedPins.length, 16);
  assert.ok(copiedPins.every((entry) => entry.matched === true));
  const copiedArtifacts = buildArtifacts({
    rootDirectory: pinnedRepoRoot,
    serverHomeDirectory: pinnedServerHome,
  });
  assert.deepEqual(
    copiedArtifacts.invariants.assertions,
    baselineArtifacts.invariants.assertions,
  );
  assert.deepEqual(
    copiedArtifacts.expectedBuffers,
    baselineArtifacts.expectedBuffers,
  );

  const previousServerRoot = process.env.GAYAX_E187_SERVER_ROOT;
  process.env.GAYAX_E187_SERVER_ROOT = pinnedServerHome;
  try {
    assert.equal(
      resolveServerHomeDirectory(),
      path.resolve(pinnedServerHome),
    );
    assert.equal(
      resolveInputPath(INPUT_PINS.find((entry) => entry.id === 'zoned')),
      path.join(pinnedServerHome, 'game', 'newworld', 'zoned', 'zoned'),
    );
  } finally {
    if (previousServerRoot === undefined) {
      delete process.env.GAYAX_E187_SERVER_ROOT;
    } else {
      process.env.GAYAX_E187_SERVER_ROOT = previousServerRoot;
    }
  }

  const zonedPin = INPUT_PINS.find((entry) => entry.id === 'zoned');
  const zonedPath = resolveInputPath(
    zonedPin,
    pinnedRepoRoot,
    pinnedServerHome,
  );
  const original = fs.readFileSync(zonedPath);
  const mutated = Buffer.from(original);
  mutated[0] ^= 0x01;
  fs.writeFileSync(zonedPath, mutated);
  assert.throws(
    () => buildArtifacts({
      rootDirectory: pinnedRepoRoot,
      serverHomeDirectory: pinnedServerHome,
    }),
    (error) => (
      error instanceof E187Error
      && error.code === 'input-pin-mismatch'
      && error.message.includes('zoned')
    ),
  );
  fs.writeFileSync(zonedPath, original);
  assert.equal(
    verifyPinnedFiles({
      rootDirectory: pinnedRepoRoot,
      serverHomeDirectory: pinnedServerHome,
    }).every((entry) => entry.matched),
    true,
  );
});

test('E187 outputs remain static, secret-free and free of host paths or prohibited wording', () => {
  assert.deepEqual(
    fs.readdirSync(defaultOutputDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  for (const name of OUTPUT_NAMES) {
    const filePath = path.join(defaultOutputDirectory, name);
    const text = fs.readFileSync(filePath, 'utf8');
    assert.doesNotThrow(() => assertNoSecretPatterns(text, name));
    assert.doesNotThrow(() => assertNoHostPathLeaks(text, name));
    assert.doesNotMatch(text, /\b1:1\b/iu);
    assert.doesNotMatch(text, /\bA-closed\b/iu);
    assert.doesNotMatch(text, /runtime[\s-]claim/iu);
    const parsed = JSON.parse(text);
    assert.equal(parsed.staticOnly, true, name);
    assert.equal(parsed.runtimeClaim, false, name);
    assert.equal(parsed.evidenceGrade, 'C', name);
    assert.equal(parsed.evidenceId, 'E187', name);
  }
  for (const requirement of IMPLEMENTATION_REQUIREMENT_SPECS) {
    assert.equal(requirement.id.startsWith('E187-IR'), true);
  }
  for (const residual of RESIDUAL_SPECS) {
    assert.equal(residual.id.startsWith('E187-R'), true);
  }
  assert.equal(ACCEPTANCE_VECTOR_SPECS.length, 20);
});

test('E187 report, verifier, test and six artifacts close as one readable bundle', () => {
  assert.equal(fs.existsSync(reportPath), true, REPORT_RELATIVE_PATH);
  const reportText = fs.readFileSync(reportPath, 'utf8');
  assert.ok(reportText.length > 15_000);
  assert.match(reportText, /^---\r?\n/u);
  assert.match(reportText, /evidenceId:\s*E187/u);
  assert.match(reportText, /round:\s*174/u);
  assert.match(reportText, /issue:\s*190/u);
  assert.match(reportText, /#190/u);
  assert.match(reportText, /staticOnly=true/u);
  assert.match(reportText, /runtimeClaim=false/u);
  assert.match(reportText, /41\/41/u);
  assert.match(reportText, /6\/6/u);
  assert.match(reportText, /33/u);
  assert.match(reportText, /13/u);
  assert.match(reportText, /16/u);
  assert.match(reportText, /4,350/u);
  assert.match(reportText, /11,761/u);
  assert.match(reportText, /532/u);
  assert.match(reportText, /0x0808f894/u);
  assert.match(reportText, /slot3/u);
  assert.match(reportText, /84-byte/u);
  assert.match(reportText, /184-byte/u);
  assert.match(reportText, /0xea6e/u);
  assert.match(reportText, /six-pick|sixth|6-pick/iu);
  assert.match(reportText, /E187-C01/u);
  assert.match(reportText, /E187-C06/u);
  for (const residual of RESIDUAL_SPECS.map((entry) => entry.id)) {
    assert.ok(reportText.includes(residual), `report missing ${residual}`);
  }
  for (const requirement of IMPLEMENTATION_REQUIREMENT_SPECS.map((entry) => entry.id)) {
    assert.ok(reportText.includes(requirement), `report missing ${requirement}`);
  }
  for (const vector of ACCEPTANCE_VECTOR_SPECS) {
    assert.ok(reportText.includes(vector), `report missing ${vector}`);
  }
  assert.doesNotMatch(reportText, /AppData/iu);
  assert.doesNotMatch(reportText, /C:\\Users\\/iu);
  assert.doesNotMatch(reportText, /\/tmp\//iu);
  assert.doesNotMatch(reportText, /\b1:1\b/iu);
  assert.doesNotMatch(reportText, /\bA-closed\b/iu);
  assert.doesNotMatch(reportText, /runtime[\s-]claim/iu);
  assert.equal(reportText.includes(temporaryRoot), false);
  assert.equal(reportText.includes(os.tmpdir()), false);
  assert.doesNotThrow(() => assertNoSecretPatterns(reportText, 'e187-report'));

  for (const name of OUTPUT_NAMES) {
    assert.ok(reportText.includes(name), `report missing ${name}`);
    assert.ok(
      reportText.includes(baselineHashes[name].sha256),
      `report missing SHA-256 for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].bytes)),
      `report missing byte count for ${name}`,
    );
    assert.ok(
      reportText.includes(String(baselineHashes[name].lines)),
      `report missing line count for ${name}`,
    );
  }
  for (const [filePath, relativePath] of [
    [verifierPath, SCRIPT_RELATIVE_PATH],
    [testPath, TEST_RELATIVE_PATH],
  ]) {
    const identity = fileIdentity(filePath);
    assert.ok(reportText.includes(relativePath));
    assert.ok(reportText.includes(identity.sha256));
    assert.ok(reportText.includes(String(identity.bytes)));
    assert.ok(reportText.includes(String(identity.lines)));
  }
  assert.deepEqual(
    outputIdentities(defaultOutputDirectory),
    baselineHashes,
  );
  assert.deepEqual(
    fs.readdirSync(defaultOutputDirectory).sort(),
    [...OUTPUT_NAMES].sort(),
  );
  assert.equal(
    fs.readdirSync(defaultOutputDirectory).includes(path.basename(reportPath)),
    false,
  );
});
