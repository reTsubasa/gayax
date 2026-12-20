import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ASSERTION_IDS,
  CHILD_ZONE_IDS,
  CLIENT_IMAGE_BASE,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  DEFAULT_SERVER_BINARY,
  E205Error,
  E205_ERROR_CODES,
  EXPECTED_CENSUS,
  EXPECTED_CHILD_SPECS,
  EXPECTED_CLIENT_DATA_ANCHORS,
  EXPECTED_CLIENT_FUNCTION_SPANS,
  EXPECTED_CLIENT_INSTRUCTION_ANCHORS,
  EXPECTED_SAMPLE_POINTS,
  EXPECTED_SERVER_DATA_ANCHORS,
  EXPECTED_SERVER_FUNCTION_SPANS,
  EXPECTED_SERVER_INSTRUCTION_ANCHORS,
  EXPECTED_TABLE_SCHEMAS,
  GENERATED_AT,
  ISSUE_MAPPING_STATUS,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PARENT_BOUNDS,
  PARENT_GRID,
  PARENT_ZONE_ID,
  READONLY_BOUNDARY,
  REPO_INPUT_PINS,
  REPORT_RELATIVE_PATH,
  ROUND,
  SAMPLE_SPECS,
  SCHEMA_VERSION,
  SERVER_BINARY_PIN,
  SERVER_IMAGE_BASE,
  SPAWN_TYPE_NAMES,
  TILE_WORLD_SIZE,
  analyzeClientBinary,
  analyzeServerBinary,
  applyRelocateSpawnOnTinfo,
  artifactIdentity,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  canonicalize,
  classifyTinfoByte,
  clientWirePosition,
  evaluateMobSpawnGrounding,
  evaluateObjectSpawnGrounding,
  hex,
  inspectOutputDirectory,
  isBlockingSpawnFlags,
  lineCount,
  rejectUnsafeOutputShape,
  round,
  sampleParentTerrain,
  sha256,
  stableJson,
  verifyExpectedOutputs,
  verifyObsidianReport,
  verifyPinnedFiles,
  writeArtifactsAtomically,
  writeObsidianReportAtomically,
} from '../scripts/verify-e205-zone299-spawn-grounding.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e205-zone299-spawn-grounding.mjs',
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
    entry.startsWith('.gayax-e205-stage-')
    || entry.startsWith(`${baseName}.gayax-e205-backup-`)
  ));
}

function repositoryPinPath(id) {
  const pin = REPO_INPUT_PINS.find((row) => row.id === id);
  assert.ok(pin, `missing repository pin ${id}`);
  return path.join(repoRoot, ...pin.path.split('/'));
}

function runCli(argumentsList, outputDirectory, customReportPath) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E205_OUTPUT_DIR: outputDirectory,
      GAYAX_E205_REPORT_PATH: customReportPath,
    },
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
}

