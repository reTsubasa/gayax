import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

import {
  ARTIFACT_NAMES,
  CONTRACT_NAME,
  EVIDENCE_NAME,
  MANIFEST_NAME,
  MARKDOWN_NAME,
  REPORT_RELATIVE_PATH,
  ROUND,
  STATIC_ONLY_PHRASE,
  assertBundleInvariants,
  assertManifestSelfExclusion,
  computeTeleportOffset,
  createVerificationBundle,
  inspectOutputDirectory,
  parseKeyframeDataPayload,
  parseNiPixelDataPayload,
  parseParticleGrowFadePayload,
  parsePortalGateResourceBindingCliArgs,
  parseParticleSystemControllerPayload,
  runPortalGateResourceBindingCli,
  stableJson,
  verifyOutputAgainstBundle,
  writeBundleToDirectory,
} from '../scripts/verify-e141-portal-gate-resource-binding-closure.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

let liveBundle;
let temporaryRoot;

before(async () => {
  liveBundle = await createVerificationBundle({ liveRecompute: true });
  temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-e141-'));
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

test('E141 根身份、只读边界、输入 pin、表形状与具名残余闭合', () => {
  const { evidence, manifest } = liveBundle;
  assert.equal(evidence.evidenceId, 'E141');
  assert.equal(evidence.round, 103);
  assert.equal(evidence.date, '2026-12-19');
  assert.equal(evidence.issue, 106);
  assert.equal(evidence.routeKey, 'RR-06+RR-07+RR-16');
  assert.equal(evidence.staticOnly, true);
  assert.equal(evidence.runtimeClaim, false);
  assert.equal(evidence.generatedAt, ROUND.timestamp);
  assert.equal(evidence.sourceSnapshot.scope, 'observed-current-working-tree');
  assert.equal(evidence.sourceSnapshot.claimedGloballyFrozen, false);

  assert.equal(evidence.inputs.canonical.length, 17);
  assert.equal(evidence.inputs.workspace.length, 9);
  assert.equal(evidence.inputs.tobDirectories.length, 2);
  assert.deepEqual(
    evidence.inputs.workspace.map((entry) => entry.snapshotScope),
    Array.from({ length: 9 }, () => 'observed-current-working-tree'),
  );
  assert.deepEqual(
    evidence.inputs.workspace.map((entry) => entry.claimedGloballyFrozen),
    Array.from({ length: 9 }, () => false),
  );
  assert.equal(manifest.inputs.canonical.length, 17);
  assert.equal(manifest.inputs.workspace.length, 9);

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
      ['Portal', 31, 42, 42, 8, [0xff]],
      ['ZoningPoint', 63, 110, 110, 17, [0xff]],
      ['ZoneData', 341, 55, 55, 23, [0xff]],
    ],
  );
  assert.deepEqual(
    evidence.tables.portalAnchors.map((row) => [
      row.portalId,
      row.destinationZoneId,
      row.x,
      row.y,
      row.z,
      row.physicalIndex,
    ]),
    [
      [10101, 101, -8967, 42998, 15, 8],
      [12001, 120, -3048, 47858, 45, 15],
      [20101, 201, 14685, 9149, 186, 20],
      [22001, 220, -2513, 9066, 257, 26],
      [30101, 301, 28803, 21386, 327, 31],
      [32001, 320, 27312, 27968, 362, 37],
    ],
  );
  assert.deepEqual(evidence.tables.portalRadiusAreaCounts, {
    rowsWithRadius5Area15: 41,
    zeroRadiusRows: [100],
  });
  assert.equal(evidence.tables.activeWorldBounds.length, 17);
  assert.deepEqual(
    evidence.tables.activeWorldBounds.find((row) => row.zoneId === 499)
      .bounds,
    { minX: 0, minY: 13000, maxX: 25000, maxY: 35000 },
  );
  assert.deepEqual(
    evidence.tob.noconvert.map((row) => [
      row.id,
      row.fileName,
      row.animationMarker,
    ]),
    [
      [0, 'el_portal.NIF', 'ani'],
      [1, 'es_portal.NIF', 'ani'],
      [2, 'ge_portal.NIF', 'ani'],
      [3, 'portal_1.NIF', 'ani'],
      [4, 'ge_fire02.NIF', 'ani'],
    ],
  );
  assert.equal(
    evidence.readonlyBoundary.mode,
    'read-only-static-analysis',
  );
  assert.equal(evidence.readonlyBoundary.networkAccess, false);
  assert.equal(evidence.readonlyBoundary.serviceOrServerStarted, false);
  assert.equal(evidence.readonlyBoundary.databaseServiceStarted, false);
  assert.equal(evidence.readonlyBoundary.browserRuntimeAccepted, false);
  assert.equal(evidence.readonlyBoundary.productCodeModified, false);
  assert.equal(evidence.readonlyBoundary.assetsModified, false);
  assert.equal(evidence.readonlyBoundary.gitMutation, false);
  assert.equal(
    evidence.readonlyBoundary.sharedIndexCsvRoadmapModified,
    false,
  );
  assert.equal(manifest.report.logicalPath, REPORT_RELATIVE_PATH);
  assert.equal(manifest.report.outputSetMember, false);
  assert.deepEqual(
    evidence.residuals.map((entry) => [entry.id, entry.status]),
    [
      ['E141-R01', 'open'],
      ['E141-R02', 'open'],
      ['E141-R03', 'open'],
      ['E141-R04', 'open'],
      ['E141-R05', 'open'],
    ],
  );
});

