import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import {
  CLIENT_TERRAIN_GRASS_BYTES,
  CLIENT_TERRAIN_HEIGHT_BYTES,
  CLIENT_TERRAIN_LAYER_BYTES,
  CLIENT_TERRAIN_VERTICES_PER_CHUNK,
  composeClientTerrain,
  composeClientGrass,
  decodeClientAuxiliaryField,
  decodeClientHeightChunk,
  describeClientTByte,
  expandClientLayerChunk,
  parseClientGrassAtlasConfig,
  parseClientTerrainChunkName,
  parseClientGrassChunk,
  readClientTByte,
  resolveClientGrassAtlasRegion,
  sampleClientAuxiliaryField,
  selectClientAuxiliaryHeight,
} from '../src/client-terrain-format.js';
import {
  compareAlignedClientServerTerrain,
  createClientTerrainWorldMapping,
} from '../src/client-world-alignment.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function heightChunk(base) {
  const buffer = Buffer.alloc(CLIENT_TERRAIN_HEIGHT_BYTES);
  for (let index = 0; index < CLIENT_TERRAIN_VERTICES_PER_CHUNK ** 2; index += 1) {
    buffer.writeUInt16LE(base + index, index * 2);
  }
  return buffer;
}

function constantHeightChunk(value) {
  const buffer = Buffer.alloc(CLIENT_TERRAIN_HEIGHT_BYTES);
  for (let offset = 0; offset < buffer.length; offset += 2) {
    buffer.writeUInt16LE(value, offset);
  }
  return buffer;
}

function validatePngDataUrl(dataUrl) {
  const prefix = 'data:image/png;base64,';
  assert.ok(dataUrl.startsWith(prefix));
  const png = Buffer.from(dataUrl.slice(prefix.length), 'base64');
  assert.deepEqual(png.subarray(0, 8), Buffer.from('89504e470d0a1a0a', 'hex'));
  let offset = 8;
  let width = 0;
  let height = 0;
  const compressed = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.subarray(offset + 4, offset + 8).toString('ascii');
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (type === 'IDAT') {
      compressed.push(data);
    }
    offset += length + 12;
  }
  const scanlines = zlib.inflateSync(Buffer.concat(compressed));
  assert.equal(scanlines.length, (width * 3 + 1) * height);
  return { width, height };
}

test('客户端区块名称解析出类型与四位坐标', () => {
  assert.deepEqual(parseClientTerrainChunkName('/h09901090.raw'), {
    kind: 'h',
    x: 990,
    y: 1090,
    z: 0,
  });
  assert.equal(parseClientTerrainChunkName('/grass09901090.raw').kind, 'grass');
  assert.equal(parseClientTerrainChunkName('/h0990109.raw'), null);
});

test('客户端 65x65 高度块按小端 uint16 解码', () => {
  const buffer = heightChunk(10000);
  const decoded = decodeClientHeightChunk(buffer);
  assert.equal(decoded.length, 65 * 65);
  assert.deepEqual(Array.from(decoded.subarray(0, 4)), [10000, 10001, 10002, 10003]);
  assert.equal(decoded.at(-1), 14224);
  assert.throws(() => decodeClientHeightChunk(buffer.subarray(0, 100)), /长度不符/);
});

test('客户端 t 字节保留原值并拆出已确认位域', () => {
  assert.deepEqual(describeClientTByte(0xff), {
    raw: 255,
    bit7: true,
    bit6: true,
    upper3: 7,
    lower3: 7,
  });
  assert.deepEqual(describeClientTByte(0x35), {
    raw: 0x35,
    bit7: false,
    bit6: false,
    upper3: 6,
    lower3: 5,
  });
  const grid = Buffer.from([0, 0x80, 0x40, 0xc0]);
  assert.equal(readClientTByte(grid, 2, 2, 1, 0).bit7, true);
  assert.equal(readClientTByte(grid, 2, 2, 0, 1).bit6, true);
  assert.equal(readClientTByte(grid, 2, 2, 2, 0), null);
  assert.throws(() => readClientTByte(grid.subarray(1), 2, 2, 0, 0), /长度不符/);
});

