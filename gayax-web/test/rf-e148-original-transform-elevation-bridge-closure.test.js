import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  scanX86SpanDirectCalls,
} from '../scripts/verify-e148-x86-direct-call-scan.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e148-original-transform-elevation-bridge-closure.mjs',
);
const helperPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e148-x86-direct-call-scan.mjs',
);
const expectedOutputNames = [
  'acceptance-contract.json',
  'bridge-semantics-matrix.json',
  'evidence.json',
  'manifest.json',
  'mismatch-step-mapping-matrix.json',
  'original-transform-elevation-contract.json',
];
const expectedSchemas = {
  'acceptance-contract.json': 'gayax.e148.acceptance-contract.v1',
  'bridge-semantics-matrix.json': 'gayax.e148.bridge-semantics-matrix.v1',
  'evidence.json': 'gayax.e148.evidence.v1',
  'manifest.json': 'gayax.e148.manifest.v1',
  'mismatch-step-mapping-matrix.json':
    'gayax.e148.mismatch-step-mapping-matrix.v1',
  'original-transform-elevation-contract.json':
    'gayax.e148.original-transform-elevation-contract.v1',
};
const expectedMetadata = {
  evidenceId: 'E148',
  round: 112,
  date: '2026-12-19',
  issue: 119,
  routeKey: 'RR-06+RR-07+RR-02',
  status: 'static-transform-elevation-and-bridge-semantics-closed-runtime-open',
  staticOnly: true,
  runtimeClaim: false,
};

let temporaryRoot;
let baselineDirectory;
let firstResult;
let firstHashes;
let artifacts;

function runVerifier(args, outputDirectory) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      GAYAX_E148_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 8 * 1024 * 1024,
  });
}

function readJson(name, directory = baselineDirectory) {
  return JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
}

function hashDirectory(directory) {
  return Object.fromEntries(expectedOutputNames.map((name) => [
    name,
    sha256(fs.readFileSync(path.join(directory, name))),
  ]));
}

function copyBaseline(name) {
  const target = path.join(temporaryRoot, name);
  fs.cpSync(baselineDirectory, target, { recursive: true });
  return target;
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

function ledgerHash(entries) {
  return sha256(Buffer.from(JSON.stringify(entries), 'utf8'));
}

function fileIdentity(filePath) {
  const buffer = fs.readFileSync(filePath);
  const text = buffer.toString('utf8');
  return {
    bytes: buffer.length,
    lines: text.endsWith('\n')
      ? text.split('\n').length - 1
      : text.split('\n').length,
    sha256: sha256(buffer),
  };
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e148-'));
  baselineDirectory = path.join(temporaryRoot, 'baseline');
  firstResult = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    firstResult.status,
    0,
    `baseline write failed\nstdout=${firstResult.stdout}\nstderr=${firstResult.stderr}`,
  );
  assert.equal(firstResult.stderr, '');
  firstHashes = hashDirectory(baselineDirectory);
  artifacts = {
    acceptance: readJson('acceptance-contract.json'),
    bridge: readJson('bridge-semantics-matrix.json'),
    evidence: readJson('evidence.json'),
    manifest: readJson('manifest.json'),
    mismatch: readJson('mismatch-step-mapping-matrix.json'),
    original: readJson('original-transform-elevation-contract.json'),
  };
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E148 six artifacts share fixed metadata, frozen ledger and pinned inputs', () => {
  for (const fileName of expectedOutputNames) {
    const document = readJson(fileName);
    for (const [key, expected] of Object.entries(expectedMetadata)) {
      assert.equal(document[key], expected, `${fileName}: ${key}`);
    }
    assert.equal(document.schema, expectedSchemas[fileName]);
    assert.equal(document.schemaVersion, 1);
    assert.equal(document.generatedAt, '2026-12-19T00:00:00.000Z');
  }

  const { acceptance, evidence, manifest } = artifacts;
  const expectedSummary = {
    total: 2_038,
    passed: 2_038,
    failed: 0,
    failedIds: [],
    uniqueIds: 2_038,
  };
  assert.deepEqual(acceptance.assertionSummary, expectedSummary);
  assert.equal(acceptance.assertions.length, 2_038);
  assert.deepEqual(
    evidence.summary.preSerializationAssertionSummary,
    expectedSummary,
  );
  assert.deepEqual(manifest.assertionSummary, expectedSummary);
  assert.equal(
    ledgerHash(acceptance.assertions),
    ledgerHash(evidence.assertions),
  );
  assert.equal(
    ledgerHash(acceptance.assertions),
    ledgerHash(manifest.assertions),
  );
  assert.equal(
    acceptance.assertions.filter((entry) => entry.pass === false).length,
    0,
  );

  assert.equal(Object.keys(evidence.inputs).length, 8);
  assert.equal(evidence.terrainRawInputs.length, 12);
  assert.equal(Object.keys(evidence.workspaceSources).length, 14);
  assert.equal(evidence.sourceAnchors.length, 30);
  assert.equal(
    evidence.sourceAnchors.every((anchor) => anchor.passed === true),
    true,
  );
  assert.deepEqual(evidence.inputs.buildingGrs, {
    role: 'original-client-building-nif-grs-package',
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    bytes: 19_561_585,
    sha256:
      '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
  });
  assert.equal(Object.hasOwn(evidence.workspaceSources, 'terrainHeight'), false);
  assert.deepEqual(evidence.workspaceSources.nifFormat, {
    logicalPath: 'gayax-web/src/nif-format.js',
    bytes: 72_067,
    sha256:
      '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
    role: 'readonly-nif-and-scene-lod-parser-for-independent-bridge-recompute',
  });
  assert.deepEqual(evidence.workspaceSources.grsParser, {
    logicalPath: 'gayax-web/scripts/grs.js',
    bytes: 5_958,
    sha256:
      '03c8118674e26c1b8c05fe548f9579f627c12fa7504143b44b7256fe29069c73',
    role: 'readonly-grs-index-and-resource-decoder-for-raw-nif-bridge-recompute',
  });
  assert.deepEqual(evidence.inputSummary, {
    primaryInputCount: 8,
    primaryInputBytes: 206_268_711,
    terrainRawInputCount: 12,
    terrainRawBytes: 64_678_156,
    workspaceSourceCount: 14,
    workspaceSourceBytes: 1_054_022,
    sourceAnchorCount: 30,
    totalPinnedInputBytes: 270_946_867,
    totalPinnedBytesIncludingSources: 272_000_889,
  });
  assert.deepEqual(evidence.supplementalReadInventories.tobDirectory, {
    directory: 'gayax-web/imports/gayax-client/map/tob',
    fileCount: 39,
    bytes: 462_560,
    recordCount: 14_455,
    aggregateSha256:
      'b64b6b42af72d857a8d8d8b3afe6d7ed2df0e54d1ea0a075837f5c5deff26ffa',
  });
  assert.deepEqual(evidence.supplementalReadInventories.meshDirectory, {
    directory: 'gayax-web/imports/gayax-environment-assets/meshes',
    fileCount: 626,
    bytes: 104_556_005,
    aggregateSha256:
      '08007f35be44ed07238b24886e13f5624589ff06c4a30988be21a61fdc77d80f',
    decodedCandidateAssetCount: 277,
  });
  assert.deepEqual(
    evidence.artifactIndex,
    acceptance.artifactIndex,
  );
  assert.equal(evidence.artifactIndex.manifest,
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/manifest.json');
});

