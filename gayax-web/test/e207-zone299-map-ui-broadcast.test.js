import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  BUILD_MARKER_BUILTIN_X,
  BUILD_MARKER_BUILTIN_Y,
  BUILD_MARKER_GEOMETRY,
  BUILD_MARKER_RECORDS,
  CALL_ANCHORS,
  CHILD_ZONE_IDS,
  CLIENT_IMAGE_BASE,
  CODE_REGIONS,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  DIRECT_NAME_WHITELIST,
  DIRECTION_FRAME_COUNT,
  DIRECTION_FRAME_SIZE,
  E207Error,
  E207_ERROR_CODES,
  EXPECTED_CHILD_BOUNDS,
  EXPECTED_CHILD_LOCAL_RECTS,
  EXPECTED_ROUTE_SUMMARY,
  EXPECTED_ZONE_FALLBACK_DISTRIBUTION,
  GENERATED_AT,
  ISSUE_MAPPING_STATUS,
  MAIN_MAP_RULES,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PARENT_MAP_BOUNDS,
  PARENT_SERVER_BOUNDS,
  PARENT_ZONE_ID,
  RAW_ANCHORS,
  READONLY_BOUNDARY,
  REPO_INPUT_PINS,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SPAWN_CLIENT_WORLD_POINT,
  SPAWN_MAP_POINT,
  SPAWN_SERVER_POINT,
  STRING_ANCHORS,
  TITLE_ANIMATION_DELAYS,
  TITLE_ANIMATION_STEPS,
  TITLE_ANIMATION_Y,
  UIDATA_ASSET_SPECS,
  WORLD_SWITCH_EARLY_ZONE_IDS,
  analyzeClientBinary,
  analyzeUidata,
  artifactIdentity,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  classifyMapRoute,
  createLocationResolver,
  f32,
  hex32,
  hexBytes,
  hexDword,
  inspectOutputDirectory,
  lineCount,
  lookupTier,
  lookupZoneFallback,
  parseIniValue,
  parseLocationText,
  parseMsgDat,
  parseMsgDef,
  parsePe32,
  parseZonesText,
  projectMainMap,
  projectWorldPoint,
  quantizeDirectionFrame,
  rejectUnsafeOutputShape,
  round,
  sha256,
  simulateExtendedMarkers,
  simulateHeadingDispatch,
  simulateMainMapThrottle,
  simulateWorldSwitch,
  stableJson,
  trunc,
  verifyExpectedOutputs,
  verifyPinnedFiles,
  verifyReportCopy,
  writeArtifactsAtomically,
  writeReportAtomically,
  zoneCoordinate,
} from '../scripts/verify-e207-zone299-map-ui-broadcast.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e207-zone299-map-ui-broadcast.mjs',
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

function copyBaseline(name) {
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
    entry.startsWith('.gayax-e207-stage-')
    || entry.startsWith(`${baseName}.gayax-e207-backup-`)
  ));
}

function reportSiblingNoise(reportFile) {
  const parent = path.dirname(reportFile);
  const baseName = path.basename(reportFile);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith('.gayax-e207-report-stage-')
    || entry.startsWith('.gayax-e207-report-backup-')
    || entry.includes(`-${baseName}`)
  ));
}

function runCli(argumentsList, outputDirectory, customReportPath) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E207_OUTPUT_DIR: outputDirectory,
      GAYAX_E207_REPORT_PATH: customReportPath,
    },
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;
let pinned;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e207-test-'));
  pinned = verifyPinnedFiles(repoRoot);
  baselineArtifacts = buildArtifacts(repoRoot);
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  writeArtifactsAtomically(baselineDirectory, baselineArtifacts);
  baselineHashes = outputHashes(baselineDirectory);
});

