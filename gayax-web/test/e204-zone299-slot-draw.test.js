import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';

import {
  ACTIVE_ABSENT_FUNCTIONS,
  ACTIVE_DISPLACEMENT_PATTERN,
  ACTIVE_EFFECTIVE_PATTERN,
  ACTIVE_LIFECYCLE_SCANS,
  ASSERTION_IDS,
  AUX_STRIDE,
  AUX_TABLE_BYTES,
  CLIENT_BINARY_PIN,
  CLIENT_IMAGE_BASE,
  CONTENT_OUTPUT_NAMES,
  DEFAULT_OUTPUT_DIRECTORY,
  E204Error,
  E204_ERROR_CODES,
  EXPECTED_CLIENT_FUNCTION_SPANS,
  EXPECTED_CONSTANT_ANCHORS,
  EXPECTED_INHERITED_UV_PROBES,
  EXPECTED_INSTRUCTION_ANCHORS,
  EXPECTED_STRING_ANCHORS,
  EXPECTED_VTABLE_ANCHORS,
  GENERATED_AT,
  ISSUE_MAPPING_STATUS,
  OPTIONAL_ANALYSIS_WORKSPACES,
  OUTPUT_LOGICAL_ROOT,
  OUTPUT_NAMES,
  OUTPUT_SCHEMAS,
  PATCH_SEEDS,
  READONLY_BOUNDARY,
  REPO_INPUT_PINS,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCHEMA_VERSION,
  SLOT_COUNT,
  SLOT_FIELDS,
  SLOT_STRIDE,
  SLOT_TABLE_BYTES,
  TERRAIN_SAMPLERS,
  analyzeClientBinary,
  artifactIdentity,
  assertNoSecretPatterns,
  assertSupportedArguments,
  buildArtifacts,
  buildInheritedUvProbes,
  canonicalize,
  cleanupActionForSelection,
  computeHeightIndex,
  computeTerrainUV,
  computeTileWorld,
  decodeFloat32Hex,
  determineTerrainMeshMode,
  evaluateMaterialEffect,
  hex,
  inspectOutputDirectory,
  lineCount,
  makeDefaultSlots,
  matchesSlotConsumer,
  parsePe,
  projectTinfo,
  rejectUnsafeOutputShape,
  round,
  selectEvictionSlot,
  sha256,
  slotOffset,
  squaredCoordinateDistance,
  stableJson,
  verifyExpectedOutputs,
  verifyObsidianReport,
  verifyPinnedFiles,
  writeArtifactsAtomically,
  writeObsidianReportAtomically,
} from '../scripts/verify-e204-zone299-slot-draw.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const verifierPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e204-zone299-slot-draw.mjs',
);
const reportPath = path.join(repoRoot, ...REPORT_RELATIVE_PATH.split('/'));
const clientBinaryPath = path.join(
  repoRoot,
  ...CLIENT_BINARY_PIN.path.split('/'),
);

function assertE204Error(callback, code, message) {
  assert.throws(callback, (error) => {
    assert.equal(error.name, 'E204Error');
    assert.equal(error.code, code);
    return true;
  }, message);
}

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
    entry.startsWith('.gayax-e204-stage-')
    || entry.startsWith(`${baseName}.gayax-e204-backup-`)
  ));
}

function reportSiblingNoise(filePath) {
  const parent = path.dirname(filePath);
  const baseName = path.basename(filePath);
  return fs.readdirSync(parent).filter((entry) => (
    entry.startsWith(`${baseName}.gayax-e204-report-stage-`)
    || entry.startsWith(`${baseName}.gayax-e204-report-backup-`)
  ));
}

function stageReportRoot(name, { omitId = null, tamperId = null } = {}) {
  const targetRoot = path.join(temporaryRoot, name);
  for (const pin of REPO_INPUT_PINS.filter((entry) => (
    entry.id !== 'client-binary'
  ))) {
    if (pin.id === omitId) continue;
    const source = path.join(repoRoot, ...pin.path.split('/'));
    const target = path.join(targetRoot, ...pin.path.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
    if (pin.id === tamperId) {
      fs.appendFileSync(target, '\n');
    }
  }
  return targetRoot;
}

function directoryLinkType() {
  return process.platform === 'win32' ? 'junction' : 'dir';
}

function runCli(argumentsList, outputDirectory, customReportPath) {
  const env = {
    ...process.env,
    GAYAX_E204_OUTPUT_DIR: outputDirectory,
  };
  if (customReportPath) {
    env.GAYAX_E204_REPORT_PATH = customReportPath;
  }
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: repoRoot,
    encoding: 'utf8',
    env,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
}

let temporaryRoot;
let baselineDirectory;
let baselineArtifacts;
let baselineHashes;

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e204-test-'));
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
    || !path.basename(resolvedRoot).startsWith('gayax-e204-test-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolvedRoot}`);
  }
  fs.rmSync(resolvedRoot, { recursive: true, force: true });
});