test('客户端 lay 只展开低四位并忽略高四位', () => {
  const withHigh = Buffer.alloc(CLIENT_TERRAIN_LAYER_BYTES);
  const withoutHigh = Buffer.alloc(CLIENT_TERRAIN_LAYER_BYTES);
  withHigh[0] = 0xff;
  withHigh[1] = 0xa5;
  withoutHigh[0] = 0x0f;
  withoutHigh[1] = 0x05;
  const expanded = expandClientLayerChunk(withHigh);
  assert.equal(expanded.length, 256);
  assert.deepEqual(Array.from(expanded.subarray(0, 8)), [1, 1, 1, 1, 1, 0, 1, 0]);
  assert.deepEqual(expandClientLayerChunk(withHigh), expandClientLayerChunk(withoutHigh));
  assert.throws(() => expandClientLayerChunk(Buffer.alloc(63)), /长度不符/);
});

test('客户端 grass 仅接受已确认字节条件并换算世界坐标', () => {
  const buffer = Buffer.alloc(CLIENT_TERRAIN_GRASS_BYTES);
  buffer[0] = 0x80;
  buffer[1] = 0x93;
  buffer[2] = 0x94;
  buffer[128] = 0x7f;
  assert.deepEqual(parseClientGrassChunk(buffer, 1002, 1003), [
    { x: 20000, y: 30000, code: 0 },
    { x: 20078.125, y: 30000, code: 19 },
  ]);
  const chunks = [
    { x: 2, y: 1, data: buffer },
    { x: 1001, y: 1000, data: Buffer.alloc(CLIENT_TERRAIN_GRASS_BYTES, 0x80) },
  ];
  assert.equal(composeClientGrass(chunks)[0].x, -9980000);
  assert.throws(
    () => composeClientGrass([chunks[0], { ...chunks[0] }]),
    /重复 grass 区块/,
  );
  assert.throws(() => parseClientGrassChunk(Buffer.alloc(100), 1, 1), /长度不符/);
});

test('客户端 grass 图集配置按 code 顺序解析六个整数并忽略大小写归档名', () => {
  const parsed = parseClientGrassAtlasConfig(Buffer.from(
    [
      'sheet_a.PNG 10 20 2',
      '0 0 5 6 1 2',
      '5 7 10 20 4 0',
      'sheet_b.png 8 8 1',
      '1 2 7 8 0 3',
      '--END--',
    ].join('\r\n'),
  ));
  assert.equal(parsed.profiles.length, 2);
  assert.deepEqual(parsed.profiles[0], {
    key: 'sheet_a',
    sheetName: 'sheet_a.PNG',
    width: 10,
    height: 20,
    regions: [
      {
        code: 0,
        bounds: { minX: 0, minY: 0, maxX: 5, maxY: 6, width: 5, height: 6 },
        flags: [1, 2],
      },
      {
        code: 1,
        bounds: { minX: 5, minY: 7, maxX: 10, maxY: 20, width: 5, height: 13 },
        flags: [4, 0],
      },
    ],
  });
  assert.deepEqual(resolveClientGrassAtlasRegion(parsed.profiles[0], 1), {
    requestedCode: 1,
    regionIndex: 1,
    clamped: false,
    region: parsed.profiles[0].regions[1],
  });
  assert.equal(resolveClientGrassAtlasRegion(parsed.profiles[0], 9).regionIndex, 1);
  assert.equal(resolveClientGrassAtlasRegion(parsed.profiles[0], 9).clamped, true);
  assert.equal(resolveClientGrassAtlasRegion(parsed.profiles[0], -3).regionIndex, 0);
  assert.throws(
    () => parseClientGrassAtlasConfig(Buffer.from('sheet.png 4 4 1\r\n0 0 5 4 0 0\r\n--END--')),
    /越界/,
  );
  assert.throws(
    () => parseClientGrassAtlasConfig(Buffer.from('sheet.png 4 4 1\r\n0 0 4 4 0 0')),
    /缺少 --END--/,
  );
});