after(() => {
  if (!temporaryRoot) return;
  const resolvedRoot = path.resolve(temporaryRoot);
  const resolvedTemporary = path.resolve(os.tmpdir());
  if (
    path.dirname(resolvedRoot) !== resolvedTemporary
    || !path.basename(resolvedRoot).startsWith('gayax-e207-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E207 metadata, schemas, readonly boundary and helpers stay exact', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(hex32(0x1234), '0x00001234');
  assert.equal(hexDword(0x1234), '0x00001234');
  assert.equal(hexBytes(Buffer.from([0, 15, 128, 255])), '000f80ff');
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');
  assert.equal(f32(0.1), Math.fround(0.1));
  assert.equal(trunc(-2.9), -2);
  assert.equal(round(1.23456789, 6), 1.234568);
  assert.deepEqual(artifactIdentity('fixture', 'abc'), {
    path: 'fixture',
    bytes: 3,
    lines: 1,
    sha256: sha256('abc'),
  });
  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /model-invariant: .*secret-like pattern/u,
  );
  assert.equal(new E207Error('code', 'message').name, 'E207Error');
  assert.throws(
    () => {
      throw new E207Error('code', 'message');
    },
    /code: message/u,
  );

  assert.equal(ROUND.evidenceId, 'E207');
  assert.equal(ROUND.round, 199);
  assert.equal(ROUND.issue, 201);
  assert.equal(ROUND.issueMappingStatus, ISSUE_MAPPING_STATUS);
  assert.equal(ROUND.routeKey, 'RR-06');
  assert.deepEqual(ROUND.routeIds, ['RR-06']);
  assert.deepEqual(ROUND.parentEvidenceIds, [
    'E123',
    'E126',
    'E127',
    'E129',
    'E197',
    'E200',
    'E201',
    'E202',
  ]);
  assert.equal(
    ROUND.status,
    'static-zone299-map-ui-broadcast-contract-closed-runtime-open',
  );
  assert.equal(
    ROUND.evidenceGrade,
    'A/B-original-static-C-current-web-diagnostics-runtime-open',
  );
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY.endsWith(
      'reverse-e207-zone299-map-ui-broadcast',
    ),
    true,
  );
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e207-zone299-map-ui-broadcast',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-199-RR-06-E207-'
      + 'Zone299主地图地区名方向标记与换区播报原版链静态闭环.md',
  );
  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'zone299-map-ui-broadcast-contract.json',
    'implementation-requirements.json',
    'fixtures.json',
    'web-gap.json',
    'open-residuals.json',
    'report.md',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 7));
  assert.deepEqual(Object.keys(OUTPUT_SCHEMAS), OUTPUT_NAMES);
  assert.equal(REPO_INPUT_PINS.length, 13);
  assert.equal(CODE_REGIONS.length, 25);
  assert.equal(RAW_ANCHORS.length, 46);
  assert.equal(CALL_ANCHORS.length, 29);
  assert.equal(STRING_ANCHORS.length, 13);
  assert.equal(UIDATA_ASSET_SPECS.length, 8);
  assert.equal(MAIN_MAP_RULES.length, 6);
  assert.equal(TITLE_ANIMATION_STEPS.length, 14);
  assert.equal(DIRECT_NAME_WHITELIST.length, 7);
  assert.equal(WORLD_SWITCH_EARLY_ZONE_IDS.length, 8);
  assert.equal(DIRECTION_FRAME_COUNT, 24);
  assert.equal(DIRECTION_FRAME_SIZE, 20);
  assert.equal(PARENT_ZONE_ID, 299);
  assert.deepEqual(CHILD_ZONE_IDS, [200, 201, 202, 203, 204]);

  assert.deepEqual(PARENT_SERVER_BOUNDS, {
    minX: -4000,
    minY: 1000,
    maxX: 16000,
    maxY: 13000,
    width: 20000,
    height: 12000,
  });
  assert.deepEqual(PARENT_MAP_BOUNDS, {
    minX: -800,
    minY: 200,
    maxX: 3200,
    maxY: 2600,
    width: 4000,
    height: 2400,
  });
  assert.equal(SPAWN_SERVER_POINT.x * 20, SPAWN_CLIENT_WORLD_POINT.x);
  assert.equal(SPAWN_SERVER_POINT.y * 20, SPAWN_CLIENT_WORLD_POINT.y);
  assert.equal(round(SPAWN_SERVER_POINT.x / 5), SPAWN_MAP_POINT.x);
  assert.equal(round(SPAWN_SERVER_POINT.y / 5), SPAWN_MAP_POINT.y);

  assert.equal(READONLY_BOUNDARY.staticOnly, true);
  assert.equal(READONLY_BOUNDARY.runtimeClaim, false);
  assert.equal(READONLY_BOUNDARY.originalParityClaimed, false);
  assert.equal(READONLY_BOUNDARY.networkUsed, false);
  assert.equal(READONLY_BOUNDARY.sshUsed, false);
  assert.equal(READONLY_BOUNDARY.serviceStartStop, false);
  assert.equal(READONLY_BOUNDARY.databaseUsed, false);
  assert.equal(READONLY_BOUNDARY.guiUsed, false);
  assert.equal(READONLY_BOUNDARY.browserUsed, false);
  assert.equal(READONLY_BOUNDARY.clientExecuted, false);
  assert.equal(READONLY_BOUNDARY.serverExecuted, false);
  assert.equal(READONLY_BOUNDARY.binaryExecuted, false);
  assert.equal(READONLY_BOUNDARY.productCodeModified, false);
  assert.equal(READONLY_BOUNDARY.existingEvidenceModified, false);
  assert.equal(READONLY_BOUNDARY.sharedLedgerModified, false);
  assert.equal(READONLY_BOUNDARY.versionModified, false);
  assert.equal(READONLY_BOUNDARY.gitWritePerformed, false);
  assert.equal(READONLY_BOUNDARY.githubWritePerformed, false);
  assert.equal(READONLY_BOUNDARY.originalArchivesReadOnly, true);

  assert.equal(E207_ERROR_CODES.INPUT_MISSING, 'input-missing');
  assert.equal(E207_ERROR_CODES.INPUT_PIN_MISMATCH, 'input-pin-mismatch');
  assert.equal(E207_ERROR_CODES.MODEL_INVARIANT, 'model-invariant');
  assert.equal(E207_ERROR_CODES.REPORT_MISMATCH, 'report-mismatch');
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.throws(
    () => assertSupportedArguments(['--help']),
    /unsupported-arguments/u,
  );
});

