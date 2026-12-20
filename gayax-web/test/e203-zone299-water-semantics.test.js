import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ASSERTION_IDS,
  CLIENT_IMAGE_BASE,
  CONTENT_OUTPUT_NAMES,
  CORE_INPUT_PINS,
  DEFAULT_OUTPUT_DIRECTORY,
  E203Error,
  E203_ERROR_CODES,
  EXPECTED_DATA_ANCHORS,
  EXPECTED_FIXED_FUNCTION_CENSUS,
  EXPECTED_FUNCTION_SPANS,
  EXPECTED_ZONE_METRICS,
  GENERATED_AT,
  ISSUE_MAPPING_STATUS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PARENT_BOUNDS,
  PARENT_ZONE_ID,
  READONLY_BOUNDARY,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SERVER_HEIGHT_GRID,
  TERRAIN_TILE_WORLD_SIZE,
  WATER_TEXTURE_PINS,
  ZONE_IDS,
  ZONE_SPECS,
  analyzeClientBinary,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  inspectOutputDirectory,
  lineCount,
  rejectUnsafeOutputShape,
  round,
  sha256,
  stableJson,
  verifyExpectedOutputs,
  verifyPinnedFiles,
  writeArtifactsAtomically,
} from '../scripts/verify-e203-zone299-water-semantics.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e203-zone299-water-semantics.mjs',
);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  return {
    bytes: buffer.length,
    lines: lineCount(buffer),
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
    entry.startsWith('.gayax-e203-stage-')
    || entry.startsWith(`${baseName}.gayax-e203-backup-`)
  ));
}

function runCli(argumentsList, outputDirectory) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E203_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
}

function zoneById(evidence, id) {
  return evidence.zones.find((zone) => zone.zoneId === id);
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e203-test-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  baselineArtifacts = buildArtifacts(repoRoot);
  writeArtifactsAtomically(baselineDirectory, baselineArtifacts);
  baselineHashes = outputHashes(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e203-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E203 metadata, schemas, readonly boundary and pure helpers stay deterministic', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');
  assert.equal(round(1.23456789, 6), 1.234568);
  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /model-invariant: .*secret-like pattern/u,
  );
  assert.equal(new E203Error('C', 'message').name, 'E203Error');
  assert.throws(
    () => {
      throw new E203Error('code', 'message');
    },
    /code: message/u,
  );

  assert.equal(ROUND.evidenceId, 'E203');
  assert.equal(ROUND.round, 195);
  assert.equal(ROUND.issue, 201);
  assert.deepEqual(ROUND.parentEvidenceIds, ['E184', 'E199', 'E103', 'E162']);
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-02');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(ROUND.issueMappingStatus, ISSUE_MAPPING_STATUS);
  assert.equal(
    ROUND.status,
    'static-zone299-water-semantics-auxiliary-height-nif-pipeline-runtime-open',
  );
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY.endsWith('reverse-e203-zone299-water-semantics'),
    true,
  );
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e203-zone299-water-semantics',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-195-RR-06-RR-07-RR-02-E203-'
      + 'Zone299水体语义辅助高度NIF管线与边界静态闭环.md',
  );
  assert.equal(PARENT_ZONE_ID, 299);
  assert.deepEqual(PARENT_BOUNDS, {
    minX: -4000,
    minY: 1000,
    maxX: 16000,
    maxY: 13000,
    width: 20000,
    height: 12000,
  });
  assert.equal(TERRAIN_TILE_WORLD_SIZE, 7.8125);
  assert.deepEqual(SERVER_HEIGHT_GRID, {
    tileWidth: 2560,
    tileHeight: 1536,
    vertexWidth: 2561,
    vertexHeight: 1537,
    childWidth: 640,
    childHeight: 640,
    childPointWidth: 641,
    childPointHeight: 641,
  });
  assert.deepEqual(ZONE_IDS, [200, 201, 202, 203, 204]);
  assert.equal(ZONE_SPECS.length, 5);
  assert.equal(
    ZONE_SPECS[0].grs.sha256,
    '33d470e63e14df350cab49febbc7c02e2fbc3f2e8025a321b28b77948407271c',
  );
  assert.deepEqual(ZONE_SPECS[0].grs.alias, {
    hCount: 100,
    tCount: 100,
    shiftX: 20,
    shiftY: 1,
  });
  assert.equal(ZONE_SPECS.slice(1).every((spec) => spec.grs.alias === undefined), true);
  assert.equal(WATER_TEXTURE_PINS.length, 7);
  assert.equal(CORE_INPUT_PINS.length, 30);

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'zone299-water-semantics-contract.json',
    'fixed-function-water-contract.json',
    'implementation-contract.json',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 4));
  assert.deepEqual(Object.keys(OUTPUT_SCHEMAS), OUTPUT_NAMES);
  assert.equal(new Set(CORE_INPUT_PINS.map((pin) => pin.id)).size, 30);
  assert.equal(ASSERTION_IDS.length, 16);
  assert.equal(CLIENT_IMAGE_BASE, 0x400000);
  assert.equal(EXPECTED_FUNCTION_SPANS.length, 6);
  assert.equal(EXPECTED_DATA_ANCHORS.length, 4);
  assert.equal(Object.keys(EXPECTED_ZONE_METRICS).length, 5);
  assert.equal(Object.keys(EXPECTED_FIXED_FUNCTION_CENSUS).length, 5);

  assert.equal(READONLY_BOUNDARY.verifierStaticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.originalParityClaimed, false);
  assert.equal(READONLY_BOUNDARY.verifierNetworkUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierSshUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierServiceStartStop, false);
  assert.equal(READONLY_BOUNDARY.verifierDatabaseUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierGuiUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierBrowserUsed, false);
  assert.equal(READONLY_BOUNDARY.verifierClientExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierServerExecuted, false);
  assert.equal(READONLY_BOUNDARY.verifierBinaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.productCodeModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.existingEvidenceModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.versionModifiedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformedByVerifier, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);
  assert.equal(E203_ERROR_CODES.MODEL_INVARIANT, 'model-invariant');
  assert.equal(E203_ERROR_CODES.INPUT_PIN_MISMATCH, 'input-pin-mismatch');
});

