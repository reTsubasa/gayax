import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  decodeCharacterModelPackage,
  validatePrimitiveGeometry,
} from '../public/character-mesh-format.js';
import {
  ENVIRONMENT_ASSET_PATHS,
  environmentAssetManifestResponse,
  environmentAssetManifestSummary,
  environmentAssetSummary,
  getEnvironmentAssetArchive,
  getEnvironmentAssetManifest,
  getEnvironmentMeshPackage,
  getEnvironmentTexture,
  getEnvironmentZoneLayout,
  getScatterSceneLayout,
  getScatterZoneLayout,
} from '../src/environment-assets.js';
import {
  GOB_RECORD_BYTES,
  MODERN_ZONE_COMPOSITIONS,
  TOB_RECORD_BYTES,
  TOB_TYPE_DISPATCH,
  buildEnvironmentLayout,
  composeGobComponentMatrices,
  createClientTransformMatrix,
  parseGobBuffer,
  parseTobBuffer,
  resolveTobTransformScale,
} from '../src/environment-layout.js';
import {
  classifyEnvironmentShapeVisibility,
  classifyEnvironmentShapeCollision,
  describeEnvironmentShapeCollision,
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_MESH_PACKAGE_FORMAT,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_WORLD_SCALE,
  synthesizeRotatingParticleGeometry,
} from '../src/environment-mesh.js';
import {
  collectSceneLods,
  NIF_OBSERVED_BLOCK_TYPES,
  parseNif,
  textureIdFromSourceFile,
} from '../src/nif-format.js';
import { createApplication } from '../src/server.js';
import { getTobjectsArchiveMetadata } from '../src/tobjects-archive.js';
import { WORLDS, publicWorld, worldSummary } from '../src/worlds.js';
import {
  claimEnvironmentTextureOutputAlias,
  importEnvironment,
} from '../scripts/import-gayax-environment.js';
import {
  createKeyStream,
  decodeGrsResource,
  readGrsFile,
} from '../scripts/grs.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const clientDir = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function near(actual, expected, epsilon = 1e-4, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function rawRequest(baseUrl, rawPath, method = 'GET') {
  return fetch(`${baseUrl}${rawPath}`, { method });
}

