import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test, { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const scriptPath = path.join(
  repoRoot,
  'gayax-web',
  'scripts',
  'verify-e147-nif-transform-bridge-terrain-closure.mjs',
);
const e144EvidencePath = path.join(
  repoRoot,
  'gayax-web',
  'output',
  'reverse-e144-active-interior-grounding-baseline',
  'evidence.json',
);
const outputDirectoryRelative =
  'gayax-web/output/reverse-e147-nif-transform-bridge-terrain-closure';
const reportRelativePath =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-118-RR-06-RR-07-RR-02-E147-11ActiveInterior原版NIF变换语义桥地形恢复静态闭环.md';
const expectedOutputNames = [
  'acceptance-contract.json',
  'bridge-footprint-candidate-matrix.json',
  'evidence.json',
  'manifest.json',
  'scene-graph-transform-matrix.json',
  'terrain-recovery-matrix.json',
];
const expectedSchemas = {
  'acceptance-contract.json':
    'gayax.e147.scene-graph-transform-closure-acceptance-contract.v1',
  'bridge-footprint-candidate-matrix.json':
    'gayax.e147.bridge-footprint-candidate-matrix.v1',
  'evidence.json': 'gayax.e147.static-closure-evidence.v1',
  'manifest.json': 'gayax.e147.static-closure-manifest.v1',
  'scene-graph-transform-matrix.json':
    'gayax.e147.scene-graph-transform-matrix.v1',
  'terrain-recovery-matrix.json':
    'gayax.e147.terrain-recovery-matrix.v1',
};
const expectedMetadata = {
  evidenceId: 'E147',
  round: 118,
  date: '2026-12-19',
  issue: 118,
  routeKey: 'RR-06+RR-07+RR-02',
  routeIds: ['RR-06', 'RR-07', 'RR-02'],
  status: 'static-closure-complete-runtime-open',
  staticOnly: true,
  runtimeClaim: false,
};
const expectedScenes = [
  [
    '120', 2_735, 895, 858, 62, 796, 21_012, 20_127,
    '3f1cae8a1cc39ce592759573dec492767b9e8b28ac7e52a9042d4271fded1aa5',
  ],
  [
    '121', 27_739, 8_560, 7_912, 3_189, 4_723, 220_398, 112_087,
    '8a6ded9958b010f00a1ef089b3e2c0a7b26bcb33df6aff7fe7f8b30ada132256',
  ],
  [
    '131', 50_246, 15_265, 14_062, 6_673, 7_389, 434_131, 221_127,
    '4d807ff39b472f829b32a3b6f11e0f42ec81538fa1d7d1019df5dbab1cfc1734',
  ],
  [
    '220', 8_183, 2_644, 2_432, 559, 1_873, 94_629, 182_625,
    'ff619cb5f4645611c2fd6f4695d143ae5842490c1c6da9c2d312465f71a336ac',
  ],
  [
    '221', 14_928, 4_872, 4_742, 517, 4_225, 77_735, 35_900,
    'e32f4aeb3a22d29f0e0b515cb030cbc2989271b8a67ec0f93715f2f185a6d91e',
  ],
  [
    '222', 3_276, 976, 953, 113, 840, 13_537, 12_120,
    'ed9ce10e741b8b9fbddbf14a68f0cbcfc616d5e76bc91f1d5b5839aad955d1fa',
  ],
  [
    '320', 4_612, 1_563, 1_524, 231, 1_293, 58_877, 54_976,
    'f691bb124b9f3a342d6c81ba49175e1ea38e6ea32fd6f033a5b69f9fcec70280',
  ],
  [
    '321', 14_594, 4_802, 4_626, 509, 4_117, 112_165, 76_764,
    'dc0b3ccefdff272f5f7e8f1262880ffcb8416444ede4f7b22ddacba14ce2e428',
  ],
  [
    '520', 2_378, 730, 678, 147, 531, 16_274, 11_480,
    'cbe34450be95181d5f524627274f5f81c1632483bd264683dacc6c1b2a095989',
  ],
];
const expectedSkippedExtrema = [
  ['121', 'minY', -4_094.338564, -4_094.322426, -4_094.32251, 0.016138, 1, [12_825]],
  ['220', 'maxY', 16_175.34668, 15_957, 15_957, 218.34668, 11, [
    4_637, 4_646, 4_649, 4_656, 4_665, 4_668, 4_674, 4_681, 4_690, 4_694, 4_703,
  ]],
  ['221', 'minY', -8_807.94873, -8_807.948242, -8_807.948242, 0.000488, 1, [3_981]],
  ['221', 'minZ', -151_391, -151_306.360266, -151_306.359375, 84.639734, 1, [14_926]],
  ['221', 'maxZ', -93_073.008807, -93_073.008839, -93_073.007812, 0.000031, 1, [14_608]],
  ['321', 'minX', 722_690.335872, 722_690.352432, 722_690.375, 0.01656, 1, [8_748]],
  ['321', 'minZ', -418_585.066223, -418_585.066095, -418_585.0625, 0.000128, 4, [
    5_028, 5_040, 5_052, 5_058,
  ]],
  ['321', 'maxX', 792_744.973586, 792_744.972784, 792_745, 0.000802, 1, [2_468]],
  ['520', 'minX', -248_570, -248_569.992615, -248_570, 0.007385, 2, [583, 586]],
];
const expectedPinnedTerrain = [
  ['121', '121', false, 'd310124ddae05510c4d2374c272da403b531d6e20cce810967b1805905761da9', '686b5d1a86bc8b38c248e6194bd58791dddd1e1533c5447ae4ea6c1c32943424', 10_128, 100_740_530, 397_575, -500, -500, 1],
  ['122', '222', true, '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b', '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c', 3_057, 8_822_723, 404_278, -500, -422.15, 2],
  ['131', '131', false, 'bf135aa0603dc5b2e920bce5bada8ad8a31db8ddd3ba69c11a03e5507d1cccad', 'd0c2ac2405088c1d465aeca42a40e6fd9431de6e81ce4a0cca1b6494bfdb9ae7', 7_062, 109_683_778, 392_674, -500, -482.76032, 2],
  ['221', '221', false, 'b12b652040ad5d4edffc4efdfb3ba639ca1ee6c0a6f2d8380c11bec58e1a1826', '76cee2a67c5384e512cb01331b3dd9810333f5629d42be24b02309711abed243', 8_508, 50_756_332, 400_083, -500, -500, 1],
  ['222', '222', false, '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b', '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c', 3_057, 8_822_723, 404_278, -500, -422.15, 2],
  ['321', '321', false, 'b3bf8ee2750517a1d4738b8488c3f19e656b6dc39ac5d74c1d2c6a110349af9a', '9cbec66c953f7e6d7a08acd7cbdc9cd928b6d1b676054fa350fd21ca1e246093', 15_552, 175_185_671, 387_806, -500, -482.22339, 2],
  ['322', '222', true, '33f257f10481f9d0e07b3692401f80044bf06fdf3791c2f3d82d78a7bad86c3b', '80dd9e61350e7f86fafab57077974ea132a51c7872af4b96991ebada9344a77c', 3_057, 8_822_723, 404_278, -500, -422.15, 2],
];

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
      GAYAX_E147_OUTPUT_DIR: outputDirectory,
    },
    maxBuffer: 32 * 1024 * 1024,
  });
}

