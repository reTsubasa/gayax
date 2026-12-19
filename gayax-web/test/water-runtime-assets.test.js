import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_LOADER_FAMILIES,
  WATER_NIF_IDS,
  WATER_RUNTIME_API_PREFIX,
  WATER_RUNTIME_ASSETS_SCHEMA,
  WATER_RUNTIME_CENSUS_AUTHORITY,
  WATER_RUNTIME_DDS_FILE_NAMES,
  WATER_RUNTIME_METHODS,
  WATER_RUNTIME_MODERN_ZONE_IDS,
  WATER_RUNTIME_PACKAGE_IDENTITIES,
  WATER_RUNTIME_PNG_FILE_NAMES,
  WATER_RUNTIME_RESIDUALS,
  WATER_RUNTIME_ROUTES,
  WATER_RUNTIME_RUNTIME_BLOCKERS,
  WATER_RUNTIME_ZONE_FAMILIES,
  WATER_TEXTURE_NAMES,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
  WaterRuntimeAssetError,
  assertAuthoritativeWaterCensus,
  buildWaterRuntimeManifest,
  classifyWaterCensusCandidate,
  convertNifToWebgl,
  createWaterRuntimeAssetCatalog,
  createWaterRuntimeAssetsAdapter,
  resolveWaterRuntimeRequest,
} from '../src/water-runtime-assets.js';
import {
  getWaterAssetManifest,
  getWaterNif,
  getWaterScene,
  getWaterSourceDds,
  getWaterSourcePng,
  getWaterTexture,
} from '../src/water-assets.js';

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(webRoot, '..');
const metadata = getWaterAssetManifest();
const catalog = createWaterRuntimeAssetCatalog({ metadata });
const adapter = createWaterRuntimeAssetsAdapter({ metadata, catalog });

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function responseJson(response) {
  assert.ok(Buffer.isBuffer(response.body));
  return JSON.parse(response.body.toString('utf8'));
}

test('只读目录固定 27 NIF、38 PNG、38 DDS、五 family 与确定性输出', () => {
  assert.equal(WATER_RUNTIME_ASSETS_SCHEMA, 'gayax-rf-w025-water-runtime-assets-v1');
  assert.equal(catalog.schema, WATER_RUNTIME_ASSETS_SCHEMA);
  assert.equal(catalog.status, 'ready');
  assert.equal(WATER_NIF_IDS.length, 27);
  assert.equal(WATER_TEXTURE_NAMES.length, 38);
  assert.equal(WATER_RUNTIME_PNG_FILE_NAMES.length, 38);
  assert.equal(WATER_RUNTIME_DDS_FILE_NAMES.length, 38);
  assert.deepEqual(catalog.whitelist.nifIds, WATER_NIF_IDS);
  assert.deepEqual(catalog.whitelist.pngFileNames, WATER_RUNTIME_PNG_FILE_NAMES);
  assert.deepEqual(catalog.whitelist.ddsFileNames, WATER_RUNTIME_DDS_FILE_NAMES);
  assert.equal(new Set(catalog.whitelist.nifIds).size, 27);
  assert.equal(new Set(catalog.whitelist.pngFileNames).size, 38);
  assert.equal(new Set(catalog.whitelist.ddsFileNames).size, 38);
  for (const fileName of WATER_RUNTIME_PNG_FILE_NAMES) {
    assert.ok(
      WATER_RUNTIME_DDS_FILE_NAMES.includes(fileName.replace(/\.png$/u, '.dds')),
      fileName,
    );
  }
  assert.deepEqual(
    catalog.families.map((family) => ({
      family: family.family,
      nifCount: family.nifCount,
      nifIds: family.nifIds,
    })),
    [
      { family: 1, nifCount: 5, nifIds: ['w100', 'w101', 'w102', 'w103', 'w104'] },
      { family: 2, nifCount: 5, nifIds: ['w200', 'w201', 'w202', 'w203', 'w204'] },
      { family: 3, nifCount: 5, nifIds: ['w300', 'w301', 'w302', 'w303', 'w304'] },
      {
        family: 4,
        nifCount: 8,
        nifIds: [
          'w400',
          'w401',
          'w402',
          'w403',
          'w404',
          'w406',
          'w407',
          'w409',
        ],
      },
      { family: 5, nifCount: 4, nifIds: ['w500', 'w501', 'w502', 'w503'] },
    ],
  );
  assert.deepEqual(
    WATER_LOADER_FAMILIES,
    Object.fromEntries(catalog.families.map((family) => [
      family.family,
      family.nifIds,
    ])),
  );
  assert.deepEqual(catalog.packageIdentities, WATER_RUNTIME_PACKAGE_IDENTITIES);
  assert.deepEqual(
    metadata.packages.map((entry) => ({
      path: entry.path,
      rootName: entry.rootName,
      bytes: entry.bytes,
      entryCount: entry.entryCount,
      sha256: entry.sha256,
    })),
    WATER_RUNTIME_PACKAGE_IDENTITIES.map((entry) => ({ ...entry })),
  );
  assert.equal(catalog.assets.nifs.length, 27);
  assert.equal(catalog.assets.textures.length, 38);
  assert.equal(catalog.summary.packages, 3);
  assert.equal(catalog.summary.packageEntries, 103);
  assert.equal(catalog.summary.nifs, 27);
  assert.equal(catalog.summary.sourcePngs, 38);
  assert.equal(catalog.summary.sourceDds, 38);
  assert.equal(catalog.summary.families, 5);
  assert.equal(catalog.summary.modernZones, 6);
  assert.equal(catalog.summary.modernZoneReferences, 35);
  assert.equal(catalog.summary.uniqueModernNifs, 27);
  assert.equal(Object.isFrozen(catalog), true);
  assert.equal(Object.isFrozen(catalog.assets.nifs[0]), true);
  assert.equal(Object.isFrozen(catalog.modernZones[0]), true);

  const secondCatalog = createWaterRuntimeAssetCatalog({ metadata });
  const firstText = JSON.stringify(catalog);
  const secondText = JSON.stringify(secondCatalog);
  assert.equal(secondText, firstText);
  assert.equal(sha256(secondText), sha256(firstText));
  assert.equal(
    JSON.stringify(buildWaterRuntimeManifest(catalog)),
    JSON.stringify(buildWaterRuntimeManifest(secondCatalog)),
  );
});