test('E148 original transform contract pins PE, startup, rotation, matrix and terrain', () => {
  const { original } = artifacts;
  const { binaryEvidence, transformEvidence, terrainContract } = original;
  assert.deepEqual(binaryEvidence.identity, {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
    bytes: 4_337_664,
    sha256:
      '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  });
  assert.deepEqual(binaryEvidence.pe, {
    peOffset: '0x00000148',
    machine: '0x014c',
    sectionCount: 5,
    optionalHeaderSize: '0x00e0',
    optionalMagic: '0x010b',
    entryRva: '0x00195bd0',
    entryVa: '0x00595bd0',
    imageBase: '0x00400000',
  });
  assert.deepEqual(binaryEvidence.dataSection, {
    name: '.data',
    virtualAddress: '0x003ef000',
    virtualSize: '0x000d4914',
    virtualEnd: '0x008c3914',
    rawPointer: '0x003ef000',
    rawSize: '0x00026000',
    rawEnd: '0x00415000',
  });
  assert.equal(binaryEvidence.functionSpans.length, 16);
  assert.deepEqual(
    binaryEvidence.functionSpans.map((span) => span.name),
    [
      'FUN_005bbff0',
      'FUN_005bae90',
      'FUN_005baed0',
      'FUN_005baf10',
      'FUN_005baf50',
      'FUN_005bb1f0',
      'FUN_005bb380',
      'FUN_00582ed0',
      'FUN_00582f90',
      'FUN_005749f0',
      'FUN_00638e20',
      'FUN_0057ac10',
      'FUN_0057cfb0',
      'FUN_005b7c90',
      'FUN_0057a0e0',
      'FUN_0057d9e0',
    ],
  );
  assert.equal(binaryEvidence.anchors.length, 32);
  assert.equal(
    binaryEvidence.anchors.every((anchor) => anchor.passed === true),
    true,
  );
  assert.deepEqual(binaryEvidence.startup.initTable, {
    startVa: '0x007ef000',
    endExclusiveVa: '0x007fcd28',
    bytes: 56_616,
    dwordEntries: 14_154,
    sha256:
      '942560d89dc4f60d83004bde709b01e77c380d891e4ded5794a4a66524c69650',
    zeroIndices: [0],
    nonzeroEntries: 14_153,
    piInitializerIndex: 13_170,
    piInitializerVa: '0x005bbff0',
    neighbors: ['0x005bad80', '0x005bbff0', '0x005bc010'],
  });
  assert.deepEqual(binaryEvidence.startup.startupSequence, {
    beginVa: '0x007ef000',
    endExclusiveVa: '0x007fcd28',
    pushEndVa: '0x00595c8b',
    pushBeginVa: '0x00595c90',
    callInittermVa: '0x00595c95',
    thunkVa: '0x00595d4c',
    importedFunction: '_initterm',
    iltStartVa: '0x007ec0e4',
    iltSlotIndex: 101,
    iltSlotVa: '0x007ec278',
    hintNameRva: '0x003ed650',
    hint: '0x010f',
    functionNameStringVa: '0x007ed652',
    iatSlotVa: '0x0066e420',
    iatSlotFileOffset: '0x0026e420',
    preBindingIatValueRva: '0x003ed650',
    note:
      '0x3ec2d4 is the USER32.dll ILT start; the MSVCRT _initterm hint-name RVA stored by slot 101 is 0x3ed650. The prior draft label is corrected here.',
  });
  assert.equal(binaryEvidence.startup.bssTarget.va, '0x008c0d24');
  assert.equal(binaryEvidence.startup.bssTarget.fileBacked, false);
  assert.equal(binaryEvidence.startup.constants.resultFloat32Hex, '40490fdb');
  assert.deepEqual(binaryEvidence.functionSpans
    .filter((span) => span.id === 'mountA' || span.id === 'mountB')
    .map((span) => Object.fromEntries([
      'id', 'name', 'start', 'endInclusive', 'startVa', 'endInclusiveVa',
      'sizeBytes', 'sha256', 'instructionCount', 'decodedByteCount',
      'linearDecodeExactEnd', 'directCallCount',
    ].map((key) => [key, span[key]]))), [
    {
      id: 'mountA',
      name: 'FUN_0057a0e0',
      start: '0x0057a0e0',
      endInclusive: '0x0057ac03',
      startVa: 5_742_816,
      endInclusiveVa: 5_745_667,
      sizeBytes: 2_852,
      sha256:
        '8dad51a31c21c2fe0213b519875e22c0386ebe586cd0ac7f7d2bedc491003ecc',
      instructionCount: 867,
      decodedByteCount: 2_852,
      linearDecodeExactEnd: true,
      directCallCount: 95,
    },
    {
      id: 'mountB',
      name: 'FUN_0057d9e0',
      start: '0x0057d9e0',
      endInclusive: '0x0057dcc2',
      startVa: 5_757_408,
      endInclusiveVa: 5_758_146,
      sizeBytes: 739,
      sha256:
        '56c4dd44172e8dea5975e350145aa4dda6aa834ddaa1cdcbe5d3af8c4085a934',
      instructionCount: 227,
      decodedByteCount: 739,
      linearDecodeExactEnd: true,
      directCallCount: 27,
    },
  ]);
  const { spanDirectCallScan } = binaryEvidence;
  assert.equal(
    spanDirectCallScan.method,
    'complete linear x86 length decode across all 16 byte-pinned function spans',
  );
  assert.equal(
    spanDirectCallScan.claimBoundary,
    'Covers direct E8 rel32 calls at decoded instruction boundaries inside the 16 spans only; it is not a transitive or indirect call graph.',
  );
  assert.equal(spanDirectCallScan.spanCount, 16);
  assert.equal(spanDirectCallScan.instructionCount, 2_399);
  assert.equal(spanDirectCallScan.decodedByteCount, 7_720);
  assert.equal(spanDirectCallScan.directCallCount, 176);
  assert.equal(spanDirectCallScan.spans.length, 16);
  assert.equal(
    spanDirectCallScan.spans.every((span) => (
      span.linearDecodeExactEnd === true
      && span.decodedByteCount === span.sizeBytes
    )),
    true,
  );
  assert.deepEqual(
    Object.fromEntries(spanDirectCallScan.spans.map((span) => [
      span.id,
      span.directCallCount,
    ])),
    {
      piInitializer: 0,
      axisX: 0,
      axisY: 0,
      yaw: 0,
      axisAngle: 0,
      matrixMultiply: 0,
      matrixApplyPoint: 0,
      buildTransform: 5,
      loadSceneTransform: 13,
      type7Loader: 1,
      xyzWriter: 0,
      loaderA: 15,
      loaderB: 17,
      worldMatrix: 3,
      mountA: 95,
      mountB: 27,
    },
  );
  assert.deepEqual(spanDirectCallScan.terrainSamplerTarget, {
    va: '0x00581850',
    directCallCount: 0,
    directCallerVas: [],
  });
  assert.equal(
    binaryEvidence.selectedDirectCallEvidence.groups
      .worldMatrixCallers.length,
    7,
  );
  assert.deepEqual(
    binaryEvidence.selectedDirectCallEvidence.groups.worldMatrixInternalCalls,
    [
      {
        callerVa: '0x005b7cc2',
        resolvedTarget: '0x005bb1f0',
        bytesHex: 'e829350000',
      },
      {
        callerVa: '0x005b7cdf',
        resolvedTarget: '0x005bb380',
        bytesHex: 'e89c360000',
      },
      {
        callerVa: '0x005b7d5f',
        resolvedTarget: '0x005bb380',
        bytesHex: 'e81c360000',
      },
    ],
  );
  assert.equal(binaryEvidence.trailingEnvelope.retByte, '0xc3');
  assert.equal(binaryEvidence.trailingEnvelope.lastByte, '0x90');
  assert.equal(binaryEvidence.trailingEnvelope.alignmentPaddingBytes, 8);

  assert.equal(transformEvidence.rotationFixtures.length, 8);
  assert.equal(
    transformEvidence.rotationFixtures.every((fixture) => (
      fixture.maxAbsDifference <= 1e-12
    )),
    true,
  );
  assert.equal(
    transformEvidence.rotationFixtures.find(
      (fixture) => fixture.id === 'flags8001',
    ).maxAbsDifference <= 1e-12,
    true,
  );
  assert.equal(transformEvidence.groundOffsetFixtures.length, 4);
  assert.deepEqual(
    transformEvidence.groundOffsetFixtures.map((fixture) => [
      fixture.id,
      fixture.actualGroundOffset,
      fixture.actualPlacementBaseY,
      fixture.actualWebglMatrix,
    ]),
    [
      [
        'identityAnchored',
        3,
        10.3,
        [0.1, 0, 0, 0, 0, 0.1, 0, 0, 0, 0, 0.1, 0, 100, 10.3, 200, 1],
      ],
      [
        'clientXQuarterTurnAnchored',
        5,
        10.5,
        [0.1, 0, 0, 0, 0, 0, 0.1, 0, 0, -0.1, 0, 0, 100, 10.5, 200, 1],
      ],
      [
        'clientYQuarterTurnAnchored',
        2,
        10.2,
        [0, 0.1, 0, 0, -0.1, 0, 0, 0, 0, 0, 0.1, 0, 100, 10.2, 200, 1],
      ],
      [
        'identitySourceUnanchored',
        0,
        10,
        [0.1, 0, 0, 0, 0, 0.1, 0, 0, 0, 0, 0.1, 0, 100, 10, 200, 1],
      ],
    ],
  );
  assert.equal(transformEvidence.originalLoaderContract
    .ordinaryLoader.staticFact.includes(
      '13 direct E8 calls, none targeting terrain sampler 0x00581850',
    ), true);
  assert.equal(transformEvidence.originalLoaderContract
    .type7Loader.staticFact.includes(
      '240-byte span decodes one direct E8 call to FUN_00638e20',
    ), true);
  assert.equal(transformEvidence.originalLoaderContract
    .type7Loader.staticFact.includes(
      'has no direct call to 0x00581850; indirect and transitive calls are outside this scan',
    ), true);
  assert.equal(
    transformEvidence.originalLoaderContract.parentCompositionFormula.translation,
    'T = R_parent * T_local * S_parent + T_parent',
  );
  assert.deepEqual(original.conclusions, {
    ordinaryLoaderSamplesTerrain: false,
    type7LoaderSamplesTerrain: false,
    clientRotationAndWebglParity: true,
    webTerrainAnchoringIsOriginalBehavior: false,
    productChangesAuthorized: false,
  });
  assert.equal(terrainContract.rawFiles.length, 12);
  assert.equal(
    terrainContract.rawFiles.reduce((total, row) => total + row.bytes, 0),
    64_678_156,
  );
  assert.deepEqual(
    terrainContract.zones.map((row) => [
      row.zoneId,
      row.width,
      row.height,
      row.mapWidth,
      row.mapHeight,
    ]),
    [
      ['199', 1280, 2560, 10000, 20000],
      ['299', 2560, 1536, 20000, 12000],
      ['399', 2560, 1280, 20000, 10000],
      ['410', 640, 640, 5000, 5000],
      ['499', 3200, 2816, 25000, 22000],
      ['599', 1280, 1280, 10000, 10000],
    ],
  );
});

test('E148 mismatch matrix reproduces 12,873 mappings, TOB rows and terrain deltas', () => {
  const { mismatch } = artifacts;
  assert.deepEqual(mismatch.mappingContract.totals, {
    rows: 12_873,
    uniqueInstanceIds: 12_873,
    zoneLayerCounts: {
      199: { environment: 307, vegetation: 1_607, scatter: 2_561, total: 4_475 },
      299: { environment: 384, vegetation: 1_176, scatter: 2_198, total: 3_758 },
      399: { environment: 156, vegetation: 917, scatter: 539, total: 1_612 },
      410: { environment: 8, vegetation: 9, scatter: 13, total: 30 },
      499: { environment: 163, vegetation: 1_812, scatter: 499, total: 2_474 },
      599: { environment: 80, vegetation: 128, scatter: 316, total: 524 },
    },
    layerCounts: { environment: 1_098, scatter: 6_126, vegetation: 5_649 },
    sourceTypeCounts: {
      0: 1_968,
      1: 193,
      2: 796,
      3: 5_051,
      4: 1_075,
      7: 3_488,
      100: 302,
    },
    flagsCounts: {
      0: 12_740,
      1: 47,
      2: 14,
      3: 26,
      32768: 3,
      32769: 32,
      32770: 4,
      32771: 7,
    },
    rawSourceMatching: {
      rowsChecked: 12_873,
      rawFieldComparisons: 77_238,
      mismatchCount: 0,
    },
    rawTypeIdFlagsMismatchCount: 0,
    mappedCoordinateMismatchCount: 0,
    terrainSamplesAvailable: 12_873,
    terrainSamplesUnavailable: 0,
    terrainDelta: {
      count: 11_775,
      thresholdCounts: {
        withinTolerance0_0005: 547,
        above0_01: 10_879,
        above1: 9_216,
        above3: 6_734,
        above10: 3_233,
      },
      meanAbsoluteDelta: 11.11773,
      maxAbsoluteDelta: 313.9696,
      maxInstanceId: '199:s:z102:383',
    },
    terrainDeltaByLayer: {
      vegetation: {
        count: 5_649,
        thresholdCounts: {
          withinTolerance0_0005: 278,
          above0_01: 5_041,
          above1: 4_718,
          above3: 3_180,
          above10: 1_154,
        },
        meanAbsoluteDelta: 7.242117,
        maxAbsoluteDelta: 111.5532,
        maxInstanceId: '499:v:z401:278',
      },
      scatter: {
        count: 6_126,
        thresholdCounts: {
          withinTolerance0_0005: 269,
          above0_01: 5_838,
          above1: 4_498,
          above3: 3_554,
          above10: 2_079,
        },
        meanAbsoluteDelta: 14.691568,
        maxAbsoluteDelta: 313.9696,
        maxInstanceId: '199:s:z102:383',
      },
    },
  });
  assert.equal(mismatch.mappingRows.length, 12_873);
  assert.equal(
    new Set(mismatch.mappingRows.map((row) => row.instanceId)).size,
    12_873,
  );
  assert.equal(
    mismatch.mappingRows.filter((row) => row.isMismatchCandidate).length,
    4_558,
  );
  assert.equal(
    mismatch.mappingRows.filter((row) => row.sourceType === 7).length,
    3_488,
  );
  const type7 = mismatch.mappingRows.find(
    (row) => row.instanceId === '199:v:z100:0',
  );
  assert.equal(type7.sourceType, 7);
  assert.equal(type7.sourceId, 30);
  assert.equal(type7.mappedType, 0);
  assert.equal(type7.mappedId, 2);
  assert.equal(type7.sourceRaw.transformB, 3000);
  assert.equal(type7.mappedRaw.transformB, 0.3);
  assert.deepEqual(type7.type7Conversion, {
    mapped: true,
    fallback: false,
    fallbackReason: null,
    originalType: 7,
    originalId: 30,
    originalTransformB: 3000,
    truncatedTransformB: 3000,
    mappingRowId: 30,
    matchIndex: 0,
    resolvedModelId: 2,
    resolvedScale: 0.3,
  });
  assert.equal(type7.isMismatchCandidate, false);
  const firstRow = mismatch.mappingRows[0];
  assert.equal(firstRow.instanceId, '199:z101:20');
  assert.equal(firstRow.x, 885.25);
  assert.equal(firstRow.y, 12815.95);
  assert.equal(firstRow.elevationWorld, -1.276135);
  assert.equal(firstRow.terrainZ, 0.142062);
  assert.equal(firstRow.sourceTerrainDelta, 1.4182);
  assert.equal(firstRow.isMismatchCandidate, true);
  assert.deepEqual(mismatch.collisionJoin, {
    templateCount: 510,
    instanceCount: 12_339,
    uniqueInstanceIds: 12_339,
    mappedRowsSkipped: 534,
    missingMappingCount: 0,
    mismatchCount: 0,
  });
});

test('E148 4,558 candidate geometries, triggers and E142 deltas reproduce exactly', () => {
  const { mismatch } = artifacts;
  assert.deepEqual(mismatch.candidateSummary, {
    count: 4_558,
    uniqueInstanceIds: 4_558,
    policyCounts: {
      'source-elevation-authoritative': 883,
      'terrain-anchored-origin': 3_675,
    },
    layerCounts: { environment: 883, scatter: 396, vegetation: 3_279 },
    zoneCounts: {
      199: 1_017,
      299: 920,
      399: 759,
      410: 8,
      499: 1_632,
      599: 222,
    },
    assetClassCounts: {
      bridge: 52,
      building: 552,
      'environment-group': 279,
      'scatter-object': 278,
      'scatter-special': 118,
      tree: 3_279,
    },
    sourceTypeCounts: {
      0: 1_444,
      2: 604,
      3: 278,
      4: 118,
      7: 1_835,
      100: 279,
    },
    flagsCounts: {
      0: 4_523,
      1: 10,
      2: 5,
      3: 3,
      32769: 11,
      32770: 2,
      32771: 4,
    },
    triggerCounts: {
      supportFloating: 80,
      terrainPenetration: 3_986,
      unevenSupport: 3_235,
      bridgeCandidate: 52,
    },
    triggerCombinations: {
      'F,F,T,F': 492,
      'F,T,F,F': 1_207,
      'F,T,F,T': 51,
      'F,T,T,F': 2_727,
      'F,T,T,T': 1,
      'T,F,F,F': 65,
      'T,F,T,F': 15,
    },
    comparison: {
      exactFieldMismatchCount: 0,
      numericComparisonCount: { exact: 77_486, tolerance: 77_486 },
      numericMismatchCount: 0,
      toleranceMismatchCount: 0,
      tolerance: 0.0002,
      maxGeometryDifference: 0,
    },
    maxAnchorError: 0.0001,
    maxSourceBaseError: 0.0001,
    terrainDelta: {
      anchored: {
        count: 3_675,
        thresholdCounts: {
          withinTolerance0_0005: 56,
          above0_01: 3_377,
          above1: 3_170,
          above3: 2_629,
          above10: 1_240,
        },
        meanAbsoluteDelta: 10.137725,
        maxAbsoluteDelta: 247.767,
        maxInstanceId: '499:s:z409:155',
      },
      source: {
        count: 883,
        thresholdCounts: {
          withinTolerance0_0005: 9,
          above0_01: 873,
          above1: 821,
          above3: 727,
          above10: 433,
        },
        meanAbsoluteDelta: 23.932943,
        maxAbsoluteDelta: 638.4876,
        maxInstanceId: '399:z302:253',
      },
    },
    meshAssets: 277,
    uniqueAssetPrimitiveCount: 9_339,
    uniqueAssetVertexCount: 855_864,
    instancePrimitiveCount: 135_371,
    instanceVertexCount: 5_445_002,
  });
  assert.equal(mismatch.candidateRows.length, 4_558);
  assert.equal(mismatch.candidateAssets.length, 277);
  assert.equal(
    new Set(mismatch.candidateRows.map((row) => row.instanceId)).size,
    4_558,
  );
  assert.equal(
    mismatch.candidateRows.every((row) => (
      row.triggers.supportFloating
      || row.triggers.terrainPenetration
      || row.triggers.unevenSupport
    )),
    true,
  );
  assert.equal(
    mismatch.candidateRows.every((row) => (
      row.triggers.bridgeCandidate === row.bridgeRelated
    )),
    true,
  );
  assert.equal(
    mismatch.candidateRows.reduce(
      (total, row) => total + row.recomputeAudit.vertexCount,
      0,
    ),
    5_445_002,
  );
  assert.equal(
    mismatch.candidateAssets.reduce(
      (total, row) => total + row.vertexCount,
      0,
    ),
    855_864,
  );
  const candidate = mismatch.candidateRows.find(
    (row) => row.instanceId === '199:s:z100:19',
  );
  assert.equal(candidate.assetId, 'special-fes-castle');
  assert.equal(candidate.placementPolicy, 'terrain-anchored-origin');
  assert.deepEqual(candidate.triggers, {
    supportFloating: false,
    terrainPenetration: false,
    unevenSupport: true,
    bridgeCandidate: false,
  });
  assert.deepEqual(candidate.geometry, {
    originTerrainZ: 0,
    placementBaseY: 0,
    elevationWorld: 0,
    supportBandMinY: 0,
    supportBandMaxY: 12.5953,
    supportGapMin: 0,
    supportGapMax: 12.0001,
    supportGapRange: 12.0001,
    meshTerrainGapMin: 0,
    meshTerrainGapMax: 251.9059,
    worldBoundsYMin: 0,
    worldBoundsYMax: 251.9059,
  });
  assert.deepEqual(candidate.recomputeAudit, {
    effectiveScale: 0.05,
    groundOffset: 0,
    anchorToTerrain: true,
    meshAssetId: 'special-fes-castle',
    primitiveCount: 424,
    vertexCount: 44_813,
    finiteVertexCount: 44_813,
    terrainSampleCount: 44_813,
    supportVertexCount: 526,
  });
  assert.deepEqual(mismatch.terrainDelta, {
    fullMappedScatterVegetation: mismatch.mappingContract.totals.terrainDelta,
    byLayer: mismatch.mappingContract.totals.terrainDeltaByLayer,
    mismatchAnchored: mismatch.candidateSummary.terrainDelta.anchored,
    mismatchSourceElevation: mismatch.candidateSummary.terrainDelta.source,
    evidenceGrade: 'A-for-source-coordinate-delta/C-for-runtime-interpretation',
  });
});

test('E148 bridge semantics join 52 instances to 25 assets and collision templates', () => {
  const { bridge, mismatch } = artifacts;
  assert.equal(bridge.instances.length, 52);
  assert.equal(bridge.assets.length, 25);
  assert.deepEqual(bridge.summary, {
    candidateCount: 52,
    uniqueAssetCount: 25,
    zoneCounts: { 199: 17, 299: 15, 399: 9, 499: 8, 599: 3 },
    aggregate: {
      render: {
        primitiveCount: 316,
        vertexCount: 64_792,
        triangleCount: 38_585,
        materialBindingCount: 316,
      },
      collision: {
        classifiedShapeCount: 5_426,
        usableShapeCount: 5_115,
        skippedShapeCount: 311,
        triangleCount: 19_786,
        vertexCount: 27_319,
        hullPointCount: 19_105,
        propagateEligibleShapeCount: 5_115,
        appCulledShapeCount: 5_098,
        classifiedAppCulledShapeCount: 5_110,
        propagate4SkippedShapeCount: 311,
      },
    },
    collisionUsableShapeFlags: { 132: 17, 133: 5_098 },
    collisionSkippedShapeFlags: { 132: 299, 133: 12 },
    collisionAllShapeFlags: { 132: 316, 133: 5_110 },
    collisionUsablePropagateValues: { '2|2': 5_115 },
    collisionSkippedPropagateValues: { '2|4': 311 },
    collisionAllPropagateValues: {
      '2|2': 5_115,
      '2|4': 311,
    },
    collisionAllRawPropagateValues: { 2: 5_426 },
    collisionUsableNocollisionMarkerCounts: {
      false: 5_115,
      true: 0,
    },
    collisionSkippedNocollisionMarkerCounts: {
      false: 0,
      true: 311,
    },
    collisionAllNocollisionMarkerCounts: {
      false: 5_115,
      true: 311,
    },
    collisionSkippedReasons: { 'nif-propagate-4-nocollision': 311 },
    collisionAncestorCategories: {
      'scene-root-collision': 4_121,
      'collison-typo': 151,
      'collsion-typo': 142,
      group01: 11,
      'dummy-star': 684,
      'ob-star': 6,
      other: 0,
    },
    collisionUsableAllPropagateTwo: true,
    collisionUsableAllNocollisionMarkerFalse: true,
    collisionSkippedAllEffectivePropagateFour: true,
    collisionSkippedAllNocollisionMarkerTrue: true,
    collisionAllRawPropagateTwo: true,
    semanticLabels: {
      deck: null,
      pier: null,
      approachSlab: null,
      status: 'open-not-inferred-from-name-or-ancestor-tokens',
    },
  });
  assert.equal(
    bridge.instances.every((instance) => (
      instance.layer === 'environment'
      && instance.kind === 'building'
      && instance.sourceType === 2
      && instance.flags === 0
      && instance.placementPolicy === 'source-elevation-authoritative'
      && instance.collisionTemplateAssetId === instance.assetId
      && instance.collisionInstanceMatched === true
      && instance.semanticLabels.deck === null
      && instance.semanticLabels.pier === null
      && instance.semanticLabels.approachSlab === null
    )),
    true,
  );
  assert.deepEqual(
    bridge.assets.map((row) => row.assetId).sort(),
    [
      'building-el-bridge01',
      'building-el-bridge02',
      'building-el-bridge04',
      'building-el-bridge05',
      'building-el-bridge06',
      'building-el-bridge07',
      'building-el-bridge08',
      'building-el-bridge09',
      'building-el-bridge10',
      'building-es-bridge01',
      'building-es-bridge02',
      'building-es-bridge04',
      'building-es-bridge05',
      'building-es-bridge06',
      'building-es-titan-bottom',
      'building-es-titanbridge01',
      'building-es-titanbridge02',
      'building-es-titanbridge03',
      'building-ge-bridge01',
      'building-ge-bridge02',
      'building-ge-bridge03',
      'building-ge-bridge05',
      'building-ge-bridge06',
      'building-ge-bridge07',
      'building-ge-bridge08',
    ],
  );
  const rawNifRecompute = bridge.bridgeContract.rawNifRecompute;
  assert.equal(rawNifRecompute.assetCount, 25);
  assert.equal(rawNifRecompute.entryCount, 25);
  assert.equal(rawNifRecompute.decodedEntryBytes, 5_806_913);
  assert.equal(rawNifRecompute.sourceMetadataMismatchCount, 0);
  assert.equal(rawNifRecompute.reconciliationFieldCount, 14);
  assert.equal(rawNifRecompute.fieldComparisons, 350);
  assert.equal(rawNifRecompute.fieldMatchCount, 350);
  assert.equal(rawNifRecompute.templateMismatchCount, 0);
  assert.deepEqual(rawNifRecompute.templateMismatches, []);
  assert.deepEqual(rawNifRecompute.forbiddenDependencies, [
    'extractCollisionTemplateFromNif',
    'describeEnvironmentShapeCollision',
  ]);
  assert.deepEqual(rawNifRecompute.package, {
    logicalPath:
      'Gayax辉煌客户端/Gayax辉煌客户端/Resource/TObjects/building.grs',
    bytes: 19_561_585,
    sha256:
      '494d53eca3485c1e606b3869585079f2178f187e7c9196ecfcd3326f71a51490',
    indexEntryCount: 126,
    root: '/tobjects/building',
  });
  assert.equal(rawNifRecompute.assets.length, 25);
  assert.equal(
    rawNifRecompute.assets.reduce((total, row) => total + row.entryBytes, 0),
    5_806_913,
  );
  assert.equal(
    rawNifRecompute.assets.every((row) => (
      row.entryName.startsWith('/')
      && row.manifestEntryName === row.entryName.slice(1)
      && /^[0-9a-f]{64}$/u.test(row.entrySha256)
      && /^[0-9a-f]{32}$/u.test(row.entryIndexHashHex)
      && row.sourceMetadataMismatchCount === 0
      && row.reconciliationFieldCount === 14
      && row.reconciliationMatchCount === 14
      && row.reconciliationMismatchCount === 0
      && row.classifiedShapeCount === row.usableShapeCount + row.skippedShapeCount
    )),
    true,
  );
  assert.equal(
    bridge.assets.every((row) => (
      Object.hasOwn(row, 'collisionShapeFlags') === false
      && row.collision.classifiedShapeCount
        === row.collision.usableShapeCount + row.collision.skippedShapeCount
      && row.collisionAllRawPropagateValues['2']
        === row.collision.classifiedShapeCount
      && Object.values(row.collisionAllShapeFlags).reduce(
        (total, count) => total + count,
        0,
      ) === row.collision.classifiedShapeCount
      && row.collisionRawNifReconciliation.reconciledFieldCount === 14
      && row.collisionRawNifReconciliation.matchedFieldCount === 14
      && row.collisionRawNifReconciliation.mismatchCount === 0
    )),
    true,
  );
  const instance = bridge.instances.find(
    (row) => row.instanceId === '199:z101:414',
  );
  assert.equal(instance.assetId, 'building-ge-bridge05');
  assert.equal(instance.elevationWorld, 10.76105);
  assert.deepEqual(instance.triggers, {
    supportFloating: false,
    terrainPenetration: true,
    unevenSupport: false,
    bridgeCandidate: true,
  });
  assert.deepEqual(instance.geometry, {
    originTerrainZ: -29.5775,
    placementBaseY: 10.7611,
    elevationWorld: 10.761,
    supportBandMinY: -201.4315,
    supportBandMaxY: -186.975,
    supportGapMin: -201.3492,
    supportGapMax: -171.5557,
    supportGapRange: 29.7935,
    meshTerrainGapMin: -201.3492,
    meshTerrainGapMax: 113.37,
    worldBoundsYMin: -201.4315,
    worldBoundsYMax: 87.6977,
  });
  assert.deepEqual(instance.render, {
    primitiveCount: 6,
    vertexCount: 1_369,
    triangleCount: 1_048,
    materialBindingCount: 6,
  });
  assert.deepEqual(instance.collision, {
    classifiedShapeCount: 96,
    usableShapeCount: 91,
    skippedShapeCount: 5,
    triangleCount: 490,
    vertexCount: 586,
    hullPointCount: 386,
    appCulledShapeCount: 90,
  });
  const bridgeAsset = bridge.assets.find(
    (row) => row.assetId === 'building-ge-bridge05',
  );
  assert.deepEqual(bridgeAsset.collisionUsableShapeFlags, {
    132: 1,
    133: 90,
  });
  assert.deepEqual(bridgeAsset.collisionSkippedShapeFlags, { 132: 5 });
  assert.deepEqual(bridgeAsset.collisionAllShapeFlags, {
    132: 6,
    133: 90,
  });
  assert.deepEqual(bridgeAsset.collisionUsablePropagateValues, {
    '2|2': 91,
  });
  assert.deepEqual(bridgeAsset.collisionSkippedPropagateValues, {
    '2|4': 5,
  });
  assert.deepEqual(bridgeAsset.collisionAllRawPropagateValues, { 2: 96 });
  assert.deepEqual(bridgeAsset.collisionRawNifReconciliation, {
    entryName: '/ge_bridge05.NIF',
    entryBytes: 109_187,
    entrySha256:
      '9b97caaf8f7ccd6e450dfa6c1786e0ca6eaa7bb4ddd929fe2dc86d6796299727',
    entryIndexHashHex: 'cf6a0bce2fd9e1c219d458e68d4b133c',
    reconciledFieldCount: 14,
    matchedFieldCount: 14,
    mismatchCount: 0,
  });
  assert.equal(bridge.bridgeContract.semanticLabelContract.deck, null);
  assert.equal(bridge.bridgeContract.semanticLabelContract.pier, null);
  assert.equal(bridge.bridgeContract.semanticLabelContract.approachSlab, null);
  assert.equal(
    bridge.bridgeContract.collisionGateContract.rules.some((rule) => (
      rule.includes('m_bAppCulled')
    )),
    true,
  );
  assert.equal(
    mismatch.candidateRows.filter((row) => row.assetClass === 'bridge').length,
    52,
  );
});

test('E148 residuals and decisions stay open without product mutation', () => {
  const { acceptance, evidence, manifest, original } = artifacts;
  assert.deepEqual(
    evidence.findings.map((row) => row.id),
    ['E148-F01', 'E148-F02', 'E148-F03', 'E148-F04',
      'E148-F05', 'E148-F06', 'E148-F07', 'E148-F08'],
  );
  assert.equal(evidence.decisions.length, 6);
  assert.equal(evidence.implementationRequirements.length, 5);
  assert.deepEqual(
    evidence.residuals.map((row) => [
      row.id,
      row.mapsFrom,
      row.status,
      row.area,
    ]),
    [
      [
        'E148-R01',
        ['E142-R01', 'E144-R01', 'E147-R01'],
        'open',
        'original-runtime-render-and-mount-parent',
      ],
      [
        'E148-R02',
        ['E142-R07', 'E144-R02', 'E147-R02'],
        'open',
        'type7-output-pivot-gpu-and-collision',
      ],
      [
        'E148-R03',
        ['E142-R02', 'E147-R02'],
        'open',
        'bridge-semantic-labels-and-runtime-collision',
      ],
      [
        'E148-R04',
        ['E142-R03', 'E144-R03', 'E147-R03'],
        'open',
        'grounding-policy-and-visible-defect-arbitration',
      ],
      [
        'E148-R05',
        ['E144-R06', 'E147-R06'],
        'open',
        'server-client-terrain-runtime-parity',
      ],
    ],
  );
  assert.deepEqual(evidence.residualMapping, [
    {
      sourceResidualIds: ['E142-R01', 'E144-R01', 'E147-R01'],
      targetResidualId: 'E148-R01',
      disposition: 'static-transformed-runtime-carried-open',
      summary:
        'Static rotation/loader composition recovered; runtime mount parent and final original rendering remain open.',
    },
    {
      sourceResidualIds: ['E142-R07', 'E144-R02', 'E147-R02'],
      targetResidualId: 'E148-R02',
      disposition: 'static-raw-writer-recovered-runtime-carried-open',
      summary:
        'Type7 raw writer and no-terrain branch are static facts; final output matrix, pivot, GPU and collision remain open.',
    },
    {
      sourceResidualIds: ['E142-R02', 'E147-R02'],
      targetResidualId: 'E148-R03',
      disposition: 'static-join-recovered-semantics-carried-open',
      summary:
        'Bridge instances and collision templates join exactly; structural labels and authoritative runtime collision remain null/open.',
    },
    {
      sourceResidualIds: ['E142-R03', 'E144-R03', 'E147-R03'],
      targetResidualId: 'E148-R04',
      disposition: 'static-reproduction-carried-open',
      summary:
        'Mismatch/delta populations reproduce statically; visible-defect arbitration and any relocation remain open.',
    },
    {
      sourceResidualIds: ['E144-R06', 'E147-R06'],
      targetResidualId: 'E148-R05',
      disposition: 'static-archive-only-runtime-carried-open',
      summary:
        'Server raw terrain and bilinear sampling are pinned for six mapped zones; client runtime parity remains unproved.',
    },
  ]);
  assert.deepEqual(
    evidence.outOfScopeResiduals.map((row) => row.id),
    [
      'E142-R04', 'E142-R05', 'E142-R06', 'E142-R08',
      'E144-R04', 'E144-R05', 'E144-R07', 'E144-R08',
    ],
  );
  assert.equal(
    evidence.outOfScopeResiduals.every((row) => (
      row.disposition === 'untouched-out-of-scope'
    )),
    true,
  );
  assert.deepEqual(acceptance.findings, evidence.findings);
  assert.deepEqual(acceptance.decisions, evidence.decisions);
  assert.deepEqual(
    acceptance.implementationRequirements,
    evidence.implementationRequirements,
  );
  assert.deepEqual(acceptance.residuals, evidence.residuals);
  assert.equal(manifest.residualSummary.length, 5);
  assert.equal(original.readonlyBoundary.productSourceModified, false);
  assert.equal(original.readonlyBoundary.runtimeClaim, false);
  assert.equal(original.readonlyBoundary.gitWritePerformed, false);
});

test('E148 manifest self-exclusion, identities and artifact links remain coherent', () => {
  const { acceptance, evidence, manifest } = artifacts;
  assert.equal(
    manifest.generatedBy,
    'gayax-web/scripts/verify-e148-original-transform-elevation-bridge-closure.mjs',
  );
  assert.deepEqual(manifest.script, {
    path: 'gayax-web/scripts/verify-e148-original-transform-elevation-bridge-closure.mjs',
    ...fileIdentity(scriptPath),
  });
  assert.deepEqual(manifest.supportFiles, [{
    path: 'gayax-web/scripts/verify-e148-x86-direct-call-scan.mjs',
    role: 'compact-x86-length-decoder-and-span-direct-call-scanner',
    ...fileIdentity(helperPath),
  }]);
  assert.equal(
    manifest.outputDirectory,
    'gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure',
  );
  assert.equal(manifest.selfExcluded, 'manifest.json');
  assert.deepEqual(manifest.expectedFiles, expectedOutputNames);
  assert.equal(Object.hasOwn(manifest.outputs, 'manifest.json'), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    expectedOutputNames.filter((name) => name !== 'manifest.json'),
  );
  assert.deepEqual(manifest.readbackContract, {
    deterministic: true,
    byteExact: true,
    writeModeFlag: '--write',
    noArgMode: 'readback-only',
    checkedFileCount: 6,
    manifestIncludesSelf: false,
    unexpectedEntriesForbidden: true,
    nonRegularAndSymlinkEntriesForbidden: true,
    outputsExcludeManifestHash: true,
    consecutiveWriteDeterminismRequired: true,
  });
  assert.deepEqual(manifest.report, {
    logicalPath:
      'Gayax逆向知识库/06-分析轮次/2026-12-19-112-RR-06-RR-07-RR-02-E148-六映射区原版场景变换高程与桥结构语义静态闭环.md',
    outputSetMember: false,
  });
  assert.deepEqual(manifest.inputs, evidence.inputs);
  assert.deepEqual(manifest.inputSummary, evidence.inputSummary);
  assert.deepEqual(manifest.workspaceSources, evidence.workspaceSources);
  assert.deepEqual(manifest.sourceAnchors, evidence.sourceAnchors);
  assert.deepEqual(manifest.artifactIndex, acceptance.artifactIndex);
  assert.deepEqual(
    manifest.residualMapping,
    evidence.residualMapping,
  );
  assert.deepEqual(
    manifest.outOfScopeResiduals,
    evidence.outOfScopeResiduals,
  );

  const manifestOnDiskHash = sha256(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json')),
  );
  for (const fileName of expectedOutputNames) {
    const filePath = path.join(baselineDirectory, fileName);
    const raw = fs.readFileSync(filePath);
    const text = raw.toString('utf8');
    assert.equal(
      raw.equals(Buffer.from(JSON.stringify(JSON.parse(text), null, 2) + '\n',
        'utf8')),
      true,
    );
    assert.equal(text.endsWith('\n'), true);
    assert.equal(/[ \t]+$/mu.test(text), false);
    if (fileName !== 'manifest.json') {
      assert.equal(text.includes(manifestOnDiskHash), false);
      assert.deepEqual(manifest.outputs[fileName], {
        path:
          `gayax-web/output/reverse-e148-original-transform-elevation-bridge-closure/${fileName}`,
        ...fileIdentity(filePath),
      });
    }
  }
  assert.equal(
    ['manifestHash', 'manifestSha256', 'selfHash', 'selfSha256']
      .every((key) => !Object.hasOwn(manifest, key)),
    true,
  );
});

test('E148 consecutive writes are deterministic and no-arg mode is byte-exact readback', () => {
  const secondResult = runVerifier(['--write'], baselineDirectory);
  assert.equal(
    secondResult.status,
    0,
    `second write failed\nstdout=${secondResult.stdout}\nstderr=${secondResult.stderr}`,
  );
  assert.equal(secondResult.stderr, '');
  assert.equal(secondResult.stdout, firstResult.stdout);
  assert.deepEqual(hashDirectory(baselineDirectory), firstHashes);

  const readbackResult = runVerifier([], baselineDirectory);
  assert.equal(
    readbackResult.status,
    0,
    `readback failed\nstdout=${readbackResult.stdout}\nstderr=${readbackResult.stderr}`,
  );
  assert.equal(readbackResult.stderr, '');
  const readback = JSON.parse(readbackResult.stdout);
  assert.equal(readback.mode, 'readback');
  assert.deepEqual(readback.assertions, {
    total: 2_155,
    passed: 2_155,
    failed: 0,
    failedIds: [],
    uniqueIds: 2_155,
  });
  assert.deepEqual(readback.preSerializationAssertions, {
    total: 2_038,
    passed: 2_038,
    failed: 0,
    failedIds: [],
    uniqueIds: 2_038,
  });
  assert.deepEqual(readback.readback, {
    checked: 6,
    matched: 6,
    mismatches: [],
    unexpectedEntries: [],
    expectedNonRegularEntries: [],
    missingExpectedEntries: [],
    directoryError: null,
  });
  assert.deepEqual(
    readback.files,
    Object.fromEntries(expectedOutputNames.map((name) => [
      name,
      fileIdentity(path.join(baselineDirectory, name)),
    ])),
  );
  assert.deepEqual(
    { ...readback, mode: 'write' },
    JSON.parse(firstResult.stdout),
  );
  assert.deepEqual(hashDirectory(baselineDirectory), firstHashes);
});

test('E148 x86 span scanner honors instruction boundaries and rejects truncated calls', () => {
  assert.deepEqual(
    scanX86SpanDirectCalls(Buffer.from('d9e8', 'hex')).directCalls,
    [],
  );
  assert.deepEqual(
    scanX86SpanDirectCalls(Buffer.from('b8e8000000', 'hex')).directCalls,
    [],
  );
  assert.deepEqual(
    scanX86SpanDirectCalls(Buffer.from('68e8000000', 'hex')).directCalls,
    [],
  );

  const valid = scanX86SpanDirectCalls(
    Buffer.from('e80500000090', 'hex'),
    { startVa: 0x1000, endInclusive: 0x1005 },
  );
  assert.equal(valid.instructionCount, 2);
  assert.equal(valid.exactEnd, true);
  assert.deepEqual(valid.directCalls, [{
    index: 0,
    callerVa: 0x1000,
    resolvedTarget: 0x100a,
    bytesHex: 'e805000000',
  }]);
  assert.notEqual(valid.directCalls[0].resolvedTarget, 0x1005);
  assert.throws(
    () => scanX86SpanDirectCalls(Buffer.from('e8010203', 'hex')),
    RangeError,
  );
});

test('E148 exact-set readback rejects missing, extra, tampered, directory and junction entries', () => {
  const missing = copyBaseline('missing');
  fs.unlinkSync(path.join(missing, 'evidence.json'));
  const missingResult = runVerifier([], missing);
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stderr, /E148_READBACK_INCOMPLETE/u);
  assert.match(missingResult.stderr, /"reason": "missing"/u);

  const extra = copyBaseline('extra');
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  const extraResult = runVerifier([], extra);
  assert.equal(extraResult.status, 1);
  assert.match(extraResult.stderr, /pre-write output shape violation/u);

  const tampered = copyBaseline('tampered');
  const contractPath = path.join(tampered, 'acceptance-contract.json');
  const contractText = fs.readFileSync(contractPath, 'utf8');
  fs.writeFileSync(
    contractPath,
    contractText.replace('"schema"', '"Schema"'),
    'utf8',
  );
  const tamperedResult = runVerifier([], tampered);
  assert.equal(tamperedResult.status, 1);
  assert.match(tamperedResult.stderr, /"reason": "byte-mismatch"/u);

  const directoryEntry = copyBaseline('directory-entry');
  fs.unlinkSync(
    path.join(directoryEntry, 'bridge-semantics-matrix.json'),
  );
  fs.mkdirSync(
    path.join(directoryEntry, 'bridge-semantics-matrix.json'),
  );
  const directoryResult = runVerifier([], directoryEntry);
  assert.equal(directoryResult.status, 1);
  assert.match(directoryResult.stderr, /pre-write output shape violation/u);

  const linkedOutput = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(
    baselineDirectory,
    linkedOutput,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    const linkedResult = runVerifier([], linkedOutput);
    assert.equal(linkedResult.status, 1);
    assert.match(
      linkedResult.stderr,
      /output-directory-is-symlink-or-junction/u,
    );
  } finally {
    removeLink(linkedOutput);
  }
});