function sampleById(evidence, id) {
  const sample = evidence.samples.find((row) => row.sampleId === id);
  assert.ok(sample, `missing sample ${id}`);
  return sample;
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e205-test-'));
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
    || !path.basename(resolvedRoot).startsWith('gayax-e205-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E205 metadata, schemas, readonly boundary and pure helpers stay deterministic', () => {
  assert.equal(
    sha256('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(hex(Buffer.from([0, 15, 128, 255])), '000f80ff');
  assert.equal(lineCount(''), 0);
  assert.equal(lineCount('one\ntwo\n'), 2);
  assert.equal(lineCount('one\r\ntwo'), 2);
  assert.deepEqual(canonicalize({ z: 1, a: [{ y: 2, x: 3 }] }), {
    a: [{ x: 3, y: 2 }],
    z: 1,
  });
  assert.equal(stableJson({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');
  assert.equal(round(1.23456789, 6), 1.234568);
  assert.equal(round(-0.0000004, 6), -0);
  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /model-invariant: .*secret-like pattern/u,
  );
  assert.equal(new E205Error('C', 'message').name, 'E205Error');
  assert.throws(
    () => {
      throw new E205Error('code', 'message');
    },
    /code: message/u,
  );

  assert.equal(ROUND.evidenceId, 'E205');
  assert.equal(ROUND.round, 197);
  assert.equal(ROUND.issue, 201);
  assert.deepEqual(ROUND.parentEvidenceIds, ['E199', 'E201', 'E202', 'E203']);
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-02');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(ROUND.issueMappingStatus, ISSUE_MAPPING_STATUS);
  assert.equal(
    ROUND.status,
    'static-zone299-spawn-grounding-semantics-runtime-open',
  );
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY.endsWith(
      'reverse-e205-zone299-spawn-grounding',
    ),
    true,
  );
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e205-zone299-spawn-grounding',
  );
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-197-RR-06-RR-07-RR-02-E205-'
      + 'Zone299出生Z与落地语义静态合同.md',
  );
  assert.equal(PARENT_ZONE_ID, 299);
  assert.deepEqual(CHILD_ZONE_IDS, [200, 201, 202, 203, 204]);
  assert.deepEqual(PARENT_BOUNDS, {
    minX: -4000,
    minY: 1000,
    maxX: 16000,
    maxY: 13000,
    width: 20000,
    height: 12000,
  });
  assert.equal(TILE_WORLD_SIZE, 7.8125);
  assert.deepEqual(PARENT_GRID, {
    heightColumns: 2561,
    heightRows: 1537,
    heightLastRow: 1536,
    tinfoColumns: 2560,
    tinfoRows: 1536,
    tinfoLastRow: 1535,
    cells: 2560 * 1536,
  });
  assert.equal(CLIENT_IMAGE_BASE, 0x00400000);
  assert.equal(SERVER_IMAGE_BASE, 0x08048000);
  assert.equal(REPO_INPUT_PINS.length, 8);
  assert.equal(SERVER_BINARY_PIN.id, 'zoned-server-binary');
  assert.equal(EXPECTED_CHILD_SPECS.length, 5);
  assert.equal(Object.keys(SPAWN_TYPE_NAMES).length, 10);
  assert.equal(SAMPLE_SPECS.length, 6);

  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'spawn-grounding-contract.json',
    'implementation-contract.json',
    'report.md',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, OUTPUT_NAMES.slice(0, 4));
  assert.deepEqual(Object.keys(OUTPUT_SCHEMAS), OUTPUT_NAMES);
  assert.deepEqual(OUTPUT_SCHEMAS, {
    'evidence.json': 'gayax.e205.evidence.v1',
    'spawn-grounding-contract.json':
      'gayax.e205.spawn-grounding-contract.v1',
    'implementation-contract.json':
      'gayax.e205.implementation-contract.v1',
    'report.md': 'text/markdown',
    'manifest.json': 'gayax.e205.manifest.v1',
  });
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
  assert.equal(E205_ERROR_CODES.MODEL_INVARIANT, 'model-invariant');
  assert.equal(E205_ERROR_CODES.INPUT_PIN_MISMATCH, 'input-pin-mismatch');
  assert.equal(E205_ERROR_CODES.REPORT_MISMATCH, 'report-mismatch');
});

test('nine pinned inputs and client PE spans, constants and anchors stay byte-exact', () => {
  const pins = verifyPinnedFiles(repoRoot);
  assert.equal(pins.length, 9);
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
  assert.equal(byId['spawngroup-myd'].bytes, 1475174);
  assert.equal(byId['objectspawn-myd'].bytes, 40426);
  assert.equal(byId['height299-raw'].bytes, 7872514);
  assert.equal(byId['tinfo299-raw'].bytes, 3932160);
  assert.equal(byId['e201-travel-objects-water'].bytes, 656733);
  assert.equal(byId['zoned-server-binary'].bytes, 3380823);
  assert.equal(
    byId['zoned-server-binary'].sha256,
    '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
  );
  assert.equal(REPO_INPUT_PINS.every((pin) => byId[pin.id].bytes === pin.bytes),
    true);
  assert.deepEqual(
    [
      SERVER_BINARY_PIN.bytes,
      SERVER_BINARY_PIN.lines,
      SERVER_BINARY_PIN.sha256,
    ],
    [
      byId['zoned-server-binary'].bytes,
      byId['zoned-server-binary'].lines,
      byId['zoned-server-binary'].sha256,
    ],
  );

  const client = analyzeClientBinary(
    fs.readFileSync(repositoryPinPath('client-binary')),
  );
  assert.equal(client.format, 'PE32/i386');
  assert.equal(client.imageBase, CLIENT_IMAGE_BASE);
  assert.equal(client.sections.length, 5);
  assert.equal(client.spans.length, 4);
  assert.equal(client.spans.every((span) => span.matched), true);
  assert.deepEqual(
    client.spans.map((span) => [
      span.id,
      span.name,
      span.startVa,
      span.bytes,
      span.endExclusiveVa,
    ]),
    EXPECTED_CLIENT_FUNCTION_SPANS.map((span) => [
      span.id,
      span.name,
      span.startVa,
      span.bytes,
      span.startVa + span.bytes,
    ]),
  );
  assert.deepEqual(
    client.spans.map((span) => [
      span.name,
      span.bytes,
      span.actualSha256,
    ]),
    [
      [
        'FUN_00446ec0',
        2512,
        '1b12baa20ca5eba21fe0f900b900515c71a520f6be530c1e1e55daae34230723',
      ],
      [
        'FUN_00408ed0',
        2608,
        '4a4f810d7cd1f2c693603ada92e1320ff06c773bb9c29527588bd375fa910972',
      ],
      [
        'FUN_0040b530',
        336,
        '24f1870ece4c53d64d00f8faddb13cea4de3bd850b6e072ec227536fe4b7a713',
      ],
      [
        'FUN_0040bef0',
        2560,
        '3179f0a50aa9717aba56ca2fc528f457f1c03fdeeb82ce895955543dadf9d4f4',
      ],
    ],
  );
  assert.equal(client.dataAnchors.length, 1);
  assert.deepEqual(client.dataAnchors[0], {
    id: 'client-position-scale-20',
    va: '0x0066ea40',
    bytes: 4,
    bytesHex: '0000a041',
    matched: true,
    float32: 20,
    expectedFloat32: 20,
    float32Matched: true,
  });
  assert.equal(client.dataAnchors.length, EXPECTED_CLIENT_DATA_ANCHORS.length);
  assert.equal(client.anchors.length, 17);
  assert.equal(client.anchors.length, EXPECTED_CLIENT_INSTRUCTION_ANCHORS.length);
  assert.equal(client.anchors.every((anchor) => anchor.matched), true);
  assert.deepEqual(
    client.anchors.map((anchor) => [anchor.id, anchor.va, anchor.bytesHex]),
    EXPECTED_CLIENT_INSTRUCTION_ANCHORS.map((anchor) => [
      anchor.id,
      `0x${anchor.va.toString(16).padStart(8, '0')}`,
      anchor.bytesHex,
    ]),
  );
  assert.throws(
    () => analyzeClientBinary(Buffer.from('MZ')),
    /binary-structure-invalid: client binary is truncated/u,
  );
  assert.throws(
    () => analyzeClientBinary(Buffer.alloc(0x200, 0)),
    /binary-structure-invalid: MZ signature missing/u,
  );
});

test('thirteen server ELF spans, seven constants and thirty-six anchors stay byte-exact', () => {
  const server = analyzeServerBinary(
    fs.readFileSync(DEFAULT_SERVER_BINARY),
  );
  assert.equal(server.format, 'ELF32/i386');
  assert.equal(server.imageBase, SERVER_IMAGE_BASE);
  assert.equal(server.sectionCount, 29);
  assert.equal(server.spans.length, 13);
  assert.equal(server.spans.length, EXPECTED_SERVER_FUNCTION_SPANS.length);
  assert.equal(server.spans.every((span) => span.matched), true);
  assert.deepEqual(
    server.spans.map((span) => [
      span.id,
      span.name,
      span.startVa,
      span.bytes,
      span.endExclusiveVa,
    ]),
    EXPECTED_SERVER_FUNCTION_SPANS.map((span) => [
      span.id,
      span.name,
      span.startVa,
      span.bytes,
      span.startVa + span.bytes,
    ]),
  );
  assert.deepEqual(
    server.spans.map((span) => [span.name, span.bytes]),
    [
      ['read_spawngroup_table', 1502],
      ['make_spawn_npc', 1316],
      ['make_spawn_object', 575],
      ['make_npc', 5040],
      ['send_zone_spawn_single', 2449],
      ['DoZoneSpawn98', 144],
      ['progress_path_traversal', 503],
      ['get_zPos_on_path', 1664],
      ['get_zPos_on_map_position', 524],
      ['relocate_spawn_on_tinfo', 284],
      ['is_blocking_spawn', 52],
      ['is_spawn_in_water', 256],
      ['is_point_in_water', 252],
    ],
  );
  assert.equal(server.dataAnchors.length, 7);
  assert.equal(server.dataAnchors.length, EXPECTED_SERVER_DATA_ANCHORS.length);
  assert.equal(
    server.dataAnchors.every(
      (anchor) => anchor.matched && anchor.float32Matched,
    ),
    true,
  );
  assert.deepEqual(
    server.dataAnchors.map((anchor) => [
      anchor.id,
      anchor.va,
      anchor.bytesHex,
      anchor.float32,
    ]),
    [
      ['height-offset-10000', '0x08159b00', '00401c46', 10000],
      ['height-divisor-axis-scale', '0x08159b04', '0000a041', 20],
      ['tile-center-3-90625', '0x08159c9c', '00007a40', 3.90625],
      ['tile-round-0-5', '0x08159ca0', '0000003f', 0.5],
      ['grid-origin-min-x', '0x08167a20', '00409cc5', -5000],
      ['grid-origin-max-x', '0x08167a24', '00409c45', 5000],
      ['grid-origin-offset', '0x08167a30', '00401c46', 10000],
    ],
  );
  assert.equal(server.anchors.length, 36);
  assert.equal(
    server.anchors.length,
    EXPECTED_SERVER_INSTRUCTION_ANCHORS.length,
  );
  assert.equal(server.anchors.every((anchor) => anchor.matched), true);
  assert.deepEqual(
    server.anchors.map((anchor) => [anchor.id, anchor.va, anchor.bytesHex]),
    EXPECTED_SERVER_INSTRUCTION_ANCHORS.map((anchor) => [
      anchor.id,
      `0x${anchor.va.toString(16).padStart(8, '0')}`,
      anchor.bytesHex,
    ]),
  );
  assert.throws(
    () => analyzeServerBinary(Buffer.alloc(0x200, 0)),
    /binary-structure-invalid: ELF signature missing/u,
  );
  assert.throws(
    () => analyzeServerBinary(Buffer.from([0x7f, 0x45, 0x4c, 0x46])),
    /binary-structure-invalid: server binary is truncated/u,
  );
});

test('raw table schemas, Zone 299 census, six samples and E201 joins stay exact', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  assert.equal(evidence.tables.schemas.SpawnGroup.recordLength, 46);
  assert.equal(evidence.tables.schemas.SpawnGroup.rowCount, 32069);
  assert.equal(evidence.tables.schemas.SpawnGroup.physicalRowCount, 32069);
  assert.equal(evidence.tables.schemas.SpawnGroup.columns.length, 14);
  assert.deepEqual(
    evidence.tables.schemas.SpawnGroup.columns.map((column) => [
      column.name,
      column.type,
      column.dataOffset,
      column.recordWidth,
      column.recordPosition,
    ]),
    EXPECTED_TABLE_SCHEMAS.SpawnGroup.columns,
  );
  assert.deepEqual(
    evidence.tables.schemas.SpawnGroup.columns[8].intervalLabels,
    Object.values(SPAWN_TYPE_NAMES),
  );
  assert.equal(evidence.tables.schemas.ObjectSpawn.recordLength, 17);
  assert.equal(evidence.tables.schemas.ObjectSpawn.rowCount, 2378);
  assert.equal(evidence.tables.schemas.ObjectSpawn.physicalRowCount, 2378);
  assert.equal(evidence.tables.schemas.ObjectSpawn.columns.length, 4);
  assert.deepEqual(
    evidence.tables.schemas.ObjectSpawn.columns.map((column) => [
      column.name,
      column.type,
      column.dataOffset,
      column.recordWidth,
      column.recordPosition,
    ]),
    EXPECTED_TABLE_SCHEMAS.ObjectSpawn.columns,
  );
  assert.deepEqual(evidence.tables.census, EXPECTED_CENSUS);
  assert.deepEqual(
    evidence.tables.zone299DoorObjectSpawns,
    [
      {
        objectSpawnId: 29933580,
        spawnGroupId: 2993358,
        objectId: 204002,
        castleId: 0,
      },
      {
        objectSpawnId: 29933570,
        spawnGroupId: 2993357,
        objectId: 204001,
        castleId: 0,
      },
      {
        objectSpawnId: 29933180,
        spawnGroupId: 2993318,
        objectId: 204000,
        castleId: 0,
      },
    ],
  );

  assert.equal(evidence.samples.length, 6);
  sortById(evidence.samples);
  for (const spec of SAMPLE_SPECS) {
    const sample = sampleById(evidence, spec.id);
    assert.equal(sample.kind, spec.kind);
    assert.equal(sample.spawnGroupId, spec.id);
    assert.equal(sample.spawnGroup.zoneId, 299);
    for (const field of ['x', 'y', 'z', 'radius']) {
      assert.equal(sample.spawnGroup[field], spec.expectedGroup[field]);
    }
    if (spec.kind === 'object-spawn') {
      assert.equal(sample.objectSpawn.objectSpawnId, spec.objectSpawnId);
      assert.equal(sample.objectSpawn.spawnGroupId, spec.id);
      assert.equal(sample.objectSpawn.objectId, spec.objectId);
      assert.equal(sample.objectSpawn.castleId, 0);
      assert.equal(sample.objectId, spec.objectId);
      assert.equal(sample.objectModel, spec.objectModel);
      assert.equal(sample.objectName, spec.objectName);
      assert.equal(sample.spawnGroup.heading, spec.heading);
    } else {
      assert.equal(sample.objectSpawn, null);
      assert.equal(sample.objectSpawnId, null);
      assert.equal(sample.objectId, null);
    }
  }
  assert.deepEqual(
    evidence.sampleSummary.map((row) => [
      row.sampleId,
      row.kind,
      row.childZoneId,
      row.storedZ,
      row.radius,
      row.tinfoByte,
      row.finalXyKnownStatically,
    ]),
    [
      [2991921, 'spawn-group', 202, -110.4530029296875, 150, 255, false],
      [2993594, 'spawn-group', 204, -126.375, 0, 16, true],
      [2990000, 'spawn-group', 200, 158.48899841308594, 100, 0, false],
      [2993318, 'object-spawn', 204, 0, 60, 0, true],
      [2993357, 'object-spawn', 204, 0, 50, 0, true],
      [2993358, 'object-spawn', 204, 0, 50, 0, true],
    ],
  );
  assert.deepEqual(
    evidence.sampleSummary.slice(0, 3).map((row) => [
      row.storedZ,
      row.terrainZAtStoredCenter,
      row.deltaTerrainMinusTableZ,
    ]),
    [
      [-110.4530029296875, 311.7260632, 422.17906613],
      [-126.375, -253.9, -127.525],
      [158.48899841308594, 158.488539084, -0.000459329],
    ],
  );
  assert.equal(sampleById(evidence, 2991921).model.branchIfObjectPath, null);
  assert.equal(
    sampleById(evidence, 2991921).model.branchIfFinalXyEqualsStoredCenter,
    'radius-positive-land-sample-terrain-z',
  );
  assert.match(
    sampleById(evidence, 2991921).model.finalXyResidual,
    /RNG and exact final XY/u,
  );
  assert.equal(
    sampleById(evidence, 2993594).model.branchIfFinalXyEqualsStoredCenter,
    'radius-zero-preserve-table-z',
  );
  assert.equal(
    sampleById(evidence, 2993594).model.zIfFinalXyEqualsStoredCenter,
    -126.375,
  );
  assert.equal(
    sampleById(evidence, 2990000).model.branchIfFinalXyEqualsStoredCenter,
    'radius-positive-land-sample-terrain-z',
  );
  for (const id of [2993318, 2993357, 2993358]) {
    const sample = sampleById(evidence, id);
    assert.equal(sample.model.branchIfObjectPath, 'object-path-preserve-table-z');
    assert.equal(sample.model.pathPreservesStoredZ, true);
    assert.equal(sample.model.zIfFinalXyEqualsStoredCenter, 0);
  }

  const cross = evidence.crossEvidence;
  assert.equal(cross.evidenceId, 'E201');
  assert.equal(cross.round, 193);
  assert.equal(cross.schema, 'gayax.zone-scene-authority.v1');
  assert.equal(cross.sourcePath,
    'gayax-web/output/reverse-e201-zone299-scene-authority/'
      + 'travel-objects-water.json');
  assert.equal(
    Object.values(cross.rawJoinChecks).every((check) => check.matched),
    true,
  );
  assert.equal(cross.rawJoinChecks.spawnGroupCount.raw, 3865);
  assert.equal(cross.rawJoinChecks.objectSpawnCount.raw, 390);
  assert.deepEqual(cross.rawJoinChecks.objectSpawnGroupTypeCounts.raw, {
    SPAWN_NPC: 3,
    SPAWN_OBJECT: 387,
  });
  assert.equal(cross.doors.matched, true);
  assert.equal(cross.doors.raw.length, 3);
  assert.equal(cross.doors.e201.length, 3);
  assert.deepEqual(
    cross.doors.e201.map((door) => [
      door.objectSpawnId,
      door.objectId,
      door.x,
      door.y,
      door.z,
      door.name,
    ]),
    [
      [29933180, 204000, 3848.929931640625, 3402, 0, '人类'],
      [29933570, 204001, 5778.75, 4427.81982421875, 0, '其他国家5'],
      [29933580, 204002, 5804.7001953125, 4387.31005859375, 0, '人类'],
    ],
  );
  assert.deepEqual(cross.diagnosticSamples, {
    embeddedTop: {
      groupId: 2991921,
      matched: true,
      tableZ: -110.453,
      terrainZ: 311.7261,
    },
    floatingTop: {
      groupId: 2993594,
      matched: true,
      tableZ: -126.375,
      terrainZ: -253.9,
    },
  });
});