test('客户端 w/f 辅助表面执行双线性插值、减偏置并按存在性回退', () => {
  const raw = Buffer.alloc(8);
  [10000, 10004, 10008, 10012].forEach((value, index) => {
    raw.writeUInt16LE(value, index * 2);
  });
  const field = decodeClientAuxiliaryField(raw, 2, 2);
  assert.equal(sampleClientAuxiliaryField(field, 0.5, 0.5), 6);
  assert.equal(sampleClientAuxiliaryField(field, 1, 1), 12);
  const flatRaw = Buffer.alloc(8);
  for (let offset = 0; offset < flatRaw.length; offset += 2) {
    flatRaw.writeUInt16LE(10010, offset);
  }
  const flat = decodeClientAuxiliaryField(flatRaw, 2, 2);
  assert.equal(selectClientAuxiliaryHeight({ f: field, w: flat }, 0.5, 0.5), 6);
  assert.equal(selectClientAuxiliaryHeight({ f: null, w: flat }, 0.5, 0.5), 10);
  const zero = decodeClientAuxiliaryField(Buffer.alloc(8), 2, 2);
  assert.equal(selectClientAuxiliaryHeight({ f: zero, w: flat }, 0.5, 0.5), 10);
  assert.throws(() => sampleClientAuxiliaryField(field, 2, 0), /越界/);
  assert.throws(() => decodeClientAuxiliaryField(Buffer.alloc(4), 2, 2), /长度不符/);
});

test('客户端区块按 x 快轴拼合，重复接缝必须一致', () => {
  const makeChunks = (rightHeight) => {
    const chunks = [];
    for (const [x, height] of [[10, 10001], [11, rightHeight]]) {
      chunks.push({ kind: 'h', x, y: 20, z: 0, data: constantHeightChunk(height) });
      chunks.push({ kind: 'w', x, y: 20, z: 0, data: constantHeightChunk(5) });
      chunks.push({ kind: 't', x, y: 20, z: 0, data: Buffer.alloc(4096, x - 9) });
      chunks.push({ kind: 'lay', x, y: 20, z: 0, data: Buffer.alloc(64, x - 10) });
    }
    return chunks;
  };

  const composed = composeClientTerrain(makeChunks(10001));
  assert.deepEqual(composed.bounds, {
    minX: 10,
    maxX: 11,
    minY: 20,
    maxY: 20,
    width: 2,
    height: 1,
  });
  assert.deepEqual(composed.tiles, { width: 128, height: 64 });
  assert.deepEqual(composed.vertices, { width: 129, height: 65, seamOverlaps: 65 });
  assert.equal(composed.tRaw[0], 1);
  assert.equal(composed.tRaw[64], 2);
  assert.equal(composed.layerRaw[0], 0);
  assert.equal(composed.layerRaw[64], 1);
  assert.throws(() => composeClientTerrain(makeChunks(10002)), /接缝不一致/);
});

test('缺少 w 区块时仍可拼合 h、t 与 lay，并明确返回无 w', () => {
  const chunks = [
    { kind: 'h', x: 10, y: 20, z: 0, data: constantHeightChunk(10001) },
    { kind: 't', x: 10, y: 20, z: 0, data: Buffer.alloc(4096, 0x80) },
    { kind: 'lay', x: 10, y: 20, z: 0, data: Buffer.alloc(64, 2) },
  ];
  const composed = composeClientTerrain(chunks);
  assert.equal(composed.wRaw, null);
  assert.deepEqual(composed.entryCount, { h: 1, w: 0, t: 1 });
  assert.equal(composed.heightRaw.length, 65 * 65 * 2);
  assert.equal(composed.tRaw.length, 64 * 64);
  assert.equal(composed.layerRaw.length, 64);
});