test('pinned client, uidata GRS, and game tables stay byte-exact', () => {
  assert.equal(Object.keys(pinned.artifacts).length, 13);
  for (const pin of REPO_INPUT_PINS) {
    assert.equal(pinned.artifacts[pin.id].bytes, pin.bytes);
    assert.equal(pinned.artifacts[pin.id].sha256, pin.sha256);
    assert.equal(pinned.buffers[pin.id].length, pin.bytes);
  }

  const client = analyzeClientBinary(pinned.buffers['client-binary']);
  assert.deepEqual(client.pe, {
    format: 'PE32',
    peOffset: '0x00000148',
    machine: 'i386',
    machineValue: '0x014c',
    optionalHeaderSize: 224,
    magic: '0x010b',
    imageBase: '0x00400000',
    sizeOfImage: 5054464,
    dataDirectoryCount: 16,
    sectionCount: 5,
    sections: [
      {
        name: '.text',
        virtualSize: 2541922,
        virtualAddress: 4096,
        rawSize: 2543616,
        rawPointer: 4096,
      },
      {
        name: '.rdata',
        virtualSize: 1576578,
        virtualAddress: 2547712,
        rawSize: 1576960,
        rawPointer: 2547712,
      },
      {
        name: '.data',
        virtualSize: 870676,
        virtualAddress: 4124672,
        rawSize: 155648,
        rawPointer: 4124672,
      },
      {
        name: '.data1',
        virtualSize: 2336,
        virtualAddress: 4997120,
        rawSize: 4096,
        rawPointer: 4280320,
      },
      {
        name: '.rsrc',
        virtualSize: 53112,
        virtualAddress: 5001216,
        rawSize: 53248,
        rawPointer: 4284416,
      },
    ],
  });
  assert.equal(CLIENT_IMAGE_BASE, 0x400000);
  assert.equal(client.codeRegions.length, 25);
  assert.equal(new Set(client.codeRegions.map((entry) => entry.name)).size, 25);
  assert.equal(client.rawAnchors.length, 46);
  assert.equal(client.callAnchors.length, 29);
  assert.equal(client.stringAnchors.length, 13);
  assert.deepEqual(
    client.callAnchors.find((entry) => (
      entry.id === 'minDirection.constructImage'
    )),
    {
      id: 'minDirection.constructImage',
      callsite: '0x005417db',
      bytesHex: 'e80092f7ff',
      target: '0x004ba9e0',
    },
  );
  assert.deepEqual(
    client.callAnchors.find((entry) => (
      entry.id === 'minDirection.attachImage'
    )),
    {
      id: 'minDirection.attachImage',
      callsite: '0x005417f1',
      bytesHex: 'e89a1ef8ff',
      target: '0x004c3690',
    },
  );
  assert.equal(
    client.stringAnchors.find((entry) => (
      entry.id === 'region.epBranch.requestedEsPath'
    )).text,
    'uidata\\map-es.png',
  );
  assert.equal(client.colorTable.index4RawDword, '0xff8cfa3b');
  assert.deepEqual(
    client.tierTable.rows[1],
    [0, 1, 5, 11],
  );
  assert.throws(
    () => parsePe32(Buffer.from('not-a-pe')),
    /binary-structure-invalid/u,
  );

  const uidata = analyzeUidata(pinned.buffers['uidata-grs']);
  assert.equal(uidata.index.entryCount, 108);
  assert.equal(Object.keys(uidata.decoded).length, 8);
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(uidata.decoded).map(([key, asset]) => [
        key,
        [asset.entryName, asset.png.width, asset.png.height],
      ]),
    ),
    {
      mapGe: ['/map-ge.png', 750, 1126],
      mapEp: ['/map-ep.png', 750, 750],
      mapEl: ['/map-el.png', 1251, 751],
      mapEs: ['/map-es.png', 1250, 850],
      mapFr: ['/map-fr.png', 1500, 1350],
      mapFrame: ['/MapFrame.png', 540, 540],
      minimap: ['/Minimap.png', 141, 146],
      direction: ['/Direction.png', 480, 20],
    },
  );
  assert.equal(
    uidata.decoded.direction.decodedSha256,
    'b4d0785cab77c8b3319626e278c9b21b07ddfa404c8f4d9f92d641e5402779a4',
  );
  assert.equal(
    uidata.decoded.mapEs.decodedSha256,
    'a743339c841acc795bf7a9dcc3726a5a399d3f96d0643b6010221ed59b43c7b9',
  );
  assert.equal(
    uidata.decoded.mapEs.entrySize,
    2_129_803,
  );
  for (const [entryName, pinId] of [
    ['/map-ge.png', 'public-map-ge'],
    ['/map-ep.png', 'public-map-ep'],
    ['/map-el.png', 'public-map-el'],
    ['/map-es.png', 'public-map-es'],
    ['/map-fr.png', 'public-map-fr'],
  ]) {
    assert.equal(
      uidata.publicBuffers[entryName].equals(pinned.buffers[pinId]),
      true,
    );
  }

  const zones = parseZonesText(pinned.buffers['zones-text']);
  assert.equal(zones.records.length, 49);
  const zoneById = new Map(zones.records.map((zone) => [zone.zoneId, zone]));
  assert.deepEqual(
    [zoneById.get(299).xMin, zoneById.get(299).yMin,
      zoneById.get(299).width, zoneById.get(299).height],
    [992, 1011, 10, 10],
  );
  assert.equal(zoneById.get(200).index < zoneById.get(299).index, true);
  assert.equal(zoneById.get(299).runtimeFlags, 6);
  assert.deepEqual(
    zones.records
      .filter((zone) => (zone.runtimeFlags & 1) !== 0)
      .map((zone) => zone.zoneId),
    [107, 120, 121, 131, 122, 221, 222, 321, 322, 420, 520],
  );

  const locations = parseLocationText(pinned.buffers['location-text']);
  assert.equal(locations.records.length, 47);
  const viovra = locations.records.find((record) => record.id === 1201);
  assert.deepEqual(
    {
      cn: viovra.cn,
      en: viovra.en,
      x: viovra.x,
      y: viovra.y,
      radius: viovra.radius,
    },
    {
      cn: '维奥瓦',
      en: 'viyorva',
      x: 3043,
      y: 1799,
      radius: 200,
    },
  );

  const msgDat = parseMsgDat(pinned.buffers['msg-dat']);
  assert.deepEqual(msgDat.header, { capacity: 3000, reserved: 0 });
  assert.equal(msgDat.strideBytes, 264);
  assert.equal(msgDat.record26.offset, 6872);
  assert.equal(msgDat.record26.sequence, 26);
  assert.equal(msgDat.record26.normalColorIndex, 4);
  assert.equal(msgDat.record26.alternateColorIndex, 4);
  assert.equal(msgDat.record26.template, '进入%s地区。');
  assert.equal(msgDat.record26.templateRawHex, 'bdf8c8eb2573b5d8c7f8a1a3');
  assert.equal(msgDat.trailingBytes, 2632);
  assert.equal(msgDat.trailerAllZero, true);

  const msgDef = parseMsgDef(pinned.buffers['msgdef-text']);
  assert.equal(msgDef.records.length, 472);
  assert.equal(msgDef.commentCount, 35);
  assert.deepEqual(msgDef.records[26], {
    index: 26,
    sourceLine: 36,
    primaryColorName: 'CLOG_GREEN',
    alternateColorName: 'CLOG_GREEN',
    template: '进入%s地区。',
  });
  assert.deepEqual(
    parseIniValue(pinned.buffers['config-ini'], 'Interface', 'UseMinimapExt'),
    {
      sourceLine: 58,
      rawLine: 'Useminimapext=1',
      key: 'Useminimapext',
      value: '1',
    },
  );
  assert.equal(
    parseIniValue(pinned.buffers['config-ini'], 'Interface', 'NoSuchKey'),
    null,
  );

  const clientMap = JSON.parse(
    pinned.buffers['client-map-json'].toString('utf8'),
  );
  const worldBaseMap299 = clientMap.worldBaseMaps.find(
    (entry) => String(entry.worldZoneId) === '299',
  );
  assert.deepEqual(worldBaseMap299.worldBounds, PARENT_SERVER_BOUNDS);
  assert.deepEqual(
    worldBaseMap299.expectedMemberZoneIds,
    ['200', '201', '202', '203', '204'],
  );
  assert.equal(worldBaseMap299.layers.length, 5);
});

