import fs from 'node:fs';
import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const MAX_PIXEL_COUNT = 4096 * 4096;
const DEFAULT_CELL_SIZE = 64;

const analysisCache = new Map();

function paethPredictor(left, up, upperLeft) {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) {
    return left;
  }
  return upDistance <= upperLeftDistance ? up : upperLeft;
}

function unfilterScanlines(inflated, width, height, bytesPerPixel) {
  const stride = width * bytesPerPixel;
  const expectedLength = (stride + 1) * height;
  if (inflated.length !== expectedLength) {
    throw new Error(
      `PNG 像素数据长度不匹配：期望 ${expectedLength}，实际 ${inflated.length}`,
    );
  }
  const output = Buffer.alloc(stride * height);
  for (let row = 0; row < height; row += 1) {
    const sourceOffset = row * (stride + 1);
    const filter = inflated[sourceOffset];
    const targetOffset = row * stride;
    for (let column = 0; column < stride; column += 1) {
      const raw = inflated[sourceOffset + 1 + column];
      const left = column >= bytesPerPixel
        ? output[targetOffset + column - bytesPerPixel]
        : 0;
      const up = row > 0
        ? output[targetOffset - stride + column]
        : 0;
      const upperLeft = row > 0 && column >= bytesPerPixel
        ? output[targetOffset - stride + column - bytesPerPixel]
        : 0;
      let value;
      if (filter === 0) {
        value = raw;
      } else if (filter === 1) {
        value = raw + left;
      } else if (filter === 2) {
        value = raw + up;
      } else if (filter === 3) {
        value = raw + Math.floor((left + up) / 2);
      } else if (filter === 4) {
        value = raw + paethPredictor(left, up, upperLeft);
      } else {
        throw new Error(`不支持的 PNG 行过滤器：${filter}`);
      }
      output[targetOffset + column] = value & 0xff;
    }
  }
  return output;
}

function readPngChunks(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 33) {
    throw new Error('PNG 文件过短');
  }
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('PNG 签名无效');
  }
  let offset = 8;
  let header = null;
  let palette = null;
  let transparency = null;
  const dataChunks = [];
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buffer.length) {
      throw new Error(`PNG 块 ${type} 越界`);
    }
    const data = buffer.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      if (length !== 13) throw new Error('IHDR 长度无效');
      header = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
    } else if (type === 'PLTE') {
      palette = Buffer.from(data);
    } else if (type === 'tRNS') {
      transparency = Buffer.from(data);
    } else if (type === 'IDAT') {
      dataChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }
  if (!header) throw new Error('PNG 缺少 IHDR');
  if (dataChunks.length === 0) throw new Error('PNG 缺少 IDAT');
  if (
    !header.width
    || !header.height
    || header.width * header.height > MAX_PIXEL_COUNT
  ) {
    throw new Error('PNG 尺寸无效或过大');
  }
  if (header.bitDepth !== 8 && header.bitDepth !== 16) {
    throw new Error(`不支持的 PNG 位深：${header.bitDepth}`);
  }
  const channels = channelsForColorType(header.colorType);
  const bytesPerPixel = channels * (header.bitDepth / 8);
  const expectedSize = (header.width * bytesPerPixel + 1) * header.height;
  return {
    header,
    palette,
    transparency,
    inflated: zlib.inflateSync(Buffer.concat(dataChunks), {
      maxOutputLength: expectedSize,
    }),
  };
}

function channelsForColorType(colorType) {
  if (colorType === 0) return 1;
  if (colorType === 2) return 3;
  if (colorType === 3) return 1;
  if (colorType === 4) return 2;
  if (colorType === 6) return 4;
  throw new Error(`不支持的 PNG 颜色类型：${colorType}`);
}

