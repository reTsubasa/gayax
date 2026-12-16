export const CLIENT_TERRAIN_TILES_PER_CHUNK = 64;
export const CLIENT_TERRAIN_VERTICES_PER_CHUNK = 65;
export const CLIENT_TERRAIN_TILE_WORLD_SIZE = 156.25;
export const CLIENT_TERRAIN_CHUNK_WORLD_SIZE = 10000;
export const CLIENT_TERRAIN_HEIGHT_BYTES = 65 * 65 * 2;
export const CLIENT_TERRAIN_T_BYTES = 64 * 64;
export const CLIENT_TERRAIN_LAYER_BYTES = 64;
export const CLIENT_TERRAIN_LAYER_CHANNELS = 4;
export const CLIENT_TERRAIN_LAYER_VALUES = 64 * 4;
export const CLIENT_TERRAIN_GRASS_GRID_SIZE = 128;
export const CLIENT_TERRAIN_GRASS_BYTES = 128 * 128;
export const CLIENT_TERRAIN_GRASS_CELL_WORLD_SIZE = 10000 / 128;
export const CLIENT_TERRAIN_GRASS_CODE_COUNT = 20;
export const CLIENT_TERRAIN_SURFACE_BIAS = 10000;
export const CLIENT_GRASS_ATLAS_REGION_FIELDS = 6;

const CHUNK_NAME = /^\/([a-z]+)(\d{4})(\d{4})\.raw$/i;

export function parseClientTerrainChunkName(name) {
  const match = CHUNK_NAME.exec(name);
  if (!match) return null;
  return {
    kind: match[1].toLowerCase(),
    x: Number(match[2]),
    y: Number(match[3]),
    z: 0,
  };
}

export function decodeClientHeightChunk(buffer) {
  if (buffer.length !== CLIENT_TERRAIN_HEIGHT_BYTES) {
    throw new Error(
      `客户端高度块长度不符：${buffer.length}，应为 ${CLIENT_TERRAIN_HEIGHT_BYTES}`,
    );
  }
  const values = new Uint16Array(
    CLIENT_TERRAIN_VERTICES_PER_CHUNK * CLIENT_TERRAIN_VERTICES_PER_CHUNK,
  );
  for (let index = 0; index < values.length; index += 1) {
    values[index] = buffer.readUInt16LE(index * 2);
  }
  return values;
}

export function decodeClientTChunk(buffer) {
  if (buffer.length !== CLIENT_TERRAIN_T_BYTES) {
    throw new Error(
      `客户端 t 区块长度不符：${buffer.length}，应为 ${CLIENT_TERRAIN_T_BYTES}`,
    );
  }
  return new Uint8Array(buffer);
}

export function describeClientTByte(value) {
  if (!Number.isInteger(value) || value < 0 || value > 0xff) {
    throw new Error(`客户端 t 字节无效：${value}`);
  }
  return {
    raw: value,
    bit7: (value & 0x80) !== 0,
    bit6: (value & 0x40) !== 0,
    upper3: (value >> 3) & 7,
    lower3: value & 7,
  };
}

export function readClientTByte(raw, width, height, x, y) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error('客户端 t 网格尺寸必须是正整数');
  }
  if (raw.length !== width * height) {
    throw new Error(`客户端 t 网格长度不符：${raw.length}，应为 ${width * height}`);
  }
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height) {
    return null;
  }
  return describeClientTByte(raw[y * width + x]);
}

export function expandClientLayerChunk(buffer) {
  if (buffer.length !== CLIENT_TERRAIN_LAYER_BYTES) {
    throw new Error(
      `客户端 lay 区块长度不符：${buffer.length}，应为 ${CLIENT_TERRAIN_LAYER_BYTES}`,
    );
  }
  const values = new Uint8Array(CLIENT_TERRAIN_LAYER_VALUES);
  for (let macro = 0; macro < CLIENT_TERRAIN_LAYER_BYTES; macro += 1) {
    const lowNibble = buffer[macro] & 0x0f;
    for (let channel = 0; channel < CLIENT_TERRAIN_LAYER_CHANNELS; channel += 1) {
      values[macro * CLIENT_TERRAIN_LAYER_CHANNELS + channel] =
        (lowNibble & (1 << channel)) !== 0 ? 1 : 0;
    }
  }
  return values;
}