test('现代六区 placement、坐标映射与 runtimeVisible=0 边界完整', () => {
  assert.equal(WATER_CLIENT_UNITS_PER_WORLD_UNIT, 20);
  assert.equal(WATER_WORLD_SCALE, 0.05);
  assert.equal(
    WATER_WEBGL_CONVERSION,
    'nif(x,y,z) -> webgl(x/20,z/20,+y/20)',
  );
  assert.equal(catalog.coordinateSystem.conversion, WATER_WEBGL_CONVERSION);
  assert.deepEqual(convertNifToWebgl({ x: 100, y: 200, z: -40 }), {
    x: 5,
    y: -2,
    z: 10,
  });
  assert.throws(
    () => convertNifToWebgl({ x: Number.NaN, y: 0, z: 0 }),
    (error) => (
      error instanceof WaterRuntimeAssetError
      && error.code === 'WATER_COORDINATE_INVALID'
    ),
  );

  assert.deepEqual(WATER_RUNTIME_MODERN_ZONE_IDS, [
    199,
    299,
    399,
    410,
    499,
    599,
  ]);
  assert.deepEqual(
    catalog.modernZones.map((zone) => ({
      id: zone.modernZoneId,
      family: zone.loaderFamily,
      count: zone.nifIds.length,
      evidence: zone.evidenceGrade,
      requiresDynamicVerification: zone.requiresDynamicVerification,
      loadPolicy: zone.loadPolicy,
      clippingPolicy: zone.clippingPolicy,
      runtimeVisibleCount: zone.runtimeVisibleCount,
    })),
    [
      {
        id: 199,
        family: 1,
        count: 5,
        evidence: 'B',
        requiresDynamicVerification: false,
        loadPolicy: 'load-all-family-nifs-once',
        clippingPolicy: 'unresolved-runtime-not-implemented',
        runtimeVisibleCount: 0,
      },
      {
        id: 299,
        family: 2,
        count: 5,
        evidence: 'B',
        requiresDynamicVerification: false,
        loadPolicy: 'load-all-family-nifs-once',
        clippingPolicy: 'unresolved-runtime-not-implemented',
        runtimeVisibleCount: 0,
      },
      {
        id: 399,
        family: 3,
        count: 5,
        evidence: 'B',
        requiresDynamicVerification: false,
        loadPolicy: 'load-all-family-nifs-once',
        clippingPolicy: 'unresolved-runtime-not-implemented',
        runtimeVisibleCount: 0,
      },
      {
        id: 410,
        family: 4,
        count: 8,
        evidence: 'C',
        requiresDynamicVerification: true,
        loadPolicy: 'load-all-family-nifs-once',
        clippingPolicy: 'unresolved-runtime-not-implemented',
        runtimeVisibleCount: 0,
      },
      {
        id: 499,
        family: 4,
        count: 8,
        evidence: 'B',
        requiresDynamicVerification: false,
        loadPolicy: 'load-all-family-nifs-once',
        clippingPolicy: 'unresolved-runtime-not-implemented',
        runtimeVisibleCount: 0,
      },
      {
        id: 599,
        family: 5,
        count: 4,
        evidence: 'B',
        requiresDynamicVerification: false,
        loadPolicy: 'load-all-family-nifs-once',
        clippingPolicy: 'unresolved-runtime-not-implemented',
        runtimeVisibleCount: 0,
      },
    ],
  );
  assert.equal(
    catalog.modernZones.reduce((sum, zone) => sum + zone.nifIds.length, 0),
    35,
  );
  assert.equal(
    new Set(catalog.modernZones.flatMap((zone) => zone.nifIds)).size,
    27,
  );
  for (const [zoneId, family] of Object.entries(WATER_RUNTIME_ZONE_FAMILIES)) {
    const zone = catalog.modernZones.find(
      (entry) => String(entry.modernZoneId) === zoneId,
    );
    assert.equal(zone.loaderFamily, family);
  }

  const zone299 = catalog.modernZones.find((zone) => zone.modernZoneId === 299);
  assert.deepEqual(
    zone299.assets
      .filter((asset) => asset.placement.status === 'partial-outside-modern-zone')
      .map((asset) => ({
        nifId: asset.nifId,
        outsideArea: asset.placement.outsideArea,
      })),
    [
      { nifId: 'w202', outsideArea: 5_000_000 },
      { nifId: 'w203', outsideArea: 5_000_000 },
    ],
  );
  assert.ok(zone299.warnings.some(
    (warning) => warning.code === 'PARTIAL_MODERN_ZONE_EXTENSION',
  ));
  assert.ok(zone299.warnings.some(
    (warning) => warning.code === 'RUNTIME_CLIPPING_POLICY_UNRESOLVED',
  ));

  const zone410 = catalog.modernZones.find((zone) => zone.modernZoneId === 410);
  assert.equal(
    zone410.assets.every(
      (asset) => asset.placement.status === 'outside-modern-zone',
    ),
    true,
  );
  assert.equal(zone410.requiresDynamicVerification, true);
  assert.equal(
    zone410.assets.find((asset) => asset.nifId === 'w403')
      .placement.boundaryContactOnly,
    true,
  );
  assert.ok(zone410.warnings.some(
    (warning) => warning.code === 'ALL_ASSETS_OUTSIDE_MODERN_ZONE',
  ));
  assert.deepEqual(
    catalog.modernZones.find((zone) => zone.modernZoneId === 599).nifIds,
    ['w500', 'w501', 'w502', 'w503'],
  );

  for (const nif of catalog.assets.nifs) {
    const source = metadata.nifs.find((entry) => entry.id === nif.id);
    const convertedMin = convertNifToWebgl({
      x: source.bounds.source.min[0],
      y: source.bounds.source.min[1],
      z: source.bounds.source.min[2],
    });
    const convertedMax = convertNifToWebgl({
      x: source.bounds.source.max[0],
      y: source.bounds.source.max[1],
      z: source.bounds.source.max[2],
    });
    for (const [actual, expected, label] of [
      [source.bounds.webgl.min[0], convertedMin.x, `${nif.id}.webglMinX`],
      [source.bounds.webgl.min[1], convertedMin.y, `${nif.id}.webglMinY`],
      [source.bounds.webgl.min[2], convertedMin.z, `${nif.id}.webglMinZ`],
      [source.bounds.webgl.max[0], convertedMax.x, `${nif.id}.webglMaxX`],
      [source.bounds.webgl.max[1], convertedMax.y, `${nif.id}.webglMaxY`],
      [source.bounds.webgl.max[2], convertedMax.z, `${nif.id}.webglMaxZ`],
    ]) {
      assert.ok(Math.abs(actual - expected) <= 1e-6, label);
    }
    assert.equal(nif.runtimeVisible, false);
    assert.deepEqual(nif.blockers, WATER_RUNTIME_RUNTIME_BLOCKERS);
  }

  assert.equal(catalog.runtime.status, 'read-only-adapter-dormant-runtime-unwired');
  assert.equal(catalog.runtime.runtimeVisible, 0);
  assert.equal(catalog.runtime.runtimeVisibleCount, 0);
  assert.equal(catalog.runtime.archivedNifCount, 27);
  assert.equal(catalog.runtime.runtimeBlockerCount, 27);
  assert.deepEqual(catalog.runtime.blockers, [
    'server-http-route',
    'world-payload',
    'renderer-fetch-and-draw',
    'realtime-water-state',
  ]);
  assert.deepEqual(catalog.runtime.contractChecks, {
    serverRouteWired: false,
    worldPayloadWired: false,
    rendererWired: false,
    realtimeWaterWired: false,
  });
  assert.deepEqual(catalog.runtime.runtimeIntegration, {
    rendererWired: false,
    collisionWired: false,
    swimmingWired: false,
    serverWaterEntities: false,
  });
});

