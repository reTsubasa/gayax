import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  BSS_SYMBOL_PINS,
  CONTENT_OUTPUT_NAMES,
  DATA_SYMBOL_PINS,
  DEFAULT_OUTPUT_DIRECTORY,
  DIRECT_CALL_TARGETS,
  E193Error,
  EXPECTED_ACTIVE_WEAPON_ROWS,
  GENERATED_AT,
  INPUT_PINS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  RAW_ANCHOR_SPECS,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  STORAGE_SYMBOL_PINS,
  SYMBOL_PINS,
  assertNoHostPathLeaks,
  assertNoSecretPatterns,
  assertSupportedArguments,
  battleBodySkipsActiveWeapon,
  buildArtifacts,
  canonicalize,
  countLines,
  inspectOutputDirectory,
  loadPinnedInputs,
  modelActiveWeaponMessage,
  modelDeleteBattleTimer,
  modelGroup2Damage,
  modelMakeBattleTimer,
  modelMissedPulse,
  modelNotifyDamageFrame,
  modelPlayerActiveWeaponTransition,
  modelRandomStatLookup,
  modelRandomStatTarget,
  modelRngSeed,
  modelSchedulerTickSchedule,
  modelTickUpdateProgress,
  modelUnknownActiveWeaponDispatch,
  parseElf32Image,
  parseElf32Sections,
  parseElf32SymbolTable,
  parseItemRandomStatTable,
  parseStatBonusTable,
  rejectUnsafeOutputShape,
  selectTextSection,
  sha256,
  stableJson,
  verifyExpectedOutputs,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e193-combat-residuals-static.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e193-combat-residuals-static.mjs',
);
const testPath = path.join(
  repoRoot,
  'gayax-web',
  'test',
  'e193-combat-residuals-static.test.js',
);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    bytes: buffer.length,
    lines: countLines(buffer),
    sha256: sha256(buffer),
  };
}

function outputHashes(directory) {
  return Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      fileIdentity(path.join(directory, name)),
    ]),
  );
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
    entry.startsWith('.gayax-e193-stage-')
    || entry.startsWith(`${baseName}.gayax-e193-backup-`)
  ));
}

function runCli(argumentsList, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E193_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-e193-test-'),
  );
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts({ rootDirectory: repoRoot });
  writeArtifactsAtomically(baselineDirectory, baselineArtifacts);
  baselineHashes = outputHashes(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e193-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E193 metadata, serialization and readonly boundary are deterministic', () => {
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
  assert.equal(
    stableJson({ b: 1, a: 2 }),
    '{\n  "a": 2,\n  "b": 1\n}\n',
  );
  assert.equal(ROUND.evidenceId, 'E193');
  assert.deepEqual(ROUND.parentEvidenceIds, ['E187']);
  assert.equal(ROUND.round, 182);
  assert.equal(ROUND.issue, 200);
  assert.equal(ROUND.date, '2026-12-20');
  assert.equal(ROUND.routeKey, 'RR-16+RR-11');
  assert.deepEqual(ROUND.routeIds, ['RR-16', 'RR-11']);
  assert.equal(
    ROUND.status,
    'static-residual-subclaims-closed-runtime-open',
  );
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY.endsWith('reverse-e193-combat-residuals-static'),
    true,
  );
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e193-combat-residuals-static',
  );
  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'residual-closure-matrix.json',
    'active-weapon-runtime-contract.json',
    'scheduler-rng-table-contract.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 5));
  assert.equal(OUTPUT_NAMES.length, 6);
  assert.equal(Object.keys(OUTPUT_SCHEMAS).length, 6);
  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierSshUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierServiceStartStop, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierGitWritePerformed, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.existingEvidenceModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);
  assert.equal(INPUT_PINS.length, 13);
  assert.equal(SYMBOL_PINS.length, 49);
  assert.equal(STORAGE_SYMBOL_PINS.length, 5);
  assert.equal(BSS_SYMBOL_PINS.length, 3);
  assert.equal(DATA_SYMBOL_PINS.length, 2);
  assert.equal(RAW_ANCHOR_SPECS.length, 35);
  assert.equal(DIRECT_CALL_TARGETS.length, 16);
  assert.equal(EXPECTED_ACTIVE_WEAPON_ROWS.length, 21);
  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /secret-pattern-detected/u,
  );
  assert.doesNotThrow(() => assertNoHostPathLeaks('server/home/game', 'fixture'));
  assert.throws(
    () => assertNoHostPathLeaks('C:\\Users\\example\\secret', 'fixture'),
    /host-path-leak/u,
  );
  assert.throws(
    () => assertNoHostPathLeaks('/tmp/private-output', 'fixture'),
    /host-path-leak/u,
  );
});