export function decodePng(buffer) {
  const {
    header,
    palette,
    transparency,
    inflated,
  } = readPngChunks(buffer);
  const {
    width,
    height,
    bitDepth,
    colorType,
    compression,
    filter,
    interlace,
  } = header;
  if (!width || !height || width * height > MAX_PIXEL_COUNT) {
    throw new Error('PNG 尺寸无效或过大');
  }
  if (compression !== 0 || filter !== 0 || interlace !== 0) {
    throw new Error('仅支持非隔行、标准压缩与过滤的 PNG');
  }
  if (bitDepth !== 8 && bitDepth !== 16) {
    throw new Error(`不支持的 PNG 位深：${bitDepth}`);
  }
  const channels = channelsForColorType(colorType);
  if (colorType === 3 && bitDepth !== 8) {
    throw new Error('调色板 PNG 仅支持 8 位索引');
  }
  const bytesPerSample = bitDepth / 8;
  const transparencyMask = bytesPerSample === 2 ? 0xffff : 0xff;
  const bytesPerPixel = channels * bytesPerSample;
  const unfiltered = unfilterScanlines(
    inflated,
    width,
    height,
    bytesPerPixel,
  );
  const rgba = Buffer.alloc(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const source = pixel * bytesPerPixel;
    const target = pixel * 4;
    let red = 0;
    let green = 0;
    let blue = 0;
    let alpha = 255;
    if (colorType === 0) {
      red = green = blue = unfiltered[source];
      if (transparency?.length >= 2) {
        const transparentSample = transparency.readUInt16BE(0)
          & transparencyMask;
        const sample = bytesPerSample === 2
          ? unfiltered.readUInt16BE(source)
          : unfiltered[source];
        if (sample === transparentSample) alpha = 0;
      }
    } else if (colorType === 2) {
      red = unfiltered[source];
      green = unfiltered[source + bytesPerSample];
      blue = unfiltered[source + bytesPerSample * 2];
      if (transparency?.length >= 6) {
        const sampleRed = unfiltered[source];
        const sampleGreen = unfiltered[source + bytesPerSample];
        const sampleBlue = unfiltered[source + bytesPerSample * 2];
        const transparentRed = transparency.readUInt16BE(0) & transparencyMask;
        const transparentGreen = transparency.readUInt16BE(2) & transparencyMask;
        const transparentBlue = transparency.readUInt16BE(4) & transparencyMask;
        if (
          sampleRed === transparentRed
          && sampleGreen === transparentGreen
          && sampleBlue === transparentBlue
        ) {
          alpha = 0;
        }
      }
    } else if (colorType === 3) {
      const index = unfiltered[source];
      if (!palette || index * 3 + 2 >= palette.length) {
        throw new Error('PNG 调色板索引越界');
      }
      red = palette[index * 3];
      green = palette[index * 3 + 1];
      blue = palette[index * 3 + 2];
      if (transparency && index < transparency.length) {
        alpha = transparency[index];
      }
    } else if (colorType === 4) {
      red = green = blue = unfiltered[source];
      alpha = unfiltered[source + bytesPerSample];
    } else if (colorType === 6) {
      red = unfiltered[source];
      green = unfiltered[source + bytesPerSample];
      blue = unfiltered[source + bytesPerSample * 2];
      alpha = unfiltered[source + bytesPerSample * 3];
    }
    rgba[target] = red;
    rgba[target + 1] = green;
    rgba[target + 2] = blue;
    rgba[target + 3] = alpha;
  }
  return {
    width,
    height,
    bitDepth,
    colorType,
    channels,
    hasAlphaMetadata: (
      colorType === 4
      || colorType === 6
      || transparency !== null
    ),
    data: rgba,
  };
}

function pixelIsVisible(rgba, index) {
  return rgba[index + 3] >= 16;
}

function pixelIsStrong(rgba, index) {
  return rgba[index + 3] >= 128;
}

function pixelIsBlack(rgba, index) {
  return (
    rgba[index] <= 8
    && rgba[index + 1] <= 8
    && rgba[index + 2] <= 8
  );
}