test('27 NIF、38 PNG/DDS 与场景归档文件均与目录哈希一致', () => {
  for (const nif of catalog.assets.nifs) {
    const source = getWaterNif(nif.id);
    const scene = getWaterScene(nif.id);
    assert.ok(source, nif.id);
    assert.ok(scene, nif.id);
    assert.equal(sha256(fs.readFileSync(source.filePath)), nif.sha256);
    assert.equal(fs.readFileSync(source.filePath).length, nif.bytes);
    assert.equal(sha256(fs.readFileSync(scene.filePath)), nif.sceneSha256);
    assert.equal(fs.readFileSync(scene.filePath).length, nif.sceneBytes);
    assert.equal(fs.existsSync(path.join(webRoot, nif.sourcePath)), true);
    assert.equal(fs.existsSync(path.join(webRoot, nif.scenePath)), true);
  }
  for (const texture of catalog.assets.textures) {
    const runtimeTexture = getWaterTexture(texture.fileName);
    const sourcePng = getWaterSourcePng(texture.fileName);
    const sourceDds = getWaterSourceDds(texture.ddsFileName);
    assert.ok(runtimeTexture, texture.fileName);
    assert.ok(sourcePng, texture.fileName);
    assert.ok(sourceDds, texture.ddsFileName);
    assert.equal(sha256(fs.readFileSync(runtimeTexture.filePath)), texture.sha256);
    assert.equal(sha256(fs.readFileSync(sourcePng.filePath)), texture.sourcePng.sha256);
    assert.equal(sha256(fs.readFileSync(sourceDds.filePath)), texture.sourceDds.sha256);
    assert.equal(fs.statSync(runtimeTexture.filePath).size, texture.bytes);
    assert.equal(fs.statSync(sourcePng.filePath).size, texture.sourcePng.bytes);
    assert.equal(fs.statSync(sourceDds.filePath).size, texture.sourceDds.bytes);
    assert.deepEqual(
      [...fs.readFileSync(sourcePng.filePath).subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    );
    assert.equal(
      fs.readFileSync(sourceDds.filePath).subarray(0, 4).toString('ascii'),
      'DDS ',
    );
    assert.equal(texture.sourceDds.width, 128);
    assert.equal(texture.sourceDds.height, 128);
  }
});

test('五条固定路由、GET/HEAD、六区 JSON 与全量文件路由可用', () => {
  assert.deepEqual(
    WATER_RUNTIME_ROUTES.map((route) => route.pathPattern),
    [
      '/api/water-assets/manifest',
      '/api/water-assets/zones/:zoneId',
      '/api/water-assets/scenes/:nifId.json',
      '/api/water-assets/nifs/:nifId.nif',
      '/api/water-assets/textures/:fileName',
    ],
  );
  assert.equal(
    WATER_RUNTIME_ROUTES.every((route) => (
      route.methods === WATER_RUNTIME_METHODS
      && route.methods.join(',') === 'GET,HEAD'
    )),
    true,
  );

  const manifestGet = adapter.handleRequest({
    method: 'GET',
    url: '/api/water-assets/manifest?ignored=1',
  });
  assert.equal(manifestGet.status, 200);
  assert.equal(manifestGet.route, 'manifest');
  assert.equal(manifestGet.headers['Content-Type'], 'application/json; charset=utf-8');
  assert.equal(manifestGet.headers['Cache-Control'], 'public, max-age=300');
  assert.equal(manifestGet.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(manifestGet.headers['Content-Length'], manifestGet.bytes);
  const manifestBody = responseJson(manifestGet);
  assert.equal(manifestBody.summary.nifs, 27);
  assert.equal(manifestBody.summary.sourcePngs, 38);
  assert.equal(manifestBody.summary.sourceDds, 38);
  assert.equal(manifestBody.summary.families, 5);
  assert.equal(manifestBody.summary.modernZones, 6);
  assert.equal(manifestBody.nifs.length, 27);
  assert.equal(manifestBody.textures.length, 38);
  assert.equal(manifestBody.runtime.runtimeVisible, 0);
  assert.equal(manifestBody.census.authoritative.nodes, 22);
  assert.equal(manifestBody.census.authoritative.paths, 4);
  assert.equal(manifestBody.routes.length, 5);

  const manifestHead = adapter.handleRequest({
    method: 'HEAD',
    url: 'http://localhost/api/water-assets/manifest',
  });
  assert.equal(manifestHead.status, 200);
  assert.equal(manifestHead.body, null);
  assert.equal(manifestHead.bytes, manifestGet.bytes);
  assert.equal(manifestHead.sha256, manifestGet.sha256);
  assert.equal(
    manifestHead.headers['Content-Length'],
    manifestGet.headers['Content-Length'],
  );
  assert.equal(
    resolveWaterRuntimeRequest({ method: 'GET', url: '/api/water-assets/manifest' }, adapter)
      .status,
    200,
  );

  for (const zone of catalog.modernZones) {
    const response = adapter.handleRequest({
      method: 'get',
      url: `/api/water-assets/zones/${zone.modernZoneId}`,
    });
    assert.equal(response.status, 200);
    assert.equal(response.route, 'zone');
    assert.equal(response.headers['Cache-Control'], 'public, max-age=300');
    const body = responseJson(response);
    assert.equal(body.modernZoneId, zone.modernZoneId);
    assert.equal(body.loaderFamily, zone.loaderFamily);
    assert.deepEqual(body.nifIds, zone.nifIds);
    assert.equal(body.runtimeVisibleCount, 0);
    assert.equal(body.runtime.runtimeVisible, 0);
    assert.equal(body.clippingPolicy, 'unresolved-runtime-not-implemented');
  }
  const zoneHead = adapter.handleRequest({
    method: 'HEAD',
    url: '/api/water-assets/zones/599',
  });
  assert.equal(zoneHead.status, 200);
  assert.equal(zoneHead.body, null);
  assert.equal(zoneHead.bytes, adapter.handleRequest('/api/water-assets/zones/599').bytes);

  for (const nif of catalog.assets.nifs) {
    for (const [routeKind, routeUrl, expectedPath, expectedType, expectedBytes, expectedSha] of [
      [
        'scene',
        `/api/water-assets/scenes/${nif.id}.json`,
        nif.scenePath,
        'application/json; charset=utf-8',
        nif.sceneBytes,
        nif.sceneSha256,
      ],
      [
        'nif',
        `/api/water-assets/nifs/${nif.id}.nif`,
        nif.sourcePath,
        'application/octet-stream',
        nif.bytes,
        nif.sha256,
      ],
    ]) {
      const response = adapter.handleRequest(routeUrl);
      assert.equal(response.status, 200, routeUrl);
      assert.equal(response.route, routeKind, routeUrl);
      assert.equal(response.headers['Content-Type'], expectedType, routeUrl);
      assert.equal(response.headers['Cache-Control'], 'public, max-age=3600');
      assert.equal(response.headers['Content-Length'], expectedBytes, routeUrl);
      assert.equal(response.bytes, expectedBytes, routeUrl);
      assert.equal(response.sha256, expectedSha, routeUrl);
      assert.equal(response.asset.identifier, nif.id, routeUrl);
      assert.equal(response.asset.runtimeVisible, false, routeUrl);
      assert.deepEqual(response.asset.blockers, WATER_RUNTIME_RUNTIME_BLOCKERS);
      assert.equal(
        Buffer.compare(
          response.body,
          fs.readFileSync(path.join(webRoot, expectedPath)),
        ),
        0,
        routeUrl,
      );
    }
  }
  for (const texture of catalog.assets.textures) {
    const routeUrl = `/api/water-assets/textures/${texture.fileName}`;
    const response = adapter.handleRequest(routeUrl);
    assert.equal(response.status, 200, routeUrl);
    assert.equal(response.route, 'texture', routeUrl);
    assert.equal(response.headers['Content-Type'], 'image/png', routeUrl);
    assert.equal(response.headers['Cache-Control'], 'public, max-age=3600');
    assert.equal(response.bytes, texture.bytes, routeUrl);
    assert.equal(response.sha256, texture.sha256, routeUrl);
    assert.deepEqual(
      [...response.body.subarray(0, 8)],
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    );
    assert.equal(response.asset.fileName, texture.fileName);
    assert.equal(response.asset.runtimeVisible, false);
  }

  for (const [url, expectedBodyHash] of [
    ['/api/water-assets/scenes/w100.json', catalog.assets.nifs[0].sceneSha256],
    ['/api/water-assets/nifs/w100.nif', catalog.assets.nifs[0].sha256],
    ['/api/water-assets/textures/w100_00.png', catalog.assets.textures[0].sha256],
  ]) {
    const getResponse = adapter.handleRequest(url);
    const headResponse = adapter.handleRequest({ method: 'HEAD', url });
    assert.equal(headResponse.status, 200);
    assert.equal(headResponse.body, null);
    assert.equal(headResponse.bytes, getResponse.bytes);
    assert.equal(headResponse.sha256, expectedBodyHash);
    assert.equal(headResponse.headers['Content-Length'], getResponse.bytes);
  }

  assert.equal(
    adapter.handleRequest('/api/water-assets/nifs/%77%31%30%30.nif').status,
    200,
  );
  assert.equal(adapter.handleRequest('/api/water-assets/zones/999').status, 404);
  assert.equal(
    adapter.handleRequest('/api/water-assets/zones/999').code,
    'WATER_ASSET_NOT_FOUND',
  );
  assert.equal(
    adapter.handleRequest('/api/water-assets/nifs/w105.nif').code,
    'WATER_ASSET_NOT_FOUND',
  );
  assert.equal(
    adapter.handleRequest('/api/water-assets/textures/w100_00.dds').code,
    'WATER_ASSET_NOT_FOUND',
  );
  assert.equal(
    adapter.handleRequest('/api/water-assets/textures/arbitrary.png').code,
    'WATER_ASSET_NOT_FOUND',
  );
});

test('路径穿越、编码绕过与非法路径被拒绝且不触碰加载器', () => {
  const calls = [];
  const guardedAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    loaders: {
      nif: () => {
        calls.push('nif');
        return null;
      },
      scene: () => {
        calls.push('scene');
        return null;
      },
      texture: () => {
        calls.push('texture');
        return null;
      },
    },
    readFile: () => {
      calls.push('readFile');
      throw new Error('readFile must not be called for rejected paths');
    },
  });
  const cases = [
    ['/api/water-assets/nifs/../../package.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/..%2fw100.nif', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/scenes/%2e%2e%2fpackage.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/textures/..%5cw100_00.png', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/%252e%252e%252fpackage.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['http://localhost/api/water-assets/nifs/../../package.json', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/w100.nif\0', 403, 'WATER_PATH_FORBIDDEN'],
    ['/api/water-assets/nifs/%ZZ', 400, 'WATER_PATH_INVALID'],
    ['file:///etc/passwd', 400, 'WATER_PATH_INVALID'],
    ['', 400, 'WATER_PATH_INVALID'],
  ];
  for (const [url, status, code] of cases) {
    const response = guardedAdapter.handleRequest({ method: 'GET', url });
    assert.equal(response.status, status, url);
    assert.equal(response.code, code, url);
    assert.equal(response.ok, false, url);
    assert.equal(response.route, null, url);
    if (status === 403 && /api\/water-assets/u.test(url)) {
      assert.equal(response.handled, true, url);
    }
  }
  assert.deepEqual(calls, []);
  assert.equal(
    guardedAdapter.handleRequest('/api/water-assets/nifs/w100.nif').code,
    'WATER_ASSET_MISSING',
  );
  assert.deepEqual(calls, ['nif']);
});

test('缺文件、尺寸错误、哈希篡改和方法错误返回确定失败', () => {
  const w100 = catalog.assets.nifs.find((entry) => entry.id === 'w100');
  const missingLoaderAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    loaders: {
      nif: () => null,
    },
  });
  const missingLoader = missingLoaderAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  assert.equal(missingLoader.status, 404);
  assert.equal(missingLoader.code, 'WATER_ASSET_MISSING');
  assert.equal(missingLoader.error.code, 'WATER_ASSET_MISSING');

  const missingDiskAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    loaders: {
      nif: () => ({
        filePath: path.join(
          os.tmpdir(),
          'gayax-rf-w025-missing-fixture',
          'w100.nif',
        ),
        bytes: w100.bytes,
        sha256: w100.sha256,
      }),
    },
  });
  const missingDisk = missingDiskAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  assert.equal(missingDisk.status, 404);
  assert.equal(missingDisk.code, 'WATER_ASSET_MISSING');

  const actualNif = getWaterNif('w100');
  const wrongSizeAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    readFile: () => Buffer.alloc(1),
  });
  const wrongSize = wrongSizeAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  assert.equal(wrongSize.status, 409);
  assert.equal(wrongSize.code, 'WATER_ASSET_INTEGRITY_ERROR');

  const tamperedAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    readFile: (filePath) => {
      const buffer = Buffer.from(fs.readFileSync(filePath));
      buffer[buffer.length - 1] ^= 0xff;
      return buffer;
    },
  });
  const tampered = tamperedAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  assert.equal(tampered.status, 409);
  assert.equal(tampered.code, 'WATER_ASSET_INTEGRITY_ERROR');
  assert.equal(actualNif.bytes, w100.bytes);

  const readErrorAdapter = createWaterRuntimeAssetsAdapter({
    catalog,
    readFile: () => {
      const error = new Error('denied');
      error.code = 'EACCES';
      throw error;
    },
  });
  const readError = readErrorAdapter.handleRequest(
    '/api/water-assets/nifs/w100.nif',
  );
  assert.equal(readError.status, 500);
  assert.equal(readError.code, 'WATER_ASSET_READ_ERROR');

  const postManifest = adapter.handleRequest({
    method: 'POST',
    url: '/api/water-assets/manifest',
  });
  assert.equal(postManifest.status, 405);
  assert.equal(postManifest.code, 'WATER_METHOD_NOT_ALLOWED');
  assert.equal(postManifest.headers.Allow, 'GET, HEAD');
  assert.equal(postManifest.error.code, 'WATER_METHOD_NOT_ALLOWED');

  const optionsManifest = adapter.handleRequest({
    method: 'OPTIONS',
    url: '/api/water-assets/manifest',
  });
  assert.equal(optionsManifest.status, 405);
  assert.equal(optionsManifest.headers.Allow, 'GET, HEAD');

  const unknownWater = adapter.handleRequest('/api/water-assets/unknown');
  assert.equal(unknownWater.status, 404);
  assert.equal(unknownWater.handled, true);
  assert.equal(unknownWater.code, 'WATER_ROUTE_NOT_FOUND');

  const outside = adapter.handleRequest('/api/other/manifest');
  assert.equal(outside.status, 404);
  assert.equal(outside.handled, false);
  assert.equal(outside.code, 'WATER_ROUTE_NOT_FOUND');
  assert.equal(WATER_RUNTIME_API_PREFIX, '/api/water-assets');
  assert.ok(Buffer.isBuffer(unknownWater.body));
  assert.ok(JSON.parse(unknownWater.body.toString('utf8')).error.code);
});