test('pinned ELF, storage symbols, raw anchors and call census match the binaries', () => {
  assert.equal(verifyPinnedFiles(repoRoot).length, 13);
  const { buffers } = loadPinnedInputs({ rootDirectory: repoRoot });
  const image = parseElf32Image(buffers.get('zoned'));
  const sections = parseElf32Sections(image);
  const symbols = parseElf32SymbolTable(image, sections);
  const textSection = selectTextSection(image, sections);
  assert.equal(image.machine, 3);
  assert.equal(image.segments.length, 2);
  assert.equal(textSection.index, 12);
  assert.equal(textSection.address, 0x0804a250);
  assert.equal(textSection.size, 0x000f5360);
  assert.equal(symbols.get('item_random_stat_table').address, 0x083c2680);
  assert.equal(symbols.get('item_random_stat_table').size, 18_000);
  assert.equal(symbols.get('pulse').address, 0x081673b0);
  assert.equal(symbols.get('missed_pulses').address, 0x081673b4);
  assert.equal(symbols.get('seed').address, 0x0817a1fc);
  assert.throws(
    () => parseElf32Image(Buffer.alloc(16), 'bad-elf'),
    /elf-header-invalid/u,
  );

  const evidence = baselineArtifacts.documents['evidence.json'];
  assert.deepEqual(
    evidence.inputPins.map((entry) => entry.id),
    INPUT_PINS.map((entry) => entry.id),
  );
  assert.equal(evidence.inputPins.every((entry) => entry.matched), true);
  const zonedPin = evidence.inputPins.find((entry) => entry.id === 'zoned');
  assert.deepEqual(
    {
      bytes: zonedPin.bytes,
      lines: zonedPin.lines,
      sha256: zonedPin.sha256,
    },
    {
      bytes: 3_380_823,
      lines: 10_243,
      sha256:
        '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
    },
  );

  const { source } = baselineArtifacts.invariants;
  assert.equal(source.binary.symbolEntries.length, 49);
  assert.equal(
    source.binary.symbolEntries.every((entry) => (
      entry.symtabMatched && entry.rawSliceMatched
    )),
    true,
  );
  assert.deepEqual(
    source.binary.storageSymbolEntries.map((entry) => ({
      id: entry.id,
      address: entry.address,
      bytes: entry.bytes,
      storage: entry.storage,
      initialHex: entry.initialHex ?? null,
    })),
    [
      {
        id: 'item_random_stat_table',
        address: '0x083c2680',
        bytes: 18_000,
        storage: 'bss',
        initialHex: null,
      },
      {
        id: 'pulse',
        address: '0x081673b0',
        bytes: 4,
        storage: 'data',
        initialHex: '01000000',
      },
      {
        id: 'missed_pulses',
        address: '0x081673b4',
        bytes: 4,
        storage: 'data',
        initialHex: '00000000',
      },
      {
        id: 'pulse_timecode',
        address: '0x083e982c',
        bytes: 2,
        storage: 'bss',
        initialHex: null,
      },
      {
        id: 'seed',
        address: '0x0817a1fc',
        bytes: 4,
        storage: 'bss',
        initialHex: null,
      },
    ],
  );
  const pulsePin = source.binary.storageSymbolEntries.find(
    (entry) => entry.id === 'pulse',
  );
  assert.equal(
    pulsePin.initialSha256,
    '67abdd721024f0ff4e0b3f4c2fc13bc5bad42d0b7851d456d88d203d15aaa450',
  );
  const missedPin = source.binary.storageSymbolEntries.find(
    (entry) => entry.id === 'missed_pulses',
  );
  assert.equal(
    missedPin.initialSha256,
    'df3f619804a92fdb4057192dc43dd748ea778adc52bc498ce80524c014b81119',
  );

  assert.equal(source.binary.rawAnchors.length, 35);
  assert.equal(
    source.binary.rawAnchors.every((entry) => (
      entry.symtabMatched === undefined && entry.rawSliceMatched
    )),
    true,
  );
  const anchorMap = new Map(
    source.binary.rawAnchors.map((entry) => [entry.id, entry]),
  );
  assert.deepEqual(anchorMap.get('battle_body_skip_group2'), {
    id: 'battle_body_skip_group2',
    address: '0x080bb29c',
    bytes: 26,
    sha256:
      '5f6cdc9101c12e0d907a0bd185c6f8aeb7bcc212d4e6d098de88737c3cfffabc',
    hex: '8b45f083b8b40100000275108b45f48b40108945f4e906fdffff',
    role: 'battle_body skips only active_weapon==2 entries',
    rawSliceMatched: true,
  });
  assert.equal(anchorMap.has('notify_copy_overwrite_commit'), true);
  assert.equal(anchorMap.has('game_loop_100ms_wait'), true);
  assert.equal(anchorMap.has('load_table_selector30_store'), true);

  const census = new Map(
    source.binary.directCallerCensus.map((entry) => [entry.target, entry]),
  );
  assert.equal(census.size, 16);
  assert.equal(census.get('random@@GLIBC_2.0').count, 6);
  assert.equal(census.get('srandom@@GLIBC_2.0').count, 1);
  assert.equal(census.get('my_random').count, 0);
  assert.equal(census.get('my_srandom').count, 0);
  assert.equal(census.get('heartbeat').count, 3);
  assert.equal(census.get('tick_update').count, 1);
  assert.equal(census.get('load_table').count, 52);
  assert.deepEqual(
    census.get('random@@GLIBC_2.0').sites.map((site) => site.owner),
    [
      'number',
      'lnumber',
      'dice',
      'process_start_craft',
      'process_start_craft',
      'process_start_gathering',
    ],
  );
  assert.deepEqual(
    census.get('heartbeat').sites.map((site) => site.owner),
    ['game_loop', 'old_game_loop', 'old_game_loop'],
  );
  assert.equal(
    census.get('load_table').sites.some(
      (site) => site.site === '0x08123398' && site.owner === 'boot_table',
    ),
    true,
  );
  assert.equal(
    census.get('DoNotifySpawnDamage').sites.every(
      (site) => site.owner === 'spawn_adjust_damage',
    ),
    true,
  );
  assert.equal(
    source.binary.directCallerCensus.reduce(
      (total, entry) => total + entry.count,
      0,
    ),
    73,
  );
  assert.equal(source.binary.sql.columnCount, 110);
  assert.equal(source.binary.sql.activeWeaponColumnIndex, 76);
  assert.equal(source.binary.sql.orderBy, 'Mob.MobID');
  assert.equal(source.binary.sql.outputRecordStrideBytes, 292);
  assert.deepEqual(source.binary.constants, {
    schedulerFloatPairA: [10, 100],
    schedulerFloatPairB: [100, 100],
    delayFloatPair: [100, 0.8999999761581421],
  });
});