export function parseClientGrassChunk(buffer, chunkX, chunkY) {
  if (buffer.length !== CLIENT_TERRAIN_GRASS_BYTES) {
    throw new Error(
      `客户端 grass 区块长度不符：${buffer.length}，应为 ${CLIENT_TERRAIN_GRASS_BYTES}`,
    );
  }
  if (
    !Number.isInteger(chunkX)
    || !Number.isInteger(chunkY)
    || chunkX < 0
    || chunkX > 9999
    || chunkY < 0
    || chunkY > 9999
  ) {
    throw new Error(`客户端 grass 区块坐标无效：${chunkX},${chunkY}`);
  }
  const records = [];
  const originX = (chunkX - 1000) * CLIENT_TERRAIN_CHUNK_WORLD_SIZE;
  const originY = (chunkY - 1000) * CLIENT_TERRAIN_CHUNK_WORLD_SIZE;
  for (let row = 0; row < CLIENT_TERRAIN_GRASS_GRID_SIZE; row += 1) {
    for (let column = 0; column < CLIENT_TERRAIN_GRASS_GRID_SIZE; column += 1) {
      const value = buffer[row * CLIENT_TERRAIN_GRASS_GRID_SIZE + column];
      if (value < 0x80 || (value & 0x3f) >= CLIENT_TERRAIN_GRASS_CODE_COUNT) {
        continue;
      }
      records.push({
        x: originX + column * CLIENT_TERRAIN_GRASS_CELL_WORLD_SIZE,
        y: originY + row * CLIENT_TERRAIN_GRASS_CELL_WORLD_SIZE,
        code: value & 0x3f,
      });
    }
  }
  return records;
}

export function composeClientGrass(chunks) {
  if (!Array.isArray(chunks)) {
    throw new Error('客户端 grass 区块集合无效');
  }
  const coordinates = new Set();
  const records = [];
  for (const chunk of [...chunks].sort((left, right) => (
    left.y - right.y || left.x - right.x
  ))) {
    const key = `${chunk.x}:${chunk.y}`;
    if (coordinates.has(key)) {
      throw new Error(`客户端重复 grass 区块：${chunk.x},${chunk.y}`);
    }
    coordinates.add(key);
    records.push(...parseClientGrassChunk(chunk.data, chunk.x, chunk.y));
  }
  return records;
}

export function parseClientGrassAtlasConfig(buffer) {
  const tokens = buffer.toString('latin1').trim().split(/\s+/);
  const profiles = [];
  let cursor = 0;
  let sawEnd = false;
  while (cursor < tokens.length) {
    if (tokens[cursor] === '--END--') {
      cursor += 1;
      sawEnd = true;
      break;
    }
    const sheet = tokens[cursor];
    cursor += 1;
    if (!sheet || cursor + 2 >= tokens.length) {
      throw new Error(`客户端 grass 图集配置不完整：${sheet || '<末尾>'}`);
    }
    const width = Number(tokens[cursor]);
    const height = Number(tokens[cursor + 1]);
    const regionCount = Number(tokens[cursor + 2]);
    cursor += 3;
    if (
      !Number.isInteger(width)
      || !Number.isInteger(height)
      || width < 1
      || height < 1
      || !Number.isInteger(regionCount)
      || regionCount < 1
    ) {
      throw new Error(`客户端 grass 图集头无效：${sheet}`);
    }
    const regions = [];
    for (let code = 0; code < regionCount; code += 1) {
      if (cursor + CLIENT_GRASS_ATLAS_REGION_FIELDS > tokens.length) {
        throw new Error(`客户端 grass 图集区域不完整：${sheet} code ${code}`);
      }
      const values = tokens
        .slice(cursor, cursor + CLIENT_GRASS_ATLAS_REGION_FIELDS)
        .map(Number);
      cursor += CLIENT_GRASS_ATLAS_REGION_FIELDS;
      if (values.some((value) => !Number.isInteger(value))) {
        throw new Error(`客户端 grass 图集区域含非整数：${sheet} code ${code}`);
      }
      const [minX, minY, maxX, maxY, ...flags] = values;
      if (
        minX < 0
        || minY < 0
        || maxX > width
        || maxY > height
        || minX >= maxX
        || minY >= maxY
      ) {
        throw new Error(`客户端 grass 图集区域越界：${sheet} code ${code}`);
      }
      regions.push({
        code,
        bounds: {
          minX,
          minY,
          maxX,
          maxY,
          width: maxX - minX,
          height: maxY - minY,
        },
        flags,
      });
    }
    const key = sheet.replace(/\.png$/i, '').toLowerCase();
    if (profiles.some((profile) => profile.key === key)) {
      throw new Error(`客户端 grass 图集重复：${key}`);
    }
    profiles.push({
      key,
      sheetName: sheet,
      width,
      height,
      regions,
    });
  }
  if (!sawEnd) {
    throw new Error('客户端 grass 图集配置缺少 --END--');
  }
  if (cursor !== tokens.length) {
    throw new Error(`客户端 grass 图集存在多余数据：${tokens[cursor]}`);
  }
  if (profiles.length === 0) {
    throw new Error('客户端 grass 图集配置为空');
  }
  return { profiles };
}