test('TOB/GOB 布局解析恢复 6 个现代区、旧区边界映射与精确越界记录', () => {
  const layout = buildEnvironmentLayout();
  assert.equal(TOB_RECORD_BYTES, 32);
  assert.equal(GOB_RECORD_BYTES, 28);
  assert.deepEqual(MODERN_ZONE_COMPOSITIONS[399], [300, 301, 302, 303, 304]);
  assert.deepEqual(MODERN_ZONE_COMPOSITIONS[499], [400, 401, 402, 403, 404, 405, 406, 407, 408, 409]);
  assert.equal(MODERN_ZONE_COMPOSITIONS[499].includes(410), false);
  assert.throws(() => parseTobBuffer(Buffer.alloc(31)), /不是 32 字节/);
  assert.throws(() => parseGobBuffer(Buffer.alloc(27)), /不是 28 字节/);

  assert.deepEqual(
    {
      sourceTobFiles: layout.summary.sourceTobFiles,
      sourceTobRecords: layout.summary.sourceTobRecords,
      gobFiles: layout.summary.gobFiles,
      gobComponentRecords: layout.summary.gobComponentRecords,
      gobNonzeroFlagComponents: layout.summary.gobNonzeroFlagComponents,
      modernZones: layout.summary.modernZones,
      modernBuildingRecordsAll: layout.summary.modernBuildingRecordsAll,
      modernBuildingRecordsInBounds: layout.summary.modernBuildingRecordsInBounds,
      modernBuildingRecordsOutOfBounds: layout.summary.modernBuildingRecordsOutOfBounds,
      directBuildingInstancesInBounds: layout.summary.directBuildingInstancesInBounds,
      groupInstancesAll: layout.summary.groupInstancesAll,
      groupInstancesInBounds: layout.summary.groupInstancesInBounds,
      groupComponentRowsAll: layout.summary.groupComponentRowsAll,
      groupComponentRowsInBounds: layout.summary.groupComponentRowsInBounds,
      groupComponentRowsOutOfBounds: layout.summary.groupComponentRowsOutOfBounds,
      referencedUniqueModels: layout.summary.referencedUniqueModels,
      scatterReferencedUniqueModels: layout.summary.scatterReferencedUniqueModels,
      scatterMappedRecords: layout.summary.scatterMappedRecords,
      scatterOutOfBoundsRecords: layout.summary.scatterOutOfBoundsRecords,
      scatterUnresolvedReferences: layout.summary.scatterUnresolvedReferences,
      type6NoconvertRecords: layout.summary.type6NoconvertRecords,
      type10ColorEffectRecords: layout.summary.type10ColorEffectRecords,
      referencedUniqueGroups: layout.summary.referencedUniqueGroups,
    },
    {
      sourceTobFiles: 39,
      sourceTobRecords: 14455,
      gobFiles: 48,
      gobComponentRecords: 963,
      gobNonzeroFlagComponents: 29,
      modernZones: 6,
      modernBuildingRecordsAll: 1107,
      modernBuildingRecordsInBounds: 1098,
      modernBuildingRecordsOutOfBounds: 9,
      directBuildingInstancesInBounds: 796,
      groupInstancesAll: 306,
      groupInstancesInBounds: 302,
      groupComponentRowsAll: 4245,
      groupComponentRowsInBounds: 4186,
      groupComponentRowsOutOfBounds: 59,
      referencedUniqueModels: 500,
      scatterReferencedUniqueModels: 375,
      scatterMappedRecords: 6126,
      scatterOutOfBoundsRecords: 2,
      scatterUnresolvedReferences: 8,
      type6NoconvertRecords: 10,
      type10ColorEffectRecords: 636,
      referencedUniqueGroups: 40,
    },
  );
  assert.equal(layout.summary.sourceTobTypeCounts['10'], 636);
  assert.equal(layout.summary.sourceTobTypeCounts['7'], 3488);

  assert.deepEqual(
    Object.fromEntries(
      Object.entries(layout.layoutsByZone).map(([zoneId, zone]) => [
        zoneId,
        {
          raw: zone.rawRecordCount,
          records: zone.buildingRecordCount,
          direct: zone.directBuildingCount,
          groups: zone.groupInstanceCount,
          components: zone.componentCount,
        },
      ]),
    ),
    {
      199: { raw: 4623, records: 307, direct: 298, groups: 9, components: 145 },
      299: { raw: 3875, records: 384, direct: 367, groups: 17, components: 292 },
      399: { raw: 1701, records: 156, direct: 49, groups: 107, components: 2082 },
      410: { raw: 30, records: 8, direct: 0, groups: 8, components: 72 },
      499: { raw: 2519, records: 163, direct: 73, groups: 90, components: 1097 },
      599: { raw: 524, records: 80, direct: 9, groups: 71, components: 498 },
    },
  );
  assert.deepEqual(
    layout.outOfBoundsRecords.map((record) => (
      [record.modernZoneId, record.sourceZoneId, record.recordIndex, record.type, record.id]
    )),
    [
      [299, 201, 999, 100, 6],
      [299, 201, 1000, 100, 22],
      [299, 202, 604, 100, 12],
      [299, 202, 605, 100, 10],
      [399, 302, 230, 2, 43],
      [399, 302, 231, 2, 43],
      [399, 302, 232, 2, 68],
      [399, 302, 233, 2, 43],
      [399, 302, 234, 2, 43],
    ],
  );
  assert.equal(
    layout.outOfBoundsRecords.every(
      (record) => record.status === 'OUT_OF_MODERN_BOUNDS',
    ),
    true,
  );

  const sample = layout.layoutsByZone['199'].records.find(
    (record) => record.sourceZoneId === 101 && record.recordIndex === 20,
  );
  assert.equal(sample.assetId, 'building-ge-tru-ston02');
  near(sample.coordinate.serverWorldX, -9114.75, 1e-4, 'serverWorldX');
  near(sample.coordinate.serverWorldY, 42815.95, 1e-4, 'serverWorldY');
  near(sample.coordinate.sourceLocalX, 885.25, 1e-4, 'sourceLocalX');
  near(sample.coordinate.sourceLocalY, 315.95, 1e-4, 'sourceLocalY');
  near(sample.coordinate.modernLocalX, 885.25, 1e-4, 'modernLocalX');
  near(sample.coordinate.modernLocalY, 12815.95, 1e-4, 'modernLocalY');
  near(sample.derivedTransform.yawRadians, -0.725, 1e-6, 'yaw');
  near(sample.derivedTransform.scale, 0.81, 1e-6, 'scale');

  const guild = layout.layoutsByZone['410'].records.find(
    (record) => record.assetId === 'group-guild-01',
  );
  assert.equal(guild.components.length, 15);
  assert.deepEqual(guild.components[0].localMatrix, [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
  assert.deepEqual(guild.components[1].localMatrix, [
    1, 0, 0, -2121,
    0, 1, 0, -218,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);

  const house03 = layout.layoutsByZone['399'].records.find(
    (record) => record.assetId === 'group-el-house03',
  );
  assert.deepEqual(house03.group.tableRowIds, [4, 5]);
  assert.equal(house03.group.componentCount, 46);
  assert.equal(
    layout.groups.find((group) => group.assetId === 'group-el-house03')
      .tableRowIds.length,
    2,
  );
  assert.equal(
    layout.layoutsByZone['399'].records.some(
      (record) => record.sourceZoneId === 300,
    ),
    true,
  );
  assert.equal(layout.unresolvedReferences.length, 0);
  assert.equal(layout.gobFailures.length, 0);

  assert.equal(TOB_TYPE_DISPATCH[3].supported, true);
  assert.equal(TOB_TYPE_DISPATCH[4].supported, true);
  assert.equal(TOB_TYPE_DISPATCH[6].supported, false);
  assert.equal(TOB_TYPE_DISPATCH[10].supported, false);
  assert.deepEqual(layout.scatter.summary, {
    modernZones: 6,
    sourceRecordCount: 6136,
    rawType3Count: 5053,
    rawType4Count: 1083,
    inBoundsRawType3Count: 5051,
    inBoundsRawType4Count: 1083,
    mappedRecordCount: 6126,
    mappedType3Count: 5051,
    mappedType4Count: 1075,
    objectInstanceCount: 5051,
    specialInstanceCount: 1075,
    outOfBoundsRecordCount: 2,
    outOfBoundsType3Count: 2,
    outOfBoundsType4Count: 0,
    unresolvedReferenceCount: 8,
    unresolvedType3ReferenceCount: 0,
    unresolvedType4ReferenceCount: 8,
    unresolvedModelIds: [100, 101, 102, 103, 104, 105, 106, 107],
    nonzeroFlagRecordCount: 124,
    nonzeroFlagType3Count: 98,
    nonzeroFlagType4Count: 26,
    flagsDistribution: {
      0: 6012,
      1: 47,
      2: 14,
      3: 25,
      32768: 3,
      32769: 28,
      32770: 2,
      32771: 5,
    },
    flagsByType: {
      3: {
        nonzeroRecordCount: 98,
        distribution: {
          1: 41,
          2: 3,
          3: 22,
          32768: 3,
          32769: 24,
          32771: 5,
        },
      },
      4: {
        nonzeroRecordCount: 26,
        distribution: {
          1: 6,
          2: 11,
          3: 3,
          32769: 4,
          32770: 2,
        },
      },
    },
    rotationBranchDecodedRecordCount: 6136,
    rotationBranchUnresolvedRecordCount: 0,
    referencedUniqueModelCount: 375,
    referencedType3ModelCount: 291,
    referencedType4ModelCount: 84,
  });
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(layout.scatter.layoutsByZone).map(([zoneId, zone]) => [
        zoneId,
        {
          raw: zone.rawScatterRecordCount,
          records: zone.mappedRecordCount,
          objects: zone.objectInstanceCount,
          specials: zone.specialInstanceCount,
          outOfBounds: zone.outOfBoundsRecordCount,
          unresolved: zone.unresolvedRecordCount,
        },
      ]),
    ),
    {
      199: {
        raw: 2569,
        records: 2561,
        objects: 2385,
        specials: 176,
        outOfBounds: 0,
        unresolved: 8,
      },
      299: {
        raw: 2198,
        records: 2198,
        objects: 1556,
        specials: 642,
        outOfBounds: 0,
        unresolved: 0,
      },
      399: {
        raw: 541,
        records: 539,
        objects: 380,
        specials: 159,
        outOfBounds: 2,
        unresolved: 0,
      },
      410: {
        raw: 13,
        records: 13,
        objects: 6,
        specials: 7,
        outOfBounds: 0,
        unresolved: 0,
      },
      499: {
        raw: 499,
        records: 499,
        objects: 416,
        specials: 83,
        outOfBounds: 0,
        unresolved: 0,
      },
      599: {
        raw: 316,
        records: 316,
        objects: 308,
        specials: 8,
        outOfBounds: 0,
        unresolved: 0,
      },
    },
  );
  assert.deepEqual(
    layout.scatter.outOfBoundsRecords.map((record) => (
      [
        record.modernZoneId,
        record.sourceZoneId,
        record.recordIndex,
        record.type,
        record.id,
        record.status,
        record.coordinate.serverWorldX,
        record.coordinate.serverWorldY,
      ]
    )),
    [
      [399, 302, 228, 3, 83, 'OUT_OF_MODERN_BOUNDS', 14519.9, 12890.15],
      [399, 302, 229, 3, 83, 'OUT_OF_MODERN_BOUNDS', 14524.25, 12927.1],
    ],
  );
  assert.deepEqual(
    layout.scatter.unresolvedReferences.map((record) => (
      [
        record.modernZoneId,
        record.sourceZoneId,
        record.recordIndex,
        record.type,
        record.id,
        record.status,
        record.inModernBounds,
        record.raw.boundExtent < 0,
      ]
    )),
    [
      [199, 100, 7, 4, 107, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 8, 4, 106, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 9, 4, 105, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 10, 4, 104, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 11, 4, 103, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 12, 4, 102, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 13, 4, 101, 'UNRESOLVED_MODEL_REFERENCE', true, true],
      [199, 100, 14, 4, 100, 'UNRESOLVED_MODEL_REFERENCE', true, false],
    ],
  );
  const flaggedScatter = layout.scatter.layoutsByZone['410'].records.find(
    (record) => record.recordIndex === 11,
  );
  assert.equal(flaggedScatter.kind, 'scatter-special');
  assert.equal(flaggedScatter.assetId, 'special-siege-gun03-01');
  assert.equal(flaggedScatter.flags, 1);
  assert.equal(
    flaggedScatter.flagsStatus,
    'nonzero-rotation-decoded-other-bits-unverified',
  );
  assert.equal(flaggedScatter.rotationBranchStatus, 'decoded');
  assert.deepEqual(flaggedScatter.rotationBranch, {
    status: 'decoded',
    flagsLowByte: 1,
    flagsHighBitSet: false,
    appliedYawSource: 'transformA',
    branchSemantics: 'decoded-low-byte-bit15',
    axis: 'client-x',
    quarterTurns: 1,
  });
  assert.deepEqual(flaggedScatter.placementStatus, {
    collisionApplied: false,
    elevationAuthoritative: false,
  });

  const rodScatter = layout.scatter.layoutsByZone['199'].records.find(
    (record) => record.instanceId === '199:s:z101:1101',
  );
  assert.equal(rodScatter.flags, 3);
  assert.equal(rodScatter.rotationBranchStatus, 'decoded');
  assert.equal(rodScatter.rotationBranch.axis, 'client-x');
  assert.equal(rodScatter.rotationBranch.quarterTurns, 3);
  near(rodScatter.derivedTransform.scale, 3.705, 1e-6, 'rod scale');

  const highBitScatter = layout.scatter.layoutsByZone['299'].records.find(
    (record) => record.instanceId === '299:s:z203:89',
  );
  assert.equal(highBitScatter.flags, 32771);
  assert.equal(highBitScatter.rotationBranch.axis, 'client-y');
  assert.equal(highBitScatter.rotationBranch.quarterTurns, 3);

  const flaggedBuilding = layout.layoutsByZone['299'].records.find(
    (record) => record.instanceId === '299:z201:65',
  );
  assert.equal(flaggedBuilding.flags, 32769);
  assert.equal(
    flaggedBuilding.flagsStatus,
    'nonzero-rotation-decoded-other-bits-unverified',
  );
  assert.equal(flaggedBuilding.rotationBranchStatus, 'decoded');
  assert.deepEqual(flaggedBuilding.rotationBranch, {
    status: 'decoded',
    flagsLowByte: 1,
    flagsHighBitSet: true,
    appliedYawSource: 'transformA',
    branchSemantics: 'decoded-low-byte-bit15',
    axis: 'client-y',
    quarterTurns: 1,
  });
  near(flaggedBuilding.derivedTransform.scale, 0.955, 1e-6, 'building scale');

  for (const zone of Object.values(layout.scatter.layoutsByZone)) {
    for (const record of zone.records) {
      assert.equal(record.rotationBranchStatus, 'decoded');
      assert.equal(record.placementStatus.collisionApplied, false);
      assert.equal(record.placementStatus.elevationAuthoritative, false);
    }
  }
  for (const [input, expected] of [
    [0, 1],
    [-0, 1],
    [-2.5, 2.5],
    [2.5, 2.5],
    [Number.NaN, 1],
    [undefined, 1],
  ]) {
    assert.equal(resolveTobTransformScale(input), expected);
  }

  assert.equal(layout.type6Noconvert.recordCount, 10);
  assert.equal(layout.type6Noconvert.modernSourceRecordCount, 10);
  assert.equal(layout.type6Noconvert.nonModernSourceRecordCount, 0);
  assert.equal(layout.type6Noconvert.renderable, false);
  assert.equal(layout.type6Noconvert.visibleGateGenerated, false);
  assert.equal(layout.type6Noconvert.preserveExistingInvisibleTriggerZones, true);
  assert.deepEqual(layout.type6Noconvert.byKind, { portal: 10, fire: 0 });
  assert.deepEqual(layout.type6Noconvert.byModelName, {
    'el_portal.NIF': 2,
    'es_portal.NIF': 2,
    'ge_portal.NIF': 2,
    'portal_1.NIF': 4,
  });
  assert.equal(
    layout.type6Noconvert.records.every(
      (record) => (
        record.type === 6
        && record.flags === 0
        && record.model?.packageKey === 'noconvert'
        && record.model?.lookupPath.startsWith('tobjects/noconvert/')
        && record.renderable === false
        && record.visibleGateEmitted === false
        && record.status === 'CLASSIFIED_NOCONVERT_NOT_EMITTED_AS_VISIBLE_GATE'
      ),
    ),
    true,
  );
  assert.deepEqual(
    layout.type6Noconvert.records.map((record) => [
      record.sourceZoneId,
      record.recordIndex,
      record.id,
      record.model.fileName,
    ]).sort((left, right) => (
      left[0] - right[0] || left[1] - right[1]
    )),
    [
      [102, 856, 2, 'ge_portal.NIF'],
      [103, 411, 3, 'portal_1.NIF'],
      [104, 389, 2, 'ge_portal.NIF'],
      [201, 604, 1, 'es_portal.NIF'],
      [203, 28, 3, 'portal_1.NIF'],
      [203, 453, 3, 'portal_1.NIF'],
      [204, 1124, 1, 'es_portal.NIF'],
      [301, 473, 0, 'el_portal.NIF'],
      [303, 75, 3, 'portal_1.NIF'],
      [303, 246, 0, 'el_portal.NIF'],
    ],
  );
  const serverPortals = [...WORLDS.values()].flatMap((world) => world.portals);
  assert.equal(serverPortals.length, 36);
  assert.equal(
    serverPortals.every(
      (portal) => portal.visible === false && portal.visibleInWorld === false,
    ),
    true,
  );
  const type6InstanceIds = new Set(
    layout.type6Noconvert.records.map((record) => record.instanceId),
  );
  const emittedEnvironmentInstanceIds = [
    ...Object.values(layout.layoutsByZone).flatMap((zone) => (
      zone.records.map((record) => record.instanceId)
    )),
    ...Object.values(layout.scatter.layoutsByZone).flatMap((zone) => (
      zone.records.map((record) => record.instanceId)
    )),
  ];
  assert.equal(
    emittedEnvironmentInstanceIds.some((id) => type6InstanceIds.has(id)),
    false,
  );

  assert.equal(layout.type10ColorEffects.renderable, false);
  assert.equal(layout.type10ColorEffects.modelBound, false);
  assert.equal(layout.type10ColorEffects.meshGap, false);
  assert.equal(layout.type10ColorEffects.recordCount, 636);
  assert.equal(layout.type10ColorEffects.modernSourceRecordCount, 366);
  assert.equal(layout.type10ColorEffects.nonModernSourceRecordCount, 270);
  assert.equal(
    layout.type10ColorEffects.fieldSchema.paddingBytes
      .observedNonZeroRecordCount,
    0,
  );
  assert.equal(
    layout.type10ColorEffects.fieldSchema.colorGroups[0].scaling,
    'byte * 0.01, no clamp',
  );
  assert.equal(
    layout.type10ColorEffects.fieldSchema.observedMaxEncodedColorByte,
    150,
  );
  assert.equal(
    layout.type10ColorEffects.fieldSchema.observedOver100EncodedColorRecordCount,
    3,
  );
  assert.equal(
    layout.type10ColorEffects.records.every(
      (record) => (
        record.type === 10
        && record.layoutStatus === 'decoded-fun-0057d7b0'
        && /^[0-9a-f]{64}$/.test(record.rawHex)
        && record.colorGroups.length === 3
        && record.colorGroups.every(
          (group) => (
            group.encodedBytes.length === 3
            && group.scaledValues.length === 3
            && group.scaledValues.every(Number.isFinite)
          ),
        )
        && Object.values(record.clientEntityFloats).every(Number.isFinite)
        && record.paddingBytes.length === 3
        && !('raw' in record)
        && !('coordinate' in record)
      ),
    ),
    true,
  );
  const rawType10 = layout.rawLayoutsBySourceZone['101'].records.find(
    (record) => record.type === 10,
  );
  assert.equal(rawType10.rawHex, '0a000000000964646400646464000000c0b436c8d07f52493313ad446f12833a');
  assert.deepEqual(rawType10.colorGroups, [
    { encodedBytes: [0, 9, 100], scaledValues: [0, 0.09, 1] },
    { encodedBytes: [100, 100, 0], scaledValues: [1, 1, 0] },
    { encodedBytes: [100, 100, 100], scaledValues: [1, 1, 1] },
  ]);
  assert.deepEqual(rawType10.paddingBytes, [0, 0, 0]);
  assert.deepEqual(rawType10.clientEntityFloats, {
    field0x50: -187091,
    field0x54: 862205,
    field0x58: 1384.599976,
    field0x11c: 0.001,
  });
  assert.equal('raw' in rawType10, false);
  assert.equal('coordinate' in rawType10, false);
});

test('16 个 NIF 块表缺口按环境扩展块严格恢复且不污染全局观察表', () => {
  const archive = getEnvironmentAssetArchive();
  const extraTypes = [
    'NiDirectionalLight',
    'NiShadeProperty',
    'NiPalette',
    'NiGeomMorpherController',
    'NiMorphData',
  ];
  for (const type of extraTypes) {
    assert.equal(NIF_OBSERVED_BLOCK_TYPES.includes(type), false, type);
    assert.equal(ENVIRONMENT_EXTRA_BLOCK_TYPES.includes(type), true, type);
    assert.equal(
      ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES.includes(type),
      true,
      type,
    );
  }

  const expected = {
    'object-ge-helm01': { blocks: 10, shapes: 1, extras: { NiDirectionalLight: 2 } },
    'object-ge-helm02': { blocks: 10, shapes: 1, extras: { NiDirectionalLight: 2 } },
    'object-ge-helm03': { blocks: 10, shapes: 1, extras: { NiDirectionalLight: 2 } },
    'object-ge-partizan02': { blocks: 14, shapes: 2, extras: { NiDirectionalLight: 2 } },
    'object-ge-runestone1': { blocks: 24, shapes: 3, extras: { NiPalette: 1 } },
    'object-ge-runestone2': { blocks: 24, shapes: 3, extras: { NiPalette: 1 } },
    'object-ge-runestone3': { blocks: 24, shapes: 3, extras: { NiPalette: 1 } },
    'object-ge-runestone4': { blocks: 29, shapes: 4, extras: { NiPalette: 1 } },
    'object-ge-runestone5': { blocks: 29, shapes: 4, extras: { NiPalette: 1 } },
    'object-ge-runestone6': { blocks: 24, shapes: 3, extras: { NiPalette: 1 } },
    'object-ge-shoulder01': { blocks: 10, shapes: 1, extras: { NiDirectionalLight: 2 } },
    'object-ge-shoulder02': { blocks: 10, shapes: 1, extras: { NiDirectionalLight: 2 } },
    'object-ge-shoulder03': { blocks: 10, shapes: 1, extras: { NiDirectionalLight: 2 } },
    'object-ge-tent01': { blocks: 226, shapes: 60, extras: { NiShadeProperty: 1 } },
    'object-ge-well01': {
      blocks: 30,
      shapes: 4,
      extras: { NiGeomMorpherController: 1, NiMorphData: 1 },
    },
    'special-es-milestone': { blocks: 25, shapes: 3, extras: { NiPalette: 3 } },
  };
  const packageCache = new Map();
  const readSourceNif = (source) => {
    const packagePath = path.join(clientDir, source.packagePath);
    if (!packageCache.has(packagePath)) {
      packageCache.set(packagePath, readGrsFile(packagePath));
    }
    const { buffer, index } = packageCache.get(packagePath);
    const entry = index.entries.find((candidate) => (
      candidate.name.replaceAll('\\', '/').split('/').pop().toLowerCase()
      === source.normalizedEntryName
    ));
    assert.ok(entry, `${source.packagePath}:${source.normalizedEntryName}`);
    return decodeGrsResource(buffer, index, entry, createKeyStream());
  };
  const bufferByAssetId = new Map();
  for (const [assetId, descriptor] of Object.entries(expected)) {
    const asset = archive.assets.find((candidate) => candidate.id === assetId);
    assert.ok(asset, assetId);
    const buffer = readSourceNif(asset.source);
    bufferByAssetId.set(assetId, buffer);
    assert.throws(() => parseNif(buffer), /块表数量不匹配/, assetId);
    const parsed = parseNif(buffer, {
      extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
      parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
    });
    assert.equal(parsed.blockCount, descriptor.blocks, assetId);
    assert.equal(
      collectSceneLods(parsed).flatMap((lod) => lod.shapes).length,
      descriptor.shapes,
      assetId,
    );
    for (const [type, count] of Object.entries(descriptor.extras)) {
      assert.equal(parsed.typeCounts[type], count, `${assetId}:${type}`);
    }
    const extraBlocks = parsed.blocks.filter(
      (block) => extraTypes.includes(block.type),
    );
    assert.equal(extraBlocks.every((block) => block.parsed === true), true);
    for (const block of extraBlocks.filter(
      (candidate) => candidate.type === 'NiDirectionalLight',
    )) {
      assert.ok(Number.isFinite(block.dimmer) && block.dimmer >= 0);
      assert.ok([...block.ambient, ...block.diffuse, ...block.specular]
        .every(Number.isFinite));
    }
    for (const block of extraBlocks.filter(
      (candidate) => candidate.type === 'NiPalette',
    )) {
      assert.equal(block.entries.length, block.entryCount);
      assert.ok(block.entries.every(
        (rgba) => rgba.length === 4 && rgba.every(
          (channel) => Number.isInteger(channel) && channel >= 0 && channel <= 255,
        ),
      ));
    }
    for (const block of extraBlocks.filter(
      (candidate) => candidate.type === 'NiShadeProperty',
    )) {
      assert.equal(typeof block.decoded.smooth, 'boolean');
      assert.equal(block.decoded.smooth, (block.flags & 1) !== 0);
    }
  }

  const parseWithEnvironmentExtras = (buffer) => parseNif(buffer, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  const lightBuffer = Buffer.from(bufferByAssetId.get('object-ge-helm01'));
  const lightParsed = parseWithEnvironmentExtras(lightBuffer);
  const lightBlock = lightParsed.blocks.find(
    (block) => block.type === 'NiDirectionalLight',
  );
  const negativeDimmer = Buffer.from(bufferByAssetId.get('object-ge-helm01'));
  negativeDimmer.writeFloatLE(-1, lightBlock.endOffset - 40);
  assert.throws(
    () => parseWithEnvironmentExtras(negativeDimmer),
    /light\.dimmer 无效/,
  );
  const nonFiniteAmbient = Buffer.from(bufferByAssetId.get('object-ge-helm01'));
  nonFiniteAmbient.writeFloatLE(Number.NaN, lightBlock.endOffset - 36);
  assert.throws(
    () => parseWithEnvironmentExtras(nonFiniteAmbient),
    /light\.ambient\[0\] 不是有限浮点数/,
  );

  const paletteBuffer = Buffer.from(bufferByAssetId.get('object-ge-runestone1'));
  const paletteParsed = parseWithEnvironmentExtras(paletteBuffer);
  const paletteBlock = paletteParsed.blocks.find(
    (block) => block.type === 'NiPalette',
  );
  const invalidPalette = Buffer.from(bufferByAssetId.get('object-ge-runestone1'));
  invalidPalette.writeUInt32LE(17, paletteBlock.offset + 14);
  assert.throws(
    () => parseWithEnvironmentExtras(invalidPalette),
    /NiPalette 条目数无效：17/,
  );
});

test('NiRotatingParticles 真实烟雾恢复 29 个活跃粒子并合成透明三平面卡片', () => {
  const archive = getEnvironmentAssetArchive();
  const asset = archive.assets.find((candidate) => candidate.id === 'object-ge-smoke');
  assert.ok(asset);
  assert.equal(asset.role, 'scatter');
  assert.equal(asset.source.normalizedEntryName, 'ge_smoke.nif');
  assert.equal(asset.summary.sourceBlocks, 18);
  assert.equal(asset.summary.outputShapes, 1);
  assert.equal(asset.summary.textureCount, 1);
  assert.equal(asset.summary.vertexCount, 348);
  assert.equal(asset.summary.triangleCount, 174);
  assert.deepEqual(asset.source.failedComponents, []);

  const { buffer: packageBuffer, index } = readGrsFile(
    path.join(clientDir, asset.source.packagePath),
  );
  const entry = index.entries.find((candidate) => (
    candidate.name.replaceAll('\\', '/').split('/').pop().toLowerCase()
    === asset.source.normalizedEntryName
  ));
  assert.ok(entry);
  const nifBuffer = decodeGrsResource(
    packageBuffer,
    index,
    entry,
    createKeyStream(),
  );
  const defaultParsed = parseNif(nifBuffer);
  assert.equal(defaultParsed.blockCount, 18);
  assert.equal(defaultParsed.shapes.length, 0);
  assert.equal(defaultParsed.geometries.length, 0);
  for (const type of ['NiRotatingParticles', 'NiRotatingParticlesData']) {
    const block = defaultParsed.blocks.find((candidate) => candidate.type === type);
    assert.ok(block, type);
    assert.equal(block.parsed, false, type);
  }

  const parseRotating = (buffer) => parseNif(buffer, {
    extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
    parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
  });
  const parsed = parseRotating(nifBuffer);
  assert.equal(parsed.blockCount, 18);
  assert.equal(parsed.typeCounts.NiRotatingParticles, 1);
  assert.equal(parsed.typeCounts.NiRotatingParticlesData, 1);
  assert.equal(parsed.typeCounts.NiParticleSystemController, 1);
  assert.equal(parsed.typeCounts.NiParticleGrowFade, 1);
  assert.equal(parsed.shapes.length, 1);
  assert.equal(parsed.geometries.length, 1);
  const shapeBlock = parsed.blocks.find(
    (block) => block.type === 'NiRotatingParticles',
  );
  const dataBlock = parsed.blocks.find(
    (block) => block.type === 'NiRotatingParticlesData',
  );
  assert.equal(shapeBlock.parsed, true);
  assert.equal(dataBlock.parsed, true);
  assert.equal(shapeBlock.dataRef, dataBlock.index);
  assert.equal(
    parsed.blocks.find((block) => block.type === 'NiParticleSystemController').parsed,
    false,
  );
  assert.equal(
    parsed.blocks.find((block) => block.type === 'NiParticleGrowFade').parsed,
    false,
  );
  const particleSystem = dataBlock.particleSystem;
  assert.equal(particleSystem.kind, 'rotating-particles');
  assert.equal(particleSystem.particleRadius, 35);
  assert.equal(particleSystem.activeParticleCount, 29);
  assert.equal(particleSystem.hasParticleSizes, true);
  assert.equal(particleSystem.sizes.length, 79);
  assert.equal(particleSystem.hasParticleRotations, true);
  assert.equal(particleSystem.rotations.length, 79 * 4);
  assert.equal(dataBlock.vertexCount, 79);
  assert.equal(dataBlock.triangleCount, 0);

  const sceneShape = collectSceneLods(parsed)[0].shapes[0];
  assert.equal(sceneShape.name, 'SuperSpray');
  assert.equal(sceneShape.textureInfo.base.file.pngFileName, 'ge_smoke_00.png');
  near(sceneShape.material.alpha, 0.2, 1e-6, 'smoke material alpha');
  assert.equal(sceneShape.alpha.flags, 4333);
  assert.equal(sceneShape.alpha.decoded.blend, true);
  assert.equal(sceneShape.alpha.decoded.sourceBlend, 6);
  assert.equal(sceneShape.alpha.decoded.destinationBlend, 7);

  const activeCountOffset = dataBlock.endOffset
    - (1 + dataBlock.vertexCount * 4 * 4 + 1 + dataBlock.vertexCount * 4 + 2);
  const malformedActiveCount = Buffer.from(nifBuffer);
  malformedActiveCount.writeUInt16LE(dataBlock.vertexCount + 1, activeCountOffset);
  assert.throws(
    () => parseRotating(malformedActiveCount),
    /activeParticleCount=80，超过粒子槽位 79/,
  );
  const malformedRadius = Buffer.from(nifBuffer);
  malformedRadius.writeFloatLE(-1, activeCountOffset - 4);
  assert.throws(
    () => parseRotating(malformedRadius),
    /particleRadius 无效：-1/,
  );

  const mesh = getEnvironmentMeshPackage('object-ge-smoke');
  assert.ok(mesh);
  assert.equal(mesh.summary.outputShapes, 1);
  assert.equal(mesh.summary.vertexCount, 348);
  assert.equal(mesh.summary.triangleCount, 174);
  assert.equal(mesh.bounds.min[1], 0);
  near(mesh.bounds.max[1], 582.025, 1e-3, 'smoke bounds height');
  assert.deepEqual(mesh.coordinateSystem.normalization, {
    policy: 'preserve-xz-bottom-y',
    translation: [0, -8.192, 0],
  });
  const primitive = mesh.lods[0].primitives[0];
  assert.equal(primitive.name, 'SuperSpray');
  assert.equal(primitive.textureId, 'ge_smoke_00');
  assert.equal(primitive.texture.fileName, 'ge_smoke_00.png');
  assert.equal(primitive.texture.width, 64);
  assert.equal(primitive.texture.height, 64);
  assert.equal(primitive.sourceVertexCount, 79);
  assert.equal(primitive.sourceTriangleCount, 0);
  assert.equal(primitive.vertexCount, 348);
  assert.equal(primitive.triangleCount, 174);
  assert.equal(primitive.material.doubleSided, true);
  near(primitive.material.opacity, 0.2, 1e-6, 'smoke opacity');
  assert.deepEqual(primitive.alpha, {
    flags: 4333,
    threshold: 0,
    thresholdNormalized: 0,
    test: false,
    blend: true,
    sourceBlend: 6,
    destinationBlend: 7,
  });
  assert.deepEqual(primitive.particleSnapshot, {
    synthesis: 'active-particle-three-plane-static-cards',
    kind: 'rotating-particles',
    sourceSlotCount: 79,
    activeParticleCount: 29,
    particleRadius: 35,
    hasParticleSizes: true,
    hasParticleRotations: true,
    cardsPerParticle: 3,
  });
  assert.deepEqual(mesh.sourceShapes[0].particleSnapshot, primitive.particleSnapshot);
  assert.equal(mesh.sourceShapes[0].sourceTriangles, 0);
  assert.equal(mesh.sourceShapes[0].outputTriangles, 174);
  assert.equal(mesh.sourceShapes[0].textureFile, 'ge_smoke_00.png');
  assert.equal(mesh.sourceShapes[0].samplingMode, 'texture');

  const decoded = decodeCharacterModelPackage(mesh);
  const decodedPrimitive = decoded.lods[0].primitives[0];
  const valid = validatePrimitiveGeometry(
    decodedPrimitive,
    decodedPrimitive.geometry,
  );
  assert.equal(valid.vertexCount, 348);
  assert.equal(valid.triangleCount, 174);
  assert.equal(decodedPrimitive.alpha.blend, true);
});

test('活跃粒子按 NIF wxyz 四元数顺序合成三平面卡片', () => {
  const baseGeometry = {
    vertexCount: 1,
    hasVertices: true,
    positions: new Float32Array([10, 20, 30]),
    particleSystem: {
      kind: 'rotating-particles',
      particleRadius: 5,
      activeParticleCount: 1,
      hasParticleSizes: true,
      sizes: new Float32Array([2]),
      hasParticleRotations: true,
    },
  };
  const identity = synthesizeRotatingParticleGeometry({
    ...baseGeometry,
    particleSystem: {
      ...baseGeometry.particleSystem,
      rotations: new Float32Array([1, 0, 0, 0]),
    },
  });
  assert.ok(identity);
  assert.equal(identity.vertexCount, 12);
  assert.deepEqual(Array.from(identity.positions.slice(0, 3)), [0, 10, 30]);
  assert.deepEqual(Array.from(identity.positions.slice(3, 6)), [20, 10, 30]);
  assert.deepEqual(Array.from(identity.normals.slice(0, 3)), [0, 0, 1]);

  const half = Math.SQRT1_2;
  const quarterTurn = synthesizeRotatingParticleGeometry({
    ...baseGeometry,
    particleSystem: {
      ...baseGeometry.particleSystem,
      rotations: new Float32Array([half, 0, 0, half]),
    },
  });
  assert.ok(quarterTurn);
  const first = Array.from(quarterTurn.positions.slice(0, 3));
  assert.ok(Math.abs(first[0] - 20) < 1e-5);
  assert.ok(Math.abs(first[1] - 10) < 1e-5);
  assert.ok(Math.abs(first[2] - 30) < 1e-5);
  assert.ok(Math.abs(quarterTurn.normals[0]) < 1e-6);
  assert.ok(Math.abs(quarterTurn.normals[1]) < 1e-6);
  assert.ok(Math.abs(quarterTurn.normals[2] - 1) < 1e-6);

  assert.equal(
    synthesizeRotatingParticleGeometry({
      ...baseGeometry,
      hasVertices: false,
    }),
    null,
  );
});

test('环境渲染可见性按 m_bAppCulled 与 collision 分支分类，碰撞门控只认 propagate=4', () => {
  const visible = {
    flags: 132,
    ancestorNames: ['Scene Root', 'ncol'],
  };
  const details = describeEnvironmentShapeCollision(visible);
  assert.equal(details.flags, 0x84);
  assert.equal(details.m_bAppCulled, false);
  assert.equal(details.m_ePropagate, 2);
  assert.equal(details.collisionEligible, true);
  assert.equal(classifyEnvironmentShapeVisibility(visible), null);
  assert.equal(classifyEnvironmentShapeCollision(visible), null);

  const appCulled = {
    flags: 133,
    ancestorNames: ['Scene Root', 'nocollision'],
  };
  const culledDetails = describeEnvironmentShapeCollision(appCulled);
  assert.equal(culledDetails.flags, 0x85);
  assert.equal(culledDetails.m_bAppCulled, true);
  assert.equal(culledDetails.m_ePropagate, 2);
  assert.equal(culledDetails.collisionEligible, true);
  assert.equal(
    classifyEnvironmentShapeVisibility(appCulled),
    'ni-av-object-app-culled',
  );
  assert.equal(classifyEnvironmentShapeCollision(appCulled), null);

  const propagateSkip = { flags: 0x08, ancestorNames: ['Scene Root'] };
  assert.equal(
    describeEnvironmentShapeCollision(propagateSkip).effectivePropagate,
    4,
  );
  assert.equal(
    classifyEnvironmentShapeVisibility(propagateSkip),
    null,
  );
  assert.equal(
    classifyEnvironmentShapeCollision(propagateSkip),
    'nif-propagate-4',
  );

  const nocollisionShape = {
    flags: 132,
    extraDataStrings: ['nocollision'],
    ancestorNames: ['Scene Root'],
  };
  assert.equal(
    describeEnvironmentShapeCollision(nocollisionShape).effectivePropagate,
    4,
  );
  assert.equal(
    classifyEnvironmentShapeCollision(nocollisionShape),
    'nif-propagate-4-nocollision',
  );

  const nocollisionAncestor = {
    flags: 132,
    ancestorNames: ['Scene Root', 'ob_01'],
    ancestorNodes: [{
      flags: 0,
      extraDataStrings: ['nocollision'],
    }],
  };
  assert.equal(
    classifyEnvironmentShapeCollision(nocollisionAncestor),
    'nif-propagate-4-nocollision',
  );

  const propagateAncestor = {
    flags: 132,
    ancestorNames: ['Scene Root', 'skip_branch'],
    ancestorNodes: [{ flags: 0x08 }],
  };
  assert.equal(
    describeEnvironmentShapeCollision(propagateAncestor).effectivePropagate,
    4,
  );
  assert.equal(
    classifyEnvironmentShapeCollision(propagateAncestor),
    'nif-propagate-4',
  );

  assert.equal(
    classifyEnvironmentShapeVisibility({
      flags: 132,
      ancestorNames: ['Scene Root', 'collsion', 'dummy_122'],
    }),
    'collision-branch-name',
  );
  assert.equal(
    classifyEnvironmentShapeVisibility({
      flags: 132,
      ancestorNames: ['Scene Root', 'fence_col01'],
    }),
    'collision-branch-name',
  );
  assert.equal(
    classifyEnvironmentShapeVisibility({
      flags: 132,
      ancestorNames: ['Scene Root', 'fence_ncol01'],
    }),
    null,
  );
});

test('户外环境使用原版 Z-up 变换、扁平 GOB 兄弟组件与反射补偿绕序', () => {
  const quarterTurn = createClientTransformMatrix({
    x: 12.5,
    y: -7.25,
    z: 3,
    yaw: Math.PI / 2,
    scale: 2,
  });
  near(quarterTurn[0], 0, 1e-6, 'm00');
  near(quarterTurn[1], 2, 1e-6, 'm01');
  near(quarterTurn[3], 12.5, 1e-6, 'm03');
  near(quarterTurn[4], -2, 1e-6, 'm10');
  near(quarterTurn[5], 0, 1e-6, 'm11');
  near(quarterTurn[7], -7.25, 1e-6, 'm13');
  near(quarterTurn[10], 2, 1e-6, 'm22');
  near(quarterTurn[11], 3, 1e-6, 'm23');

  const parsed = [
    { raw: { x: 0, y: 0, z: 0, yaw: -1.1375, scale: 0.5 } },
    { raw: { x: 666.0625, y: -525.59375, z: -214.581909, yaw: 0, scale: 1 } },
  ];
  const matrices = composeGobComponentMatrices(parsed);
  assert.equal(matrices.length, 2);
  assert.deepEqual(
    matrices[0],
    createClientTransformMatrix(parsed[0].raw),
  );
  assert.deepEqual(
    matrices[1],
    createClientTransformMatrix(parsed[1].raw),
  );
  near(matrices[1][3], 666.0625, 1e-6, 'flat component x');
  near(matrices[1][7], -525.59375, 1e-6, 'flat component y');
  near(matrices[1][11], -214.581909, 1e-6, 'flat component z');

  const layout = buildEnvironmentLayout();
  const flaggedHouseComponent = layout.groups
    .find((group) => group.assetId === 'group-el-house03')
    .components.find((component) => component.flags === 0x8001);
  assert.equal(
    flaggedHouseComponent.flagsStatus,
    'nonzero-rotation-decoded-other-bits-unverified',
  );
  assert.deepEqual(
    flaggedHouseComponent.localMatrix,
    createClientTransformMatrix({
      ...flaggedHouseComponent.localClient,
      flags: flaggedHouseComponent.flags,
    }).map((value) => Math.round(value * 1e9) / 1e9),
  );
  const houseGroup = layout.groups.find(
    (group) => group.assetId === 'group-el-house01',
  );
  assert.equal(houseGroup.components[0].assetId, 'object-es-bottle01');
  const houseComponent = houseGroup.components.find(
    (component) => component.assetId === 'building-el-1buil-l',
  );
  assert.ok(houseComponent);
  assert.equal(houseComponent.componentIndex, 25);
  near(houseComponent.localMatrix[3], 666.0625, 1e-6, 'house component x');
  near(houseComponent.localMatrix[7], -525.59375, 1e-6, 'house component y');
  near(houseComponent.localMatrix[11], -214.581909, 1e-5, 'house component z');

  const archive = getEnvironmentAssetArchive();
  assert.equal(archive.coordinateSystem.transform, '(x, y, z) -> (x, z, +y)');
  assert.equal(archive.coordinateSystem.determinant, -1);
  assert.equal(
    archive.coordinateSystem.winding,
    'reversed-to-compensate-reflection',
  );
  assert.match(archive.evidence.composition, /300–304→399/);
  assert.doesNotMatch(archive.evidence.composition, /301–304→399/);
  assert.match(archive.evidence.transformBoundary, /group 容器下的兄弟组件/);
  assert.match(archive.evidence.transformBoundary, /\(x,y,z\)->\(x,z,\+y\)/);
  assert.match(archive.evidence.transformBoundary, /transformB===0 \? 1 : ABS/);

  const stableMesh = getEnvironmentMeshPackage('building-el-stable');
  assert.equal(stableMesh.coordinateSystem.transform, '(x, y, z) -> (x, z, y)');
  assert.equal(stableMesh.coordinateSystem.determinant, -1);
  assert.equal(
    stableMesh.coordinateSystem.winding,
    'reversed-to-compensate-reflection',
  );
  assert.deepEqual(stableMesh.coordinateSystem.normalization, {
    policy: 'preserve-origin',
    translation: [0, 0, 0],
  });
  assert.deepEqual(stableMesh.bounds.min, [-846.352, -11.202, 1036.027]);
  assert.deepEqual(stableMesh.bounds.max, [608.109, 2506.948, 3418.531]);
});

test('GOB 非零 flags 按原版 bit15 轴切换与偏航×轴旋转合成', () => {
  assert.deepEqual(
    createClientTransformMatrix({ flags: 0x0001 }),
    [
      1, 0, 0, 0,
      0, 0, 1, 0,
      0, -1, 0, 0,
      0, 0, 0, 1,
    ],
  );
  assert.deepEqual(
    createClientTransformMatrix({ flags: 0x8001 }),
    [
      0, 0, -1, 0,
      0, 1, 0, 0,
      1, 0, 0, 0,
      0, 0, 0, 1,
    ],
  );
  const yawThenAxis = createClientTransformMatrix({
    x: 7,
    y: 8,
    z: 9,
    yaw: Math.PI / 2,
    flags: 0x8001,
  });
  [
    [0, 0],
    [1, 1],
    [2, 0],
    [3, 7],
    [4, 0],
    [5, 0],
    [6, 1],
    [7, 8],
    [8, 1],
    [9, 0],
    [10, 0],
    [11, 9],
    [15, 1],
  ].forEach(([index, expected]) => (
    near(yawThenAxis[index], expected, 1e-9, `yaw-then-axis[${index}]`)
  ));
  assert.deepEqual(
    createClientTransformMatrix({
      x: 1,
      y: 2,
      z: 3,
      scale: 2,
      flags: 0x0003,
    }),
    [
      2, 0, 0, 1,
      0, 0, -2, 2,
      0, 2, 0, 3,
      0, 0, 0, 1,
    ],
  );
  assert.deepEqual(
    createClientTransformMatrix({
      yaw: 0.75,
      flags: 0x8000,
    }),
    createClientTransformMatrix({
      yaw: 0.75,
      flags: 0,
    }),
  );
  for (const flags of [-1, 1.5, 0x10000, Number.NaN]) {
    assert.throws(
      () => createClientTransformMatrix({ flags }),
      RangeError,
    );
  }

  const raw = {
    x: 10,
    y: 20,
    z: 30,
    yaw: Math.PI / 2,
    scale: 2,
  };
  assert.deepEqual(
    composeGobComponentMatrices([{ flags: 0x8001, raw }]),
    [createClientTransformMatrix({ ...raw, flags: 0x8001 })],
  );

  const windmill = parseGobBuffer(
    fs.readFileSync(
      path.join(
        projectRoot,
        'imports',
        'gayax-tobjects',
        'gob',
        'group0',
        'el_windmill.gob',
      ),
    ),
  );
  assert.equal(windmill.length, 29);
  assert.equal(windmill.filter((component) => component.flags !== 0).length, 10);
  const matrices = composeGobComponentMatrices(windmill);
  const yawTurnedStraw = windmill.find(
    (component) => component.componentIndex === 6,
  );
  assert.equal(yawTurnedStraw.flags, 0x8001);
  const strawScale = yawTurnedStraw.raw.scale;
  const strawCosine = Math.cos(yawTurnedStraw.raw.yaw);
  const strawSine = Math.sin(yawTurnedStraw.raw.yaw);
  const strawMatrix = matrices[yawTurnedStraw.componentIndex];
  near(strawMatrix[0], 0, 1e-9, 'windmill straw m00');
  near(strawMatrix[1], strawSine * strawScale, 1e-9, 'windmill straw m01');
  near(strawMatrix[2], -strawCosine * strawScale, 1e-9, 'windmill straw m02');
  near(strawMatrix[4], 0, 1e-9, 'windmill straw m10');
  near(strawMatrix[5], strawCosine * strawScale, 1e-9, 'windmill straw m11');
  near(strawMatrix[6], strawSine * strawScale, 1e-9, 'windmill straw m12');
  near(strawMatrix[8], strawScale, 1e-9, 'windmill straw m20');
  near(strawMatrix[9], 0, 1e-9, 'windmill straw m21');
  near(strawMatrix[10], 0, 1e-9, 'windmill straw m22');
  near(strawMatrix[3], 696.125, 1e-9, 'windmill straw x');
  near(strawMatrix[7], 826.96875, 1e-9, 'windmill straw y');
  near(strawMatrix[11], 113.19970703125, 1e-6, 'windmill straw z');

  const highBitOnlyBarrel = windmill.find(
    (component) => component.flags === 0x8000,
  );
  assert.ok(highBitOnlyBarrel);
  assert.deepEqual(
    matrices[highBitOnlyBarrel.componentIndex],
    createClientTransformMatrix(highBitOnlyBarrel.raw),
  );
});

test('Zone 399 马厩局部 +Y 对齐内部家具且不再覆盖出生点', () => {
  const world = WORLDS.get('399');
  const stable = world.environmentScene.records.find(
    (record) => record.assetId === 'building-el-stable',
  );
  assert.ok(stable);
  const stableMesh = getEnvironmentMeshPackage('building-el-stable');
  const bounds = stableMesh.bounds;
  const scale = stable.scale * stableMesh.recommendedScale;
  const cosine = Math.cos(stable.yawRadians);
  const sine = Math.sin(stable.yawRadians);
  const corners = [
    [bounds.min[0], bounds.min[2]],
    [bounds.min[0], bounds.max[2]],
    [bounds.max[0], bounds.min[2]],
    [bounds.max[0], bounds.max[2]],
  ].map(([localX, localZ]) => ({
    x: stable.x + (cosine * localX + sine * localZ) * scale,
    y: stable.y + (-sine * localX + cosine * localZ) * scale,
  }));
  const minX = Math.min(...corners.map((point) => point.x));
  const maxX = Math.max(...corners.map((point) => point.x));
  const minY = Math.min(...corners.map((point) => point.y));
  const maxY = Math.max(...corners.map((point) => point.y));
  assert.ok(minY > 1480 && minY < 1481);
  assert.ok(maxY > 1603 && maxY < 1604);
  const spawn = world.spawn;
  assert.equal(
    spawn.x >= minX && spawn.x <= maxX && spawn.y >= minY && spawn.y <= maxY,
    false,
  );

  const stableInteriorFurnitureAssetIds = new Set([
    'object-el-manger',
    'object-ge-charcoal01',
    'object-es-anvil01',
    'object-el-chair-a',
    'object-el-bed',
    'object-el-shelf-b',
    'object-el-bookcase-a',
    'object-el-chair-c',
    'special-ge-basket01',
    'object-es-table03',
    'object-es-chair04',
    'special-ge-box',
    'object-es-basket05',
  ]);
  const nearbyFurniture = world.scatterScene.records.filter((record) => (
    record.assetId
    && stableInteriorFurnitureAssetIds.has(record.assetId)
    && record.x >= minX - 25
    && record.x <= maxX + 25
    && record.y >= minY - 25
    && record.y <= maxY + 25
  ));
  const inside = nearbyFurniture.filter((record) => (
    record.x >= minX
    && record.x <= maxX
    && record.y >= minY
    && record.y <= maxY
  ));
  assert.equal(nearbyFurniture.length, 15);
  assert.equal(inside.length, nearbyFurniture.length);
  assert.ok(new Set(inside.map((record) => record.assetId)).size >= 10);
});

test('环境网格反射后绕序与法线保持一致', () => {
  for (const assetId of [
    'object-ge-basket01',
    'building-el-stable',
    'group-el-house01',
  ]) {
    const mesh = getEnvironmentMeshPackage(assetId);
    const decoded = decodeCharacterModelPackage(mesh);
    let positive = 0;
    let negative = 0;
    for (const primitive of decoded.lods[0].primitives) {
      const geometry = primitive.geometry;
      for (let triangle = 0; triangle < geometry.indices.length; triangle += 3) {
        const a = geometry.indices[triangle];
        const b = geometry.indices[triangle + 1];
        const c = geometry.indices[triangle + 2];
        const ax = geometry.positions[a * 3];
        const ay = geometry.positions[a * 3 + 1];
        const az = geometry.positions[a * 3 + 2];
        const ux = geometry.positions[b * 3] - ax;
        const uy = geometry.positions[b * 3 + 1] - ay;
        const uz = geometry.positions[b * 3 + 2] - az;
        const vx = geometry.positions[c * 3] - ax;
        const vy = geometry.positions[c * 3 + 1] - ay;
        const vz = geometry.positions[c * 3 + 2] - az;
        const faceX = uy * vz - uz * vy;
        const faceY = uz * vx - ux * vz;
        const faceZ = ux * vy - uy * vx;
        const normalX =
          geometry.normals[a * 3]
          + geometry.normals[b * 3]
          + geometry.normals[c * 3];
        const normalY =
          geometry.normals[a * 3 + 1]
          + geometry.normals[b * 3 + 1]
          + geometry.normals[c * 3 + 1];
        const normalZ =
          geometry.normals[a * 3 + 2]
          + geometry.normals[b * 3 + 2]
          + geometry.normals[c * 3 + 2];
        if (faceX * normalX + faceY * normalY + faceZ * normalZ >= 0) {
          positive += 1;
        } else {
          negative += 1;
        }
      }
    }
    assert.ok(positive > 0, assetId);
    assert.ok(positive / (positive + negative) > 0.99, assetId);
  }
});

test('环境归档全部真实网格/贴图闭包可解码，并保留失败与贴图碰撞边界', () => {
  const layout = buildEnvironmentLayout();
  const archive = getEnvironmentAssetArchive();
  const manifest = getEnvironmentAssetManifest();
  const archiveBytes = fs.readFileSync(ENVIRONMENT_ASSET_PATHS.archive);
  const manifestBytes = fs.readFileSync(ENVIRONMENT_ASSET_PATHS.manifest);
  const summary = environmentAssetSummary();

  assert.equal(archive.schema, 1);
  assert.equal(archive.status, 'ready');
  assert.equal(archive.source, 'client-tob-gob-tobjects-original-layout');
  assert.equal(archive.packageFormat, ENVIRONMENT_MESH_PACKAGE_FORMAT);
  assert.equal('generatedAt' in archive, false);
  assert.equal('generatedAt' in manifest, false);
  assert.equal(manifest.output, 'imports/gayax-environment.json');
  assert.equal(manifest.outputBytes, archiveBytes.length);
  assert.equal(manifest.outputSha256, sha256(archiveBytes));
  assert.equal(manifestBytes.toString('utf8'), `${JSON.stringify(manifest, null, 2)}\n`);
  assert.deepEqual(summary.summary, archive.summary);
  assert.deepEqual(summary.layoutsByZone, archive.layoutsByZone);
  assert.deepEqual(summary.scatter, archive.scatter);
  assert.deepEqual(summary.type6Noconvert, archive.type6Noconvert);
  assert.deepEqual(summary.type10ColorEffects, archive.type10ColorEffects);

  assert.deepEqual(
    {
      assets: archive.summary.assets,
      modelAssets: archive.summary.modelAssets,
      scatterOnlyAssets: archive.summary.scatterOnlyAssets,
      scatterSharedAssets: archive.summary.scatterSharedAssets,
      scatterAssets: archive.summary.scatterAssets,
      groupAssets: archive.summary.groupAssets,
      vegetationAssets: archive.summary.vegetationAssets,
      buildingAssets: archive.summary.buildingAssets,
      failedModelAssets: archive.summary.failedModelAssets,
      failedScatterAssets: archive.summary.failedScatterAssets,
      failedMeshAssets: archive.summary.failedMeshAssets,
      scatterFailedModelAssets: archive.summary.scatterFailedModelAssets,
      scatterFailedInstances: archive.summary.scatterFailedInstances,
      scatterDrawableInstances: archive.summary.scatterDrawableInstances,
      failedGroupAssets: archive.summary.failedGroupAssets,
      failedVegetationAssets: archive.summary.failedVegetationAssets,
      textures: archive.summary.textures,
      outputShapes: archive.summary.outputShapes,
      sourceShapes: archive.summary.sourceShapes,
      skippedVisibilityShapes: archive.summary.skippedVisibilityShapes,
      appCulledVisibilityShapes: archive.summary.appCulledVisibilityShapes,
      collisionBranchVisibilityShapes:
        archive.summary.collisionBranchVisibilityShapes,
      skippedUntexturedShapes: archive.summary.skippedUntexturedShapes,
      skippedEmptyShapes: archive.summary.skippedEmptyShapes,
      materialColoredShapes: archive.summary.materialColoredShapes,
      vertices: archive.summary.vertices,
      triangles: archive.summary.triangles,
      failedMeshComponents: archive.summary.failedMeshComponents,
    },
    {
      assets: 626,
      modelAssets: 240,
      scatterOnlyAssets: 260,
      scatterSharedAssets: 115,
      scatterAssets: 375,
      groupAssets: 40,
      vegetationAssets: 86,
      buildingAssets: 280,
      failedModelAssets: 0,
      failedScatterAssets: 0,
      failedMeshAssets: 0,
      scatterFailedModelAssets: 0,
      scatterFailedInstances: 0,
      scatterDrawableInstances: 6126,
      failedGroupAssets: 0,
      failedVegetationAssets: 0,
      textures: 1269,
      outputShapes: 11270,
      sourceShapes: 54221,
      skippedVisibilityShapes: 42950,
      appCulledVisibilityShapes: 42935,
      collisionBranchVisibilityShapes: 15,
      skippedUntexturedShapes: 0,
      skippedEmptyShapes: 1,
      materialColoredShapes: 25,
      vertices: 1039923,
      triangles: 706168,
      failedMeshComponents: 0,
    },
  );
  assert.equal(archive.placementStatus.originalLayoutRecovered, true);
  assert.equal(archive.placementStatus.collisionApplied, false);
  assert.equal(archive.placementStatus.elevationAuthoritative, true);
  assert.equal(archive.placementStatus.terrainAnchoringRecommended, false);
  assert.equal(archive.outOfBoundsRecords.length, 9);
  assert.equal(archive.scatter.placementStatus.collisionApplied, false);
  assert.equal(archive.scatter.placementStatus.elevationAuthoritative, false);
  assert.equal(archive.scatter.placementStatus.terrainAnchoringRecommended, true);
  assert.equal(archive.scatter.placementStatus.rotationAuthoritative, true);
  assert.equal(archive.scatter.summary.rotationBranchDecodedRecordCount, 6136);
  assert.equal(archive.scatter.summary.rotationBranchUnresolvedRecordCount, 0);
  assert.equal(archive.type6Noconvert.recordCount, 10);
  assert.equal(archive.type6Noconvert.renderable, false);
  assert.equal(archive.type6Noconvert.records.length, 10);
  assert.equal(archive.type10ColorEffects.renderable, false);
  assert.equal(archive.type10ColorEffects.recordCount, 636);
  assert.equal(archive.type10ColorEffects.records.length, 636);

  const tobjects = getTobjectsArchiveMetadata();
  for (const pkg of archive.packages) {
    const sourcePackage = tobjects.packages.find(
      (candidate) => candidate.key === pkg.key,
    );
    assert.ok(sourcePackage, pkg.key);
    assert.equal(pkg.path, sourcePackage.path);
    assert.equal(pkg.bytes, sourcePackage.bytes);
    assert.equal(pkg.sha256, sourcePackage.sha256);
    assert.equal(pkg.entryCount, sourcePackage.entryCount);
  }

  const assetIds = new Set(archive.assets.map((asset) => asset.id));
  assert.equal(assetIds.size, archive.assets.length);
  for (const zone of Object.values(archive.layoutsByZone)) {
    for (const record of zone.records) {
      assert.ok(assetIds.has(record.assetId), record.assetId);
      assert.equal(record.inModernBounds, true);
      assert.equal(record.status, 'IN_MODERN_BOUNDS');
      assert.equal(record.components.length, record.group?.componentCount ?? 0);
    }
  }
  const tent02 = archive.assets.find((asset) => asset.id === 'group-el-tent02');
  assert.equal(tent02.summary.sourceComponents, 23);
  assert.equal(tent02.summary.renderedComponents, 23);
  assert.equal(tent02.summary.failedComponents, 0);
  assert.deepEqual(tent02.source.failedComponents, []);
  assert.equal(
    tent02.source.components.find((component) => (
      component.entryName === '/ge_partizan02.NIF'
    )).outputPrimitiveCount,
    2,
  );

  assert.deepEqual(archive.failures.meshFailures, []);
  assert.deepEqual(archive.failures.scatterMeshFailures, []);
  const scatterFailureIds = new Set(
    archive.failures.scatterMeshFailures.map((failure) => failure.assetId),
  );
  let scatterRecordCount = 0;
  let scatterFailedRecordCount = 0;
  for (const zone of Object.values(archive.scatter.layoutsByZone)) {
    for (const record of zone.records) {
      scatterRecordCount += 1;
      if (scatterFailureIds.has(record.assetId)) {
        scatterFailedRecordCount += 1;
      } else {
        assert.ok(assetIds.has(record.assetId), record.assetId);
      }
      assert.equal(record.rotationBranchStatus, 'decoded');
      assert.equal(record.flagsLowByte, record.flags & 0xff);
      assert.equal(record.flagsHighBitSet, (record.flags & 0x8000) !== 0);
      assert.equal(record.placementStatus.collisionApplied, false);
      assert.equal(record.placementStatus.elevationAuthoritative, false);
    }
  }
  assert.equal(scatterRecordCount, 6126);
  assert.equal(scatterFailedRecordCount, 0);
  assert.equal(scatterRecordCount - scatterFailedRecordCount, 6126);

  const deepTower = archive.assets.find(
    (asset) => asset.id === 'building-ge-tru-ston05',
  );
  assert.deepEqual(deepTower.summary.skippedVisibilityReasons, {
    'ni-av-object-app-culled': 3,
    'collision-branch-name': 0,
  });
  assert.equal(deepTower.summary.materialColoredShapes, 0);
  assert.equal(deepTower.summary.skippedUntexturedShapes, 0);

  const misspelledCollision = archive.assets.find(
    (asset) => asset.id === 'building-ge-1buil-l01',
  );
  assert.deepEqual(misspelledCollision.summary.skippedVisibilityReasons, {
    'ni-av-object-app-culled': 166,
    'collision-branch-name': 15,
  });
  assert.equal(misspelledCollision.summary.outputShapes, 14);

  const bridge = archive.assets.find(
    (asset) => asset.id === 'building-ge-bridge05',
  );
  assert.deepEqual(bridge.summary.skippedVisibilityReasons, {
    'ni-av-object-app-culled': 90,
    'collision-branch-name': 0,
  });
  assert.equal(bridge.summary.outputShapes, 6);
  assert.match(archive.evidence.collisionCandidatePolicy, /m_bAppCulled/);
  assert.match(archive.evidence.collisionCandidatePolicy, /m_ePropagate/);
  assert.match(archive.limitations.join('\n'), /m_ePropagate/);

  const fire = archive.assets.find(
    (asset) => asset.id === 'object-ge-fire02',
  );
  assert.equal(fire.role, 'model');
  assert.equal(fire.summary.outputShapes, 4);
  assert.equal(fire.summary.texturedShapes, 3);
  assert.equal(fire.summary.materialColoredShapes, 1);
  assert.equal(fire.summary.triangleCount, 358);
  assert.equal(fire.summary.skippedVisibilityShapes, 0);

  for (const [assetId, materialShapes] of [
    ['building-es-smithy', 1],
    ['special-el-dg-enter', 4],
    ['special-es-dggate01', 2],
    ['special-fes-castle', 8],
    ['group-el-toch', 1],
    ['group-es-smithy', 1],
  ]) {
    const restored = archive.assets.find((asset) => asset.id === assetId);
    assert.ok(restored, assetId);
    assert.equal(
      restored.summary.materialColoredShapes,
      materialShapes,
      assetId,
    );
  }

  for (const recoveredId of [
    'building-es-titan-bottom',
    'object-el-chair-a',
    'object-el-desk',
    'object-ge-basket01',
    'special-ge-fence01',
    'special-ge-fence02',
  ]) {
    const recovered = archive.assets.find((asset) => asset.id === recoveredId);
    assert.ok(recovered, recoveredId);
    assert.ok(recovered.summary.outputShapes > 0, recoveredId);
  }
  for (const [assetId, outputShapes] of [
    ['object-es-cart01-c', 2],
    ['object-es-cart02-w2', 4],
    ['object-ge-helm01', 1],
    ['object-ge-helm02', 1],
    ['object-ge-helm03', 1],
    ['object-ge-partizan02', 2],
    ['object-ge-runestone1', 1],
    ['object-ge-runestone2', 1],
    ['object-ge-runestone3', 1],
    ['object-ge-runestone4', 1],
    ['object-ge-runestone5', 1],
    ['object-ge-runestone6', 1],
    ['object-ge-shoulder01', 1],
    ['object-ge-shoulder02', 1],
    ['object-ge-shoulder03', 1],
    ['object-ge-tent01', 12],
    ['object-ge-well01', 2],
    ['special-es-milestone', 3],
  ]) {
    const recovered = archive.assets.find((asset) => asset.id === assetId);
    assert.ok(recovered, assetId);
    assert.equal(recovered.summary.outputShapes, outputShapes, assetId);
    assert.equal(recovered.summary.failedComponents, 0, assetId);
    assert.ok(recovered.summary.triangleCount > 0, assetId);
  }

  assert.deepEqual(
    textureIdFromSourceFile('TObjects/es_cart01(C)_00.dds'),
    {
      normalizedFileName: 'TObjects/es_cart01(C)_00.dds',
      baseName: 'es_cart01(C)_00.dds',
      sourcePngFileName: 'es_cart01(c)_00.png',
      sourceTextureId: 'es_cart01(C)_00',
      textureId: 'es_cart01-C_00',
      pngFileName: 'es_cart01-C_00.png',
      safePngFileName: 'es_cart01-C_00.png',
      aliasApplied: true,
      aliasStatus: 'sanitized-alias',
    },
  );
  const aliasRegistry = new Map();
  assert.equal(
    claimEnvironmentTextureOutputAlias(
      aliasRegistry,
      'Es_Cart01-C_00.PNG',
      'es_cart01(c)_00.png',
    ),
    'es_cart01-c_00.png',
  );
  assert.equal(
    claimEnvironmentTextureOutputAlias(
      aliasRegistry,
      'es_cart01-c_00.png',
      'ES_CART01(C)_00.PNG',
    ),
    'es_cart01-c_00.png',
  );
  assert.throws(
    () => claimEnvironmentTextureOutputAlias(
      aliasRegistry,
      'es_cart01-c_00.png',
      'es_cart01-c_00.png',
    ),
    (error) => error.code === 'ENVIRONMENT_TEXTURE_ALIAS_COLLISION',
  );
  assert.throws(
    () => claimEnvironmentTextureOutputAlias(
      new Map(),
      'es_cart01(c)_00.png',
      'es_cart01(c)_00.png',
    ),
    /输出文件名无效/,
  );
  assert.throws(
    () => claimEnvironmentTextureOutputAlias([], 'safe.png', 'source.png'),
    /必须是 Map/,
  );
  const aliasTextures = archive.textures
    .filter((texture) => (
      texture.sourceFileName === 'es_cart01(c)_00.png'
      || texture.sourceFileName === 'es_cart01(c)_01.png'
      || texture.sourceFileName === 'es_cart02(w2)_00.png'
      || texture.sourceFileName === 'es_cart02(w2)_01.png'
    ))
    .sort((left, right) => left.fileName.localeCompare(right.fileName));
  assert.deepEqual(
    aliasTextures.map((texture) => [
      texture.fileName,
      texture.sourceFileName,
      texture.sourceNifFileName,
      texture.aliasApplied,
      texture.aliasStatus,
      texture.sourcePackage,
    ]),
    [
      ['es_cart01-c_00.png', 'es_cart01(c)_00.png', 'es_cart01(C)_00.dds', true, 'sanitized-alias', 'objectsPng'],
      ['es_cart01-c_01.png', 'es_cart01(c)_01.png', 'es_cart01(C)_01.dds', true, 'sanitized-alias', 'objectsPng'],
      ['es_cart02-w2_00.png', 'es_cart02(w2)_00.png', 'es_cart02(W2)_00.dds', true, 'sanitized-alias', 'objectsPng'],
      ['es_cart02-w2_01.png', 'es_cart02(w2)_01.png', 'es_cart02(W2)_01.dds', true, 'sanitized-alias', 'objectsPng'],
    ],
  );
  assert.equal(getEnvironmentTexture('es_cart01(c)_00.png'), null);
  assert.equal(
    getEnvironmentTexture('es_cart01-c_00.png').sourceFileName,
    'es_cart01(c)_00.png',
  );

  const textureNames = new Set(archive.textures.map((texture) => texture.fileName));
  assert.equal(textureNames.size, archive.summary.textures);
  for (const texture of archive.textures) {
    assert.match(texture.fileName, /^[a-z0-9][a-z0-9_.-]*\.png$/);
    assert.ok(texture.url.startsWith('/api/environment-assets/textures/'));
    const filePath = path.join(projectRoot, texture.path);
    const bytes = fs.readFileSync(filePath);
    assert.equal(bytes.length, texture.bytes);
    assert.equal(sha256(bytes), texture.sha256);
    assert.deepEqual(bytes.subarray(0, 8), PNG_SIGNATURE);
  }
  assert.deepEqual(
    fs.readdirSync(
      path.join(projectRoot, 'imports', 'gayax-environment-assets', 'textures'),
    ).sort(),
    archive.textures.map((texture) => texture.fileName).sort(),
  );

  const basketObject = archive.assets.find(
    (asset) => asset.id === 'object-ge-basket01',
  );
  const basketSpecial = archive.assets.find(
    (asset) => asset.id === 'special-ge-basket01',
  );
  assert.equal(basketObject.textures[0].fileName, 'ge_basket01_00.png');
  assert.equal(
    basketSpecial.textures[0].fileName,
    'specialspng__ge_basket01_00.png',
  );
  assert.equal(
    basketSpecial.textures[0].aliasStatus,
    'package-collision-alias',
  );
  assert.notEqual(
    basketObject.textures[0].sha256,
    basketSpecial.textures[0].sha256,
  );
  assert.equal(
    getEnvironmentTexture('specialspng__ge_basket01_00.png').sourcePackage,
    'specialsPng',
  );
  assert.equal(getEnvironmentTexture('ge_basket01_00.png').sourcePackage, 'objectsPng');
  assert.equal(getEnvironmentTexture('../ge_basket01_00.png'), null);
  assert.equal(getEnvironmentTexture('missing.png'), null);

  let totalVertices = 0;
  let totalTriangles = 0;
  let totalPrimitives = 0;
  let totalParticlePrimitives = 0;
  const particleAssetIds = [];
  for (const asset of archive.assets) {
    assert.equal(asset.meshUrl, `/api/environment-assets/meshes/${asset.id}.json`);
    const meshPath = path.join(projectRoot, asset.meshPath);
    const meshBytes = fs.readFileSync(meshPath);
    assert.equal(meshBytes.length, asset.meshBytes);
    assert.equal(sha256(meshBytes), asset.meshSha256);
    const mesh = getEnvironmentMeshPackage(asset.id);
    assert.deepEqual(mesh, readJson(meshPath));
    assert.equal(mesh.category, 'environment');
    assert.equal(mesh.packageFormat, ENVIRONMENT_MESH_PACKAGE_FORMAT);
    assert.equal(mesh.recommendedScale, ENVIRONMENT_WORLD_SCALE);
    assert.equal(mesh.placementStatus.collisionApplied, false);
    assert.equal(mesh.coordinateSystem.clientUnitsPerWorldUnit, 20);
    assert.equal(mesh.coordinateSystem.worldScale, 0.05);
    const particlePrimitives = mesh.lods[0].primitives.filter(
      (primitive) => primitive.particleSnapshot,
    );
    if (particlePrimitives.length > 0) {
      particleAssetIds.push(asset.id);
      totalParticlePrimitives += particlePrimitives.length;
    }
    const decoded = decodeCharacterModelPackage(mesh);
    for (const primitive of decoded.lods[0].primitives) {
      const valid = validatePrimitiveGeometry(primitive, primitive.geometry);
      assert.equal(valid.vertexCount, primitive.vertexCount);
      assert.equal(valid.triangleCount, primitive.triangleCount);
      totalVertices += valid.vertexCount;
      totalTriangles += valid.triangleCount;
      totalPrimitives += 1;
      if (primitive.materialOnly) {
        assert.equal(primitive.texture, null);
        assert.ok(Array.isArray(primitive.material.diffuse));
        assert.equal(primitive.material.diffuse.length, 3);
      } else {
        assert.ok(textureNames.has(primitive.texture.fileName));
        assert.equal(
          primitive.texture.id,
          primitive.texture.fileName.replace(/\.png$/i, ''),
        );
      }
    }
    for (const texture of asset.textures) {
      assert.ok(textureNames.has(texture.fileName));
    }
    const normalization = mesh.coordinateSystem.normalization;
    assert.ok(
      ['preserve-origin', 'preserve-xz-bottom-y'].includes(
        normalization.policy,
      ),
      asset.id,
    );
    if (normalization.policy === 'preserve-origin') {
      assert.deepEqual(normalization.translation, [0, 0, 0], asset.id);
      assert.deepEqual(mesh.bounds, mesh.sourceBounds, asset.id);
    } else {
      assert.deepEqual(
        normalization.translation,
        [0, -mesh.sourceBounds.min[1], 0].map((value) => (
          Object.is(value, -0) ? 0 : value
        )),
        asset.id,
      );
      assert.equal(mesh.bounds.min[1], 0, asset.id);
    }
  }
  assert.equal(totalVertices, archive.summary.vertices);
  assert.equal(totalTriangles, archive.summary.triangles);
  assert.equal(totalPrimitives, archive.summary.outputShapes);
  assert.equal(particleAssetIds.length, 28);
  assert.equal(totalParticlePrimitives, 81);
  assert.equal(particleAssetIds.includes('object-ge-smoke'), true);

  const house = getEnvironmentMeshPackage('group-el-house01');
  assert.equal(house.source.kind, 'building-group');
  assert.equal(house.summary.sourceComponents, 26);
  assert.equal(house.summary.renderedComponents, 26);
  assert.deepEqual(house.coordinateSystem.normalization, {
    policy: 'preserve-origin',
    translation: [0, 0, 0],
  });
  assert.equal(house.bounds.min[1], -364.582);
  const houseComponentIndices = new Set(
    house.lods[0].primitives.map((primitive) => primitive.componentIndex),
  );
  assert.equal(house.lods[0].primitives[0].componentIndex, 0);
  assert.equal(houseComponentIndices.has(1), true);
  assert.equal(getEnvironmentMeshPackage('../group-el-house01'), null);
  assert.equal(getEnvironmentMeshPackage('group-missing'), null);
  assert.equal(getEnvironmentZoneLayout('199').zoneId, 199);
  assert.equal(getEnvironmentZoneLayout('410').sourceZoneIds[0], 410);
  assert.equal(getEnvironmentZoneLayout('120'), null);
  assert.equal(getEnvironmentZoneLayout('../199'), null);
  const scatterLayout199 = getScatterZoneLayout('199');
  const scatterScene199 = getScatterSceneLayout('199');
  assert.equal(scatterLayout199.mappedRecordCount, 2561);
  assert.equal(scatterLayout199.unresolvedRecordCount, 8);
  assert.equal(scatterScene199.records.length, 2561);
  assert.equal(scatterScene199.unresolvedRecords.length, 8);
  assert.equal(scatterScene199.summary.failedMeshAssetCount, 0);
  assert.equal(scatterScene199.summary.failedMeshInstanceCount, 0);
  assert.equal(scatterScene199.summary.drawableInstanceCount, 2561);
  assert.deepEqual(scatterScene199.failedAssetIds, []);
  assert.deepEqual(
    scatterScene199.failedAssetIds,
    [...scatterScene199.failedAssetIds].sort(),
  );
  assert.equal(
    scatterScene199.failedAssetIds.every((assetId) => (
      scatterScene199.records.some((record) => record.assetId === assetId)
    )),
    true,
  );
  assert.equal(scatterScene199.placementStatus.collisionApplied, false);
  assert.equal(scatterScene199.placementStatus.elevationAuthoritative, false);
  assert.equal(scatterScene199.placementStatus.rotationAuthoritative, true);
  assert.equal(scatterScene199.summary.rotationBranchDecodedCount, 2569);
  assert.equal(scatterScene199.summary.rotationBranchUnresolvedCount, 0);
  assert.equal(
    scatterScene199.records.every(
      (record) => (
        record.rotationBranchStatus === 'decoded'
        && record.status === 'IN_MODERN_BOUNDS'
        && record.referenceStatus === 'resolved'
        && (record.kind === 'scatter-object' || record.kind === 'scatter-special')
      ),
    ),
    true,
  );
  assert.equal(getScatterZoneLayout('120'), null);
  assert.equal(getScatterSceneLayout('../199'), null);
  assert.deepEqual(layout.models.length, archive.summary.referencedUniqueModels);
});

test('环境资源 API 按白名单提供 manifest、分区布局、真实网格与 PNG', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const manifestResponse = await rawRequest(
      baseUrl,
      '/api/environment-assets/manifest',
    );
    assert.equal(manifestResponse.status, 200);
    assert.equal(
      manifestResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      manifestResponse.headers.get('cache-control'),
      'public, max-age=300',
    );
    const manifestBytes = Buffer.from(await manifestResponse.arrayBuffer());
    assert.equal(
      Number(manifestResponse.headers.get('content-length')),
      manifestBytes.length,
    );
    const manifest = JSON.parse(manifestBytes.toString('utf8'));
    assert.equal(manifest.status, 'ready');
    assert.equal(manifest.summary.assets, 626);
    assert.equal(manifest.summary.scatterMappedRecords, 6126);
    assert.equal(manifest.summary.scatterOutOfBoundsRecords, 2);
    assert.equal(manifest.summary.scatterUnresolvedReferences, 8);
    assert.equal(manifest.summary.scatterDrawableInstances, 6126);
    assert.equal(manifest.summary.type6NoconvertRecords, 10);
    assert.equal(manifest.summary.type10ColorEffectRecords, 636);
    assert.equal(manifest.summary.modernBuildingRecordsInBounds, 1098);
    assert.equal(manifest.layoutsByZone['199'].directBuildingCount, 298);
    assert.equal(manifest.outOfBoundsRecords.length, 9);
    assert.equal(manifest.scatter.summary.mappedRecordCount, 6126);
    assert.equal(manifest.scatter.placementStatus.collisionApplied, false);
    assert.equal(manifest.scatter.placementStatus.elevationAuthoritative, false);
    assert.equal(manifest.type6Noconvert.recordCount, 10);
    assert.equal(manifest.type6Noconvert.renderable, false);
    assert.equal(manifest.type6Noconvert.visibleGateGenerated, false);
    assert.equal(manifest.type10ColorEffects.renderable, false);
    assert.equal(manifest.type10ColorEffects.modelBound, false);
    assert.equal(manifest.type10ColorEffects.meshGap, false);
    assert.equal(manifest.type10ColorEffects.recordCount, 636);
    assert.equal(manifest.placementStatus.originalLayoutRecovered, true);
    assert.equal(manifest.layoutsByZone['199'].records, undefined);
    assert.equal(
      manifest.scatter.layoutsByZone['199'].records,
      undefined,
    );
    assert.equal(
      manifest.vegetation.layoutsByZone['199'].records,
      undefined,
    );
    assert.equal(manifest.layoutsByZone['199'].directBuildingCount, 298);
    assert.equal(manifest.scatter.layoutsByZone['199'].mappedRecordCount, 2561);
    assert.equal(manifest.vegetation.summary.renderedInstanceCount, 5649);
    const cachedResponse = environmentAssetManifestResponse();
    assert.equal(cachedResponse.bytes, manifestBytes.length);
    assert.equal(cachedResponse.body.equals(manifestBytes), true);
    assert.equal(
      environmentAssetManifestSummary().layoutsByZone['199'].records,
      undefined,
    );

    const manifestHead = await rawRequest(
      baseUrl,
      '/api/environment-assets/manifest',
      'HEAD',
    );
    assert.equal(manifestHead.status, 200);
    assert.equal(
      Number(manifestHead.headers.get('content-length')),
      manifestBytes.length,
    );
    assert.equal((await manifestHead.arrayBuffer()).byteLength, 0);

    const layoutResponse = await fetch(
      `${baseUrl}/api/environment-assets/layouts/199.json`,
    );
    assert.equal(layoutResponse.status, 200);
    const layout = await layoutResponse.json();
    assert.equal(layout.zoneId, 199);
    assert.equal(layout.sourceZoneIds.length, 5);
    assert.equal(layout.directBuildingCount, 298);
    assert.equal(layout.records.some((record) => record.assetId === 'building-ge-tru-ston02'), true);

    const scatterLayoutResponse = await fetch(
      `${baseUrl}/api/environment-assets/scatter-layouts/199.json`,
    );
    assert.equal(scatterLayoutResponse.status, 200);
    assert.equal(
      scatterLayoutResponse.headers.get('cache-control'),
      'public, max-age=300',
    );
    const scatterLayout = await scatterLayoutResponse.json();
    assert.equal(scatterLayout.zoneId, 199);
    assert.equal(scatterLayout.mappedRecordCount, 2561);
    assert.equal(scatterLayout.unresolvedRecordCount, 8);
    assert.equal(scatterLayout.records.length, 2561);
    assert.equal(
      scatterLayout.records.some(
        (record) => (
          record.assetId === 'object-ge-rod02'
          && record.flags === 3
          && record.rotationBranchStatus === 'decoded'
          && record.rotationBranch.axis === 'client-x'
          && record.rotationBranch.quarterTurns === 3
        ),
      ),
      true,
    );

    const scatterHead = await fetch(
      `${baseUrl}/api/environment-assets/scatter-layouts/399.json`,
      { method: 'HEAD' },
    );
    assert.equal(scatterHead.status, 200);
    assert.equal((await scatterHead.arrayBuffer()).byteLength, 0);

    const scatter399 = await (
      await fetch(`${baseUrl}/api/environment-assets/scatter-layouts/399.json`)
    ).json();
    assert.equal(scatter399.mappedRecordCount, 539);
    assert.equal(scatter399.outOfBoundsRecordCount, 2);
    assert.deepEqual(
      scatter399.outOfBoundsRecords.map((record) => [
        record.recordIndex,
        record.id,
        record.status,
      ]),
      [
        [228, 83, 'OUT_OF_MODERN_BOUNDS'],
        [229, 83, 'OUT_OF_MODERN_BOUNDS'],
      ],
    );

    const meshResponse = await fetch(
      `${baseUrl}/api/environment-assets/meshes/group-el-house01.json`,
    );
    assert.equal(meshResponse.status, 200);
    assert.equal(
      meshResponse.headers.get('content-type'),
      'application/json; charset=utf-8',
    );
    assert.equal(
      meshResponse.headers.get('cache-control'),
      'public, max-age=3600',
    );
    const meshBytes = Buffer.from(await meshResponse.arrayBuffer());
    assert.equal(Number(meshResponse.headers.get('content-length')), meshBytes.length);
    const mesh = JSON.parse(meshBytes.toString('utf8'));
    assert.equal(mesh.id, 'group-el-house01');
    assert.equal(mesh.category, 'environment');
    assert.equal(mesh.packageFormat, ENVIRONMENT_MESH_PACKAGE_FORMAT);
    assert.equal(decodeCharacterModelPackage(mesh).lods[0].primitives.length, 59);

    const meshHead = await fetch(
      `${baseUrl}/api/environment-assets/meshes/group-el-house01.json`,
      { method: 'HEAD' },
    );
    assert.equal(meshHead.status, 200);
    assert.equal(Number(meshHead.headers.get('content-length')), meshBytes.length);
    assert.equal((await meshHead.arrayBuffer()).byteLength, 0);

    for (const textureName of [
      'es_bottle01_00.png',
      'es_cart01-c_00.png',
      'specialspng__ge_basket01_00.png',
    ]) {
      const textureResponse = await fetch(
        `${baseUrl}/api/environment-assets/textures/${textureName}`,
      );
      assert.equal(textureResponse.status, 200, textureName);
      assert.equal(textureResponse.headers.get('content-type'), 'image/png');
      assert.equal(
        textureResponse.headers.get('cache-control'),
        'public, max-age=3600',
      );
      const bytes = Buffer.from(await textureResponse.arrayBuffer());
      assert.equal(Number(textureResponse.headers.get('content-length')), bytes.length);
      assert.deepEqual(bytes.subarray(0, 8), PNG_SIGNATURE);
      const head = await fetch(
        `${baseUrl}/api/environment-assets/textures/${textureName}`,
        { method: 'HEAD' },
      );
      assert.equal(head.status, 200);
      assert.equal(Number(head.headers.get('content-length')), bytes.length);
      assert.equal((await head.arrayBuffer()).byteLength, 0);
    }
    const rawAliasName = await fetch(
      `${baseUrl}/api/environment-assets/textures/es_cart01(c)_00.png`,
    );
    assert.equal(rawAliasName.status, 404);
    assert.equal(
      (await rawAliasName.json()).error.code,
      'NOT_FOUND',
    );

    const missingMesh = await fetch(
      `${baseUrl}/api/environment-assets/meshes/group-missing.json`,
    );
    assert.equal(missingMesh.status, 404);
    assert.equal(
      (await missingMesh.json()).error.code,
      'ENVIRONMENT_MESH_NOT_FOUND',
    );
    const missingLayout = await fetch(
      `${baseUrl}/api/environment-assets/layouts/120.json`,
    );
    assert.equal(missingLayout.status, 404);
    assert.equal(
      (await missingLayout.json()).error.code,
      'ENVIRONMENT_LAYOUT_NOT_FOUND',
    );
    const missingScatterLayout = await fetch(
      `${baseUrl}/api/environment-assets/scatter-layouts/120.json`,
    );
    assert.equal(missingScatterLayout.status, 404);
    assert.equal(
      (await missingScatterLayout.json()).error.code,
      'SCATTER_LAYOUT_NOT_FOUND',
    );
    const missingTexture = await fetch(
      `${baseUrl}/api/environment-assets/textures/missing.png`,
    );
    assert.equal(missingTexture.status, 404);
    assert.equal(
      (await missingTexture.json()).error.code,
      'ENVIRONMENT_TEXTURE_NOT_FOUND',
    );
    const traversal = await rawRequest(
      baseUrl,
      '/api/environment-assets/textures/..%2F..%2Fpackage.json',
    );
    assert.equal(traversal.status, 404);
  } finally {
    await app.close();
  }
});