test('active-weapon tables, propagation and transformations pin groups 2 and 10', () => {
  const contract = baselineArtifacts.documents[
    'active-weapon-runtime-contract.json'
  ];
  const { source } = baselineArtifacts.invariants;
  assert.equal(contract.issue, 200);
  assert.equal(contract.round, 182);
  assert.equal(contract.status, 'static-contract-closed-runtime-open');
  assert.deepEqual(contract.databaseSnapshot.mob.activeWeaponCensus, [
    { activeWeapon: 0, count: 4096 },
    { activeWeapon: 1, count: 233 },
    { activeWeapon: 2, count: 20 },
    { activeWeapon: 10, count: 1 },
  ]);
  assert.equal(contract.databaseSnapshot.mob.physicalRowCount, 4350);
  assert.equal(contract.databaseSnapshot.mob.activeRowCount, 4350);
  assert.equal(contract.databaseSnapshot.mob.recordLength, 1990);
  assert.equal(contract.databaseSnapshot.mob.columnCount, 124);
  assert.equal(contract.databaseSnapshot.mob.activeWeaponColumnOffset, 1834);
  assert.equal(contract.databaseSnapshot.item.physicalRowCount, 11_761);
  assert.equal(contract.databaseSnapshot.item.activeRowCount, 11_761);
  assert.equal(contract.databaseSnapshot.item.selectedItems.length, 15);
  assert.deepEqual(
    source.databases.mob.nonStandardRows.map((row) => ({
      MobID: row.MobID,
      row: row.myisamRowIndex,
      activeWeapon: row.activeWeapon,
    })),
    EXPECTED_ACTIVE_WEAPON_ROWS,
  );
  assert.equal(contract.summary.nonStandardMobRows, 21);
  assert.equal(contract.summary.group2Rows, 20);
  assert.equal(contract.summary.group10Rows, 1);
  assert.equal(contract.summary.staticFixtures, 17);
  assert.equal(contract.summary.runtimeOpenItems, 4);
  assert.deepEqual(
    contract.corrections.map((entry) => entry.id),
    ['E193-C01', 'E193-C02', 'E193-C03', 'E193-C04', 'E193-C05'],
  );

  assert.equal(contract.group2Contract.count, 20);
  assert.equal(contract.group2Contract.mobIds.length, 20);
  assert.deepEqual(contract.group2Contract.levelRange, [100, 120]);
  assert.equal(contract.group2Contract.type, 1);
  assert.equal(contract.group2Contract.subclass, 17);
  assert.equal(contract.group2Contract.delay, 100);
  assert.deepEqual(contract.group2Contract.handDamage, [100, 114]);
  assert.deepEqual(contract.group2Contract.races, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(contract.group2Contract.class8MobIds, [50018, 50076]);
  assert.deepEqual(contract.group2Contract.itemIds, [
    1551, 1552, 1553, 1554, 0, 1040, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  assert.deepEqual(contract.group2Contract.weaponItem, {
    ItemID: 1040,
    slotMask: 8,
    activeSlotIndex: 3,
    category: 4,
    weaponType: 13,
  });
  for (const row of source.databases.mob.group2Rows) {
    assert.equal(row.activeWeapon, 2);
    assert.equal(row.levelMin, 100);
    assert.equal(row.levelMax, 120);
    assert.equal(row.type, 1);
    assert.equal(row.subclass, 17);
    assert.equal(row.delay, 100);
    assert.equal(row.handDamageMin, 100);
    assert.equal(row.handDamageMax, 114);
    assert.equal(row.itemIds[4], 0);
    assert.equal(row.itemIds[5], 1040);
  }
  const longBow = source.databases.item.selectedItems.find(
    (row) => row.ItemID === 1040,
  );
  assert.equal(longBow.slot, 8);
  assert.equal(longBow.category, 4);
  assert.equal(longBow.weapon_type, 13);
  assert.equal(longBow.attack_range, 0);
  assert.equal(longBow.engname, 'Long Bow');

  assert.deepEqual(contract.group10Contract.row, {
    myisamRowIndex: 3024,
    MobID: 96,
    nativename: '피블러 지휘관',
    engname: 'febuler commander',
    levelMin: 70,
    levelMax: 73,
    type: 1,
    race: 13,
    class: 1,
    subclass: 1,
    delay: 125,
    handDamageMin: 102,
    handDamageMax: 112,
    activeWeapon: 10,
    itemIds: [
      20518, 20520, 20522, 20521, 20529, 20795, 0, 0,
      20792, 20797, 0, 0, 0, 0, 2037, 40942,
    ],
  });
  assert.equal(contract.group10Contract.staticDispatch.battleBodySkipsEntry, false);
  assert.equal(contract.group10Contract.staticDispatch.damageCacheRewrite, 'none');
  assert.equal(
    contract.group10Contract.staticDispatch.damageCommonNotifyTailReachable,
    true,
  );
  assert.equal(
    contract.group10Contract.staticDispatch.delayCacheRewrite,
    'fallback-10000-both',
  );
  assert.equal(
    contract.group10Contract.staticDispatch.hittypeCacheRewrite,
    'preserve-existing',
  );

  assert.deepEqual(contract.modelFixtures.initialPropagation.group2, {
    inputActiveWeapon: 2,
    npcBaseOffset: '0x100',
    npcObjectOffset: '0x6b0',
    spawnOffset: '0x1b4',
    npcPostEquipHelper: 'preserved',
    finalActiveWeapon: 2,
  });
  assert.equal(
    contract.modelFixtures.initialPropagation.group10.finalActiveWeapon,
    10,
  );
  assert.equal(
    contract.modelFixtures.messages.group10Accepted.acceptedMessageType,
    true,
  );
  assert.deepEqual(
    contract.modelFixtures.messages.group10Accepted.transition.strippedSlots,
    [0, 1],
  );
  assert.equal(
    contract.modelFixtures.messages.group10Accepted.transition.wornSlots.length,
    0,
  );
  assert.equal(
    contract.modelFixtures.messages.wrongMessageType.acceptedMessageType,
    false,
  );
  assert.equal(
    contract.modelFixtures.messages.wrongMessageType.transition,
    null,
  );
  assert.equal(battleBodySkipsActiveWeapon(0), false);
  assert.equal(battleBodySkipsActiveWeapon(1), false);
  assert.equal(battleBodySkipsActiveWeapon(2), true);
  assert.equal(battleBodySkipsActiveWeapon(10), false);
  assert.deepEqual(contract.modelFixtures.battleBody, {
    active0: false,
    active1: false,
    active2: true,
    active10: false,
  });
  assert.equal(contract.modelFixtures.group2Damage.cappedMinimum, 89);
  assert.equal(contract.modelFixtures.group2Damage.initialMaximum, 100);
  assert.equal(modelGroup2Damage(95, 100).cappedMinimum, 89);
  assert.equal(modelGroup2Damage(100, 110).cappedMinimum, 98);
  assert.equal(modelGroup2Damage(100, 10).cappedMinimum, 8);

  assert.deepEqual(modelPlayerActiveWeaponTransition({
    oldActive: 0,
    newActive: 10,
    casting: false,
    slotOccupied: { 0: true, 1: true },
  }), {
    applied: true,
    reason: null,
    activeBefore: 0,
    activeAfter: 10,
    strippedSlots: [0, 1],
    wornSlots: [],
  });
  assert.deepEqual(modelPlayerActiveWeaponTransition({
    oldActive: 10,
    newActive: 0,
    casting: false,
    slotOccupied: { 0: true, 1: true },
  }), {
    applied: true,
    reason: null,
    activeBefore: 10,
    activeAfter: 0,
    strippedSlots: [],
    wornSlots: [0, 1],
  });
  assert.equal(modelPlayerActiveWeaponTransition({
    oldActive: 0,
    newActive: 1,
    slotOccupied: {},
  }).reason, 'slot2-missing');
  assert.equal(modelPlayerActiveWeaponTransition({
    oldActive: 0,
    newActive: 2,
    slotOccupied: {},
  }).reason, 'slot3-missing');
  assert.equal(modelPlayerActiveWeaponTransition({
    oldActive: 10,
    newActive: 10,
  }).reason, 'unchanged');
  assert.equal(modelPlayerActiveWeaponTransition({
    oldActive: 0,
    newActive: 1,
    casting: true,
    slotOccupied: { 2: true },
  }).reason, 'casting');
  assert.deepEqual(modelPlayerActiveWeaponTransition({
    oldActive: 10,
    newActive: 2,
    slotOccupied: { 3: true },
  }).wornSlots, [3, 4]);

  assert.equal(modelActiveWeaponMessage({
    messageType: 2,
    oldActive: 0,
    newActive: 10,
  }).acceptedMessageType, true);
  assert.equal(modelActiveWeaponMessage({
    messageType: 22,
    oldActive: 0,
    newActive: 10,
  }).acceptedMessageType, true);
  assert.deepEqual(modelActiveWeaponMessage({
    messageType: 3,
    oldActive: 0,
    newActive: 10,
  }).maskedType, 2);
  assert.equal(modelActiveWeaponMessage({
    messageType: 3,
    oldActive: 0,
    newActive: 10,
  }).acceptedMessageType, true);
  assert.deepEqual(modelActiveWeaponMessage({
    messageType: 4,
    oldActive: 0,
    newActive: 10,
  }), {
    acceptedMessageType: false,
    maskedType: 4,
    activeAfter: 0,
    transition: null,
  });
  assert.deepEqual(modelUnknownActiveWeaponDispatch(10, { skipFlag: 0 }), {
    activeWeapon: 10,
    delaySkippedByBit0x200: false,
    delayCacheRewrite: 'fallback-10000-both',
    damageCacheRewrite: 'none',
    damageCommonNotifyTailReachable: true,
    hittypeCacheRewrite: 'preserve-existing',
    battleBodySkipsEntry: false,
  });
  assert.equal(
    modelUnknownActiveWeaponDispatch(10, { skipFlag: 0x200 })
      .delaySkippedByBit0x200,
    true,
  );
  assert.equal(
    contract.messageGate.directCallers.sites[0].owner,
    'interpret_single',
  );
  assert.deepEqual(contract.messageGate.maskedMessageTypes, [2, 22]);
  assert.equal(contract.messageGate.targetOffset, 'message+0xa');
  assert.equal(contract.messageGate.writebackOffset, 'spawn+0x1b4');
  assert.deepEqual(contract.playerSwitchContract.stripMap, {
    0: [0, 1],
    1: [2],
    2: [3, 4],
  });
});

test('residual matrix keeps all five parent residuals runtime-open', () => {
  const matrix = baselineArtifacts.documents['residual-closure-matrix.json'];
  const evidence = baselineArtifacts.documents['evidence.json'];
  assert.equal(matrix.issue, 200);
  assert.equal(matrix.round, 182);
  assert.equal(matrix.status, 'all-parent-residuals-runtime-open');
  assert.deepEqual(matrix.summary, {
    parentResiduals: 5,
    parentResidualsClosed: 0,
    parentResidualsStillRuntimeOpen: 5,
    staticSubclaimsClosed: 14,
    runtimeOpenItems: 10,
    residualIds: [
      'E187-R03',
      'E187-R05',
      'E187-R06',
      'E187-R07',
      'E187-R11',
    ],
  });
  const expected = {
    'E187-R03': [
      ['E193-R03-S1', 'E193-R03-S2', 'E193-R03-S3'],
      ['E193-R03-O1', 'E193-R03-O2'],
    ],
    'E187-R05': [
      ['E193-R05-S1', 'E193-R05-S2'],
      ['E193-R05-O1', 'E193-R05-O2'],
    ],
    'E187-R06': [
      ['E193-R06-S1', 'E193-R06-S2'],
      ['E193-R06-O1', 'E193-R06-O2'],
    ],
    'E187-R07': [
      ['E193-R07-S1', 'E193-R07-S2', 'E193-R07-S3', 'E193-R07-S4'],
      ['E193-R07-O1', 'E193-R07-O2'],
    ],
    'E187-R11': [
      ['E193-R11-S1', 'E193-R11-S2', 'E193-R11-S3'],
      ['E193-R11-O1', 'E193-R11-O2'],
    ],
  };
  for (const residual of matrix.residuals) {
    const [staticIds, runtimeIds] = expected[residual.residualId];
    assert.equal(residual.parentEvidenceId, 'E187');
    assert.equal(residual.parentOpenStatus, 'open');
    assert.equal(residual.e193OverallStatus, 'runtime-open');
    assert.equal(residual.parentCanBeClosed, false);
    assert.deepEqual(
      residual.staticSubclaims.map((item) => item.id),
      staticIds,
    );
    assert.equal(
      residual.staticSubclaims.every((item) => item.status === 'static-closed'),
      true,
    );
    assert.deepEqual(residual.runtimeOpen.map((item) => item.id), runtimeIds);
    assert.equal(
      residual.runtimeOpen.every((item) => (
        item.residualId === residual.residualId
        && typeof item.question === 'string'
        && item.question.length > 0
        && typeof item.capturePoint === 'string'
        && item.capturePoint.length > 0
        && typeof item.acceptance === 'string'
        && item.acceptance.length > 0
      )),
      true,
    );
  }
  assert.deepEqual(evidence.openResidualIds, matrix.summary.residualIds);
  assert.equal(evidence.staticClosureIds.length, 14);
  assert.deepEqual(evidence.correctionIds, [
    'E193-C01',
    'E193-C02',
    'E193-C03',
    'E193-C04',
    'E193-C05',
  ]);
  assert.deepEqual(evidence.closureSummary, {
    parentResiduals: 5,
    parentResidualsClosed: 0,
    parentResidualsStillRuntimeOpen: 5,
    staticSubclaimsClosed: 14,
    runtimeOpenItems: 10,
    runtimeClaimsClosed: 0,
    productChangesAuthorized: false,
    issueClosureRecommended: false,
  });
  assert.equal(evidence.failureResolutionSummary.failClosedBeforeWrite, true);
  assert.equal(evidence.failureResolutionSummary.automaticDowngradeAllowed, false);
  assert.equal(
    evidence.failureResolutionSummary.runtimeUnavailableDisposition,
    'keep-parent-residual-open',
  );
});

test('notify overwrite, scheduler timing, battle carry and random lookup models hold', () => {
  const content = baselineArtifacts.documents[
    'scheduler-rng-table-contract.json'
  ];
  const notify = content.notifyFrameContract;
  assert.equal(notify.copyBytes, 16);
  assert.equal(notify.copyHelper, 'lmemcpy');
  assert.equal(notify.sourcePointer, 'ebp-0x28');
  assert.equal(notify.knownFieldBase, 'ebp-0x20');
  assert.equal(notify.defectPreserved, true);
  assert.equal(notify.model.uniqueFrameCount, 1);
  assert.equal(
    notify.model.canonicalFrameHex,
    '8cb30c002f0134126400c8002c019001',
  );
  assert.equal(notify.model.prefixInfluencesPostCommitFrame, false);
  assert.equal(notify.model.scenarios.length, 4);
  assert.equal(
    new Set(notify.model.scenarios.map((entry) => entry.frameHex)).size,
    1,
  );
  assert.equal(notify.overwriteBeforeCommit.commitCall, '0x0808ed37');
  assert.equal(notify.overwriteBeforeCommit.commitTarget, 'commit_addto_queue');
  assert.equal(notify.overwriteBeforeCommit.end, '0x0808ed2b');
  assert.deepEqual(
    notify.overwriteBeforeCommit.headerBytes.map((entry) => ({
      name: entry.name,
      offset: entry.offset,
      value: entry.value ?? entry.source,
    })),
    [
      { name: 'magic', offset: 0, value: '0xb38c' },
      { name: 'declaredPayloadLength', offset: 2, value: 12 },
      { name: 'opcode', offset: 4, value: '0x012f' },
      { name: 'timecode', offset: 6, value: 'pulse_timecode' },
    ],
  );
  const frames = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [1, 2, 3, 4, 5, 6, 7, 8],
    [0xde, 0xad, 0xbe, 0xef, 0xca, 0xfe, 0xba, 0xbe],
  ].map((prefix) => modelNotifyDamageFrame({
    unknownPrefix: prefix,
    damageWords: [100, 200, 300, 400],
    timecode: 0x1234,
  }).toString('hex'));
  assert.deepEqual(frames, [
    '8cb30c002f0134126400c8002c019001',
    '8cb30c002f0134126400c8002c019001',
    '8cb30c002f0134126400c8002c019001',
  ]);
  assert.throws(
    () => modelNotifyDamageFrame({
      unknownPrefix: [1, 2, 3],
      damageWords: [1, 2, 3, 4],
      timecode: 0,
    }),
    /notify-prefix-length-invalid/u,
  );
  assert.throws(
    () => modelNotifyDamageFrame({
      unknownPrefix: [1, 2, 3, 4, 5, 6, 7, 8],
      damageWords: [1, 2, 3],
      timecode: 0,
    }),
    /notify-damage-word-count-invalid/u,
  );
  assert.throws(
    () => modelNotifyDamageFrame({
      unknownPrefix: [1, 2, 3, 4, 5, 6, 7, 8],
      damageWords: [1, 2, 3, 65_536],
      timecode: 0,
    }),
    /notify-damage-word-range-invalid/u,
  );

  const scheduler = content.schedulerContract;
  assert.equal(scheduler.baselinePulseMicros, 100_000);
  assert.equal(scheduler.tickUnit, 'one global pulse increment; 100 ms baseline in get_missed_pulse');
  assert.deepEqual(scheduler.rawConstants, {
    schedulerFloatPairA: [10, 100],
    schedulerFloatPairB: [100, 100],
    delayFloatPair: [100, 0.8999999761581421],
  });
  assert.deepEqual(
    scheduler.missedPulseFormula.fixtures.map((entry) => entry.missedPulses),
    [2, 5, 0, -10],
  );
  assert.equal(modelMissedPulse({
    baseSeconds: 1_000,
    baseMicros: 0,
    tick: 15,
    nowSeconds: 1_001,
    nowMicros: 700_000,
  }).missedPulses, 2);
  assert.equal(modelMissedPulse({
    baseSeconds: 3_000,
    baseMicros: 900_000,
    tick: 1,
    nowSeconds: 3_000,
    nowMicros: 0,
  }).missedPulses, -10);
  assert.equal(modelMissedPulse({
    baseSeconds: 3_000,
    baseMicros: 900_000,
    tick: 1,
    nowSeconds: 3_000,
    nowMicros: 0,
  }).expectedMicros, 1_000_000);

  assert.deepEqual(modelSchedulerTickSchedule(59), {
    tick: 59,
    tickDurationMicros: 100_000,
    heartbeatRuns: true,
    performViolenceRuns: true,
    tickUpdateRuns: false,
  });
  assert.equal(modelSchedulerTickSchedule(60).tickUpdateRuns, true);
  assert.equal(modelSchedulerTickSchedule(61).tickUpdateRuns, false);
  assert.equal(modelSchedulerTickSchedule(120).tickUpdateRuns, true);
  assert.equal(modelSchedulerTickSchedule(0).tickUpdateRuns, true);
  assert.equal(modelTickUpdateProgress({ progress: 0, deadline: 100 }), 60);
  assert.equal(modelTickUpdateProgress({ progress: 60, deadline: 100 }), 100);
  assert.equal(modelTickUpdateProgress({ progress: 100, deadline: 100 }), 100);
  assert.equal(
    modelTickUpdateProgress({ progress: 10, deadline: 100, flags: 0x10 }),
    10,
  );
  assert.equal(
    modelTickUpdateProgress({ progress: 10, deadline: 100, flags: 0x20 }),
    70,
  );
  assert.deepEqual(modelMakeBattleTimer(60), {
    battleStart: 60,
    battlePrevious: 60,
    spawnProgressAfter: 0,
  });
  assert.deepEqual(modelDeleteBattleTimer({
    battleStart: 60,
    spawnProgress: 0,
  }), {
    spawnProgressBefore: 0,
    spawnProgressAfter: 60,
  });
  assert.deepEqual(scheduler.directCalls.heartbeat.sites.map((site) => site.owner), [
    'game_loop',
    'old_game_loop',
    'old_game_loop',
  ]);
  assert.equal(scheduler.directCalls.heartbeat.count, 3);
  assert.equal(scheduler.directCalls.tickUpdate.count, 1);
  assert.equal(scheduler.directCalls.performViolence.count, 1);
  assert.equal(scheduler.directCalls.getMissedPulse.count, 1);
  assert.equal(scheduler.directCalls.gameLoop.count, 1);

  const random = content.randomStatTableContract;
  assert.deepEqual(random.fileShape, {
    lines: 91,
    columnsPerLine: 51,
    dataRows: 90,
    dataColumnsAfterDummySkip: 50,
    candidatesPerRow: 16,
    categories: [1, 4, 5],
    perCategoryCounts: { '1': 30, '4': 30, '5': 30 },
    dummySequence: '1..90',
    targetSequences: '10,20,...,300 per allowed category',
  });
  assert.deepEqual(random.memoryLayout, {
    symbol: 'item_random_stat_table',
    address: '0x083c2680',
    rowCount: 90,
    rowStrideBytes: 200,
    totalBytes: 18_000,
    candidatePointerOffsetFromRow: 8,
    fieldOrderAfterDummySkip: [
      'category',
      'targetLevel',
      'rate1',
      'min1',
      'max1',
      '...',
      'rate16',
      'min16',
      'max16',
    ],
  });
  assert.equal(random.loader.bootTableDirectLoadTableCalls, 52);
  assert.equal(random.loader.callSite, '0x08123398');
  assert.equal(random.loader.columns, 50);
  assert.equal(random.loader.selector, 30);
  assert.equal(random.loader.expectedRows, 90);
  assert.equal(random.loader.path, './item_random_stat.txt');
  assert.deepEqual(random.getter.allowedCategories, [1, 4, 5]);
  assert.deepEqual(random.getter.levelClamp, [1, 300]);
  assert.equal(random.getter.candidateCount, 16);
  assert.deepEqual(random.getter.scanRowsInclusive, [0, 89]);
  assert.equal(
    random.getter.returnPointer,
    'item_random_stat_table + memoryRowIndex*200 + 8',
  );
  assert.equal(random.selectedRows.length, 7);
  assert.deepEqual(
    random.selectedRows.map((row) => [
      row.dummy,
      row.category,
      row.targetLevel,
      row.memoryRowIndex,
      row.memoryOffsetBytes,
    ]),
    [
      [1, 1, 10, 0, 0],
      [2, 1, 20, 1, 200],
      [30, 1, 300, 29, 5800],
      [31, 4, 10, 30, 6000],
      [60, 4, 300, 59, 11800],
      [61, 5, 10, 60, 12000],
      [90, 5, 300, 89, 17800],
    ],
  );
  assert.deepEqual(modelRandomStatTarget(-5), {
    level: -5,
    clampedLevel: 1,
    targetLevel: 10,
  });
  assert.deepEqual(modelRandomStatTarget(11), {
    level: 11,
    clampedLevel: 11,
    targetLevel: 20,
  });
  assert.deepEqual(modelRandomStatTarget(999), {
    level: 999,
    clampedLevel: 300,
    targetLevel: 300,
  });
  const lookup = modelRandomStatLookup(
    baselineArtifacts.invariants.source.itemRandomStat,
    1,
    11,
  );
  assert.equal(lookup.matched, true);
  assert.equal(lookup.fileRowIndex, 2);
  assert.equal(lookup.memoryRowIndex, 1);
  assert.equal(lookup.pointerOffsetBytes, 208);
  assert.equal(lookup.candidates.length, 16);
  assert.deepEqual(lookup.candidates[0], {
    probability: 1900,
    minimum: -2,
    maximum: 2,
  });
  assert.deepEqual(
    modelRandomStatLookup(
      baselineArtifacts.invariants.source.itemRandomStat,
      2,
      10,
    ),
    {
      accepted: false,
      category: 2,
      reason: 'category-not-allowed',
    },
  );
  assert.deepEqual(
    random.getter.fixtures.map((fixture) => fixture.id),
    [
      'cat1-level1-clamp-to-target10',
      'cat1-level10-target10',
      'cat1-level11-round-to20',
      'cat1-level300-target300',
      'cat4-level10-target10',
      'cat5-level10-target10',
      'cat2-rejected',
      'cat1-level999-clamped-target300',
    ],
  );
  assert.equal(random.statBonusContext.dataRows, 255);
  assert.equal(random.statBonusContext.fieldsPerRow, 32);
  assert.equal(content.rngContract.directRandomSiteCount, 6);
  assert.equal(content.rngContract.directSrandomSiteCount, 1);
  assert.equal(content.rngContract.seedCallSite, '0x0805eb9a');
  assert.equal(content.rngContract.seedAnchor, 'init_game_rng_seed');
  assert.equal(
    content.rngContract.libcSeedFormula,
    'srandom((unsigned int)(time(0) + getpid()))',
  );
  assert.deepEqual(
    content.rngContract.seedFixtures.map((fixture) => fixture.seed),
    [1_700_004_242, 1],
  );
  assert.equal(modelRngSeed(1_700_000_000, 4_242), 1_700_004_242);
  assert.equal(modelRngSeed(-1, 2), 1);
  assert.equal(modelRngSeed(0xffffffff, 1), 0);
  assert.equal(content.rngContract.privateRng.directTextCallers, 0);
  assert.equal(content.rngContract.privateRng.stateSymbol, 'seed');
  assert.equal(content.rngContract.privateRng.stateAddress, '0x0817a1fc');
  assert.deepEqual(
    content.rngContract.directCallerCensus.random.sites.map(
      (site) => site.owner,
    ),
    [
      'number',
      'lnumber',
      'dice',
      'process_start_craft',
      'process_start_craft',
      'process_start_gathering',
    ],
  );
  assert.equal(content.rngContract.directCallerCensus.srandom.sites[0].owner, 'init_game');
  assert.equal(content.rngContract.directCallerCensus.myRandom.count, 0);
  assert.equal(content.rngContract.directCallerCensus.mySrandom.count, 0);
});

test('table parsers fail closed on shape drift and rebuild raw table layouts', () => {
  const { buffers } = loadPinnedInputs({ rootDirectory: repoRoot });
  const randomTable = parseItemRandomStatTable(
    buffers.get('item_random_stat'),
  );
  assert.equal(randomTable.rowCount, 90);
  assert.equal(randomTable.columnCount, 51);
  assert.equal(randomTable.dataColumnCount, 50);
  assert.equal(randomTable.candidatesPerRow, undefined);
  assert.equal(randomTable.candidateCount, 16);
  assert.equal(randomTable.memoryRowBytes, 200);
  assert.equal(randomTable.memoryTableBytes, 18_000);
  assert.deepEqual(randomTable.categories, [1, 4, 5]);
  assert.equal(randomTable.rows[0].memoryFields.length, 50);
  assert.deepEqual(randomTable.rows[0].memoryFields.slice(0, 5), [
    1, 10, 2000, -1, 1,
  ]);
  assert.deepEqual(randomTable.rows[89].memoryFields.slice(0, 5), [
    5, 300, 1000, -15, 15,
  ]);
  assert.throws(
    () => parseItemRandomStatTable(Buffer.from('bad\n')),
    /random-table-shape-invalid/u,
  );
  const statBonus = parseStatBonusTable(buffers.get('stat_bonus'));
  assert.equal(statBonus.rowCount, 255);
  assert.equal(statBonus.fieldCount, 32);
  assert.equal(statBonus.headerColumns, 33);
  assert.equal(statBonus.rows.length, 255);
  assert.deepEqual(
    baselineArtifacts.documents['evidence.json'].totals,
    {
      inputPins: 13,
      elf32SymbolsPinned: 49,
      storageSymbolsPinned: 5,
      bssSymbolsPinned: 3,
      dataSymbolsPinned: 2,
      rawAnchorsPinned: 35,
      directCallTargetsCensused: 16,
      directCallsPinned: 73,
      sqlColumns: 110,
      mobRows: 4350,
      nonStandardActiveWeaponRows: 21,
      group2Rows: 20,
      group10Rows: 1,
      itemRows: 11_761,
      selectedItemRows: 15,
      statBonusRows: 255,
      itemRandomStatRows: 90,
      itemRandomStatColumns: 51,
      itemRandomStatCandidates: 16,
      itemRandomStatMemoryRowBytes: 200,
      itemRandomStatMemoryBytes: 18_000,
      directRandomCallSites: 6,
      directSrandomCallSites: 1,
      notifyScenarios: 4,
      implementationRequirements: 9,
      staticSubclaimsClosed: 14,
      runtimeOpenItems: 10,
      parentResidualsOpen: 5,
      runtimeClaimsClosed: 0,
    },
  );
});

test('manifest, exact output set and Obsidian report close the evidence loop', () => {
  const manifest = baselineArtifacts.documents['manifest.json'];
  assert.equal(manifest.issue, 200);
  assert.equal(manifest.round, 182);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(Object.keys(manifest.files), CONTENT_OUTPUT_NAMES);
  assert.equal(Object.hasOwn(manifest.files, 'manifest.json'), false);
  assert.equal(manifest.fileCount, 6);
  assert.equal(manifest.inputPinCount, 13);
  assert.equal(manifest.assertions.passed, 17);
  assert.equal(manifest.assertions.failed, 0);
  assert.equal(manifest.assertions.total, 17);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.deepEqual(
      {
        bytes: manifest.files[name].bytes,
        lines: manifest.files[name].lines,
        sha256: manifest.files[name].sha256,
      },
      baselineHashes[name],
    );
  }
  const readback = verifyExpectedOutputs(
    baselineDirectory,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(readback.checked, 6);
  assert.equal(readback.matched, 6);
  assert.equal(readback.entries.every((entry) => entry.matched), true);
  assert.equal(
    verifyExpectedOutputs(
      baselineDirectory,
      baselineArtifacts.expectedTexts,
    ).matched,
    6,
  );

  assert.equal(fs.existsSync(reportPath), true);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E193/u);
  assert.match(report, /Issue #200/u);
  assert.match(report, /round 182/iu);
  assert.match(report, /group 2/u);
  assert.match(report, /group 10/u);
  assert.match(report, /DoNotifySpawnDamage/u);
  assert.match(report, /get_missed_pulse/u);
  assert.match(report, /item_random_stat/u);
  assert.match(report, /runtime-open/u);
  assert.match(report, /3 BSS/u);
  assert.match(report, /2 file-backed \.data|3 BSS.*2 BSS|3 BSS/u);
  assert.match(report, /14 个静态子结论|14 static/u);
  assert.match(report, /10 个运行态|10 runtime/u);
  for (const name of OUTPUT_NAMES) {
    assert.ok(
      report.includes(baselineHashes[name].sha256),
      `report missing ${name} sha256`,
    );
  }
  const verifierIdentity = fileIdentity(verifierPath);
  const testIdentity = fileIdentity(testPath);
  assert.ok(report.includes(verifierIdentity.sha256), 'report missing verifier sha256');
  assert.ok(report.includes(testIdentity.sha256), 'report missing test sha256');
  assert.equal(
    report.includes(baselineArtifacts.documents['evidence.json'].report.path),
    true,
  );
});

test('output and input drift fail closed on missing, extra, tampered and non-regular data', () => {
  const extra = copyOutput('extra');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assert.throws(
    () => verifyExpectedOutputs(extra, baselineArtifacts.expectedTexts),
    /unexpected-output-entries/u,
  );

  const missing = copyOutput('missing');
  fs.rmSync(path.join(missing, 'evidence.json'));
  assert.throws(
    () => verifyExpectedOutputs(missing, baselineArtifacts.expectedTexts),
    /missing-output-entries/u,
  );

  const tampered = copyOutput('tampered');
  fs.appendFileSync(path.join(tampered, 'manifest.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(tampered, baselineArtifacts.expectedTexts),
    /output-content-mismatch/u,
  );

  const nonRegular = copyOutput('non-regular');
  fs.rmSync(path.join(nonRegular, 'evidence.json'));
  fs.mkdirSync(path.join(nonRegular, 'evidence.json'));
  assert.throws(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(nonRegular)),
    /output-shape-violation/u,
  );
  assert.throws(
    () => verifyExpectedOutputs(nonRegular, baselineArtifacts.expectedTexts),
    /non-regular-output-entries/u,
  );

  const absent = path.join(temporaryRoot, 'absent');
  assert.equal(inspectOutputDirectory(absent).exists, false);
  assert.throws(
    () => verifyExpectedOutputs(absent, baselineArtifacts.expectedTexts),
    /missing-output-entries/u,
  );

  const plainFile = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(plainFile, 'x');
  assert.equal(
    inspectOutputDirectory(plainFile).directoryError,
    'output-directory-is-not-a-directory',
  );
  assert.throws(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(plainFile)),
    /output-directory-is-not-a-directory/u,
  );

  const driftRoot = path.join(temporaryRoot, 'drift-root');
  assert.throws(
    () => verifyPinnedFiles({ rootDirectory: driftRoot }),
    /input-missing/u,
  );
  const firstRepoPin = INPUT_PINS.find((entry) => entry.storage === 'repo');
  const repoPinPath = path.join(driftRoot, ...firstRepoPin.path.split('/'));
  fs.mkdirSync(path.dirname(repoPinPath), { recursive: true });
  fs.writeFileSync(repoPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles({ rootDirectory: driftRoot }),
    /input-pin-mismatch/u,
  );

  const serverDriftRoot = path.join(temporaryRoot, 'server-drift');
  const firstServerPin = INPUT_PINS.find(
    (entry) => entry.storage === 'server-home',
  );
  const serverPinPath = path.join(
    serverDriftRoot,
    ...firstServerPin.serverHomeRelative.split('/'),
  );
  fs.mkdirSync(path.dirname(serverPinPath), { recursive: true });
  fs.writeFileSync(serverPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles({
      rootDirectory: repoRoot,
      serverHomeDirectory: serverDriftRoot,
    }),
    /input-pin-mismatch/u,
  );
});

test('atomic double write is byte-stable and rejects unsafe existing output', () => {
  const stable = path.join(temporaryRoot, 'double-write');
  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);

  const unsafe = path.join(temporaryRoot, 'unsafe-existing');
  fs.mkdirSync(unsafe);
  fs.writeFileSync(path.join(unsafe, 'keep.txt'), 'keep\n');
  assert.throws(
    () => writeArtifactsAtomically(unsafe, baselineArtifacts),
    /output-shape-violation/u,
  );
  assert.equal(fs.readFileSync(path.join(unsafe, 'keep.txt'), 'utf8'), 'keep\n');
  assert.deepEqual(workspaceSiblingNoise(unsafe), []);

  assert.equal(new E193Error('x', 'y').name, 'E193Error');
  assert.throws(
    () => {
      throw new E193Error('code', 'message');
    },
    /code: message/u,
  );
});

