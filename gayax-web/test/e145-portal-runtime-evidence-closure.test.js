import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  CONTRACT_NAME,
  CONTRACT_SCHEMA,
  EVIDENCE_NAME,
  EVIDENCE_SCHEMA,
  EVENT_MESSAGE_BYTES,
  MANIFEST_NAME,
  MANIFEST_SCHEMA,
  MARKDOWN_NAME,
  NUMBER_DOUBLE_CONSTANT_ADDRESS,
  OUTPUT_DIRECTORY_RELATIVE,
  PARTICLE_STATE_RECORD_BYTES,
  PARTICLE_STATE_RECORD_OFFSET,
  PORTAL_NIF_SPECS,
  REPORT_RELATIVE_PATH,
  ROUND,
  SCRIPT_RELATIVE_PATH,
  STATIC_ONLY_PHRASE,
  TELEPORT_FLOAT_CONSTANT_ADDRESS,
  TEST_RELATIVE_PATH,
  TOB_RECORD_BYTES,
  assertBundleInvariants,
  assertManifestSelfExclusion,
  buildClosureContract,
  buildNifEvidence,
  computeTeleportLanding,
  createVerificationBundle,
  decodeEventMessage,
  encodeEventMessage,
  evaluateNumberRange,
  evaluateTeleportGates,
  inspectOutputDirectory,
  insertEventMessage,
  parseKeyframeDataPayload,
  parseNiPixelDataPayload,
  parseParticleGrowFadePayload,
  parseParticleStateRecord,
  parseParticleStateTailPayload,
  parseParticleSystemControllerPayload,
  parsePortalRuntimeEvidenceClosureCliArgs,
  pumpEventMessages,
  renderClosureContractMarkdown,
  runPortalRuntimeEvidenceClosureCli,
  stableJson,
  verifyOutputAgainstBundle,
  writeBundleToDirectory,
} from '../scripts/verify-e145-portal-runtime-evidence-closure.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

let liveBundle;
let temporaryRoot;

before(async () => {
  liveBundle = await createVerificationBundle({ liveRecompute: true });
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e145-'));
});

