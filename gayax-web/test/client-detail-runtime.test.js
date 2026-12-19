import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildClientDetailDataTextures,
  buildClientDetailRectData,
  buildCompressedTextureArrayPayload,
  inspectClientDetailDds,
  mapClientDetailTextureLayers,
  resolveClientDetailRuntimeLayers,
  sampleClientDetailWorld,
} from '../public/client-detail-runtime.js';
import { WORLDS } from '../src/worlds.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

test('多 Zone 世界的 detail 图层、纹理索引和采样坐标保持一致', () => {
  const world = WORLDS.get('199');
  assert.ok(world?.clientDetail);
  const layers = resolveClientDetailRuntimeLayers(world);
  assert.equal(layers.length, 5);
  assert.deepEqual(
    layers.map((layer) => layer.sourceZoneId),
    ['100', '101', '102', '103', '104'],
  );
  const rects = buildClientDetailRectData(layers);
  assert.deepEqual(Array.from(rects.slice(0, 8)), [
    5000, 15000, 10000, 20000,
    0, 12500, 5000, 17500,
  ]);

  const textureLayers = mapClientDetailTextureLayers(
    world.clientDetail.detailTextureIds,
    world.clientDetail.decalKeys,
    world.clientDetail.lightingZoneIds,
  );
  assert.equal(textureLayers.detailAssets.length, 49);
  assert.equal(textureLayers.decalAssets.length, 20);
  assert.deepEqual(world.clientDetail.lightingZoneIds, [
    '100',
    '101',
    '102',
    '103',
    '104',
  ]);
  assert.equal(textureLayers.lightingAssets.length, 5);
  assert.deepEqual(textureLayers.lightingAssets[0], {
    zoneId: '100',
    layerIndex: 0,
    url: '/api/client-detail/assets/lg/lg100.dds',
  });
  assert.deepEqual(textureLayers.detailAssets[0], {
    id: world.clientDetail.detailTextureIds[0],
    layerIndex: 0,
    url: `/api/client-detail/assets/detail/${world.clientDetail.detailTextureIds[0]}.dds`,
  });

  const dataTextures = buildClientDetailDataTextures(layers, textureLayers);
  assert.equal(dataTextures.layerCount, 5);
  assert.equal(dataTextures.info0.length, 100 * 5 * 4);
  assert.equal(dataTextures.info3.length, 100 * 5);
  assert.equal(dataTextures.masks.length, 80 * 80 * 5 * 4);
  assert.deepEqual(
    Array.from(dataTextures.lightingLayerIndices),
    [0, 1, 2, 3, 4, -1, -1, -1, -1, -1, -1, -1],
  );
  for (let layerIndex = 0; layerIndex < 5; layerIndex += 1) {
    for (let channel = 0; channel < 4; channel += 1) {
      assert.ok(dataTextures.decalLayerIndices[layerIndex * 4 + channel] >= 0);
    }
  }
  for (let offset = 0; offset < dataTextures.masks.length; offset += 1) {
    assert.ok(dataTextures.masks[offset] === 0 || dataTextures.masks[offset] === 1);
  }

  const firstChunk = layers[0].infoRows[0];
  const baseTextureIndex = textureLayers.detailLayerIndexById.get(firstChunk[0]);
  assert.equal(dataTextures.info0[0], baseTextureIndex + 1);

  const center = sampleClientDetailWorld(layers, 7500, 17500);
  assert.ok(center);
  assert.equal(center.sourceLayer, 0);
  assert.equal(center.sourceZoneId, '100');
  assert.deepEqual(center.uv0, [0.5, 0.5]);
  assert.equal(center.rowIndex, 55);
  assert.equal(center.chunkX, 5);
  assert.equal(center.chunkY, 5);
  assert.equal(center.localTileX, 0);
  assert.equal(center.localTileY, 0);
  assert.deepEqual(center.uv1, [0, 0]);

  const fractional = sampleClientDetailWorld(layers, 7503.90625, 17503.90625);
  assert.ok(fractional);
  assert.equal(fractional.localTileX, 0);
  assert.equal(fractional.localTileY, 0);
  assert.deepEqual(fractional.uv1, [0.0625, 0.0625]);

  const imageTopLeft = sampleClientDetailWorld(layers, 5000, 15000);
  assert.ok(imageTopLeft);
  assert.deepEqual(imageTopLeft.uv0, [0, 0]);
  assert.deepEqual(
    [
      imageTopLeft.chunkX,
      imageTopLeft.chunkY,
      imageTopLeft.localTileX,
      imageTopLeft.localTileY,
    ],
    [0, 0, 0, 0],
  );

  const legacyYUpSample = sampleClientDetailWorld(layers, 5000, 20000);
  assert.ok(legacyYUpSample);
  assert.deepEqual(legacyYUpSample.uv0, [0, 1]);
  assert.deepEqual(
    [
      legacyYUpSample.chunkX,
      legacyYUpSample.chunkY,
      legacyYUpSample.localTileX,
      legacyYUpSample.localTileY,
    ],
    [0, 9, 0, 63],
  );

  const imageBottomRight = sampleClientDetailWorld(layers, 10000, 20000);
  assert.ok(imageBottomRight);
  assert.deepEqual(imageBottomRight.uv0, [1, 1]);
  assert.equal(imageBottomRight.localTileX, 63);
  assert.equal(imageBottomRight.localTileY, 63);
  assert.equal(sampleClientDetailWorld(layers, 12500, 12500), null);

  const fallbackWorld = WORLDS.get('499');
  assert.ok(fallbackWorld?.clientDetail);
  const fallbackLayers = resolveClientDetailRuntimeLayers(fallbackWorld);
  assert.equal(fallbackLayers.length, 11);
  assert.deepEqual(
    fallbackLayers.map((layer) => layer.sourceZoneId),
    ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410'],
  );
  assert.deepEqual(fallbackWorld.clientDetail.lightingZoneIds, []);
  const fallbackTextureLayers = mapClientDetailTextureLayers(
    fallbackWorld.clientDetail.detailTextureIds,
    fallbackWorld.clientDetail.decalKeys,
    fallbackWorld.clientDetail.lightingZoneIds,
  );
  assert.equal(fallbackTextureLayers.lightingAssets.length, 0);
  assert.ok(
    Array.from(buildClientDetailDataTextures(
      fallbackLayers,
      fallbackTextureLayers,
    ).lightingLayerIndices).every((layerIndex) => layerIndex === -1),
  );
});