test('zoned/客户端函数锚点、直接调用与 teleport 偏移公式闭合', () => {
  const { evidence } = liveBundle;
  assert.deepEqual(
    evidence.binaries.zoned.elf.functions.map((entry) => [
      entry.name,
      entry.address,
      entry.size,
      entry.sha256,
    ]),
    [
      [
        'read_portal_table',
        '0x08052854',
        575,
        '010a7caab895cc1da7e02769a1442bb2f2672147d7643c7a5b1a178ab149a19f',
      ],
      [
        'do_event_teleport',
        '0x08114894',
        559,
        'b219e2060ff70b2bf3567d7d09aa32d7dae5d943d5473d7f3911baabf293e8ff',
      ],
      [
        'number',
        '0x08064f94',
        105,
        '3f1a36636f47eeea45c0d55d675273cd197e2186fa83388b0a6c7a02f0292f50',
      ],
      [
        'find_spawn',
        '0x08088454',
        55,
        'f61be3a20fd0e0149d22931c0284208693e55aad3a42f11023cae1a099e03afe',
      ],
      [
        'find_portal',
        '0x080e6c24',
        159,
        'b06c680c78b938da08a8040da86c125c0e1e108f771c4690c9213608923ff420',
      ],
      [
        'locate_player_zoneid_area',
        '0x081146e0',
        433,
        'ffa454a8920f7da2ff6ee891c42a14dd381e163fee2d776d56416461f217bb11',
      ],
      [
        'gsend_up_leave_zone',
        '0x080705ec',
        76,
        '4f1355521a8f2877f7d89d2de80745fac4c326bc4e5475ff8fdbc28c603bbcb4',
      ],
    ],
  );
  assert.deepEqual(
    evidence.binaries.zoned.teleportCallEdges.map((entry) => [
      entry.id,
      entry.callSite,
      entry.target,
    ]),
    [
      ['find_spawn', '0x081148a9', '0x08088454'],
      ['find_portal', '0x08114937', '0x080e6c24'],
      ['distance_number', '0x0811497b', '0x08064f94'],
      ['angle_number', '0x081149d6', '0x08064f94'],
      ['sin_plt', '0x081149fc', '0x08049a20'],
      ['cos_plt', '0x08114a3b', '0x0804a1c0'],
      ['locate_player_zoneid_area', '0x08114a8c', '0x081146e0'],
      ['gsend_up_leave_zone', '0x08114a9e', '0x080705ec'],
    ],
  );
  assert.deepEqual(evidence.binaries.zoned.teleportConstant, {
    address: '0x081606c0',
    fileOffset: evidence.binaries.zoned.teleportConstant.fileOffset,
    bytesHex: 'cdcccc3d00002041',
    values: [0.10000000149011612, 10],
  });
  assert.deepEqual(computeTeleportOffset(75, 0), {
    distance: 7.5,
    angleRadians: 0,
    x: 0,
    y: 7.5,
    z: 10,
  });
  assert.throws(
    () => computeTeleportOffset(Number.NaN, 0),
    /finite numbers/u,
  );

  assert.deepEqual(
    evidence.binaries.client.pe.functions.map((entry) => [
      entry.name,
      entry.address,
      entry.size,
    ]),
    [
      ['FUN_00568290', '0x00568290', 211],
      ['FUN_005834d0', '0x005834d0', 1883],
      ['FUN_00584670', '0x00584670', 449],
      ['FUN_00584880', '0x00584880', 199],
    ],
  );
  assert.ok(
    evidence.binaries.client.pe.anchors.every(
      (entry) => entry.bytesHex === entry.expectedBytesHex,
    ),
  );
  assert.deepEqual(
    evidence.binaries.client.pe.calls.map((entry) => [
      entry.id,
      entry.callSite,
      entry.target,
    ]),
    [
      ['type6.lookup', '0x00583a07', '0x00584670'],
      ['type6.load', '0x005847d5', '0x00568290'],
      ['type6.release', '0x005847e0', '0x00584880'],
    ],
  );
  assert.equal(evidence.counts.zonedFunctions, 7);
  assert.equal(evidence.counts.zonedTeleportCallEdges, 8);
  assert.equal(evidence.counts.clientFunctions, 4);
  assert.equal(evidence.counts.clientAnchors, 5);
  assert.equal(evidence.counts.clientType6Calls, 3);
});