function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => (
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`
    )).join(',')}}`;
  }
  return JSON.stringify(value);
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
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

function fileIdentity(filePath) {
  const raw = fs.readFileSync(filePath);
  const text = raw.toString('utf8');
  return {
    bytes: raw.length,
    lines: text.endsWith('\n')
      ? text.split('\n').length - 1
      : text.split('\n').length,
    sha256: sha256(raw),
  };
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

function assertNear(actual, expected, tolerance = 1e-4, label = '') {
  assert.equal(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    true,
    `${label}: ${actual} != ${expected}`,
  );
}

function assertNearArray(actual, expected, tolerance = 1e-4, label = '') {
  assert.equal(actual.length, expected.length, `${label}: length`);
  expected.forEach((value, index) => {
    assertNear(actual[index], value, tolerance, `${label}[${index}]`);
  });
}

before(() => {
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e147-'));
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
    bridge: readJson('bridge-footprint-candidate-matrix.json'),
    evidence: readJson('evidence.json'),
    manifest: readJson('manifest.json'),
    scene: readJson('scene-graph-transform-matrix.json'),
    terrain: readJson('terrain-recovery-matrix.json'),
  };
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('E147 six artifacts share fixed metadata, inputs, anchors and ledger', () => {
  for (const fileName of expectedOutputNames) {
    const document = readJson(fileName);
    for (const [key, expected] of Object.entries(expectedMetadata)) {
      assert.deepEqual(document[key], expected, `${fileName}: ${key}`);
    }
    assert.equal(document.schema, expectedSchemas[fileName]);
    assert.equal(document.schemaVersion, 1);
    assert.equal(document.generatedAt, '2026-12-19T00:00:00.000Z');
  }

  const { acceptance, evidence, manifest } = artifacts;
  const expectedAssertionSummary = {
    total: 1_195,
    passed: 1_195,
    failed: 0,
    failedIds: [],
    uniqueIds: 1_195,
  };
  assert.deepEqual(acceptance.assertionSummary, expectedAssertionSummary);
  assert.equal(acceptance.assertions.length, 1_195);
  assert.deepEqual(
    evidence.summary.preSerializationAssertionSummary,
    expectedAssertionSummary,
  );
  assert.deepEqual(manifest.assertionSummary, expectedAssertionSummary);
  assert.deepEqual(
    manifest.assertionCounts.beforeSerialization,
    expectedAssertionSummary,
  );
  assert.equal(ledgerHash(evidence.assertions), ledgerHash(acceptance.assertions));
  assert.equal(ledgerHash(manifest.assertions), ledgerHash(acceptance.assertions));

  assert.deepEqual(evidence.inputSummary, {
    primaryInputCount: 55,
    primaryInputBytes: 211_602_949,
  });
  assert.equal(Object.keys(evidence.inputs).length, 55);
  assert.equal(
    Object.values(evidence.inputs).reduce((sum, entry) => sum + entry.bytes, 0),
    211_602_949,
  );
  assert.equal(
    Object.values(evidence.inputs).every((entry) => (
      /^[a-f0-9]{64}$/u.test(entry.sha256) && entry.bytes > 0
    )),
    true,
  );

  const workspacePathsBySha = new Map(
    Object.values(evidence.workspaceSources).map((entry) => [
      entry.path,
      entry.sha256,
    ]),
  );
  assert.equal(Object.keys(evidence.workspaceSources).length, 9);
  assert.equal(
    Object.values(evidence.workspaceSources).every((entry) => (
      entry.snapshotScope === 'observed-current-working-tree'
      && entry.claimedGloballyFrozen === false
    )),
    true,
  );
  assert.equal(Object.keys(evidence.sourceAnchors).length, 15);
  assert.equal(
    Object.values(evidence.sourceAnchors).every((anchor) => (
      anchor.matches.length > 0
      && workspacePathsBySha.get(anchor.path) === anchor.sha256
    )),
    true,
  );

  assert.deepEqual(acceptance.artifactIndex, {
    acceptanceContract: `${outputDirectoryRelative}/acceptance-contract.json`,
    bridgeFootprintCandidateMatrix:
      `${outputDirectoryRelative}/bridge-footprint-candidate-matrix.json`,
    evidence: `${outputDirectoryRelative}/evidence.json`,
    manifest: `${outputDirectoryRelative}/manifest.json`,
    sceneGraphTransformMatrix:
      `${outputDirectoryRelative}/scene-graph-transform-matrix.json`,
    terrainRecoveryMatrix:
      `${outputDirectoryRelative}/terrain-recovery-matrix.json`,
  });
  assert.equal(acceptance.acceptanceCriteria.length, 6);
  assert.deepEqual(
    acceptance.acceptanceCriteria.map((entry) => [entry.id, entry.passed]),
    [
      ['E147-AC01', true],
      ['E147-AC02', true],
      ['E147-AC03', true],
      ['E147-AC04', true],
      ['E147-AC05', true],
      ['E147-AC06', true],
    ],
  );

  const expectedReadonlyBoundary = {
    staticOnly: true,
    runtimeClaim: false,
    networkUsed: false,
    sshUsed: false,
    browserUsed: false,
    guiUsed: false,
    vmUsed: false,
    serviceStarted: false,
    clientExecuted: false,
    gitWritePerformed: false,
    productSourceModified: false,
    resourceOrImportModified: false,
    sharedLedgerModified: false,
    e144OrEarlierArtifactsModified: false,
    vmdkModified: false,
  };
  for (const boundary of [
    acceptance.readonlyBoundary,
    evidence.readonlyBoundary,
    manifest.readonlyBoundary,
  ]) {
    for (const [key, expected] of Object.entries(expectedReadonlyBoundary)) {
      assert.equal(boundary[key], expected, key);
    }
    assert.equal(typeof boundary.note, 'string');
    assert.equal(boundary.note.length > 0, true);
  }
});

test('E147 scene reconstruction pins roots, counts, digests and skipped extrema', () => {
  const { scene } = artifacts;
  assert.equal(scene.summary.canonicalSceneCount, 9);
  assert.deepEqual(scene.summary.aggregate, {
    blocks: 128_691,
    nodes: 40_307,
    shapes: 37_787,
    skippedShapes: 25_787,
    skippedShapeReasons: { 'no-base-texture': 25_787 },
    renderedPrimitives: 12_000,
    renderedVertices: 1_048_758,
    renderedTriangles: 727_206,
    duplicateReferences: 0,
    allSceneGraphBlocksParsed: true,
    allBlocksAccounted: true,
  });
  assert.equal(
    Object.values(scene.summary.blockTypeCounts)
      .reduce((sum, count) => sum + count, 0),
    128_691,
  );
  assert.deepEqual(scene.summary.blockTypeCounts, {
    NiAlphaProperty: 14,
    NiFlipController: 4,
    NiGravity: 8,
    NiKeyframeController: 2,
    NiKeyframeData: 2,
    NiMaterialProperty: 237,
    NiNode: 40_307,
    NiParticleGrowFade: 18,
    NiParticleSystemController: 18,
    NiPixelData: 14,
    NiRotatingParticles: 18,
    NiRotatingParticlesData: 18,
    NiSourceTexture: 226,
    NiStencilProperty: 2,
    NiStringExtraData: 12_310,
    NiTexturingProperty: 181,
    NiTriShape: 35_355,
    NiTriShapeData: 34_628,
    NiTriStrips: 2_432,
    NiTriStripsData: 2_323,
    NiUVController: 415,
    NiUVData: 131,
    NiVertexColorProperty: 18,
    NiZBufferProperty: 10,
  });

  assert.deepEqual(
    scene.scenes.map((entry) => [
      entry.zoneId,
      entry.sceneGraph.blockCount,
      entry.sceneGraph.nodeCount,
      entry.sceneGraph.shapeCount,
      entry.primitiveReconstruction.renderedPrimitiveCount,
      entry.primitiveReconstruction.skippedShapeCount,
      entry.primitiveReconstruction.renderedVertexCount,
      entry.primitiveReconstruction.renderedTriangleCount,
      entry.primitiveReconstruction.rebuiltPrimitiveDigestSha256,
    ]),
    expectedScenes,
  );
  for (const entry of scene.scenes) {
    assert.deepEqual(
      {
        rootBlockIndex: entry.sceneGraph.rootBlockIndex,
        rootType: entry.sceneGraph.rootType,
        rootName: entry.sceneGraph.rootName,
        rootLocalTranslation: entry.sceneGraph.rootLocalTranslation,
        rootLocalRotation: entry.sceneGraph.rootLocalRotation,
        rootLocalScale: entry.sceneGraph.rootLocalScale,
        lodCount: entry.sceneGraph.lodCount,
        allSceneGraphBlocksParsed: entry.sceneGraph.allSceneGraphBlocksParsed,
        allBlocksAccounted: entry.sceneGraph.allBlocksAccounted,
        reachableNodeCount: entry.sceneGraph.reachableNodeCount,
        reachableShapeCount: entry.sceneGraph.reachableShapeCount,
        duplicateReferenceCount: entry.sceneGraph.duplicateReferenceCount,
      },
      {
        rootBlockIndex: 0,
        rootType: 'NiNode',
        rootName: 'Scene Root',
        rootLocalTranslation: [0, 0, 0],
        rootLocalRotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
        rootLocalScale: 1,
        lodCount: 1,
        allSceneGraphBlocksParsed: true,
        allBlocksAccounted: true,
        reachableNodeCount: entry.sceneGraph.nodeCount,
        reachableShapeCount: entry.sceneGraph.shapeCount,
        duplicateReferenceCount: 0,
      },
      entry.zoneId,
    );
    assert.deepEqual(entry.primitiveReconstruction.exactMatchFields, [
      'shapeBlockIndex',
      'geometryBlockIndex',
      'textureId',
      'buffers.positions',
      'buffers.normals',
      'buffers.uvs',
      'buffers.indices',
    ]);
    assert.equal(
      entry.primitiveReconstruction.rebuiltPrimitiveDigestSha256,
      entry.primitiveReconstruction.modelPrimitiveDigestSha256,
    );
    assert.deepEqual(
      entry.primitiveReconstruction.skippedShapeReasons,
      { 'no-base-texture': entry.primitiveReconstruction.skippedShapeCount },
    );
    assert.equal(
      entry.sceneGraph.worldMatrixPolicy.maximumScaleError
        <= entry.sceneGraph.worldMatrixPolicy.tolerance,
      true,
    );
    assert.equal(
      entry.sceneGraph.worldMatrixPolicy.maximumOrthogonalityError
        <= entry.sceneGraph.worldMatrixPolicy.tolerance,
      true,
    );
    assert.equal(
      entry.sceneGraph.worldMatrixPolicy.maximumDeterminantError
        <= entry.sceneGraph.worldMatrixPolicy.tolerance,
      true,
    );
  }

  const matrixPolicy = scene.summary.globalMatrixPolicy;
  assert.equal(matrixPolicy.composition, 'parentWorld * local (row-major)');
  assert.equal(matrixPolicy.expectedScale, 1);
  assert.equal(matrixPolicy.expectedRotationDeterminantSign, 1);
  assert.equal(matrixPolicy.tolerance, 0.00001);
  for (const key of [
    'maximumLocalScaleError',
    'maximumLocalOrthogonalityError',
    'maximumLocalDeterminantError',
    'maximumWorldScaleError',
    'maximumWorldOrthogonalityError',
    'maximumWorldDeterminantError',
  ]) {
    assert.equal(matrixPolicy[key] <= matrixPolicy.tolerance, true, key);
  }

  assert.deepEqual(scene.summary.skippedExtrema, {
    axisCount: 9,
    contributorCount: 23,
    rows: expectedSkippedExtrema.map(([
      zoneId,
      axis,
      rawAllGeometryExtreme,
      canonicalRenderedExtreme,
      canonicalModelExtreme,
      extension,
      contributorCount,
      contributorShapeBlockIndices,
    ]) => ({
      zoneId,
      axis,
      rawAllGeometryExtreme,
      canonicalRenderedExtreme,
      canonicalModelExtreme,
      extension,
      contributorCount,
      contributorShapeBlockIndices,
    })),
  });
  assert.equal(
    expectedSkippedExtrema.reduce((sum, row) => sum + row[6], 0),
    23,
  );

  const sceneByZone = new Map(scene.scenes.map((entry) => [entry.zoneId, entry]));
  assert.deepEqual(
    sceneByZone.get('222').sceneGraph.unparsedNonSceneBlockTypeCounts,
    {
      NiFlipController: 4,
      NiKeyframeController: 1,
      NiKeyframeData: 1,
      NiParticleGrowFade: 10,
      NiParticleSystemController: 10,
      NiPixelData: 14,
      NiRotatingParticles: 10,
      NiRotatingParticlesData: 10,
    },
  );
  assert.deepEqual(
    sceneByZone.get('520').sceneGraph.unparsedNonSceneBlockTypeCounts,
    {
      NiGravity: 8,
      NiKeyframeController: 1,
      NiKeyframeData: 1,
      NiParticleGrowFade: 8,
      NiParticleSystemController: 8,
      NiRotatingParticles: 8,
      NiRotatingParticlesData: 8,
    },
  );
  for (const entry of scene.scenes) {
    if (entry.zoneId === '222' || entry.zoneId === '520') {
      assert.equal(
        entry.sceneGraph.nonGraphEffectChildRefs.length,
        entry.zoneId === '222' ? 10 : 8,
      );
    } else {
      assert.deepEqual(entry.sceneGraph.unparsedNonSceneBlockTypeCounts, {});
      assert.deepEqual(entry.sceneGraph.nonGraphEffectChildRefs, []);
    }
  }

  for (const entry of scene.scenes) {
    const presentation = entry.presentation;
    assert.deepEqual({
      placementSource: presentation.placementSource,
      precision: presentation.precision,
      authoritativeCollision: presentation.authoritativeCollision,
      scale: presentation.scale,
      sourceToWorldRatio: presentation.sourceToWorldRatio,
      axisSigns: presentation.axisSigns,
      reflectionAxis: presentation.reflectionAxis,
      determinantSign: presentation.determinantSign,
      yawRadians: presentation.yawRadians,
    }, {
      placementSource: 'web-replica-presentation-fit',
      precision: 'B-inferred/presentation-only',
      authoritativeCollision: false,
      scale: 0.05,
      sourceToWorldRatio: 20,
      axisSigns: [1, 1, -1],
      reflectionAxis: 'z',
      determinantSign: -1,
      yawRadians: 0,
    });
    assert.deepEqual(
      presentation.boundsOverflow,
      entry.zoneId === '120'
        ? { minX: 33.1875, maxX: 13.940039, minZ: 723.6395, maxZ: 0 }
        : { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
    );
  }
});

test('E147 bridge remains null while the zone-220 brg candidate is classified', () => {
  const { bridge, scene } = artifacts;
  assert.deepEqual(bridge.semanticBridgeProjection, {
    value: null,
    confirmedInstanceCount: null,
    status: 'blocked',
    blocker: 'no-confirmed-bridge-semantic-token-or-authoritative-runtime-source',
    semanticTokenPattern: 'bridge|titanbridge|viaduct|aqueduct|trestle|桥',
    semanticTokenMatchCount: 0,
    shortTokenPattern: 'brg',
    shortTokenMatchCount: 42,
    shortTokenZoneIds: { 220: 42 },
    candidateCount: 1,
    classification:
      'raw-name-and-topology-candidate-excluded-untextured-collision-branch',
  });
  assert.equal(scene.semanticTokenScan.semanticMatchCount, 0);
  assert.deepEqual(scene.semanticTokenScan.semanticMatches, []);
  assert.equal(scene.semanticTokenScan.shortMatchCount, 42);
  assert.equal(
    scene.semanticTokenScan.shortMatches.every((row) => row.zoneId === '220'),
    true,
  );

  const candidate = bridge.bridgeCandidateGroup;
  assert.deepEqual(scene.bridgeCandidateGroup, candidate);
  assert.equal(candidate.zoneId, '220');
  assert.equal(
    candidate.classification,
    'raw-name-and-topology-candidate-excluded-untextured-collision-branch',
  );
  assert.equal(candidate.semanticConfirmed, false);
  assert.equal(candidate.matchedNodes.length, 42);
  assert.equal(candidate.matchedNodes[0].blockIndex, 4);
  assert.equal(candidate.matchedNodes[0].name, 'dummy_brg');
  assert.equal(candidate.matchedNodes.at(-1).blockIndex, 126);
  assert.equal(candidate.matchedNodes.at(-1).name, 'dummy_brg_41');
  assert.deepEqual(candidate.parentNode, {
    blockIndex: 4,
    type: 'NiNode',
    name: 'dummy_brg',
    path: ['Scene Root', 'col', 'dummy_brg'],
    localTranslation: [6_165.5859375, -5_642.6875, -3_271.02099609375],
    parentWorldOriginNif: [-53_834.414062, 184_357.28125, 6_495.151855],
    axisConvertedOrigin: [-53_834.414062, 6_495.151855, -184_357.28125],
    uniformProjectedOrigin: [1_308.279296875, 82.757592773438, -14_717.8640625],
    canonicalWebMappedOrigin: candidate.parentNode.canonicalWebMappedOrigin,
  });
  assertNearArray(
    candidate.parentNode.canonicalWebMappedOrigin,
    [1_308.2793, 82.7576, 3_717.8642],
    1e-4,
    'canonical bridge origin',
  );
  assert.equal(candidate.childNodeCount, 41);
  assert.equal(candidate.childShapeCount, 41);
  assert.equal(candidate.shapes.length, 41);
  assert.deepEqual(
    candidate.shapes.map((row) => row.shapeBlockIndex),
    [
      6, 10, 13, 16, 19, 22, 25, 28, 31, 34, 37, 40, 43, 46, 49, 52, 55,
      58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100, 103,
      106, 109, 112, 115, 118, 121, 124, 127,
    ],
  );
  assert.equal(candidate.shapes.every((row) => (
    row.shapeType === 'NiTriStrips'
    && row.geometryType === 'NiTriStripsData'
    && row.uvSetCount === 0
    && row.hasBaseTexture === false
    && row.hasTexturingProperty === false
    && row.skippedReason === 'no-base-texture'
  )), true);
  assert.deepEqual(candidate.rawGeometryTotals, {
    vertices: 722,
    triangles: 1_007,
    uvSetCount: 0,
    texturedShapeCount: 0,
  });
  assert.deepEqual(candidate.nifBounds, {
    min: [-57_107.956411, 181_083.505312, 4_783.092037],
    max: [-50_560.874417, 187_631.074996, 8_207.210926],
  });
  assert.deepEqual(candidate.axisConvertedBounds, {
    min: [-57_107.956411, 4_783.092037, -187_631.074996],
    max: [-50_560.874417, 8_207.210926, -181_083.505312],
  });
  assertNearArray(
    candidate.canonicalWebMappedBounds.min,
    [1_144.602, -2.8454, 3_554.1753],
    1e-3,
    'canonical bridge min',
  );
  assertNearArray(
    candidate.canonicalWebMappedBounds.max,
    [1_471.956, 168.3606, 3_881.5538],
    1e-3,
    'canonical bridge max',
  );
  assert.equal(candidate.projectedOutsideCanonicalMappedBounds, true);
  assert.equal(candidate.canonicalWebInsideMappedBounds, true);
  assert.match(candidate.mappingBoundary, /column-major/u);
  assert.match(candidate.mappingBoundary, /z=-1/u);
  assert.match(candidate.interpretationBoundary, /No bridge semantics/u);

  const nearest = bridge.bridgeNearestZone220Tob;
  assert.deepEqual({
    recordIndex: nearest.record.recordIndex,
    type: nearest.record.type,
    id: nearest.record.id,
  }, {
    recordIndex: 9,
    type: 3,
    id: 28,
  });
  assertNear(nearest.record.center.x, 1_033.930078125, 1e-9);
  assertNear(nearest.record.center.z, 3_438.050000000001, 1e-9);
  assertNear(
    nearest.reference.uniformAabbToTobCenterDistance,
    17_992.565640369405,
    1e-9,
  );
  assertNear(
    nearest.reference.uniformBoundsCenterToTobCenterDistance,
    18_157.98719759758,
    1e-9,
  );
  assertNear(
    nearest.reference.uniformBridgeBoundsToCanonicalMappedBoundsDistance,
    16_554.173703624732,
    1e-5,
  );
  assertNearArray(
    nearest.reference.canonicalWebMappedOrigin,
    [1_308.2793, 82.7576, 3_717.8642],
    1e-4,
    'nearest reference canonical origin',
  );
});

test('E147 TOB footprint reproduces E144 canonically and pins sensitivity', () => {
  const { bridge } = artifacts;
  assert.deepEqual(bridge.tobAudit.totals, {
    allRecordCount: 1_183,
    knownLayoutRecordCount: 904,
    validInBoundsRecordCount: 899,
    invalidCoordinateRecordCount: 5,
    unknownTypeRecordCount: 279,
    knownTypeIds: [0, 1, 2, 3, 4, 6, 7],
    coordinateValidityRule:
      'finite clientWorldX/clientWorldY and abs(value) < 2,000,000',
  });
  assert.deepEqual(
    bridge.tobAudit.invalidRecords.map((row) => [
      row.zoneId,
      row.recordIndex,
      row.type,
      row.id,
    ]),
    [
      ['120', 0, 2, 26],
      ['121', 0, 3, 248],
      ['221', 0, 3, 204],
      ['320', 0, 3, 251],
      ['321', 0, 4, 69],
    ],
  );
  assert.deepEqual(
    bridge.tobAudit.perZone.map((row) => [
      row.zoneId,
      row.allRecordCount,
      row.knownLayoutRecordCount,
      row.validInBoundsRecordCount,
      row.invalidCoordinateRecordCount,
      row.unknownTypeRecordCount,
    ]),
    [
      ['120', 436, 408, 407, 1, 28],
      ['121', 204, 137, 136, 1, 67],
      ['131', 53, 0, 0, 0, 53],
      ['220', 104, 98, 98, 0, 6],
      ['221', 127, 70, 69, 1, 57],
      ['222', 3, 0, 0, 0, 3],
      ['320', 27, 27, 26, 1, 0],
      ['321', 217, 152, 151, 1, 65],
      ['520', 12, 12, 12, 0, 0],
    ],
  );

  const footprint = bridge.footprintScreening;
  assert.deepEqual(footprint.coordinateContract, {
    scale: 0.05,
    tobProjection:
      'renderedX = clientWorldX * 0.05 + translation.x; renderedZ = clientWorldY * 0.05 + translation.z',
    radius: 'abs(boundExtent) * 0.05',
    overlap:
      'deltaX <= radiusA + radiusB - 0.5 and deltaZ <= radiusA + radiusB - 0.5',
    aabbCollisionCheck:
      'AABB candidate screen only; no triangle intersection or deterministic runtime verdict',
  });
  assert.deepEqual(footprint.baseline.overlapSummary, {
    total: 2_760,
    classification: 'rendered-footprint-aabb-overlap-candidate',
    tolerance: 0.5,
    thresholdFormula: 'radiusA + radiusB - 0.5',
    byZone: {
      120: 2_153,
      121: 121,
      220: 228,
      221: 58,
      320: 29,
      321: 160,
      520: 11,
    },
    byPairClass: {
      '2|2': 56,
      '2|3': 677,
      '2|4': 33,
      '3|3': 1_811,
      '3|4': 172,
      '4|4': 11,
    },
  });
  assert.deepEqual(footprint.baseline.overflowSummary, {
    total: 10,
    classification: 'footprint-outside-presentation-mapped-bounds',
    byZone: { 120: 3, 121: 4, 321: 3 },
    outOfBoundsKeys: [
      '120:8:3:111',
      '120:11:2:31',
      '120:278:3:83',
      '121:112:4:17',
      '121:113:3:171',
      '121:114:4:17',
      '121:115:3:171',
      '321:21:3:206',
      '321:89:3:206',
      '321:90:3:206',
    ],
  });
  assert.equal(footprint.baseline.overlapRows.length, 2_760);
  assert.equal(footprint.baseline.overflowRows.length, 10);
  assert.equal(footprint.baseline.overlapRows.every((row) => (
    row.classification === 'rendered-footprint-aabb-overlap-candidate'
    && row.evidenceGrade === 'C'
  )), true);
  assert.equal(footprint.baseline.overflowRows.every((row) => (
    row.classification === 'footprint-outside-presentation-mapped-bounds'
  )), true);

  const e144Evidence = JSON.parse(fs.readFileSync(e144EvidencePath, 'utf8'));
  const e144Footprint = e144Evidence.groundingEvidence.footprint;
  const overlapCanonical = canonicalJson(footprint.baseline.overlapRows);
  const overflowCanonical = canonicalJson(footprint.baseline.overflowRows);
  const e144OverlapCanonical = canonicalJson(e144Footprint.overlapRows);
  const e144OverflowCanonical = canonicalJson(e144Footprint.overflowRows);
  assert.equal(overlapCanonical, e144OverlapCanonical);
  assert.equal(overflowCanonical, e144OverflowCanonical);
  assert.equal(
    sha256(overlapCanonical),
    '38324e22987bffdd3abb342fccdb6e75c82dbb3497d12bdaa35cb1e3228eb0d0',
  );
  assert.equal(
    sha256(overflowCanonical),
    'a3fadfe1409ad359fd5e287b7193a3d30d9fa3ae661b8dd0d917c5c8f2036576',
  );
  assert.deepEqual(footprint.e144Comparison, {
    artifact:
      'gayax-web/output/reverse-e144-active-interior-grounding-baseline/evidence.json',
    overlapCanonicalJsonSha256:
      '38324e22987bffdd3abb342fccdb6e75c82dbb3497d12bdaa35cb1e3228eb0d0',
    e144OverlapCanonicalJsonSha256:
      '38324e22987bffdd3abb342fccdb6e75c82dbb3497d12bdaa35cb1e3228eb0d0',
    overlapCanonicalJsonMatches: true,
    overflowCanonicalJsonSha256:
      'a3fadfe1409ad359fd5e287b7193a3d30d9fa3ae661b8dd0d917c5c8f2036576',
    e144OverflowCanonicalJsonSha256:
      'a3fadfe1409ad359fd5e287b7193a3d30d9fa3ae661b8dd0d917c5c8f2036576',
    overflowCanonicalJsonMatches: true,
  });

  assert.deepEqual(footprint.sensitivity, {
    noToleranceOverlapCount: 2_810,
    toleranceOverlapCount: 2_760,
    noToleranceOverlapByZone: {
      120: 2_189,
      121: 122,
      131: 0,
      220: 236,
      221: 60,
      222: 0,
      320: 30,
      321: 162,
      520: 11,
    },
    noToleranceOverlapByPairClass: {
      '2|2': 56,
      '2|3': 678,
      '2|4': 33,
      '3|3': 1_855,
      '3|4': 176,
      '4|4': 12,
    },
    toleranceMarginDefinition:
      '(radiusA + radiusB) - max(deltaX, deltaZ) - 0.5',
    fullMargin: { min: 0.008943, max: 374.708374 },
    marginsBelow5: {
      count: 460,
      max: 4.990357,
      below1: 102,
      below0Point25: 19,
    },
  });
  assert.deepEqual(footprint.counterfactual, {
    radiusFormula: 'abs(boundExtent) * 0.05 * abs(transformB)',
    toleranceOverlapCount: 4_912,
    toleranceOverlapByZone: {
      120: 4_234,
      121: 131,
      131: 0,
      220: 246,
      221: 70,
      222: 0,
      320: 15,
      321: 190,
      520: 26,
    },
    noToleranceOverlapCount: 4_966,
    noToleranceOverlapByZone: {
      120: 4_277,
      121: 133,
      131: 0,
      220: 254,
      221: 71,
      222: 0,
      320: 15,
      321: 190,
      520: 26,
    },
    overflowCount: 21,
    overflowByZone: { 120: 14, 121: 2, 321: 4, 520: 1 },
  });
});

test('E147 raw terrain, VMDK recovery, synthetic tinfo and client sets stay separated', () => {
  const { terrain } = artifacts;
  assert.deepEqual(terrain.summary, {
    pinnedRawFileCount: 14,
    pinnedRawTerrainIds: ['121', '122', '131', '221', '222', '321', '322'],
    vmdkTerrainFileCount: 104,
    vmdkHeightCount: 53,
    vmdkTinfoCount: 51,
    syntheticTinfoPredictionCount: 2,
    clientPackageCount: 42,
    clientRegionPackageCount: 30,
    clientSharedPackageCount: 12,
    clientRegistryIds: ['100', '410'],
    activeInteriorRecoveryRows: 11,
  });
  assert.deepEqual(
    terrain.pinnedFrozenRaw.map((row) => [
      row.zoneId,
      row.canonicalSceneId,
      row.alias,
      row.heightSource.sha256,
      row.tinfoSource.sha256,
      row.decodedHeightStats.maxRaw,
      row.decodedHeightStats.sum,
      row.forbiddenCells,
      row.mappedSampleSummary.min,
      row.mappedSampleSummary.max,
      row.mappedSampleSummary.distinctValueCount,
    ]),
    expectedPinnedTerrain,
  );
  for (const row of terrain.pinnedFrozenRaw) {
    assert.equal(row.heightSource.bytes, 821_762);
    assert.equal(row.tinfoSource.bytes, 409_600);
    assert.equal(row.decodedHeightStats.cells, 410_881);
    assert.equal(row.mappedSamples.length, 9);
    assert.equal(row.mappedSampleSummary.count, 9);
  }

  assert.deepEqual(
    terrain.terrainElevationComparisons.map((row) => [
      row.zoneId,
      row.compared,
      row.status,
      row.statistics?.above3 ?? null,
      row.statistics?.above10 ?? null,
    ]),
    [
      ['121', 136, 'compared', 120, 112],
      ['122', 0, 'no-known-layout-samples', null, null],
      ['131', 0, 'no-known-layout-samples', null, null],
      ['221', 69, 'compared', 27, 24],
      ['222', 0, 'no-known-layout-samples', null, null],
      ['321', 151, 'compared', 124, 115],
      ['322', 0, 'no-known-layout-samples', null, null],
    ],
  );
  assert.equal(
    terrain.terrainElevationComparisons.every((row) => (
      row.formula
        === 'abs(tob.elevation * 0.05 - sampleTerrainHeight(decodedHeight, renderedX, renderedZ))'
    )),
    true,
  );

  const vmdk = terrain.rawVmdkInventory;
  assert.equal(vmdk.logicalPath, 'Red Hat Linux.vmdk:/game/newworld/zoned');
  assert.equal(vmdk.sourceKind, 'raw-sparse-vmdk-ext3-memory-extraction');
  assert.equal(vmdk.sourceAvailable, true);
  assert.deepEqual(vmdk.directory, {
    path: '/game/newworld/zoned',
    inode: 196_609,
    inodeSize: 106_496,
    bytes: 106_496,
    entryCount: 547,
    terrainEntryCount: 104,
    nonTerrainEntryCount: 443,
    allTerrainEntriesRegularFiles: true,
  });
  assert.equal(vmdk.source.extentCount, 32);
  assert.equal(vmdk.source.extentSummary.physicalBytes, 10_733_617_152);
  assert.equal(vmdk.source.extentSummary.logicalBytes, 429_496_729_600);
  assert.equal(vmdk.terrainFileCount, 104);
  assert.equal(vmdk.totalBytes, 136_978_794);
  assert.equal(vmdk.nonTerrainFileCount, 443);
  assert.deepEqual(
    {
      heightCount: vmdk.kinds.height.count,
      heightBytes: vmdk.kinds.height.totalBytes,
      heightSha: vmdk.kinds.height.aggregateSha256,
      tinfoCount: vmdk.kinds.tinfo.count,
      tinfoBytes: vmdk.kinds.tinfo.totalBytes,
      tinfoSha: vmdk.kinds.tinfo.aggregateSha256,
    },
    {
      heightCount: 53,
      heightBytes: 91_922_794,
      heightSha:
        'b83305213bf2a54527fea2fce420c0082a9cb2c43624f61bcf18842c9233ec9f',
      tinfoCount: 51,
      tinfoBytes: 45_056_000,
      tinfoSha:
        '7f22b4b63ab1ebd3a2bd190452ad000b426446e392c33f4edb3769d727f7edd9',
    },
  );
  assert.deepEqual(vmdk.activeInteriorMembership, {
    heightPresentIds: ['121', '122', '131', '220', '221', '222', '320', '321', '322'],
    heightMissingIds: ['120', '520'],
    tinfoPresentIds: ['121', '122', '131', '221', '222', '321', '322'],
    tinfoMissingIds: ['120', '220', '320', '520'],
  });
  assert.deepEqual(vmdk.height220, {
    file: vmdk.kinds.height.files.find((row) => row.fileName === 'height220.raw'),
    decodedStats: {
      cells: 410_881,
      minRaw: 0,
      maxRaw: 23_671,
      minZ: -500,
      maxZ: 683.55,
      zeroCells: 345_345,
      sum: 1_007_566_094,
      distinctValues: 11_181,
    },
    tinfoFilePresent: false,
  });
  assert.equal(vmdk.height220.file.inode, 196_758);
  assert.equal(
    vmdk.height220.file.sha256,
    '1498202ba87bba2bd4b992c46a81fb8e3321757eefc73fa8fc7680c8cb941627',
  );
  assert.deepEqual(vmdk.height320, {
    file: vmdk.kinds.height.files.find((row) => row.fileName === 'height320.raw'),
    decodedStats: {
      cells: 410_881,
      minRaw: 14_906,
      maxRaw: 14_906,
      minZ: 245.3,
      maxZ: 245.3,
      zeroCells: 0,
      sum: 6_124_592_186,
      distinctValues: 1,
    },
    tinfoFilePresent: false,
  });
  assert.equal(vmdk.height320.file.inode, 196_767);
  assert.equal(
    vmdk.height320.file.sha256,
    '6dd0c39d96cb240bb616351edbb331adee7bb740e4e434af4f8c8c05b6198ce1',
  );
  assert.equal(vmdk.pinnedFrozenComparison.length, 14);
  assert.equal(
    vmdk.pinnedFrozenComparison.every((row) => row.byteExact === true),
    true,
  );

  assert.deepEqual(
    terrain.syntheticTinfoPredictions.map((row) => ({
      zoneId: row.zoneId,
      predictionType: row.predictionType,
      existingFile: row.existingFile,
      mutationAllowed: row.mutationAllowed,
      outputBytes: row.outputBytes,
      predictedTinfoSha256: row.predictedTinfoSha256,
      predictedHistogram: row.predictedHistogram,
    })),
    [
      {
        zoneId: '220',
        predictionType: 'algorithm-only-synthetic-not-existing-file',
        existingFile: false,
        mutationAllowed: false,
        outputBytes: 409_600,
        predictedTinfoSha256:
          'cb96638f3dfa47f443e6e922010237a9bd5b6ec3ab9ba6a8f42727fdec062546',
        predictedHistogram: { 0: 59_623, 128: 349_977 },
      },
      {
        zoneId: '320',
        predictionType: 'algorithm-only-synthetic-not-existing-file',
        existingFile: false,
        mutationAllowed: false,
        outputBytes: 409_600,
        predictedTinfoSha256:
          'd58201a30b35a60612306667b083ca4dfaf9efa107386fff36188e42c34c3c19',
        predictedHistogram: { 0: 409_600 },
      },
    ],
  );

  const recoveryByClass = {};
  for (const row of terrain.recoveryRows) {
    recoveryByClass[row.recoveryClass] ??= [];
    recoveryByClass[row.recoveryClass].push(row.zoneId);
    assert.equal(row.clientTerrainRegistered, false);
    assert.equal(row.clientTerrainPackagePresent, false);
    assert.equal(row.mutationAllowed, false);
    assert.equal(
      row.existingTinfoFile,
      row.recoveryClass === 'frozen-archived',
    );
  }
  assert.deepEqual(recoveryByClass, {
    'height-and-tinfo-non-derivable': ['120', '520'],
    'frozen-archived': ['121', '122', '131', '221', '222', '321', '322'],
    'height-recoverable-tinfo-non-derivable': ['220', '320'],
  });
  assert.equal(
    terrain.recoveryRows.find((row) => row.zoneId === '220')
      .syntheticTinfoPredictionAvailable,
    true,
  );
  assert.equal(
    terrain.recoveryRows.find((row) => row.zoneId === '320')
      .syntheticTinfoPredictionAvailable,
    true,
  );

  assert.deepEqual(terrain.clientTerrainInventory, {
    logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone',
    totalFiles: 42,
    regionPackageCount: 30,
    sharedPackageCount: 12,
    totalBytes: 563_443_084,
    fingerprintRule:
      'sorted "<name>\\0<bytes>\\n" lines, SHA-256 (directory metadata only)',
    fingerprintSha256:
      '8a01f70f560f5f5879b30ea5494a5641e6571c2be2c6a6e10a3b53fda1c722fc',
    regionPackageIds: [
      '100', '101', '102', '103', '104', '200', '201', '202', '203', '204',
      '300', '301', '302', '303', '304', '400', '401', '402', '403', '404',
      '405', '406', '407', '408', '409', '410', '500', '501', '502', '503',
    ],
    sharedPackageNames: [
      'detail.grs', 'detailinfo_dds.grs', 'detailmap_dds.grs', 'etc.grs',
      'etc_dds.grs', 'etc_png.grs', 'info.grs', 'map_dds.grs', 'map_png.grs',
      'water.grs', 'water_dds.grs', 'water_png.grs',
    ],
    registryIds: ['100', '410'],
    activeInteriorRegisteredIds: [],
    activeInteriorPackageIds: [],
    allActiveInteriorsAbsent: true,
  });

  assert.equal(terrain.serverProtocol.evidenceLayer, 'prior-static-server-protocol');
  assert.equal(terrain.serverProtocol.runtimeClaim, false);
  assert.equal(terrain.serverProtocol.filePattern, './tinfo%03d.raw');
  assert.deepEqual(terrain.serverProtocol.missingOrTruncatedBehavior, {
    readSucceeds: false,
    hasTinfo: 0,
    getTinfoPosition: 0,
    isForbidPosition: 0,
  });
  assert.equal(terrain.historicalEvidence.historicalLogsOnly, true);
  assert.equal(terrain.historicalEvidence.runtimeClaim, false);
  assert.deepEqual(terrain.historicalEvidence.missingTerrainFiles, {
    totalNoSuchFileLines: 60,
    heightByZone: { 0: 8, 120: 8, 520: 7 },
    tinfoByZone: { 0: 8, 120: 8, 220: 7, 320: 7, 520: 7 },
  });
  assert.deepEqual(terrain.historicalEvidence.spawnMismatch, {
    totalRows: 27_189,
    totalMismatches: 6_045,
    mismatchZoneIds: [120, 220, 320, 520],
    byZone: {
      0: { total: 1_515, mismatch: 0, pairs: {} },
      120: { total: 1_515, mismatch: 1_515, pairs: { '76/0': 1_515 } },
      220: { total: 1_512, mismatch: 1_512, pairs: { '94/0': 1_512 } },
      320: {
        total: 1_509,
        mismatch: 1_509,
        pairs: { '52/0': 1_508, '53/0': 1 },
      },
      520: { total: 1_509, mismatch: 1_509, pairs: { '23/0': 1_509 } },
    },
  });
  assert.deepEqual(terrain.policy, {
    doNotCreateFabricatedTerrainFiles: true,
    syntheticPredictionNotWritten: true,
    tinfo220And320ExistingFile: false,
    mutationAllowed: false,
    frozenTerrainGapWhereAbsentRemainsOpen: true,
    clientTerrainAbsentAll11Interiors: true,
    runtimeClaim: false,
  });
});

test('E147 residuals carry only E144-R01/R02/R03/R06 and keep gaps open', () => {
  const { acceptance, evidence, manifest } = artifacts;
  const expectedIds = ['E147-R01', 'E147-R02', 'E147-R03', 'E147-R06'];
  assert.deepEqual(
    evidence.residuals.map((row) => [
      row.id,
      row.mapsFrom,
      row.status,
      row.area,
    ]),
    [
      [
        'E147-R01',
        'E144-R01',
        'open',
        'nif-local-to-world-placement-and-render-order',
      ],
      [
        'E147-R02',
        'E144-R02',
        'open',
        'semantic-bridge-projection-blocked',
      ],
      [
        'E147-R03',
        'E144-R03',
        'open',
        'footprint-arbitration-and-runtime-collision',
      ],
      [
        'E147-R06',
        'E144-R06',
        'open',
        'terrain-archive-runtime-parity',
      ],
    ],
  );
  assert.deepEqual(acceptance.residuals, evidence.residuals);
  assert.deepEqual(manifest.residualSummary, evidence.residuals.map((row) => ({
    id: row.id,
    mapsFrom: row.mapsFrom,
    status: row.status,
    area: row.area,
  })));
  assert.deepEqual(evidence.residualMapping, [
    {
      sourceResidualId: 'E144-R01',
      targetResidualId: 'E147-R01',
      disposition: 'carried-forward-open',
      summary:
        'NIF local-to-world composition and placement order remain unproved at original runtime.',
    },
    {
      sourceResidualId: 'E144-R02',
      targetResidualId: 'E147-R02',
      disposition: 'carried-forward-open',
      summary:
        'Semantic bridge projection and confirmed instance count remain null.',
    },
    {
      sourceResidualId: 'E144-R03',
      targetResidualId: 'E147-R03',
      disposition: 'carried-forward-open',
      summary:
        'Footprint AABB screening and sensitivity remain unarbitrated runtime candidates.',
    },
    {
      sourceResidualId: 'E144-R06',
      targetResidualId: 'E147-R06',
      disposition: 'carried-forward-open',
      summary:
        'Server/client terrain archive recovery does not prove runtime parity.',
    },
  ]);
  assert.deepEqual(acceptance.residualMapping, evidence.residualMapping);
  assert.deepEqual(manifest.residualMapping, evidence.residualMapping);
  assert.deepEqual(
    evidence.outOfScopeResiduals.map((row) => row.id),
    ['E144-R04', 'E144-R05', 'E144-R07', 'E144-R08'],
  );
  assert.equal(
    evidence.outOfScopeResiduals.every((row) => (
      row.disposition === 'untouched-out-of-scope' && row.note.length > 0
    )),
    true,
  );
  assert.deepEqual(acceptance.outOfScopeResiduals, evidence.outOfScopeResiduals);
  assert.deepEqual(manifest.outOfScopeResiduals, evidence.outOfScopeResiduals);
  assert.deepEqual(acceptance.findings, evidence.findings);
  assert.deepEqual(acceptance.decisions, evidence.decisions);
  assert.deepEqual(
    acceptance.implementationRequirements,
    evidence.implementationRequirements,
  );
  assert.equal(evidence.findings.length, 8);
  assert.equal(evidence.decisions.length, 6);
  assert.equal(evidence.implementationRequirements.length, 5);
  assert.equal(expectedIds.every((id) => (
    evidence.residuals.some((row) => row.id === id && row.status === 'open')
  )), true);
});

test('E147 manifest self-exclusion, identities and artifact links remain coherent', () => {
  const { acceptance, evidence, manifest } = artifacts;
  assert.equal(manifest.generatedBy, path.relative(repoRoot, scriptPath).replaceAll('\\', '/'));
  assert.deepEqual(manifest.script, {
    path: 'gayax-web/scripts/verify-e147-nif-transform-bridge-terrain-closure.mjs',
    ...fileIdentity(scriptPath),
  });
  assert.equal(manifest.outputDirectory, outputDirectoryRelative);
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
    logicalPath: reportRelativePath,
    outputSetMember: false,
  });
  assert.deepEqual(manifest.inputs, evidence.inputs);
  assert.deepEqual(manifest.inputSummary, evidence.inputSummary);
  assert.deepEqual(manifest.workspaceSources, evidence.workspaceSources);
  assert.deepEqual(manifest.sourceAnchors, evidence.sourceAnchors);
  assert.deepEqual(
    manifest.supplementalReadInventories,
    evidence.supplementalReadInventories,
  );
  assert.deepEqual(evidence.artifactIndex, acceptance.artifactIndex);

  const manifestOnDiskHash = sha256(
    fs.readFileSync(path.join(baselineDirectory, 'manifest.json')),
  );
  for (const fileName of expectedOutputNames) {
    const filePath = path.join(baselineDirectory, fileName);
    const raw = fs.readFileSync(filePath);
    const text = raw.toString('utf8');
    assert.equal(raw.equals(Buffer.from(stableJson(JSON.parse(text)), 'utf8')), true);
    assert.equal(text.endsWith('\n'), true);
    assert.equal(/[ \t]+$/mu.test(text), false);
    if (fileName !== 'manifest.json') {
      assert.equal(text.includes(manifestOnDiskHash), false);
      assert.deepEqual(manifest.outputs[fileName], {
        path: `${outputDirectoryRelative}/${fileName}`,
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

test('E147 consecutive writes are deterministic and no-arg mode is byte-exact readback', () => {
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
    total: 1_284,
    passed: 1_284,
    failed: 0,
    failedIds: [],
    uniqueIds: 1_284,
  });
  assert.deepEqual(readback.preSerializationAssertions, {
    total: 1_195,
    passed: 1_195,
    failed: 0,
    failedIds: [],
    uniqueIds: 1_195,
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

test('E147 exact-set readback rejects missing, extra, tampered, directory and junction entries', () => {
  const missing = copyBaseline('missing');
  fs.unlinkSync(path.join(missing, 'evidence.json'));
  const missingResult = runVerifier([], missing);
  assert.equal(missingResult.status, 1);
  assert.match(
    missingResult.stderr,
    /E147_READBACK_INCOMPLETE/u,
  );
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
  fs.unlinkSync(path.join(directoryEntry, 'bridge-footprint-candidate-matrix.json'));
  fs.mkdirSync(
    path.join(directoryEntry, 'bridge-footprint-candidate-matrix.json'),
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