test('thirty pinned inputs and client PE span/constant/string anchors stay byte-exact', () => {
  const pins = verifyPinnedFiles(repoRoot);
  assert.equal(pins.length, 30);
  assert.equal(pins.every((pin) => pin.matched), true);
  const byId = Object.fromEntries(pins.map((pin) => [pin.id, pin]));
  assert.deepEqual(
    {
      bytes: byId['client-binary'].bytes,
      lines: byId['client-binary'].lines,
      sha256: byId['client-binary'].sha256,
    },
    {
      bytes: 4337664,
      lines: 31097,
      sha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
    },
  );
  assert.equal(byId['water-grs'].bytes, 7199268);
  assert.equal(byId['water-grs'].lines, 11078);
  assert.equal(byId['water-png-grs'].bytes, 266894);
  assert.equal(byId['water-dds-grs'].bytes, 821146);
  assert.equal(byId['height299-raw'].bytes, 7872514);
  assert.equal(byId['tinfo299-raw'].bytes, 3932160);
  assert.equal(byId['height299-raw'].lines, 15815);
  assert.equal(byId['tinfo299-raw'].lines, 1664);

  const client = analyzeClientBinary(
    fs.readFileSync(
      path.join(repoRoot, ...byId['client-binary'].path.split('/')),
    ),
  );
  assert.equal(client.imageBase, 0x400000);
  assert.equal(client.spans.length, 6);
  assert.equal(client.spans.every((span) => span.matched), true);
  assert.deepEqual(
    client.spans.map((span) => [span.name, span.bytes]),
    [
      ['FUN_0057b460', 192],
      ['FUN_0057b520', 1152],
      ['FUN_0057fd30', 3933],
      ['FUN_00581480', 498],
      ['FUN_00581680', 451],
      ['FUN_004a41f0', 976],
    ],
  );
  assert.equal(client.anchors.length, 4);
  assert.equal(client.anchors.every((anchor) => anchor.matched), true);
  assert.deepEqual(
    client.anchors.map((anchor) => [anchor.id, anchor.float32]),
    [
      ['height-sentinel', -10000],
      ['height-offset', 10000],
      ['bilinear-one', 1],
      ['grid-unit-scale', 0.006399999838322401],
    ],
  );
  assert.equal(client.strings.length, 3);
  assert.equal(client.strings.every((anchor) => anchor.rawOffset >= 0), true);
  assert.equal(client.loaderContract.recordStride, 0x74b0);
  assert.equal(client.loaderContract.chunkBytes, 0x2102);
  assert.equal(client.loaderContract.chunkGrid, 65);
  assert.equal(client.loaderContract.hOffset, 0x10);
  assert.equal(client.loaderContract.tOffset, 0x2112);
  assert.equal(client.loaderContract.wOffset, 0x32aa);
  assert.equal(client.loaderContract.fOffset, 0x53ac);
  assert.equal(client.loaderContract.fValidityByteOffset, 0x74ae);
  assert.deepEqual(client.loaderContract.detailGridConsumes, ['/h', '/tinfo']);
  assert.deepEqual(
    client.loaderContract.detailGridDoesNotConsume,
    ['/w', '/f'],
  );
  assert.equal(
    client.loaderContract.supportFunctions.branch.returnCodeFValid,
    4,
  );
  assert.equal(
    client.loaderContract.supportFunctions.branch.returnCodeWFallback,
    1,
  );
  assert.equal(
    client.loaderContract.supportFunctions.branch.unitConversion,
    'serverWorldHeight=(clientHeight)/20',
  );
});