export function resolveClientGrassAtlasRegion(profile, code) {
  if (!Number.isInteger(code)) {
    throw new Error(`客户端 grass code 不是整数：${code}`);
  }
  if (!profile?.regions?.length) {
    throw new Error('客户端 grass 图集没有区域');
  }
  const requestedIndex = Math.min(code, profile.regions.length - 1);
  const regionIndex = requestedIndex < 0 ? 0 : requestedIndex;
  return {
    requestedCode: code,
    regionIndex,
    clamped: regionIndex !== code,
    region: profile.regions[regionIndex],
  };
}

export function decodeClientAuxiliaryField(buffer, width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error('客户端辅助高度尺寸必须是正整数');
  }
  const expected = width * height * 2;
  if (buffer.length !== expected) {
    throw new Error(`客户端辅助高度长度不符：${buffer.length}，应为 ${expected}`);
  }
  return { raw: buffer, width, height };
}

export function sampleClientAuxiliaryField(field, u, v) {
  const { raw, width, height } = field;
  if (raw.length !== width * height * 2) {
    throw new Error(`客户端辅助高度长度不符：${raw.length}，应为 ${width * height * 2}`);
  }
  if (!Number.isFinite(u) || !Number.isFinite(v) || u < 0 || v < 0 || u > width - 1 || v > height - 1) {
    throw new Error(`客户端辅助高度采样越界：${u},${v}`);
  }
  const left = Math.floor(u);
  const top = Math.floor(v);
  const right = Math.min(left + 1, width - 1);
  const bottom = Math.min(top + 1, height - 1);
  const tx = u - left;
  const ty = v - top;
  const at = (x, y) => raw.readUInt16LE((y * width + x) * 2);
  const topValue = at(left, top) + (at(right, top) - at(left, top)) * tx;
  const bottomValue = at(left, bottom) + (at(right, bottom) - at(left, bottom)) * tx;
  return topValue + (bottomValue - topValue) * ty - CLIENT_TERRAIN_SURFACE_BIAS;
}

export function selectClientAuxiliaryHeight({ f, w }, u, v) {
  if (!w) {
    throw new Error('客户端辅助高度选择缺少 w 层');
  }
  const fHeight = f
    ? sampleClientAuxiliaryField(f, u, v)
    : -CLIENT_TERRAIN_SURFACE_BIAS;
  return fHeight === -CLIENT_TERRAIN_SURFACE_BIAS
    ? sampleClientAuxiliaryField(w, u, v)
    : fHeight;
}

function contiguousBounds(points) {
  const xs = [...new Set(points.map((point) => point.x))].sort((a, b) => a - b);
  const ys = [...new Set(points.map((point) => point.y))].sort((a, b) => a - b);
  for (let index = 1; index < xs.length; index += 1) {
    if (xs[index] !== xs[index - 1] + 1) {
      throw new Error(`客户端区块 X 坐标不连续：${xs[index - 1]} -> ${xs[index]}`);
    }
  }
  for (let index = 1; index < ys.length; index += 1) {
    if (ys[index] !== ys[index - 1] + 1) {
      throw new Error(`客户端区块 Y 坐标不连续：${ys[index - 1]} -> ${ys[index]}`);
    }
  }
  return {
    minX: xs[0],
    maxX: xs[xs.length - 1],
    minY: ys[0],
    maxY: ys[ys.length - 1],
    width: xs.length,
    height: ys.length,
  };
}

function chunkTable(chunks, kind, bounds) {
  const expected = bounds.width * bounds.height;
  const matched = chunks.filter((chunk) => chunk.kind === kind);
  if (matched.length !== expected) {
    throw new Error(
      `客户端 ${kind} 区块数量不符：${matched.length}，应为 ${expected}`,
    );
  }
  const table = new Map();
  for (const chunk of matched) {
    if (
      chunk.x < bounds.minX
      || chunk.x > bounds.maxX
      || chunk.y < bounds.minY
      || chunk.y > bounds.maxY
    ) {
      throw new Error(`客户端 ${kind} 区块超出边界：${chunk.x},${chunk.y}`);
    }
    const key = `${chunk.z}:${chunk.x}:${chunk.y}`;
    if (table.has(key)) {
      throw new Error(`客户端重复区块：${kind} ${chunk.x},${chunk.y},${chunk.z}`);
    }
    table.set(key, chunk.data);
  }
  return table;
}

