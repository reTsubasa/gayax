import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after } from 'node:test';

import {
  RF_W074_OUTPUT_NAMES,
  RF_W074_SCHEMA,
  RF_W074_STATUS,
  RF_W074_STATUS_REASON,
  canonicalJson,
  classifyZoneAuthority,
  createRfW074Manifest,
  createTerrainMapAuthorityMatrix,
  parseIndoorText,
  parseZonesText,
  renderRfW074Report,
  resolveRawLoaderBranch,
  sha256,
  stableJson,
  validateRfW074Manifest,
  validateTerrainMapAuthorityMatrix,
} from '../src/rf-w074-terrain-map-authority-matrix.js';
import {
  verifyRfW074OutputDirectory,
  writeRfW074Artifacts,
} from '../scripts/verify-rf-w074-terrain-map-authority-matrix.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDirectory, '..', '..');
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gayax-rf-w074-'));

after(() => {
  const resolved = path.resolve(temporaryRoot);
  const expectedParent = path.resolve(os.tmpdir());
  if (
    path.dirname(resolved) !== expectedParent
    || !path.basename(resolved).startsWith('gayax-rf-w074-')
  ) {
    throw new Error(`refusing to remove unexpected temp path: ${resolved}`);
  }
  fs.rmSync(resolved, { recursive: true, force: true });
});

const RECOVERY_CLASS = {
  120: 'height-and-tinfo-non-derivable',
  220: 'height-recoverable-tinfo-non-derivable',
  320: 'height-recoverable-tinfo-non-derivable',
  520: 'height-and-tinfo-non-derivable',
};

const DETAIL_REFS = {
  120: ['101', '102'],
  220: ['103', '204'],
  320: [],
  520: [],
};

function selectorFor(zoneId) {
  const type = ['220', '320'].includes(zoneId) ? 3 : 0;
  const runtimeFlags = type === 3 ? 4 : 1;
  return {
    order: 0,
    orderOneBased: 1,
    id: zoneId,
    name: `Zone ${zoneId}`,
    type,
    flags: runtimeFlags === 1 ? 1 : 0,
    runtimeFlags,
    xMin: 1000,
    yMin: 1000,
    width: zoneId === '120' || zoneId === '520' ? 0 : 10,
    height: zoneId === '120' || zoneId === '520' ? 0 : 10,
  };
}

function zoneEvidence(zoneId, overrides = {}) {
  const hasServerHeight = ['220', '320'].includes(zoneId);
  const hasRaw = ['220', '320', '520'].includes(zoneId);
  const hasDetail = ['120', '220', '320'].includes(zoneId);
  return {
    zoneId,
    selectorRecord: selectorFor(zoneId),
    indoor: zoneId === '120' || zoneId === '520'
      ? null
      : {
          zoneId,
          minX: -4000,
          minY: 5500,
          maxX: 1000,
          maxY: 10500,
          gridSize: 641,
        },
    server: {
      height: hasServerHeight
        ? {
            present: true,
            bytes: 821_762,
            sha256: `height-${zoneId}`,
            stats: {
              zeroCells: zoneId === '220' ? 345_345 : 0,
              nonZeroCells: zoneId === '220' ? 65_536 : 410_881,
              maxRaw: zoneId === '220' ? 23_671 : 14_906,
            },
          }
        : {
            present: false,
            bytes: null,
            sha256: null,
            stats: null,
          },
      tinfo: {
        present: false,
        bytes: null,
        sha256: null,
        stats: null,
      },
    },
    client: {
      raw: hasRaw
        ? {
            present: true,
            entryName: `/v${zoneId}.raw`,
            bytes: 821_762,
            sha256: `raw-${zoneId}`,
            stats: {
              zeroCells: 1,
              nonZeroCells: 410_880,
              maxRaw: 10_000,
            },
            coordinateAlignment: 'unverified',
          }
        : {
            present: false,
            entryName: `/v${zoneId}.raw`,
            bytes: null,
            sha256: null,
            stats: null,
          },
      sceneNif: {
        entryName: `/z${zoneId}.NIF`,
        present: true,
        bytes: 1000,
        sha256: `scene-${zoneId}`,
      },
      auxiliaryNif: {
        entryName: `/v${zoneId}.NIF`,
        present: false,
        bytes: null,
        sha256: null,
      },
      tob: {
        entryName: `/z${zoneId}.tob`,
        present: true,
        bytes: 64,
        sha256: `tob-${zoneId}`,
      },
    },
    map: {
      main: {
        pngEntryName: `/base${zoneId}.png`,
        pngPresent: false,
        pngBytes: null,
        ddsEntryName: `/base${zoneId}.dds`,
        ddsPresent: false,
        ddsBytes: null,
      },
      detail: {
        entryName: `/${zoneId}.dds`,
        ddsPresent: hasDetail,
        ddsBytes: hasDetail ? 174_904 : null,
        ddsSha256: hasDetail ? `detail-${zoneId}` : null,
        ownDetailInfoPresent: false,
        oldZoneReferences: DETAIL_REFS[zoneId],
      },
    },
    crossPath: ['220', '320'].includes(zoneId)
      ? {
          comparedNonZero: zoneId === '220' ? 65_536 : 410_881,
          clientSampledNonZero: zoneId === '220' ? 0 : 18_582,
          exact: 0,
          exactRatio: 0,
          within2: 0,
          within2Ratio: 0,
          meanAbsolute: 15_000,
          maxAbsolute: 25_000,
        }
      : null,
    e162: {
      recoveryClass: RECOVERY_CLASS[zoneId],
      terrainAvailable: false,
      mutationAllowed: false,
    },
    w071: {
      status: RF_W074_STATUS,
      blockers: ['server-terrain-missing', 'map-selector-anomaly'],
      terrainAvailable: false,
      mapSourceStatus: 'terrain-fallback',
      activationState: 'no-base-map',
    },
    ...overrides,
  };
}