test('five GRS zones reconstruct canonical grids and Zone200 shifted aliases', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const zones = evidence.zones;
  assert.equal(zones.length, 5);
  assert.deepEqual(zones.map((zone) => zone.zoneId), ZONE_IDS);
  assert.deepEqual(
    zones.map((zone) => [
      zone.zoneId,
      zone.grs.entries.h,
      zone.grs.entries.t,
      zone.grs.entries.w,
      zone.grs.entries.lay,
      zone.grs.entries.grass,
      zone.grs.entries.f,
    ]),
    [
      [200, 200, 200, 100, 100, 98, 0],
      [201, 100, 100, 100, 100, 98, 0],
      [202, 100, 100, 100, 100, 93, 0],
      [203, 100, 100, 100, 100, 93, 0],
      [204, 100, 100, 100, 100, 98, 0],
    ],
  );
  for (const zone of zones) {
    assert.deepEqual(zone.grs.canonicalChunks, { h: 100, t: 100, w: 100, f: 0 });
    assert.deepEqual(
      zone.grs.decodedPayloadBytes,
      { h: 845000, t: 409600, w: 845000 },
    );
    assert.deepEqual(
      zone.grs.duplicateSeamWrites,
      { h: 11619, t: 0, w: 11619 },
    );
    assert.deepEqual(zone.grs.seamConflicts, { h: 0, t: 0, w: 0 });
    assert.equal(zone.grs.inventory.kinds.h.inWindow, 100);
    assert.equal(zone.grs.inventory.kinds.t.inWindow, 100);
    assert.equal(zone.grs.inventory.kinds.w.inWindow, 100);
    assert.equal(zone.grs.inventory.kinds.h.missingCanonical, 0);
    assert.equal(zone.grs.inventory.kinds.t.missingCanonical, 0);
    assert.equal(zone.grs.inventory.kinds.w.missingCanonical, 0);
  }
  const zone200 = zoneById(evidence, 200);
  assert.deepEqual(zone200.grs.inventory.window, {
    minX: 992,
    maxX: 1001,
    minY: 1011,
    maxY: 1020,
    width: 10,
    height: 10,
  });
  assert.deepEqual(zone200.grs.inventory.alias, {
    shiftX: 20,
    shiftY: 1,
    kinds: {
      h: {
        aliasEntries: 100,
        paired: 100,
        identical: 100,
        mismatched: 0,
        orphan: 0,
        aliasBounds: { minX: 1012, maxX: 1021, minY: 1012, maxY: 1021 },
      },
      t: {
        aliasEntries: 100,
        paired: 100,
        identical: 100,
        mismatched: 0,
        orphan: 0,
        aliasBounds: { minX: 1012, maxX: 1021, minY: 1012, maxY: 1021 },
      },
    },
    totalAliases: 200,
    totalIdentical: 200,
    totalOrphan: 0,
  });
  assert.equal(zone200.grs.inventory.kinds.w.outOfWindow, 0);
  for (const zoneId of [201, 202, 203, 204]) {
    const zone = zoneById(evidence, zoneId);
    assert.equal(zone.grs.inventory.alias, null);
    assert.equal(zone.grs.inventory.kinds.h.outOfWindow, 0);
    assert.equal(zone.grs.inventory.kinds.t.outOfWindow, 0);
    assert.equal(zone.grs.inventory.kinds.w.outOfWindow, 0);
  }
});