test('parent terrain sampling reproduces all six fixtures and rejects invalid coordinates', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const height = fs.readFileSync(repositoryPinPath('height299-raw'));
  const tinfo = fs.readFileSync(repositoryPinPath('tinfo299-raw'));
  assert.equal(height.length, PARENT_GRID.heightColumns
    * PARENT_GRID.heightRows * 2);
  assert.equal(tinfo.length, PARENT_GRID.tinfoColumns
    * PARENT_GRID.tinfoRows);

  for (const sample of evidence.samples) {
    const expected = EXPECTED_SAMPLE_POINTS[sample.sampleId];
    const terrain = sampleParentTerrain(
      height,
      tinfo,
      sample.spawnGroup.x,
      sample.spawnGroup.y,
    );
    assert.equal(terrain.childZoneId, expected.childZoneId);
    assert.equal(
      terrain.parentLocal.x,
      sample.spawnGroup.x - PARENT_BOUNDS.minX,
    );
    assert.equal(
      terrain.parentLocal.y,
      sample.spawnGroup.y - PARENT_BOUNDS.minY,
    );
    const childSpec = EXPECTED_CHILD_SPECS.find(
      (row) => row.zoneId === expected.childZoneId,
    );
    assert.equal(
      terrain.childLocal.x,
      terrain.parentLocal.x - childSpec.localRect.x,
    );
    assert.equal(
      terrain.childLocal.y,
      terrain.parentLocal.y - childSpec.localRect.y,
    );
    assert.ok(Math.abs(terrain.grid.x - expected.gridX) < 1e-12);
    assert.ok(Math.abs(terrain.grid.y - expected.gridY) < 1e-12);
    assert.deepEqual(terrain.corners, expected.corners);
    assert.ok(
      Math.abs(terrain.interpolatedRaw - expected.interpolatedRaw) < 1e-9,
    );
    assert.ok(Math.abs(terrain.terrainZ - expected.terrainZ) < 1e-10);
    assert.ok(
      Math.abs(
        terrain.terrainZ - sample.spawnGroup.z
          - expected.deltaTerrainMinusTableZ,
      ) < 1e-7,
    );
    assert.deepEqual(
      {
        tileX: terrain.tinfo.tileX,
        tileY: terrain.tinfo.tileY,
        offset: terrain.tinfo.offset,
        byte: terrain.tinfo.byte,
      },
      {
        tileX: expected.tileX,
        tileY: expected.tileY,
        offset: expected.tinfoOffset,
        byte: expected.tinfoByte,
      },
    );
    assert.equal(
      terrain.tinfo.offset,
      terrain.tinfo.rawRow * PARENT_GRID.tinfoColumns
        + terrain.tinfo.tileX,
    );
    assert.equal(
      terrain.tinfo.rawRow,
      PARENT_GRID.tinfoLastRow - terrain.tinfo.tileY,
    );
    assert.equal(terrain.tinfo.byte, tinfo[terrain.tinfo.offset]);
  }

  assert.equal(PARENT_BOUNDS.width, PARENT_GRID.tinfoColumns * TILE_WORLD_SIZE);
  assert.equal(PARENT_BOUNDS.height, PARENT_GRID.tinfoRows * TILE_WORLD_SIZE);
  assert.equal(
    PARENT_GRID.heightColumns,
    PARENT_GRID.tinfoColumns + 1,
  );
  assert.equal(PARENT_GRID.heightRows, PARENT_GRID.tinfoRows + 1);
  assert.throws(
    () => sampleParentTerrain(Buffer.alloc(0), tinfo, 0, 2000),
    /model-invariant: height299\.raw length drifted/u,
  );
  assert.throws(
    () => sampleParentTerrain(height, Buffer.alloc(0), 0, 2000),
    /model-invariant: tinfo299\.raw length drifted/u,
  );
  assert.throws(
    () => sampleParentTerrain(height, tinfo, -4001, 2000),
    /model-invariant: point .* is outside parent bounds/u,
  );
  assert.throws(
    () => sampleParentTerrain(height, tinfo, 2000, 2000),
    /model-invariant: point .* is outside child rects/u,
  );
});

