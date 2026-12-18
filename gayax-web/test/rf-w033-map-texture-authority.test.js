import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildCompressedTextureArrayPayload,
  inspectClientDetailDds,
} from '../public/client-detail-runtime.js';
import {
  CLIENT_BASE_MAP_ASSET_PATTERN,
  CLIENT_BASE_MAP_DDS_ASSET_PATTERN,
  CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED,
  resolveClientBaseMapLayers,
  resolveClientBaseMapTexturePolicy,
} from '../public/world-renderer.js';
import { resolveZoneMapSource } from '../public/zone-map-ux.js';
import {
  BASE_MAP_TEXTURE_AUTHORITY_SCHEMA,
  clientMapSummary,
  getBaseMapTextureAuthority,
} from '../src/client-map.js';
import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(projectRoot, '..');
const EXPECTED_499_IDS = Object.freeze([
  '400', '401', '402', '403', '404',
  '405', '406', '407', '408', '409', '410',
]);

test('RF-W033 地图纹理权威固定原版 DXT1 门控、UseResource 边界与无失败回退', () => {
  const summary499 = clientMapSummary('499');
  const summary410 = clientMapSummary('410');
  assert.ok(summary499);
  assert.ok(summary410);

  const authority = summary499.baseMapTextureAuthority;
  assert.ok(authority);
  assert.equal(authority.schema, BASE_MAP_TEXTURE_AUTHORITY_SCHEMA);
  assert.equal(authority.workItem, 'RF-W033');
  assert.equal(authority.policy, 'original-device-gated-codec');
  assert.deepEqual(authority.original.config, {
    fileName: 'gayax.ini',
    bytes: 4371,
    sha256: '1c61bfb0a3593377a5ea653d5dd3c00e2ea7150f1ac338a02bb15432b8d74833',
    defaults: {
      textureQuality: 0,
      mipMapping: true,
      textureCompression: true,
      useResource: true,
      terrainLayer: 5,
    },
  });
  assert.equal(
    authority.original.clientBinary.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.deepEqual(authority.original.gate, {
    symbol: 'DAT_00806a19',
    expression: 'TextureCompression && DAT_00818938',
    configTextureCompression: {
      address: '0x568409',
      fieldOffset: '0x60',
    },
    dxt1Capability: {
      fourCC: 'DXT1',
      fourCCOpcode: '0x31545844',
      detectionAddress: '0x4185ba',
      storeAddress: '0x4185d2',
      field: 'DAT_00818938',
    },
    gateWriteAddresses: ['0x568422', '0x56842a'],
    selectorFunction: 'FUN_0057fd30',
    selectorReadAddresses: [
      '0x57fdc5', '0x58023f', '0x5809d5', '0x580bb7',
    ],
    ddsLoader: 'FUN_0057ead0',
    pngLoader: 'FUN_0057e7f0',
    trueBranch: 'dds',
    falseBranch: 'png',
    ddsFailureFallback: 'none',
  });
  assert.deepEqual(authority.original.useResource, {
    configField: 'UseResource',
    configOffset: '0x2c',
    readAddress: '0x5056af',
    writeAddress: '0x5056dd',
    symbol: 'DAT_007fd80c',
    controlsCodecSelection: false,
    falseSource: 'Data/zone/map',
    trueSource: '/textures/zone/map',
    independentOfTextureCompression: true,
  });
  assert.deepEqual(authority.webRuntime, {
    textureCompressionEnabled: true,
    codecOrder: ['dds', 'png'],
    ddsGate: [
      'textureCompressionEnabled',
      's3tcSupported',
      'compressedTextureArraySupported',
    ],
    capabilityFallbackToPng: true,
    ddsFailureFallback: 'none',
    useResource: true,
    useResourceControlsCodec: false,
    assetTransfer: 'local-http-archive',
    mipMapping: {
      configEnabled: true,
      ddsUsesFileMipChain: true,
      pngUsesGenerateMipmap: true,
    },
  });
  assert.equal(authority.original.configPath, 'gayax.ini');
  assert.equal(
    authority.original.configSha256,
    authority.original.config.sha256,
  );
  assert.equal(authority.original.clientBinary.path, 'gayax.bin');
  assert.equal(authority.original.clientBinary.bytes, 4337664);
  assert.equal(
    authority.original.clientBinary.sha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );

  assert.equal(summary499.baseMapRenderAuthority.rendererActivated, false);
  assert.equal(
    summary499.baseMapRenderAuthority.activationState,
    'deferred-renderer-cutover',
  );
  assert.equal(summary499.baseMapRuntime.rendererActivated, true);
  assert.equal(summary499.baseMapRuntime.layers.length, 11);
  assert.equal(summary499.baseMapTextureAuthority.composition.policy,
    'web-combined-parent-composition-policy');
  assert.equal(
    summary499.baseMapTextureAuthority.composition.originalParentGroupProof,
    false,
  );
  assert.deepEqual(
    authority.zones.map((zone) => zone.sourceZoneId),
    EXPECTED_499_IDS,
  );
  assert.ok(authority.zones.every((zone) => (
    zone.pngAssetUrl === `/api/client-map/assets/base${zone.sourceZoneId}.png`
    && zone.ddsAssetUrl === `/api/client-map/assets/base${zone.sourceZoneId}.dds`
    && zone.png?.bytes > 0
    && /^[0-9a-f]{64}$/.test(zone.png.sha256)
    && zone.png.width === 1024
    && zone.png.height === 1024
    && zone.dds?.bytes === 699192
    && /^[0-9a-f]{64}$/.test(zone.dds.sha256)
    && zone.dds.width === 1024
    && zone.dds.height === 1024
    && zone.dds.mipMapCount === 11
    && zone.dds.fourCC === 'DXT1'
  )));
  assert.equal(authority.historicalFields.preserveBaseMapRenderAuthority, true);
  assert.equal(authority.historicalFields.runtimeTruthField, 'baseMapRuntime');

  const authority410 = getBaseMapTextureAuthority('410');
  assert.deepEqual(authority410, summary410.baseMapTextureAuthority);
  assert.equal(authority410.composition.policy, 'standalone-runtime-composition-policy');
  assert.equal(authority410.composition.originalParentGroupProof, false);
  assert.deepEqual(
    authority410.zones.map((zone) => zone.sourceZoneId),
    ['410'],
  );
  assert.deepEqual(authority410.zones[0].dds, {
    bytes: 699192,
    sha256: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
    width: 1024,
    height: 1024,
    mipMapCount: 11,
    fourCC: 'DXT1',
  });
  assert.deepEqual(authority410.zones[0].png, {
    bytes: 1239069,
    sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
    width: 1024,
    height: 1024,
  });
  assert.equal(getBaseMapTextureAuthority('420'), null);

  const config = fs.readFileSync(
    path.join(repoRoot, 'Gayax辉煌客户端', 'Gayax辉煌客户端', 'gayax.ini'),
    'utf8',
  );
  assert.match(config, /^TextureQuality=0$/m);
  assert.match(config, /^MipMapping=TRUE$/m);
  assert.match(config, /^TextureCompression=TRUE$/m);
  assert.match(config, /^UseResource=TRUE$/m);
  assert.match(config, /^TerrainLayer=5$/m);
});

test('RF-W033 Web 纹理策略按原版门控和能力回退选择 DDS/PNG，运行失败不降级', () => {
  assert.equal(CLIENT_BASE_MAP_TEXTURE_COMPRESSION_ENABLED, true);
  assert.deepEqual(
    resolveClientBaseMapTexturePolicy({
      textureCompressionEnabled: true,
      s3tcSupported: true,
      compressedTextureArraySupported: true,
      useResource: true,
    }),
    {
      schema: 1,
      policy: 'original-device-gated-codec',
      textureCompressionEnabled: true,
      s3tcSupported: true,
      compressedTextureArraySupported: true,
      selectedEncoding: 'dds',
      selectedAssetExtension: 'dds',
      ddsGateEnabled: true,
      ddsFailureFallback: 'none',
      capabilityFallbackToPng: false,
      useResource: true,
      useResourceControlsCodec: false,
      reason: 'texture-compression-and-dxt1-capability-enabled',
      reasons: ['texture-compression-and-dxt1-capability-enabled'],
    },
  );

  const cases = [
    {
      input: {
        textureCompressionEnabled: false,
        s3tcSupported: true,
        compressedTextureArraySupported: true,
      },
      reason: 'texture-compression-disabled',
      reasons: ['texture-compression-disabled'],
      encoding: 'png',
    },
    {
      input: {
        textureCompressionEnabled: true,
        s3tcSupported: false,
        compressedTextureArraySupported: true,
      },
      reason: 's3tc-extension-unavailable',
      reasons: ['s3tc-extension-unavailable'],
      encoding: 'png',
    },
    {
      input: {
        textureCompressionEnabled: true,
        s3tcSupported: true,
        compressedTextureArraySupported: false,
      },
      reason: 'compressed-texture-array-unavailable',
      reasons: ['compressed-texture-array-unavailable'],
      encoding: 'png',
    },
    {
      input: {
        textureCompressionEnabled: false,
        s3tcSupported: false,
        compressedTextureArraySupported: false,
      },
      reason: 'texture-compression-disabled',
      reasons: [
        'texture-compression-disabled',
        's3tc-extension-unavailable',
        'compressed-texture-array-unavailable',
      ],
      encoding: 'png',
    },
  ];
  for (const expected of cases) {
    const policy = resolveClientBaseMapTexturePolicy(expected.input);
    assert.equal(policy.selectedEncoding, expected.encoding);
    assert.equal(policy.selectedAssetExtension, expected.encoding);
    assert.equal(policy.reason, expected.reason);
    assert.deepEqual(policy.reasons, expected.reasons);
    assert.equal(policy.ddsFailureFallback, 'none');
    assert.equal(policy.capabilityFallbackToPng, true);
    assert.equal(policy.useResourceControlsCodec, false);
  }

  const diskMode = resolveClientBaseMapTexturePolicy({
    textureCompressionEnabled: true,
    s3tcSupported: true,
    compressedTextureArraySupported: true,
    useResource: false,
  });
  assert.equal(diskMode.selectedEncoding, 'dds');
  assert.equal(diskMode.useResource, false);
  assert.equal(diskMode.useResourceControlsCodec, false);
});

test('RF-W033 运行时层同时保留 PNG 兼容 URL 并生成受白名单约束的 DDS URL', () => {
  assert.equal(CLIENT_BASE_MAP_ASSET_PATTERN.test(
    '/api/client-map/assets/base410.png',
  ), true);
  assert.equal(CLIENT_BASE_MAP_DDS_ASSET_PATTERN.test(
    '/api/client-map/assets/base410.dds',
  ), true);
  assert.equal(CLIENT_BASE_MAP_DDS_ASSET_PATTERN.test(
    'https://invalid.example/base410.dds',
  ), false);

  for (const [zoneId, expectedIds] of [
    ['499', EXPECTED_499_IDS],
    ['410', ['410']],
  ]) {
    const layers = resolveClientBaseMapLayers(WORLDS.get(zoneId));
    assert.deepEqual(
      layers.map((layer) => layer.sourceZoneId),
      expectedIds,
    );
    for (const layer of layers) {
      const pngUrl = `/api/client-map/assets/base${layer.sourceZoneId}.png`;
      const ddsUrl = `/api/client-map/assets/base${layer.sourceZoneId}.dds`;
      assert.equal(layer.assetUrl, pngUrl);
      assert.equal(layer.pngAssetUrl, pngUrl);
      assert.equal(layer.ddsAssetUrl, ddsUrl);
    }
    const plan = resolveZoneMapSource(
      WORLDS.get(zoneId).clientMap,
      WORLDS.get(zoneId),
    );
    assert.ok(plan.layers.every((layer) => (
      layer.assetUrl === `/api/client-map/assets/base${layer.sourceZoneId}.png`
    )));
  }

  const synthetic = resolveClientBaseMapLayers({
    id: '199',
    clientMap: {
      baseMapLayers: [{
        sourceZoneId: '100',
        assetUrl: '/api/client-map/assets/base100.png',
        ddsAssetUrl: 'https://invalid.example/base100.dds',
        worldRect: { minX: 0, minY: 0, maxX: 5000, maxY: 5000 },
      }],
    },
  });
  assert.equal(synthetic.length, 1);
  assert.equal(synthetic[0].assetUrl, '/api/client-map/assets/base100.png');
  assert.equal(synthetic[0].pngAssetUrl, '/api/client-map/assets/base100.png');
  assert.equal(synthetic[0].ddsAssetUrl, '/api/client-map/assets/base100.dds');
});

test('RF-W033 真实 499/base410 DDS 可解析为同格式 11 层 11 mip 压缩数组', () => {
  const buffers = EXPECTED_499_IDS.map((id) => {
    const file = fs.readFileSync(
      path.join(projectRoot, 'imports', 'gayax-client', 'map', `base${id}.dds`),
    );
    const inspection = inspectClientDetailDds(file);
    assert.equal(inspection.width, 1024, id);
    assert.equal(inspection.height, 1024, id);
    assert.equal(inspection.mipMapCount, 11, id);
    assert.equal(inspection.fourCC, 'DXT1', id);
    assert.equal(file.length, 699192, id);
    return { id, file };
  });
  const payload = buildCompressedTextureArrayPayload(
    buffers.map((entry) => entry.file),
  );
  assert.equal(payload.width, 1024);
  assert.equal(payload.height, 1024);
  assert.equal(payload.mipMapCount, 11);
  assert.equal(payload.fourCC, 'DXT1');
  assert.equal(payload.layerCount, 11);
  assert.deepEqual(
    payload.levels.map((level) => level.data.length),
    [
      5767168, 1441792, 360448, 90112, 22528,
      5632, 1408, 352, 88, 88, 88,
    ],
  );

  assert.throws(
    () => buildCompressedTextureArrayPayload([
      buffers[0].file,
      buffers[1].file.subarray(0, 128),
    ]),
    /DDS 数据长度不符/,
  );
});

test('RF-W033 renderer 接线声明 S3TC 数组上传、fail-closed 与无 PNG 运行态回退', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'public', 'world-renderer.js'),
    'utf8',
  );
  assert.match(source, /WEBGL_compressed_texture_s3tc/);
  assert.match(source, /compressedTexImage3D/);
  assert.match(source, /CLIENT_BASE_MAP_DDS_TEXTURE_NOT_FOUND/);
  assert.match(source, /CLIENT_BASE_MAP_DDS_TEXTURE_FETCH_FAILED/);
  assert.match(source, /CLIENT_BASE_MAP_DDS_INVALID/);
  assert.match(source, /CLIENT_BASE_MAP_DDS_TEXTURE_UPLOAD_FAILED/);
  assert.match(source, /failureFallbackAttempted/);
  assert.match(source, /mipMapCount/);
  assert.match(source, /TEXTURE_MAX_LEVEL/);
  assert.doesNotMatch(
    source,
    /catch\s*\([^)]*\)\s*\{[^}]*requestClientBaseMapImage\s*\(/s,
  );
});