test('TOB type6 4 匹配 + 6 排除与 36 门资源口径严格分层', () => {
  const { evidence } = liveBundle;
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
        462560,
        14455,
        '053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4',
      ],
      [
        'zoneInfo',
        39,
        462560,
        14455,
        '053fa24191f64dccdb2e414756b3629643ce9bf39d38fabf418d11a3207a1ae4',
      ],
    ],
  );
  assert.deepEqual(
    evidence.tob.matchedRecords.map((record) => [
      record.key,
      record.noconvert.id,
      record.noconvert.fileName,
      record.activeZoningPointMatches.map((entry) => entry.zpid),
      record.matchedGates.map((entry) => entry.gateCode),
    ]),
    [
      ['z103:411', 3, 'portal_1.NIF', [43], ['G09']],
      ['z203:28', 3, 'portal_1.NIF', [44], ['G15']],
      ['z203:453', 3, 'portal_1.NIF', [49], ['G19']],
      ['z303:75', 3, 'portal_1.NIF', [50], ['G24']],
    ],
  );
  assert.deepEqual(
    evidence.tob.excludedRecords.map((record) => [
      record.key,
      record.noconvert.id,
      record.oldZoningPointOverlaps.map((entry) => entry.zpid),
      record.nearestPortalAnchor.portalId,
      record.nearestPortalAnchor.distance,
    ]),
    [
      ['z102:856', 2, [16, 18, 22], 1, 30.129097],
      ['z104:389', 2, [23], 2, 26.186313],
      ['z201:604', 1, [4, 13], 3, 1.272792],
      ['z204:1124', 1, [7, 102], 4, 0.705767],
      ['z301:473', 0, [25, 30], 5, 6.302579],
      ['z303:246', 0, [31, 34], 6, 17.240142],
    ],
  );
  const z303Match = evidence.tob.type6Records.find(
    (record) => record.key === 'z303:75',
  );
  assert.deepEqual(z303Match.activeWorldBoundsOverlap, [321, 399]);
  assert.deepEqual(
    z303Match.activeZoningPointMatches.map((entry) => entry.zpid),
    [50],
  );

  const gates = evidence.gates36.gates;
  assert.equal(gates.length, 36);
  assert.equal(gates[0].code, 'G01');
  assert.equal(gates[35].code, 'G36');
  assert.equal(new Set(gates.map((gate) => gate.code)).size, 36);
  assert.deepEqual(evidence.gates36.routeKindCounts, {
    gateway: 16,
    dungeon: 16,
    island: 2,
    hub: 2,
  });
  assert.deepEqual(
    gates
      .filter((gate) => gate.routeCombinedZoneMapping)
      .map((gate) => gate.code),
    ['G29', 'G33'],
  );
  assert.equal(
    gates.filter((gate) => Number.isInteger(gate.routeZpid)).length,
    34,
  );
  assert.deepEqual(
    gates
      .filter((gate) => gate.exactAnchor)
      .map((gate) => [
        gate.code,
        gate.anchorPortalId,
        gate.exactAnchorHeuristic.rawPortalAnchorRow.x,
        gate.modelAssetId,
      ]),
    [
      ['G01', 12001, -3048, 'es_portal'],
      ['G06', 10101, -8967, 'es_portal'],
      ['G12', 22001, -2513, 'es_portal'],
      ['G16', 20101, 14685, 'es_portal'],
      ['G21', 32001, 27312, 'es_portal'],
      ['G25', 30101, 28803, 'es_portal'],
    ],
  );
  assert.deepEqual(
    gates
      .filter((gate) => gate.directTobEvidence.matched)
      .map((gate) => [
        gate.code,
        gate.directTobEvidence.modelId,
        gate.modelAssetId,
        gate.directModelMismatch,
      ]),
    [
      ['G09', 'portal_1', 'ge_portal', true],
      ['G15', 'portal_1', 'ge_portal', true],
      ['G19', 'portal_1', 'ge_portal', true],
      ['G24', 'portal_1', 'ge_portal', true],
    ],
  );
  assert.deepEqual(
    gates.filter((gate) => gate.triggerBoxAdjusted).map((gate) => gate.code),
    ['G01'],
  );
  assert.deepEqual(gates.find((gate) => gate.code === 'G01').triggerBox, {
    min: { x: 511.75, y: 0 },
    max: { x: 579.9, y: 104 },
  });
  assert.deepEqual(
    gates
      .filter((gate) => gate.routeTicketRequired)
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

  const summary = evidence.gates36.resourceClosureSummary;
  assert.equal(summary.currentWebVisibleAndRendered.count, 0);
  assert.equal(summary.directTobType6ActiveZoningPointModelEvidence.count, 4);
  assert.deepEqual(
    summary.directTobType6ActiveZoningPointModelEvidence.gateCodes,
    ['G09', 'G15', 'G19', 'G24'],
  );
  assert.equal(summary.exactAnchorEsPortalHeuristic.count, 6);
  assert.equal(summary.noDirectResourceBinding.count, 32);
  assert.equal(summary.noDirectResourceBinding.heuristicSubsetCount, 6);
  assert.equal(summary.noDirectResourceBinding.noEvidenceSubsetCount, 26);
  assert.equal(
    summary.directTobType6ActiveZoningPointModelEvidence
      .currentWebModelMismatchCount,
    4,
  );
  assert.ok(
    gates.every((gate) => (
      gate.visible === false
      && gate.visibleInWorld === false
      && gate.webCurrentRendered === false
    )),
  );
  assert.equal(
    evidence.gates36.currentWebRenderData.totalVisibleRenderCount,
    0,
  );
  assert.deepEqual(
    evidence.gates36.currentWebRenderData.perWorld
      .map((entry) => entry.visibleRenderCount),
    Array.from({ length: 17 }, () => 0),
  );
});