test('terrain metrics, /tinfo water mask and archived server height remain distinct', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const semantics =
    baselineArtifacts.documents['zone299-water-semantics-contract.json'];
  const expected = {
    200: [87472, 2, 84792, 12040, 12040, null, 0, 0, 0, 362918],
    201: [75441, 263, 73256, 9288, 13039, 0.699183, 55411, 54639, 54160, 375402],
    202: [106203, 23, 103726, 8968, 9953, 0.067563, 69011, 49097, 48332, 347744],
    203: [123104, 302, 119695, 9068, 9771, 0.071683, 65025, 60815, 59385, 319758],
    204: [44990, 5, 43645, 9288, 9862, 0.161683, 33237, 30203, 29077, 382202],
  };
  for (const zoneId of ZONE_IDS) {
    const zone = zoneById(evidence, zoneId);
    const w = zone.grid.w;
    const tinfo = zone.grid.tinfoWater;
    const server = zone.serverHeightRelation;
    assert.deepEqual(
      [
        w.payloadNonzeroCellsIncludingSeams,
        w.uniqueValueCount,
        w.nonzeroCells,
        w.minimumNonzero,
        w.maximumNonzero,
        w.correlationWithHOnNonzeroW,
        tinfo.waterCells,
        tinfo.cornersAnyWNonzeroCells,
        tinfo.cornersAllWNonzeroCells,
        server.equalsMaxHW,
      ],
      expected[zoneId],
    );
    assert.equal(zone.grid.pointCount, 410881);
    assert.equal(zone.grid.tileCount, 409600);
    assert.equal(tinfo.classificationRule, '(tinfoByte & 7) === 5');
    assert.equal(tinfo.forbiddenBitMask, 128);
    assert.equal(server.comparedCells, 410881);
    assert.equal(server.equalsClientH, 410881);
    assert.equal(server.canonicalServerHeightContainsW, false);
    assert.equal(server.addWatermapRule, (
      'for each cell: if height < water then height = water'
    ));
    assert.equal(server.serverWriteErrorStringMismatch, 'tinfo write error??');
    assert.equal(
      server.interpretation,
      'Archived height299.raw equals client /h and is not the result of '
        + 'running add_watermap with the archived /w grids.',
    );
  }
  assert.equal(zoneById(evidence, 200).grid.tinfoWater.waterCells, 0);
  assert.equal(zoneById(evidence, 200).grid.w.nonzeroCells, 84792);
  assert.equal(
    semantics.grsArchiveContract.canonicalWindow,
    '10x10 chunks per child zone for /h, /t and /w',
  );
  assert.equal(semantics.grsArchiveContract.zone200ShiftedAliases.totalIdentical, 200);
  assert.equal(semantics.layerSemantics.w.decodedPayloadCellsIncludingSeams, 422500);
  assert.equal(semantics.layerSemantics.w.uniqueGridCells, 410881);
  assert.equal(semantics.layerSemantics.w.seamDuplicatesPerLayer, 11619);
  assert.equal(semantics.layerSemantics.f.presentInChildZones, false);
  assert.equal(semantics.serverWatermapMergeContract.archivedHeightMatchesClientH, true);
  assert.equal(semantics.serverWatermapMergeContract.archivedHeightEqualsMaxHW, false);
  assert.match(semantics.tinfoWaterBoundary, /84,792/u);
});

test('water archives and five native NIFs close census and runtime boundaries', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const fixed =
    baselineArtifacts.documents['fixed-function-water-contract.json'];
  assert.deepEqual(evidence.originalWaterArchives.packages, {
    nif: {
      path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water.grs',
      entries: 27,
    },
    png: {
      path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_png.grs',
      entries: 38,
    },
    dds: {
      path: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/water_dds.grs',
      entries: 38,
    },
  });
  assert.equal(evidence.originalWaterArchives.decodedChildNifs.length, 5);
  assert.equal(
    evidence.originalWaterArchives.decodedChildNifs.every((row) => row.importedMatched),
    true,
  );
  assert.deepEqual(
    evidence.originalWaterArchives.textureFiles,
    [
      'w200_00.png',
      'w201_00.png',
      'w201_01.png',
      'w201_02.png',
      'w202_00.png',
      'w203_00.png',
      'w204_00.png',
    ],
  );
  assert.equal(evidence.importedWaterMetadata.childNifPlacement.length, 5);
  assert.equal(
    evidence.importedWaterMetadata.childNifPlacement.every((row) => (
      row.sourceCoordinates === 'nif-world-space-preplaced'
        && row.modernZoneCandidates.includes(299)
        && row.modernZoneId === null
        && row.runtimeReadiness === 'manifest-ready-renderer-not-wired'
        && row.serverEntityJoin === 'no-water-entity-in-archived-server-data'
    )),
    true,
  );

  assert.deepEqual(fixed.aggregate, {
    blocks: 742,
    parsedBlocks: 718,
    unresolvedBlocks: 24,
    unresolvedTypes: {
      NiKeyframeData: 22,
      NiParticleGrowFade: 1,
      NiParticleSystemController: 1,
    },
    shapes: 81,
    meshShapes: 80,
    particleShapes: 1,
    vertices: 26307,
    meshVertices: 21307,
    particleVertices: 5000,
    triangles: 36871,
    alphaBlocks: 6,
    zBufferBlocks: 5,
    vertexColorBlocks: 6,
    texturingBlocks: 7,
    uvControllers: 159,
    keyframeControllers: 22,
    keyframeData: 22,
    morphControllers: 1,
    particleControllers: 1,
    growFadeBlocks: 1,
    sourceTextureBlocks: 12,
  });
  assert.deepEqual(
    fixed.perNif.map((row) => [
      row.zoneId,
      row.census.blocks,
      row.census.parsedBlocks,
      row.census.unresolvedBlocks,
      row.census.shapes,
      row.census.meshShapes,
      row.census.particleShapes,
      row.census.vertices,
      row.census.triangles,
    ]),
    [
      [200, 16, 16, 0, 1, 1, 0, 2341, 4134],
      [201, 170, 156, 14, 16, 15, 1, 7270, 3614],
      [202, 288, 280, 8, 33, 33, 0, 9705, 17203],
      [203, 172, 170, 2, 20, 20, 0, 5638, 9790],
      [204, 96, 96, 0, 11, 11, 0, 1353, 2130],
    ],
  );
  assert.equal(fixed.perNif.every((row) => row.sceneAlphaExact), true);
  assert.equal(fixed.runtimeBoundary.runtimeClaim, false);
  assert.equal(fixed.runtimeBoundary.originalParityClaimed, false);
  assert.equal(fixed.runtimeBoundary.pixelEquivalentClosed, false);
  assert.equal(fixed.runtimeBoundary.open.length, 5);
});