test('真实 Zone 100 客户端区块保留高度、w、t 与 lay 原始字段', () => {
  const metadata = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'imports', 'gayax-client-terrain.json'), 'utf8'),
  );
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(projectRoot, 'imports', 'gayax-client-terrain.manifest.json'),
      'utf8',
    ),
  );
  const zone = metadata.zones[0];
  assert.equal(zone.id, '100');
  assert.deepEqual(zone.chunkGrid, {
    minX: 990,
    maxX: 999,
    minY: 1090,
    maxY: 1099,
    width: 10,
    height: 10,
  });
  assert.deepEqual(zone.tiles, { width: 640, height: 640 });
  assert.deepEqual(zone.vertices, { width: 641, height: 641, seamOverlaps: 11619 });
  assert.deepEqual(zone.heightStats, {
    samples: 410881,
    minRaw: 7656,
    maxRaw: 18106,
    nonBaseCount: 16676,
  });
  assert.deepEqual({
    bytes: zone.tStats.bytes,
    min: zone.tStats.min,
    max: zone.tStats.max,
    uniqueValues: zone.tStats.uniqueValues,
  }, {
    bytes: 409600,
    min: 0,
    max: 255,
    uniqueValues: 3,
  });
  assert.equal(zone.tStats.bit7Count, 6025);
  assert.equal(zone.tStats.bit6Count, 6025);
  assert.deepEqual(zone.tStats.lower3Counts, [
    320213, 0, 0, 0, 0, 0, 83362, 6025,
  ]);
  assert.equal(zone.layerStats.activeChannelValues, 651);
  assert.equal(zone.layerStats.highNibbleIgnoredCount, 0);
  assert.deepEqual(zone.layerStats.lowNibbleCounts, [
    5999, 14, 49, 47, 48, 0, 0, 0, 67, 4, 1, 13, 147, 3, 5, 3,
  ]);
  assert.equal(zone.wStats.minHeight, -10000);
  assert.equal(zone.wStats.maxHeight, -363);
  assert.equal(manifest.counts.zones, 2);
  assert.equal(manifest.counts.chunks, 797);
  assert.equal(manifest.inputs.length, 797);
  assert.equal(manifest.inputs.filter((entry) => entry.kind === 'h').length, 200);
  assert.equal(manifest.inputs.filter((entry) => entry.kind === 'w').length, 100);
  assert.equal(manifest.inputs.filter((entry) => entry.kind === 't').length, 200);
  assert.equal(manifest.inputs.filter((entry) => entry.kind === 'lay').length, 200);
  assert.equal(manifest.inputs.filter((entry) => entry.kind === 'grass').length, 97);
  assert.deepEqual(validatePngDataUrl(zone.preview.dataUrl), { width: 320, height: 320 });
  assert.deepEqual(validatePngDataUrl(zone.derivedPreviews.t.dataUrl), {
    width: 320,
    height: 320,
  });
  assert.deepEqual(validatePngDataUrl(zone.derivedPreviews.layer.dataUrl), {
    width: 320,
    height: 320,
  });

  assert.equal(metadata.samples.grass.zoneId, '101');
  assert.equal(metadata.samples.grass.stats.records, 36323);
  assert.deepEqual(metadata.samples.grass.chunkGrid, {
    minX: 980,
    maxX: 989,
    minY: 1085,
    maxY: 1094,
    width: 10,
    height: 10,
  });
  assert.equal(metadata.samples.grass.stats.codeCounts.length, 20);
  assert.equal(
    metadata.samples.grass.stats.codeCounts.reduce((total, count) => total + count, 0),
    36323,
  );
  const grassRaw = fs.readFileSync(path.join(projectRoot, metadata.samples.grass.files.blocks.path));
  const grassIndex = JSON.parse(
    fs.readFileSync(path.join(projectRoot, metadata.samples.grass.files.index.path), 'utf8'),
  );
  assert.equal(grassRaw.length, 100 * CLIENT_TERRAIN_GRASS_BYTES);
  assert.equal(grassIndex.blocks.length, 100);
  assert.equal(
    parseClientGrassChunk(
      grassRaw.subarray(0, CLIENT_TERRAIN_GRASS_BYTES),
      grassIndex.blocks[0].x,
      grassIndex.blocks[0].y,
    ).length,
    composeClientGrass([{
      x: grassIndex.blocks[0].x,
      y: grassIndex.blocks[0].y,
      data: grassRaw.subarray(0, CLIENT_TERRAIN_GRASS_BYTES),
    }]).length,
  );
  const atlas = metadata.samples.grass.atlas;
  assert.equal(atlas.profiles.length, 4);
  assert.deepEqual(
    atlas.profiles.map((profile) => [
      profile.key,
      profile.width,
      profile.height,
      profile.regions.length,
    ]),
    [
      ['ge_grass', 256, 512, 20],
      ['es_grass', 256, 512, 20],
      ['el_grass', 256, 512, 19],
      ['pk_grass', 256, 512, 20],
    ],
  );
  assert.deepEqual(atlas.profiles[0].regions[0], {
    code: 0,
    bounds: {
      minX: 0,
      minY: 0,
      maxX: 77,
      maxY: 66,
      width: 77,
      height: 66,
    },
    flags: [0, 1],
  });
  for (const profile of atlas.profiles) {
    const png = fs.readFileSync(path.join(projectRoot, profile.asset.path));
    assert.deepEqual(png.subarray(0, 8), Buffer.from('89504e470d0a1a0a', 'hex'));
    assert.equal(png.readUInt32BE(16), profile.width);
    assert.equal(png.readUInt32BE(20), profile.height);
  }
  assert.equal(
    resolveClientGrassAtlasRegion(atlas.profiles[2], 19).regionIndex,
    18,
  );

  assert.equal(metadata.samples.f.zoneId, '403');
  assert.equal(metadata.samples.f.presentBlocks, 43);
  assert.equal(metadata.samples.f.totalBlocks, 63);
  assert.deepEqual(metadata.samples.f.stats, {
    blocks: 43,
    samples: 181675,
    zeroSamples: 116765,
    nonZeroSamples: 64910,
    minNonZeroRaw: 1214,
    maxNonZeroRaw: 9307,
    bias: 10000,
    minNonZeroHeight: -8786,
    maxNonZeroHeight: -693,
  });
  const fRaw = fs.readFileSync(path.join(projectRoot, metadata.samples.f.files.blocks.path));
  const fIndex = JSON.parse(
    fs.readFileSync(path.join(projectRoot, metadata.samples.f.files.index.path), 'utf8'),
  );
  assert.equal(fRaw.length, 43 * CLIENT_TERRAIN_HEIGHT_BYTES);
  assert.equal(fIndex.blocks.length, 43);
  assert.equal(manifest.sampleInputs.length, 148);
  assert.equal(
    manifest.sampleInputs.filter((entry) => entry.kind === 'grass').length,
    100,
  );
  assert.equal(
    manifest.sampleInputs.filter((entry) => entry.kind === 'f').length,
    43,
  );
  assert.equal(
    manifest.sampleInputs.filter((entry) => entry.kind === 'grass-atlas-config').length,
    1,
  );
  assert.equal(
    manifest.sampleInputs.filter((entry) => entry.kind === 'grass-atlas-png').length,
    4,
  );
  assert.deepEqual(validatePngDataUrl(metadata.samples.grass.preview.dataUrl), {
    width: 320,
    height: 320,
  });
  assert.deepEqual(validatePngDataUrl(metadata.samples.f.preview.dataUrl), {
    width: 245,
    height: 315,
  });
});