test('mob, object, wire, blocker and tinfo branch models preserve every boundary', () => {
  const failIfCalled = () => {
    throw new Error('callback must not be called on this branch');
  };
  assert.deepEqual(
    evaluateMobSpawnGrounding({
      storedZ: -126.375,
      roundedRadius: 0,
      hasHeightmap: true,
      finalXY: [1, 2],
      isPointInWater: failIfCalled,
      sampleTerrainZ: failIfCalled,
    }),
    {
      z: -126.375,
      branch: 'radius-zero-preserve-table-z',
      radiusPositive: false,
      heightmapTested: false,
      waterTested: false,
      terrainSampled: false,
      finalXY: null,
    },
  );
  assert.deepEqual(
    evaluateMobSpawnGrounding({
      storedZ: 44.5,
      roundedRadius: -1,
      hasHeightmap: false,
      finalXY: null,
    }),
    {
      z: 44.5,
      branch: 'radius-zero-preserve-table-z',
      radiusPositive: false,
      heightmapTested: false,
      waterTested: false,
      terrainSampled: false,
      finalXY: null,
    },
  );
  assert.deepEqual(
    evaluateMobSpawnGrounding({
      storedZ: 12,
      roundedRadius: 25,
      hasHeightmap: false,
      finalXY: [3, 4],
      isPointInWater: failIfCalled,
      sampleTerrainZ: failIfCalled,
    }),
    {
      z: 12,
      branch: 'radius-positive-no-heightmap-preserve-table-z',
      radiusPositive: true,
      heightmapTested: true,
      waterTested: false,
      terrainSampled: false,
      finalXY: [3, 4],
    },
  );
  assert.deepEqual(
    evaluateMobSpawnGrounding({
      storedZ: 12,
      roundedRadius: 25,
      hasHeightmap: true,
      finalXY: [5, 6],
      isPointInWater: (xy) => xy[0] === 5 && xy[1] === 6,
      sampleTerrainZ: failIfCalled,
    }),
    {
      z: 12,
      branch: 'radius-positive-water-preserve-table-z',
      radiusPositive: true,
      heightmapTested: true,
      waterTested: true,
      terrainSampled: false,
      finalXY: [5, 6],
    },
  );
  let sampledAt = null;
  assert.deepEqual(
    evaluateMobSpawnGrounding({
      storedZ: 12,
      roundedRadius: 25,
      hasHeightmap: true,
      finalXY: [7, 8],
      isPointInWater: () => false,
      sampleTerrainZ: (xy) => {
        sampledAt = [...xy];
        return 99.25;
      },
    }),
    {
      z: 99.25,
      branch: 'radius-positive-land-sample-terrain-z',
      radiusPositive: true,
      heightmapTested: true,
      waterTested: true,
      terrainSampled: true,
      finalXY: [7, 8],
    },
  );
  assert.deepEqual(sampledAt, [7, 8]);
  assert.deepEqual(evaluateObjectSpawnGrounding({ storedZ: 0 }), {
    z: 0,
    branch: 'object-path-preserve-table-z',
    radiusTested: false,
    heightmapTested: false,
    waterTested: false,
    terrainSampled: false,
  });
  assert.deepEqual(evaluateObjectSpawnGrounding({ storedZ: -7.5 }), {
    z: -7.5,
    branch: 'object-path-preserve-table-z',
    radiusTested: false,
    heightmapTested: false,
    waterTested: false,
    terrainSampled: false,
  });
  assert.throws(
    () => evaluateMobSpawnGrounding({
      storedZ: 0,
      roundedRadius: 1,
      hasHeightmap: true,
      finalXY: null,
    }),
    /model-invariant: radius-positive mob grounding requires finalXY/u,
  );
  assert.throws(
    () => evaluateMobSpawnGrounding({
      storedZ: Number.NaN,
      roundedRadius: 0,
      hasHeightmap: true,
    }),
    /model-invariant: storedZ and roundedRadius must be finite/u,
  );

  assert.deepEqual(clientWirePosition([1.25, -2.5, 0.5]), [25, -50, 10]);
  assert.deepEqual(clientWirePosition([0, -0, 1], 1), [0, -0, 1]);
  assert.throws(
    () => clientWirePosition([1, 2]),
    /model-invariant: client position requires three coordinates/u,
  );

  const blockingCases = new Map([
    [0, false],
    [1, false],
    [2, true],
    [3, true],
    [4, true],
    [5, true],
    [6, false],
    [7, false],
    [0x10002, true],
    [0x10000, false],
    [0xffff, false],
    [0xfffe, false],
  ]);
  for (const [flags, expected] of blockingCases) {
    assert.equal(isBlockingSpawnFlags(flags), expected, `flags=${flags}`);
  }
  assert.throws(
    () => isBlockingSpawnFlags('4'),
    /model-invariant: flagsWord must be an integer/u,
  );
  assert.deepEqual(applyRelocateSpawnOnTinfo({
    hasTinfo: true,
    spawnFlags: 4,
    blockerCount: 255,
  }), {
    increment: 1,
    blockerCountBefore: 255,
    blockerCountAfter: 0,
    branch: 'blocking-spawn-increment-runtime-tinfo-cell-plus-2',
  });
  assert.deepEqual(applyRelocateSpawnOnTinfo({
    hasTinfo: false,
    spawnFlags: 4,
    blockerCount: 7,
  }), {
    increment: 0,
    blockerCountBefore: 7,
    blockerCountAfter: 7,
    branch: 'no-tinfo-no-increment',
  });
  assert.deepEqual(applyRelocateSpawnOnTinfo({
    hasTinfo: true,
    spawnFlags: 6,
    blockerCount: 7,
  }), {
    increment: 0,
    blockerCountBefore: 7,
    blockerCountAfter: 7,
    branch: 'non-blocking-spawn-no-increment',
  });
  assert.throws(
    () => applyRelocateSpawnOnTinfo({
      hasTinfo: true,
      spawnFlags: 4,
      blockerCount: 256,
    }),
    /model-invariant: blockerCount must be a uint8/u,
  );

  assert.deepEqual(
    [0, 5, 7, 13, 128, 133, 255].map(classifyTinfoByte),
    [
      {
        byte: 0,
        lowThreeBits: 0,
        isWater: false,
        isForbidden: false,
      },
      {
        byte: 5,
        lowThreeBits: 5,
        isWater: true,
        isForbidden: false,
      },
      {
        byte: 7,
        lowThreeBits: 7,
        isWater: false,
        isForbidden: false,
      },
      {
        byte: 13,
        lowThreeBits: 5,
        isWater: true,
        isForbidden: false,
      },
      {
        byte: 128,
        lowThreeBits: 0,
        isWater: false,
        isForbidden: true,
      },
      {
        byte: 133,
        lowThreeBits: 5,
        isWater: true,
        isForbidden: true,
      },
      {
        byte: 255,
        lowThreeBits: 7,
        isWater: false,
        isForbidden: true,
      },
    ],
  );
  assert.throws(
    () => classifyTinfoByte(256),
    /model-invariant: tinfo byte must be a uint8/u,
  );
});

