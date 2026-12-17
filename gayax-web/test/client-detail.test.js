import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CLIENT_DETAIL_CANDIDATE_COMPOSITE,
  CLIENT_DETAIL_CHUNK_TILES,
  CLIENT_DETAIL_HEIGHT_BIAS,
  CLIENT_DETAIL_INFO_BYTES,
  CLIENT_DETAIL_INFO_FIELDS,
  CLIENT_DETAIL_INFO_GRID_SIZE,
  CLIENT_DETAIL_INFO_ROWS,
  CLIENT_DETAIL_INFO_ROW_BYTES,
  CLIENT_DETAIL_LAYER_COUNT,
  CLIENT_DETAIL_LAYER_RAW_BYTES,
  CLIENT_DETAIL_MACRO_GRID_SIZE,
  CLIENT_DETAIL_MATERIAL_SLOTS,
  CLIENT_DETAIL_TEXTURE_BYTES,
  CLIENT_DETAIL_TEXTURE_HEIGHT,
  CLIENT_DETAIL_TEXTURE_MIPS,
  CLIENT_DETAIL_TEXTURE_WIDTH,
  CLIENT_DETAIL_TILE_WORLD_SIZE,
  CLIENT_DETAIL_UV0_SCALE,
  CLIENT_DETAIL_UV1_TILE_SCALE,
  CLIENT_DETAIL_WRAPPER_PRESETS,
  CLIENT_DETAIL_ZONE_TILES,
  clientDetailMacroIndex,
  computeClientDetailUv,
  computeClientDetailUvFromZoneTiles,
  decodeClientDetailLayerMasks,
  decodeClientDds,
  decodeDxt1Level,
  decodeDxt5Level,
  describeClientDetailRow,
  getClientDetailRow,
  inspectClientDds,
  isClientDetailLayerMaskSet,
  parseClientDetailInfo,
  parseClientDetailLayerMask,
  resolveClientDetailTile,
} from '../src/client-detail-format.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

function readProjectFile(relativePath) {
  return fs.readFileSync(path.join(projectRoot, relativePath));
}

function readProjectJson(relativePath) {
  return JSON.parse(readProjectFile(relativePath).toString('utf8'));
}

function pad3(value) {
  return String(value).padStart(3, '0');
}

function makeDetailInfoBuffer() {
  const lines = [];
  for (let row = 0; row < CLIENT_DETAIL_INFO_ROWS; row += 1) {
    const values = [
      100 + row,
      200 + row,
      300 + row,
      400 + row,
      500 + row,
    ];
    lines.push(`${values.map(pad3).join(' ')}\r\n`);
  }
  return Buffer.from(lines.join(''), 'ascii');
}

function makeDdsBuffer({
  width = 4,
  height = 4,
  fourCC = 'DXT1',
  mipMapCount = 1,
  payload,
}) {
  const header = Buffer.alloc(128);
  header.write('DDS ', 0, 'ascii');
  header.writeUInt32LE(124, 4);
  header.writeUInt32LE(height, 12);
  header.writeUInt32LE(width, 16);
  header.writeUInt32LE(mipMapCount, 28);
  header.writeUInt32LE(32, 76);
  header.writeUInt32LE(0x4, 80);
  header.write(fourCC, 84, 'ascii');
  return Buffer.concat([header, payload]);
}

function makeDxt1Block(color0, color1, indices) {
  const block = Buffer.alloc(8);
  block.writeUInt16LE(color0, 0);
  block.writeUInt16LE(color1, 2);
  block.writeUInt32LE(indices, 4);
  return block;
}

function packAlphaCodes(codes) {
  assert.equal(codes.length, 16);
  let bits = 0n;
  for (let pixel = 0; pixel < 16; pixel += 1) {
    assert.ok(codes[pixel] >= 0 && codes[pixel] <= 7);
    bits |= BigInt(codes[pixel]) << BigInt(pixel * 3);
  }
  const bytes = Buffer.alloc(6);
  for (let index = 0; index < 6; index += 1) {
    bytes[index] = Number((bits >> BigInt(index * 8)) & 0xffn);
  }
  return bytes;
}

function makeDxt5Block({
  alpha0,
  alpha1,
  alphaCodes,
  color0 = 0xf800,
  color1 = 0x07e0,
  colorIndices = 0xe4,
}) {
  const block = Buffer.alloc(16);
  block[0] = alpha0;
  block[1] = alpha1;
  packAlphaCodes(alphaCodes).copy(block, 2);
  block.writeUInt16LE(color0, 8);
  block.writeUInt16LE(color1, 10);
  block.writeUInt32LE(colorIndices, 12);
  return block;
}

function popcount64(mask) {
  let value = mask;
  let count = 0;
  while (value > 0n) {
    count += Number(value & 1n);
    value >>= 1n;
  }
  return count;
}