test('五份 NIF 可见/碰撞/bounds/纹理与 keyframe/particle/pixel 静态证据闭合', () => {
  const { evidence } = liveBundle;
  const models = Object.fromEntries(
    evidence.nifs.models.map((model) => [model.id, model]),
  );
  assert.deepEqual(Object.keys(models), [
    'es_portal',
    'ge_portal',
    'portal_1',
    'el_portal',
    'ge_fire02',
  ]);
  assert.deepEqual(
    evidence.nifs.models.map((model) => [
      model.id,
      model.parser.blockCount,
      model.visibility.visibleShapeBlockIndexes,
      model.collisionCandidates.count,
      model.collisionCandidates.triangleCount,
      model.collisionCandidates.vertexCount,
    ]),
    [
      ['es_portal', 37, [9, 17], 4, 160, 102],
      ['ge_portal', 128, [7, 18], 34, 76, 144],
      ['portal_1', 24, [8, 16], 1, 2, 4],
      ['el_portal', 259, [4, 11], 3, 574, 807],
      ['ge_fire02', 54, [14, 22, 34, 46], 1, 4, 5],
    ],
  );
  assert.equal(models.el_portal.visibility.morphExcludedShapeCount, 39);
  assert.deepEqual(models.el_portal.textures.embeddedPixelDataRefs, [18, 20]);
  assert.deepEqual(models.el_portal.textures.externalPngs, [
    'el_portal_00.png',
  ]);
  assert.deepEqual(
    models.ge_fire02.particleSystems.map((entry) => [
      entry.shapeBlockIndex,
      entry.controllerBlockIndex,
      entry.particleRadius,
      entry.activeParticleCount,
    ]),
    [
      [22, 23, 10, 5],
      [34, 35, 50, 38],
      [46, 47, 150, 16],
    ],
  );
  for (const model of evidence.nifs.models) {
    for (const particle of model.particleSystems) {
      assert.equal(Object.hasOwn(particle, 'sizes'), false);
      assert.equal(Object.hasOwn(particle, 'rotations'), false);
      assert.equal(particle.hasSizes, true);
      assert.equal(particle.hasRotations, true);
    }
  }
  assert.deepEqual(models.es_portal.bounds.web, {
    min: [-1200.915771, -92.817261, -102.857106],
    max: [1200.915405, 2288.541384, 102.857166],
  });
  assert.deepEqual(models.el_portal.bounds.web, {
    min: [-1952.854202, -19.222957, -1952.428847],
    max: [1952.003954, 2312.401184, 1952.429077],
  });
  assert.deepEqual(models.ge_fire02.bounds.web, {
    min: [-306.311069, -69.644013, -133.26408],
    max: [155.671612, 928.32666, 115.131985],
  });

  const keyframe = models.es_portal.payloads.keyframes[0];
  assert.equal(keyframe.dataBlockIndex, 8);
  assert.equal(keyframe.controllerBlockIndex, 7);
  assert.equal(keyframe.payloadBytes, 4436);
  assert.equal(
    keyframe.payloadSha256,
    '84ad30c2e69790598c8e35c538b67f69b4de2dbf087a67e5243a5e163f99b2cd',
  );
  assert.equal(keyframe.consumedBytes, 4436);
  assert.equal(keyframe.trailingBytes, 0);
  assert.deepEqual(keyframe.rotationKeys.map((key) => key.time), [0, 3, 6, 9]);
  assert.equal(keyframe.translationKeyCount, 271);
  assert.equal(keyframe.translationValuesConstant, true);
  assert.equal(keyframe.scaleKeyCount, 0);

  assert.deepEqual(
    models.portal_1.payloads.particleSystemControllers.map((entry) => [
      entry.blockIndex,
      entry.payloadBytes,
      entry.header.targetRef,
      entry.header.endTime,
    ]),
    [[17, 322554, 16, 16.666667938232422]],
  );
  assert.deepEqual(
    models.portal_1.payloads.particleGrowFades.map((entry) => [
      entry.blockIndex,
      entry.targetRef,
      entry.payloadBytes,
    ]),
    [[18, 17, 16]],
  );
  assert.deepEqual(
    models.el_portal.payloads.pixelData.map((entry) => [
      entry.blockIndex,
      entry.payloadBytes,
      entry.metadataBytes,
      entry.pixelBytes,
      entry.mipmapCount,
      entry.bytesPerPixel,
      entry.width,
      entry.height,
    ]),
    [
      [18, 21996, 144, 21852, 8, 4, 32, 128],
      [20, 21996, 144, 21852, 8, 4, 32, 128],
    ],
  );
  assert.deepEqual(
    models.ge_fire02.payloads.particleGrowFades.map((entry) => [
      entry.blockIndex,
      entry.targetRef,
      Math.round(entry.grow * 1e9) / 1e9,
      Math.round(entry.fade * 1e9) / 1e9,
    ]),
    [
      [24, 23, 0.06666667, 0.666666687],
      [36, 35, 0.06666667, 0.400000006],
      [48, 47, 0.06666667, 0.733333349],
    ],
  );
});