test('evidence, grounding contract, implementation contract, manifest and reports stay synchronized', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const contract = baselineArtifacts.documents['spawn-grounding-contract.json'];
  const implementation =
    baselineArtifacts.documents['implementation-contract.json'];
  const manifest = baselineArtifacts.documents['manifest.json'];
  const expectedAssertions = {
    total: 18,
    passed: 18,
    failed: 0,
    ids: ASSERTION_IDS,
  };
  const expectedTotals = {
    inputPins: 9,
    clientFunctionSpans: 4,
    clientInstructionAnchors: 17,
    serverFunctionSpans: 13,
    serverInstructionAnchors: 36,
    samples: 6,
    objectSpawnSamples: 3,
    openResiduals: 6,
    assertions: 18,
  };

  assert.equal(evidence.schema, 'gayax.e205.evidence.v1');
  assert.equal(contract.schema, 'gayax.e205.spawn-grounding-contract.v1');
  assert.equal(implementation.schema,
    'gayax.e205.implementation-contract.v1');
  assert.equal(manifest.schema, 'gayax.e205.manifest.v1');
  for (const document of [evidence, contract, implementation, manifest]) {
    assert.equal(document.evidenceId, 'E205');
    assert.equal(document.round, 197);
    assert.equal(document.issue, 201);
    assert.equal(document.date, '2026-12-20');
    assert.equal(document.routeKey, 'RR-06+RR-07+RR-02');
    assert.equal(document.staticOnly, true);
    assert.equal(document.runtimeClaim, false);
    assert.equal(document.originalParityClaimed, false);
  }
  assert.equal(evidence.schemaVersion, 1);
  assert.equal(evidence.artifact, 'evidence');
  assert.equal(evidence.evidenceGrade,
    'A-static-binary-db-grid; C-runtime-open');
  assert.deepEqual(evidence.readonlyBoundary, READONLY_BOUNDARY);
  assert.equal(evidence.inputPinCount, 9);
  assert.equal(evidence.inputPins.length, 9);
  assert.equal(evidence.totals.assertions, 18);
  assert.deepEqual(
    {
      total: evidence.assertions.total,
      passed: evidence.assertions.passed,
      failed: evidence.assertions.failed,
      ids: evidence.assertions.ids,
    },
    expectedAssertions,
  );
  assert.equal(evidence.openBoundary.length, 6);

  assert.deepEqual(contract.coordinateContract.parentWorldBounds, PARENT_BOUNDS);
  assert.equal(contract.coordinateContract.tileWorldSize, TILE_WORLD_SIZE);
  assert.equal(contract.coordinateContract.childSpecs.length, 5);
  assert.match(contract.coordinateContract.heightFormula, /\(bilinearRaw-10000\)\/20/u);
  assert.match(contract.coordinateContract.tinfoFormula, /rawRow=1535-tileY/u);
  assert.equal(contract.makeNpcContract.order.length, 6);
  assert.equal(contract.makeNpcContract.anchors.length, 8);
  assert.equal(contract.makeNpcContract.waterPredicate,
    'is_point_in_water(finalXY)');
  assert.equal(contract.makeNpcContract.terrainFunction,
    'get_zPos_on_map_position');
  assert.deepEqual(contract.makeNpcContract.radiusPositiveBranches, {
    noHeightmap: 'stored table Z',
    waterAtFinalXy: 'stored table Z',
    landAtFinalXy: 'bilinear terrain Z at final XY',
  });
  assert.equal(
    contract.spawnBuildContract.makeSpawnNpc.additionalGroundingQuery,
    false,
  );
  assert.equal(
    contract.spawnBuildContract.makeSpawnObject.additionalGroundingQuery,
    false,
  );
  assert.equal(contract.spawnBuildContract.sendZoneSpawnSingle.scratchBytes, 300);
  assert.deepEqual(
    contract.spawnBuildContract.sendZoneSpawnSingle.xyzWireOffsets,
    ['+0x0c', '+0x10', '+0x14'],
  );
  assert.equal(contract.spawnBuildContract.sendZoneSpawnSingle.magic, '0xb38c');
  assert.equal(contract.spawnBuildContract.sendZoneSpawnSingle.opcode, '0x01b1');
  assert.equal(contract.objectSpawnContract.zZeroFixtures.length, 3);
  assert.equal(contract.blockerContract.relocateSpawnOnTinfo.xyzMutation, false);
  assert.equal(contract.blockerContract.isBlockingSpawn.function,
    'is_blocking_spawn');
  assert.deepEqual(
    contract.blockerContract.isBlockingSpawn.flagExamples,
    {
      0: false,
      1: false,
      2: true,
      3: true,
      4: true,
      5: true,
      6: false,
    },
  );
  assert.equal(contract.clientPresentationContract.wireXyzScale, 20);
  assert.equal(
    contract.clientPresentationContract.spawnTimeTerrainGrounding,
    false,
  );
  assert.equal(contract.clientPresentationContract.anchors.length, 14);
  assert.equal(
    contract.pathTraversalContract.callAnchor.id,
    'progress_path_calls_get_zpos_on_path',
  );
  assert.equal(contract.runtimeBoundary.staticOnly, true);
  assert.equal(contract.runtimeBoundary.runtimeClaim, false);
  assert.equal(contract.runtimeBoundary.open.length, 6);

  assert.equal(implementation.schemaVersion, 1);
  assert.equal(implementation.artifact, 'implementation-contract');
  assert.deepEqual(implementation.assertionSummary, expectedAssertions);
  assert.deepEqual(implementation.totals, expectedTotals);
  assert.equal(implementation.requirements.length, 8);
  assert.equal(
    implementation.requirements.map((row) => row.id).join(','),
    'E205-R01,E205-R02,E205-R03,E205-R04,'
      + 'E205-R05,E205-R06,E205-R07,E205-R08',
  );
  assert.equal(implementation.requirements.every((row) => (
    row.priority === 'P0' || row.priority === 'P1'
  )), true);
  assert.match(implementation.requirements[1].requirement,
    /radius==0 preserves stored Z/u);
  assert.match(implementation.requirements[1].requirement,
    /final XY is water/u);
  assert.equal(implementation.dependencyOrder.length, 8);
  assert.equal(implementation.residuals.length, 6);
  assert.equal(implementation.residuals.every((row) => row.status === 'open'),
    true);
  assert.deepEqual(
    implementation.residuals.map((row) => row.id),
    [
      'E205-RES-01',
      'E205-RES-02',
      'E205-RES-03',
      'E205-RES-04',
      'E205-RES-05',
      'E205-RES-06',
    ],
  );
  assert.equal(implementation.prohibitedClaims.length, 7);
  assert.match(implementation.prohibitedClaims[0], /radius-zero/u);
  assert.match(implementation.prohibitedClaims[5], /FUN_00446ec0/u);
  assert.equal(implementation.acceptance.commands.length, 5);
  assert.equal(implementation.acceptance.requiredFixtures.length, 7);
  assert.deepEqual(implementation.report, {
    path: REPORT_RELATIVE_PATH,
    outputName: 'report.md',
    outputSetMember: true,
    externalCopyByteIdentical: true,
  });

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.artifact, 'manifest');
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.productChangesApplied, false);
  assert.equal(manifest.hashAlgorithm, 'sha256');
  assert.equal(manifest.inputPinCount, 9);
  assert.equal(manifest.outputLogicalRoot, OUTPUT_LOGICAL_ROOT);
  assert.equal(manifest.fileCount, 5);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.equal(Object.keys(manifest.files).length, 4);
  assert.equal('manifest.json' in manifest.files, false);
  assert.deepEqual(manifest.assertions, expectedAssertions);
  assert.deepEqual(manifest.totals, expectedTotals);
  assert.deepEqual(manifest.report, implementation.report);
  for (const name of CONTENT_OUTPUT_NAMES) {
    assert.equal(manifest.files[name].kind,
      name.endsWith('.md') ? 'report-markdown' : 'content-json');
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
  const reportBuffer = fs.readFileSync(reportPath);
  const outputReportBuffer = fs.readFileSync(
    path.join(DEFAULT_OUTPUT_DIRECTORY, 'report.md'),
  );
  assert.equal(
    reportBuffer.equals(baselineArtifacts.expectedBuffers['report.md']),
    true,
  );
  assert.equal(reportBuffer.equals(outputReportBuffer), true);
  const report = reportBuffer.toString('utf8');
  assert.match(report, /E205/u);
  assert.match(report, /18\/18/u);
  assert.match(report, /2991921/u);
  assert.match(report, /2993594/u);
  assert.match(report, /255/u);
  assert.match(report, /20\.0/u);
  assert.match(report, /RNG/u);
  assert.match(report, /运行态/u);
  const reportIdentity = verifyObsidianReport(reportPath, baselineArtifacts);
  assert.deepEqual(reportIdentity, {
    path: REPORT_RELATIVE_PATH,
    bytes: baselineHashes['report.md'].bytes,
    lines: baselineHashes['report.md'].lines,
    sha256: baselineHashes['report.md'].sha256,
  });
});