after(() => {
  if (temporaryRoot) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function removeLink(linkPath) {
  try {
    fs.unlinkSync(linkPath);
  } catch {
    fs.rmdirSync(linkPath);
  }
}

test('E145 根身份、只读边界、22/9 输入 pin、表与 TOB 闭环', () => {
  const { evidence, manifest } = liveBundle;
  assert.equal(evidence.schema, EVIDENCE_SCHEMA);
  assert.equal(evidence.schemaVersion, 1);
  assert.equal(evidence.evidenceId, 'E145');
  assert.equal(evidence.round, 107);
  assert.equal(evidence.date, '2026-12-19');
  assert.equal(evidence.issue, 114);
  assert.equal(evidence.routeKey, 'RR-06+RR-07+RR-16');
  assert.deepEqual(evidence.routeIds, ['RR-06', 'RR-07', 'RR-16']);
  assert.equal(
    evidence.title,
    'E145 Portal 36 门模型可见、动画、碰撞与 Event 运行态证据闭环',
  );
  assert.equal(
    evidence.status,
    'static-runtime-evidence-closure-complete-live-open',
  );
  assert.equal(evidence.generatedAt, ROUND.timestamp);
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.deepEqual(evidence.sourceSnapshot, {
    scope: 'observed-current-working-tree',
    claimedGloballyFrozen: false,
    boundary:
      'canonical 二进制/数据库/NIF 字节按 pin 校验；当前源码与导入元数据仅记录 working tree 观察快照，不宣称全局冻结。',
  });
  assert.equal(evidence.readonlyBoundary.mode, 'read-only-static-analysis');
  assert.equal(evidence.readonlyBoundary.staticInputsOnly, true);
  assert.equal(evidence.readonlyBoundary.runtimeClaims, false);
  assert.equal(evidence.readonlyBoundary.networkAccess, false);
  assert.equal(evidence.readonlyBoundary.serviceOrServerStarted, false);
  assert.equal(evidence.readonlyBoundary.databaseServiceStarted, false);
  assert.equal(evidence.readonlyBoundary.vmStarted, false);
  assert.equal(evidence.readonlyBoundary.guiStarted, false);
  assert.equal(evidence.readonlyBoundary.liveGameplay, false);
  assert.equal(evidence.readonlyBoundary.browserRuntimeAccepted, false);
  assert.equal(evidence.readonlyBoundary.productCodeModified, false);
  assert.equal(evidence.readonlyBoundary.assetsModified, false);
  assert.equal(evidence.readonlyBoundary.gitMutation, false);
  assert.equal(
    evidence.readonlyBoundary.sharedIndexCsvRoadmapModified,
    false,
  );

  assert.deepEqual(
    evidence.inputs.canonical.map((entry) => [
      entry.inputKey,
      entry.bytes,
      entry.sha256,
    ]),
    [
      [
        'zoned',
        3_380_823,
        '37296c8cca2659b821607ff8293a7076452fb4670a8bccf2fd1dc242847519bb',
      ],
      [
        'clientBin',
        4_337_664,
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
      ],
      [
        'zoningPointFrm',
        9_112,
        '09435ac675b15f4e4fc83230c6543a763bea1f6cbaae784edbd0ea5a45abed15',
      ],
      [
        'zoningPointMyd',
        6_930,
        'ede15e6b4a1eaa1f83b807568adebae38858a320c3a5958092038601a87fd444',
      ],
      [
        'portalFrm',
        8_768,
        '6d677fc7e64340df1ebbcc77115cf753cd3f7e26154a1b62c867e9323a0637bf',
      ],
      [
        'portalMyd',
        1_302,
        '01af9350bea75f334620416bfc3a6000e74d81ea08b0c3120da18f2e24527794',
      ],
      [
        'zoneDataFrm',
        9_409,
        '4665e6f10b1ba7571d071316d1d76a25c37ddef5a8aeb6ab59a446130c4f14f9',
      ],
      [
        'zoneDataMyd',
        18_755,
        '124bd09062a4fa459895fed13adfabcae39c40f81cf1c9c6660a62b4d88c0f69',
      ],
      [
        'spawnGroupFrm',
        9_184,
        '105a5835b950b7918be8c88208f86450bc3e23d046c3f6d77032d4efb34178de',
      ],
      [
        'spawnGroupMyd',
        1_475_174,
        'd2f5380256936696e06230e32092728e446af177709b658d51000e2457b27a24',
      ],
      [
        'contentJson',
        31_018_491,
        'f5c63665ceb3ff5c00c33d6fd2f1f7a713285ca40ef20adb6a84c7565ba84b3e',
      ],
      [
        'objectsJson',
        15_076_639,
        '1824ec66563bd57c6f783f5472a30922107ba42a85ec934b141d2b03be9369ca',
      ],
      [
        'eventContractE94',
        25_964,
        'be254dfba68bfb8ecc0738139082658fc733df1698f162aaff054b8a6fcfdf39',
      ],
      [
        'noconvertArchive',
        105,
        '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
      ],
      [
        'noconvertTobjects',
        105,
        '8dc9998bcdccba93111472dcd877c2d54d3fd742f349844870d4aed8520f9010',
      ],
      [
        'portalAssets',
        43_625,
        '982b6b307203117c282a343eae28415a142c453b57caac4955d51fc57b2922e6',
      ],
      [
        'portalAssetsManifest',
        12_847,
        '5684f6f1c529f63785baabbd520c033d2a339464748eb70a60791f421e1dd107',
      ],
      ...PORTAL_NIF_SPECS.map((spec) => [
        `nif:${spec.id}`,
        spec.bytes,
        spec.sha256,
      ]),
    ],
  );
  assert.ok(
    evidence.inputs.canonical.every((entry) => (
      entry.pinned.bytes === entry.bytes
      && entry.pinned.sha256 === entry.sha256
    )),
  );
  assert.deepEqual(
    evidence.inputs.workspace.map((entry) => [
      entry.path,
      entry.bytes,
      entry.lines,
      entry.sha256,
    ]),
    [
      [
        'gayax-web/src/worlds.js',
        33_415,
        1_032,
        '288502ee34d2eac170999119912fb8b82a0570202926bb350325cc479d4adc2a',
      ],
      [
        'gayax-web/public/world-renderer.js',
        561_013,
        17_718,
        '1f6fb8c03a24afb35e70c5ee78b76020dc9d2ccb0d6dcaa1d404ff2450b15fb0',
      ],
      [
        'gayax-web/src/portal-assets.js',
        3_427,
        126,
        '4e3ca41c757ba6be67499fef8aece374c859a614caea4bfcf46707ae077e8569',
      ],
      [
        'gayax-web/src/server.js',
        65_960,
        2_075,
        '4d8eb355d2107647f6fc6cae18c985bf72fe0118e4ecd10d0d1b64a718c5ff0f',
      ],
      [
        'gayax-web/scripts/import-gayax-portal-assets.js',
        36_262,
        1_074,
        'afe156ee98a0f6ee4737b83a63c46970c81d1ee05aed93163a44528638b72aa1',
      ],
      [
        'gayax-web/src/scene-collision.js',
        35_985,
        1_059,
        '8fe24a1e98fed61c283adddf6ca8edf620ec0d5b2a569af644fdb9f635e2394a',
      ],
      [
        'gayax-web/src/environment-mesh.js',
        36_679,
        1_032,
        '13856dd8d00404f6fc654284adf3bb3010e4d6044e2c363628b2b64af6b6c3fe',
      ],
      [
        'gayax-web/src/nif-format.js',
        72_067,
        2_412,
        '0f94e47b34ee887f133a990621e6d6528b800956bb2382185c1b167bfc3290bd',
      ],
      [
        'gayax-web/scripts/legacy-mysql.js',
        8_474,
        304,
        '23ca97417b2141339c7cdbbfea8a3eb0330041e07300e2f9b1e0e3329de3800f',
      ],
    ],
  );
  assert.ok(
    evidence.inputs.workspace.every((entry) => (
      entry.snapshotScope === 'observed-current-working-tree'
      && entry.claimedGloballyFrozen === false
    )),
  );
  assert.deepEqual(
    evidence.inputs.tobDirectories.map((entry) => [
      entry.key,
      entry.fileCount,
      entry.bytes,
      entry.recordCount,
      entry.aggregateHash,
    ]),
    [
      [
        'mapTob',
        39,
        462_560,
        14_455,
        '053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4',
      ],
      [
        'zoneInfo',
        39,
        462_560,
        14_455,
        '053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4',
      ],
    ],
  );

  assert.deepEqual(
    evidence.tables.mysql.map((entry) => [
      entry.name,
      entry.recordLength,
      entry.physicalRowCount,
      entry.activeRowCount,
      entry.columnCount,
      entry.activeStateBytes,
    ]),
    [
      ['Portal', 31, 42, 42, 8, [255]],
      ['ZoningPoint', 63, 110, 110, 17, [255]],
      ['ZoneData', 341, 55, 55, 23, [255]],
      ['SpawnGroup', 46, 32_069, 32_069, 14, [255]],
    ],
  );
  assert.deepEqual(
    evidence.tables.portalAnchors.map((entry) => [
      entry.portalId,
      entry.destinationZoneId,
      entry.x,
      entry.y,
      entry.z,
      entry.physicalIndex,
    ]),
    [
      [10101, 101, -8967, 42_998, 15, 8],
      [12001, 120, -3048, 47_858, 45, 15],
      [20101, 201, 14_685, 9_149, 186, 20],
      [22001, 220, -2513, 9_066, 257, 26],
      [30101, 301, 28_803, 21_386, 327, 31],
      [32001, 320, 27_312, 27_968, 362, 37],
    ],
  );
  assert.equal(evidence.tables.zoningPointRowsAvailable, 110);
  assert.equal(evidence.tables.activeZoningPointRowCount, 37);
  assert.equal(evidence.tables.activeWorldBounds.length, 17);
  assert.deepEqual(
    evidence.tables.activeWorldBounds
      .map((entry) => entry.zoneId)
      .sort((left, right) => left - right),
    [120, 121, 122, 131, 199, 220, 221, 222, 299, 320, 321, 322, 399, 410, 499, 520, 599],
  );
  assert.deepEqual(
    evidence.tables.activeWorldBounds.find((entry) => entry.zoneId === 499)
      .bounds,
    { minX: 0, minY: 13_000, maxX: 25_000, maxY: 35_000 },
  );
  assert.deepEqual(
    [
      evidence.tables.spawnGroup.recordLength,
      evidence.tables.spawnGroup.eventIdColumnOffset,
      evidence.tables.spawnGroup.eventIdZeroRows,
      evidence.tables.spawnGroup.eventIdNonZeroRows,
      evidence.tables.spawnGroup.distinctEventIds,
    ],
    [46, 7, 32_069, 0, [0]],
  );
  assert.deepEqual(evidence.tables.eventIdImports, {
    content: {
      rowCount: 16_629,
      field: 'eventId',
      zeroRows: 16_629,
      nonZeroRows: 0,
    },
    objects: {
      rowCount: 32_069,
      field: 'EventID',
      zeroRows: 32_069,
      nonZeroRows: 0,
    },
  });
  assert.deepEqual(
    [
      evidence.events.eventContractE94.table.recordLength,
      evidence.events.eventContractE94.table.physicalRowCount,
      evidence.events.eventContractE94.table.activeRowCount,
      evidence.events.eventContractE94.queue.slotCount,
      evidence.events.eventContractE94.queue.slotBytes,
      evidence.events.eventContractE94.heartbeat.queuePumpDeltaSeconds,
    ],
    [39, 0, 0, 32, 16, 6],
  );

  assert.equal(evidence.tob.recordBytes, TOB_RECORD_BYTES);
  assert.equal(evidence.tob.recordBytes, 32);
  assert.equal(evidence.tob.type6Records.length, 10);
  assert.deepEqual(
    evidence.tob.matchedRecords.map((entry) => [
      entry.key,
      entry.typeId,
      entry.noconvert.normalizedFileName,
      entry.matchedGates.map((gate) => [
        gate.gateCode,
        gate.zoningPointPhysicalIndex,
      ]),
    ]),
    [
      ['z103:411', 3, 'portal_1.nif', [['G09', 42]]],
      ['z203:28', 3, 'portal_1.nif', [['G15', 43]]],
      ['z203:453', 3, 'portal_1.nif', [['G19', 48]]],
      ['z303:75', 3, 'portal_1.nif', [['G24', 49]]],
    ],
  );
  assert.deepEqual(
    evidence.tob.excludedRecords.map((entry) => [
      entry.key,
      entry.noconvert.normalizedFileName,
      entry.matchedGates.length,
      entry.classification,
    ]),
    [
      ['z102:856', 'ge_portal.nif', 0, 'excluded-no-active-zp-match'],
      ['z104:389', 'ge_portal.nif', 0, 'excluded-no-active-zp-match'],
      ['z201:604', 'es_portal.nif', 0, 'excluded-no-active-zp-match'],
      ['z204:1124', 'es_portal.nif', 0, 'excluded-no-active-zp-match'],
      ['z301:473', 'el_portal.nif', 0, 'excluded-no-active-zp-match'],
      ['z303:246', 'el_portal.nif', 0, 'excluded-no-active-zp-match'],
    ],
  );

  assert.deepEqual(
    evidence.residuals.map((entry) => [entry.id, entry.status]),
    [
      ['E145-R01', 'open'],
      ['E145-R02', 'open'],
      ['E145-R03', 'open'],
      ['E145-R04', 'open'],
      ['E145-R05', 'open'],
      ['E145-R06', 'open'],
      ['E145-R07', 'open'],
    ],
  );
  assert.equal(manifest.inputs.canonical.length, 22);
  assert.equal(manifest.inputs.workspace.length, 9);
  assert.equal(manifest.inputs.tobDirectories.length, 2);
  assert.equal(manifest.deliverables.report.logicalPath, REPORT_RELATIVE_PATH);
  assert.equal(manifest.deliverables.report.outputSetMember, false);
});

test('E145 36 门稳定投影、4/6/32/26 主口径与当前 Web 0/36', () => {
  const { evidence } = liveBundle;
  const gates = evidence.gates36.gates;
  assert.equal(gates.length, 36);
  assert.deepEqual(
    gates.map((gate) => gate.code),
    Array.from({ length: 36 }, (_, index) => (
      `G${String(index + 1).padStart(2, '0')}`
    )),
  );
  assert.deepEqual(
    gates.map((gate) => [gate.zoneId, gate.destinationZoneId]),
    [
      [120, 199], [121, 131], [121, 199], [122, 199], [131, 121],
      [199, 120], [199, 121], [199, 122], [199, 299], [199, 499],
      [199, 599], [220, 299], [221, 299], [222, 299], [299, 199],
      [299, 220], [299, 221], [299, 222], [299, 399], [299, 499],
      [320, 399], [321, 399], [322, 399], [399, 299], [399, 320],
      [399, 321], [399, 322], [399, 499], [410, 499], [499, 199],
      [499, 299], [499, 399], [499, 410], [520, 599], [599, 199],
      [599, 520],
    ],
  );
  assert.deepEqual(evidence.gates36.routeKindCounts, {
    gateway: 16,
    dungeon: 16,
    island: 2,
    hub: 2,
  });
  assert.equal(
    gates.filter((gate) => Number.isInteger(gate.routeZpid)).length,
    34,
  );
  assert.deepEqual(
    gates.filter((gate) => gate.routeCombinedZoneMapping)
      .map((gate) => gate.code),
    ['G29', 'G33'],
  );
  assert.deepEqual(
    gates.filter((gate) => gate.routeZpid === null)
      .map((gate) => gate.code),
    ['G29', 'G33'],
  );
  assert.deepEqual(
    gates.filter((gate) => gate.routeTicketRequired)
      .map((gate) => [
        gate.code,
        gate.routeTicket.needItemId,
        gate.routeTicket.needItemTypeLabel,
      ]),
    [
      ['G11', 2031, 'disappear'],
      ['G35', 2030, 'disappear'],
    ],
  );
  assert.deepEqual(
    gates.filter((gate) => gate.triggerBoxAdjusted)
      .map((gate) => gate.code),
    ['G01'],
  );
  assert.deepEqual(gates[0].triggerBox, {
    min: { x: 511.75, y: 0 },
    max: { x: 579.9, y: 104 },
  });
  assert.equal(gates[0].triggerBoxClampDelta.min.y, 261.000437);

  const direct = evidence.gates36.resourceClosureSummary
    .directStaticBinding;
  const heuristic = evidence.gates36.resourceClosureSummary
    .heuristicExactAnchor;
  const unclosed = evidence.gates36.resourceClosureSummary
    .unclosedDirectBinding;
  const noEvidence = evidence.gates36.resourceClosureSummary
    .noEvidenceSubset;
  assert.deepEqual(direct.gateCodes, ['G09', 'G15', 'G19', 'G24']);
  assert.deepEqual(
    heuristic.gateCodes,
    ['G01', 'G06', 'G12', 'G16', 'G21', 'G25'],
  );
  assert.deepEqual(direct.gateCodes, ['G09', 'G15', 'G19', 'G24']);
  assert.equal(direct.count, 4);
  assert.equal(heuristic.count, 6);
  assert.equal(unclosed.count, 32);
  assert.equal(noEvidence.count, 26);
  assert.equal(direct.currentWebModelMismatchCount, 4);
  assert.equal(heuristic.subsetOfUnclosedDirectBinding, true);
  assert.equal(noEvidence.subsetOfUnclosedDirectBinding, true);
  assert.equal(unclosed.containsHeuristicSubsetCount, 6);
  assert.equal(unclosed.containsNoEvidenceSubsetCount, 26);
  assert.ok(heuristic.gateCodes.every((code) => unclosed.gateCodes.includes(code)));
  assert.ok(noEvidence.gateCodes.every((code) => unclosed.gateCodes.includes(code)));
  assert.equal(
    heuristic.gateCodes.filter((code) => noEvidence.gateCodes.includes(code))
      .length,
    0,
  );
  assert.equal(
    unclosed.gateCodes.filter((code) => direct.gateCodes.includes(code)).length,
    0,
  );
  assert.deepEqual(
    gates.filter((gate) => gate.resourceBindingClass === 'direct')
      .map((gate) => [
        gate.code,
        gate.webCurrentResolvedModelId,
        gate.directModelMismatch,
        gate.directTobEvidence.modelId,
        gate.directTobEvidence.type6Records.map((entry) => entry.tobKey),
      ]),
    [
      ['G09', 'ge_portal', true, 'portal_1', ['z103:411']],
      ['G15', 'ge_portal', true, 'portal_1', ['z203:28']],
      ['G19', 'ge_portal', true, 'portal_1', ['z203:453']],
      ['G24', 'ge_portal', true, 'portal_1', ['z303:75']],
    ],
  );
  assert.deepEqual(
    gates.filter((gate) => gate.resourceBindingClass === 'heuristic')
      .map((gate) => [
        gate.code,
        gate.webCurrentResolvedModelId,
        gate.anchorPortalId,
        gate.exactAnchorHeuristic.modelId,
      ]),
    [
      ['G01', 'es_portal', 12001, 'es_portal'],
      ['G06', 'es_portal', 10101, 'es_portal'],
      ['G12', 'es_portal', 22001, 'es_portal'],
      ['G16', 'es_portal', 20101, 'es_portal'],
      ['G21', 'es_portal', 32001, 'es_portal'],
      ['G25', 'es_portal', 30101, 'es_portal'],
    ],
  );

  assert.ok(gates.every((gate) => gate.visible === false));
  assert.ok(gates.every((gate) => gate.visibleInWorld === false));
  assert.ok(gates.every((gate) => gate.webCurrentRendered === false));
  assert.deepEqual(
    {
      es: gates.filter((gate) => gate.webCurrentResolvedModelId === 'es_portal')
        .length,
      ge: gates.filter((gate) => gate.webCurrentResolvedModelId === 'ge_portal')
        .length,
      rendered: gates.filter((gate) => gate.webCurrentRendered).length,
    },
    { es: 6, ge: 30, rendered: 0 },
  );
  assert.equal(evidence.gates36.currentWebRenderData.perWorld.length, 17);
  assert.equal(
    evidence.gates36.currentWebRenderData.totalVisibleRenderCount,
    0,
  );
  assert.ok(
    evidence.gates36.currentWebRenderData.perWorld.every(
      (entry) => entry.visibleRenderCount === 0,
    ),
  );
  assert.equal(evidence.web.renderer.resolvePortalRenderDataTotal, 0);
  assert.equal(
    evidence.gates36.resourceClosureSummary.runtimeObserved
      .anyRuntimeClosedGateCount,
    0,
  );

  assert.ok(gates.every((gate) => (
    gate.runtimeVisibility.status === 'open'
    && gate.runtimeVisibility.observed === null
    && gate.runtimeVisibility.currentWebVisible === false
    && gate.runtimeVisibility.currentWebVisibleInWorld === false
    && gate.animationEvidence.runtimeStatus === 'open'
    && gate.animationEvidence.runtimePlaybackObserved === null
    && gate.collisionEvidence.layers.originalWorldSpatialTreeQuery.status
      === 'open'
    && gate.collisionEvidence.layers.originalWorldSpatialTreeQuery.observed
      === null
    && gate.collisionEvidence.layers.portalNifShapeFlagsPropagate.authority
      === 'candidate-diagnostic-only'
    && gate.eventBinding.status === 'open'
    && gate.eventBinding.eventId === null
    && gate.eventBinding.skillOrEffectId === null
    && gate.eventBinding.triggerFrequency === null
    && gate.eventBinding.observed === null
    && gate.runtimeEventTriggered.status === 'open'
    && gate.runtimeEventTriggered.observed === null
    && gate.runtimeLanding.status === 'open'
    && gate.runtimeLanding.observed === null
    && gate.runtimeLanding.rngSeed === null
    && gate.runtimeLanding.sampleTrace === null
  )));

  assert.deepEqual(evidence.web.portalAssets.allowlistedModelIds, [
    'es_portal',
    'ge_portal',
  ]);
  assert.deepEqual(evidence.web.importer.modelSpecIds, [
    'es_portal',
    'ge_portal',
  ]);
  assert.deepEqual(evidence.web.importer.convertedModelIds, [
    'es_portal',
    'ge_portal',
  ]);
  assert.deepEqual(evidence.web.importer.archivedUnconvertedModelIds, [
    'portal_1',
    'el_portal',
    'ge_fire02',
  ]);
  assert.deepEqual(
    evidence.web.portalAssets.runtimeTextures.map((entry) => entry.fileName),
    [
      'es_portal_00.png',
      'es_portal_01.png',
      'ge_portal_00.png',
      'ge_portal_01.png',
    ],
  );
  assert.deepEqual(evidence.web.portalAssets.archivedModelAvailability, {
    portal_1: null,
    el_portal: null,
    ge_fire02: null,
  });
  assert.equal(evidence.web.collision.authority, 'candidate-diagnostic-only');
  assert.equal(
    evidence.web.collision.candidateIndexPolicy.authoritativeBlockingApplied,
    false,
  );
});

test('zoned/Event/teleport 二进制证据与纯函数夹具闭合', () => {
  const { evidence } = liveBundle;
  const elf = evidence.binaries.zoned.elf;
  assert.equal(elf.functions.length, 19);
  assert.deepEqual(
    elf.functions.map((entry) => [
      entry.name,
      entry.address,
      entry.size,
    ]),
    [
      ['read_portal_table', '0x08052854', 575],
      ['do_event_teleport', '0x08114894', 559],
      ['number', '0x08064f94', 105],
      ['find_spawn', '0x08088454', 55],
      ['find_portal', '0x080e6c24', 159],
      ['locate_player_zoneid_area', '0x081146e0', 433],
      ['gsend_up_leave_zone', '0x080705ec', 76],
      ['cast_art', '0x0809fc54', 1665],
      ['do_event_effect', '0x08113bec', 323],
      ['do_direct_effect', '0x080eeab0', 1296],
      ['do_direct_effect_teleport', '0x080ebcd0', 275],
      ['process_player_zoneid_area', '0x080ebc60', 110],
      ['make_eventmsg', '0x08112754', 196],
      ['send_eventmsg', '0x08112818', 200],
      ['heartbeat', '0x080632b0', 419],
      ['perform_eventcheck', '0x08115394', 98],
      ['do_event_process', '0x081151fc', 408],
      ['get_current_pulse', '0x08063940', 17],
      ['delete_eventmsg', '0x081128e0', 147],
    ],
  );
  assert.equal(elf.callEdges.length, 20);
  assert.deepEqual(
    elf.callEdges.map((entry) => [entry.id, entry.callSite, entry.target]),
    [
      ['cast_art.to_direct_effect', '0x080a024e', '0x080eeab0'],
      ['do_event_effect.to_direct_effect', '0x08113d01', '0x080eeab0'],
      ['direct_effect.to_teleport', '0x080eeb26', '0x080ebcd0'],
      ['direct_teleport.find_portal', '0x080ebd82', '0x080e6c24'],
      ['direct_teleport.process_zone', '0x080ebdd9', '0x080ebc60'],
      ['process_zone.make_eventmsg', '0x080ebca8', '0x08112754'],
      ['process_zone.send_eventmsg', '0x080ebcc1', '0x08112818'],
      ['heartbeat.perform_eventcheck', '0x080633e3', '0x08115394'],
      [
        'perform_eventcheck.get_current_pulse',
        '0x081153a7',
        '0x08063940',
      ],
      [
        'perform_eventcheck.do_event_process',
        '0x081153cd',
        '0x081151fc',
      ],
      [
        'perform_eventcheck.delete_eventmsg',
        '0x081153e4',
        '0x081128e0',
      ],
      ['event_process.do_event_teleport', '0x0811532a', '0x08114894'],
      ['teleport.find_spawn', '0x081148a9', '0x08088454'],
      ['teleport.find_portal', '0x08114937', '0x080e6c24'],
      ['teleport.angle_number', '0x0811497b', '0x08064f94'],
      ['teleport.distance_number', '0x081149d6', '0x08064f94'],
      ['teleport.sin_plt', '0x081149fc', '0x08049a20'],
      ['teleport.cos_plt', '0x08114a3b', '0x0804a1c0'],
      [
        'teleport.locate_player_zoneid_area',
        '0x08114a8c',
        '0x081146e0',
      ],
      ['teleport.gsend_up_leave_zone', '0x08114a9e', '0x080705ec'],
    ],
  );
  assert.deepEqual(
    elf.numberCallEdges.map((entry) => [
      entry.id,
      entry.callSite,
      entry.targetName,
      entry.target,
    ]),
    [
      ['number.mcount', '0x08064f9a', 'mcount', '0x08049aa0'],
      ['number.random', '0x08064fb9', 'random', '0x08049cb0'],
    ],
  );
  assert.equal(elf.anchors.length, 31);
  const anchors = Object.fromEntries(
    elf.anchors.map((entry) => [entry.id, entry.address]),
  );
  assert.equal(anchors['teleport.areaField'], '0x08114996');
  assert.equal(anchors['teleport.radiusField'], '0x081149b6');
  assert.equal(anchors['teleport.pointOneConstant'], '0x08114988');
  assert.equal(anchors['teleport.tenConstant'], '0x08114a6a');
  assert.equal(anchors['makeEventmsg.portalParamHigh16'], '0x081127db');
  assert.equal(anchors['performEventcheck.duePulseCompare'], '0x081153c2');
  assert.equal(
    NUMBER_DOUBLE_CONSTANT_ADDRESS,
    0x081462c8,
  );
  assert.deepEqual(elf.numberDoubleConstant, {
    address: '0x081462c8',
    fileOffset: 1_041_096,
    bytesHex: '000000000000e041',
    value: 2 ** 31,
  });
  assert.equal(TELEPORT_FLOAT_CONSTANT_ADDRESS, 0x081606c0);
  assert.deepEqual(elf.teleportFloatConstant, {
    address: '0x081606c0',
    fileOffset: 1_148_608,
    bytesHex: 'cdcccc3d00002041',
    values: [0.10000000149011612, 10],
  });
  assert.equal(evaluateNumberRange(5, 15, 0), 5);
  assert.equal(evaluateNumberRange(5, 15, 1_073_741_824), 10);
  assert.equal(evaluateNumberRange(5, 15, 2 ** 31 - 1), 15);
  assert.equal(evaluateNumberRange(15, 5, 1_234_567_890), 11);
  assert.equal(evaluateNumberRange(-5, -1, 0), -5);
  assert.equal(evaluateNumberRange(-5, -1, 1), -5);
  assert.equal(evaluateNumberRange(-5, -1, 1_000_000_000), -3);
  assert.equal(evaluateNumberRange(-5, -1, 2 ** 31 - 1), -1);
  assert.throws(
    () => evaluateNumberRange(1.5, 2, 0),
    /safe integers/u,
  );
  assert.throws(
    () => evaluateNumberRange(1, 2, -1),
    /\[0, 2\^31\)/u,
  );
  assert.throws(
    () => evaluateNumberRange(1, 2, 2 ** 31),
    /\[0, 2\^31\)/u,
  );

  assert.deepEqual(
    computeTeleportLanding({
      radius: 5,
      area: 15,
      distanceSample: 0,
      angleSample: 0,
    }),
    {
      distanceRaw: 5,
      angleRaw: 0,
      scale: 0.10000000149011612,
      distance: 0.5000000074505806,
      angleRadians: 0,
      offset: { x: 0, y: 0.5000000074505806, z: 10 },
    },
  );
  assert.deepEqual(
    computeTeleportLanding({
      radius: 5,
      area: 15,
      distanceSample: 2 ** 31 - 1,
      angleSample: 2 ** 31 - 1,
    }),
    {
      distanceRaw: 15,
      angleRaw: 628,
      scale: 0.10000000149011612,
      distance: 1.5000000223517418,
      angleRadians: 62.80000093579292,
      offset: {
        x: -0.047770126161689935,
        y: 1.499239167745334,
        z: 10,
      },
    },
  );
  assert.throws(
    () => computeTeleportLanding({
      radius: Number.NaN,
      area: 15,
      distanceSample: 0,
      angleSample: 0,
    }),
    /safe integers/u,
  );

  const passGates = evaluateTeleportGates({
    spawnFound: true,
    spawnState: 2,
    recordKind: 0,
    recordFlags: 0,
    eventType: 0x0e,
    portalId: 10101,
  });
  assert.equal(passGates.allowed, true);
  assert.equal(passGates.portalId, 10101);
  assert.equal(passGates.failedGates.length, 0);
  assert.equal(
    passGates.status,
    'static-gates-pass-runtime-unobserved',
  );
  const rejectGates = evaluateTeleportGates({
    spawnFound: false,
    spawnState: 0,
    recordKind: 4,
    recordFlags: 0x200,
    eventType: 13,
    portalId: 0,
  });
  assert.equal(rejectGates.allowed, false);
  assert.equal(rejectGates.portalId, null);
  assert.deepEqual(rejectGates.failedGates, [
    'spawnFound',
    'spawnStateMask',
    'recordKindNotExcluded',
    'recordFlag200Clear',
    'eventTypeTeleport',
    'portalIdNonZero16Bit',
  ]);
  assert.throws(
    () => evaluateTeleportGates({
      spawnFound: true,
      spawnState: 2.5,
      recordKind: 0,
      recordFlags: 0,
      eventType: 14,
      portalId: 1,
    }),
    /safe integers/u,
  );

  const portalMessage = encodeEventMessage({
    actorId: 11,
    targetId: 22,
    type: 14,
    duePulse: 70,
    paramWords: [0x1234, 10101, 0x5678, 0x9abc],
  });
  assert.equal(portalMessage.length, EVENT_MESSAGE_BYTES);
  assert.equal(portalMessage.length, 28);
  assert.equal(portalMessage.readUInt16LE(18), 10101);
  assert.equal(portalMessage.readUInt32LE(24), 0);
  const decoded = decodeEventMessage(portalMessage);
  assert.deepEqual(decoded, {
    actorId: 11,
    targetId: 22,
    type: 14,
    duePulse: 70,
    paramWords: [0x1234, 10101, 0x5678, 0x9abc],
    portalId: 10101,
    portalWordHex: '7527',
    packedLowWordHex: '34127527',
    next: 0,
    bytes: 28,
    sha256: '9b914600c0f4b4ec41b8530b661db181c99940422e583ab044771adafd668f76',
  });
  assert.throws(
    () => encodeEventMessage({
      actorId: -1,
      targetId: 0,
      type: 0,
      duePulse: 0,
      paramWords: [0, 0, 0, 0],
    }),
    /eventmsg fields out of range/u,
  );
  assert.throws(
    () => encodeEventMessage({
      actorId: 0,
      targetId: 0,
      type: 0,
      duePulse: 0,
      paramWords: [0, 0, 0],
    }),
    /eventmsg fields out of range/u,
  );
  assert.throws(
    () => decodeEventMessage(Buffer.alloc(27)),
    /exactly 28 B/u,
  );
  assert.throws(
    () => decodeEventMessage('not-a-buffer'),
    /must be a Buffer/u,
  );

  const baseQueue = [
    { id: 'due10a', duePulse: 10 },
    { id: 'due10b', duePulse: 10 },
    { id: 'due20', duePulse: 20 },
  ];
  const inserted = insertEventMessage(baseQueue, {
    id: 'due10c',
    duePulse: 10,
  });
  assert.deepEqual(inserted.map((entry) => entry.id), [
    'due10a',
    'due10b',
    'due10c',
    'due20',
  ]);
  assert.equal(baseQueue.length, 3);
  assert.deepEqual(
    insertEventMessage(baseQueue, { id: 'due5', duePulse: 5 })
      .map((entry) => entry.id),
    ['due5', 'due10a', 'due10b', 'due20'],
  );
  assert.deepEqual(
    insertEventMessage(baseQueue, { id: 'due30', duePulse: 30 })
      .map((entry) => entry.id),
    ['due10a', 'due10b', 'due20', 'due30'],
  );
  assert.throws(
    () => insertEventMessage(null, { duePulse: 1 }),
    /queue must be an array/u,
  );
  assert.throws(
    () => insertEventMessage(baseQueue, { duePulse: -1 }),
    /duePulse must be a non-negative integer/u,
  );
  assert.deepEqual(
    pumpEventMessages(
      insertEventMessage(baseQueue, { id: 'due20b', duePulse: 20 }),
      20,
    ),
    {
      processed: [
        { id: 'due10a', duePulse: 10 },
        { id: 'due10b', duePulse: 10 },
        { id: 'due20', duePulse: 20 },
        { id: 'due20b', duePulse: 20 },
      ],
      remaining: [],
    },
  );
  assert.throws(
    () => pumpEventMessages(baseQueue, -1),
    /currentPulse must be a non-negative integer/u,
  );
});

test('PE app-cull 全 .text 扫描 13/44/37/5/7 与静态控制流锚点', () => {
  const { evidence } = liveBundle;
  const pe = evidence.binaries.client.pe;
  assert.equal(pe.functions.length, 14);
  assert.deepEqual(
    pe.functions.map((entry) => [
      entry.name,
      entry.address,
      entry.size,
    ]),
    [
      ['FUN_0043bb40', '0x0043bb40', 276],
      ['FUN_006087d0', '0x006087d0', 297],
      ['FUN_0056bed0', '0x0056bed0', 255],
      ['FUN_0056bfe0', '0x0056bfe0', 669],
      ['FUN_0056f0f0', '0x0056f0f0', 879],
      ['FUN_0056f530', '0x0056f530', 672],
      ['FUN_00568290', '0x00568290', 211],
      ['FUN_005834d0', '0x005834d0', 1883],
      ['FUN_00584670', '0x00584670', 449],
      ['FUN_00584880', '0x00584880', 199],
      ['FUN_004a4140', '0x004a4140', 176],
      ['FUN_004a4cd0', '0x004a4cd0', 697],
      ['FUN_0056f7d0', '0x0056f7d0', 228],
      ['FUN_00579690', '0x00579690', 1826],
    ],
  );
  assert.equal(pe.anchors.length, 25);
  assert.equal(pe.calls.length, 16);
  assert.deepEqual(
    pe.appCullScans.map((entry) => [entry.id, entry.matchCount]),
    [
      ['readBit0', 13],
      ['orBit0', 44],
      ['clearWordBit0', 37],
      ['clearByteBit0', 5],
      ['directByteWriteOne', 7],
    ],
  );
  assert.ok(
    pe.appCullScans.every((entry) => (
      entry.matches.length === entry.matchCount
      && entry.scanScope === 'whole-PE-.text-section'
      && entry.registerBytePattern.includes('not runtime access events')
    )),
  );
  assert.deepEqual(
    pe.appCullScans.map((entry) => entry.label),
    [
      'test byte [reg+0x14],1',
      'or byte [reg+0x14],1',
      'and word [reg+0x14],0xfffe',
      'and byte [reg+0x14],0xfe',
      'mov byte [reg+0x14],1',
    ],
  );
  assert.deepEqual(
    pe.appCullScans.find((entry) => entry.id === 'clearByteBit0')
      .matches.map((entry) => entry.address),
    [
      '0x005f89bb',
      '0x00611766',
      '0x006118e5',
      '0x00611a39',
      '0x00611ba2',
    ],
  );
  assert.deepEqual(
    pe.appCullScans.find((entry) => entry.id === 'directByteWriteOne')
      .matches.map((entry) => entry.address),
    [
      '0x00592ab8',
      '0x00592af8',
      '0x005ca5fe',
      '0x005ca61d',
      '0x005ca63b',
      '0x005ca65d',
      '0x00650870',
    ],
  );
  assert.deepEqual(
    {
      firstRead: pe.appCullScans[0].matches[0].address,
      lastRead: pe.appCullScans[0].matches.at(-1).address,
      firstOr: pe.appCullScans[1].matches[0].address,
      lastOr: pe.appCullScans[1].matches.at(-1).address,
      firstWordClear: pe.appCullScans[2].matches[0].address,
      lastWordClear: pe.appCullScans[2].matches.at(-1).address,
    },
    {
      firstRead: '0x0041f651',
      lastRead: '0x005c2da7',
      firstOr: '0x004104bf',
      lastOr: '0x005f89b3',
      firstWordClear: '0x0040e64f',
      lastWordClear: '0x0057aba9',
    },
  );
  const anchorByKey = Object.fromEntries(
    pe.anchors.map((entry) => [entry.id, entry.address]),
  );
  assert.equal(anchorByKey['collector.skipBranch'], '0x0043bb5c');
  assert.equal(anchorByKey['enqueue.vtableDispatch'], '0x006087e8');
  assert.equal(anchorByKey['loaderBudget.clearBefore'], '0x0056f2ea');
  assert.equal(anchorByKey['collision.clearMaskLow'], '0x005682a1');
  assert.equal(anchorByKey['collision.nocollisionRtti'], '0x005848aa');
  assert.equal(anchorByKey['spatial.worldInit'], '0x0057879e');
  assert.equal(anchorByKey['spatial.worldReset'], '0x0057e4bc');
  const callByKey = Object.fromEntries(
    pe.calls.map((entry) => [entry.id, entry.target]),
  );
  assert.equal(callByKey['nocollision.recurse'], '0x00584880');
  assert.equal(callByKey['spatial.dispatch'], '0x004a4cd0');
  assert.match(
    evidence.binaries.client.appCullControlBoundary.scans,
    /13 read-bit0 \/ 44 or-bit0 \/ 37 word-clear \/ 5 byte-clear \/ 7 direct-write-one/u,
  );
  assert.match(
    evidence.binaries.client.appCullControlBoundary.boundary,
    /真实帧时序.*未观测/u,
  );
});

test('五份 NIF 静态解析、可见投影、碰撞候选与动画负载闭合', () => {
  const { evidence } = liveBundle;
  assert.equal(evidence.nifs.models.length, 5);
  assert.deepEqual(
    evidence.nifs.models.map((model) => [
      model.id,
      model.fileName,
      model.bytes,
      model.sha256,
      model.parser.blockCount,
      model.parser.shapeBlockCount,
      model.visibility.survivingShapeCount,
      model.visibility.appCulledShapeCount,
      model.visibility.morphExcludedShapeCount,
      model.collisionCandidates.count,
      model.collisionCandidates.triangleCount,
    ]),
    [
      [
        'es_portal',
        'es_portal.nif',
        40_269,
        '32ed1cf7827a486f59218b07852802a37b51b2df6dcf618dd2a235c6d410c65b',
        37,
        6,
        2,
        4,
        0,
        4,
        160,
      ],
      [
        'ge_portal',
        'ge_portal.nif',
        44_966,
        '4da70fa3443fe5818e191b32a3dbc526f318ccf49ec202db4792282fdcf6ae61',
        128,
        36,
        2,
        34,
        0,
        34,
        76,
      ],
      [
        'portal_1',
        'portal_1.nif',
        582_544,
        '1ec9690039f75073506e1e86807d774902481611a1901df3f714352bcb43d00a',
        24,
        2,
        2,
        0,
        0,
        1,
        2,
      ],
      [
        'el_portal',
        'el_portal.nif',
        139_726,
        'bb4224e30388243a9d031444a8d5e130779012dfd17fc0c3e5e1204780971243',
        259,
        42,
        2,
        1,
        39,
        3,
        574,
      ],
      [
        'ge_fire02',
        'ge_fire02.nif',
        66_848,
        '42738c25d9a24eea8fdb6008ede0eea8512a93d612421dae6730eaf618fe020d',
        54,
        4,
        4,
        0,
        0,
        1,
        4,
      ],
    ],
  );
  assert.deepEqual(
    evidence.nifs.models.map((model) => [
      model.id,
      model.staticAnimationSummary.kinds,
      model.staticAnimationSummary.runtimePlaybackObserved,
      model.staticAnimationSummary.runtimeStatus,
      model.visibility.originalRuntimeVisibility,
      model.visibility.runtimeVisibilityStatus,
    ]),
    [
      [
        'es_portal',
        ['NiKeyframeController/NiKeyframeData'],
        null,
        'open',
        null,
        'open',
      ],
      [
        'ge_portal',
        ['NiUVController/NiUVData'],
        null,
        'open',
        null,
        'open',
      ],
      [
        'portal_1',
        [
          'NiParticleSystemController/NiRotatingParticlesData',
          'NiParticleGrowFade',
        ],
        null,
        'open',
        null,
        'open',
      ],
      [
        'el_portal',
        [
          'NiFlipController',
          'NiGeomMorpherController/NiMorphData',
          'NiPixelData',
        ],
        null,
        'open',
        null,
        'open',
      ],
      [
        'ge_fire02',
        [
          'NiParticleSystemController/NiRotatingParticlesData',
          'NiParticleGrowFade',
        ],
        null,
        'open',
        null,
        'open',
      ],
    ],
  );
  const byId = Object.fromEntries(
    evidence.nifs.models.map((model) => [model.id, model]),
  );
  for (const model of evidence.nifs.models) {
    assert.equal(model.bounds.coordinateProjection, 'web=(scene.x, scene.z, -scene.y)');
    assert.equal(model.collisionCandidates.authorityBoundary.includes('diagnostic-candidate-only'), true);
    assert.equal(model.visibility.projectionRule, 'surviving = !(flags&1) && !(ancestorNocollision && controllerType===NiGeomMorpherController)');
  }
  assert.deepEqual(byId.es_portal.bounds, {
    local: {
      min: [-1200.915771, -1180.44397, -102.857208],
      max: [1200.915405, 1200.914673, 102.857162],
    },
    scene: {
      min: [-1200.915771, -102.857166, -92.817261],
      max: [1200.915405, 102.857106, 2288.541384],
    },
    web: {
      min: [-1200.915771, -92.817261, -102.857106],
      max: [1200.915405, 2288.541384, 102.857166],
    },
    coordinateProjection: 'web=(scene.x, scene.z, -scene.y)',
  });
  assert.deepEqual(byId.ge_portal.bounds.web, {
    min: [-634.069741, -577.082406, -2452.708525],
    max: [634.078818, 2989.623779, 2453.985719],
  });
  assert.deepEqual(
    byId.el_portal.visibility.morphExcludedShapeBlockIndexes,
    [
      27, 33, 39, 45, 51, 57, 63, 69, 75, 81, 87, 93, 99, 105, 111,
      117, 123, 129, 135, 141, 147, 153, 159, 165, 171, 177, 183, 189,
      195, 201, 207, 213, 219, 225, 231, 237, 243, 249, 255,
    ],
  );
  assert.equal(byId.el_portal.visibility.morphExcludedShapesWithBit0ClearCount, 39);
  assert.deepEqual(byId.el_portal.visibility.morphExcludedShapeFlags, [212]);
  assert.deepEqual(byId.el_portal.morphProjectionCorrection, {
    productEnvironmentMeshContainsMorphExcludedRule: false,
    sharedMorphShapeCount: 39,
    sharedMorphShapesWithBit0ClearCount: 39,
    originalRuntimeVisibility: null,
    runtimeVisibilityStatus: 'open',
  });

  const esKeyframe = byId.es_portal.payloads.keyframes[0];
  assert.deepEqual(
    [
      esKeyframe.dataBlockIndex,
      esKeyframe.controllerBlockIndex,
      esKeyframe.payloadBytes,
      esKeyframe.consumedBytes,
      esKeyframe.trailingBytes,
      esKeyframe.payloadSha256,
      esKeyframe.rotationKeyCount,
      esKeyframe.translationKeyCount,
      esKeyframe.translationValuesConstant,
      esKeyframe.scaleKeyCount,
      esKeyframe.runtimePlaybackObserved,
      esKeyframe.runtimeStatus,
    ],
    [
      8,
      7,
      4_436,
      4_436,
      0,
      '84ad30c2e69790598c8e35c538b67f69b4de2dbf087a67e5243a5e163f99b2cd',
      4,
      271,
      true,
      0,
      null,
      'open',
    ],
  );
  assert.deepEqual(esKeyframe.translationTimeRange, [0, 9]);

  const uv = byId.ge_portal.payloads.uvControllers[0];
  assert.equal(uv.dataPayloadBytes, 88);
  assert.equal(uv.dataPayloadSha256, 'f8eb3f723302d9562c66596061526b092c6ac03909d6bc961f62617d00b8957f');
  assert.deepEqual(
    uv.keyGroups.map((group) => [
      group.index,
      group.numKeys,
      group.interpolation,
      group.interpolationKind,
    ]),
    [
      [0, 2, 2, 'quadratic'],
      [1, 2, 2, 'quadratic'],
      [2, 0, null, null],
      [3, 0, null, null],
    ],
  );
  assert.equal(uv.runtimePlaybackObserved, null);
  assert.equal(uv.runtimeStatus, 'open');

  const portalParticle = byId.portal_1.payloads.particleSystemControllers[0];
  assert.equal(PARTICLE_STATE_RECORD_OFFSET, 141);
  assert.equal(PARTICLE_STATE_RECORD_BYTES, 40);
  assert.deepEqual(
    [
      portalParticle.blockIndex,
      portalParticle.targetBlockIndex,
      portalParticle.dataBlockIndex,
      portalParticle.payloadBytes,
      portalParticle.header.endTime,
      portalParticle.stateHeaderOffset,
      portalParticle.slotCount,
      portalParticle.activeCount,
      portalParticle.recordOffset,
      portalParticle.recordBytes,
      portalParticle.recordCount,
      portalParticle.consecutiveSlotIndexPrefix,
      portalParticle.matchingSlotIndexCount,
      portalParticle.trailingBytes,
      portalParticle.trailingBytesHex,
      portalParticle.firstRecord.sha256,
      portalParticle.semantics,
    ],
    [
      17,
      16,
      23,
      322_554,
      16.666667938232422,
      137,
      8_060,
      1_279,
      141,
      40,
      8_060,
      1_315,
      1_315,
      13,
      'ffffffff12000000ffffffff01',
      '30829aa7640af3152ed6b9f232713f8dbb42482d402259b7e2c23c4be8e95d8d',
      'candidate-layout-not-full-particle-simulator',
    ],
  );
  assert.deepEqual(portalParticle.initialPositionCorrelation, {
    slotIndex: 1100,
    maxAbsDifference: 68.73531341552734,
  });
  assert.deepEqual(
    byId.portal_1.payloads.particleGrowFades.map((entry) => [
      entry.blockIndex,
      entry.payloadBytes,
      entry.targetRef,
      entry.grow,
      entry.fade,
      entry.trailingBytes,
    ]),
    [[18, 16, 17, 0.3333333432674408, 0.3333333432674408, 0]],
  );

  const flip = byId.el_portal.payloads.flipControllers[0];
  assert.deepEqual(
    [
      flip.blockIndex,
      flip.controllerPayloadBytes,
      flip.controllerPayloadSha256,
      flip.controller.sourceCount,
      flip.controller.textureRefs,
      flip.resolvedSourceTextures,
      flip.runtimePlaybackObserved,
      flip.runtimeStatus,
    ],
    [
      16,
      66,
      'e156446e72aeaaa840d41a481f60006dab66bb7af0503e352e8cc517206e6c82',
      6,
      [17, 17, 17, 19, 19, 19],
      [
        { blockIndex: 17, pixelDataRef: 18 },
        { blockIndex: 19, pixelDataRef: 20 },
      ],
      null,
      'open',
    ],
  );
  const morph = byId.el_portal.payloads.morphControllers;
  assert.equal(morph.count, 39);
  assert.equal(morph.dataCount, 39);
  assert.equal(morph.allControllersUniform, true);
  assert.equal(morph.allDataUniform, true);
  assert.deepEqual(morph.uniqueControllerSummary, {
    nextControllerRef: -1,
    flags: 12,
    frequency: 1,
    startTime: 0,
    endTime: 0.3333333432674408,
    alwaysUpdate: false,
  });
  assert.deepEqual(morph.payloadBytesPerData, [425]);
  assert.equal(
    morph.controllerAggregateSha256,
    'e9625b60cd1af06126f501d7b530e36bcf3be1af30b4b166c1667899d4dd959a',
  );
  assert.equal(
    morph.dataAggregateSha256,
    '056c0126a0efce78d99ef90dbbca2bf985026ed83d20ac8288b9b69cce883606',
  );
  assert.equal(morph.runtimeEvaluationObserved, null);
  assert.equal(morph.runtimeStatus, 'open');
  assert.deepEqual(
    byId.el_portal.payloads.pixelData.map((entry) => [
      entry.blockIndex,
      entry.payloadBytes,
      entry.metadataBytes,
      entry.pixelBytes,
      entry.mipmapCount,
      entry.bytesPerPixel,
      entry.width,
      entry.height,
      entry.metadataSha256,
    ]),
    [
      [
        18,
        21_996,
        144,
        21_852,
        8,
        4,
        32,
        128,
        '7dcc1cfda29867aeed01e9b1d33ee8295e5b14122e57607c5018792b5c14f129',
      ],
      [
        20,
        21_996,
        144,
        21_852,
        8,
        4,
        32,
        128,
        '7dcc1cfda29867aeed01e9b1d33ee8295e5b14122e57607c5018792b5c14f129',
      ],
    ],
  );

  const fireParticles = byId.ge_fire02.payloads.particleSystemControllers;
  assert.deepEqual(
    fireParticles.map((entry) => [
      entry.blockIndex,
      entry.targetBlockIndex,
      entry.slotCount,
      entry.activeCount,
      entry.consecutiveSlotIndexPrefix,
      entry.trailingBytesHex,
    ]),
    [
      [23, 22, 31, 5, 7, 'ffffffff18000000ffffffff01'],
      [35, 34, 794, 38, 41, 'ffffffff24000000ffffffff01'],
      [47, 46, 43, 16, 17, 'ffffffff30000000ffffffff01'],
    ],
  );
  assert.deepEqual(
    byId.ge_fire02.payloads.particleGrowFades.map((entry) => [
      entry.blockIndex,
      entry.targetRef,
      entry.grow,
      entry.fade,
    ]),
    [
      [24, 23, 0.06666667014360428, 0.6666666865348816],
      [36, 35, 0.06666667014360428, 0.4000000059604645],
      [48, 47, 0.06666667014360428, 0.7333333492279053],
    ],
  );

  const environmentMeshAnchor = evidence.web.sourceAnchors.find(
    (entry) => entry.id
      === 'source.environmentMesh.noMorphExcludedProductRule',
  );
  assert.equal(environmentMeshAnchor.actualOccurrences, 0);
  assert.equal(environmentMeshAnchor.line, null);
  assert.equal(evidence.web.sourceAnchors.length, 23);
});

test('NIF/event/teleport 辅助解析器覆盖合成夹具与拒绝负例', () => {
  const emptyKeyframe = Buffer.alloc(12);
  assert.deepEqual(parseKeyframeDataPayload(emptyKeyframe), {
    payloadBytes: 12,
    payloadSha256: sha256(emptyKeyframe),
    consumedBytes: 12,
    trailingBytes: 0,
    rotationKeyCount: 0,
    rotationType: null,
    rotationKeys: [],
    translationKeyCount: 0,
    translationType: null,
    translationKeys: [],
    scaleKeyCount: 0,
    scaleType: null,
    scaleKeys: [],
  });
  const keyframeWithTrailing = Buffer.concat([
    emptyKeyframe,
    Buffer.from([0xaa, 0xbb]),
  ]);
  assert.equal(parseKeyframeDataPayload(keyframeWithTrailing).trailingBytes, 2);
  assert.throws(
    () => parseKeyframeDataPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseKeyframeDataPayload(Buffer.from([1, 0, 0, 0])),
    /rotationType out of range/u,
  );
  assert.throws(
    () => parseKeyframeDataPayload(Buffer.alloc(8)),
    /scaleKeyCount out of range/u,
  );

  const particleHeader = Buffer.alloc(28);
  particleHeader.writeInt32LE(-1, 0);
  particleHeader.writeUInt16LE(8, 4);
  particleHeader.writeFloatLE(1, 6);
  particleHeader.writeFloatLE(2, 10);
  particleHeader.writeFloatLE(3, 14);
  particleHeader.writeFloatLE(4, 18);
  particleHeader.writeInt32LE(22, 22);
  particleHeader.writeUInt16LE(0xabcd, 26);
  assert.deepEqual(parseParticleSystemControllerPayload(particleHeader), {
    payloadBytes: 28,
    payloadSha256: sha256(particleHeader),
    headerBytes: 26,
    header: {
      nextControllerRef: -1,
      flags: 8,
      frequency: 1,
      phase: 2,
      startTime: 3,
      endTime: 4,
      targetRef: 22,
    },
    tailBytes: 2,
    tailSha256: sha256(Buffer.from([0xcd, 0xab])),
  });
  assert.throws(
    () => parseParticleSystemControllerPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseParticleSystemControllerPayload(Buffer.alloc(25)),
    /shorter than 26 B/u,
  );

  const growFade = Buffer.alloc(18);
  growFade.writeInt32LE(-1, 0);
  growFade.writeInt32LE(17, 4);
  growFade.writeFloatLE(0.25, 8);
  growFade.writeFloatLE(0.75, 12);
  growFade.writeUInt16LE(0xabcd, 16);
  assert.deepEqual(parseParticleGrowFadePayload(growFade), {
    payloadBytes: 18,
    payloadSha256: sha256(growFade),
    nextControllerRef: -1,
    targetRef: 17,
    grow: 0.25,
    fade: 0.75,
    trailingBytes: 2,
  });
  assert.throws(
    () => parseParticleGrowFadePayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseParticleGrowFadePayload(Buffer.alloc(15)),
    /shorter than 16 B/u,
  );

  const pixelData = Buffer.alloc(148);
  pixelData.writeUInt32LE(8, 36);
  pixelData.writeUInt32LE(4, 40);
  pixelData.writeUInt32LE(32, 44);
  pixelData.writeUInt32LE(128, 48);
  pixelData.writeUInt32LE(0x11223344, 144);
  const parsedPixel = parseNiPixelDataPayload(pixelData);
  assert.equal(parsedPixel.payloadBytes, 148);
  assert.equal(parsedPixel.metadataBytes, 144);
  assert.equal(parsedPixel.pixelOffset, 144);
  assert.equal(parsedPixel.pixelBytes, 4);
  assert.equal(parsedPixel.pixelSha256, sha256(Buffer.from([0x44, 0x33, 0x22, 0x11])));
  assert.equal(parsedPixel.mipmapCount, 8);
  assert.equal(parsedPixel.bytesPerPixel, 4);
  assert.equal(parsedPixel.width, 32);
  assert.equal(parsedPixel.height, 128);
  assert.throws(
    () => parseNiPixelDataPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseNiPixelDataPayload(Buffer.alloc(143)),
    /shorter than 144 B/u,
  );

  const record = Buffer.alloc(40);
  [1.25, -2.5, 3.75, 0.5, 0.25, 0.125, 4.5, 5.5].forEach(
    (value, index) => record.writeFloatLE(value, index * 4),
  );
  record.writeUInt32LE(7, 32);
  record.writeUInt16LE(9, 36);
  record.writeUInt16LE(11, 38);
  assert.deepEqual(parseParticleStateRecord(record), {
    bytes: 40,
    sha256: sha256(record),
    positionCandidate: [1.25, -2.5, 3.75],
    vectorCandidate: [0.5, 0.25, 0.125],
    scalarCandidateA: 4.5,
    scalarCandidateB: 5.5,
    flagsU32: 7,
    reservedU16: 9,
    slotIndex: 11,
    semantics: 'candidate-layout-not-full-particle-simulator',
  });
  assert.throws(
    () => parseParticleStateRecord('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseParticleStateRecord(Buffer.alloc(39)),
    /must be 40 B/u,
  );

  const tail = Buffer.alloc(141 + 2 * 40 + 13);
  tail.writeUInt16LE(2, 137);
  tail.writeUInt16LE(1, 139);
  [1, 2, 3].forEach((value, index) => tail.writeFloatLE(value, 141 + index * 4));
  tail.writeUInt16LE(0, 141 + 38);
  [4, 5, 6].forEach(
    (value, index) => tail.writeFloatLE(value, 141 + 40 + index * 4),
  );
  tail.writeUInt16LE(1, 141 + 40 + 38);
  Buffer.from('ffffffff12000000ffffffff01', 'hex').copy(
    tail,
    tail.length - 13,
  );
  const parsedTail = parseParticleStateTailPayload(tail, {
    initialPositions: new Float32Array([1, 2, 3, 4, 5, 6]),
    activeParticleCount: 2,
  });
  assert.equal(parsedTail.slotCount, 2);
  assert.equal(parsedTail.activeCount, 1);
  assert.equal(parsedTail.recordCount, 2);
  assert.equal(parsedTail.consecutiveSlotIndexPrefix, 2);
  assert.equal(parsedTail.matchingSlotIndexCount, 2);
  assert.equal(parsedTail.trailingBytesHex, 'ffffffff12000000ffffffff01');
  assert.deepEqual(parsedTail.initialPositionCorrelation, {
    slotIndex: 0,
    maxAbsDifference: 0,
  });
  assert.throws(
    () => parseParticleStateTailPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseParticleStateTailPayload(Buffer.alloc(140)),
    /shorter than 141 B/u,
  );
  const activeOverflow = Buffer.from(tail);
  activeOverflow.writeUInt16LE(3, 139);
  assert.throws(
    () => parseParticleStateTailPayload(activeOverflow),
    /activeCount exceeds slotCount/u,
  );
  assert.throws(
    () => parseParticleStateTailPayload(Buffer.alloc(142)),
    /payload length 142 != 154/u,
  );
  assert.throws(
    () => parseParticleStateTailPayload(tail, {
      initialPositions: 'not-positions',
    }),
    /Float32Array or array/u,
  );
  assert.throws(
    () => parseParticleStateTailPayload(tail, {
      initialPositions: [1, 2, 3],
      activeParticleCount: -1,
    }),
    /non-negative/u,
  );

  assert.equal(
    stableJson({ z: 1, a: { c: 2, b: [3] } }, 0),
    '{"a":{"b":[3],"c":2},"z":1}\n',
  );
  assert.equal(
    stableJson({ z: 1, a: { c: 2, b: [3] } }),
    '{\n  "a": {\n    "b": [\n      3\n    ],\n    "c": 2\n  },\n  "z": 1\n}\n',
  );
});

test('四件套确定性双写、LF/canonical 渲染与 live 逐字节回读', async () => {
  const outputDirectory = path.join(temporaryRoot, 'deterministic');
  writeBundleToDirectory(outputDirectory, liveBundle);
  const first = Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(outputDirectory, name))),
    ]),
  );
  writeBundleToDirectory(outputDirectory, liveBundle);
  const second = Object.fromEntries(
    ARTIFACT_NAMES.map((name) => [
      name,
      sha256(fs.readFileSync(path.join(outputDirectory, name))),
    ]),
  );
  assert.deepEqual(second, first);
  assert.deepEqual(inspectOutputDirectory(outputDirectory), {
    exists: true,
    entries: [...ARTIFACT_NAMES].sort(),
    unexpectedEntries: [],
    nonRegularEntries: [],
    missingExpectedEntries: [],
    directoryError: null,
  });
  const readback = verifyOutputAgainstBundle(outputDirectory, liveBundle);
  assert.equal(readback.inspected.entries.length, 4);
  assert.equal(readback.files[MANIFEST_NAME].sha256, first[MANIFEST_NAME]);
  assert.equal(readback.files[CONTRACT_NAME].sha256, first[CONTRACT_NAME]);
  assert.equal(readback.files[EVIDENCE_NAME].sha256, first[EVIDENCE_NAME]);
  assert.equal(readback.files[MARKDOWN_NAME].sha256, first[MARKDOWN_NAME]);

  const markdown = fs.readFileSync(
    path.join(outputDirectory, MARKDOWN_NAME),
    'utf8',
  );
  assert.equal(
    markdown,
    renderClosureContractMarkdown(liveBundle.evidence, liveBundle.contract),
  );
  assert.equal(markdown.includes('\r'), false);
  assert.equal(markdown.endsWith('\n'), true);
  assert.equal(markdown.includes(STATIC_ONLY_PHRASE), true);
  for (const fragment of [
    '0/36',
    '4/36',
    '6/36',
    '32/36',
    '26/36',
    'E145-R01',
    'E145-R07',
    '4 direct / 6 heuristic / 32 unclosed-direct',
    'morphExcluded',
    'eventmsg',
  ]) {
    assert.equal(markdown.includes(fragment), true, fragment);
  }
  for (const name of [MANIFEST_NAME, EVIDENCE_NAME, CONTRACT_NAME]) {
    const raw = fs.readFileSync(path.join(outputDirectory, name), 'utf8');
    assert.equal(stableJson(JSON.parse(raw)), raw);
  }

  assert.equal(liveBundle.evidence.summary.assertions, 470);
  assert.equal(liveBundle.contract.summary.assertions, 23);
  assert.equal(liveBundle.evidence.summary.failedAssertions, 0);
  assert.equal(liveBundle.contract.summary.failedAssertions, 0);
  assert.equal(liveBundle.manifest.schema, MANIFEST_SCHEMA);
  assert.equal(liveBundle.manifest.assertionCounts.originalEvidence, 470);
  assert.equal(liveBundle.manifest.assertionCounts.contract, 23);
  assert.equal(liveBundle.manifest.assertionCounts.total, 493);
  assert.equal(liveBundle.manifest.assertionCounts.failed, 0);
  assert.equal(liveBundle.manifest.assertionCounts.globallyUnique, true);
  assert.equal(liveBundle.manifest.generatedAt, ROUND.timestamp);
  assert.equal(liveBundle.contract.schema, CONTRACT_SCHEMA);
  assert.equal(liveBundle.manifest.script.path, SCRIPT_RELATIVE_PATH);
  assert.equal(
    liveBundle.manifest.script.bytes,
    fs.statSync(SCRIPT_RELATIVE_PATH).size,
  );
  assert.equal(liveBundle.manifest.deliverables.test.logicalPath, TEST_RELATIVE_PATH);
  assert.equal(
    liveBundle.contract.evidenceReference.path,
    `${OUTPUT_DIRECTORY_RELATIVE}/${EVIDENCE_NAME}`,
  );
  assert.equal(liveBundle.contract.claims.length, 8);
  const evidenceAssertionIds = new Set(
    liveBundle.evidence.assertions.map((entry) => entry.id),
  );
  for (const claim of liveBundle.contract.claims) {
    assert.equal(claim.staticStatus, 'closed');
    assert.equal(claim.runtimeStatus, 'open');
    assert.ok(
      claim.evidenceIds.every((id) => evidenceAssertionIds.has(id)),
      claim.id,
    );
  }
  await assert.rejects(
    () => buildClosureContract({
      evidence: { ...cloneJson(liveBundle.evidence), schema: 'wrong' },
    }),
    /schema mismatch/u,
  );
});