function summarizePixels(decoded) {
  const { width, height, data } = decoded;
  const pixelCount = width * height;
  let visibleCount = 0;
  let strongCount = 0;
  let transparentCount = 0;
  let partialAlphaCount = 0;
  let blackCount = 0;
  let nonBlackVisibleCount = 0;
  let alphaSum = 0;
  let lumaSum = 0;
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const index = pixel * 4;
    const alpha = data[index + 3];
    alphaSum += alpha;
    const visible = pixelIsVisible(data, index);
    if (visible) {
      visibleCount += 1;
      lumaSum += (
        data[index] * 0.2126
        + data[index + 1] * 0.7152
        + data[index + 2] * 0.0722
      );
      if (pixelIsBlack(data, index)) blackCount += 1;
      else nonBlackVisibleCount += 1;
      if (pixelIsStrong(data, index)) strongCount += 1;
    }
    if (alpha <= 15) transparentCount += 1;
    else if (alpha < 250) partialAlphaCount += 1;
  }
  return {
    pixelCount,
    visibleCount,
    strongCount,
    visibleRatio: visibleCount / pixelCount,
    strongRatio: strongCount / pixelCount,
    transparentRatio: transparentCount / pixelCount,
    partialAlphaRatio: partialAlphaCount / pixelCount,
    blackRatio: visibleCount > 0 ? blackCount / visibleCount : 0,
    nonBlackVisibleRatio: nonBlackVisibleCount / pixelCount,
    meanAlpha: alphaSum / pixelCount / 255,
    meanLuma: visibleCount > 0 ? lumaSum / visibleCount / 255 : 0,
  };
}

function summarizeCell(decoded, x, y, width, height) {
  const { width: imageWidth, data } = decoded;
  const border = 2;
  let visibleCount = 0;
  let strongCount = 0;
  let borderPixels = 0;
  let borderVisible = 0;
  let centerPixels = 0;
  let centerVisible = 0;
  let nonBlackVisible = 0;
  let lumaSum = 0;
  let saturationSum = 0;
  const centerStartX = Math.floor(width * 0.25);
  const centerEndX = Math.ceil(width * 0.75);
  const centerStartY = Math.floor(height * 0.25);
  const centerEndY = Math.ceil(height * 0.75);
  for (let localY = 0; localY < height; localY += 1) {
    for (let localX = 0; localX < width; localX += 1) {
      const index = ((y + localY) * imageWidth + x + localX) * 4;
      const visible = pixelIsVisible(data, index);
      if (visible) {
        visibleCount += 1;
        if (pixelIsStrong(data, index)) strongCount += 1;
        if (!pixelIsBlack(data, index)) nonBlackVisible += 1;
        lumaSum += (
          data[index] * 0.2126
          + data[index + 1] * 0.7152
          + data[index + 2] * 0.0722
        );
        const maximum = Math.max(data[index], data[index + 1], data[index + 2]);
        const minimum = Math.min(data[index], data[index + 1], data[index + 2]);
        saturationSum += maximum > 0 ? (maximum - minimum) / maximum : 0;
      }
      const onBorder = (
        localX < border
        || localY < border
        || localX >= width - border
        || localY >= height - border
      );
      if (onBorder) {
        borderPixels += 1;
        if (visible) borderVisible += 1;
      }
      const inCenter = (
        localX >= centerStartX
        && localX < centerEndX
        && localY >= centerStartY
        && localY < centerEndY
      );
      if (inCenter) {
        centerPixels += 1;
        if (visible) centerVisible += 1;
      }
    }
  }
  const pixelCount = width * height;
  return {
    visibleCount,
    visibleRatio: visibleCount / pixelCount,
    strongRatio: strongCount / pixelCount,
    borderVisibleRatio: borderPixels > 0 ? borderVisible / borderPixels : 0,
    centerVisibleRatio: centerPixels > 0 ? centerVisible / centerPixels : 0,
    nonBlackRatio: visibleCount > 0 ? nonBlackVisible / visibleCount : 0,
    meanLuma: visibleCount > 0 ? lumaSum / visibleCount / 255 : 0,
    meanSaturation: visibleCount > 0 ? saturationSum / visibleCount : 0,
  };
}

function candidateCellSize(width, height) {
  const shortest = Math.min(width, height);
  const longest = Math.max(width, height);
  if (
    shortest >= DEFAULT_CELL_SIZE
    && width % DEFAULT_CELL_SIZE === 0
    && height % DEFAULT_CELL_SIZE === 0
  ) {
    return DEFAULT_CELL_SIZE;
  }
  if (
    shortest >= 32
    && width % 32 === 0
    && height % 32 === 0
    && longest >= shortest * 2
  ) {
    return 32;
  }
  return 0;
}

function scoreAtlasCell(stats) {
  if (stats.visibleRatio < 0.02 || stats.visibleRatio > 0.72) return -1;
  if (stats.borderVisibleRatio > 0.22) return -1;
  if (stats.centerVisibleRatio < 0.02) return -1;
  return (
    stats.centerVisibleRatio * 2.2
    + stats.strongRatio * 1.8
    + stats.nonBlackRatio * 0.8
    + stats.meanLuma * 0.5
    + stats.meanSaturation * 2
    - stats.borderVisibleRatio * 2.5
  );
}