test('负载解析 helper 正确处理 0 key、尾部字节与越界输入', () => {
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
  assert.throws(
    () => parseKeyframeDataPayload(Buffer.alloc(11)),
    /scaleKeyCount out of range/u,
  );

  const controllerPayload = Buffer.alloc(30);
  controllerPayload.writeInt32LE(-1, 0);
  controllerPayload.writeUInt16LE(8, 4);
  controllerPayload.writeFloatLE(1, 6);
  controllerPayload.writeFloatLE(0.25, 10);
  controllerPayload.writeFloatLE(0, 14);
  controllerPayload.writeFloatLE(3.5, 18);
  controllerPayload.writeInt32LE(22, 22);
  const controller = parseParticleSystemControllerPayload(controllerPayload);
  assert.equal(controller.header.nextControllerRef, -1);
  assert.equal(controller.header.flags, 8);
  assert.equal(controller.header.frequency, 1);
  assert.equal(controller.header.phase, 0.25);
  assert.equal(controller.header.endTime, 3.5);
  assert.equal(controller.header.targetRef, 22);
  assert.equal(controller.tailBytes, 4);
  assert.throws(
    () => parseParticleSystemControllerPayload(Buffer.alloc(25)),
    /shorter than 26 B/u,
  );

  const growFadePayload = Buffer.alloc(20);
  growFadePayload.writeInt32LE(-1, 0);
  growFadePayload.writeInt32LE(17, 4);
  growFadePayload.writeFloatLE(0.5, 8);
  growFadePayload.writeFloatLE(0.75, 12);
  growFadePayload.writeUInt32LE(0x11223344, 16);
  const growFade = parseParticleGrowFadePayload(growFadePayload);
  assert.equal(growFade.nextControllerRef, -1);
  assert.equal(growFade.targetRef, 17);
  assert.equal(growFade.grow, 0.5);
  assert.equal(growFade.fade, 0.75);
  assert.equal(growFade.trailingBytes, 4);
  assert.throws(
    () => parseParticleGrowFadePayload(Buffer.alloc(15)),
    /shorter than 16 B/u,
  );

  const pixelPayload = Buffer.alloc(148, 0xaa);
  pixelPayload.writeUInt32LE(8, 36);
  pixelPayload.writeUInt32LE(4, 40);
  pixelPayload.writeUInt32LE(32, 44);
  pixelPayload.writeUInt32LE(128, 48);
  const pixel = parseNiPixelDataPayload(pixelPayload);
  assert.equal(pixel.payloadBytes, 148);
  assert.equal(pixel.metadataBytes, 144);
  assert.equal(pixel.pixelOffset, 144);
  assert.equal(pixel.pixelBytes, 4);
  assert.equal(pixel.mipmapCount, 8);
  assert.equal(pixel.bytesPerPixel, 4);
  assert.equal(pixel.width, 32);
  assert.equal(pixel.height, 128);
  assert.equal(pixel.metadataSha256, sha256(pixelPayload.subarray(0, 144)));
  assert.equal(pixel.pixelSha256, sha256(pixelPayload.subarray(144)));
  assert.throws(
    () => parseNiPixelDataPayload(Buffer.alloc(143)),
    /shorter than 144 B/u,
  );

  assert.throws(
    () => parseKeyframeDataPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseParticleSystemControllerPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseParticleGrowFadePayload('not-a-buffer'),
    /must be a Buffer/u,
  );
  assert.throws(
    () => parseNiPixelDataPayload('not-a-buffer'),
    /must be a Buffer/u,
  );
});

