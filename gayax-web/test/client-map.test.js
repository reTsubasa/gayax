import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_TOB_ENV_MATRIX_BYTES,
  CLIENT_TOB_RECORD_BYTES,
  parseClientTob,
  parseDdsHeader,
  parsePngHeader,
  summarizeTobTypeCounts,
} from '../src/client-map-format.js';
import { createApplication } from '../src/server.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function tobRecord({
  type = 0,
  id = 0,
  flags = 0,
  x = 0,
  y = 0,
  z = 0,
  transformA = 0,
  transformB = 1,
  boundExtent = 0,
} = {}) {
  const buffer = Buffer.alloc(CLIENT_TOB_RECORD_BYTES);
  buffer.writeUInt32LE(type, 0);
  buffer.writeUInt16LE(id, 4);
  buffer.writeUInt16LE(flags, 6);
  buffer.writeFloatLE(x, 8);
  buffer.writeFloatLE(y, 12);
  buffer.writeFloatLE(z, 16);
  buffer.writeFloatLE(transformA, 20);
  buffer.writeFloatLE(transformB, 24);
  buffer.writeFloatLE(boundExtent, 28);
  return buffer;
}

async function request(baseUrl, route, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: response.status,
    data: await response.json(),
  };
}

test('TOB 解析已知对象类型、保留未知类型原始字节并识别 #ENV', () => {
  const known = tobRecord({
    type: 3,
    id: 328,
    flags: 0x8002,
    x: 235004,
    y: 535002,
    z: -12.5,
    transformA: 0.25,
    transformB: 1.5,
    boundExtent: 42.75,
  });
  const unknown = tobRecord({
    type: 100,
    id: 43,
    flags: 7,
    x: 2,
    y: 3,
    z: 4,
  });
  const parsed = parseClientTob(Buffer.concat([known, unknown]));
  assert.equal(parsed.kind, 'records');
  assert.equal(parsed.recordBytes, 32);
  assert.equal(parsed.records.length, 2);
  assert.deepEqual(parsed.records[0], {
    index: 0,
    offset: 0,
    type: 3,
    id: 328,
    flags: 0x8002,
    flagsLowByte: 2,
    flagsHighBitSet: true,
    layout: 'types-0-7-confirmed',
    fields: {
      clientWorldX: 235004,
      clientWorldY: 535002,
      elevation: -12.5,
      transformA: 0.25,
      transformB: 1.5,
      boundExtent: 42.75,
    },
    rawHex: known.toString('hex'),
  });
  assert.equal(parsed.records[1].layout, 'unresolved-type-layout');
  assert.equal(parsed.records[1].fields, null);
  assert.equal(parsed.records[1].rawHex, unknown.toString('hex'));
  assert.deepEqual(summarizeTobTypeCounts(parsed.records), { 3: 1, 100: 1 });
  assert.throws(() => parseClientTob(Buffer.alloc(31)), /不能被 32 字节/);

  const envMagic = Buffer.from('#ENV', 'ascii');
  const matrix = Buffer.alloc(CLIENT_TOB_ENV_MATRIX_BYTES, 0xaa);
  const env = parseClientTob(Buffer.concat([envMagic, matrix, Buffer.alloc(4)]));
  assert.equal(env.kind, 'environment');
  assert.equal(env.records.length, 0);
  assert.equal(env.matrixBytes, 320);
  assert.equal(env.environmentMatrixHex.length, 640);
  assert.equal(env.trailingBytes, 4);
  assert.throws(
    () => parseClientTob(Buffer.concat([envMagic, Buffer.alloc(319)])),
    /#ENV 环境矩阵被截断/,
  );
});