test('Zone 299 route, open boundaries, children and projection match contract', () => {
  assert.deepEqual(
    MAIN_MAP_RULES.map((rule) => rule.id),
    ['ge', 'noImageBand', 'ep', 'el', 'es', 'fr'],
  );
  assert.deepEqual(
    {
      routeId: EXPECTED_ROUTE_SUMMARY.routeId,
      requestedPath: EXPECTED_ROUTE_SUMMARY.requestedPath,
      selectedEntry: EXPECTED_ROUTE_SUMMARY.selectedEntry,
      target: [...EXPECTED_ROUTE_SUMMARY.target],
      targetDimensions: [...EXPECTED_ROUTE_SUMMARY.targetDimensions],
    },
    {
      routeId: 'ep',
      requestedPath: 'uidata\\map-es.png',
      selectedEntry: '/map-es.png',
      target: [800, 2600],
      targetDimensions: [1250, 850],
    },
  );
  assert.deepEqual(EXPECTED_ZONE_FALLBACK_DISTRIBUTION, {
    parentChunkCenters: 960,
    matchedByZone: {
      200: 100,
      201: 100,
      202: 100,
      203: 100,
      204: 100,
    },
    fallbackToCurrent299: 460,
  });

  const routeCases = [
    ['ge', -1000, 7000, 100, 'ge', '/map-ge.png', [2000, 9500]],
    ['noImage', -1000, 9600, 100, 'noImageBand', null, [2000, 10000]],
    ['ep', 0, 1000, 100, 'ep', '/map-es.png', [800, 2600]],
    ['el', 6000, 5000, 100, 'el', '/map-el.png', [-5000, 6000]],
    ['es', -3000, 0, 100, 'es', '/map-ep.png', [4000, 1600]],
    ['fr', 1000, 3000, 100, 'fr', '/map-fr.png', [0, 7000]],
    ['gap', -1000, 3000, 100, null, null, null],
  ];
  for (const [
    id,
    mapX,
    mapY,
    zoneId,
    routeId,
    selectedEntry,
    target,
  ] of routeCases) {
    const result = classifyMapRoute({ mapX, mapY, zoneId });
    assert.equal(result.routeId, routeId, id);
    assert.equal(result.selectedEntry, selectedEntry, id);
    assert.deepEqual(result.target, target, id);
  }

  for (const [zoneId, ruleId] of [
    [131, 'ge'],
    [122, 'ep'],
    [321, 'el'],
    [420, 'es'],
  ]) {
    const point = {
      ge: [-1000, 7000],
      ep: [0, 1000],
      el: [6000, 5000],
      es: [-3000, 0],
    }[ruleId];
    const result = classifyMapRoute({
      mapX: point[0],
      mapY: point[1],
      zoneId,
    });
    assert.equal(result.routeId, null);
    assert.equal(result.excludedByRule, ruleId);
  }
  for (const [mapX, mapY] of [
    [-800, 1000],
    [3200, 1000],
    [0, 200],
    [0, 2600],
  ]) {
    const result = classifyMapRoute({
      mapX,
      mapY,
      zoneId: PARENT_ZONE_ID,
    });
    assert.equal(result.routeId, null);
  }
  assert.equal(
    classifyMapRoute({
      mapX: SPAWN_MAP_POINT.x,
      mapY: SPAWN_MAP_POINT.y,
      zoneId: 299,
    }).routeId,
    'ep',
  );

  const expectedBounds = {
    200: [-4000, 5500, 1000, 10500],
    201: [11000, 8000, 16000, 13000],
    202: [11000, 3000, 16000, 8000],
    203: [6000, 1000, 11000, 6000],
    204: [1000, 3000, 6000, 8000],
  };
  for (const childId of CHILD_ZONE_IDS) {
    const bounds = EXPECTED_CHILD_BOUNDS[childId];
    assert.deepEqual(
      [bounds.minX, bounds.minY, bounds.maxX, bounds.maxY],
      expectedBounds[childId],
    );
    assert.equal(bounds.width, 5000);
    assert.equal(bounds.height, 5000);
    assert.equal(EXPECTED_CHILD_LOCAL_RECTS[childId].width, 5000);
    assert.equal(EXPECTED_CHILD_LOCAL_RECTS[childId].height, 5000);
  }
  const zones = parseZonesText(pinned.buffers['zones-text']).records;
  const zoneById = new Map(zones.map((zone) => [zone.zoneId, zone]));
  const fallbackCounts = {};
  for (let row = 0; row < 24; row += 1) {
    for (let column = 0; column < 40; column += 1) {
      const mapX = PARENT_MAP_BOUNDS.minX + (column + 0.5) * 100;
      const mapY = PARENT_MAP_BOUNDS.minY + (row + 0.5) * 100;
      const route = classifyMapRoute({
        mapX,
        mapY,
        zoneId: PARENT_ZONE_ID,
      });
      assert.equal(route.routeId, 'ep');
      const fallback = lookupZoneFallback({
        rawClientWorldX: mapX * 100,
        rawClientWorldY: mapY * 100,
        currentZoneId: PARENT_ZONE_ID,
        zones,
      });
      const key = fallback.matchedZoneId ?? 'current299';
      fallbackCounts[key] = (fallbackCounts[key] ?? 0) + 1;
    }
  }
  assert.deepEqual(fallbackCounts, {
    200: 100,
    201: 100,
    202: 100,
    203: 100,
    204: 100,
    current299: 460,
  });
  for (const childId of CHILD_ZONE_IDS) {
    const bounds = EXPECTED_CHILD_BOUNDS[childId];
    const serverX = (bounds.minX + bounds.maxX) / 2;
    const serverY = (bounds.minY + bounds.maxY) / 2;
    const fallback = lookupZoneFallback({
      rawClientWorldX: serverX * 20,
      rawClientWorldY: serverY * 20,
      currentZoneId: PARENT_ZONE_ID,
      zones,
    });
    assert.equal(fallback.matchedZoneId, childId);
    assert.equal(fallback.name, zoneById.get(childId).name);
    assert.equal(
      classifyMapRoute({
        mapX: serverX / 5,
        mapY: serverY / 5,
        zoneId: PARENT_ZONE_ID,
      }).routeId,
      'ep',
    );
  }

  const projection = projectMainMap({
    targetX: 800,
    targetY: 2600,
    scale: 1,
    worldX: SPAWN_MAP_POINT.x,
    worldY: SPAWN_MAP_POINT.y,
    halfW: 256,
    halfH: 256,
    markerMapX: SPAWN_MAP_POINT.x,
    markerMapY: SPAWN_MAP_POINT.y,
  });
  assert.equal(projection.projX, 930);
  assert.equal(projection.projY, 193);
  assert.deepEqual(
    [projection.offsetX, projection.offsetY],
    [674, -63],
  );
  assert.deepEqual(projection.cropSource, [799, 62]);
  assert.deepEqual(projection.markerProjection, [930, 193]);
  assert.deepEqual(projection.markerRelative, [256, 256]);
  assert.deepEqual(
    projectWorldPoint({
      targetX: 10,
      targetY: 20,
      scale: 1,
      worldX: -2.9,
      worldY: -3.9,
    }),
    {
      divisor: 4,
      truncatedWorldX: -2,
      truncatedWorldY: -3,
      normX: 8,
      normY: 23,
      projX: 2,
      projY: 5,
    },
  );
  assert.equal(
    projectMainMap({
      targetX: 800,
      targetY: 2600,
      scale: 0.5,
      worldX: 0,
      worldY: 0,
      halfW: 256,
      halfH: 256,
    }).border,
    62.5,
  );
});