test('真实 detail 与 decal DDS 可组成带完整 mip 的压缩纹理数组', () => {
  const detail157 = fs.readFileSync(
    path.join(projectRoot, 'imports/gayax-client/detail/detailmap/157.dds'),
  );
  const detail318 = fs.readFileSync(
    path.join(projectRoot, 'imports/gayax-client/detail/detailmap/318.dds'),
  );
  const inspected = inspectClientDetailDds(detail157);
  assert.deepEqual(
    {
      width: inspected.width,
      height: inspected.height,
      mipMapCount: inspected.mipMapCount,
      fourCC: inspected.fourCC,
      bytes: inspected.bytes.byteLength,
    },
    {
      width: 512,
      height: 512,
      mipMapCount: 10,
      fourCC: 'DXT1',
      bytes: 174904,
    },
  );
  const payload = buildCompressedTextureArrayPayload([detail157, detail318]);
  assert.equal(payload.layerCount, 2);
  assert.equal(payload.levels.length, 10);
  assert.equal(payload.levels[0].data.byteLength, 2 * (512 * 512 / 2));
  assert.equal(payload.levels.at(-1).width, 1);
  assert.equal(payload.levels.at(-1).height, 1);
  assert.equal(payload.levels.at(-1).data.byteLength, 16);

  const decal = fs.readFileSync(
    path.join(projectRoot, 'imports/gayax-client/detail/decal/decal101_1.dds'),
  );
  const decalInspected = inspectClientDetailDds(decal);
  assert.equal(decalInspected.width, 1024);
  assert.equal(decalInspected.height, 1024);
  assert.equal(decalInspected.mipMapCount, 11);
  assert.equal(decalInspected.fourCC, 'DXT5');

  assert.throws(
    () => buildCompressedTextureArrayPayload([detail157, decal]),
    /尺寸、mip 或 DDS 格式不一致/,
  );
});