test('fixed-function alpha, UV, material, morph, particle and keyframe profiles stay exact', () => {
  const fixed =
    baselineArtifacts.documents['fixed-function-water-contract.json'];
  const alpha = fixed.fixedFunctionState.alpha;
  assert.equal(alpha.blocks, 6);
  assert.deepEqual(alpha.rawFlags, { 4333: 6 });
  assert.equal(alpha.rawFlagsHex, '0x10ed');
  assert.deepEqual(alpha.thresholds, { 0: 5, 2: 1 });
  assert.deepEqual(alpha.thresholdsHex, { '0x0000': 5, '0x0002': 1 });
  assert.deepEqual(alpha.decoded, {
    blend: true,
    sourceBlend: 6,
    destinationBlend: 7,
    test: false,
    testFunction: 4,
    noSorter: false,
  });
  assert.deepEqual(alpha.surfaceThresholds, {
    mesh: { 0: 80 },
    particle: { 2: 1 },
  });
  assert.deepEqual(
    alpha.profiles.map((row) => [
      row.count,
      row.threshold,
      round(row.thresholdNormalized, 12),
    ]),
    [
      [5, 0, 0],
      [1, 2, round(2 / 255, 12)],
    ],
  );
  assert.deepEqual(
    alpha.profiles[0].blockRefs,
    ['w200#13', 'w201#13', 'w202#13', 'w203#13', 'w204#13'],
  );
  assert.deepEqual(alpha.profiles[1].blockRefs, ['w201#167']);
  assert.equal(fixed.fixedFunctionState.zBuffer.blocks, 5);
  assert.deepEqual(fixed.fixedFunctionState.zBuffer.rawFlags, { 3: 5 });
  assert.deepEqual(fixed.fixedFunctionState.zBuffer.rawFunctions, { 3: 5 });
  assert.deepEqual(fixed.fixedFunctionState.vertexColor.vertexModes, { 0: 5, 2: 1 });
  assert.deepEqual(fixed.fixedFunctionState.texturing.baseUvSets, { 0: 81 });
  assert.deepEqual(fixed.fixedFunctionState.texturing.detailUvSets, { 1: 79 });

  const uv = fixed.controllers.uv;
  assert.equal(uv.count, 159);
  assert.deepEqual(uv.uvFlags, { 0: 80, 1: 79 });
  assert.deepEqual(uv.controllerFlags, { 8: 1, 12: 158 });
  assert.deepEqual(uv.endTimes, {
    1.6666667461395264: 1,
    33.333335876464844: 158,
  });
  assert.deepEqual(uv.frequencies, { 1: 159 });
  assert.deepEqual(uv.phases, { 0: 159 });
  assert.deepEqual(uv.startTimes, { 0: 159 });
  assert.equal(uv.profiles.length, 3);
  assert.deepEqual(
    uv.profiles.map((row) => [
      row.count,
      row.flags,
      row.endTime,
      row.uvFlags,
    ]),
    [
      [79, 12, 33.333335876464844, 1],
      [79, 12, 33.333335876464844, 0],
      [1, 8, 1.6666667461395264, 0],
    ],
  );
  const exceptionalUv = uv.profiles.find((row) => row.flags === 8);
  assert.deepEqual(exceptionalUv.targetTypes, { NiTriShape: 1 });
  assert.deepEqual(exceptionalUv.examples, [
    {
      nifId: 'w201',
      controllerBlockIndex: 41,
      targetBlockIndex: 39,
      targetType: 'NiTriShape',
      dataBlockIndex: 42,
    },
  ]);
  assert.deepEqual(exceptionalUv.keyGroups, [
    {
      index: 1,
      numKeys: 2,
      interpolation: 1,
      interpolationKind: 'linear',
      values: [
        [0, 0],
        [1.6666667461395264, 2],
      ],
    },
  ]);

  const materials = fixed.materials;
  assert.equal(materials.blockCount, 7);
  assert.equal(materials.uniqueNameCount, 3);
  assert.deepEqual(materials.names, {
    avartron_water: 5,
    big_waterfall: 1,
    water_fall_particle: 1,
  });
  assert.equal(materials.sourceTextureBlocks, 12);
  assert.equal(materials.sourceTextureStatic, true);
  assert.equal(materials.sourceTextureExternal, true);
  assert.equal(materials.sourceTextureInternalAbsent, true);
  assert.deepEqual(materials.sourceTextureFiles, [
    'w200_00.dds',
    'w201_00.dds',
    'w201_01.dds',
    'w201_02.dds',
    'w202_00.dds',
    'w203_00.dds',
    'w204_00.dds',
  ]);
  assert.deepEqual(materials.formatPreferences, {
    pixelLayout: 5,
    useMipmaps: 2,
    alphaFormat: 3,
  });
  assert.deepEqual(
    materials.profiles.map((row) => [
      row.count,
      row.names[0],
      round(row.alpha, 6),
      row.glossiness,
    ]),
    [
      [5, 'avartron_water', 0.4, 10],
      [1, 'big_waterfall', 0.9, 10],
      [1, 'water_fall_particle', 0.3, 20],
    ],
  );

  const morph = fixed.controllers.morph;
  assert.equal(morph.shapeBlockIndex, 39);
  assert.equal(morph.controllerBlockIndex, 40);
  assert.equal(morph.dataBlockIndex, 43);
  assert.equal(morph.morphCount, 6);
  assert.equal(morph.vertexCount, 30);
  assert.equal(morph.keyCountPerMorph, 6);
  assert.equal(morph.totalKeyCount, 36);
  assert.equal(morph.interpolation, 3);
  assert.equal(morph.oneHotWeights, true);
  assert.equal(morph.tbcAllZero, true);
  assert.equal(morph.runtimeEvaluationClosed, false);
  assert.deepEqual(morph.keyTimes, [
    0,
    0.3333333432674408,
    0.6666666865348816,
    1,
    1.3333333730697632,
    1.6666667461395264,
  ]);

  const particle = fixed.controllers.particle;
  assert.equal(particle.shapeBlockIndex, 162);
  assert.equal(particle.controllerBlockIndex, 163);
  assert.equal(particle.growFadeBlockIndex, 164);
  assert.equal(particle.dataBlockIndex, 169);
  assert.equal(particle.controllerPayloadBytes, 200154);
  assert.equal(particle.growFadePayloadBytes, 16);
  assert.equal(particle.controllerTailHex, 'a4000000ffffffff01');
  assert.deepEqual(particle.controllerHeader, {
    nextControllerRef: -1,
    flags: 8,
    frequency: 1,
    phase: 0,
    startTime: 0,
    endTime: 16.666667938232422,
    targetRef: 162,
  });
  assert.deepEqual(particle.growFade, {
    nextControllerRef: -1,
    targetRef: 163,
    grow: 1,
    fade: 0.3333333432674408,
  });
  assert.deepEqual(particle.lifetimeSeconds, [0, 16.666667938232422]);
  assert.equal(particle.particleData.vertexCount, 5000);
  assert.equal(particle.particleData.activeParticleCount, 201);
  assert.equal(particle.particleData.particleRadius, 500);
  assert.equal(particle.runtimeEmissionLifetimeMotionClosed, false);

  assert.deepEqual(fixed.controllers.keyframes, {
    controllers: 22,
    dataBlocks: 22,
    targetTypes: { NiNode: 22 },
    staticCount: 22,
    exactZeroCount: 0,
    repeatedConstantCount: 22,
    animatedCount: 0,
    payloadByteLengths: { 8032: 21, 8196: 1 },
  });
});