test('location fallback, strict radius, announcements and title steps stay exact', () => {
  const zones = parseZonesText(pinned.buffers['zones-text']).records;
  const locations = parseLocationText(pinned.buffers['location-text']).records;
  const zoneById = new Map(zones.map((zone) => [zone.zoneId, zone]));
  const resolver = createLocationResolver({
    records: locations,
    zones,
    acp: 936,
  });
  const first = resolver.resolve({
    rawClientWorldX: SPAWN_CLIENT_WORLD_POINT.x,
    rawClientWorldY: SPAWN_CLIENT_WORLD_POINT.y,
    currentZoneId: 299,
  });
  assert.equal(first.changed, true);
  assert.equal(first.source, 'radius-new-pointer');
  assert.equal(first.outputText, '维奥瓦');
  assert.equal(round(first.nearestDistance, 6), 12383.324432);
  const cached = resolver.resolve({
    rawClientWorldX: SPAWN_CLIENT_WORLD_POINT.x,
    rawClientWorldY: SPAWN_CLIENT_WORLD_POINT.y,
    currentZoneId: 299,
  });
  assert.equal(cached.changed, false);
  assert.equal(cached.source, 'radius-same-pointer-flag-set');

  const boundary = resolver.resolve({
    rawClientWorldX: 284300,
    rawClientWorldY: 179900,
    currentZoneId: 299,
  });
  assert.equal(boundary.nearestDistance, 20000);
  assert.equal(boundary.insideRadius, false);
  assert.equal(boundary.changed, true);
  assert.equal(boundary.source, 'zone-fallback');
  assert.equal(boundary.outputText, '戈兰蒂峡谷');
  assert.equal(resolver.resolve({
    rawClientWorldX: 284300,
    rawClientWorldY: 179900,
    currentZoneId: 299,
  }).changed, false);

  const strictInside = resolver.resolve({
    rawClientWorldX: 284301,
    rawClientWorldY: 179900,
    currentZoneId: 299,
  });
  assert.equal(strictInside.nearestDistance, 19999);
  assert.equal(strictInside.insideRadius, true);
  assert.equal(strictInside.outputText, '维奥瓦');

  const english = createLocationResolver({
    records: locations,
    zones,
    acp: 1252,
  }).resolve({
    rawClientWorldX: SPAWN_CLIENT_WORLD_POINT.x,
    rawClientWorldY: SPAWN_CLIENT_WORLD_POINT.y,
    currentZoneId: 299,
  });
  assert.equal(english.outputText, 'viyorva');

  const uncovered = lookupZoneFallback({
    rawClientWorldX: -70000,
    rawClientWorldY: 30000,
    currentZoneId: 299,
    zones,
  });
  assert.equal(uncovered.matchedZoneId, null);
  assert.equal(uncovered.name, '辽野之国');
  assert.equal(uncovered.zoneX, 993);
  assert.equal(uncovered.zoneY, 1003);
  assert.equal(zoneCoordinate(0), 1000);
  assert.equal(zoneCoordinate(100000), 1010);
  assert.equal(zoneById.get(200).width, 10);

  const syntheticRecords = [
    {
      index: 0,
      cn: '甲',
      en: 'alpha',
      cnRef: 'loc:0:cn',
      enRef: 'loc:0:en',
      x: 0,
      y: 0,
      radius: 1,
      id: 9001,
    },
    {
      index: 1,
      cn: '乙',
      en: 'beta',
      cnRef: 'loc:1:cn',
      enRef: 'loc:1:en',
      x: 0,
      y: 0,
      radius: 1,
      id: 9002,
    },
  ];
  const syntheticZones = [
    {
      index: 0,
      zoneId: 10,
      name: '当前',
      nameRef: 'zone:10',
      runtimeFlags: 2,
      xMin: 1000,
      yMin: 1000,
      width: 10,
      height: 10,
    },
    {
      index: 1,
      zoneId: 11,
      name: '子区',
      nameRef: 'zone:11',
      runtimeFlags: 2,
      xMin: 1000,
      yMin: 1000,
      width: 10,
      height: 10,
    },
    {
      index: 2,
      zoneId: 12,
      name: '无标记',
      nameRef: 'zone:12',
      runtimeFlags: 0,
      xMin: 1000,
      yMin: 1000,
      width: 10,
      height: 10,
    },
  ];
  const tie = createLocationResolver({
    records: syntheticRecords,
    zones: syntheticZones,
  }).resolve({
    rawClientWorldX: 0,
    rawClientWorldY: 0,
    currentZoneId: 10,
  });
  assert.equal(tie.nearestIndex, 0);
  assert.equal(tie.outputText, '甲');
  const exactRadius = createLocationResolver({
    records: syntheticRecords,
    zones: syntheticZones,
  }).resolve({
    rawClientWorldX: 100,
    rawClientWorldY: 0,
    currentZoneId: 10,
  });
  assert.equal(exactRadius.insideRadius, false);
  assert.equal(exactRadius.outputText, '当前');
  const empty = createLocationResolver({
    records: [],
    zones: syntheticZones,
  }).resolve({
    rawClientWorldX: 0,
    rawClientWorldY: 0,
    currentZoneId: 10,
  });
  assert.equal(empty.source, 'empty-location-table');
  assert.equal(empty.changed, false);
  assert.equal(lookupZoneFallback({
    rawClientWorldX: 0,
    rawClientWorldY: 0,
    currentZoneId: 10,
    zones: syntheticZones,
  }).matchedZoneId, 10);
  assert.equal(lookupZoneFallback({
    rawClientWorldX: 0,
    rawClientWorldY: 0,
    currentZoneId: 10,
    zones: [
      {
        ...syntheticZones[0],
        runtimeFlags: 0,
      },
      syntheticZones[1],
      syntheticZones[2],
    ],
  }).name, '当前');
  const upperBoundary = lookupZoneFallback({
    rawClientWorldX: 100000,
    rawClientWorldY: 0,
    currentZoneId: 10,
    zones: syntheticZones,
  });
  assert.equal(upperBoundary.zoneX, 1010);
  assert.equal(upperBoundary.matchedZoneId, null);
  assert.equal(upperBoundary.name, '当前');

  assert.deepEqual(
    [...TITLE_ANIMATION_Y],
    [10, 50, 70, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0],
  );
  assert.deepEqual(
    [...TITLE_ANIMATION_DELAYS],
    [100, 200, 300, 400, 4100, 4200, 4300, 4400, 4500, 4600, 4700, 4800,
      4900, 5000],
  );
  assert.equal(TITLE_ANIMATION_STEPS.every((step) => (
    step.x === 0x80
    && step.thirdArgument === 0x49
    && step.fifthArgument === 0
    && step.sixthArgument === 0
  )), true);
  assert.deepEqual(
    [...DIRECT_NAME_WHITELIST],
    [120, 121, 122, 221, 222, 321, 322],
  );
  assert.equal(DIRECT_NAME_WHITELIST.includes(299), false);
  assert.equal(TITLE_ANIMATION_STEPS.map((step) => step.delayArgument)
    .join(','), TITLE_ANIMATION_DELAYS.join(','));
});