test('权威 census 只接受 22/4 并明确拒绝 43/8 与 modern composite 36/7', () => {
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.authoritative.accepted, true);
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.authoritative.nodes, 22);
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.authoritative.paths, 4);
  assert.deepEqual(WATER_RUNTIME_CENSUS_AUTHORITY.authoritative.zones, [199, 399]);
  assert.deepEqual(
    WATER_RUNTIME_CENSUS_AUTHORITY.authoritative.pathDetails.map((entry) => [
      entry.zoneId,
      entry.patrolPathId,
      entry.waterNodeCount,
      entry.totalNodeCount,
    ]),
    [
      [199, 1992586, 9, 15],
      [199, 1992628, 9, 15],
      [399, 3990826, 2, 14],
      [399, 3990827, 2, 14],
    ],
  );
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.rejected.legacyRawRow.nodes, 43);
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.rejected.legacyRawRow.paths, 8);
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.rejected.modernComposite.nodes, 36);
  assert.equal(WATER_RUNTIME_CENSUS_AUTHORITY.rejected.modernComposite.paths, 7);

  const accepted = classifyWaterCensusCandidate({
    nodes: 22,
    paths: 4,
    zones: [199, 399],
    semantics: 'server trunc + reverse row',
  });
  assert.equal(accepted.accepted, true);
  assert.equal(accepted.reason, 'authoritative-server-trunc-reverse-row-22-4');
  assert.deepEqual(
    assertAuthoritativeWaterCensus(WATER_RUNTIME_CENSUS_AUTHORITY.authoritative),
    accepted,
  );

  const rawRejected = classifyWaterCensusCandidate(
    WATER_RUNTIME_CENSUS_AUTHORITY.rejected.legacyRawRow,
  );
  assert.equal(rawRejected.accepted, false);
  assert.equal(rawRejected.reason, 'legacy-raw-row-43-8-rejected');
  assert.equal(
    classifyWaterCensusCandidate({ nodes: 43, paths: 8 }).accepted,
    false,
  );

  const modernRejected = classifyWaterCensusCandidate(
    WATER_RUNTIME_CENSUS_AUTHORITY.rejected.modernComposite,
  );
  assert.equal(modernRejected.accepted, false);
  assert.equal(
    modernRejected.reason,
    'modern-composite-36-7-counterfactual-rejected',
  );
  assert.equal(
    classifyWaterCensusCandidate({
      nodes: 36,
      paths: 7,
      zones: [199, 399],
      semantics: 'modern composite reverse row',
    }).accepted,
    false,
  );
  assert.equal(
    classifyWaterCensusCandidate({ nodes: 22, paths: 3 }).reason,
    'unsupported-water-census',
  );
  for (const rejected of [
    WATER_RUNTIME_CENSUS_AUTHORITY.rejected.legacyRawRow,
    WATER_RUNTIME_CENSUS_AUTHORITY.rejected.modernComposite,
  ]) {
    assert.throws(
      () => assertAuthoritativeWaterCensus(rejected),
      (error) => (
        error instanceof WaterRuntimeAssetError
        && error.code === 'WATER_CENSUS_NOT_AUTHORITATIVE'
      ),
    );
  }
});