test('water bounds, parent-local shifts, containment and /w alignment have negative controls', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const semantics =
    baselineArtifacts.documents['zone299-water-semantics-contract.json'];
  const expectedBounds = {
    200: {
      min: [-3400.0003906250004, 6250, 102.03685302734375],
      max: [-100.00039062500001, 10100, 102.03685302734375],
      own: { inside: 1, partial: 0, outside: 0 },
      parent: { inside: 1, partial: 0, outside: 0 },
    },
    201: {
      min: [12300, 8000, -50.33996238706625],
      max: [15950, 13000, 151.989599609375],
      own: { inside: 16, partial: 0, outside: 0 },
      parent: { inside: 16, partial: 0, outside: 0 },
    },
    202: {
      min: [11000, 0, -52.522988891601564],
      max: [16000, 8000.000390625, -2.302146148681641],
      own: { inside: 17, partial: 3, outside: 13 },
      parent: { inside: 28, partial: 0, outside: 5 },
    },
    203: {
      min: [6000, 0, -46.599865722656254],
      max: [11000, 5200, -11.4368408203125],
      own: { inside: 15, partial: 5, outside: 0 },
      parent: { inside: 15, partial: 5, outside: 0 },
    },
    204: {
      min: [1000, 3000, -35.599865722656254],
      max: [6000, 8000, -6.8666259765625],
      own: { inside: 11, partial: 0, outside: 0 },
      parent: { inside: 11, partial: 0, outside: 0 },
    },
  };
  for (const zoneId of ZONE_IDS) {
    const zone = zoneById(evidence, zoneId);
    const water = zone.waterNif;
    assert.deepEqual(water.serverWorldBounds.min, expectedBounds[zoneId].min);
    assert.deepEqual(water.serverWorldBounds.max, expectedBounds[zoneId].max);
    assert.deepEqual(water.containment.own, expectedBounds[zoneId].own);
    assert.deepEqual(water.containment.parent, expectedBounds[zoneId].parent);
    assert.deepEqual(
      water.parentLocalBounds,
      {
        min: [
          water.serverWorldBounds.min[0] + 4000,
          water.serverWorldBounds.min[1] - 1000,
          water.serverWorldBounds.min[2],
        ],
        max: [
          water.serverWorldBounds.max[0] + 4000,
          water.serverWorldBounds.max[1] - 1000,
          water.serverWorldBounds.max[2],
        ],
      },
    );
  }
  assert.deepEqual(evidence.aggregate.heightAlignment, {
    200: {
      inclusiveBoundsVertices: 2341,
      sampledVertices: 2341,
      nonzeroWVertices: 2341,
      normal: 1895,
      flipY: 790,
      flipX: 598,
      both: 961,
    },
    201: {
      inclusiveBoundsVertices: 2270,
      sampledVertices: 2263,
      nonzeroWVertices: 2222,
      normal: 1683,
      flipY: 334,
      flipX: 55,
      both: 0,
    },
    202: {
      inclusiveBoundsVertices: 3185,
      sampledVertices: 3182,
      nonzeroWVertices: 2635,
      normal: 2229,
      flipY: 805,
      flipX: 1130,
      both: 716,
    },
    203: {
      inclusiveBoundsVertices: 3538,
      sampledVertices: 3467,
      nonzeroWVertices: 3467,
      normal: 2943,
      flipY: 755,
      flipX: 745,
      both: 562,
    },
    204: {
      inclusiveBoundsVertices: 1353,
      sampledVertices: 1340,
      nonzeroWVertices: 1293,
      normal: 936,
      flipY: 202,
      flipX: 41,
      both: 0,
    },
  });
  assert.deepEqual(evidence.aggregate.heightAlignmentTotals, {
    inclusiveBoundsVertices: 12687,
    sampledVertices: 12593,
    nonzeroWVertices: 11958,
    normal: 9686,
    flipY: 2886,
    flipX: 2569,
    both: 2239,
  });
  assert.equal(semantics.heightAlignment.byZone[202].normal, 2229);
  assert.match(semantics.heightAlignment.method, /half-open/u);
  assert.match(semantics.heightAlignment.interpretation, /9,686\/12,687/u);
  assert.match(semantics.heightAlignment.interpretation, /9,686\/12,593/u);
});