test('detailinfo 严格要求 100 行、每行 21 字节且 x 为快轴', () => {
  const buffer = makeDetailInfoBuffer();
  assert.equal(buffer.length, CLIENT_DETAIL_INFO_BYTES);
  assert.equal(CLIENT_DETAIL_INFO_GRID_SIZE, 10);
  assert.equal(CLIENT_DETAIL_INFO_FIELDS, 5);
  assert.equal(CLIENT_DETAIL_INFO_ROW_BYTES, 21);

  const info = parseClientDetailInfo(new Uint8Array(buffer));
  assert.equal(info.bytes, 2100);
  assert.equal(info.rowCount, 100);
  assert.deepEqual(info.grid, { width: 10, height: 10 });
  assert.equal(info.rows[0].rowIndex, 0);
  assert.deepEqual([info.rows[0].x, info.rows[0].y], [0, 0]);
  assert.deepEqual(info.rows[2].values, [102, 202, 302, 402, 502]);
  assert.deepEqual([info.rows[17].x, info.rows[17].y], [7, 1]);
  assert.equal(info.rows[17].baseDetailId, 117);
  assert.deepEqual(info.rows[17].layerDetailIds, [217, 317, 417, 517]);
  assert.deepEqual([info.rows[90].x, info.rows[90].y], [0, 9]);
  assert.deepEqual([info.rows[99].x, info.rows[99].y], [9, 9]);
  assert.equal(getClientDetailRow(info, 7, 1).rowIndex, 17);
  assert.equal(getClientDetailRow(info, 2, 9).rowIndex, 92);

  assert.throws(() => parseClientDetailInfo(Buffer.alloc(2099)), /长度不符/);
  assert.throws(() => parseClientDetailInfo(Buffer.alloc(2101)), /长度不符/);
  assert.throws(
    () => parseClientDetailInfo(buffer.subarray(0, 99 * 21)),
    /长度不符/,
  );
  assert.throws(
    () => parseClientDetailInfo(Buffer.concat([buffer, Buffer.alloc(21)])),
    /长度不符/,
  );
  const lfRow = Buffer.from(buffer);
  lfRow[19] = 0x20;
  lfRow[20] = 0x0a;
  assert.throws(() => parseClientDetailInfo(lfRow), /第 0 行格式无效/);
  const nonDigit = Buffer.from(buffer);
  nonDigit[2] = 0x41;
  assert.throws(() => parseClientDetailInfo(nonDigit), /第 0 行格式无效/);
  assert.throws(() => getClientDetailRow(info, 10, 0), /localChunkX 无效/);
  assert.throws(() => getClientDetailRow(info, 0, -1), /localChunkY 无效/);
});

test('detailinfo 行对象展开 base detail 与四个 decal/detail 配对', () => {
  const row = parseClientDetailInfo(makeDetailInfoBuffer()).rows[17];
  const described = describeClientDetailRow(row, 101);
  assert.equal(described.rowIndex, 17);
  assert.deepEqual([described.localChunkX, described.localChunkY], [7, 1]);
  assert.equal(described.baseDetailId, 117);
  assert.equal(described.baseDetailFile, 'detailmap/117.dds');
  assert.deepEqual(described.layers.map((layer) => layer.channel), [1, 2, 3, 4]);
  assert.deepEqual(described.layers.map((layer) => layer.detailId), [
    217, 317, 417, 517,
  ]);
  assert.deepEqual(described.layers.map((layer) => layer.detailFile), [
    'detailmap/217.dds',
    'detailmap/317.dds',
    'detailmap/417.dds',
    'detailmap/517.dds',
  ]);
  assert.deepEqual(described.layers.map((layer) => layer.decalName), [
    '/decal101_1.dds',
    '/decal101_2.dds',
    '/decal101_3.dds',
    '/decal101_4.dds',
  ]);
  assert.throws(() => describeClientDetailRow(row, '10a'), /Zone 编号无效/);
  assert.throws(
    () => describeClientDetailRow({ ...row, layerDetailIds: [1, 2, 3] }, '101'),
    /缺少 4 个/,
  );
});

test('lay 只读取每字节低四位并输出四个 64-bit 宏格掩码', () => {
  const raw = Buffer.alloc(CLIENT_DETAIL_LAYER_RAW_BYTES);
  raw[0] = 0xaf;
  raw[9] = 0xd5;
  raw[63] = 0xf1;
  const withHighBits = decodeClientDetailLayerMasks(raw);
  const lowNibbleOnly = Buffer.from(Array.from(raw, (byte) => byte & 0x0f));
  assert.deepEqual(withHighBits, [
    '8000000000000201',
    '0000000000000001',
    '0000000000000201',
    '0000000000000001',
  ]);
  assert.deepEqual(decodeClientDetailLayerMasks(lowNibbleOnly), withHighBits);
  assert.deepEqual(decodeClientDetailLayerMasks(Buffer.alloc(64)), [
    '0000000000000000',
    '0000000000000000',
    '0000000000000000',
    '0000000000000000',
  ]);
  assert.equal(CLIENT_DETAIL_LAYER_RAW_BYTES, 64);
  assert.equal(CLIENT_DETAIL_MACRO_GRID_SIZE, 8);
  assert.equal(CLIENT_DETAIL_LAYER_COUNT, 4);
  assert.throws(() => decodeClientDetailLayerMasks(Buffer.alloc(63)), /长度不符/);
});