test('direction atlas, marker/tier pipeline, throttle and world switch match original', () => {
  const uidata = analyzeUidata(pinned.buffers['uidata-grs']);
  assert.equal(uidata.decoded.direction.png.width, 480);
  assert.equal(uidata.decoded.direction.png.height, 20);
  assert.equal(uidata.decoded.direction.png.width / 20, 24);

  assert.deepEqual(
    [0, 14, 15, 344, 345, 359, 360, 374, 375, -5]
      .map((value) => quantizeDirectionFrame(value)),
    [0, 0, 1, 22, 23, 23, 0, 0, 25, 286331167],
  );
  assert.equal(quantizeDirectionFrame(375), 25);
  const heading30 = simulateHeadingDispatch(Math.PI / 6);
  assert.equal(heading30.angleCode, 30);
  assert.equal(heading30.frame, 2);
  assert.equal(heading30.atlasOffset, 40);
  assert.deepEqual(
    heading30.calls.map((call) => [call.target, call.receiver]),
    [
      ['0x00549930', 'hud+0x198'],
      ['0x00549930', 'hud+0x19c'],
      ['0x00541860', 'hud+0x1a0'],
    ],
  );
  const negative = simulateHeadingDispatch(-0.1);
  assert.equal(negative.angleCode, -5);
  assert.equal(negative.frame, 286331167);
  assert.equal(negative.atlasOffset, 5726623340);
  assert.equal(simulateHeadingDispatch(100).sentinelSkipped, true);
  assert.equal(simulateHeadingDispatch(Number.NaN).sentinelSkipped, true);
  assert.equal(simulateHeadingDispatch(0, false).frame, null);
  assert.equal(simulateHeadingDispatch(0, false).calls.length, 0);

  const client = analyzeClientBinary(pinned.buffers['client-binary']);
  const marker = simulateExtendedMarkers({
    geometry: BUILD_MARKER_GEOMETRY,
    builtinMapX: [...BUILD_MARKER_BUILTIN_X],
    builtinMapY: [...BUILD_MARKER_BUILTIN_Y],
    records: BUILD_MARKER_RECORDS,
    flags: 3,
    tierRow: 1,
    tierRows: client.tierTable.rows,
    debugByte: 1,
  });
  assert.deepEqual(marker.counts, {
    type1: 1,
    type2: 2,
    type4: 3,
    type5: 1,
  });
  assert.deepEqual(
    marker.draws.map((draw) => draw.recordId ?? `builtin${draw.slot}`),
    [
      't4-center',
      't5-center',
      't4-zero',
      't2-normal',
      't1-normal',
      'builtin0',
      'builtin2',
      'builtin4',
      'builtin5',
      'builtin6',
      'builtin7',
      'builtin8',
    ],
  );
  assert.deepEqual(
    marker.rejections.map((entry) => ({
      id: entry.recordId ?? `builtin${entry.slot}`,
      reason: entry.reason,
    })),
    [
      { id: 't4-radial-fail', reason: 'radial-gate' },
      { id: 't2-dedup', reason: 'type2-builtin-dedup' },
      { id: 'builtin1', reason: 'zero-coordinate' },
      { id: 'builtin3', reason: 'radial-gate' },
    ],
  );
  assert.deepEqual(marker.debug, {
    rect: [40, 492, 250, 20],
    counts: {
      type1: 1,
      type2: 2,
      type4: 3,
      type5: 1,
    },
    text: '1,2,3,1 ',
  });
  const noExtended = simulateExtendedMarkers({
    geometry: BUILD_MARKER_GEOMETRY,
    builtinMapX: [...BUILD_MARKER_BUILTIN_X],
    builtinMapY: [...BUILD_MARKER_BUILTIN_Y],
    records: BUILD_MARKER_RECORDS,
    flags: 0,
    tierRow: 1,
    tierRows: client.tierTable.rows,
    debugByte: 0,
  });
  assert.equal(noExtended.debug, null);
  assert.equal(noExtended.draws.some((draw) => draw.recordId), false);

  for (const [row, input, expected] of [
    [1, 0, 0],
    [1, 1, 1],
    [1, 5, 2],
    [1, 12, 4],
    [7, 0, 0],
    [7, 1, 0],
    [7, 18, 4],
  ]) {
    assert.equal(lookupTier(client.tierTable.rows, row, input), expected);
  }
  assert.throws(
    () => lookupTier(client.tierTable.rows, 99, 0),
    /model-invariant/u,
  );

  const radialGeometry = {
    targetX: 1024,
    targetY: 1024,
    scale: 1,
    worldX: 400,
    worldY: -200,
    halfW: 256,
    halfH: 256,
    rectX: 10,
    rectY: 20,
    rectWidth: 300,
    rectHeight: 512,
  };
  const radial = simulateExtendedMarkers({
    geometry: radialGeometry,
    builtinMapX: Array(9).fill(0),
    builtinMapY: Array(9).fill(0),
    records: [
      { id: 'radial-exact', type: 4, x: 38000, y: -20000 },
      { id: 'radial-over', type: 4, x: 140800, y: -20000 },
      { id: 'clip-fail', type: 4, x: 80000, y: -20000 },
    ],
    flags: 2,
    tierRow: 1,
    tierRows: client.tierTable.rows,
  });
  assert.deepEqual(radial.draws.map((draw) => draw.recordId), ['radial-exact']);
  assert.deepEqual(
    radial.rejections
      .filter((entry) => entry.recordId)
      .map((entry) => [entry.recordId, entry.reason]),
    [
      ['radial-over', 'radial-gate'],
      ['clip-fail', 'clip-rectangle'],
    ],
  );

  const throttle512 = simulateMainMapThrottle({ width: 512, frames: 31 });
  assert.deepEqual(
    throttle512.decisions
      .filter((decision) => decision.called)
      .map((decision) => decision.frame),
    [0, 10, 20, 30],
  );
  assert.equal(throttle512.finalCounter, 31);
  const throttle141 = simulateMainMapThrottle({ width: 141, frames: 5 });
  assert.equal(throttle141.decisions.some((decision) => decision.called), false);
  assert.equal(throttle141.finalCounter, 0);

  assert.deepEqual(
    [...WORLD_SWITCH_EARLY_ZONE_IDS],
    [100, 120, 121, 122, 221, 222, 321, 322],
  );
  assert.deepEqual(simulateWorldSwitch({ zoneId: 122, resolvedWidth: 512 }), {
    zoneId: 122,
    earlyReturn: true,
    resetCalled: false,
    cueCalled: false,
    placementArgs: null,
  });
  assert.deepEqual(simulateWorldSwitch({ zoneId: 299, resolvedWidth: 512 }), {
    zoneId: 299,
    earlyReturn: false,
    resetCalled: true,
    cueCalled: true,
    placementArgs: [14, 14, 1],
  });
  assert.deepEqual(
    simulateWorldSwitch({ zoneId: 200, resolvedWidth: 1000 }).placementArgs,
    [502, 14, 1],
  );
});