test('exact-set 拒绝缺件、多项、目录、篡改字节与 symlink/junction', () => {
  const base = path.join(temporaryRoot, 'exact-set-base');
  writeBundleToDirectory(base, liveBundle);

  const missing = path.join(temporaryRoot, 'missing');
  writeBundleToDirectory(missing, liveBundle);
  fs.unlinkSync(path.join(missing, MARKDOWN_NAME));
  assert.deepEqual(
    inspectOutputDirectory(missing).missingExpectedEntries,
    [MARKDOWN_NAME],
  );
  assert.throws(
    () => verifyOutputAgainstBundle(missing, liveBundle),
    /missing output entries/u,
  );

  const extra = path.join(temporaryRoot, 'extra');
  writeBundleToDirectory(extra, liveBundle);
  fs.writeFileSync(path.join(extra, 'unexpected.txt'), 'x', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(extra, liveBundle),
    /unexpected output entries: unexpected\.txt/u,
  );
  assert.throws(
    () => writeBundleToDirectory(extra, liveBundle),
    /unexpected output entries: unexpected\.txt/u,
  );

  const nonRegular = path.join(temporaryRoot, 'non-regular');
  writeBundleToDirectory(nonRegular, liveBundle);
  fs.unlinkSync(path.join(nonRegular, CONTRACT_NAME));
  fs.mkdirSync(path.join(nonRegular, CONTRACT_NAME));
  const nonRegularShape = inspectOutputDirectory(nonRegular);
  assert.equal(nonRegularShape.nonRegularEntries.length, 1);
  assert.equal(nonRegularShape.nonRegularEntries[0].name, CONTRACT_NAME);
  assert.equal(nonRegularShape.nonRegularEntries[0].directory, true);
  assert.throws(
    () => verifyOutputAgainstBundle(nonRegular, liveBundle),
    /non-regular output entries/u,
  );

  const tampered = path.join(temporaryRoot, 'tampered');
  writeBundleToDirectory(tampered, liveBundle);
  fs.appendFileSync(path.join(tampered, CONTRACT_NAME), ' ', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(tampered, liveBundle),
    /closure-contract\.json byte mismatch/u,
  );

  const tamperedEvidence = path.join(temporaryRoot, 'tampered-evidence');
  writeBundleToDirectory(tamperedEvidence, liveBundle);
  fs.appendFileSync(path.join(tamperedEvidence, EVIDENCE_NAME), '\n', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(tamperedEvidence, liveBundle),
    /original-evidence\.json byte mismatch/u,
  );

  const notDirectory = path.join(temporaryRoot, 'not-directory');
  fs.writeFileSync(notDirectory, 'file', 'utf8');
  assert.equal(
    inspectOutputDirectory(notDirectory).directoryError,
    'output-path-is-not-directory',
  );
  assert.throws(
    () => verifyOutputAgainstBundle(notDirectory, liveBundle),
    /output-path-is-not-directory/u,
  );
  assert.throws(
    () => writeBundleToDirectory(notDirectory, liveBundle),
    /output-path-is-not-directory/u,
  );

  const linked = path.join(temporaryRoot, 'linked-output');
  fs.symlinkSync(
    base,
    linked,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  try {
    assert.equal(
      inspectOutputDirectory(linked).directoryError,
      'output-directory-is-symlink-or-junction',
    );
    assert.throws(
      () => verifyOutputAgainstBundle(linked, liveBundle),
      /symlink-or-junction/u,
    );
    assert.throws(
      () => writeBundleToDirectory(linked, liveBundle),
      /symlink-or-junction/u,
    );
  } finally {
    removeLink(linked);
  }
});

test('manifest 自排除且拒绝自哈希字段、嵌入哈希、CRLF 与失配引用', () => {
  const { manifest, files } = liveBundle;
  assert.doesNotThrow(() => assertManifestSelfExclusion(manifest, files));
  assert.equal(manifest.selfExcluded, MANIFEST_NAME);
  assert.deepEqual(manifest.expectedFiles, [...ARTIFACT_NAMES].sort());
  assert.equal(Object.hasOwn(manifest.outputs, MANIFEST_NAME), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    ARTIFACT_NAMES.filter((name) => name !== MANIFEST_NAME),
  );
  assert.equal(
    manifest.outputs[EVIDENCE_NAME].assertionCount,
    liveBundle.evidence.assertions.length,
  );
  assert.equal(
    manifest.outputs[CONTRACT_NAME].assertionCount,
    liveBundle.contract.assertions.length,
  );
  assert.equal(
    manifest.outputs[MARKDOWN_NAME].assertionCount,
    liveBundle.evidence.assertions.length
      + liveBundle.contract.assertions.length,
  );
  const manifestText = stableJson(manifest);
  const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
  for (const name of ARTIFACT_NAMES.filter((entry) => entry !== MANIFEST_NAME)) {
    assert.equal(files.get(name).toString('utf8').includes(manifestHash), false);
  }
  assert.equal(
    manifest.inputs.canonical.some((entry) => (
      Object.hasOwn(entry, 'manifestSha256')
    )),
    false,
  );

  for (const key of ['manifestSha256', 'selfSha256', 'manifestHash']) {
    const mutated = cloneJson(manifest);
    mutated[key] = '0'.repeat(64);
    assert.throws(
      () => assertManifestSelfExclusion(mutated),
      /manifest must not contain a self hash field/u,
    );
  }
  const wrongSelfExclusion = cloneJson(manifest);
  wrongSelfExclusion.selfExcluded = 'other.json';
  assert.throws(
    () => assertManifestSelfExclusion(wrongSelfExclusion),
    /self-exclusion metadata mismatch/u,
  );
  const selfOutput = cloneJson(manifest);
  selfOutput.outputs[MANIFEST_NAME] = {};
  assert.throws(
    () => assertManifestSelfExclusion(selfOutput),
    /exactly the three non-manifest files/u,
  );
  const wrongExpected = cloneJson(manifest);
  wrongExpected.expectedFiles.push('extra.json');
  assert.throws(
    () => assertManifestSelfExclusion(wrongExpected),
    /expectedFiles mismatch/u,
  );

  const embeddedFiles = new Map(files);
  embeddedFiles.set(
    CONTRACT_NAME,
    Buffer.from(
      `${files.get(CONTRACT_NAME).toString('utf8')}${manifestHash}`,
      'utf8',
    ),
  );
  assert.throws(
    () => assertManifestSelfExclusion(manifest, embeddedFiles),
    /unexpectedly embeds the manifest hash/u,
  );

  const missingFileBundle = {
    ...liveBundle,
    files: new Map(
      [...files].filter(([name]) => name !== MARKDOWN_NAME),
    ),
  };
  assert.throws(
    () => assertBundleInvariants(missingFileBundle),
    /bundle file set mismatch/u,
  );

  const movedManifestHash = new Map(files);
  movedManifestHash.set(
    MARKDOWN_NAME,
    Buffer.from(`${manifestHash}\n`, 'utf8'),
  );
  assert.throws(
    () => assertBundleInvariants({
      ...liveBundle,
      files: movedManifestHash,
    }),
    /unexpectedly embeds the manifest hash/u,
  );

  const crlfFiles = new Map(files);
  crlfFiles.set(
    MARKDOWN_NAME,
    Buffer.from(
      files.get(MARKDOWN_NAME).toString('utf8').replaceAll('\n', '\r\n'),
      'utf8',
    ),
  );
  assert.throws(
    () => assertBundleInvariants({ ...liveBundle, files: crlfFiles }),
    /markdown artifact invariants failed/u,
  );

  const wrongReferenceContract = cloneJson(liveBundle.contract);
  wrongReferenceContract.evidenceReference.sha256 = '0'.repeat(64);
  assert.throws(
    () => assertBundleInvariants({
      ...liveBundle,
      contract: wrongReferenceContract,
    }),
    /evidenceReference mismatch/u,
  );

  const wrongScriptManifest = cloneJson(manifest);
  wrongScriptManifest.script.bytes += 1;
  assert.throws(
    () => assertBundleInvariants({
      ...liveBundle,
      manifest: wrongScriptManifest,
    }),
    /script identity mismatch|manifest\.json is not canonical/u,
  );

  const wrongCountsManifest = cloneJson(manifest);
  wrongCountsManifest.assertionCounts.total += 1;
  assert.throws(
    () => assertBundleInvariants({
      ...liveBundle,
      manifest: wrongCountsManifest,
    }),
    /assertion counts mismatch/u,
  );

  const failedEvidence = cloneJson(liveBundle.evidence);
  failedEvidence.assertions[0].passed = false;
  assert.throws(
    () => assertBundleInvariants({
      ...liveBundle,
      evidence: failedEvidence,
    }),
    /assertion failed/u,
  );
});

test('CLI 参数互斥、重复、未知参数与帮助/验证入口行为正确', async () => {
  assert.deepEqual(parsePortalRuntimeEvidenceClosureCliArgs([]), {
    mode: 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: true,
  });
  assert.deepEqual(parsePortalRuntimeEvidenceClosureCliArgs(['--verify']), {
    mode: 'verify',
    help: false,
    write: false,
    verify: true,
    noArg: false,
  });
  assert.deepEqual(parsePortalRuntimeEvidenceClosureCliArgs(['--write']), {
    mode: 'write',
    help: false,
    write: true,
    verify: false,
    noArg: false,
  });
  assert.deepEqual(parsePortalRuntimeEvidenceClosureCliArgs(['--help']), {
    mode: 'help',
    help: true,
    write: false,
    verify: false,
    noArg: false,
  });

  assert.throws(
    () => parsePortalRuntimeEvidenceClosureCliArgs('--verify'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parsePortalRuntimeEvidenceClosureCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parsePortalRuntimeEvidenceClosureCliArgs(['positional']),
    /unknown or positional argument: positional/u,
  );
  assert.throws(
    () => parsePortalRuntimeEvidenceClosureCliArgs(['--write', '--write']),
    /duplicate argument: --write/u,
  );
  assert.throws(
    () => parsePortalRuntimeEvidenceClosureCliArgs(['--verify', '--write']),
    /--write and --verify cannot be combined/u,
  );
  assert.throws(
    () => parsePortalRuntimeEvidenceClosureCliArgs(['--help', '--write']),
    /--help cannot be combined/u,
  );

  const helpOut = [];
  const helpErr = [];
  const helpResult = await runPortalRuntimeEvidenceClosureCli(['--help'], {
    stdout: (text) => helpOut.push(text),
    stderr: (text) => helpErr.push(text),
  });
  assert.deepEqual(helpResult, { mode: 'help', exitCode: 0 });
  assert.deepEqual(helpErr, []);
  assert.match(helpOut.join(''), /--write/u);
  assert.match(helpOut.join(''), /--verify/u);
  assert.match(helpOut.join(''), /No arguments/u);

  const errorOut = [];
  const errorErr = [];
  const errorResult = await runPortalRuntimeEvidenceClosureCli(
    ['--write', '--verify'],
    {
      stdout: (text) => errorOut.push(text),
      stderr: (text) => errorErr.push(text),
    },
  );
  assert.deepEqual(errorResult, {
    mode: 'error',
    exitCode: 1,
    error: '--write and --verify cannot be combined',
  });
  assert.deepEqual(errorOut, []);
  assert.deepEqual(errorErr, [
    '--write and --verify cannot be combined\n',
  ]);

  const cliOutputDirectory = path.join(temporaryRoot, 'cli-verify');
  writeBundleToDirectory(cliOutputDirectory, liveBundle);
  const verifyOutput = [];
  const verifyErrors = [];
  const verifyResult = await runPortalRuntimeEvidenceClosureCli(['--verify'], {
    outputDirectory: cliOutputDirectory,
    stdout: (text) => verifyOutput.push(text),
    stderr: (text) => verifyErrors.push(text),
  });
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.status, 'verified');
  assert.equal(verifyResult.assertions.total, 493);
  assert.equal(verifyResult.assertions.failed, 0);
  assert.deepEqual(verifyErrors, []);
  const parsedOutput = JSON.parse(verifyOutput.join(''));
  assert.equal(parsedOutput.exitCode, 0);
  assert.equal(parsedOutput.status, 'verified');
});