test('目录校验 fail-closed 且不冻结或修改调用方 metadata', () => {
  const clone = structuredClone(metadata);
  const built = createWaterRuntimeAssetCatalog({ metadata: clone });
  assert.equal(built.status, 'ready');
  assert.equal(Object.isFrozen(clone), false);
  assert.equal(Object.isFrozen(clone.nifs[0]), false);
  assert.equal(Object.isFrozen(clone.placementPlan), false);

  const invalidCases = [
    [
      (entry) => {
        entry.summary.nifs = 26;
      },
      /summary\.nifs/u,
    ],
    [
      (entry) => {
        entry.nifs[0].path = 'imports/gayax-water-assets/../../package.json';
      },
      /safe archive path|unsafe path segment/u,
    ],
    [
      (entry) => {
        entry.nifs[0].id = 'w999';
      },
      /unknown or duplicate NIF/u,
    ],
    [
      (entry) => {
        entry.textures[0].ddsFileName = 'w999_00.dds';
      },
      /ddsFileName/u,
    ],
    [
      (entry) => {
        entry.placementPlan.runtimeIntegration.rendererWired = true;
      },
      /rendererWired/u,
    ],
  ];
  for (const [mutate, pattern] of invalidCases) {
    const invalid = structuredClone(metadata);
    mutate(invalid);
    assert.throws(
      () => createWaterRuntimeAssetCatalog({ metadata: invalid }),
      (error) => (
        error instanceof WaterRuntimeAssetError
        && error.code === 'WATER_CATALOG_INVALID'
        && pattern.test(error.message)
      ),
    );
  }
});

