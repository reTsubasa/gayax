import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  AUDIT_ID,
  AUDIT_SCHEMA,
  renderMarkdown,
} from '../scripts/audit-zone-authority-drift.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(testDirectory, '..');
const repoRoot = path.dirname(projectRoot);
const outputDirectory = path.join(projectRoot, 'output', 'forward-rf-w015-zone-drift');
const jsonPath = path.join(outputDirectory, 'zone-authority-drift.json');
const markdownPath = path.join(outputDirectory, 'zone-authority-drift.md');
const auditScriptPath = path.join(
  projectRoot,
  'scripts',
  'audit-zone-authority-drift.mjs',
);

const jsonBytes = fs.readFileSync(jsonPath);
const markdownBytes = fs.readFileSync(markdownPath);
const persistedReport = JSON.parse(jsonBytes.toString('utf8'));
const persistedMarkdown = markdownBytes.toString('utf8');
const failureMarker = '[RF-W015 EXPECTED FAILURE]';
const frozenArtifacts = Object.freeze({
  auditScript: {
    path: 'gayax-web/scripts/audit-zone-authority-drift.mjs',
    bytes: 115_689,
    sha256: 'a863573b2e8c2da301611f54257accb505b20a67b8a2fc134cbb104615d7246f',
  },
  json: {
    path: 'gayax-web/output/forward-rf-w015-zone-drift/zone-authority-drift.json',
    bytes: 171_826,
    sha256: '96721cbabd165ad1d0212b88da01540bb62bf1c1248c657838039e34066e730f',
  },
  markdown: {
    path: 'gayax-web/output/forward-rf-w015-zone-drift/zone-authority-drift.md',
    bytes: 28_797,
    sha256: '8489130007e1962411431516ebeb763044c8a0683f6156eb5a0d229cebf122a4',
  },
});
const historicalOwnedMutableInputs = Object.freeze({
  'gayax-web/public/world-renderer.js': {
    bytes: 451_253,
    sha256: '42f8e12833a4c333348a3841da36d70060b7d785c50487a39fd72c117d3cdd0c',
  },
  'gayax-web/src/client-map-placement.js': {
    bytes: 6_674,
    sha256: 'e3510f26e087988546dad1f8f05c1658c2e8f432c57f588d1af27022d78c8472',
  },
  'gayax-web/src/client-map.js': {
    bytes: 6_884,
    sha256: '9fd32782f7426c7c34e45153250a4fa26df1bfbd827d36d80f305f9d676e106b',
  },
  'gayax-web/src/reference.js': {
    bytes: 36_660,
    sha256: '78e121d8b3d4b908f5f70a4abbf28962db1062e94a05eb90b3aecad61328c9fe',
  },
  'gayax-web/src/travel-network.js': {
    bytes: 31_867,
    sha256: 'c45becd8a1ed9af33d918536b1d83f9d4018cabc0b08c1b5de684743d9f73a71',
  },
  'gayax-web/src/worlds.js': {
    bytes: 28_869,
    sha256: '2ff88d9a326fbfe38025906e7e8754aac0f767a76a1c47b05d608dd1e8d9f4b7',
  },
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

test('W015 三件冻结产物字节、存储 schema 与历史元数据保持不变', () => {
  const scriptBytes = fs.readFileSync(auditScriptPath);
  assert.equal(scriptBytes.length, frozenArtifacts.auditScript.bytes);
  assert.equal(sha256(scriptBytes), frozenArtifacts.auditScript.sha256);
  assert.equal(jsonBytes.length, frozenArtifacts.json.bytes);
  assert.equal(sha256(jsonBytes), frozenArtifacts.json.sha256);
  assert.equal(markdownBytes.length, frozenArtifacts.markdown.bytes);
  assert.equal(sha256(markdownBytes), frozenArtifacts.markdown.sha256);

  assert.equal(AUDIT_ID, 'RF-W015');
  assert.equal(AUDIT_SCHEMA, 1);
  assert.equal(persistedReport.schemaVersion, 1);
  assert.equal(persistedReport.auditId, 'RF-W015');
  assert.equal(
    persistedReport.title,
    'RF-W015 Zone 双层地区身份、服务端 split 与 Web 组合权威漂移审计',
  );
  assert.equal(
    persistedReport.status,
    'read-only-evidence-and-expected-failure-fixtures',
  );
  assert.deepEqual(persistedReport.metadata, {
    date: '2026-12-18',
    timezone: 'Asia/Shanghai',
    baselineCommit: 'd7cd9cbb24c5b2407d151fe8c04c54264a37b3a8',
    auditedHead: '770f2bc4b493a6ee05581f1f30ce3a4fd852d645',
    productionMappingModified: false,
    scope: [
      '只读原始表、客户端 zones.txt、GRS、ZIP/JSON 归档、PNG/DDS 与 Web 消费端源码',
      '生产映射、共享文档/CSV/README/版本文件、W013/W014/W118/W119 文件均不修改',
    ],
  });
});

test('W015 JSON 与 Markdown 可从冻结报告确定性重渲染', () => {
  assert.equal(
    jsonBytes.toString('utf8'),
    `${JSON.stringify(persistedReport, null, 2)}\n`,
  );
  assert.equal(
    persistedMarkdown,
    `${renderMarkdown(persistedReport)}\n`,
  );
  assert.ok(persistedMarkdown.endsWith('\n'));
  assert.ok(persistedMarkdown.includes('RF-W015-FX01'));
  assert.ok(persistedMarkdown.includes('RF-W015-FX06'));
});

test('W015 输入清单保留 28 份历史指纹，后续轮次独占文件仅作为快照校验', () => {
  assert.equal(persistedReport.inputs.length, 28);
  assert.equal(
    new Set(persistedReport.inputs.map((input) => input.path)).size,
    28,
  );
  for (const input of persistedReport.inputs) {
    assert.ok(input.role, `${input.path} 缺少 role`);
    assert.ok(input.bytes > 0);
    assert.match(input.sha256, /^[a-f0-9]{64}$/);
    const historicalOverride = historicalOwnedMutableInputs[input.path];
    if (historicalOverride) {
      assert.equal(input.bytes, historicalOverride.bytes, input.path);
      assert.equal(input.sha256, historicalOverride.sha256, input.path);
      continue;
    }
    const currentBytes = fs.readFileSync(path.join(repoRoot, input.path));
    assert.equal(input.bytes, currentBytes.length, input.path);
    assert.equal(input.sha256, sha256(currentBytes), input.path);
  }
  assert.deepEqual(
    Object.keys(historicalOwnedMutableInputs).sort(),
    [
      'gayax-web/public/world-renderer.js',
      'gayax-web/src/client-map-placement.js',
      'gayax-web/src/client-map.js',
      'gayax-web/src/reference.js',
      'gayax-web/src/travel-network.js',
      'gayax-web/src/worlds.js',
    ],
  );
});

test('W015 六项漂移门禁与预期失败夹具保持历史 false 快照', () => {
  assert.deepEqual(persistedReport.webModel.checks, {
    regionGraphConsumed: false,
    visual499Includes410: false,
    portalAndCreateLocationFullyConsumed: false,
    twoLayerIdentityAnd420OverlayModeled: false,
    anomalies599And500Modeled: false,
    ddsPngPathAligned: false,
  });
  assert.equal(
    persistedReport.summary.modeledDriftChecksPassed,
    0,
  );
  assert.equal(
    persistedReport.summary.modeledDriftChecksFailed,
    6,
  );
  assert.equal(persistedReport.summary.expectedFailureCount, 6);
  assert.equal(persistedReport.webModel.expectedFailureFixtures.length, 6);
  assert.deepEqual(
    persistedReport.webModel.expectedFailureFixtures.map((fixture) => fixture.id),
    [
      'RF-W015-FX01',
      'RF-W015-FX02',
      'RF-W015-FX03',
      'RF-W015-FX04',
      'RF-W015-FX05',
      'RF-W015-FX06',
    ],
  );
  for (const fixture of persistedReport.webModel.expectedFailureFixtures) {
    assert.equal(fixture.marker, failureMarker);
    assert.ok(persistedMarkdown.includes(fixture.id));
    assert.ok(persistedMarkdown.includes(fixture.condition));
  }

  const fixtures = Object.fromEntries(
    persistedReport.webModel.expectedFailureFixtures.map((fixture) => [
      fixture.id,
      fixture,
    ]),
  );
  assert.deepEqual(fixtures['RF-W015-FX01'].observed, {
    selectedRegionRowsUsedAsTravelEdges: 0,
    webNodes: 17,
  });
  assert.deepEqual(fixtures['RF-W015-FX02'].observed, {
    baseMapLayers: 10,
    environmentBuildingRecords: 163,
    vegetationRecords: 1812,
    scatterRecords: 499,
    detailSourceLayoutCount: 10,
    terrainIncludes410: true,
  });
  assert.deepEqual(fixtures['RF-W015-FX03'].observed, {
    unusedRegionPortals: 36,
    unusedCreateLocations: [2, 4],
  });
  assert.deepEqual(fixtures['RF-W015-FX04'].observed, {
    twoLayerFields: [],
    serverOverlayFields: [],
    overlayUsesActiveZoneId410: true,
  });
  assert.deepEqual(fixtures['RF-W015-FX05'].observed, {
    zone599YShiftExplicit: false,
    zone500TerrainExplicit: false,
    zone500HInBounds: 100,
    zone500HOutsideBounds: 100,
  });
  assert.equal(fixtures['RF-W015-FX06'].observed.aligned, false);
  assert.equal(fixtures['RF-W015-FX06'].observed.rendererAcceptsDds, false);
});

test('W015 历史数值基线与六项残余边界保持冻结', () => {
  assert.deepEqual(persistedReport.zoneInventory.counts, {
    activePlayable: 17,
    legacyRegionInactive: 29,
    serverOnlyMarketOverlay: 1,
    clientNameOnly: 2,
  });
  assert.deepEqual(persistedReport.zoneInventory.activeRegionIntersection, [410]);
  assert.equal(persistedReport.zoningPoints.selectedRegionRowCount, 62);
  assert.equal(persistedReport.zoningPoints.uniqueRegionPairCount, 30);
  assert.equal(persistedReport.zoningPoints.regionComponentCount, 7);
  assert.equal(persistedReport.portalsAndCreateLocations.rawPortalRowCount, 42);
  assert.equal(
    persistedReport.portalsAndCreateLocations.webUnusedRegionPortalRowCount,
    36,
  );
  assert.deepEqual(
    persistedReport.portalsAndCreateLocations.webUnusedCreateLocationIds,
    [2, 4],
  );
  assert.equal(persistedReport.visualCompositionDrift.current.baseMapLayers, 10);
  assert.equal(persistedReport.visualCompositionDrift.with410.baseMapLayers, 11);
  assert.deepEqual(persistedReport.visualCompositionDrift.delta, {
    baseMapLayers: 1,
    baseMapCoveredArea: 25_000_000,
    environmentBuildingRecords: 8,
    vegetationRecords: 9,
    scatterRecords: 13,
    detailSourceLayouts: 1,
    enabledOverlayChunks: 0,
  });
  assert.deepEqual(
    persistedReport.clientProjection.yShift599.declaredRect,
    { xMin: 960, yMin: 1006, width: 20, height: 20 },
  );
  assert.deepEqual(
    persistedReport.clientProjection.yShift599.expectedRect,
    { xMin: 960, yMin: 996, width: 20, height: 20 },
  );
  assert.equal(
    persistedReport.terrainAndNeighborhood.heightAuthority.zone500Grs
      .duplicateAudit.h.aliasYShiftChunks,
    -900,
  );
  assert.equal(persistedReport.mapEncodingAndRuntimePath.runtimePath.aligned, false);
  assert.equal(persistedReport.coarseBlend220GridHistorical.authoritative, false);
  assert.deepEqual(
    persistedReport.residuals.map((entry) => entry.id),
    [
      'RF-W015-R01',
      'RF-W015-R02',
      'RF-W015-R03',
      'RF-W015-R04',
      'RF-W015-R05',
      'RF-W015-R06',
    ],
  );
  assert.deepEqual(
    persistedReport.recommendations.map((entry) => entry.id),
    [
      'RF-W015-A01',
      'RF-W015-A02',
      'RF-W015-A03',
      'RF-W015-A04',
      'RF-W015-A05',
      'RF-W015-A06',
      'RF-W015-A07',
      'RF-W015-A08',
      'RF-W015-A09',
    ],
  );
  assert.equal(persistedReport.findings.length, 9);
});