function detectAtlas(decoded) {
  const { width, height } = decoded;
  const cellSize = candidateCellSize(width, height);
  if (!cellSize) return null;
  const columns = width / cellSize;
  const rows = height / cellSize;
  if (columns * rows < 2) return null;
  const cells = [];
  let eligibleCount = 0;
  let crossingCells = 0;
  let best = null;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const stats = summarizeCell(
        decoded,
        column * cellSize,
        row * cellSize,
        cellSize,
        cellSize,
      );
      if (stats.visibleRatio >= 0.02) eligibleCount += 1;
      if (stats.visibleRatio >= 0.02 && stats.borderVisibleRatio > 0.22) {
        crossingCells += 1;
      }
      const score = scoreAtlasCell(stats);
      if (score >= 0 && (!best || score > best.score)) {
        best = {
          score,
          column,
          row,
          stats,
        };
      }
    }
  }
  const boundaryConnected = crossingCells > 0 && eligibleCount > 1;
  const atlasDetected = Boolean(best) && !(
    columns * rows === 4
    && columns === 2
    && rows === 2
    && boundaryConnected
    && eligibleCount <= 2
  );
  if (!atlasDetected || !best) {
    return {
      detected: false,
      cellSize,
      columns,
      rows,
      eligibleCount,
      crossingCells,
      crop: null,
    };
  }
  return {
    detected: true,
    cellSize,
    columns,
    rows,
    eligibleCount,
    crossingCells,
    crop: {
      x: best.column * cellSize,
      y: best.row * cellSize,
      width: cellSize,
      height: cellSize,
      column: best.column,
      row: best.row,
      columns,
      rows,
      cellSize,
    },
    selectedCell: {
      score: best.score,
      ...best.stats,
    },
  };
}

function classifyBlend(decoded, metrics) {
  const hasAlphaChannel = decoded.colorType === 4 || decoded.colorType === 6;
  const opaqueRgb = decoded.colorType === 0 || decoded.colorType === 2;
  if (opaqueRgb && metrics.blackRatio >= 0.55) return 'screen';
  if (!hasAlphaChannel && metrics.transparentRatio < 0.01 && metrics.blackRatio >= 0.55) {
    return 'screen';
  }
  return 'normal';
}

export function analyzePng(buffer, options = {}) {
  const decoded = decodePng(buffer);
  const metrics = summarizePixels(decoded);
  const blendMode = classifyBlend(decoded, metrics);
  const atlas = detectAtlas(decoded);
  const rawEmpty = metrics.visibleRatio < 0.003;
  const pureBlackUnsafe = (
    blendMode === 'screen'
    && metrics.nonBlackVisibleRatio < 0.005
  );
  const safe = !rawEmpty && !pureBlackUnsafe;
  return {
    schema: 1,
    ...options.metadata,
    width: decoded.width,
    height: decoded.height,
    bitDepth: decoded.bitDepth,
    colorType: decoded.colorType,
    hasAlpha: decoded.hasAlphaMetadata,
    hasTransparency: metrics.transparentRatio >= 0.01 || metrics.partialAlphaRatio >= 0.01,
    ...metrics,
    blendMode,
    safe,
    empty: rawEmpty,
    atlas: atlas?.detected ?? false,
    atlasGrid: atlas
      ? {
        cellSize: atlas.cellSize,
        columns: atlas.columns,
        rows: atlas.rows,
        eligibleCount: atlas.eligibleCount,
        crossingCells: atlas.crossingCells,
      }
      : null,
    crop: atlas?.crop ?? null,
  };
}

export function analyzeMagicFrameFile(filePath, metadata = {}) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  const signature = `${stat.size}:${stat.mtimeMs}`;
  const cached = analysisCache.get(filePath);
  if (cached?.signature === signature) {
    return { ...cached.value, ...metadata };
  }
  try {
    const value = analyzePng(fs.readFileSync(filePath));
    analysisCache.set(filePath, { signature, value });
    return { ...value, ...metadata };
  } catch {
    return null;
  }
}

export function clearMagicFrameAnalysisCache() {
  analysisCache.clear();
}