test('真实 Zone 410 客户端地形与可玩世界按 20 倍坐标尺度对齐', () => {
  const metadata = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'imports', 'gayax-client-terrain.json'), 'utf8'),
  );
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(projectRoot, 'imports', 'gayax-client-terrain.manifest.json'),
      'utf8',
    ),
  );
  const terrainDatabase = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'imports', 'gayax-terrain.json'), 'utf8'),
  );
  const zone = metadata.zones.find((candidate) => candidate.id === '410');
  assert.ok(zone);
  assert.deepEqual(zone.chunkGrid, {
    minX: 1020,
    maxX: 1029,
    minY: 1050,
    maxY: 1059,
    width: 10,
    height: 10,
  });
  assert.deepEqual(zone.tiles, { width: 640, height: 640 });
  assert.deepEqual(zone.vertices, { width: 641, height: 641, seamOverlaps: 11619 });
  assert.equal(zone.wStats, null);
  assert.equal(zone.files.height.bytes, 821762);
  assert.equal(zone.files.t.bytes, 409600);
  assert.equal(zone.files.layer.bytes, 6400);
  assert.equal(zone.files.w, undefined);
  assert.equal(fs.existsSync(path.join(projectRoot, 'imports/gayax-client/terrain/z410/h.raw')), true);
  assert.equal(fs.existsSync(path.join(projectRoot, 'imports/gayax-client/terrain/z410/t.raw')), true);
  assert.equal(fs.existsSync(path.join(projectRoot, 'imports/gayax-client/terrain/z410/lay.raw')), true);
  assert.equal(fs.existsSync(path.join(projectRoot, 'imports/gayax-client/terrain/z410/w.raw')), false);
  assert.equal(zone.tStats.uniqueValues, 2);
  assert.equal(zone.tStats.bit7Count, 393216);
  assert.equal(zone.tStats.bit6Count, 393216);
  assert.equal(zone.layerStats.activeChannelValues, 0);
  assert.equal(zone.layerStats.highNibbleIgnoredCount, 0);

  assert.equal(zone.grass.presentBlocks, 97);
  assert.equal(zone.grass.totalBlocks, 100);
  assert.equal(zone.grass.stats.records, 209129);
  assert.deepEqual(zone.grass.stats.codeCounts, [
    0, 53337, 0, 15327, 0, 15207, 7600, 79455, 15125, 0,
    7776, 0, 0, 7659, 7643, 0, 0, 0, 0, 0,
  ]);
  const grassRaw = fs.readFileSync(path.join(projectRoot, zone.grass.files.blocks.path));
  const grassIndex = JSON.parse(
    fs.readFileSync(path.join(projectRoot, zone.grass.files.index.path), 'utf8'),
  );
  assert.equal(grassRaw.length, 97 * CLIENT_TERRAIN_GRASS_BYTES);
  assert.equal(grassIndex.blocks.length, 97);
  assert.equal(metadata.samples.grass410.zoneId, '410');
  assert.equal(metadata.samples.grass410.presentBlocks, 97);
  assert.equal(metadata.samples.grass410.totalBlocks, 100);
  assert.equal(metadata.samples.grass410.atlas.profiles.length, 4);
  assert.match(metadata.samples.grass410.profileSelection, /unresolved/);
  assert.deepEqual(validatePngDataUrl(zone.preview.dataUrl), { width: 320, height: 320 });
  assert.deepEqual(validatePngDataUrl(zone.grass.preview.dataUrl), {
    width: 320,
    height: 320,
  });

  const terrain = terrainDatabase.zones.find((candidate) => String(candidate.id) === '410');
  const mapping = createClientTerrainWorldMapping(zone.chunkGrid, terrain);
  assert.equal(mapping.scale, 20);
  assert.deepEqual(mapping.clientWorldOrigin, { x: 200000, y: 500000 });
  assert.deepEqual(mapping.serverVertexWorldSize, { x: 7.8125, y: 7.8125 });
  assert.deepEqual(mapping.serverLocalToClientWorld(2500, 2500), {
    x: 250000,
    y: 550000,
  });
  assert.deepEqual(mapping.clientWorldToServerLocal(250000, 550000), {
    x: 2500,
    y: 2500,
  });
  assert.throws(
    () => createClientTerrainWorldMapping(
      { ...zone.chunkGrid, width: 9 },
      terrain,
    ),
    /网格不一致/,
  );

  const serverHeightRaw = fs.readFileSync(path.join(projectRoot, terrain.heightFile));
  const serverTinfoRaw = fs.readFileSync(path.join(projectRoot, terrain.tinfoFile));
  const compared = compareAlignedClientServerTerrain({
    clientHeightRaw: fs.readFileSync(path.join(projectRoot, zone.files.height.path)),
    clientTRaw: fs.readFileSync(path.join(projectRoot, zone.files.t.path)),
    serverHeightRaw,
    serverTinfoRaw,
    terrain,
  });
  assert.deepEqual(zone.worldAlignment.heightComparison, compared.height);
  assert.deepEqual(zone.worldAlignment.tMaskComparison, compared.tMask);
  assert.deepEqual({
    samples: compared.height.samples,
    exactCount: compared.height.exactCount,
    within10: compared.height.within10,
    within100: compared.height.within100,
    maxAbsoluteDifference: compared.height.maxAbsoluteDifference,
  }, {
    samples: 410881,
    exactCount: 404694,
    within10: 405117,
    within100: 407806,
    maxAbsoluteDifference: 390,
  });
  assert.ok(Math.abs(compared.height.meanAbsoluteDifference - 1.798) < 1e-6);
  assert.deepEqual(compared.tMask, {
    cells: 409600,
    clientBit7Count: 393216,
    serverForbiddenCount: 102286,
    intersectionCount: 102286,
    serverForbiddenOutsideClientBit7: 0,
    clientBit7OnlyCount: 290930,
  });
  assert.equal(zone.worldAlignment.coordinateMapping.scale, 20);
  assert.deepEqual(zone.worldAlignment.coordinateMapping.clientWorldOrigin, {
    x: 200000,
    y: 500000,
  });
  assert.equal(zone.worldAlignment.collisionPolicy.authoritative, 'server-tinfo');
  assert.equal(zone.worldAlignment.collisionPolicy.clientBit7AppliedToCollision, false);

  assert.equal(manifest.counts.zones, 2);
  assert.equal(manifest.counts.terrainChunks, 700);
  assert.equal(manifest.counts.heightSamples, 821762);
  assert.equal(manifest.counts.tCells, 819200);
  assert.equal(manifest.counts.heightSeamOverlaps, 23238);
  assert.equal(manifest.counts.zoneGrassBlocks, 97);
  assert.equal(manifest.counts.zoneGrassRecords, 209129);
});