test('output drift, tampering, unsafe shapes, input drift and report drift fail closed', () => {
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

  const tamperedManifest = copyOutput('tampered-manifest');
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedManifest,
      baselineArtifacts.expectedTexts,
    ),
    /output-content-mismatch/u,
  );

  const tamperedContract = copyOutput('tampered-contract');
  fs.writeFileSync(path.join(tamperedContract, 'spawn-grounding-contract.json'),
    '{}\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedContract,
      baselineArtifacts.expectedTexts,
    ),
    /output-content-mismatch/u,
  );

  const tamperedReport = copyOutput('tampered-report');
  fs.appendFileSync(path.join(tamperedReport, 'report.md'), '\n');
  assert.throws(
    () => verifyExpectedOutputs(
      tamperedReport,
      baselineArtifacts.expectedTexts,
    ),
    /output-content-mismatch/u,
  );

  const nonRegular = copyOutput('non-regular');
  fs.rmSync(path.join(nonRegular, 'implementation-contract.json'));
  fs.mkdirSync(path.join(nonRegular, 'implementation-contract.json'));
  const nonRegularShape = inspectOutputDirectory(nonRegular);
  assert.deepEqual(nonRegularShape.expectedNonRegularEntries,
    ['implementation-contract.json']);
  assert.throws(
    () => rejectUnsafeOutputShape(nonRegularShape),
    /output-shape-violation/u,
  );
  assert.throws(
    () => verifyExpectedOutputs(nonRegular, baselineArtifacts.expectedTexts),
    /non-regular-output-entries/u,
  );

  const absent = path.join(temporaryRoot, 'absent');
  assert.equal(inspectOutputDirectory(absent).exists, false);
  assert.deepEqual(inspectOutputDirectory(absent).missingExpectedEntries,
    OUTPUT_NAMES);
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

  const driftedReport = path.join(temporaryRoot, 'drifted-report.md');
  fs.writeFileSync(driftedReport, 'drift\n');
  assert.throws(
    () => verifyObsidianReport(driftedReport, baselineArtifacts),
    /report-mismatch/u,
  );
  assert.throws(
    () => verifyObsidianReport(
      path.join(temporaryRoot, 'missing-report.md'),
      baselineArtifacts,
    ),
    /report-missing/u,
  );
  const reportAsDirectory = path.join(temporaryRoot, 'report-dir');
  fs.mkdirSync(reportAsDirectory);
  assert.throws(
    () => verifyObsidianReport(reportAsDirectory, baselineArtifacts),
    /unsafe-report-path/u,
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
    ...REPO_INPUT_PINS[0].path.split('/'),
  );
  fs.mkdirSync(path.dirname(firstPinPath), { recursive: true });
  fs.writeFileSync(firstPinPath, 'drift');
  assert.throws(
    () => verifyPinnedFiles(driftRoot),
    /input-pin-mismatch/u,
  );

  assert.throws(
    () => verifyPinnedFiles(repoRoot, path.join(temporaryRoot, 'missing-zoned')),
    /input-missing: zoned-server-binary/u,
  );
  const driftedServer = path.join(temporaryRoot, 'drifted-zoned');
  fs.copyFileSync(DEFAULT_SERVER_BINARY, driftedServer);
  fs.appendFileSync(driftedServer, Buffer.from([0]));
  assert.throws(
    () => verifyPinnedFiles(repoRoot, driftedServer),
    /input-pin-mismatch: zoned-server-binary/u,
  );
});