test('宏格索引按 8x8 区块计算并支持严格 64-bit 掩码解析', () => {
  assert.equal(clientDetailMacroIndex(0, 0), 0);
  assert.equal(clientDetailMacroIndex(7, 0), 0);
  assert.equal(clientDetailMacroIndex(8, 0), 8);
  assert.equal(clientDetailMacroIndex(0, 8), 1);
  assert.equal(clientDetailMacroIndex(63, 63), 63);
  assert.throws(() => clientDetailMacroIndex(64, 0), /localTileX 无效/);
  assert.throws(() => clientDetailMacroIndex(0, -1), /localTileY 无效/);

  assert.equal(parseClientDetailLayerMask('0000000000000201'), 0x201n);
  assert.equal(parseClientDetailLayerMask('ffffffffffffffff'), 0xffffffffffffffffn);
  assert.equal(parseClientDetailLayerMask(0x8000000000000000n), 0x8000000000000000n);
  assert.throws(() => parseClientDetailLayerMask(''), /1\.\.16/);
  assert.throws(() => parseClientDetailLayerMask('0x1'), /1\.\.16/);
  assert.throws(() => parseClientDetailLayerMask('10000000000000000'), /1\.\.16/);
  assert.throws(() => parseClientDetailLayerMask(-1n), /超出 64-bit/);
  assert.throws(
    () => parseClientDetailLayerMask(0x10000000000000000n),
    /超出 64-bit/,
  );
});

test('层启用同时要求 detail ID 非零与掩码位为 1，并按启用顺序紧凑占槽', () => {
  const row = {
    rowIndex: 17,
    x: 7,
    y: 1,
    baseDetailId: 157,
    layerDetailIds: [10, 0, 30, 40],
    values: [157, 10, 0, 30, 40],
  };
  const layerMasks = [
    '0000000000000201',
    '0000000000000200',
    '0000000000000200',
    '0000000000000000',
  ];
  assert.equal(isClientDetailLayerMaskSet(layerMasks, 9, 9, 0), true);
  assert.equal(isClientDetailLayerMaskSet(layerMasks, 0, 8, 0), false);
  assert.throws(() => isClientDetailLayerMaskSet(layerMasks, 9, 9, 4), /channelIndex 无效/);
  assert.throws(
    () => isClientDetailLayerMaskSet(layerMasks.slice(0, 3), 9, 9, 0),
    /4 个 64-bit/,
  );

  const tile = resolveClientDetailTile({
    zoneId: 101,
    row,
    layerMasks,
    localTileX: 9,
    localTileY: 9,
  });
  assert.equal(tile.zoneId, '101');
  assert.equal(tile.macroIndex, 9);
  assert.deepEqual(tile.baseMap, {
    slot: 0,
    uvSet: 0,
    clampMode: 0,
    filterMode: 1,
  });
  assert.deepEqual(tile.baseDetail, {
    slot: 2,
    id: 157,
    detailName: '/157.dds',
    detailFile: 'detailmap/157.dds',
    uvSet: 1,
    clampMode: 3,
    filterMode: 5,
  });
  assert.equal(tile.activeLayerCount, 2);
  assert.deepEqual(tile.layers.map((layer) => ({
    channel: layer.channel,
    maskActive: layer.maskActive,
    enabledByDetailId: layer.enabledByDetailId,
    active: layer.active,
    stageOrder: layer.stageOrder,
    decalStageSlot: layer.decalStageSlot,
    detailStageSlot: layer.detailStageSlot,
  })), [
    {
      channel: 1,
      maskActive: true,
      enabledByDetailId: true,
      active: true,
      stageOrder: 0,
      decalStageSlot: 6,
      detailStageSlot: 7,
    },
    {
      channel: 2,
      maskActive: true,
      enabledByDetailId: false,
      active: false,
      stageOrder: null,
      decalStageSlot: null,
      detailStageSlot: null,
    },
    {
      channel: 3,
      maskActive: true,
      enabledByDetailId: true,
      active: true,
      stageOrder: 1,
      decalStageSlot: 8,
      detailStageSlot: 9,
    },
    {
      channel: 4,
      maskActive: false,
      enabledByDetailId: true,
      active: false,
      stageOrder: null,
      decalStageSlot: null,
      detailStageSlot: null,
    },
  ]);

  const noMask = resolveClientDetailTile({
    zoneId: 101,
    row,
    layerMasks: Array(CLIENT_DETAIL_LAYER_COUNT).fill('0000000000000000'),
    localTileX: 9,
    localTileY: 9,
  });
  assert.equal(noMask.activeLayerCount, 0);
  assert.ok(noMask.layers.every((layer) => !layer.active));
});