test('evidence, implementation contract, manifest and Obsidian report stay synchronized', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const implementation =
    baselineArtifacts.documents['implementation-contract.json'];
  const manifest = baselineArtifacts.documents['manifest.json'];
  assert.equal(evidence.evidenceId, 'E203');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.originalParityClaimed, false);
  assert.equal(evidence.inputPinCount, 30);
  assert.equal(evidence.zones.length, 5);
  assert.equal(evidence.zones.every((zone) => zone.waterNif.nif.sha256.length === 64), true);
  assert.equal(evidence.aggregate.zoneCount, 5);
  assert.equal(evidence.aggregate.totalTerrainPointSamples, 2054405);
  assert.equal(evidence.aggregate.totalTerrainTileSamples, 2048000);

  assert.equal(implementation.runtimeClaim, false);
  assert.equal(implementation.originalParityClaimed, false);
  assert.equal(implementation.staticOnly, true);
  assert.deepEqual(
    implementation.assertionSummary,
    {
      total: 16,
      passed: 16,
      failed: 0,
      ids: ASSERTION_IDS,
    },
  );
  assert.deepEqual(implementation.totals, {
    inputPins: 30,
    zones: 5,
    waterNifs: 5,
    waterShapes: 81,
    textureFiles: 7,
    openResiduals: 5,
  });
  assert.equal(implementation.requirements.length, 8);
  assert.equal(implementation.residuals.length, 5);
  assert.equal(implementation.prohibitedClaims.length, 6);
  assert.equal(implementation.dependencyOrder.length, 8);
  assert.match(implementation.requirements[4].requirement, /2\/255/u);
  assert.match(implementation.requirements[5].requirement, /1\.6667s/u);
  assert.match(implementation.prohibitedClaims[0], /\/w/u);
  assert.equal(implementation.acceptanceCommands.length, 5);

  assert.equal(manifest.schema, 'gayax.e203.manifest.v1');
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.hashAlgorithm, 'sha256');
  assert.equal(manifest.inputPinCount, 30);
  assert.equal(manifest.fileCount, 5);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.equal(Object.keys(manifest.files).length, 4);
  assert.equal('manifest.json' in manifest.files, false);
  assert.deepEqual(manifest.assertions, {
    total: 16,
    passed: 16,
    failed: 0,
    ids: ASSERTION_IDS,
  });
  assert.deepEqual(manifest.report, {
    path: REPORT_RELATIVE_PATH,
    outputSetMember: false,
  });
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
  assert.equal(readback.checked, 5);
  assert.equal(readback.matched, 5);
  assert.equal(readback.entries.every((entry) => entry.matched), true);
  assert.equal(fs.existsSync(DEFAULT_OUTPUT_DIRECTORY), true);
  assert.deepEqual(outputHashes(DEFAULT_OUTPUT_DIRECTORY), baselineHashes);
  const repositoryReadback = verifyExpectedOutputs(
    DEFAULT_OUTPUT_DIRECTORY,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(repositoryReadback.checked, 5);
  assert.equal(repositoryReadback.matched, 5);

  assert.equal(fs.existsSync(reportPath), true);
  const report = fs.readFileSync(reportPath, 'utf8');
  assert.match(report, /E203/u);
  assert.match(report, /16\/16/u);
  assert.match(report, /9,686/u);
  assert.match(report, /Zone 200/u);
  assert.match(report, /\(\+20,\+1\)/u);
  assert.match(report, /2\/255/u);
  assert.match(report, /1\.6667/u);
  assert.match(report, /106,203/u);
  assert.match(report, /运行态/u);
  assert.match(report, /c5e86268c7b5ce581b1317d538d8838a4435ab6043970c79e2f7880a27a62394/u);
  assert.match(report, /5c868eaece56bb4a5d752669a3a1442fa556a6cd112b83ec253324b04877ce4c/u);
});