function evidenceFixture() {
  return {
    zones: ['120', '220', '320', '520'].map((zoneId) => zoneEvidence(zoneId)),
    originalLocator: {
      clientBinary: {
        logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/gayax.bin',
        bytes: 4_337_664,
        sha256: 'binary-sha',
      },
      functions: [
        {
          id: 'FUN_0057A0E0',
          vaRange: '0x0057A0E0..0x0057AC03',
          functionBytes: 2_852,
          functionSha256: 'function-sha',
          branchInterpretation: 'bit1/bit2 truth table',
        },
        {
          id: 'FUN_00587060',
          role: 'runtimeFlags bit1 getter (& 2)',
          source: 'decompile',
        },
        {
          id: 'FUN_00587080',
          role: 'runtimeFlags bit2 getter (& 4)',
          source: 'decompile',
        },
      ],
    },
    inputPins: [
      {
        key: 'binary',
        role: 'client-binary',
        logicalPath: 'gayax.bin',
        bytes: 4_337_664,
        sha256: 'binary-sha',
      },
    ],
    clientPackages: [
      {
        key: 'etc',
        relativePath: 'Resource/Zone/etc.grs',
        logicalPath: 'Gayax辉煌客户端/Gayax辉煌客户端/Resource/Zone/etc.grs',
        root: '/zone/etc',
        bytes: 93_685_772,
        sha256: 'etc-sha',
        entryCount: 66,
      },
    ],
    serverTerrainInventory: {
      logicalPath: 'Red Hat Linux.vmdk:/game/newworld/zoned',
      directoryEntryCount: 469,
      terrainFileCount: 104,
      heightCount: 53,
      tinfoCount: 51,
      heightPresentIds: ['220', '320'],
      tinfoPresentIds: [],
    },
    detailInfoReferenceMatrix: {
      package: 'detailinfo_dds.grs',
      oldZoneEntryCount: 30,
      ownFilesForTargetZones: {
        120: false,
        220: false,
        320: false,
        520: false,
      },
      referencesByTargetId: DETAIL_REFS,
    },
    crossCheck: {
      mapPool: {
        mapPngEntryCount: 30,
        mapDdsEntryCount: 125,
        detailMapEntryCount: 268,
        detailInfoEntryCount: 30,
        targetMainMapEntryCount: 0,
        targetDetailPoolIds: ['120', '220', '320'],
        targetDetailPoolAbsentIds: ['520'],
      },
    },
  };
}