test('archived evidence, contracts, manifest, report and repository readback agree', () => {
  const documents = Object.fromEntries(
    [...baselineArtifacts.expectedTexts.entries()]
      .filter(([name]) => name.endsWith('.json'))
      .map(([name, text]) => [name, JSON.parse(text)]),
  );
  const evidence = documents['evidence.json'];
  const contract = documents['zone299-map-ui-broadcast-contract.json'];
  const requirements = documents['implementation-requirements.json'];
  const fixtures = documents['fixtures.json'];
  const webGap = documents['web-gap.json'];
  const residuals = documents['open-residuals.json'];
  const manifest = documents['manifest.json'];

  assert.equal(evidence.schema, OUTPUT_SCHEMAS['evidence.json']);
  assert.equal(
    contract.schema,
    OUTPUT_SCHEMAS['zone299-map-ui-broadcast-contract.json'],
  );
  assert.equal(
    requirements.schema,
    OUTPUT_SCHEMAS['implementation-requirements.json'],
  );
  assert.equal(fixtures.schema, OUTPUT_SCHEMAS['fixtures.json']);
  assert.equal(webGap.schema, OUTPUT_SCHEMAS['web-gap.json']);
  assert.equal(residuals.schema, OUTPUT_SCHEMAS['open-residuals.json']);
  assert.equal(manifest.schema, OUTPUT_SCHEMAS['manifest.json']);
  for (const document of [
    evidence,
    contract,
    requirements,
    fixtures,
    webGap,
  ]) {
    assert.equal(document.staticOnly, true);
    assert.equal(document.runtimeClaim, false);
  }
  assert.equal(evidence.originalParityClaimed, false);
  assert.equal(contract.originalParityClaimed, false);
  assert.equal(residuals.staticOnly, true);
  assert.equal(residuals.runtimeClaim, false);

  assert.equal(baselineArtifacts.assertions.length, 258);
  assert.equal(baselineArtifacts.assertions.every((entry) => entry.pass), true);
  assert.equal(baselineArtifacts.assertions.at(-1).id, 'manifest.selfExcluded');
  assert.deepEqual(evidence.assertionSummary, {
    preManifestAssertions: 257,
    postManifestSelfExclusionAssertions: 1,
    totalAssertions: 258,
    pendingAfterManifest: ['manifest.selfExcluded'],
  });
  assert.equal(evidence.assertions.length, 257);
  assert.equal(manifest.totals.assertions, 258);
  assert.deepEqual(manifest.totals, {
    inputPins: 13,
    codeRegions: 25,
    rawAnchors: 46,
    callAnchors: 29,
    stringAnchors: 13,
    decodedAssets: 8,
    assertions: 258,
    implementationRequirements: 12,
    webGaps: 8,
    openResiduals: 9,
  });
  assert.equal(requirements.requirements.length, 12);
  assert.equal(webGap.gaps.length, 8);
  assert.equal(residuals.residuals.length, 9);
  assert.equal(contract.routeContract.region299.warning.includes(
    'Do not mechanically rename',
  ), true);

  assert.equal(manifest.manifestIncludesSelf, false);
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...CONTENT_OUTPUT_NAMES].sort(),
  );
  assert.equal(manifest.files['manifest.json'], undefined);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.deepEqual(
      {
        schema: manifest.files[name].schema,
        bytes: manifest.files[name].bytes,
        lines: manifest.files[name].lines,
        sha256: manifest.files[name].sha256,
      },
      {
        schema: OUTPUT_SCHEMAS[name],
        ...baselineHashes[name],
      },
    );
  }
  assert.equal(
    baselineHashes['manifest.json'].sha256,
    sha256(
      baselineArtifacts.expectedBuffers.get('manifest.json'),
    ),
  );
  assert.equal(
    baselineArtifacts.expectedTexts.get('evidence.json').includes(
      baselineHashes['manifest.json'].sha256,
    ),
    false,
  );

  const readback = verifyExpectedOutputs(
    baselineDirectory,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(readback.checked, 8);
  assert.equal(readback.matched, 8);
  assert.equal(readback.entries.length, 8);
  assert.equal(fs.existsSync(DEFAULT_OUTPUT_DIRECTORY), true);
  assert.deepEqual(outputHashes(DEFAULT_OUTPUT_DIRECTORY), baselineHashes);
  const repositoryReadback = verifyExpectedOutputs(
    DEFAULT_OUTPUT_DIRECTORY,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(repositoryReadback.checked, 8);
  assert.equal(repositoryReadback.matched, 8);

  const reportBuffer = baselineArtifacts.expectedBuffers.get('report.md');
  assert.equal(fs.readFileSync(reportPath).equals(reportBuffer), true);
  assert.equal(
    fs.readFileSync(path.join(DEFAULT_OUTPUT_DIRECTORY, 'report.md'))
      .equals(reportBuffer),
    true,
  );
  const reportIdentity = verifyReportCopy(reportPath, reportBuffer);
  assert.equal(reportIdentity.sha256, baselineHashes['report.md'].sha256);
  const report = reportBuffer.toString('utf8');
  assert.match(report, /Zone 299「辽野之国」/u);
  assert.match(report, /\/map-es\.png/u);
  assert.match(report, /进入%s地区。/u);
  assert.match(report, /Direction\.png/u);
  assert.match(report, /0xff8cfa3b/u);
  assert.match(report, /258 条全部通过/u);
  assert.match(report, /E207-R09/u);
  assert.match(report, /staticOnly=true/u);
  assert.match(report, /runtimeClaim=false/u);
  assert.doesNotMatch(report, /originalParityClaimed=true/u);
  for (const [name, buffer] of baselineArtifacts.expectedBuffers) {
    assert.doesNotThrow(() => assertNoSecretPatterns(
      buffer.toString('utf8'),
      name,
    ));
  }
});