test('六区 world.scatterScene 独立暴露散布布局、失败边界与未决记录', () => {
  const expected = {
    199: [2561, 2385, 176, 2561],
    299: [2198, 1556, 642, 2198],
    399: [539, 380, 159, 539],
    410: [13, 6, 7, 13],
    499: [499, 416, 83, 499],
    599: [316, 308, 8, 316],
  };
  for (const [zoneId, [instances, objects, specials, drawable]] of Object.entries(
    expected,
  )) {
    const world = WORLDS.get(zoneId);
    const scene = world.scatterScene;
    assert.ok(scene, zoneId);
    assert.equal(scene.sceneKind, 'scatter');
    assert.equal(scene.zoneId, Number(zoneId));
    assert.equal(scene.records.length, instances);
    assert.equal(scene.summary.objectInstanceCount, objects);
    assert.equal(scene.summary.specialInstanceCount, specials);
    assert.equal(scene.summary.drawableInstanceCount, drawable);
    assert.equal(scene.placementStatus.collisionApplied, false);
    assert.equal(
      scene.placementStatus.elevationAuthoritative,
      zoneId === '299',
    );
    assert.equal(scene.placementStatus.rotationAuthoritative, true);
    assert.equal(scene.summary.rotationBranchUnresolvedCount, 0);
    assert.equal(
      scene.records.every(
        (record) => record.rotationBranchStatus === 'decoded',
      ),
      true,
    );
    assert.equal(publicWorld(world).scatterScene, scene);
    assert.equal(publicWorld(world).scatterSceneCount, 1);
    assert.equal(worldSummary(world).scatterScene.summary.instanceCount, instances);
  }
  assert.equal(WORLDS.get('199').scatterScene.unresolvedRecords.length, 8);
  assert.equal(WORLDS.get('399').scatterScene.outOfBoundsRecords.length, 2);
});