function completeZoneEvidence(zoneId, overrides = {}) {
  const base = zoneEvidence(zoneId, overrides);
  return {
    ...base,
    selectorRecord: {
      ...base.selectorRecord,
      type: 3,
      runtimeFlags: 4,
    },
    server: {
      height: {
        present: true,
        bytes: 821_762,
        sha256: `height-${zoneId}`,
        stats: { zeroCells: 0, nonZeroCells: 410_881, maxRaw: 100 },
      },
      tinfo: {
        present: true,
        bytes: 409_600,
        sha256: `tinfo-${zoneId}`,
        stats: null,
      },
    },
    client: {
      ...base.client,
      raw: {
        ...base.client.raw,
        present: true,
        bytes: 821_762,
        sha256: `raw-${zoneId}`,
        coordinateAlignment: 'verified',
      },
    },
    map: {
      ...base.map,
      main: {
        pngEntryName: `/base${zoneId}.png`,
        pngPresent: true,
        pngBytes: 2048,
        ddsEntryName: `/base${zoneId}.dds`,
        ddsPresent: false,
        ddsBytes: null,
      },
    },
    crossPath: {
      comparedNonZero: 410_881,
      clientSampledNonZero: 410_881,
      exact: 410_881,
      exactRatio: 1,
      within2: 410_881,
      within2Ratio: 1,
    },
  };
}

function makeBundle() {
  const matrix = createTerrainMapAuthorityMatrix(evidenceFixture());
  const reportText = renderRfW074Report(matrix);
  const manifest = createRfW074Manifest(matrix, { reportText });
  return {
    matrix,
    reportText,
    manifest,
    files: {
      'terrain-map-authority-matrix.json': Buffer.from(stableJson(matrix), 'utf8'),
      'report.md': Buffer.from(reportText, 'utf8'),
      'manifest.json': Buffer.from(stableJson(manifest), 'utf8'),
    },
  };
}

test('W074 parses real zones.txt and indoor.txt selector records', () => {
  const zonesBuffer = fs.readFileSync(
    path.join(repoRoot, 'gayax-web', 'imports', 'gayax-client', 'lang', '936', 'zones.txt'),
  );
  const indoorBuffer = fs.readFileSync(
    path.join(repoRoot, 'gayax-web', 'imports', 'gayax-client', 'lang', '936', 'indoor.txt'),
  );
  const zones = parseZonesText(zonesBuffer);
  const indoor = parseIndoorText(indoorBuffer);
  assert.equal(zones.records.length, 49);
  assert.equal(indoor.records.length, 10);
  const byId = new Map(zones.records.map((record) => [record.id, record]));
  for (const zoneId of ['120', '520']) {
    assert.equal(byId.get(zoneId).type, 0);
    assert.equal(byId.get(zoneId).runtimeFlags, 1);
    assert.equal(indoor.records.some((record) => record.zoneId === zoneId), false);
  }
  for (const zoneId of ['220', '320']) {
    assert.equal(byId.get(zoneId).type, 3);
    assert.equal(byId.get(zoneId).runtimeFlags, 4);
    assert.equal(indoor.records.find((record) => record.zoneId === zoneId).gridSize, 641);
  }
});

test('W074 FUN_0057A0E0 raw allocation branch truth table is exact', () => {
  for (const [runtimeFlags, expected] of [
    [1, { direct: true, raw: false }],
    [4, { direct: true, raw: true }],
    [2, { direct: false, raw: false }],
    [6, { direct: false, raw: false }],
  ]) {
    const branch = resolveRawLoaderBranch({
      runtimeFlags,
      rawPresent: true,
    });
    assert.equal(branch.function, 'FUN_0057A0E0');
    assert.equal(branch.entersDirectEntry, expected.direct);
    assert.equal(branch.entersRawAllocationBranch, expected.raw);
  }
  assert.equal(
    resolveRawLoaderBranch({ runtimeFlags: 1, rawPresent: true })
      .consumesClientRawAtKnownDirectEntry,
    false,
  );
  assert.equal(
    resolveRawLoaderBranch({ runtimeFlags: 4, rawPresent: true })
      .consumesClientRawAtKnownDirectEntry,
    true,
  );
});