test('双 UV、纹理 wrapper 与材质槽常量符合已恢复的客户端契约', () => {
  assert.equal(CLIENT_DETAIL_TILE_WORLD_SIZE, 156.25);
  assert.equal(CLIENT_DETAIL_HEIGHT_BIAS, 10000);
  assert.equal(CLIENT_DETAIL_CHUNK_TILES, 64);
  assert.equal(CLIENT_DETAIL_ZONE_TILES, 640);
  assert.equal(CLIENT_DETAIL_UV0_SCALE, 1 / 640);
  assert.equal(CLIENT_DETAIL_UV1_TILE_SCALE, 1 / 8);
  assert.equal(CLIENT_DETAIL_TEXTURE_WIDTH, 512);
  assert.equal(CLIENT_DETAIL_TEXTURE_HEIGHT, 512);
  assert.equal(CLIENT_DETAIL_TEXTURE_MIPS, 10);
  assert.equal(CLIENT_DETAIL_TEXTURE_BYTES, 174904);

  const uv = computeClientDetailUv({
    localChunkX: 2,
    localChunkY: 3,
    localTileX: 5,
    localTileY: 7,
  });
  assert.deepEqual(uv, {
    zoneTileX: 133,
    zoneTileY: 199,
    uv0: [
      133 * CLIENT_DETAIL_UV0_SCALE,
      199 * CLIENT_DETAIL_UV0_SCALE,
    ],
    uv1: [
      5 * CLIENT_DETAIL_UV1_TILE_SCALE,
      7 * CLIENT_DETAIL_UV1_TILE_SCALE,
    ],
  });
  assert.deepEqual(computeClientDetailUvFromZoneTiles({
    zoneTileX: 133,
    zoneTileY: 199,
    localTileX: 5,
    localTileY: 7,
  }), uv);
  const farEdge = computeClientDetailUv({
    localChunkX: 9,
    localChunkY: 9,
    localTileX: 64,
    localTileY: 64,
  });
  assert.deepEqual(farEdge, {
    zoneTileX: 640,
    zoneTileY: 640,
    uv0: [1, 1],
    uv1: [8, 8],
  });
  assert.throws(() => computeClientDetailUv({
    localChunkX: 10,
    localChunkY: 0,
    localTileX: 0,
    localTileY: 0,
  }), /localChunkX 无效/);
  assert.throws(() => computeClientDetailUv({
    localChunkX: 0,
    localChunkY: 0,
    localTileX: 65,
    localTileY: 0,
  }), /localTileX 无效/);

  assert.deepEqual(CLIENT_DETAIL_WRAPPER_PRESETS, {
    baseMap: { uvSet: 0, clampMode: 0, filterMode: 1 },
    lighting: { uvSet: 0, clampMode: 0, filterMode: 1 },
    baseDetail: { uvSet: 1, clampMode: 3, filterMode: 5 },
    decal: { uvSet: 0, clampMode: 0, filterMode: 1 },
    detail: { uvSet: 1, clampMode: 3, filterMode: 5 },
  });
  assert.deepEqual(CLIENT_DETAIL_MATERIAL_SLOTS, {
    baseMap: 0,
    lightingMap: 0,
    baseDetail: 2,
    firstLayerStageSlot: 6,
    slotsPerEnabledLayer: 2,
    decalOffset: 0,
    detailOffset: 1,
  });
  assert.equal(
    CLIENT_DETAIL_CANDIDATE_COMPOSITE.evidenceLevel,
    'B-inferred-runtime-candidate',
  );
  assert.match(
    CLIENT_DETAIL_CANDIDATE_COMPOSITE.lighting,
    /slot 0 uses lg\(uv0\)/,
  );
  assert.match(CLIENT_DETAIL_CANDIDATE_COMPOSITE.validation, /not yet binary-confirmed/);
});