test('atomic writes, manifest self-exclusion, argument parser and CLI round-trips stay exact', () => {
  const stable = path.join(temporaryRoot, 'double-write');
  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);

  const atomicReport = path.join(temporaryRoot, 'atomic-report.md');
  writeObsidianReportAtomically(atomicReport, baselineArtifacts);
  const firstReport = fs.readFileSync(atomicReport);
  writeObsidianReportAtomically(atomicReport, baselineArtifacts);
  const secondReport = fs.readFileSync(atomicReport);
  assert.equal(
    firstReport.equals(baselineArtifacts.expectedBuffers['report.md']),
    true,
  );
  assert.equal(secondReport.equals(firstReport), true);
  assert.deepEqual(
    fs.readdirSync(temporaryRoot).filter((entry) => (
      entry.includes('.gayax-e205-report-stage-')
      || entry.includes('.gayax-e205-report-backup-')
    )),
    [],
  );

  assert.equal(artifactIdentity('x', Buffer.from('abc\n')).lines, 1);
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
  const cliReport = path.join(temporaryRoot, 'cli-report.md');
  const writeRun = runCli(['--write'], cliOutput, cliReport);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.evidenceId, 'E205');
  assert.deepEqual(writeJson.parentEvidenceIds,
    ['E199', 'E201', 'E202', 'E203']);
  assert.deepEqual(writeJson.routeIds, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(writeJson.assertions.passed, 18);
  assert.equal(writeJson.assertions.total, 18);
  assert.equal(writeJson.assertions.failed, 0);
  assert.deepEqual(writeJson.assertions.ids, ASSERTION_IDS);
  assert.equal(writeJson.readback.checked, 5);
  assert.equal(writeJson.readback.matched, 5);
  assert.equal(writeJson.readback.manifestSelfExcluded, true);
  assert.equal(writeJson.readback.entries.every((entry) => entry.matched),
    true);
  assert.equal(
    writeJson.readback.entries.find(
      (entry) => entry.name === 'manifest.json',
    ).matched,
    true,
  );
  assert.equal(writeJson.report.path, REPORT_RELATIVE_PATH);
  assert.equal(writeJson.report.outputSetMember, true);
  assert.equal(writeJson.report.externalCopyByteIdentical, true);
  assert.equal(writeJson.obsidianReport.matched, true);
  assert.equal(writeJson.obsidianReport.path, REPORT_RELATIVE_PATH);
  assert.equal(
    writeJson.manifest.sha256,
    baselineHashes['manifest.json'].sha256,
  );
  assert.deepEqual(writeJson.totals, {
    inputPins: 9,
    clientFunctionSpans: 4,
    clientInstructionAnchors: 17,
    serverFunctionSpans: 13,
    serverInstructionAnchors: 36,
    samples: 6,
    objectSpawnSamples: 3,
    openResiduals: 6,
    assertions: 18,
  });
  assert.deepEqual(outputHashes(cliOutput), baselineHashes);
  assert.equal(
    fs.readFileSync(cliReport).equals(
      baselineArtifacts.expectedBuffers['report.md'],
    ),
    true,
  );

  const readbackRun = runCli([], cliOutput, cliReport);
  assert.equal(readbackRun.status, 0, readbackRun.stderr);
  const readbackJson = JSON.parse(readbackRun.stdout);
  assert.equal(readbackJson.mode, 'readback');
  assert.equal(readbackJson.evidenceId, 'E205');
  assert.equal(readbackJson.readback.checked, 5);
  assert.equal(readbackJson.readback.matched, 5);
  assert.equal(readbackJson.manifest.sha256, writeJson.manifest.sha256);
  assert.equal(readbackJson.obsidianReport.sha256,
    writeJson.obsidianReport.sha256);

  const verifyRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  assert.equal(JSON.parse(verifyRun.stdout).mode, 'readback');

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'x');
  const unsafeRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(unsafeRun.status, 1);
  assert.match(unsafeRun.stderr, /output-shape-violation/u);

  const invalidRun = runCli(['--help'], cliOutput, cliReport);
  assert.equal(invalidRun.status, 1);
  assert.match(invalidRun.stderr, /unsupported-arguments/u);

  const missingReportRun = runCli(
    ['--verify'],
    baselineDirectory,
    path.join(temporaryRoot, 'absent-cli-report.md'),
  );
  assert.equal(missingReportRun.status, 1);
  assert.match(missingReportRun.stderr, /report-missing/u);

  fs.writeFileSync(cliReport, 'drift\n');
  const reportDriftRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(reportDriftRun.status, 1);
  assert.match(reportDriftRun.stderr, /output-shape-violation/u);
  assert.equal(fs.existsSync(path.join(cliOutput, 'extra.txt')), true);

  const cleanDriftOutput = path.join(temporaryRoot, 'clean-drift-output');
  fs.cpSync(baselineDirectory, cleanDriftOutput, { recursive: true });
  const reportOnlyDriftRun = runCli(
    ['--verify'],
    cleanDriftOutput,
    cliReport,
  );
  assert.equal(reportOnlyDriftRun.status, 1);
  assert.match(reportOnlyDriftRun.stderr, /report-mismatch/u);
});

function sortById(rows) {
  rows.sort((left, right) => left.sampleId - right.sampleId);
}