test('CLI readback modes enforce the round 182 and Issue 200 boundary', () => {
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.throws(
    () => assertSupportedArguments(['--write', '--verify']),
    /unsupported-arguments/u,
  );
  assert.throws(
    () => assertSupportedArguments(['--foo']),
    /unsupported-arguments/u,
  );

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const writeRun = runCli(['--write'], cliOutput);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.evidenceId, 'E193');
  assert.equal(writeJson.round, 182);
  assert.equal(writeJson.issue, 200);
  assert.equal(writeJson.status, ROUND.status);
  assert.equal(writeJson.assertions.passed, 17);
  assert.equal(writeJson.assertions.failed, 0);
  assert.deepEqual(writeJson.readback.checked, 6);
  assert.deepEqual(writeJson.readback.matched, 6);
  assert.equal(writeJson.readback.manifestSelfExcluded, true);
  assert.equal(writeJson.manifest.bytes, baselineHashes['manifest.json'].bytes);
  assert.equal(writeJson.manifest.sha256, baselineHashes['manifest.json'].sha256);
  assert.equal(writeJson.report.path, REPORT_RELATIVE_PATH);

  const verifyRun = runCli([], cliOutput);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  const verifyJson = JSON.parse(verifyRun.stdout);
  assert.equal(verifyJson.mode, 'readback');
  assert.equal(verifyJson.round, 182);
  assert.equal(verifyJson.issue, 200);
  assert.equal(verifyJson.readback.checked, 6);
  assert.equal(verifyJson.readback.matched, 6);
  assert.equal(verifyJson.status, ROUND.status);
  assert.equal(verifyJson.report.path, REPORT_RELATIVE_PATH);

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafeRun = runCli(['--verify'], cliOutput);
  assert.equal(unsafeRun.status, 1);
  assert.match(unsafeRun.stderr, /unexpected-output-entries|output-shape-violation/u);
  assert.equal(fs.existsSync(path.join(cliOutput, 'extra.txt')), true);
});