test('DDS 头校验 mip 链长度并分发 DXT1/DXT5 解码', () => {
  const mipPayload = Buffer.alloc(4 * 8 + 8 + 8);
  const dds = makeDdsBuffer({
    width: 8,
    height: 8,
    mipMapCount: 3,
    payload: mipPayload,
  });
  const inspected = inspectClientDds(dds);
  assert.equal(inspected.bytes, 176);
  assert.equal(inspected.payloadBytes, 48);
  assert.deepEqual(inspected.levels.map((level) => ({
    level: level.level,
    width: level.width,
    height: level.height,
    offset: level.offset,
    bytes: level.bytes,
  })), [
    { level: 0, width: 8, height: 8, offset: 128, bytes: 32 },
    { level: 1, width: 4, height: 4, offset: 160, bytes: 8 },
    { level: 2, width: 2, height: 2, offset: 168, bytes: 8 },
  ]);

  const badMagic = Buffer.from(dds);
  badMagic.write('DX10', 0, 'ascii');
  assert.throws(() => inspectClientDds(badMagic), /不是有效 DDS/);
  const badPixelFormatSize = Buffer.from(dds);
  badPixelFormatSize.writeUInt32LE(31, 76);
  assert.throws(() => inspectClientDds(badPixelFormatSize), /头部尺寸不符/);
  const badFourCC = Buffer.from(dds);
  badFourCC.write('DXT3', 84, 'ascii');
  assert.throws(() => inspectClientDds(badFourCC), /像素格式/);
  assert.throws(() => inspectClientDds(dds.subarray(0, dds.length - 1)), /数据长度不符/);

  const dxt1Block = makeDxt1Block(0xf800, 0x07e0, 0xe4);
  const decodedDxt1 = decodeClientDds(makeDdsBuffer({ payload: dxt1Block }));
  assert.equal(decodedDxt1.fourCC, 'DXT1');
  assert.deepEqual(Array.from(decodedDxt1.rgba.subarray(0, 4)), [255, 0, 0, 255]);
  const dxt5Block = makeDxt5Block({
    alpha0: 210,
    alpha1: 0,
    alphaCodes: [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7],
  });
  const decodedDxt5 = decodeClientDds(makeDdsBuffer({
    fourCC: 'DXT5',
    payload: dxt5Block,
  }));
  assert.equal(decodedDxt5.fourCC, 'DXT5');
  assert.equal(decodedDxt5.rgba[3], 210);
  assert.throws(
    () => decodeClientDds(makeDdsBuffer({
      fourCC: 'DXT5',
      payload: dxt5Block.subarray(0, 15),
    })),
    /数据长度不符/,
  );
});

test('DXT1 四色插值与三色 index 3 透明模式正确解码', () => {
  const fourColor = makeDxt1Block(0xf800, 0x07e0, 0xe4);
  const fourRgba = decodeDxt1Level(fourColor, 4, 4);
  assert.deepEqual(Array.from(fourRgba.subarray(0, 16)), [
    255, 0, 0, 255,
    0, 255, 0, 255,
    170, 85, 0, 255,
    85, 170, 0, 255,
  ]);
  assert.deepEqual(Array.from(fourRgba.subarray(16, 20)), [255, 0, 0, 255]);

  const threeColor = makeDxt1Block(0x0000, 0x0821, 0xe4);
  const threeRgba = decodeDxt1Level(threeColor, 4, 4);
  assert.deepEqual(Array.from(threeRgba.subarray(0, 16)), [
    0, 0, 0, 255,
    8, 4, 8, 255,
    4, 2, 4, 255,
    0, 0, 0, 0,
  ]);
  assert.throws(() => decodeDxt1Level(fourColor.subarray(0, 7), 4, 4), /截断/);
});

test('DXT5 的两种 alpha 调色板、非字节对齐 3-bit 索引与恒四色分支正确', () => {
  const codes = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7];
  const eightAlpha = makeDxt5Block({
    alpha0: 210,
    alpha1: 0,
    alphaCodes: codes,
  });
  const eightRgba = decodeDxt5Level(eightAlpha, 4, 4);
  assert.deepEqual(
    Array.from({ length: 16 }, (_, pixel) => eightRgba[pixel * 4 + 3]),
    [210, 0, 180, 150, 120, 90, 60, 30, 210, 0, 180, 150, 120, 90, 60, 30],
  );
  assert.deepEqual(Array.from(eightRgba.subarray(0, 16)), [
    255, 0, 0, 210,
    0, 255, 0, 0,
    170, 85, 0, 180,
    85, 170, 0, 150,
  ]);

  const sixAlpha = makeDxt5Block({
    alpha0: 0,
    alpha1: 250,
    alphaCodes: codes,
    color0: 0x0000,
    color1: 0x0821,
  });
  const sixRgba = decodeDxt5Level(sixAlpha, 4, 4);
  assert.deepEqual(
    Array.from({ length: 16 }, (_, pixel) => sixRgba[pixel * 4 + 3]),
    [0, 250, 50, 100, 150, 200, 0, 255, 0, 250, 50, 100, 150, 200, 0, 255],
  );
  assert.equal(sixRgba[15], 100);
  assert.notDeepEqual(Array.from(sixRgba.subarray(12, 15)), [0, 0, 0]);
  assert.throws(() => decodeDxt5Level(eightAlpha.subarray(0, 15), 4, 4), /截断/);
});