function composeVertexField(chunks, kind, bounds, verifySeams) {
  const table = chunkTable(chunks, kind, bounds);
  const vertices = CLIENT_TERRAIN_VERTICES_PER_CHUNK;
  const rawWidth = bounds.width * CLIENT_TERRAIN_TILES_PER_CHUNK + 1;
  const rawHeight = bounds.height * CLIENT_TERRAIN_TILES_PER_CHUNK + 1;
  const raw = Buffer.alloc(rawWidth * rawHeight * 2);
  const seen = new Uint8Array(rawWidth * rawHeight);
  let overlapVertices = 0;

  for (const chunk of chunks.filter((candidate) => candidate.kind === kind)) {
    if (chunk.data.length !== CLIENT_TERRAIN_HEIGHT_BYTES) {
      throw new Error(
        `客户端 ${kind} 区块 ${chunk.x},${chunk.y} 长度不符：${chunk.data.length}`,
      );
    }
    const originX = (chunk.x - bounds.minX) * CLIENT_TERRAIN_TILES_PER_CHUNK;
    const originY = (chunk.y - bounds.minY) * CLIENT_TERRAIN_TILES_PER_CHUNK;
    for (let localY = 0; localY < vertices; localY += 1) {
      for (let localX = 0; localX < vertices; localX += 1) {
        const source = (localY * vertices + localX) * 2;
        const globalX = originX + localX;
        const globalY = originY + localY;
        const target = (globalY * rawWidth + globalX) * 2;
        const value = chunk.data.readUInt16LE(source);
        if (seen[globalY * rawWidth + globalX] !== 0) {
          overlapVertices += 1;
          if (verifySeams && raw.readUInt16LE(target) !== value) {
            throw new Error(
              `客户端 ${kind} 接缝不一致：${chunk.x},${chunk.y} 顶点 ${localX},${localY}`,
            );
          }
        } else {
          seen[globalY * rawWidth + globalX] = 1;
        }
        raw.writeUInt16LE(value, target);
      }
    }
  }

  return {
    raw,
    rawWidth,
    rawHeight,
    overlapVertices,
  };
}

export function composeClientTerrain(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error('客户端地形区块为空');
  }
  const heightChunks = chunks.filter((chunk) => chunk.kind === 'h');
  if (heightChunks.length === 0) {
    throw new Error('客户端地形缺少 h 区块');
  }
  const bounds = contiguousBounds(heightChunks);
  const height = composeVertexField(chunks, 'h', bounds, true);
  const wChunks = chunks.filter((chunk) => chunk.kind === 'w');
  const wField = wChunks.length === 0
    ? null
    : composeVertexField(chunks, 'w', bounds, false);
  const tTable = chunkTable(chunks, 't', bounds);
  const tilesWidth = bounds.width * CLIENT_TERRAIN_TILES_PER_CHUNK;
  const tilesHeight = bounds.height * CLIENT_TERRAIN_TILES_PER_CHUNK;
  const tRaw = Buffer.alloc(tilesWidth * tilesHeight);

  for (const chunk of chunks.filter((candidate) => candidate.kind === 't')) {
    if (chunk.data.length !== CLIENT_TERRAIN_T_BYTES) {
      throw new Error(
        `客户端 t 区块 ${chunk.x},${chunk.y} 长度不符：${chunk.data.length}`,
      );
    }
    const originX = (chunk.x - bounds.minX) * CLIENT_TERRAIN_TILES_PER_CHUNK;
    const originY = (chunk.y - bounds.minY) * CLIENT_TERRAIN_TILES_PER_CHUNK;
    for (let localY = 0; localY < CLIENT_TERRAIN_TILES_PER_CHUNK; localY += 1) {
      const source = localY * CLIENT_TERRAIN_TILES_PER_CHUNK;
      const target = (originY + localY) * tilesWidth + originX;
      chunk.data.copy(tRaw, target, source, source + CLIENT_TERRAIN_TILES_PER_CHUNK);
    }
  }

  const layer = Buffer.alloc(
    bounds.width * bounds.height * CLIENT_TERRAIN_LAYER_BYTES,
  );
  let layerIndex = 0;
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const data = chunks.find(
        (chunk) => chunk.kind === 'lay' && chunk.x === x && chunk.y === y && chunk.z === 0,
      )?.data;
      if (!data || data.length !== CLIENT_TERRAIN_LAYER_BYTES) {
        throw new Error(
          `客户端 lay 区块 ${x},${y} 缺失或长度不符：${data?.length ?? 0}`,
        );
      }
      data.copy(layer, layerIndex * CLIENT_TERRAIN_LAYER_BYTES);
      layerIndex += 1;
    }
  }

  return {
    bounds,
    tiles: { width: tilesWidth, height: tilesHeight },
    vertices: {
      width: height.rawWidth,
      height: height.rawHeight,
      seamOverlaps: height.overlapVertices,
    },
    heightRaw: height.raw,
    wRaw: wField?.raw ?? null,
    tRaw,
    layerRaw: layer,
    entryCount: {
      h: heightChunks.length,
      w: wField ? wChunks.length : 0,
      t: tTable.size,
    },
  };
}