test('环境导入器在空输出目录中保持字节级确定性', () => {
  const outputRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'gayax-environment-import-'),
  );
  const resolvedOutputRoot = path.resolve(outputRoot);
  try {
    const imported = importEnvironment({ outputProjectRoot: resolvedOutputRoot });
    assert.equal(imported.manifest.outputSha256, sha256(imported.archiveBytes));
    assert.equal(imported.archiveSha256, imported.manifest.outputSha256);
    assert.equal(
      imported.archiveSha256,
      'a0a872591a4a82356d3b47567c85e36eed8f51493db0c25ae6868cc72b65980b',
    );
    const tempArchive = fs.readFileSync(
      path.join(resolvedOutputRoot, 'imports', 'gayax-environment.json'),
    );
    const tempManifest = fs.readFileSync(
      path.join(resolvedOutputRoot, 'imports', 'gayax-environment.manifest.json'),
    );
    assert.deepEqual(tempArchive, imported.archiveBytes);
    assert.deepEqual(tempManifest, imported.manifestBytes);
    assert.equal(imported.archive.rawNifStateSchema, 1);
    assert.equal(imported.archive.summary.rawNifState.groupAssets.primitiveCount, 2718);
    assert.equal(
      imported.archive.summary.rawNifState.groupAssets.explicitStencilPrimitives,
      58,
    );
    assert.equal(
      imported.archive.summary.rawNifState.groupAssets.missingStencilPrimitives,
      2660,
    );
    assert.deepEqual(
      imported.archive.summary.rawNifState.groupAssets.zBufferFlags,
      { 1: 25, 3: 2693 },
    );
    assert.deepEqual(
      imported.archive.summary.rawNifState.groupAssets.zBufferFunctions,
      { 3: 2718 },
    );
    assert.equal(getEnvironmentAssetArchive().schema, 1);
    assert.equal(
      fs.readdirSync(
        path.join(
          resolvedOutputRoot,
          'imports',
          'gayax-environment-assets',
          'meshes',
        ),
      ).length,
      626,
    );
    assert.equal(
      fs.readdirSync(
        path.join(
          resolvedOutputRoot,
          'imports',
          'gayax-environment-assets',
          'textures',
        ),
      ).length,
      1269,
    );
  } finally {
    const resolvedTemp = path.resolve(outputRoot);
    const resolvedSystemTemp = path.resolve(os.tmpdir());
    if (resolvedTemp.startsWith(`${resolvedSystemTemp}${path.sep}`)) {
      fs.rmSync(resolvedTemp, { recursive: true, force: true });
    }
  }
});