test('当前 Web 白名单、0/36 renderData、归档模型与碰撞边界一致', () => {
  const { evidence } = liveBundle;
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
    evidence.web.portalAssets.archivedModelAvailability,
    { portal_1: null, el_portal: null, ge_fire02: null },
  );
  assert.deepEqual(
    evidence.web.portalAssets.runtimeModels.map((model) => [
      model.id,
      model.animationStatus,
      model.dynamicAnimationStatus,
      model.originalJoinStatus,
    ]),
    [
      ['es_portal', 'static-only', 'unresolved', 'not-evidenced'],
      ['ge_portal', 'static-only', 'unresolved', 'not-evidenced'],
    ],
  );
  assert.deepEqual(
    evidence.web.portalAssets.runtimeTextures.map((texture) => texture.fileName),
    [
      'es_portal_00.png',
      'es_portal_01.png',
      'ge_portal_00.png',
      'ge_portal_01.png',
    ],
  );
  const anchors = Object.fromEntries(
    evidence.web.sourceAnchors.map((entry) => [entry.id, entry]),
  );
  assert.equal(anchors['source.worlds.modelSelection'].line, 556);
  assert.equal(anchors['source.worlds.visibleFalse'].line, 580);
  assert.equal(anchors['source.worlds.authoritativeCanOccupy'].line, 968);
  assert.equal(anchors['source.renderer.renderDataFilter'].line, 3791);
  assert.equal(anchors['source.renderer.preloadFilter'].line, 11823);
  assert.equal(anchors['source.renderer.drawFilter'].line, 15006);
  assert.equal(anchors['source.renderer.preloadFilter'].actualOccurrences, 3);
  assert.equal(anchors['source.server.modelRoute'].line, 814);
  assert.equal(anchors['source.server.textureRoute'].line, 834);
  assert.ok(
    evidence.web.sourceAnchors.every((entry) => (
      entry.snapshotScope === 'observed-current-working-tree'
      && entry.claimedGloballyFrozen === false
    )),
  );
  assert.equal(
    evidence.web.collision.authority,
    'candidate-diagnostic-only',
  );
  assert.equal(
    evidence.web.collision.candidateIndexPolicy.authoritativeBlockingApplied,
    false,
  );
  assert.equal(evidence.web.collision.candidateIndexPolicy.spatialQueryHalfExtentClientUnits, 500);
  assert.equal(
    evidence.web.renderer.resolvePortalRenderDataTotal,
    0,
  );
});