test('W074 classifies 120 as missing height, tinfo, raw and main map', () => {
  const row = classifyZoneAuthority(zoneEvidence('120'));
  assert.equal(row.status, RF_W074_STATUS);
  assert.equal(row.authorityClosed, false);
  assert.equal(row.terrain.authoritative, false);
  assert.equal(row.terrain.clientRawConsumedByKnownLoaderBranch, false);
  assert.equal(row.map.classification, 'detail-pool-not-zone-main-map');
  assert.deepEqual(row.terrain.blockers, [
    'server-height-missing',
    'server-tinfo-missing',
    'zone-main-map-missing',
    'detail-pool-id-not-main-map',
  ]);
});

test('W074 keeps 220/320 blocked by missing tinfo and zero cross-path match', () => {
  for (const zoneId of ['220', '320']) {
    const row = classifyZoneAuthority(zoneEvidence(zoneId));
    assert.equal(row.status, RF_W074_STATUS);
    assert.equal(row.terrain.serverHeightPresent, true);
    assert.equal(row.terrain.serverTinfoPresent, false);
    assert.equal(row.terrain.clientRawConsumedByKnownLoaderBranch, true);
    assert.equal(row.terrain.crossPath.exactRatio, 0);
    assert.equal(row.terrain.authoritative, false);
    assert.ok(row.terrain.blockers.includes('height-only-not-promotable'));
    assert.ok(row.terrain.blockers.includes('client-raw-cross-path-zero-match'));
  }
});

test('W074 keeps 520 raw unconsumed and blocked', () => {
  const row = classifyZoneAuthority(zoneEvidence('520'));
  assert.equal(row.status, RF_W074_STATUS);
  assert.equal(row.terrain.clientRawPresent, true);
  assert.equal(row.selector.loaderBranch.bit1, false);
  assert.equal(row.selector.loaderBranch.bit2, false);
  assert.equal(row.selector.loaderBranch.entersRawAllocationBranch, false);
  assert.equal(row.terrain.clientRawConsumedByKnownLoaderBranch, false);
  assert.equal(row.map.classification, 'no-zone-main-map');
  assert.ok(
    row.terrain.blockers.includes(
      'client-raw-not-consumed-by-known-direct-entry-branch',
    ),
  );
});

test('W074 only authorizes implementation when every zone closes both authority chains', () => {
  const blocked = createTerrainMapAuthorityMatrix(evidenceFixture());
  assert.equal(blocked.status, RF_W074_STATUS);
  assert.equal(blocked.statusReason, RF_W074_STATUS_REASON);
  assert.equal(blocked.productMutationAuthorized, false);
  assert.equal(blocked.terrainAvailable, false);
  assert.equal(blocked.productChangesApplied, false);
  assert.equal(blocked.summary.authorityClosedCount, 0);
  assert.equal(blocked.summary.terrainAuthoritativeCount, 0);
  assert.equal(blocked.summary.mainMapPresentIds.length, 0);

  const readyEvidence = evidenceFixture();
  readyEvidence.zones = ['120', '220', '320', '520'].map((zoneId) => (
    completeZoneEvidence(zoneId)
  ));
  const ready = createTerrainMapAuthorityMatrix(readyEvidence);
  assert.equal(ready.status, 'READY-FOR-IMPLEMENTATION');
  assert.equal(ready.productMutationAuthorized, true);
  assert.equal(ready.terrainAvailable, true);
  assert.equal(ready.summary.authorityClosedCount, 4);
  assert.equal(ready.summary.mainMapPresentIds.length, 4);
  assert.equal(validateTerrainMapAuthorityMatrix(ready), true);
});