test('E204 metadata, schemas, readonly boundary and pure helpers stay deterministic', () => {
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
  assert.equal(Object.is(round(-0.0000004, 6), -0), true);
  assert.deepEqual(
    artifactIdentity('logical/file', Buffer.from('a\nb\n')),
    {
      path: 'logical/file',
      bytes: 4,
      lines: 2,
      sha256: sha256(Buffer.from('a\nb\n')),
    },
  );
  assert.doesNotThrow(() => assertNoSecretPatterns('{"safe":true}', 'fixture'));
  assert.throws(
    () => assertNoSecretPatterns('-----BEGIN PRIVATE KEY-----', 'fixture'),
    /model-invariant: .*secret-like pattern/u,
  );
  assert.equal(new E204Error('C', 'message').name, 'E204Error');
  assert.throws(
    () => {
      throw new E204Error('code', 'message');
    },
    /code: message/u,
  );

  assert.equal(ROUND.evidenceId, 'E204');
  assert.equal(ROUND.round, 196);
  assert.equal(ROUND.issue, 201);
  assert.deepEqual(ROUND.parentEvidenceIds, ['E198', 'E198R', 'E200', 'E202']);
  assert.equal(ROUND.routeKey, 'RR-06+RR-07+RR-02');
  assert.deepEqual(ROUND.routeIds, ['RR-06', 'RR-07', 'RR-02']);
  assert.equal(ROUND.issueMappingStatus, ISSUE_MAPPING_STATUS);
  assert.equal(
    ROUND.status,
    'static-zone299-slot-draw-and-terrain-material-consumer-'
      + 'contract-runtime-open',
  );
  assert.equal(
    ROUND.title,
    'E204 Zone 299 slot draw, resource consumption and terrain material '
      + 'contract',
  );
  assert.equal(GENERATED_AT, '2026-12-20T00:00:00.000Z');
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(CLIENT_IMAGE_BASE, 0x00400000);
  assert.equal(CLIENT_BINARY_PIN.bytes, 4337664);
  assert.equal(CLIENT_BINARY_PIN.lines, 31097);
  assert.equal(
    CLIENT_BINARY_PIN.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(REPO_INPUT_PINS.length, 5);
  assert.deepEqual(REPO_INPUT_PINS.map((pin) => pin.id), [
    'client-binary',
    'e198-report',
    'e198r-report',
    'e200-report',
    'e202-report',
  ]);
  assert.equal(Object.keys(E204_ERROR_CODES).length, 12);
  assert.equal(
    REPORT_RELATIVE_PATH,
    'Gayax逆向知识库/06-分析轮次/'
      + '2026-12-20-196-RR-06-RR-07-RR-02-E204-'
      + 'Zone299槽位绘制与地形材质消费合同静态收口.md',
  );
  assert.equal(
    OUTPUT_LOGICAL_ROOT,
    'gayax-web/output/reverse-e204-zone299-slot-draw',
  );
  assert.equal(
    DEFAULT_OUTPUT_DIRECTORY,
    path.join(
      repoRoot,
      'gayax-web',
      'output',
      'reverse-e204-zone299-slot-draw',
    ),
  );
  assert.deepEqual(OUTPUT_NAMES, [
    'evidence.json',
    'slot-draw-contract.json',
    'implementation-contract.json',
    'report.md',
    'manifest.json',
  ]);
  assert.deepEqual(CONTENT_OUTPUT_NAMES, [
    'evidence.json',
    'slot-draw-contract.json',
    'implementation-contract.json',
    'report.md',
  ]);
  assert.deepEqual(OPTIONAL_ANALYSIS_WORKSPACES, ['_work']);
  assert.deepEqual(OUTPUT_SCHEMAS, {
    'evidence.json': 'gayax.e204.evidence.v1',
    'slot-draw-contract.json': 'gayax.e204.slot-draw-contract.v1',
    'implementation-contract.json':
      'gayax.e204.implementation-contract.v1',
    'report.md': 'text/markdown',
    'manifest.json': 'gayax.e204.manifest.v1',
  });
  assert.equal(ASSERTION_IDS.length, 18);
  assert.equal(new Set(ASSERTION_IDS).size, 18);
  assert.equal(EXPECTED_CLIENT_FUNCTION_SPANS.length, 30);
  assert.equal(EXPECTED_INSTRUCTION_ANCHORS.length, 151);
  assert.equal(EXPECTED_STRING_ANCHORS.length, 14);
  assert.equal(EXPECTED_VTABLE_ANCHORS.length, 3);
  assert.equal(EXPECTED_CONSTANT_ANCHORS.length, 7);
  assert.equal(SLOT_FIELDS.length, 15);
  assert.equal(TERRAIN_SAMPLERS.length, 6);
  assert.equal(ACTIVE_ABSENT_FUNCTIONS.length, 9);
  assert.equal(ACTIVE_LIFECYCLE_SCANS.length, 3);

  assert.equal(SLOT_COUNT, 64);
  assert.equal(SLOT_STRIDE, 0x74b0);
  assert.equal(SLOT_TABLE_BYTES, 0x1d2c00);
  assert.equal(AUX_STRIDE, 0xca8);
  assert.equal(AUX_TABLE_BYTES, 0x32a00);
  assert.deepEqual(PATCH_SEEDS, [0, 8, 16, 24, 32, 40, 48, 56]);
  assert.equal(SLOT_COUNT * SLOT_STRIDE, SLOT_TABLE_BYTES);
  assert.equal(SLOT_COUNT * AUX_STRIDE, AUX_TABLE_BYTES);
  assert.equal(slotOffset(0), 0);
  assert.equal(slotOffset(63), 0x1cb750);
  for (const invalid of [-1, 64, 1.5, '1']) {
    assertE204Error(
      () => slotOffset(invalid),
      E204_ERROR_CODES.MODEL_INVARIANT,
    );
  }
  assert.equal(squaredCoordinateDistance(2, 3, 7, 1), 29);
  assert.equal(squaredCoordinateDistance(0, 0, 0xffff, 0), 4294836225);
  assert.equal(computeHeightIndex(0, 0), 0);
  assert.equal(computeHeightIndex(1, 2), 131);
  assert.equal(computeHeightIndex(64, 64), 4224);
  for (const [x, y] of [[-1, 0], [0, -1], [65, 0], [0, 65], [1.5, 0]]) {
    assertE204Error(
      () => computeHeightIndex(x, y),
      E204_ERROR_CODES.MODEL_INVARIANT,
    );
  }
  assert.deepEqual(computeTileWorld(29, 17), {
    x: 4531.25,
    y: 2656.25,
  });
  assert.deepEqual(
    computeTerrainUV({
      localChunkX: 0,
      localChunkY: 0,
      localTileX: 29,
      localTileY: 17,
    }),
    {
      zoneTileX: 29,
      zoneTileY: 17,
      localTileX: 29,
      localTileY: 17,
      uv0: { u: 0.0453125, v: 0.0265625 },
      uv1: { u: 3.625, v: 2.125 },
    },
  );
  assert.equal(
    stableJson(buildInheritedUvProbes()),
    stableJson(EXPECTED_INHERITED_UV_PROBES),
  );
  assert.equal(decodeFloat32Hex('0000a040'), 5);
  assert.equal(decodeFloat32Hex('0000A040'), 5);
  assertE204Error(
    () => decodeFloat32Hex('not-hex'),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );
  const slots = makeDefaultSlots();
  assert.equal(slots.length, 64);
  assert.notEqual(slots[0], slots[1]);
  assert.deepEqual(slots[63], {
    mainPointer: 0,
    otherContainer: 0,
    thirdObject: 0,
    x: 0,
    y: 0,
    active: 0,
  });
});

test('five pinned inputs and every PE, span, anchor, string, vtable and constant stay byte-exact', () => {
  const pins = verifyPinnedFiles(repoRoot);
  assert.equal(pins.length, 5);
  assert.equal(pins.every((pin) => pin.matched), true);
  for (const pin of pins) {
    assert.equal(pin.bytes, REPO_INPUT_PINS.find((row) => row.id === pin.id).bytes);
    assert.equal(pin.lines, REPO_INPUT_PINS.find((row) => row.id === pin.id).lines);
    assert.equal(
      pin.sha256,
      REPO_INPUT_PINS.find((row) => row.id === pin.id).sha256,
    );
  }

  const evidence = baselineArtifacts.documents['evidence.json'];
  const client = evidence.clientBinary;
  assert.equal(client.byteLength, 4337664);
  assert.equal(client.format, 'PE32/i386');
  assert.equal(client.imageBase, CLIENT_IMAGE_BASE);
  assert.equal(client.peOffset, 0x148);
  assert.equal(client.sectionCount, 5);
  assert.deepEqual(
    client.sections.map((section) => section.name),
    ['.text', '.rdata', '.data', '.data1', '.rsrc'],
  );
  assert.equal(client.spanCount, 30);
  assert.equal(
    client.spans.every((span) => span.matched),
    true,
  );
  assert.equal(new Set(client.spans.map((span) => span.id)).size, 30);
  assert.equal(new Set(client.spans.map((span) => span.name)).size, 30);
  assert.deepEqual(
    client.spans.map((span) => span.name),
    EXPECTED_CLIENT_FUNCTION_SPANS.map((span) => span.name),
  );

  assert.equal(client.anchorCount, 151);
  assert.equal(
    client.anchors.every((anchor) => anchor.matched),
    true,
  );
  const pinnedAnchors = client.anchors.filter(
    (anchor) => anchor.functionPinned,
  );
  const unpinnedAnchors = client.anchors.filter(
    (anchor) => !anchor.functionPinned,
  );
  assert.equal(pinnedAnchors.length, 136);
  assert.equal(
    pinnedAnchors.every((anchor) => (
      anchor.functionMatched === true && anchor.enclosingFunctionName !== null
    )),
    true,
  );
  assert.equal(unpinnedAnchors.length, 15);
  assert.equal(
    unpinnedAnchors.every((anchor) => (
      anchor.functionMatched === null && anchor.enclosingFunctionName === null
    )),
    true,
  );
  const unpinnedCounts = Object.fromEntries(
    [...new Set(unpinnedAnchors.map((anchor) => anchor.functionName))]
      .sort()
      .map((functionName) => [
        functionName,
        unpinnedAnchors.filter((anchor) => (
          anchor.functionName === functionName
        )).length,
      ]),
  );
  assert.deepEqual(unpinnedCounts, {
    FUN_00506bb0: 6,
    FUN_005683d0: 7,
    FUN_0057f820: 2,
  });

  assert.equal(client.stringCount, 14);
  assert.equal(
    client.strings.every((entry) => (
      entry.matched
      && entry.codeRefSites.length === 1
      && entry.codeRefSites[0].matched
    )),
    true,
  );
  const expectedStrings = {
    'chunk-field-raw-path': [
      '/zone/%03d/%c%04d%04d.raw',
      'FUN_0057b520',
    ],
    'detail-data-path': ['Data/zone/detail/%03d.dds', 'FUN_0057e650'],
    'detail-zone-path': [
      '/textures/zone/detailmap/%03d.dds',
      'FUN_0057e650',
    ],
    'base-png-data-path': ['Data/zone/map/base%03d.png', 'FUN_0057e7f0'],
    'base-png-zone-path': [
      '/textures/zone/map/base%03d.png',
      'FUN_0057e7f0',
    ],
    'base-dds-data-path': ['Data/zone/map/base%03d.dds', 'FUN_0057ead0'],
    'base-dds-zone-path': [
      '/textures/zone/map/base%03d.dds',
      'FUN_0057ead0',
    ],
    'lighting-data-path': ['Data/zone/map/lg%03d.dds', null],
    'lighting-zone-path': ['/textures/zone/map/lg%03d.dds', null],
    'lay-data-path': ['Data/zone/%03d/lay%04d%04d.raw', null],
    'lay-zone-path': ['/zone/%03d/lay%04d%04d.raw', null],
    'ground-name': ['ground', 'FUN_0057fd30'],
    'high-data-path': ['Data/zone/high.dds', 'FUN_00578720'],
    'high-zone-path': ['/zone/detail/high.dds', 'FUN_00578720'],
  };
  assert.deepEqual(Object.keys(expectedStrings), client.strings.map((entry) => entry.id));
  for (const entry of client.strings) {
    const [value, enclosingFunctionName] = expectedStrings[entry.id];
    assert.equal(entry.actualValue, value);
    assert.equal(entry.bytes, value.length + 1);
    assert.equal(entry.codeRefSites[0].enclosingFunctionName, enclosingFunctionName);
    assert.equal(entry.codeRefSites[0].targetVa, entry.va);
  }

  assert.equal(client.vtableCount, 3);
  assert.equal(client.vtables.every((entry) => entry.matched), true);
  assert.deepEqual(
    client.vtables.map((entry) => entry.id),
    ['terrain-group-vtable', 'terrain-container-vtable', 'terrain-mesh-vtable'],
  );
  assert.equal(client.vtables.every((entry) => entry.dwords.length === 8), true);

  assert.equal(client.constantCount, 7);
  assert.equal(
    client.constants.every((entry) => (
      entry.matched && entry.float32Matched
    )),
    true,
  );
  const constants = Object.fromEntries(
    client.constants.map((entry) => [entry.id, entry.float32]),
  );
  assert.equal(constants['tile-world-size'], 156.25);
  assert.equal(constants['world-scale-and-height-bias'], 10000);
  assert.equal(constants['uv0-zone-scale'], Math.fround(1 / 640));
  assert.equal(constants['height-mean-inverse'], Math.fround(1 / 4225));
  assert.equal(constants['uv1-tile-scale'], 0.125);
  assert.equal(constants['uv1-vertex-step'], 8);
  assert.equal(constants['uv1-one-over-64'], 0.015625);
  const distanceAnchor = client.anchors.find(
    (anchor) => anchor.id === 'material_distance_push',
  );
  assert.equal(distanceAnchor.bytesHex, '680000a040');
  assert.equal(decodeFloat32Hex(distanceAnchor.bytesHex.slice(2)), 5);
});

test('input drift and malformed PE structures fail closed while byte drift is observable', () => {
  const clientBinaryPathLocal = clientBinaryPath;
  const driftBinary = path.join(temporaryRoot, 'drift-client.bin');
  fs.writeFileSync(driftBinary, 'drift');
  assertE204Error(
    () => verifyPinnedFiles(repoRoot, driftBinary),
    E204_ERROR_CODES.INPUT_PIN_MISMATCH,
  );

  const absentRoot = path.join(temporaryRoot, 'absent-report-root');
  assertE204Error(
    () => verifyPinnedFiles(absentRoot, clientBinaryPathLocal),
    E204_ERROR_CODES.INPUT_MISSING,
  );

  const omittedRoot = stageReportRoot('omitted-report-root', {
    omitId: 'e200-report',
  });
  assertE204Error(
    () => verifyPinnedFiles(omittedRoot, clientBinaryPathLocal),
    E204_ERROR_CODES.INPUT_MISSING,
  );

  const tamperedRoot = stageReportRoot('tampered-report-root', {
    tamperId: 'e198-report',
  });
  assertE204Error(
    () => verifyPinnedFiles(tamperedRoot, clientBinaryPathLocal),
    E204_ERROR_CODES.INPUT_PIN_MISMATCH,
  );
  assertE204Error(
    () => buildArtifacts(tamperedRoot, clientBinaryPathLocal),
    E204_ERROR_CODES.INPUT_PIN_MISMATCH,
  );

  const binaryBytes = fs.readFileSync(clientBinaryPathLocal);
  const parsed = parsePe(binaryBytes);
  assert.equal(parsed.peOffset, 0x148);
  const peOffset = parsed.peOffset;
  const optionalOffset = peOffset + 24;
  const sectionTable = optionalOffset + binaryBytes.readUInt16LE(peOffset + 20);

  assertE204Error(
    () => parsePe(Buffer.alloc(8)),
    E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
  );
  for (const [label, mutate] of [
    ['MZ signature', (buffer) => buffer.write('XX', 0, 'ascii')],
    ['PE signature', (buffer) => buffer.write('XX', peOffset, 'ascii')],
    ['machine', (buffer) => buffer.writeUInt16LE(0x8664, peOffset + 4)],
    ['PE optional magic', (buffer) => buffer.writeUInt16LE(0x020b, optionalOffset)],
    ['image base', (buffer) => buffer.writeUInt32LE(0x00400001, optionalOffset + 28)],
    ['section count', (buffer) => buffer.writeUInt16LE(0, peOffset + 6)],
    ['section table range', (buffer) => buffer.writeUInt16LE(0x7fff, peOffset + 20)],
    ['section raw range', (buffer) => buffer.writeUInt32LE(0x7fffffff, sectionTable + 16)],
  ]) {
    const mutated = Buffer.from(binaryBytes);
    mutate(mutated);
    assertE204Error(
      () => parsePe(mutated),
      E204_ERROR_CODES.BINARY_STRUCTURE_INVALID,
      label,
    );
  }

  const spanMutated = Buffer.from(binaryBytes);
  const spanImage = parsePe(spanMutated);
  const firstSpan = EXPECTED_CLIENT_FUNCTION_SPANS[0];
  const spanOffset = spanImage.vaToOffset(firstSpan.startVa);
  spanMutated[spanOffset] ^= 0xff;
  const spanClient = analyzeClientBinary(spanMutated);
  assert.equal(spanClient.spans[0].matched, false);
  assert.equal(spanClient.spanCount, 30);

  const anchorMutated = Buffer.from(binaryBytes);
  const anchorImage = parsePe(anchorMutated);
  const firstAnchor = EXPECTED_INSTRUCTION_ANCHORS[0];
  const anchorOffset = anchorImage.vaToOffset(firstAnchor.va);
  anchorMutated[anchorOffset] ^= 0xff;
  const anchorClient = analyzeClientBinary(anchorMutated);
  assert.deepEqual(
    anchorClient.spans
      .filter((span) => !span.matched)
      .map((span) => span.name),
    [firstSpan.name],
  );
  assert.equal(
    anchorClient.anchors.find((anchor) => anchor.id === firstAnchor.id).matched,
    false,
  );
});

test('active lifecycle scans and consumer boundaries never invent an active draw gate', () => {
  const client = baselineArtifacts.documents['evidence.json'].clientBinary;
  const active = client.activeLifecycle;
  assert.equal(ACTIVE_DISPLACEMENT_PATTERN, 'a8320000');
  assert.equal(ACTIVE_EFFECTIVE_PATTERN, '9c320000');
  assert.deepEqual(
    active.scans.map((scan) => ({
      functionName: scan.functionName,
      patternHex: scan.patternHex,
      actualSiteHex: scan.actualSiteHex,
      matched: scan.matched,
    })),
    [
      {
        functionName: 'FUN_0057b010',
        patternHex: 'a8320000',
        actualSiteHex: [
          '0x0057b0a8',
          '0x0057b0b2',
          '0x0057b232',
          '0x0057b26d',
          '0x0057b2c0',
          '0x0057b2ca',
        ],
        matched: true,
      },
      {
        functionName: 'FUN_0057dde0',
        patternHex: 'a8320000',
        actualSiteHex: ['0x0057e1ca', '0x0057e1df'],
        matched: true,
      },
      {
        functionName: 'FUN_00586160',
        patternHex: '9c320000',
        actualSiteHex: ['0x005861de'],
        matched: true,
      },
    ],
  );
  assert.equal(active.scans.map((scan) => scan.actualSites.length).join(',') === '6,2,1', true);
  assert.equal(active.globalDirectScan.matched, true);
  assert.deepEqual(active.globalDirectScan.actualSiteHex, [
    '0x0057b0a8',
    '0x0057b0b2',
    '0x0057b232',
    '0x0057b26d',
    '0x0057b2c0',
    '0x0057b2ca',
    '0x0057e1ca',
    '0x0057e1df',
  ]);
  assert.equal(active.globalDirectScan.actualSites.length, 8);
  assert.deepEqual(
    active.absentFunctions.map((entry) => entry.functionName),
    ACTIVE_ABSENT_FUNCTIONS,
  );
  assert.equal(
    active.absentFunctions.every((entry) => (
      entry.matched && entry.absent && entry.actualSites.length === 0
    )),
    true,
  );
  assert.match(active.addressSemantics, /displacement-byte addresses/u);

  const contract = baselineArtifacts.documents['slot-draw-contract.json'];
  assert.match(contract.activeLifecycleContract.conclusion, /not proven.*draw gate/u);
  assert.equal(contract.activeLifecycleContract.activeWrites.length, 3);
  assert.equal(contract.activeDrawBoundary.proven.length, 3);
  assert.equal(contract.activeDrawBoundary.notProven.length, 7);

  assert.equal(
    TERRAIN_SAMPLERS.every((entry) => entry.activeRead === false),
    true,
  );
  assert.equal(
    matchesSlotConsumer(
      { mainPointer: 1, x: 41, y: 99, active: 0 },
      41,
      99,
    ),
    true,
  );
  assert.equal(
    matchesSlotConsumer(
      { mainPointer: 1, x: 41, y: 99, active: 1 },
      41,
      99,
    ),
    true,
  );
  assert.equal(
    matchesSlotConsumer(
      { mainPointer: 0, x: 41, y: 99, active: 1 },
      41,
      99,
    ),
    false,
  );
  assert.equal(
    matchesSlotConsumer(
      { mainPointer: 1, x: 41, y: 98, active: 1 },
      41,
      99,
    ),
    false,
  );
  assertE204Error(
    () => matchesSlotConsumer(
      { mainPointer: 1, x: 0x10000, y: 0, active: 1 },
      0,
      0,
    ),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );
});

test('64-slot layout, eviction and cleanup models preserve every boundary case', () => {
  const expectedFields = [
    ['mainPointer', 0x00, 4],
    ['otherContainer', 0x04, 4],
    ['thirdObject', 0x08, 4],
    ['chunkX', 0x0c, 2],
    ['chunkY', 0x0e, 2],
    ['heightBuffer', 0x10, 0x2102],
    ['tinfoLookupBase', 0x2112, null],
    ['trackedTypeArray', 0x3254, null],
    ['trackedTypeCount', 0x329c, 4],
    ['grassCount', 0x32a0, 4],
    ['grassArray', 0x32a4, 4],
    ['activeMembership', 0x32a8, 1],
    ['waterBuffer', 0x32aa, 0x2102],
    ['fieldBuffer', 0x53ac, 0x2102],
    ['fieldValid', 0x74ae, 1],
  ];
  assert.deepEqual(
    SLOT_FIELDS.map((field) => [field.name, field.offset, field.width]),
    expectedFields,
  );
  const fieldByName = Object.fromEntries(
    SLOT_FIELDS.map((field) => [field.name, field]),
  );
  assert.equal(fieldByName.heightBuffer.width, 65 * 65 * 2);
  assert.equal(fieldByName.waterBuffer.width, 65 * 65 * 2);
  assert.equal(fieldByName.fieldBuffer.width, 65 * 65 * 2);
  assert.equal(
    fieldByName.fieldBuffer.offset + fieldByName.fieldBuffer.width,
    fieldByName.fieldValid.offset,
  );
  assert.equal(fieldByName.fieldValid.offset + 1, 0x74af);
  assert.equal(0x74af < SLOT_STRIDE, true);
  assert.match(fieldByName.thirdObject.provenUse, /writer open/u);
  assert.match(fieldByName.activeMembership.provenUse, /not proven draw gate/u);

  const firstEmpty = makeDefaultSlots();
  for (const slot of firstEmpty) {
    slot.mainPointer = 1;
    slot.x = 10;
    slot.y = 20;
  }
  firstEmpty[5].mainPointer = 0;
  firstEmpty[5].active = 1;
  firstEmpty[9].mainPointer = 0;
  firstEmpty[9].active = 1;
  const firstEmptyResult = selectEvictionSlot(firstEmpty, 400, 500);
  assert.equal(firstEmptyResult.index, 5);
  assert.equal(firstEmptyResult.selection, 'first-empty');
  assert.equal(firstEmptyResult.selectedActive, true);
  assert.equal(firstEmptyResult.slot0Fallback, false);

  const activeFarther = makeDefaultSlots();
  for (const slot of activeFarther) {
    slot.mainPointer = 1;
    slot.x = 10;
    slot.y = 0;
  }
  activeFarther[30].x = 500;
  activeFarther[30].active = 1;
  const activeFartherResult = selectEvictionSlot(activeFarther, 0, 0);
  assert.equal(activeFartherResult.index, 0);
  assert.equal(activeFartherResult.slot0Fallback, true);
  assert.equal(activeFartherResult.distance, 100);

  const tieOrder = makeDefaultSlots();
  for (const slot of tieOrder) {
    slot.mainPointer = 1;
    slot.x = 1;
    slot.y = 0;
  }
  tieOrder[0].x = 10;
  tieOrder[0].y = 0;
  tieOrder[0].active = 1;
  tieOrder[20].x = 0;
  tieOrder[20].y = 10;
  tieOrder[21].x = 200;
  tieOrder[21].y = 0;
  tieOrder[40].x = 0;
  tieOrder[40].y = 200;
  const tieOrderResult = selectEvictionSlot(tieOrder, 0, 0);
  assert.equal(tieOrderResult.index, 21);
  assert.equal(tieOrderResult.distance, 40000);
  assert.equal(tieOrderResult.slot0Fallback, false);
  assert.equal(tieOrderResult.selectedActive, false);

  const model = baselineArtifacts.documents['evidence.json'].slotModel;
  assert.deepEqual(model.evictionCases.firstEmptyEmptyTable, {
    index: 0,
    selection: 'first-empty',
    distance: 50000,
    slot0Fallback: false,
    selectedActive: false,
  });
  assert.equal(model.evictionCases.firstEmptyIgnoresActive.index, 17);
  assert.equal(model.evictionCases.firstEmptyIgnoresActive.selectedActive, true);
  assert.equal(model.evictionCases.fullTableSlot0ActiveFallback.index, 0);
  assert.equal(model.evictionCases.fullTableSlot0ActiveFallback.distance, 200);
  assert.equal(model.evictionCases.fullTableSlot0ActiveFallback.slot0Fallback, true);
  assert.equal(model.evictionCases.fullTableTieKeepsSlot0.index, 0);
  assert.equal(model.evictionCases.fullTableTieKeepsSlot0.distance, 100);
  assert.equal(model.evictionCases.fullTableGreatestInactive.index, 40);
  assert.equal(model.evictionCases.fullTableGreatestInactive.distance, 40000);

  assert.deepEqual(
    cleanupActionForSelection({ mainPointer: 0, x: 5, y: 6 }),
    {
      action: 'none',
      invokeDde0: false,
      movesPendingIndexToReady: false,
      mainReleasePath: 'none',
      removesMain: false,
      removesOtherContainer: false,
      removesThirdObject: false,
      clearsActive: false,
      clearMainPointer: false,
      retainXy: true,
    },
  );
  assert.deepEqual(
    cleanupActionForSelection({ mainPointer: 0x1000, x: 0, y: 7 }),
    {
      action: 'evict-main-only',
      invokeDde0: false,
      movesPendingIndexToReady: false,
      mainReleasePath: 'FUN_00586160-zone+0xc-vtable+0xa0',
      removesMain: true,
      removesOtherContainer: false,
      removesThirdObject: false,
      clearsActive: false,
      clearMainPointer: true,
      retainXy: true,
    },
  );
  assert.deepEqual(
    cleanupActionForSelection({ mainPointer: 0x1000, x: 7, y: 0 }),
    {
      action: 'dde0-cleanup',
      invokeDde0: true,
      movesPendingIndexToReady: true,
      mainReleasePath: 'FUN_0057dde0-zone+0x4-vtable+0xa0',
      removesMain: true,
      removesOtherContainer: true,
      removesThirdObject: true,
      clearsActive: true,
      clearMainPointer: true,
      retainXy: true,
    },
  );
  assertE204Error(
    () => cleanupActionForSelection({ mainPointer: 1, x: -1, y: 0 }),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );
  assertE204Error(
    () => selectEvictionSlot(makeDefaultSlots().slice(0, 63), 0, 0),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );

  const contract = baselineArtifacts.documents['slot-draw-contract.json'];
  assert.equal(contract.slotLayout.slotCount, 64);
  assert.equal(contract.slotLayout.slotStride, 0x74b0);
  assert.equal(contract.evictionContract.functionName, 'FUN_00586160');
  assert.equal(contract.cleanupContract.functionName, 'FUN_0057dde0');
  assert.equal(contract.cleanupContract.grassFieldOffsets.recordStride, 0x94);
  assert.match(contract.cleanupContract.thirdObjectBoundary, /writer remains open/u);
});

test('terrain mode, height indexing, UV probes and material effects keep their branches separate', () => {
  const full5 = determineTerrainMeshMode({ modeFlag: 0, terrainLayer: 5 });
  const full0 = determineTerrainMeshMode({ modeFlag: 0, terrainLayer: 0 });
  const patch5 = determineTerrainMeshMode({ modeFlag: 1, terrainLayer: 5 });
  const patch0 = determineTerrainMeshMode({ modeFlag: '1', terrainLayer: 0 });
  assert.equal(full5.runtimeModeFlag, 0);
  assert.equal(full5.terrainLayer, 5);
  assert.equal(full5.geometry.kind, '65x65-single-mesh');
  assert.equal(full5.geometry.builder, 'FUN_0057ee20');
  assert.deepEqual(full5.geometry.heightSource, {
    kind: '65x65-row-major',
    verticesPerAxis: 65,
    vertexCount: 4225,
    indexFormula: 'localY*65+localX',
  });
  assert.deepEqual(full5.textureProfile, {
    base: {
      loader: 'FUN_0057e7f0',
      format: 'png',
      path: 'Data/zone/map/base%03d.png',
    },
    layeredDds: false,
    layerMask: null,
    detail: null,
    lighting: null,
  });
  assert.equal(full0.geometry.kind, full5.geometry.kind);
  assert.equal(full0.terrainLayer, 0);
  assert.equal(patch5.runtimeModeFlag, 1);
  assert.equal(patch5.terrainLayer, 5);
  assert.equal(patch5.geometry.kind, '8x8-patch-grid');
  assert.equal(patch5.geometry.builder, 'FUN_0057f290');
  assert.equal(patch5.geometry.patchCount, 64);
  assert.equal(patch5.geometry.verticesPerPatch, 81);
  assert.equal(patch5.geometry.heightWindowPerPatch, 81);
  assert.deepEqual(patch5.geometry.patchSeeds, PATCH_SEEDS);
  assert.equal(
    patch5.geometry.heightWindowIndexFormula,
    '(patchTileY+patchLocalY)*65+(patchTileX+patchLocalX)',
  );
  assert.equal(patch5.geometry.heightSource.indexFormula, 'localY*65+localX');
  assert.deepEqual(patch5.textureProfile.base, {
    loader: 'FUN_0057ead0',
    format: 'dds',
    path: 'Data/zone/map/base%03d.dds',
  });
  assert.equal(patch5.textureProfile.layeredDds, true);
  assert.equal(patch5.textureProfile.layerMask.lowNibbleOnly, true);
  assert.equal(
    patch5.textureProfile.layerMask.path,
    'Data/zone/%03d/lay%04d%04d.raw',
  );
  assert.deepEqual(patch5.textureProfile.detail.paths, [
    'Data/zone/detail/%03d.dds',
    '/textures/zone/detailmap/%03d.dds',
  ]);
  assert.equal(patch5.textureProfile.lighting.terrainLayerField, 'config+0x2b4');
  assert.equal(patch5.textureProfile.lighting.layer5Path, 'Data/zone/map/lg%03d.dds');
  assert.equal(patch5.textureProfile.lighting.nonLayer5Fallback, 'FUN_0057f6c0');
  assert.equal(patch0.geometry.kind, patch5.geometry.kind);
  assert.equal(patch0.terrainLayer, 0);
  assertE204Error(
    () => determineTerrainMeshMode({ modeFlag: 1, terrainLayer: -1 }),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );
  assertE204Error(
    () => determineTerrainMeshMode({ modeFlag: 1, terrainLayer: 1.5 }),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );

  assert.equal(
    computeHeightIndex(24 + 8, 32 + 8),
    (32 + 8) * 65 + (24 + 8),
  );
  assert.equal(computeHeightIndex(24 + 8, 32 + 8), 2632);
  const probes = buildInheritedUvProbes();
  assert.deepEqual(probes, EXPECTED_INHERITED_UV_PROBES);
  assert.equal(probes.horizontalChunkSeam.uv0Continuous, true);
  assert.equal(probes.verticalChunkSeam.uv0Continuous, true);
  assert.equal(probes.patchOverlap.uv0Equal, true);
  assert.equal(probes.patchOverlap.uv1Equal, true);
  assert.deepEqual(probes.counts, {
    singleChunkVertices: 4225,
    singleZoneComposedVertices: 422500,
    uniqueZoneVertices: 410881,
    seamOverlapWrites: 11619,
  });

  assert.deepEqual(projectTinfo(0), {
    raw: 0,
    materialGroup: 0,
    terrainType: 0,
  });
  assert.deepEqual(projectTinfo(45), {
    raw: 45,
    materialGroup: 5,
    terrainType: 5,
  });
  assert.deepEqual(projectTinfo(0xff), {
    raw: 255,
    materialGroup: 7,
    terrainType: 7,
  });
  assertE204Error(
    () => projectTinfo(256),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );
  assert.deepEqual(
    evaluateMaterialEffect({
      previousType: 0,
      tinfoByte: 5,
      scenePresent: false,
      sceneHasType35: true,
    }),
    {
      projection: { raw: 5, materialGroup: 0, terrainType: 5 },
      called: false,
      reason: 'scene-absent',
      objectType: 0x35,
      code: null,
      distance: null,
    },
  );
  assert.equal(
    evaluateMaterialEffect({
      previousType: 2,
      tinfoByte: 2,
      scenePresent: true,
      sceneHasType35: true,
    }).called,
    false,
  );
  assert.equal(
    evaluateMaterialEffect({
      previousType: 5,
      tinfoByte: 0x2d,
      scenePresent: true,
      sceneHasType35: false,
    }).called,
    false,
  );
  assert.deepEqual(
    evaluateMaterialEffect({
      previousType: 2,
      tinfoByte: 0x2d,
      scenePresent: true,
      sceneHasType35: false,
    }),
    {
      projection: { raw: 45, materialGroup: 5, terrainType: 5 },
      called: true,
      reason: 'water-type-5',
      objectType: 0x35,
      code: 3,
      distance: 0,
    },
  );
  assert.deepEqual(
    evaluateMaterialEffect({
      previousType: 5,
      tinfoByte: 0x1e,
      scenePresent: true,
      sceneHasType35: true,
    }),
    {
      projection: { raw: 30, materialGroup: 3, terrainType: 6 },
      called: true,
      reason: 'non-water-with-scene-type-35',
      objectType: 0x35,
      code: 4,
      distance: 5,
    },
  );
  assert.equal(
    evaluateMaterialEffect({
      previousType: 5,
      tinfoByte: 0x1e,
      scenePresent: true,
      sceneHasType35: false,
    }).called,
    false,
  );
  assertE204Error(
    () => evaluateMaterialEffect({
      previousType: 0,
      tinfoByte: 999,
      scenePresent: true,
      sceneHasType35: false,
    }),
    E204_ERROR_CODES.MODEL_INVARIANT,
  );

  const contract = baselineArtifacts.documents['slot-draw-contract.json'];
  assert.equal(contract.terrainMeshContract.runtimeModeGlobal, '0x00806a19');
  assert.equal(contract.terrainMeshContract.terrainLayerField, 'config+0x2b4');
  assert.equal(contract.terrainMeshContract.modelModes.patchLayer0.geometry.kind, '8x8-patch-grid');
  assert.equal(contract.materialContract.modelEffects.waterType5.distance, 0);
  assert.equal(contract.materialContract.modelEffects.nonWaterWithSceneType35.distance, 5);
});

test('resource paths, sampler fields and vtable/constant bindings remain exact', () => {
  const client = baselineArtifacts.documents['evidence.json'].clientBinary;
  const stringFunctions = Object.fromEntries(
    client.strings.map((entry) => [
      entry.id,
      entry.codeRefSites[0].enclosingFunctionName,
    ]),
  );
  assert.equal(stringFunctions['chunk-field-raw-path'], 'FUN_0057b520');
  assert.equal(stringFunctions['detail-data-path'], 'FUN_0057e650');
  assert.equal(stringFunctions['detail-zone-path'], 'FUN_0057e650');
  assert.equal(stringFunctions['base-png-data-path'], 'FUN_0057e7f0');
  assert.equal(stringFunctions['base-png-zone-path'], 'FUN_0057e7f0');
  assert.equal(stringFunctions['base-dds-data-path'], 'FUN_0057ead0');
  assert.equal(stringFunctions['base-dds-zone-path'], 'FUN_0057ead0');
  assert.equal(stringFunctions['lighting-data-path'], null);
  assert.equal(stringFunctions['lighting-zone-path'], null);
  assert.equal(stringFunctions['lay-data-path'], null);
  assert.equal(stringFunctions['lay-zone-path'], null);
  assert.equal(stringFunctions['ground-name'], 'FUN_0057fd30');
  assert.equal(stringFunctions['high-data-path'], 'FUN_00578720');
  assert.equal(stringFunctions['high-zone-path'], 'FUN_00578720');

  const expectedSamplers = [
    {
      id: 'h-bilinear',
      functionName: 'FUN_00580ed0',
      field: '/h',
      bufferOffset: 0x10,
      interpolation: 'bilinear',
      elementType: 'uint16',
      gate: null,
      activeRead: false,
    },
    {
      id: 'h-nearest',
      functionName: 'FUN_005810b0',
      field: '/h',
      bufferOffset: 0x10,
      interpolation: 'nearest',
      elementType: 'uint16',
      gate: null,
      activeRead: false,
    },
    {
      id: 'w-bilinear',
      functionName: 'FUN_00581680',
      field: '/w',
      bufferOffset: 0x32aa,
      interpolation: 'bilinear',
      elementType: 'uint16',
      gate: null,
      activeRead: false,
    },
    {
      id: 'f-bilinear',
      functionName: 'FUN_00581480',
      field: '/f',
      bufferOffset: 0x53ac,
      interpolation: 'bilinear',
      elementType: 'uint16',
      gate: '+0x74ae',
      activeRead: false,
    },
    {
      id: 'tinfo-direct',
      functionName: 'FUN_00584a30',
      field: '/t',
      bufferOffset: 0x2112,
      interpolation: 'exact-byte',
      elementType: 'uint8',
      gate: null,
      activeRead: false,
    },
    {
      id: 'material-tinfo',
      functionName: 'FUN_00584b30',
      field: '/t',
      bufferOffset: 0x2112,
      interpolation: 'exact-byte',
      elementType: 'uint8',
      gate: null,
      activeRead: false,
    },
  ];
  assert.deepEqual(TERRAIN_SAMPLERS, expectedSamplers);

  const contract = baselineArtifacts.documents['slot-draw-contract.json'];
  assert.equal(contract.terrainSamplerContract.activeRead, false);
  assert.match(contract.terrainSamplerContract.lookupRule, /mainPointer!=0/u);
  assert.deepEqual(contract.resourcePathContract.floorPathConsumerBindings, {
    chunkFields: 'FUN_0057b520',
    basePng: 'FUN_0057e7f0',
    baseDds: 'FUN_0057ead0',
    detailDds: 'FUN_0057e650',
    lightingDispatch: 'FUN_0057f820',
    lightingFallback: 'FUN_0057f6c0',
    layMaskInheritedEvidence: 'FUN_0057fbd0 (E198/E200)',
    highDetailInheritedContext: 'FUN_00578720',
  });
  for (const entry of contract.resourcePathContract.strings) {
    if (isInheritedString(entry.id)) {
      assert.match(entry.bindingBasis, /inherited/u);
    } else {
      assert.match(entry.bindingBasis, /inside pinned/u);
    }
  }
  assert.equal(
    contract.resourcePathContract.strings.find(
      (entry) => entry.id === 'lighting-data-path',
    ).bindingBasis,
    'direct code reference in FUN_0057f820; function body inherited from E198R/E200',
  );
  assert.equal(
    contract.resourcePathContract.strings.find(
      (entry) => entry.id === 'lay-zone-path',
    ).bindingBasis,
    'direct code reference in FUN_0057fbd0; function body inherited from E198/E200',
  );
  assert.equal(
    contract.materialContract.effectRule.typeChangedNon5WithoutSceneType35,
    'no effect call',
  );
  assert.equal(contract.materialContract.effectRule.firstThreeSceneObjects.includes('0x35'), true);
});

function isInheritedString(id) {
  return ['lighting-data-path', 'lighting-zone-path', 'lay-data-path', 'lay-zone-path']
    .includes(id);
}

test('evidence, contracts, manifest and Obsidian report stay synchronized', () => {
  const evidence = baselineArtifacts.documents['evidence.json'];
  const slotContract = baselineArtifacts.documents['slot-draw-contract.json'];
  const implementation =
    baselineArtifacts.documents['implementation-contract.json'];
  const manifest = baselineArtifacts.documents['manifest.json'];

  assert.equal(evidence.schema, 'gayax.e204.evidence.v1');
  assert.equal(evidence.evidenceId, 'E204');
  assert.equal(evidence.round, 196);
  assert.equal(evidence.issue, 201);
  assert.equal(evidence.issueMappingStatus, ISSUE_MAPPING_STATUS);
  assert.equal(evidence.routeKey, 'RR-06+RR-07+RR-02');
  assert.deepEqual(evidence.parentEvidenceIds, ['E198', 'E198R', 'E200', 'E202']);
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.originalParityClaimed, false);
  assert.equal(evidence.inputPinCount, 5);
  assert.deepEqual(evidence.readonlyBoundary, READONLY_BOUNDARY);
  assert.deepEqual(evidence.assertions, {
    total: 18,
    passed: 18,
    failed: 0,
    ids: ASSERTION_IDS,
  });
  assert.deepEqual(evidence.totals, {
    inputPins: 5,
    clientFunctionSpans: 30,
    clientInstructionAnchors: 151,
    pinnedSpanInstructionAnchors: 136,
    unpinnedFunctionInstructionAnchors: 15,
    resourceStrings: 14,
    stringCodeRefSites: 14,
    vtableAnchors: 3,
    constantAnchors: 7,
    activeRawSites: 9,
    globalActiveDisplacementSites: 8,
    openResiduals: 7,
    assertions: 18,
  });
  assert.equal(evidence.openBoundary.length, 7);
  assert.equal(slotContract.evidenceId, 'E204');
  assert.equal(slotContract.schema, 'gayax.e204.slot-draw-contract.v1');
  assert.equal(slotContract.staticOnly, true);
  assert.equal(slotContract.runtimeClaim, false);
  assert.equal(slotContract.originalParityClaimed, false);
  assert.equal(slotContract.inheritedUvContract.matched, true);
  assert.equal(slotContract.activeDrawBoundary.notProven.length, 7);

  assert.equal(implementation.schema, 'gayax.e204.implementation-contract.v1');
  assert.equal(implementation.staticOnly, true);
  assert.equal(implementation.runtimeClaim, false);
  assert.equal(implementation.originalParityClaimed, false);
  assert.equal(implementation.requirements.length, 9);
  assert.equal(implementation.dependencyOrder.length, 8);
  assert.equal(implementation.residuals.length, 7);
  assert.equal(
    implementation.residuals.every((entry) => entry.status === 'open'),
    true,
  );
  assert.deepEqual(
    implementation.residuals.map((entry) => entry.id),
    [
      'E204-RES-01',
      'E204-RES-02',
      'E204-RES-03',
      'E204-RES-04',
      'E204-RES-05',
      'E204-RES-06',
      'E204-RES-07',
    ],
  );
  assert.equal(implementation.prohibitedClaims.length, 8);
  assert.equal(implementation.acceptance.commands.length, 6);
  assert.equal(implementation.acceptance.requiredFixtures.length, 10);
  assert.deepEqual(implementation.assertionSummary, {
    total: 18,
    passed: 18,
    failed: 0,
    ids: ASSERTION_IDS,
  });
  assert.deepEqual(implementation.totals, evidence.totals);
  assert.deepEqual(implementation.report, {
    path: REPORT_RELATIVE_PATH,
    outputName: 'report.md',
    outputSetMember: true,
    externalCopyByteIdentical: true,
  });

  assert.equal(manifest.schema, 'gayax.e204.manifest.v1');
  assert.equal(manifest.evidenceId, 'E204');
  assert.equal(manifest.hashAlgorithm, 'sha256');
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
  assert.equal(manifest.productChangesApplied, false);
  assert.equal(manifest.inputPinCount, 5);
  assert.equal(manifest.fileCount, 5);
  assert.equal(manifest.contentFileCount, 4);
  assert.deepEqual(manifest.expectedFiles, OUTPUT_NAMES);
  assert.deepEqual(manifest.contentFiles, CONTENT_OUTPUT_NAMES);
  assert.deepEqual(manifest.optionalAnalysisWorkspaces, ['_work']);
  assert.deepEqual(manifest.assertions, evidence.assertions);
  assert.deepEqual(manifest.totals, evidence.totals);
  assert.deepEqual(manifest.report, {
    path: REPORT_RELATIVE_PATH,
    outputName: 'report.md',
    outputSetMember: true,
    externalCopyByteIdentical: true,
  });
  assert.deepEqual(
    Object.keys(manifest.files).sort(),
    [...CONTENT_OUTPUT_NAMES].sort(),
  );
  assert.equal('manifest.json' in manifest.files, false);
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

  const baselineReadback = verifyExpectedOutputs(
    baselineDirectory,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(baselineReadback.checked, 5);
  assert.equal(baselineReadback.matched, 5);
  assert.equal(baselineReadback.entries.every((entry) => entry.matched), true);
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
  assert.equal(
    reportBuffer.equals(baselineArtifacts.expectedBuffers['report.md']),
    true,
  );
  const reportIdentity = verifyObsidianReport(reportPath, baselineArtifacts);
  assert.deepEqual(reportIdentity, {
    path: REPORT_RELATIVE_PATH,
    ...baselineHashes['report.md'],
  });
  const report = reportBuffer.toString('utf8');
  assert.match(report, /E204/u);
  assert.match(report, /18\/18/u);
  assert.match(report, /64 × 0x74b0 = 0x1d2c00/u);
  assert.match(report, /active==1/u);
  assert.match(report, /\+0x32a8/u);
  assert.match(report, /DAT_00806a19/u);
  assert.match(report, /TerrainLayer/u);
  assert.match(report, /lg%03d\.dds/u);
  assert.match(report, /\+0x74ae/u);
  assert.match(report, /\(byte>>3\)&7/u);
  assert.match(report, /4225/u);
  assert.match(report, /422500/u);
  assert.match(report, /410881/u);
  assert.match(report, /11619/u);
  assert.match(report, /运行态/u);
  assert.match(report, /5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a/u);
});

test('output drift, tampering and unsafe shapes fail closed', () => {
  const extra = copyOutput('extra');
  fs.writeFileSync(path.join(extra, 'extra.txt'), 'unexpected\n');
  assert.deepEqual(inspectOutputDirectory(extra).unexpectedEntries, ['extra.txt']);
  assertE204Error(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(extra)),
    E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
  );
  assertE204Error(
    () => verifyExpectedOutputs(
      extra,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
  );
  assertE204Error(
    () => writeArtifactsAtomically(extra, baselineArtifacts),
    E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
  );
  assert.deepEqual(outputHashes(extra), baselineHashes);

  const missing = copyOutput('missing');
  fs.rmSync(path.join(missing, 'evidence.json'));
  assert.deepEqual(
    inspectOutputDirectory(missing).missingExpectedEntries,
    ['evidence.json'],
  );
  assertE204Error(
    () => verifyExpectedOutputs(
      missing,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.READBACK_INCOMPLETE,
  );

  const tamperedJson = copyOutput('tampered-json');
  fs.writeFileSync(path.join(tamperedJson, 'slot-draw-contract.json'), '{}\n');
  assertE204Error(
    () => verifyExpectedOutputs(
      tamperedJson,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
  );
  const tamperedManifest = copyOutput('tampered-manifest');
  fs.appendFileSync(path.join(tamperedManifest, 'manifest.json'), '\n');
  assertE204Error(
    () => verifyExpectedOutputs(
      tamperedManifest,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
  );
  const tamperedReport = copyOutput('tampered-report');
  fs.appendFileSync(path.join(tamperedReport, 'report.md'), '\n');
  assertE204Error(
    () => verifyExpectedOutputs(
      tamperedReport,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.OUTPUT_CONTENT_MISMATCH,
  );

  const nonRegular = copyOutput('non-regular');
  fs.rmSync(path.join(nonRegular, 'implementation-contract.json'));
  fs.mkdirSync(path.join(nonRegular, 'implementation-contract.json'));
  assert.deepEqual(
    inspectOutputDirectory(nonRegular).expectedNonRegularEntries,
    ['implementation-contract.json'],
  );
  assertE204Error(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(nonRegular)),
    E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
  );

  const workFile = copyOutput('work-file');
  fs.writeFileSync(path.join(workFile, '_work'), 'not a directory\n');
  assert.deepEqual(
    inspectOutputDirectory(workFile).expectedNonRegularEntries,
    ['_work'],
  );
  assertE204Error(
    () => verifyExpectedOutputs(
      workFile,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
  );

  const validWork = copyOutput('valid-work');
  fs.mkdirSync(path.join(validWork, '_work', 'nested'), { recursive: true });
  fs.writeFileSync(path.join(validWork, '_work', 'nested', 'note.txt'), 'keep\n');
  const validWorkShape = inspectOutputDirectory(validWork);
  assert.deepEqual(validWorkShape.optionalWorkspaces, ['_work']);
  assert.deepEqual(validWorkShape.unexpectedEntries, []);
  assert.doesNotThrow(() => rejectUnsafeOutputShape(validWorkShape));
  const validWorkReadback = verifyExpectedOutputs(
    validWork,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(validWorkReadback.checked, 5);
  assert.deepEqual(validWorkReadback.optionalWorkspaces, ['_work']);

  const absent = path.join(temporaryRoot, 'absent');
  assert.equal(inspectOutputDirectory(absent).exists, false);
  assertE204Error(
    () => verifyExpectedOutputs(
      absent,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.READBACK_INCOMPLETE,
  );

  const plainFile = path.join(temporaryRoot, 'plain-file');
  fs.writeFileSync(plainFile, 'x');
  assert.equal(
    inspectOutputDirectory(plainFile).directoryError,
    'output-directory-is-not-a-directory',
  );
  assertE204Error(
    () => rejectUnsafeOutputShape(inspectOutputDirectory(plainFile)),
    E204_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
  );
  assertE204Error(
    () => verifyExpectedOutputs(
      plainFile,
      baselineArtifacts.expectedTexts,
      baselineArtifacts.expectedBuffers,
    ),
    E204_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
  );
});

test('directory links for output root and _work fail closed, while report drift stays explicit', () => {
  const linkedOutput = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(baselineDirectory, linkedOutput, directoryLinkType());
  try {
    const shape = inspectOutputDirectory(linkedOutput);
    assert.equal(shape.directoryError, 'output-directory-is-symlink-or-junction');
    assertE204Error(
      () => rejectUnsafeOutputShape(shape),
      E204_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
    );
    assertE204Error(
      () => verifyExpectedOutputs(
        linkedOutput,
        baselineArtifacts.expectedTexts,
        baselineArtifacts.expectedBuffers,
      ),
      E204_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
    );
    assertE204Error(
      () => writeArtifactsAtomically(linkedOutput, baselineArtifacts),
      E204_ERROR_CODES.OUTPUT_DIRECTORY_INVALID,
    );
    assert.deepEqual(outputHashes(baselineDirectory), baselineHashes);
  } finally {
    fs.unlinkSync(linkedOutput);
  }

  const linkedWorkOutput = copyOutput('linked-work-output');
  const externalWork = path.join(temporaryRoot, 'external-work-directory');
  fs.mkdirSync(externalWork);
  fs.writeFileSync(path.join(externalWork, 'sentinel.txt'), 'external\n');
  const linkedWork = path.join(linkedWorkOutput, '_work');
  fs.symlinkSync(externalWork, linkedWork, directoryLinkType());
  try {
    const shape = inspectOutputDirectory(linkedWorkOutput);
    assert.deepEqual(shape.optionalWorkspaces, ['_work']);
    assert.deepEqual(shape.expectedNonRegularEntries, ['_work']);
    assertE204Error(
      () => rejectUnsafeOutputShape(shape),
      E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
    );
    assertE204Error(
      () => verifyExpectedOutputs(
        linkedWorkOutput,
        baselineArtifacts.expectedTexts,
        baselineArtifacts.expectedBuffers,
      ),
      E204_ERROR_CODES.OUTPUT_SHAPE_VIOLATION,
    );
    assert.equal(fs.readFileSync(path.join(externalWork, 'sentinel.txt'), 'utf8'), 'external\n');
  } finally {
    fs.unlinkSync(linkedWork);
  }

  const customReport = path.join(temporaryRoot, 'custom-report.md');
  fs.writeFileSync(customReport, baselineArtifacts.expectedBuffers['report.md']);
  assert.equal(
    verifyObsidianReport(customReport, baselineArtifacts).sha256,
    baselineHashes['report.md'].sha256,
  );
  fs.appendFileSync(customReport, '\n');
  assertE204Error(
    () => verifyObsidianReport(customReport, baselineArtifacts),
    E204_ERROR_CODES.REPORT_MISMATCH,
  );
  const absentReport = path.join(temporaryRoot, 'absent-report.md');
  assertE204Error(
    () => verifyObsidianReport(absentReport, baselineArtifacts),
    E204_ERROR_CODES.REPORT_MISSING,
  );
  const reportDirectory = path.join(temporaryRoot, 'report-directory');
  fs.mkdirSync(reportDirectory);
  assertE204Error(
    () => verifyObsidianReport(reportDirectory, baselineArtifacts),
    'unsafe-report-path',
  );
  assertE204Error(
    () => writeObsidianReportAtomically(reportDirectory, baselineArtifacts),
    'unsafe-report-path',
  );
  assert.deepEqual(fs.readdirSync(reportDirectory), []);
});

test('atomic double writes preserve _work, self-exclusion and exact deterministic hashes', () => {
  const stable = path.join(temporaryRoot, 'stable');
  const sentinelDir = path.join(stable, '_work', 'nested');
  const sentinel = path.join(sentinelDir, 'sentinel.txt');
  fs.mkdirSync(sentinelDir, { recursive: true });
  fs.writeFileSync(sentinel, 'preserve-me\n');

  writeArtifactsAtomically(stable, baselineArtifacts);
  const first = outputHashes(stable);
  writeArtifactsAtomically(stable, baselineArtifacts);
  const second = outputHashes(stable);
  assert.deepEqual(first, baselineHashes);
  assert.deepEqual(second, baselineHashes);
  assert.deepEqual(workspaceSiblingNoise(stable), []);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'preserve-me\n');
  assert.deepEqual(
    fs.readdirSync(stable).sort(),
    [...OUTPUT_NAMES, '_work'].sort(),
  );
  const readback = verifyExpectedOutputs(
    stable,
    baselineArtifacts.expectedTexts,
    baselineArtifacts.expectedBuffers,
  );
  assert.equal(readback.checked, 5);
  assert.equal(readback.matched, 5);
  assert.deepEqual(readback.optionalWorkspaces, ['_work']);

  const stableReport = path.join(temporaryRoot, 'stable-report.md');
  writeObsidianReportAtomically(stableReport, baselineArtifacts);
  const firstReport = fileIdentity(stableReport);
  writeObsidianReportAtomically(stableReport, baselineArtifacts);
  const secondReport = fileIdentity(stableReport);
  assert.deepEqual(firstReport, baselineHashes['report.md']);
  assert.deepEqual(secondReport, baselineHashes['report.md']);
  assert.deepEqual(reportSiblingNoise(stableReport), []);
  assert.equal(
    fs.readFileSync(stableReport).equals(
      baselineArtifacts.expectedBuffers['report.md'],
    ),
    true,
  );

  const manifest = baselineArtifacts.documents['manifest.json'];
  assert.equal(Object.keys(manifest.files).length, 4);
  assert.equal('manifest.json' in manifest.files, false);
  assert.equal(manifest.selfExcluded, true);
  assert.equal(manifest.manifestSelfHashIncluded, false);
});

test('argument parser and CLI write, verify and readback round-trips stay exact', () => {
  assert.equal(assertSupportedArguments([]), '--verify');
  assert.equal(assertSupportedArguments(['--write']), '--write');
  assert.equal(assertSupportedArguments(['--verify']), '--verify');
  for (const invalid of [
    ['--bad'],
    ['--help'],
    ['--verify', '--write'],
    ['--write', '--write'],
  ]) {
    assertE204Error(
      () => assertSupportedArguments(invalid),
      E204_ERROR_CODES.UNSUPPORTED_ARGUMENTS,
    );
  }

  const cliOutput = path.join(temporaryRoot, 'cli-output');
  const cliReport = path.join(temporaryRoot, 'cli-report.md');
  fs.mkdirSync(path.join(cliOutput, '_work'), { recursive: true });
  fs.writeFileSync(path.join(cliOutput, '_work', 'cli-sentinel.txt'), 'cli\n');

  const writeRun = runCli(['--write'], cliOutput, cliReport);
  assert.equal(writeRun.status, 0, writeRun.stderr);
  const writeJson = JSON.parse(writeRun.stdout);
  assert.equal(writeJson.mode, 'write');
  assert.equal(writeJson.evidenceId, 'E204');
  assert.equal(writeJson.round, 196);
  assert.equal(writeJson.issue, 201);
  assert.equal(writeJson.assertions.passed, 18);
  assert.equal(writeJson.assertions.total, 18);
  assert.equal(writeJson.readback.checked, 5);
  assert.equal(writeJson.readback.matched, 5);
  assert.equal(writeJson.readback.manifestSelfExcluded, true);
  assert.deepEqual(writeJson.readback.optionalAnalysisWorkspaces, ['_work']);
  assert.deepEqual(writeJson.readback.entries.map((entry) => entry.name), OUTPUT_NAMES);
  assert.equal(writeJson.manifest.sha256, baselineHashes['manifest.json'].sha256);
  assert.equal(writeJson.obsidianReport.sha256, baselineHashes['report.md'].sha256);
  assert.equal(writeJson.report.path, REPORT_RELATIVE_PATH);
  assert.equal(writeJson.report.outputSetMember, true);
  assert.equal(writeJson.report.externalCopyByteIdentical, true);
  assert.equal(writeJson.totals.clientFunctionSpans, 30);
  assert.equal(writeJson.totals.activeRawSites, 9);
  assert.equal(writeJson.totals.openResiduals, 7);
  assert.equal(fs.readFileSync(path.join(cliOutput, '_work', 'cli-sentinel.txt'), 'utf8'), 'cli\n');
  assert.equal(fs.readFileSync(cliReport).equals(baselineArtifacts.expectedBuffers['report.md']), true);
  assert.equal(fs.readFileSync(path.join(cliOutput, 'report.md')).equals(fs.readFileSync(cliReport)), true);
  assert.deepEqual(workspaceSiblingNoise(cliOutput), []);
  assert.deepEqual(reportSiblingNoise(cliReport), []);

  const secondWriteRun = runCli(['--write'], cliOutput, cliReport);
  assert.equal(secondWriteRun.status, 0, secondWriteRun.stderr);
  const secondWriteJson = JSON.parse(secondWriteRun.stdout);
  assert.deepEqual(secondWriteJson.manifest, writeJson.manifest);
  assert.deepEqual(secondWriteJson.files, writeJson.files);
  assert.deepEqual(secondWriteJson.obsidianReport, writeJson.obsidianReport);

  const verifyRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(verifyRun.status, 0, verifyRun.stderr);
  const verifyJson = JSON.parse(verifyRun.stdout);
  assert.equal(verifyJson.mode, 'readback');
  assert.deepEqual(verifyJson, { ...writeJson, mode: 'readback' });
  const readbackRun = runCli([], cliOutput, cliReport);
  assert.equal(readbackRun.status, 0, readbackRun.stderr);
  assert.equal(readbackRun.stdout, verifyRun.stdout);

  fs.appendFileSync(path.join(cliOutput, 'evidence.json'), '\n');
  const tamperedVerifyRun = runCli(['--verify'], cliOutput, cliReport);
  assert.equal(tamperedVerifyRun.status, 1);
  assert.match(tamperedVerifyRun.stderr, /output-content-mismatch/u);
  const tamperedReadbackRun = runCli([], cliOutput, cliReport);
  assert.equal(tamperedReadbackRun.status, 1);
  assert.match(tamperedReadbackRun.stderr, /output-content-mismatch/u);
  fs.writeFileSync(
    path.join(cliOutput, 'evidence.json'),
    baselineArtifacts.expectedBuffers['evidence.json'],
  );

  fs.writeFileSync(path.join(cliOutput, 'extra.txt'), 'unexpected\n');
  const unsafeWriteRun = runCli(['--write'], cliOutput, cliReport);
  assert.equal(unsafeWriteRun.status, 1);
  assert.match(unsafeWriteRun.stderr, /output-shape-violation/u);
  assert.deepEqual(outputHashes(cliOutput), baselineHashes);
  fs.rmSync(path.join(cliOutput, 'extra.txt'));

  const missingReportRun = runCli(
    ['--verify'],
    cliOutput,
    path.join(temporaryRoot, 'missing-cli-report.md'),
  );
  assert.equal(missingReportRun.status, 1);
  assert.match(missingReportRun.stderr, /report-missing/u);

  const invalidRun = runCli(['--help'], cliOutput, cliReport);
  assert.equal(invalidRun.status, 1);
  assert.match(invalidRun.stderr, /unsupported-arguments/u);
});