test('drift, unsafe output shapes, atomic writes and CLI readback fail closed', () => {
  const stable = path.join(temporaryRoot, 'double-write');
  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);

  const extra = copyBaseline('extra');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assert.throws(
    () => verifyExpectedOutputs(
      extra,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    /output-shape-violation/u,
  );
  assert.throws(
    () => writeArtifactsAtomically(extra, baselineArtifacts),
    /output-shape-violation/u,
  );
  assert.deepEqual(workspaceSiblingNoise(extra), []);

  const missing = copyBaseline('missing');
  fs.rmSync(path.join(missing, 'manifest.json'));
  assert.throws(
    () => verifyExpectedOutputs(
      missing,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    /readback-incomplete/u,
  );

  const tampered = copyBaseline('tampered');
  fs.appendFileSync(path.join(tampered, 'report.md'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tampered,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    /output-content-mismatch/u,
  );

  const nonRegular = copyBaseline('non-regular');
  fs.rmSync(path.join(nonRegular, 'web-gap.json'));
  fs.mkdirSync(path.join(nonRegular, 'web-gap.json'));
  assert.throws(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(nonRegular)),
    /output-shape-violation/u,
  );
  assert.throws(
    () => verifyExpectedOutputs(
      nonRegular,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    /output-shape-violation/u,
  );

  const absent = path.join(temporaryRoot, 'absent');
  assert.equal(inspectOutputDirectory(absent).exists, false);
  assert.throws(
    () => verifyExpectedOutputs(
      absent,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    /readback-incomplete/u,
  );
  const fileInsteadOfDirectory = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(fileInsteadOfDirectory, 'x');
  assert.throws(
    () => inspectOutputDirectory(fileInsteadOfDirectory),
    /output-directory-invalid/u,
  );

  const driftRoot = path.join(temporaryRoot, 'drift-root');
  const firstPinPath = path.join(
    driftRoot,
    ...REPO_INPUT_PINS[0].path.split('/'),
  );
  fs.mkdirSync(path.dirname(firstPinPath), { recursive: true });
  fs.writeFileSync(firstPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles(driftRoot),
    /input-pin-mismatch/u,
  );

  const reportFile = path.join(temporaryRoot, 'atomic-report.md');
  const reportBuffer = baselineArtifacts.expectedBuffers.get('report.md');
  writeReportAtomically(reportFile, reportBuffer);
  writeReportAtomically(reportFile, reportBuffer);
  assert.equal(fs.readFileSync(reportFile).equals(reportBuffer), true);
  assert.deepEqual(reportSiblingNoise(reportFile), []);
  assert.equal(
    verifyReportCopy(reportFile, reportBuffer).sha256,
    baselineHashes['report.md'].sha256,
  );
  fs.appendFileSync(reportFile, 'drift');
  assert.throws(
    () => verifyReportCopy(reportFile, reportBuffer),
    /report-mismatch/u,
  );
  fs.rmSync(reportFile);
  assert.throws(
    () => verifyReportCopy(reportFile, reportBuffer),
    /report-missing/u,
  );

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const cliReport = path.join(temporaryRoot, 'cli-report', 'report.md');
  const writeRun = runCli(['--write'], cliOutput, cliReport);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.evidenceId, 'E207');
  assert.equal(writeJson.round, 199);
  assert.equal(writeJson.assertions.total, 258);
  assert.equal(writeJson.assertions.passed, 258);
  assert.equal(writeJson.assertions.failed, 0);
  assert.equal(writeJson.readback.checked, 8);
  assert.equal(writeJson.readback.matched, 8);
  assert.equal(writeJson.readback.manifestSelfExcluded, true);
  assert.equal(writeJson.report.path, REPORT_RELATIVE_PATH);
  assert.equal(writeJson.report.externalCopyVerified, true);
  assert.equal(writeJson.manifest.sha256, baselineHashes['manifest.json'].sha256);
  assert.deepEqual(writeJson.totals, {
    inputPins: 13,
    codeRegions: 25,
    rawAnchors: 46,
    callAnchors: 29,
    stringAnchors: 13,
    decodedAssets: 8,
    assertions: 258,
    implementationRequirements: 12,
    webGaps: 8,
    openResiduals: 9,
  });
  assert.equal(fs.readFileSync(cliReport).equals(reportBuffer), true);

  const readbackRun = runCli([], cliOutput, cliReport);
  assert.equal(readbackRun.status, 0, readbackRun.stderr);
  const readbackJson = JSON.parse(readbackRun.stdout);
  assert.equal(readbackJson.mode, 'readback');
  assert.equal(readbackJson.assertions.total, 258);
  assert.equal(readbackJson.readback.checked, 8);
  assert.equal(readbackJson.readback.matched, 8);
  assert.equal(readbackJson.manifest.sha256, writeJson.manifest.sha256);

  fs.appendFileSync(cliReport, 'drift');
  const reportDriftRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(reportDriftRun.status, 1);
  assert.match(reportDriftRun.stderr, /report-mismatch/u);
  fs.writeFileSync(cliReport, reportBuffer);

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafeRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(unsafeRun.status, 1);
  assert.match(unsafeRun.stderr, /output-shape-violation/u);

  const invalidRun = runCli(['--help'], cliOutput, cliReport);
  assert.equal(invalidRun.status, 1);
  assert.match(invalidRun.stderr, /unsupported-arguments/u);
});