test('四件套确定性写入、canonical 渲染与 live 逐字节回读', () => {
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

  const markdown = fs.readFileSync(
    path.join(outputDirectory, MARKDOWN_NAME),
    'utf8',
  );
  assert.equal(markdown.includes('\r'), false);
  assert.equal(markdown.endsWith('\n'), true);
  assert.equal(markdown.includes(STATIC_ONLY_PHRASE), true);
  assert.match(markdown, /0\/36/u);
  assert.match(markdown, /4\/36/u);
  assert.match(markdown, /32\/36/u);
  assert.match(markdown, /E141-R05/u);
  for (const name of [MANIFEST_NAME, EVIDENCE_NAME, CONTRACT_NAME]) {
    const raw = fs.readFileSync(path.join(outputDirectory, name), 'utf8');
    assert.equal(stableJson(JSON.parse(raw)), raw);
  }
  assert.equal(liveBundle.manifest.assertionCounts.originalEvidence, 258);
  assert.equal(liveBundle.manifest.assertionCounts.contract, 17);
  assert.equal(liveBundle.manifest.assertionCounts.total, 275);
  assert.equal(liveBundle.manifest.assertionCounts.failed, 0);
  assert.equal(liveBundle.manifest.assertionCounts.globallyUnique, true);
  assert.equal(liveBundle.manifest.generatedAt, ROUND.timestamp);
  assert.equal(liveBundle.evidence.summary.assertions, 258);
  assert.equal(liveBundle.contract.summary.assertions, 17);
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
  const contractPath = path.join(tampered, CONTRACT_NAME);
  fs.appendFileSync(contractPath, ' ', 'utf8');
  assert.throws(
    () => verifyOutputAgainstBundle(tampered, liveBundle),
    /closure-contract\.json byte mismatch/u,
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
  } finally {
    removeLink(linked);
  }
});