test('output drift, tampering, unsafe shapes and input drift fail closed', () => {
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
  fs.rmSync(path.join(nonRegular, 'fixed-function-water-contract.json'));
  fs.mkdirSync(path.join(nonRegular, 'fixed-function-water-contract.json'));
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

  const fileInsteadOfDirectory = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(fileInsteadOfDirectory, 'x');
  assert.equal(
    inspectOutputDirectory(fileInsteadOfDirectory).directoryError,
    'output-directory-is-not-a-directory',
  );
  assert.throws(
    () => verifyExpectedOutputs(
      fileInsteadOfDirectory,
      baselineArtifacts.expectedTexts,
    ),
    /output-directory-invalid/u,
  );

  const emptyRoot = path.join(temporaryRoot, 'empty-root');
  fs.mkdirSync(emptyRoot);
  assert.throws(
    () => verifyPinnedFiles(emptyRoot),
    /input-missing/u,
  );

  const driftRoot = path.join(temporaryRoot, 'drift-root');
  const firstPinPath = path.join(
    driftRoot,
    ...CORE_INPUT_PINS[0].path.split('/'),
  );
  fs.mkdirSync(path.dirname(firstPinPath), { recursive: true });
  fs.writeFileSync(firstPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles(driftRoot),
    /input-pin-mismatch/u,
  );
});

test('atomic double write, manifest exclusion, argument parser and CLI readback stay exact', () => {
  const stable = path.join(temporaryRoot, 'double-write');
  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);

  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.throws(
    () => assertSupportedArguments(['--bad']),
    /unsupported-arguments/u,
  );
  assert.throws(
    () => assertSupportedArguments(['--verify', '--write']),
    /unsupported-arguments/u,
  );
  assert.throws(
    () => assertSupportedArguments(['--help']),
    /unsupported-arguments/u,
  );

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const writeRun = runCli(['--write'], cliOutput);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.evidenceId, 'E203');
  assert.equal(writeJson.assertions.passed, 16);
  assert.equal(writeJson.assertions.total, 16);
  assert.equal(writeJson.readback.checked, 5);
  assert.equal(writeJson.readback.matched, 5);
  assert.equal(writeJson.readback.manifestSelfExcluded, true);
  assert.equal(writeJson.report.path, REPORT_RELATIVE_PATH);
  assert.equal(writeJson.report.outputSetMember, false);
  assert.equal(
    writeJson.manifest.sha256,
    baselineHashes['manifest.json'].sha256,
  );
  assert.equal(writeJson.totals.inputPins, 30);
  assert.equal(writeJson.totals.zones, 5);
  assert.equal(writeJson.totals.waterNifs, 5);
  assert.equal(writeJson.totals.waterShapes, 81);
  assert.equal(writeJson.totals.textureFiles, 7);
  assert.equal(writeJson.totals.openResiduals, 5);

  const readbackRun = runCli([], cliOutput);
  assert.equal(readbackRun.status, 0, readbackRun.stderr);
  const readbackJson = JSON.parse(readbackRun.stdout);
  assert.equal(readbackJson.mode, 'readback');
  assert.equal(readbackJson.readback.checked, 5);
  assert.equal(readbackJson.readback.matched, 5);
  assert.equal(
    readbackJson.manifest.sha256,
    writeJson.manifest.sha256,
  );

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafeRun = runCli(['--verify'], cliOutput);
  assert.equal(unsafeRun.status, 1);
  assert.match(unsafeRun.stderr, /output-shape-violation/u);

  const invalidRun = runCli(['--help'], cliOutput);
  assert.equal(invalidRun.status, 1);
  assert.match(invalidRun.stderr, /unsupported-arguments/u);
});