test('显式 residual、运行态零可见与未接入源码边界保持一致', () => {
  assert.equal(WATER_RUNTIME_RESIDUALS.length, 7);
  assert.deepEqual(
    WATER_RUNTIME_RESIDUALS.map((entry) => entry.id),
    [
      'RF-W025-R01',
      'RF-W025-R02',
      'RF-W025-R03',
      'RF-W025-R04',
      'RF-W025-R05',
      'RF-W025-R06',
      'RF-W025-R07',
    ],
  );
  assert.equal(
    WATER_RUNTIME_RESIDUALS.every((entry) => entry.status === 'open'),
    true,
  );
  assert.ok(
    catalog.runtime.boundary.includes('server route')
    && catalog.runtime.boundary.includes('renderer')
    && catalog.runtime.boundary.includes('unwired'),
  );
  assert.ok(
    WATER_RUNTIME_RESIDUALS.some(
      (entry) => entry.id === 'RF-W025-R01'
        && entry.detail.includes('runtimeVisible stays 0'),
    ),
  );

  for (const relativePath of [
    'gayax-web/src/server.js',
    'gayax-web/src/worlds.js',
    'gayax-web/public/world-renderer.js',
    'gayax-web/public/game-app.js',
    'gayax-web/src/realtime.js',
  ]) {
    const source = fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
    assert.equal(
      source.includes('water-runtime-assets'),
      false,
      `${relativePath} must not import the dormant adapter in RF-W025`,
    );
  }
  assert.equal(catalog.runtime.runtimeVisible, 0);
  assert.equal(
    catalog.assets.nifs.filter((entry) => entry.runtimeVisible).length,
    0,
  );
  assert.equal(
    catalog.modernZones.every((zone) => zone.runtimeVisibleCount === 0),
    true,
  );
});