test('W074 rejects status, terrain promotion and detail-map tampering', () => {
  const baseline = createTerrainMapAuthorityMatrix(evidenceFixture());
  const statusTamper = structuredClone(baseline);
  statusTamper.status = 'READY-FOR-IMPLEMENTATION';
  assert.throws(
    () => validateTerrainMapAuthorityMatrix(statusTamper),
    /status 与 zone authority 不一致/,
  );

  const terrainTamper = structuredClone(baseline);
  terrainTamper.zones[1].terrain.authoritative = true;
  terrainTamper.zones[1].terrainAvailable = true;
  assert.throws(
    () => validateTerrainMapAuthorityMatrix(terrainTamper),
    /不得在缺失权威资源时提升地形/,
  );

  const mapTamper = structuredClone(baseline);
  mapTamper.zones[0].map.authoritative = true;
  mapTamper.zones[0].map.classification = 'zone-main-map-present';
  assert.throws(
    () => validateTerrainMapAuthorityMatrix(mapTamper),
    /不得把 detail pool 当作主地图/,
  );

  const branchTamper = structuredClone(baseline);
  branchTamper.zones[3].selector.loaderBranch.entersRawAllocationBranch = true;
  assert.throws(
    () => validateTerrainMapAuthorityMatrix(branchTamper),
    /raw loader 分支真值表错误/,
  );
});

test('W074 serialization, report and manifest are deterministic', () => {
  const left = makeBundle();
  const right = makeBundle();
  assert.equal(stableJson(left.matrix), stableJson(right.matrix));
  assert.equal(left.reportText, right.reportText);
  assert.equal(stableJson(left.manifest), stableJson(right.manifest));
  assert.equal(canonicalJson(left.matrix), canonicalJson(right.matrix));
  assert.equal(left.matrix.schema, RF_W074_SCHEMA);
  assert.match(left.reportText, /status: blocked/u);
  assert.match(left.reportText, /server height=220, 320/u);
  assert.match(left.reportText, /detail pool=120, 220, 320/u);
  assert.doesNotMatch(left.reportText, /undefined|NaN/u);
  assert.equal(validateRfW074Manifest(left.manifest, left.files), true);
});

test('W074 manifest rejects report tampering and missing files', () => {
  const bundle = makeBundle();
  const tampered = { ...bundle.files };
  tampered['report.md'] = Buffer.from(
    `${bundle.reportText}\nTAMPERED\n`,
    'utf8',
  );
  assert.throws(
    () => validateRfW074Manifest(bundle.manifest, tampered),
    /产物指纹不匹配：report.md/,
  );
  const missing = { ...bundle.files };
  delete missing['terrain-map-authority-matrix.json'];
  assert.throws(
    () => validateRfW074Manifest(bundle.manifest, missing),
    /manifest 缺少文件/,
  );
});

test('W074 output writer verifies cleanly and detects report tampering', () => {
  const bundle = makeBundle();
  const cleanDirectory = path.join(temporaryRoot, 'clean');
  const written = writeRfW074Artifacts(cleanDirectory, bundle);
  assert.equal(written.files.length, RF_W074_OUTPUT_NAMES.length);
  const verified = verifyRfW074OutputDirectory(cleanDirectory);
  assert.equal(verified.status, RF_W074_STATUS);
  assert.equal(verified.productChangesApplied, false);
  assert.equal(verified.terrainAvailable, false);
  assert.equal(verified.files.length, RF_W074_OUTPUT_NAMES.length);

  const tamperedDirectory = path.join(temporaryRoot, 'tampered');
  fs.cpSync(cleanDirectory, tamperedDirectory, { recursive: true });
  const reportPath = path.join(tamperedDirectory, 'report.md');
  fs.writeFileSync(reportPath, `${fs.readFileSync(reportPath, 'utf8')}\nTAMPERED\n`);
  assert.throws(
    () => verifyRfW074OutputDirectory(tamperedDirectory),
    /产物指纹不匹配：report.md/,
  );
});

test('W074 rejects malformed manifest identity and missing output files', () => {
  const bundle = makeBundle();
  const badIdentity = structuredClone(bundle.manifest);
  badIdentity.issue = '#000';
  assert.throws(
    () => validateRfW074Manifest(badIdentity, bundle.files),
    /manifest work item 不匹配/,
  );
  const emptyDirectory = path.join(temporaryRoot, 'empty');
  fs.mkdirSync(emptyDirectory, { recursive: true });
  assert.throws(
    () => verifyRfW074OutputDirectory(emptyDirectory),
    /待核验产物缺失/,
  );
  assert.equal(
    sha256(Buffer.from(stableJson(bundle.matrix), 'utf8')),
    bundle.manifest.files[0].sha256,
  );
});