test('真实 detail 归档统计、掩码回算与纹理/ID 闭包一致', () => {
  const metadata = readProjectJson('imports/gayax-client-detail.json');
  const { summary } = metadata;
  assert.equal(metadata.schema, 1);
  assert.equal(metadata.source, 'gayax-client-grs-resource-layer');
  assert.deepEqual({
    zones: summary.zones,
    infoEntries: summary.infoEntries,
    infoRows: summary.infoRows,
    infoFields: summary.infoFields,
    detailTextures: summary.detailTextures,
    referencedDetailTextures: summary.referencedDetailTextures,
    unreferencedDetailTextures: summary.unreferencedDetailTextures,
    baseDetailUsedIds: summary.baseDetailUsedIds,
    baseDetailNonZeroFields: summary.baseDetailNonZeroFields,
    layerDetailNonZeroFields: summary.layerDetailNonZeroFields,
    activeMaskBitsByChannel: summary.activeMaskBitsByChannel,
    enabledMacroCellsByChannel: summary.enabledMacroCellsByChannel,
    chunksWithLayerMask: summary.chunksWithLayerMask,
    chunksWithEnabledLayer: summary.chunksWithEnabledLayer,
    chunksWithMissingDecalAndMask: summary.chunksWithMissingDecalAndMask,
    decalTextures: summary.decalTextures,
    lightingTextures: summary.lightingTextures,
    layerArchiveChunks: summary.layerArchiveChunks,
  }, {
    zones: 30,
    infoEntries: 30,
    infoRows: 3000,
    infoFields: 15000,
    detailTextures: 268,
    referencedDetailTextures: 137,
    unreferencedDetailTextures: 131,
    baseDetailUsedIds: [157, 160, 163],
    baseDetailNonZeroFields: 3000,
    layerDetailNonZeroFields: [1724, 1626, 1162, 688],
    activeMaskBitsByChannel: [52417, 48463, 32969, 13571],
    enabledMacroCellsByChannel: [52264, 48096, 32153, 12691],
    chunksWithLayerMask: 1700,
    chunksWithEnabledLayer: 1663,
    chunksWithMissingDecalAndMask: 0,
    decalTextures: 76,
    lightingTextures: 19,
    layerArchiveChunks: 3000,
  });
  assert.deepEqual(metadata.zones.map((zone) => zone.zoneId), [
    '100', '101', '102', '103', '104',
    '200', '201', '202', '203', '204',
    '300', '301', '302', '303', '304',
    '400', '401', '402', '403', '404', '405', '406', '407', '408', '409', '410',
    '500', '501', '502', '503',
  ]);

  const detailIds = new Set(metadata.inventory.detailTextures.map((entry) => entry.id));
  const usedDetailIds = new Set();
  const usedDecalNames = new Set();
  for (const zone of metadata.zones) {
    assert.equal(zone.chunkGrid.width, 10);
    assert.equal(zone.chunkGrid.height, 10);
    assert.equal(zone.chunkGrid.minX + 9, zone.chunkGrid.maxX);
    assert.equal(zone.chunkGrid.minY + 9, zone.chunkGrid.maxY);
    const info = parseClientDetailInfo(
      readProjectFile(zone.info.path),
      `${zone.zoneId}.txt`,
    );
    assert.equal(info.rowCount, 100);
    assert.equal(zone.chunks.length, 100);
    const layerArchive = readProjectFile(zone.layerArchive.path);
    assert.equal(layerArchive.length, 6400);
    assert.equal(sha256(layerArchive), zone.layerArchive.sha256);

    for (let rowIndex = 0; rowIndex < 100; rowIndex += 1) {
      const chunk = zone.chunks[rowIndex];
      assert.equal(chunk.rowIndex, rowIndex);
      assert.equal(chunk.localChunkX, rowIndex % 10);
      assert.equal(chunk.localChunkY, Math.floor(rowIndex / 10));
      const maskStart = rowIndex * CLIENT_DETAIL_LAYER_RAW_BYTES;
      assert.deepEqual(
        chunk.layerMasks,
        decodeClientDetailLayerMasks(layerArchive.subarray(
          maskStart,
          maskStart + CLIENT_DETAIL_LAYER_RAW_BYTES,
        )),
      );
      const decodedMasks = chunk.layerMasks.map(parseClientDetailLayerMask);
      assert.deepEqual(
        chunk.activeMacroCells,
        decodedMasks.map(popcount64),
      );
      assert.deepEqual(
        chunk.enabledMacroCells,
        chunk.layers.map((layer, channelIndex) => (
          layer.enabledByDetailId ? popcount64(decodedMasks[channelIndex]) : 0
        )),
      );
      if (chunk.activeMacroCells.some((count) => count > 0)) {
        assert.ok(chunk.layers.every((layer) => layer.decalAvailable));
      }

      if (chunk.baseDetailId !== 0) {
        assert.equal(chunk.baseDetailFile, `imports/gayax-client/detail/detailmap/${chunk.baseDetailId}.dds`);
        assert.ok(fs.existsSync(path.join(projectRoot, chunk.baseDetailFile)));
        usedDetailIds.add(chunk.baseDetailId);
      } else {
        assert.equal(chunk.baseDetailFile, null);
      }
      for (const layer of chunk.layers) {
        if (layer.detailId !== 0) {
          assert.equal(layer.detailAvailable, true);
          assert.equal(layer.detailFile, `imports/gayax-client/detail/detailmap/${layer.detailId}.dds`);
          assert.ok(fs.existsSync(path.join(projectRoot, layer.detailFile)));
          usedDetailIds.add(layer.detailId);
        } else {
          assert.equal(layer.detailAvailable, null);
          assert.equal(layer.detailFile, null);
        }
        if (layer.decalAvailable) {
          usedDecalNames.add(`decal${zone.zoneId}_${layer.channel}`);
          assert.ok(fs.existsSync(path.join(projectRoot, layer.decalFile)));
        } else {
          assert.equal(layer.decalFile, null);
        }
      }
    }
  }

  const trace = metadata.inventory.trace;
  assert.deepEqual([...usedDetailIds].sort((a, b) => a - b), trace.usedDetailIds);
  assert.equal(trace.usedDetailIds.length, 137);
  assert.equal(trace.unreferencedDetailIds.length, 131);
  assert.equal(trace.usedDecalNames.length, 76);
  assert.deepEqual([...usedDecalNames].sort(), trace.usedDecalNames);
  for (const detail of metadata.inventory.detailTextures) {
    assert.equal(detail.bytes, 174904);
    assert.ok(fs.existsSync(path.join(projectRoot, detail.path)));
  }
  for (const decal of metadata.inventory.decalTextures) {
    assert.equal(decal.bytes, 1398256);
    assert.ok(fs.existsSync(path.join(projectRoot, decal.path)));
  }
  for (const lighting of metadata.inventory.lightingTextures) {
    assert.equal(lighting.bytes, 699192);
    assert.ok(fs.existsSync(path.join(projectRoot, lighting.path)));
  }
  for (const id of [
    ...trace.usedDetailIds,
    ...trace.unreferencedDetailIds,
  ]) {
    assert.ok(detailIds.has(id));
  }

  const zone410 = metadata.zones.find((zone) => zone.zoneId === '410');
  assert.deepEqual(zone410.chunkGrid, {
    minX: 1020,
    maxX: 1029,
    minY: 1050,
    maxY: 1059,
    width: 10,
    height: 10,
  });
  assert.deepEqual(zone410.stats.activeMaskBitsByChannel, [0, 0, 0, 0]);
  assert.deepEqual(zone410.stats.enabledMacroCellsByChannel, [0, 0, 0, 0]);
  assert.equal(zone410.chunks[0].baseDetailId, 157);
});