test('真实地图导入产物包含 39 个 TOB、30 张底图、现代区拼合层与证据边界', () => {
  const metadataPath = path.join(projectRoot, 'imports', 'gayax-client-map.json');
  const manifestPath = path.join(
    projectRoot,
    'imports',
    'gayax-client-map.manifest.json',
  );
  const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(metadata.schema, 1);
  assert.equal(metadata.source, 'client-grs-resource-layer');
  assert.deepEqual(metadata.format, {
    tobRecordBytes: 32,
    tobKnownObjectTypes: [0, 1, 2, 3, 4, 6, 7],
    tobUnknownTypes: [10, 100],
    tobEnvironmentMagic: '#ENV',
    tobEnvironmentMatrixBytes: 320,
  });
  assert.equal(
    metadata.evidence.clientBinaryExpectedSha256,
    '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  );
  assert.equal(metadata.evidence.clientBinary.sha256, metadata.evidence.clientBinaryExpectedSha256);
  assert.deepEqual(metadata.summary.tobTypeCounts, {
    0: 1972,
    1: 193,
    2: 830,
    3: 5864,
    4: 1147,
    6: 10,
    7: 3488,
    10: 636,
    100: 315,
  });
  assert.equal(metadata.summary.tobEntries, 39);
  assert.equal(metadata.summary.tobRecords, 14455);
  assert.equal(metadata.summary.tobDecodedBytes, 462560);
  assert.equal(metadata.summary.tobEnvironmentFiles, 0);
  assert.equal(metadata.summary.playableZoneCount, 17);
  assert.equal(metadata.summary.playableTobZoneCount, 10);
  assert.equal(metadata.summary.playableTobRecords, 1213);
  assert.deepEqual(metadata.summary.playableMissingTobZoneIds, [
    '122', '199', '299', '322', '399', '499', '599',
  ]);
  assert.deepEqual(
    metadata.tobZones.filter((zone) => zone.playable).map((zone) => zone.zoneId),
    ['120', '121', '131', '220', '221', '222', '320', '321', '410', '520'],
  );
  assert.equal(metadata.summary.mapPngEntries, 30);
  assert.equal(metadata.summary.mapDdsEntries, 125);
  assert.equal(metadata.summary.mapDdsBaseEntries, 30);
  assert.equal(metadata.summary.mapDdsDecalEntries, 76);
  assert.equal(metadata.summary.mapDdsLgEntries, 19);
  assert.deepEqual(metadata.summary.playableBaseMapZoneIds, ['410']);
  assert.deepEqual(metadata.summary.importedBaseMapZoneIds, [
    '100', '101', '102', '103', '104',
    '200', '201', '202', '203', '204',
    '300', '301', '302', '303', '304',
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410',
    '500', '501', '502', '503',
  ]);
  assert.deepEqual(metadata.summary.worldBaseMapIds, [
    '199', '299', '399', '410', '499', '599',
  ]);
  assert.equal(metadata.summary.worldBaseMapLayerCount, 30);
  const world499 = metadata.worldBaseMaps.find((entry) => entry.worldZoneId === '499');
  assert.deepEqual(
    world499.layers.map((layer) => layer.sourceZoneId),
    ['400', '401', '402', '403', '404', '405', '406', '407', '408', '409'],
  );
  assert.equal(world499.layers.some((layer) => layer.sourceZoneId === '410'), false);
  const world199 = metadata.worldBaseMaps.find((entry) => entry.worldZoneId === '199');
  assert.deepEqual(
    world199.layers.map((layer) => layer.sourceZoneId),
    ['100', '101', '102', '103', '104'],
  );
  assert.deepEqual(world199.layers[0].localRect, {
    x: 5000,
    y: 15000,
    width: 5000,
    height: 5000,
  });
  assert.equal(
    world199.policy,
    'legacy-zone-bounds-to-modern-world-y-down',
  );
  assert.match(world199.evidence.orientation, /世界 Y 增大对应图像底部/);
  assert.equal(world199.coverage.coverageRatio, 0.625);

  assert.deepEqual(metadata.packages.info.entries.length, 39);
  assert.equal(metadata.packages.info.sha256, 'aff0d9b8a6d1c25a6945126ffe146cd275349e6db54c4003a134df2952d0af23');
  assert.equal(metadata.packages.mapPng.sha256, 'c6ccd66b9a96e60d8b887404c92a1d95812c6297628d4b02df1b325a7efbfbc1');
  assert.equal(metadata.packages.mapDds.sha256, '852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2');
  assert.deepEqual(metadata.packages.mapDds.inventory.baseZoneIds, [
    '100', '101', '102', '103', '104',
    '200', '201', '202', '203', '204',
    '300', '301', '302', '303', '304',
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410',
    '500', '501', '502', '503',
  ]);
  assert.equal(metadata.packages.mapDds.inventory.lgZoneIds.includes('410'), false);
  assert.equal(metadata.packages.mapDds.inventory.decalZoneIds.includes('410'), false);

  let totalTobBytes = 0;
  for (const zone of metadata.tobZones) {
    const filePath = path.join(projectRoot, zone.output);
    const data = fs.readFileSync(filePath);
    assert.equal(data.length, zone.bytes);
    assert.equal(data.length % 32, 0);
    assert.equal(sha256(data), zone.sha256);
    totalTobBytes += data.length;
  }
  assert.equal(totalTobBytes, 462560);

  const map = metadata.maps.find((candidate) => candidate.id === '410');
  assert.equal(map.id, '410');
  assert.equal(map.name, '自由城市 妮塔');
  assert.equal(map.basePng.entryName, '/base410.png');
  assert.deepEqual(map.basePng.file, {
    path: 'imports/gayax-client/map/base410.png',
    bytes: 1239069,
    sha256: '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff',
  });
  assert.deepEqual(map.basePng.header, {
    width: 1024,
    height: 1024,
    bitDepth: 8,
    colorType: 2,
    compression: 0,
    filter: 0,
    interlace: 0,
  });
  const pngPath = path.join(projectRoot, map.basePng.file.path);
  const png = fs.readFileSync(pngPath);
  assert.equal(png.length, map.basePng.file.bytes);
  assert.equal(sha256(png), map.basePng.file.sha256);
  assert.deepEqual(parsePngHeader(png), map.basePng.header);

  assert.equal(map.baseDds.entryName, '/base410.dds');
  assert.deepEqual(map.baseDds.file, {
    path: 'imports/gayax-client/map/base410.dds',
    bytes: 699192,
    sha256: '98c9bb92ef34caabbc0632cbf2da8c5a68736323dcc657098d23de05015b3b88',
  });
  const ddsPath = path.join(projectRoot, map.baseDds.file.path);
  const dds = fs.readFileSync(ddsPath);
  assert.equal(dds.length, map.baseDds.file.bytes);
  assert.equal(sha256(dds), map.baseDds.file.sha256);
  assert.deepEqual(parseDdsHeader(dds), map.baseDds.header);
  assert.equal(map.baseDds.header.width, 1024);
  assert.equal(map.baseDds.header.height, 1024);
  assert.equal(map.baseDds.header.mipMapCount, 11);
  assert.equal(map.baseDds.header.fourCC, 'DXT1');

  assert.equal(map.tob.entryName, '/z410.tob');
  assert.equal(map.tob.file.bytes, 960);
  assert.equal(map.tob.file.sha256, '50f97d69a3e347597395c8764f7d16520d80f9dde12de724d346101f6f33d697');
  assert.equal(map.tob.recordCount, 30);
  assert.deepEqual(map.tob.typeCounts, { 0: 9, 3: 6, 4: 7, 100: 8 });
  assert.equal(map.tob.records.length, 30);
  assert.equal(map.tob.records.filter((record) => record.fields !== null).length, 22);
  assert.equal(map.tob.records.filter((record) => record.fields === null).length, 8);
  assert.deepEqual(
    {
      ...map.tob.records[0].fields,
      clientWorldX: Math.round(map.tob.records[0].fields.clientWorldX),
      clientWorldY: Math.round(map.tob.records[0].fields.clientWorldY),
      elevation: Math.round(map.tob.records[0].fields.elevation * 1024) / 1024,
    },
    {
      clientWorldX: 235004,
      clientWorldY: 535002,
      elevation: 0.0009765625,
      transformA: 0,
      transformB: 1,
      boundExtent: map.tob.records[0].fields.boundExtent,
    },
  );
  assert.equal(map.tob.records[0].type, 4);
  assert.equal(map.tob.records[0].id, 84);
  assert.deepEqual(map.ddsLayers, {
    decalAvailable: false,
    lightingAvailable: false,
    decalComposited: false,
    lightingComposited: false,
  });
  assert.equal(map.presentation.mode, 'raw-original-base-png');
  assert.equal(map.presentation.pixelMappingStatus, 'B-inferred');
  assert.equal(map.presentation.pixelMapping.basis, 'B-inferred');
  assert.equal(map.presentation.pixelMapping.orientation, 'world-y-down');
  assert.match(map.presentation.note, /Y-down/);
  assert.equal(map.presentation.tobOverlayApplied, false);
  assert.equal(map.presentation.baseMapDisplayed, true);

  const legacy410 = fs.readFileSync(
    path.join(projectRoot, 'imports', 'gayax-client', 'zone', 'info', 'z410.tob'),
  );
  assert.equal(sha256(legacy410), map.tob.file.sha256);

  const metadataBytes = fs.readFileSync(metadataPath);
  assert.equal(manifest.output, 'imports/gayax-client-map.json');
  assert.equal(manifest.outputBytes, metadataBytes.length);
  assert.equal(manifest.outputSha256, sha256(metadataBytes));
  assert.equal(manifest.inputs.length, 99);
  assert.equal(manifest.sources.length, 3);
  assert.equal(
    manifest.inputs.filter((entry) => entry.package === 'Resource/Zone/info.grs').length,
    39,
  );
});

test('地图 API 暴露原始底图、TOB 统计并保持未对齐边界', async () => {
  const app = createApplication({
    dbPath: ':memory:',
    logger: { error() {} },
  });
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    const unauthorized = await request(baseUrl, '/api/client-map');
    assert.equal(unauthorized.status, 401);

    const registration = await request(baseUrl, '/api/register', {
      method: 'POST',
      body: {
        username: 'map_tester',
        displayName: '地图测试',
        password: 'test-password-123',
      },
    });
    assert.equal(registration.status, 201);
    const token = registration.data.token;

    const overviewResponse = await request(baseUrl, '/api/client-map', { token });
    assert.equal(overviewResponse.status, 200);
    assert.equal(overviewResponse.data.summary.tobEntries, 39);
    assert.equal(overviewResponse.data.summary.tobRecords, 14455);
    assert.equal(overviewResponse.data.maps.length, 30);
    assert.equal(overviewResponse.data.worldBaseMaps.length, 6);
    assert.equal(overviewResponse.data.summary.worldBaseMapLayerCount, 30);
    const map410 = overviewResponse.data.maps.find((map) => map.id === '410');
    assert.equal(map410.id, '410');
    assert.equal(
      map410.basePng.assetUrl,
      '/api/client-map/assets/base410.png',
    );
    assert.equal(map410.tob.records.length, 30);
    assert.equal(map410.presentation.tobOverlayApplied, false);

    const pngResponse = await fetch(
      `${baseUrl}${map410.basePng.assetUrl}`,
    );
    assert.equal(pngResponse.status, 200);
    assert.equal(pngResponse.headers.get('content-type'), 'image/png');
    const png = Buffer.from(await pngResponse.arrayBuffer());
    assert.equal(png.length, 1239069);
    assert.equal(sha256(png), '1ac501de9e075e024beaa01802cda75b1baecc7e4c80f23f0a808126effbf8ff');

    const ddsHead = await fetch(
      `${baseUrl}${map410.baseDds.assetUrl}`,
      { method: 'HEAD' },
    );
    assert.equal(ddsHead.status, 200);
    assert.equal(ddsHead.headers.get('content-type'), 'image/vnd-ms.dds');
    assert.equal(Number(ddsHead.headers.get('content-length')), 699192);

    const missingAsset = await fetch(
      `${baseUrl}/api/client-map/assets/base199.png`,
    );
    assert.equal(missingAsset.status, 404);

    const worldsResponse = await request(baseUrl, '/api/worlds', { token });
    assert.equal(worldsResponse.status, 200);
    const world410 = worldsResponse.data.worlds.find((world) => world.id === '410');
    const world199 = worldsResponse.data.worlds.find((world) => world.id === '199');
    const world499 = worldsResponse.data.worlds.find((world) => world.id === '499');
    const world120 = worldsResponse.data.worlds.find((world) => world.id === '120');
    const world122 = worldsResponse.data.worlds.find((world) => world.id === '122');
    assert.equal(world410.clientMap.status, 'raw-base-map');
    assert.equal(world410.clientMap.basePng.header.width, 1024);
    assert.equal(world410.clientMap.tob.recordCount, 30);
    assert.equal(world410.clientMap.presentation.tobOverlayApplied, false);
    assert.equal(world199.clientMap.status, 'base-map-mosaic');
    assert.equal(world199.clientMap.baseMapLayers.length, 5);
    assert.equal(world199.clientMap.baseMapCoverage.coverageRatio, 0.625);
    assert.equal(world499.clientMap.baseMapLayers.length, 10);
    assert.equal(
      world499.clientMap.baseMapLayers.some((layer) => layer.sourceZoneId === '410'),
      false,
    );
    assert.equal(world120.clientMap.status, 'tob-only');
    assert.equal(world120.clientMap.tob.recordCount, 436);
    assert.equal(world120.clientMap.basePng, null);
    assert.equal(world122.clientMap, null);

    const contentResponse = await request(
      baseUrl,
      '/api/worlds/410/content?spawnLimit=1',
      { token },
    );
    assert.equal(contentResponse.status, 200);
    assert.equal(contentResponse.data.clientMap.basePng.entryName, '/base410.png');
    assert.equal(contentResponse.data.clientMap.tob.recordCount, 30);

    const referenceResponse = await request(baseUrl, '/api/reference', { token });
    assert.equal(referenceResponse.status, 200);
    assert.equal(referenceResponse.data.summary.maps.withClientBaseMap, 6);
    assert.equal(referenceResponse.data.summary.maps.clientBaseMapLayerCount, 30);
    assert.equal(referenceResponse.data.summary.maps.withClientTob, 10);
    assert.equal(referenceResponse.data.summary.maps.clientTobRecords, 1213);
    assert.equal(
      referenceResponse.data.maps.find((map) => map.id === '410')
        .clientMap.basePng.entryName,
      '/base410.png',
    );
    assert.equal(
      referenceResponse.data.maps.find((map) => map.id === '120')
        .clientMap.tob.entryName,
      '/z120.tob',
    );
  } finally {
    await app.close();
  }
});