test('manifest 自排除且拒绝自哈希字段、嵌入哈希、markdown CRLF 与失配引用', () => {
  const { manifest, files } = liveBundle;
  assert.doesNotThrow(() => assertManifestSelfExclusion(manifest, files));
  assert.equal(manifest.selfExcluded, MANIFEST_NAME);
  assert.deepEqual(manifest.expectedFiles, [...ARTIFACT_NAMES].sort());
  assert.equal(Object.hasOwn(manifest.outputs, MANIFEST_NAME), false);
  assert.deepEqual(
    Object.keys(manifest.outputs).sort(),
    ARTIFACT_NAMES.filter((name) => name !== MANIFEST_NAME),
  );
  const manifestText = stableJson(manifest);
  const manifestHash = sha256(Buffer.from(manifestText, 'utf8'));
  for (const name of ARTIFACT_NAMES.filter((entry) => entry !== MANIFEST_NAME)) {
    assert.equal(files.get(name).toString('utf8').includes(manifestHash), false);
  }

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
});

test('CLI 参数互斥、重复、未知参数与帮助/验证入口行为正确', async () => {
  assert.deepEqual(parsePortalGateResourceBindingCliArgs([]), {
    mode: 'readback',
    help: false,
    write: false,
    verify: true,
    noArg: true,
  });
  assert.deepEqual(parsePortalGateResourceBindingCliArgs(['--verify']), {
    mode: 'verify',
    help: false,
    write: false,
    verify: true,
    noArg: false,
  });
  assert.deepEqual(parsePortalGateResourceBindingCliArgs(['--write']), {
    mode: 'write',
    help: false,
    write: true,
    verify: false,
    noArg: false,
  });
  assert.deepEqual(parsePortalGateResourceBindingCliArgs(['--help']), {
    mode: 'help',
    help: true,
    write: false,
    verify: false,
    noArg: false,
  });

  assert.throws(
    () => parsePortalGateResourceBindingCliArgs('--verify'),
    /argv must be an array/u,
  );
  assert.throws(
    () => parsePortalGateResourceBindingCliArgs(['--unknown']),
    /unknown or positional argument: --unknown/u,
  );
  assert.throws(
    () => parsePortalGateResourceBindingCliArgs(['positional']),
    /unknown or positional argument: positional/u,
  );
  assert.throws(
    () => parsePortalGateResourceBindingCliArgs(['--write', '--write']),
    /duplicate argument: --write/u,
  );
  assert.throws(
    () => parsePortalGateResourceBindingCliArgs(['--write', '--verify']),
    /--write and --verify cannot be combined/u,
  );
  assert.throws(
    () => parsePortalGateResourceBindingCliArgs(['--help', '--write']),
    /--help cannot be combined/u,
  );

  const helpOut = [];
  const helpErr = [];
  const helpResult = await runPortalGateResourceBindingCli(['--help'], {
    stdout: (text) => helpOut.push(text),
    stderr: (text) => helpErr.push(text),
  });
  assert.deepEqual(helpResult, { mode: 'help', exitCode: 0 });
  assert.deepEqual(helpErr, []);
  assert.match(helpOut.join(''), /--write/u);
  assert.match(helpOut.join(''), /No arguments/u);

  const errorOut = [];
  const errorErr = [];
  const errorResult = await runPortalGateResourceBindingCli(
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

  const verifyOutput = [];
  const verifyErrors = [];
  const verifyResult = await runPortalGateResourceBindingCli(['--verify'], {
    outputDirectory: path.join(temporaryRoot, 'deterministic'),
    stdout: (text) => verifyOutput.push(text),
    stderr: (text) => verifyErrors.push(text),
  });
  assert.equal(verifyResult.exitCode, 0);
  assert.equal(verifyResult.mode, 'verify');
  assert.equal(verifyResult.status, 'verified');
  assert.deepEqual(verifyErrors, []);
  assert.equal(JSON.parse(verifyOutput.join('')).exitCode, 0);
});