test('真实清单、DDS 预览与源归档哈希闭合', () => {
  const metadata = readProjectJson('imports/gayax-client-detail.json');
  const manifest = readProjectJson('imports/gayax-client-detail.manifest.json');
  const metadataBytes = readProjectFile('imports/gayax-client-detail.json');
  assert.equal(manifest.output, 'imports/gayax-client-detail.json');
  assert.equal(manifest.outputBytes, metadataBytes.length);
  assert.equal(manifest.outputBytes, 7385445);
  assert.equal(manifest.outputSha256, sha256(metadataBytes));
  assert.equal(
    manifest.outputSha256,
    'b2cdc4558f4676a09e653cd6b239ec3ee9ea7dc34ecba4f433b6b20ffbaf3933',
  );
  assert.deepEqual(manifest.counts, {
    zones: 30,
    infoEntries: 30,
    infoRows: 3000,
    detailTextures: 268,
    referencedDetailTextures: 137,
    unreferencedDetailTextures: 131,
    decalTextures: 76,
    lightingTextures: 19,
    layerChunks: 3000,
    chunksWithLayerMask: 1700,
    chunksWithEnabledLayer: 1663,
    representativeDetailPreviews: 4,
    decalProofChannels: 4,
    inputs: 3393,
    sources: 33,
  });

  assert.deepEqual(manifest.sources.slice(0, 3), [
    {
      kind: 'detail-info-package',
      path: 'Resource/Zone/detailinfo_dds.grs',
      bytes: 64166,
      sha256: 'b17c76d7f6300da0ea7617288846c80ac60f9480277b2a5d23575297642f6647',
      entryCount: 30,
    },
    {
      kind: 'detail-texture-package',
      path: 'Resource/Zone/detailmap_dds.grs',
      bytes: 46884014,
      sha256: '204aecf0711c1d7bea53b2750fe5f9032a7f497f5ae8de6e3970dd7201b72e2d',
      entryCount: 268,
    },
    {
      kind: 'map-dds-package',
      path: 'Resource/Zone/map_dds.grs',
      bytes: 140533142,
      sha256: '852c93b1e38d7e2b42b0c32881ada33a699b176f41a0627fad6fee554271f4c2',
      entryCount: 125,
    },
  ]);
  assert.equal(manifest.sources.length, 33);
  assert.equal(
    manifest.sources.filter((source) => source.kind === 'zone-lay-package').length,
    30,
  );
  const packageCounts = {};
  for (const input of manifest.inputs) {
    packageCounts[input.package] = (packageCounts[input.package] ?? 0) + 1;
  }
  assert.equal(packageCounts['Resource/Zone/detailinfo_dds.grs'], 30);
  assert.equal(packageCounts['Resource/Zone/detailmap_dds.grs'], 268);
  assert.equal(packageCounts['Resource/Zone/map_dds.grs'], 95);
  assert.equal(
    Object.entries(packageCounts)
      .filter(([packageName]) => /\/\d{3}\.grs$/.test(packageName))
      .reduce((total, [, count]) => total + count, 0),
    3000,
  );

  const archiveCache = new Map();
  for (const input of manifest.inputs) {
    const outputPath = path.join(projectRoot, input.output);
    assert.ok(fs.existsSync(outputPath), `缺少输入产物 ${input.output}`);
    let bytes;
    if (/^\/lay\d{8}\.raw$/i.test(input.entryName)) {
      let archive = archiveCache.get(input.output);
      if (!archive) {
        archive = fs.readFileSync(outputPath);
        archiveCache.set(input.output, archive);
      }
      bytes = archive.subarray(
        input.archiveOffset,
        input.archiveOffset + input.decodedBytes,
      );
    } else {
      bytes = fs.readFileSync(outputPath);
    }
    assert.equal(bytes.length, input.decodedBytes, `${input.entryName} 长度`);
    assert.equal(sha256(bytes), input.sha256, `${input.entryName} SHA-256`);
  }

  const detail157 = readProjectFile('imports/gayax-client/detail/detailmap/157.dds');
  const decal101 = readProjectFile('imports/gayax-client/detail/decal/decal101_1.dds');
  const lighting101 = readProjectFile('imports/gayax-client/detail/lg/lg101.dds');
  assert.deepEqual({
    width: inspectClientDds(detail157).width,
    height: inspectClientDds(detail157).height,
    mips: inspectClientDds(detail157).mipMapCount,
    fourCC: inspectClientDds(detail157).fourCC,
    bytes: detail157.length,
  }, {
    width: 512,
    height: 512,
    mips: 10,
    fourCC: 'DXT1',
    bytes: 174904,
  });
  assert.deepEqual({
    width: inspectClientDds(decal101).width,
    height: inspectClientDds(decal101).height,
    mips: inspectClientDds(decal101).mipMapCount,
    fourCC: inspectClientDds(decal101).fourCC,
    bytes: decal101.length,
  }, {
    width: 1024,
    height: 1024,
    mips: 11,
    fourCC: 'DXT5',
    bytes: 1398256,
  });
  assert.deepEqual({
    width: inspectClientDds(lighting101).width,
    height: inspectClientDds(lighting101).height,
    mips: inspectClientDds(lighting101).mipMapCount,
    fourCC: inspectClientDds(lighting101).fourCC,
    bytes: lighting101.length,
  }, {
    width: 1024,
    height: 1024,
    mips: 11,
    fourCC: 'DXT1',
    bytes: 699192,
  });

  const { previews } = metadata;
  assert.equal(previews.detailTextures.length, 4);
  assert.deepEqual(
    previews.detailTextures.map((entry) => [
      entry.id,
      entry.threeColorBlocksLevel0,
    ]),
    [
      [157, 5],
      [318, 0],
      [401, 1],
      [500, 3],
    ],
  );
  assert.deepEqual(
    previews.decalProof.channels.map((entry) => [
      entry.channel,
      entry.rgba.transparentPixels,
      entry.rgba.opaquePixels,
    ]),
    [
      [1, 493393, 151502],
      [2, 654033, 11931],
      [3, 794273, 439],
      [4, 946188, 363],
    ],
  );
  assert.equal(previews.baseProof.width, 1024);
  assert.equal(previews.baseProof.height, 1024);
  assert.match(previews.notes.join(' '), /No candidate terrain composite/);
  assert.match(metadata.format.lightingDds.semantics, /FUN_0057f820/);
  assert.match(metadata.format.lightingDds.semantics, /slot 2 skips base detail/);
  assert.ok(metadata.evidence.functions.includes('FUN_0057f820'));
  assert.ok(
    metadata.evidence.confirmed.some((entry) => /lg slot 0 replacement/.test(entry)),
  );
  assert.equal(
    metadata.evidence.inferred.some((entry) => /lg scene\/lighting/.test(entry)),
    false,
  );

  const previewEntries = [
    ...previews.detailTextures.map((entry) => entry.png),
    previews.baseProof.png,
    ...previews.decalProof.channels.flatMap((entry) => [
      entry.alphaPng,
      ...(entry.rgbPng ? [entry.rgbPng] : []),
      ...(entry.rgbaPng ? [entry.rgbaPng] : []),
    ]),
  ];
  assert.equal(previewEntries.length, 11);
  for (const preview of previewEntries) {
    const png = readProjectFile(preview.path);
    assert.deepEqual(
      png.subarray(0, 8),
      Buffer.from('89504e470d0a1a0a', 'hex'),
      preview.path,
    );
    assert.equal(png.readUInt32BE(16), preview.width);
    assert.equal(png.readUInt32BE(20), preview.height);
    assert.equal(png.length, preview.bytes);
    assert.equal(sha256(png), preview.sha256);
  }
});
