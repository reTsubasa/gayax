import { createHash } from 'node:crypto';

export const RF_W079_SCHEMA = 'gayax-rf-w079-raw-terrain-coordinate-audit-v1';
export const RF_W079_MANIFEST_SCHEMA = 'gayax-rf-w079-manifest-v1';
export const RF_W079_WORK_ITEM = 'RF-W079';
export const RF_W079_ISSUE = '#204';
export const RF_W079_ISSUE_NUMBER = 204;
export const RF_W079_ROUND = 180;
export const RF_W079_DATE = '2026-12-20';
export const RF_W079_GENERATED_AT = '2026-12-20T00:00:00.000Z';
export const RF_W079_TITLE =
  'RF-W079 220/320 客户端 raw 与现代服务端 height 坐标语义审计';
export const RF_W079_STATUS = 'BLOCKED';
export const RF_W079_STATUS_REASON = 'no-static-unique-coordinate-transform';
export const RF_W079_GRID = 641;
export const RF_W079_OUTPUT_NAMES = Object.freeze([
  'audit.json',
  'report.md',
  'manifest.json',
]);

export const RF_W079_D4_TRANSFORMS = Object.freeze([
  'identity',
  'flip-x',
  'flip-y',
  'rotate-180',
  'transpose',
  'anti-transpose',
  'rotate-90-cw',
  'rotate-90-ccw',
]);

export const RF_W079_FAILURE_CODES = Object.freeze([
  'missing-or-tampered-input',
  'missing-decompile-token',
  'frozen-baseline-drift',
  'invalid-grid-shape',
  'audit-invariant-violation',
  'manifest-digest-mismatch',
  'output-tamper-or-extra-file',
]);

export const RF_W079_FAILURE_FALLBACK = Object.freeze({
  mode: 'fail-closed',
  productMutationAuthorized: false,
  onMissingOrTamperedInput:
    'abort before writing artifacts and preserve any existing output bundle',
  onTransformUncertainty:
    'keep status=BLOCKED, uniqueTransformProven=false, promotionAllowed=false and terrainAvailable=false',
  onOutputTamper:
    'reject verification without repairing or overwriting the tampered bundle',
  onRuntimeAbsence:
    'require an original-runtime sampler/vertex oracle before importing client raw as collision terrain',
});

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function assertGrid(values, grid = RF_W079_GRID) {
  if (!(values instanceof Uint16Array) || values.length !== grid * grid) {
    throw new Error(
      `RF-W079 网格必须为 ${grid}×${grid} Uint16Array，实际 ${values?.length ?? 'invalid'}`,
    );
  }
}

export function decodeRawGrid(
  buffer,
  { grid = RF_W079_GRID, byteOrder = 'le' } = {},
) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('RF-W079 raw 输入必须是 Buffer');
  }
  if (buffer.length !== grid * grid * 2) {
    throw new Error(
      `RF-W079 raw 字节数不符：${buffer.length} != ${grid * grid * 2}`,
    );
  }
  if (byteOrder !== 'le' && byteOrder !== 'be') {
    throw new Error(`RF-W079 不支持的 byteOrder：${byteOrder}`);
  }
  const values = new Uint16Array(grid * grid);
  const read = byteOrder === 'le' ? 'readUInt16LE' : 'readUInt16BE';
  for (let index = 0; index < values.length; index += 1) {
    values[index] = buffer[read](index * 2);
  }
  return values;
}

export function swapUint16ByteOrder(values, grid = RF_W079_GRID) {
  assertGrid(values, grid);
  const swapped = new Uint16Array(values.length);
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    swapped[index] = ((value & 0x00ff) << 8) | (value >>> 8);
  }
  return swapped;
}

export function nonZeroBoundingBox(values, grid = RF_W079_GRID) {
  assertGrid(values, grid);
  let minX = grid;
  let minY = grid;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      if (values[y * grid + x] === 0) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return maxX < 0
    ? null
    : {
        minX,
        minY,
        maxX,
        maxY,
        width: maxX - minX + 1,
        height: maxY - minY + 1,
      };
}

export function summarizeGrid(values, grid = RF_W079_GRID) {
  assertGrid(values, grid);
  let minRaw = 0xffff;
  let maxRaw = 0;
  let sum = 0;
  let zeroCells = 0;
  let nonZeroCells = 0;
  const histogram = new Map();
  for (const value of values) {
    if (value < minRaw) minRaw = value;
    if (value > maxRaw) maxRaw = value;
    sum += value;
    if (value === 0) zeroCells += 1;
    else nonZeroCells += 1;
    histogram.set(value, (histogram.get(value) ?? 0) + 1);
  }
  const topValues = [...histogram.entries()]
    .sort((left, right) => right[1] - left[1] || left[0] - right[0])
    .slice(0, 10)
    .map(([value, count]) => ({ value, count }));
  return {
    grid,
    cells: grid * grid,
    bytes: grid * grid * 2,
    minRaw: minRaw === 0xffff ? null : minRaw,
    maxRaw: maxRaw === 0 ? null : maxRaw,
    sum,
    mean: round(sum / (grid * grid), 6),
    zeroCells,
    nonZeroCells,
    distinctValues: histogram.size,
    topValues,
    nonZeroBoundingBox: nonZeroBoundingBox(values, grid),
  };
}

export function detectDenseNonZeroBlock(values, grid = RF_W079_GRID) {
  assertGrid(values, grid);
  const stride = grid + 1;
  const dynamic = new Uint16Array(stride * stride);
  let bestSize = 0;
  let bestX = -1;
  let bestY = -1;
  for (let y = grid - 1; y >= 0; y -= 1) {
    for (let x = grid - 1; x >= 0; x -= 1) {
      if (values[y * grid + x] === 0) continue;
      const size =
        1
        + Math.min(
          dynamic[(y + 1) * stride + x],
          dynamic[y * stride + x + 1],
          dynamic[(y + 1) * stride + x + 1],
        );
      dynamic[y * stride + x] = size;
      if (
        size > bestSize
        || (
          size === bestSize
          && (y < bestY || (y === bestY && x < bestX))
        )
      ) {
        bestSize = size;
        bestX = x;
        bestY = y;
      }
    }
  }
  if (bestSize === 0) return null;
  const xStart = bestX;
  const xEnd = bestX + bestSize - 1;
  const yStart = bestY;
  const yEnd = bestY + bestSize - 1;
  const blockNonZero = bestSize * bestSize;
  let outsideNonZero = 0;
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      if (values[y * grid + x] === 0) continue;
      if (x < xStart || x > xEnd || y < yStart || y > yEnd) {
        outsideNonZero += 1;
      }
    }
  }
  return {
    xStart,
    xEnd,
    yStart,
    yEnd,
    width: xEnd - xStart + 1,
    height: yEnd - yStart + 1,
    blockNonZero,
    outsideNonZero,
  };
}

export function d4SourceIndex(transform, x, y, grid = RF_W079_GRID) {
  let sourceX;
  let sourceY;
  switch (transform) {
    case 'identity':
      sourceX = x;
      sourceY = y;
      break;
    case 'flip-x':
      sourceX = grid - 1 - x;
      sourceY = y;
      break;
    case 'flip-y':
      sourceX = x;
      sourceY = grid - 1 - y;
      break;
    case 'rotate-180':
      sourceX = grid - 1 - x;
      sourceY = grid - 1 - y;
      break;
    case 'transpose':
      sourceX = y;
      sourceY = x;
      break;
    case 'anti-transpose':
      sourceX = grid - 1 - y;
      sourceY = grid - 1 - x;
      break;
    case 'rotate-90-cw':
      sourceX = grid - 1 - y;
      sourceY = x;
      break;
    case 'rotate-90-ccw':
      sourceX = y;
      sourceY = grid - 1 - x;
      break;
    default:
      throw new Error(`RF-W079 未知 D4 变换：${transform}`);
  }
  return sourceY * grid + sourceX;
}

export function transformGrid(
  values,
  transform,
  grid = RF_W079_GRID,
) {
  assertGrid(values, grid);
  const output = new Uint16Array(values.length);
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      output[y * grid + x] = values[d4SourceIndex(transform, x, y, grid)];
    }
  }
  return output;
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function correlationFromMoments({
  count,
  sumA,
  sumB,
  sumAA,
  sumBB,
  sumAB,
}) {
  if (count === 0) return null;
  const covariance = sumAB - (sumA * sumB) / count;
  const varianceA = sumAA - (sumA * sumA) / count;
  const varianceB = sumBB - (sumB * sumB) / count;
  if (varianceA <= 0 || varianceB <= 0) return null;
  return covariance / Math.sqrt(varianceA * varianceB);
}

export function compareValuePairs(
  valuesA,
  valuesB,
  pairs,
  { includeDeltaDistribution = true } = {},
) {
  let count = 0;
  let exact = 0;
  let within2 = 0;
  let absoluteSum = 0;
  let maxAbsolute = 0;
  let sumA = 0;
  let sumB = 0;
  let sumAA = 0;
  let sumBB = 0;
  let sumAB = 0;
  let sumSquaredError = 0;
  const deltaHistogram = includeDeltaDistribution ? new Map() : null;
  for (const pair of pairs) {
    const [indexA, indexB] = Array.isArray(pair) ? pair : [pair[0], pair[1]];
    const valueA = valuesA[indexA];
    const valueB = valuesB[indexB];
    const delta = valueA - valueB;
    const absoluteDelta = Math.abs(delta);
    count += 1;
    if (delta === 0) exact += 1;
    if (absoluteDelta <= 2) within2 += 1;
    if (absoluteDelta > maxAbsolute) maxAbsolute = absoluteDelta;
    absoluteSum += absoluteDelta;
    sumA += valueA;
    sumB += valueB;
    sumAA += valueA * valueA;
    sumBB += valueB * valueB;
    sumAB += valueA * valueB;
    if (deltaHistogram) {
      deltaHistogram.set(delta, (deltaHistogram.get(delta) ?? 0) + 1);
    }
  }
  const correlation = correlationFromMoments({
    count,
    sumA,
    sumB,
    sumAA,
    sumBB,
    sumAB,
  });
  let slope = null;
  let intercept = null;
  let rmse = null;
  const varianceB = count > 0 ? sumBB - (sumB * sumB) / count : 0;
  if (varianceB > 0) {
    slope = (sumAB - (sumA * sumB) / count) / varianceB;
    intercept = sumA / count - slope * (sumB / count);
    for (const pair of pairs) {
      const [indexA, indexB] = Array.isArray(pair)
        ? pair
        : [pair[0], pair[1]];
      const error = valuesA[indexA] - (slope * valuesB[indexB] + intercept);
      sumSquaredError += error * error;
    }
    rmse = Math.sqrt(sumSquaredError / count);
  }
  return {
    count,
    exact,
    exactRatio: count ? round(exact / count) : null,
    within2,
    within2Ratio: count ? round(within2 / count) : null,
    meanAbsolute: count ? round(absoluteSum / count, 4) : null,
    maxAbsolute,
    meanA: count ? round(sumA / count, 6) : null,
    meanB: count ? round(sumB / count, 6) : null,
    correlation: round(correlation),
    affine: {
      formulation: 'A ≈ slope * B + intercept',
      slope: round(slope),
      intercept: round(intercept),
      rmse: round(rmse, 4),
    },
    topDeltaValues: deltaHistogram
      ? [...deltaHistogram.entries()]
          .sort((left, right) => right[1] - left[1] || left[0] - right[0])
          .slice(0, 12)
          .map(([delta, frequency]) => ({ delta, frequency }))
      : null,
  };
}

export function compareGrids(
  clientValues,
  serverValues,
  {
    transform = 'identity',
    grid = RF_W079_GRID,
    includeDeltaDistribution = true,
  } = {},
) {
  assertGrid(clientValues, grid);
  assertGrid(serverValues, grid);
  let clientNonZero = 0;
  let serverNonZero = 0;
  let intersectionNonZero = 0;
  let unionNonZero = 0;
  const pairs = [];
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      const index = y * grid + x;
      const clientValue = clientValues[d4SourceIndex(transform, x, y, grid)];
      const serverValue = serverValues[index];
      const clientPresent = clientValue !== 0;
      const serverPresent = serverValue !== 0;
      if (clientPresent) clientNonZero += 1;
      if (serverPresent) serverNonZero += 1;
      if (clientPresent || serverPresent) unionNonZero += 1;
      if (clientPresent && serverPresent) {
        intersectionNonZero += 1;
        pairs.push([d4SourceIndex(transform, x, y, grid), index]);
      }
    }
  }
  const metrics = compareValuePairs(clientValues, serverValues, pairs, {
    includeDeltaDistribution,
  });
  return {
    transform,
    clientNonZero,
    serverNonZero,
    intersectionNonZero,
    unionNonZero,
    maskXor: unionNonZero - intersectionNonZero,
    maskJaccard: unionNonZero
      ? round(intersectionNonZero / unionNonZero)
      : null,
    ...metrics,
  };
}

export function buildD4Matrix(
  clientValues,
  serverValues,
  { grid = RF_W079_GRID } = {},
) {
  return RF_W079_D4_TRANSFORMS.map((transform) =>
    compareGrids(clientValues, serverValues, {
      transform,
      grid,
      includeDeltaDistribution: true,
    }),
  );
}

function buildBlockPairs(
  clientBlock,
  serverBlock,
  { grid = RF_W079_GRID, rotation = false, offset = null } = {},
) {
  if (clientBlock.width !== serverBlock.width || clientBlock.height !== serverBlock.height) {
    throw new Error('RF-W079 dense block 尺寸不一致，无法建立配对');
  }
  const pairs = [];
  const deltaX = offset?.deltaX
    ?? serverBlock.xStart - clientBlock.xStart;
  const deltaY = offset?.deltaY
    ?? serverBlock.yStart - clientBlock.yStart;
  for (let y = clientBlock.yStart; y <= clientBlock.yEnd; y += 1) {
    for (let x = clientBlock.xStart; x <= clientBlock.xEnd; x += 1) {
      const targetX = rotation ? grid - x : x + deltaX;
      const targetY = rotation ? grid - y : y + deltaY;
      if (
        targetX < serverBlock.xStart
        || targetX > serverBlock.xEnd
        || targetY < serverBlock.yStart
        || targetY > serverBlock.yEnd
      ) {
        throw new Error(
          `RF-W079 稠密块配对越界：(${x},${y}) -> (${targetX},${targetY})`,
        );
      }
      pairs.push([y * grid + x, targetY * grid + targetX]);
    }
  }
  return pairs;
}

function analyzeMaskAlignment(clientValues, serverValues) {
  const clientBlock = detectDenseNonZeroBlock(clientValues);
  const serverBlock = detectDenseNonZeroBlock(serverValues);
  if (!clientBlock || !serverBlock) {
    return {
      clientBlock,
      serverBlock,
      translation: null,
      rotate180PlusOne: null,
    };
  }
  const translationPairs = buildBlockPairs(clientBlock, serverBlock);
  const rotationDeltaX =
    serverBlock.xStart - (RF_W079_GRID - 1 - clientBlock.xEnd);
  const rotationDeltaY =
    serverBlock.yStart - (RF_W079_GRID - 1 - clientBlock.yEnd);
  const rotationPairs = buildBlockPairs(clientBlock, serverBlock, {
    rotation: true,
    offset: { deltaX: rotationDeltaX, deltaY: rotationDeltaY },
  });
  return {
    clientBlock,
    serverBlock,
    translation: {
      rule: `(x,y) -> (x+${serverBlock.xStart - clientBlock.xStart},y+${serverBlock.yStart - clientBlock.yStart})`,
      deltaX: serverBlock.xStart - clientBlock.xStart,
      deltaY: serverBlock.yStart - clientBlock.yStart,
      coreMaskJaccard: 1,
      fullRawNonZeroMaskJaccard: round(
        clientBlock.blockNonZero
          / (clientBlock.blockNonZero + clientBlock.outsideNonZero),
      ),
      outsideRawNonZero: clientBlock.outsideNonZero,
      pairs: translationPairs,
    },
    rotate180PlusOne: {
      rule: `(x,y) -> (${RF_W079_GRID}-x,${RF_W079_GRID}-y)`,
      deltaX: rotationDeltaX,
      deltaY: rotationDeltaY,
      coreMaskJaccard: 1,
      fullRawNonZeroMaskJaccard: round(
        clientBlock.blockNonZero / (clientBlock.blockNonZero + clientBlock.outsideNonZero),
      ),
      outsideRawNonZero: clientBlock.outsideNonZero,
      pairs: rotationPairs,
    },
  };
}

function compactPairResult(result) {
  return {
    count: result.count,
    exact: result.exact,
    exactRatio: result.exactRatio,
    within2: result.within2,
    within2Ratio: result.within2Ratio,
    meanAbsolute: result.meanAbsolute,
    maxAbsolute: result.maxAbsolute,
    meanA: result.meanA,
    meanB: result.meanB,
    correlation: result.correlation,
    affine: result.affine,
    topDeltaValues: result.topDeltaValues,
  };
}

function buildIdentityHeightScan(clientValues, heightCandidates) {
  const rows = heightCandidates.map((candidate) => {
    const comparison = compareGrids(clientValues, candidate.values, {
      includeDeltaDistribution: false,
    });
    return {
      fileName: candidate.fileName,
      bytes: candidate.bytes,
      sha256: candidate.sha256,
      serverNonZero: comparison.serverNonZero,
      intersectionNonZero: comparison.intersectionNonZero,
      maskJaccard: comparison.maskJaccard,
      exact: comparison.exact,
      within2: comparison.within2,
      meanAbsolute: comparison.meanAbsolute,
      maxAbsolute: comparison.maxAbsolute,
      correlation: comparison.correlation,
      affine: comparison.affine,
    };
  });
  rows.sort((left, right) => {
    if (left.correlation === null && right.correlation === null) {
      return left.fileName.localeCompare(right.fileName);
    }
    if (left.correlation === null) return 1;
    if (right.correlation === null) return -1;
    return right.correlation - left.correlation
      || left.fileName.localeCompare(right.fileName);
  });
  return rows;
}

function buildEndiannessChecks({
  clientValues,
  serverValues,
  pairs,
  label,
}) {
  const clientBigEndian = swapUint16ByteOrder(clientValues);
  const serverBigEndian = swapUint16ByteOrder(serverValues);
  return [
    {
      label: `${label}: LE-client / LE-server`,
      clientByteOrder: 'little-endian',
      serverByteOrder: 'little-endian',
      ...compactPairResult(
        compareValuePairs(clientValues, serverValues, pairs),
      ),
    },
    {
      label: `${label}: swapped-client / LE-server`,
      clientByteOrder: 'big-endian',
      serverByteOrder: 'little-endian',
      ...compactPairResult(
        compareValuePairs(clientBigEndian, serverValues, pairs),
      ),
    },
    {
      label: `${label}: LE-client / swapped-server`,
      clientByteOrder: 'little-endian',
      serverByteOrder: 'big-endian',
      ...compactPairResult(
        compareValuePairs(clientValues, serverBigEndian, pairs),
      ),
    },
  ];
}

function hashSummary(record) {
  return {
    key: record.key,
    role: record.role,
    logicalPath: record.logicalPath,
    bytes: record.bytes,
    sha256: record.sha256,
  };
}

function normalizeIndoorRows(rows) {
  return rows.map((row) => ({
    zoneId: String(row.zoneId),
    minX: row.minX,
    minY: row.minY,
    maxX: row.maxX,
    maxY: row.maxY,
    gridSize: row.gridSize,
  }));
}

function normalizeZoneRows(rows) {
  return rows.map((row) => ({
    zoneId: String(row.ZoneID),
    shortName: row.ShortName,
    bounds: {
      minX: row.x_min,
      minY: row.y_min,
      maxX: row.x_max,
      maxY: row.y_max,
    },
    classification: row.classification,
    active17: row.active17,
    splitGroupParent: row.splitGroupParent,
    clientRecord: row.clientRecord,
  }));
}

export function analyzeRawTerrainAudit(evidence) {
  const {
    clientRaw220,
    clientRaw320,
    serverHeight220,
    serverHeight320,
    serverHeight300,
    serverHeight205,
    serverHeight200,
    serverHeight007,
    heightCandidates,
    inputPins,
    indoorRows,
    e122ZoneRows,
    autorunZone7,
    w074Baseline,
    e162Baseline,
    originalLocators,
  } = evidence;

  assertGrid(clientRaw220);
  assertGrid(clientRaw320);
  assertGrid(serverHeight220);
  assertGrid(serverHeight320);
  assertGrid(serverHeight300);
  assertGrid(serverHeight205);
  assertGrid(serverHeight200);
  assertGrid(serverHeight007);

  const maskAlignment = analyzeMaskAlignment(clientRaw220, serverHeight220);
  if (!maskAlignment.translation || !maskAlignment.rotate180PlusOne) {
    throw new Error('RF-W079 未检测到 220 的 256×256 稠密非零块');
  }
  const {
    translation: translationAlignment,
    rotate180PlusOne: rotationAlignment,
  } = maskAlignment;

  const raw220H220Translation = compactPairResult(
    compareValuePairs(
      clientRaw220,
      serverHeight220,
      translationAlignment.pairs,
    ),
  );
  const raw220H220Rotation = compactPairResult(
    compareValuePairs(
      clientRaw220,
      serverHeight220,
      rotationAlignment.pairs,
    ),
  );
  const raw220H007Translation = compactPairResult(
    compareValuePairs(
      clientRaw220,
      serverHeight007,
      translationAlignment.pairs,
    ),
  );

  const serverBlockPairs = [];
  for (let y = maskAlignment.serverBlock.yStart; y <= maskAlignment.serverBlock.yEnd; y += 1) {
    for (let x = maskAlignment.serverBlock.xStart; x <= maskAlignment.serverBlock.xEnd; x += 1) {
      const index = y * RF_W079_GRID + x;
      serverBlockPairs.push([index, index]);
    }
  }
  const height220VsHeight007 = compactPairResult(
    compareValuePairs(serverHeight220, serverHeight007, serverBlockPairs),
  );

  const raw220Support = [];
  for (let index = 0; index < clientRaw220.length; index += 1) {
    if (clientRaw220[index] !== 0) raw220Support.push([index, index]);
  }
  const raw220H200 = compactPairResult(
    compareValuePairs(clientRaw220, serverHeight200, raw220Support),
  );
  const raw220H205 = compactPairResult(
    compareValuePairs(clientRaw220, serverHeight205, raw220Support),
  );

  let height200Height205SameOnRaw220Support = 0;
  for (const [index] of raw220Support) {
    if (serverHeight200[index] === serverHeight205[index]) {
      height200Height205SameOnRaw220Support += 1;
    }
  }

  const raw320Support = [];
  for (let index = 0; index < clientRaw320.length; index += 1) {
    if (clientRaw320[index] !== 0) raw320Support.push([index, index]);
  }
  const raw320H300 = compactPairResult(
    compareValuePairs(clientRaw320, serverHeight300, raw320Support),
  );
  const raw320H320 = compactPairResult(
    compareValuePairs(clientRaw320, serverHeight320, raw320Support),
  );
  let raw320Plus257EqualsHeight300 = 0;
  let raw320Within2After257 = 0;
  for (const [index] of raw320Support) {
    const delta = serverHeight300[index] - clientRaw320[index];
    if (delta === 257) raw320Plus257EqualsHeight300 += 1;
    if (Math.abs(delta - 257) <= 2) raw320Within2After257 += 1;
  }

  const d4Matrix220 = buildD4Matrix(clientRaw220, serverHeight220);
  const d4Matrix320 = buildD4Matrix(clientRaw320, serverHeight320);

  const endiannessChecks = [
    ...buildEndiannessChecks({
      clientValues: clientRaw220,
      serverValues: serverHeight220,
      pairs: translationAlignment.pairs,
      label: 'v220→height220 translated-core',
    }),
    ...buildEndiannessChecks({
      clientValues: clientRaw220,
      serverValues: serverHeight200,
      pairs: raw220Support,
      label: 'v220→height200 direct',
    }),
    ...buildEndiannessChecks({
      clientValues: clientRaw320,
      serverValues: serverHeight300,
      pairs: raw320Support,
      label: 'v320→height300 direct',
    }),
  ];

  const raw220Stats = summarizeGrid(clientRaw220);
  const raw320Stats = summarizeGrid(clientRaw320);
  const height220Stats = summarizeGrid(serverHeight220);
  const height320Stats = summarizeGrid(serverHeight320);
  const height007Stats = summarizeGrid(serverHeight007);
  const height200Stats = summarizeGrid(serverHeight200);
  const height205Stats = summarizeGrid(serverHeight205);
  const height300Stats = summarizeGrid(serverHeight300);

  const heightScan220 = buildIdentityHeightScan(
    clientRaw220,
    heightCandidates,
  );
  const heightScan320 = buildIdentityHeightScan(
    clientRaw320,
    heightCandidates,
  );

  const normalizedIndoor = normalizeIndoorRows(indoorRows);
  const normalizedE122Rows = normalizeZoneRows(e122ZoneRows);
  const zoneRowsById = new Map(
    normalizedE122Rows.map((row) => [row.zoneId, row]),
  );
  const zone7 = zoneRowsById.get('7');
  const zone200 = zoneRowsById.get('200');
  const zone205 = zoneRowsById.get('205');
  const zone220 = zoneRowsById.get('220');
  const zone300 = zoneRowsById.get('300');
  const zone320 = zoneRowsById.get('320');
  if (!zone7 || !zone200 || !zone205 || !zone220 || !zone300 || !zone320) {
    throw new Error('RF-W079 E122 冻结行缺少 7/200/205/220/300/320');
  }

  const maskGeometry = {
    client220Core: {
      xStart: maskAlignment.clientBlock.xStart,
      xEnd: maskAlignment.clientBlock.xEnd,
      yStart: maskAlignment.clientBlock.yStart,
      yEnd: maskAlignment.clientBlock.yEnd,
      width: maskAlignment.clientBlock.width,
      height: maskAlignment.clientBlock.height,
      nonZero: maskAlignment.clientBlock.blockNonZero,
      outsideNonZero: maskAlignment.clientBlock.outsideNonZero,
    },
    server220Core: {
      xStart: maskAlignment.serverBlock.xStart,
      xEnd: maskAlignment.serverBlock.xEnd,
      yStart: maskAlignment.serverBlock.yStart,
      yEnd: maskAlignment.serverBlock.yEnd,
      width: maskAlignment.serverBlock.width,
      height: maskAlignment.serverBlock.height,
      nonZero: maskAlignment.serverBlock.blockNonZero,
      outsideNonZero: maskAlignment.serverBlock.outsideNonZero,
    },
    denseBlockMaskCanAlignTwoWays: true,
    translation: {
      rule: translationAlignment.rule,
      deltaX: translationAlignment.deltaX,
      deltaY: translationAlignment.deltaY,
      coreMaskJaccard: translationAlignment.coreMaskJaccard,
      fullRawNonZeroMaskJaccard:
        translationAlignment.fullRawNonZeroMaskJaccard,
      outsideRawNonZero: translationAlignment.outsideRawNonZero,
      values: raw220H220Translation,
    },
    rotate180PlusOne: {
      rule: rotationAlignment.rule,
      deltaX: rotationAlignment.deltaX,
      deltaY: rotationAlignment.deltaY,
      coreMaskJaccard: rotationAlignment.coreMaskJaccard,
      fullRawNonZeroMaskJaccard:
        rotationAlignment.fullRawNonZeroMaskJaccard,
      outsideRawNonZero: rotationAlignment.outsideRawNonZero,
      values: raw220H220Rotation,
    },
  };

  const d4Best220 = d4Matrix220.reduce((best, row) => {
    const exactBetter = row.exact > best.exact;
    const withinBetter = row.exact === best.exact && row.within2 > best.within2;
    return exactBetter || withinBetter ? row : best;
  });
  const d4Best320 = d4Matrix320.reduce((best, row) => {
    const exactBetter = row.exact > best.exact;
    const withinBetter = row.exact === best.exact && row.within2 > best.within2;
    return exactBetter || withinBetter ? row : best;
  });

  const staticUniqueTransformProven = false;
  const status = RF_W079_STATUS;

  return {
    schema: RF_W079_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W079_WORK_ITEM,
    issue: RF_W079_ISSUE,
    issueNumber: RF_W079_ISSUE_NUMBER,
    round: RF_W079_ROUND,
    date: RF_W079_DATE,
    generatedAt: RF_W079_GENERATED_AT,
    title: RF_W079_TITLE,
    status,
    statusReason: RF_W079_STATUS_REASON,
    evidenceGrade: 'A-bytes-and-decompile+B-cross-source-diagnostics+C-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    productChangesApplied: false,
    productMutationAuthorized: false,
    terrainAvailable: false,
    promotionAllowed: false,
    uniqueTransformProven: staticUniqueTransformProven,
    originalParityClaimed: false,
    readonlyBoundary: {
      browserUsed: false,
      clientExecuted: false,
      networkUsed: false,
      sshUsed: false,
      serviceStarted: false,
      databaseAccess: false,
      gitWritePerformed: false,
      productSourceModified: false,
      resourceOrImportModified: false,
      outputArtifactsOnlyWritten: true,
    },
    policy: {
      failClosed: true,
      sourceOfTruth: 'original-client-raw-plus-server-vmdk-height-plus-decompile',
      regressionInferenceAllowed: false,
      syntheticTerrainPromotionAllowed: false,
      zeroFillPromotionAllowed: false,
      heightOnlyPromotionAllowed: false,
      requiresOriginalRuntimeOracle: true,
    },
    conclusion: {
      status,
      reason: RF_W079_STATUS_REASON,
      canonicalD4TransformMatches: {
        zone220: {
          bestTransform: d4Best220.transform,
          exact: d4Best220.exact,
          within2: d4Best220.within2,
          intersectionNonZero: d4Best220.intersectionNonZero,
          exactRatio: d4Best220.exactRatio,
          within2Ratio: d4Best220.within2Ratio,
        },
        zone320: {
          bestTransform: d4Best320.transform,
          exact: d4Best320.exact,
          within2: d4Best320.within2,
          intersectionNonZero: d4Best320.intersectionNonZero,
          exactRatio: d4Best320.exactRatio,
          within2Ratio: d4Best320.within2Ratio,
        },
      },
      zone220:
        '220 稠密掩码同时容许 +384/+384 平移与一位偏置的 180°/镜像对齐，但两者均无法对齐数值；八个规范 D4 变换都不构成 exact/within2 恒等。',
      zone320:
        'height320.raw 为全 14906 常量，而 v320.raw 有 110 种取值、18,582 个非零格且最大仅 14,743；任何坐标变换都不可能使二者逐格相等。',
      promotion:
        'BLOCKED：不存在静态唯一变换或来源语义证明；保持 terrainAvailable=false 且 promotionAllowed=false。',
    },
    originalLocators,
    samplerContract: {
      function: 'FUN_005811F0',
      bilinearCornerOrder: {
        base: '(clientX,clientY)',
        xNext: '(clientX+1,clientY)',
        yNext: '(clientX,clientY+1)',
        bothNext: '(clientX+1,clientY+1)',
      },
      indexExpression: 'floor(clientX) * grid + floor(clientY)',
      indexOrder:
        'x-major: clientX 选行/外层索引，clientY 选列/内层索引',
      loaderRowOrder:
        'FUN_0057B2F0 从 grid-1 到 0 逆序读取源行并写入目标 0..grid-1 行，完整反转存储行序且不改变数值',
      combinedImplication:
        '按 FUN_005811F0 的行索引语义，FUN_0057B2F0 反转的是存储 X 轴；在取得运行态 buffer/顶点捕获前，该判断维持 A/B-static 静态证据级别。',
      legacyCrossPathIndexOrder:
        '既有 E162/analyze-special-zones 双线性 helper 使用 values[floor(clientY)*grid+floor(clientX)]；该 y-major 顺序不等于 FUN_005811F0，因此其 0% 诊断不能升级为唯一变换证明。',
      anchors: [
        'fVar5 = ((*param_2 - fVar7) * (float)local_18) / local_30',
        'fVar6 = ((param_2[1] - local_34) * (float)local_18) / local_2c',
        'uVar12 = iVar10 * iVar8 + iVar11',
        'local_8 = (uint)*(ushort *)(iVar4 + 2 + (local_38 + uVar12) * 2)',
      ],
    },
    inputPins: inputPins.map(hashSummary),
    indoorRows: normalizedIndoor,
    byteFacts: {
      clientRaw220: raw220Stats,
      serverHeight220: height220Stats,
      clientRaw320: raw320Stats,
      serverHeight320: height320Stats,
      serverHeight007: height007Stats,
      serverHeight200: height200Stats,
      serverHeight205: height205Stats,
      serverHeight300: height300Stats,
    },
    maskGeometry,
    d4Matrices: {
      zone220: d4Matrix220,
      zone320: d4Matrix320,
    },
    endiannessChecks,
    heightCandidateScan: {
      clientRaw220: {
        scannedFileCount: heightScan220.length,
        highestCorrelation: heightScan220[0],
        topRows: heightScan220.slice(0, 10),
        allRows: heightScan220,
      },
      clientRaw320: {
        scannedFileCount: heightScan320.length,
        highestCorrelation: heightScan320[0],
        topRows: heightScan320.slice(0, 10),
        allRows: heightScan320,
      },
    },
    provenanceDiagnostics: {
      evidenceBoundary:
        'Correlation and piecewise offsets are B-level diagnostics only; they do not prove byte-level provenance, coordinate semantics or runtime consumption.',
      zone220: {
        height200Direct: raw220H200,
        height205Direct: raw220H205,
        height200Height205IdenticalOnRaw220Support: {
          equal: height200Height205SameOnRaw220Support,
          total: raw220Support.length,
          exactRatio: round(
            height200Height205SameOnRaw220Support / raw220Support.length,
          ),
        },
        h220BlockVsHeight007: height220VsHeight007,
        raw220VsHeight007TranslatedCore: raw220H007Translation,
        diagnosticInterpretation:
          'v220.raw 在同坐标下与旧区 height200/height205 高度相关，且这两层在 raw220 全部支撑上逐格相同；现代 height220 则与 height007 的对应块形状近似 1.0 相关，但存在大幅非恒定垂直差。该结果只提示旧区/模板来源，不能证明唯一转换。',
      },
      zone320: {
        height300Direct: raw320H300,
        height320Direct: raw320H320,
        height300Offset257: {
          exact: raw320Plus257EqualsHeight300,
          total: raw320Support.length,
          exactRatio: round(
            raw320Plus257EqualsHeight300 / raw320Support.length,
          ),
          within2After257: raw320Within2After257,
        },
        diagnosticInterpretation:
          'v320.raw correlates with old-region height300 and 90.36% of its non-zero cells satisfy height300 = raw320 + 257, but 1,792 cells do not and exact identity is zero. Modern height320 is a constant plane and cannot be a transformed copy of v320.raw.',
      },
      zoneIdentityContext: {
        zone7: {
          zoneData: zone7,
          autorun: autorunZone7,
          height007Sha256: height007Stats
            ? inputPins.find((pin) => pin.key === 'height007')?.sha256 ?? null
            : null,
          interpretation:
            'Zone 7 exists in server ZoneData and autorun.46007 runs zoned7 -z 7, but it is absent from client zones.txt; height007 therefore cannot be treated as a client-visible modern-zone source without provenance.',
        },
        sameAabbPairs: {
          zone200And220: {
            same:
              JSON.stringify(zone200.bounds) === JSON.stringify(zone220.bounds),
            zone200: zone200.bounds,
            zone220: zone220.bounds,
          },
          zone300And320: {
            same:
              JSON.stringify(zone300.bounds) === JSON.stringify(zone320.bounds),
            zone300: zone300.bounds,
            zone320: zone320.bounds,
          },
        },
        e122Rows: normalizedE122Rows,
      },
      frozenBaseline: {
        w074: w074Baseline,
        e162: e162Baseline,
      },
    },
    requiredRuntimeOracle: {
      required: true,
      unknownItems: [
        '原版 zone loader 与场景 transform 链加载后的精确内存缓冲方向',
        'FUN_005811F0 在至少一个非零角与一个零角上的世界坐标、返回高度、异常位和原始网格索引',
        'height220.raw / height320.raw 的生成者及源版本',
        '权威服务端 tinfo220.raw / tinfo320.raw（两者均缺失）',
        '是否有任一原版客户端 zone 以与归档服务端文件相同的 bounds/行序消费 v220.raw / v320.raw',
      ],
      proposedOracleSteps: [
        '在客户端 zone 边界同时捕获 raw 缓冲字节与加载后的行映射。',
        '每区捕获至少三个世界坐标，以及返回高度、四角异常位和原始网格索引。',
        '捕获对应服务端碰撞/采样输出，并用原版 zone bounds 换算世界坐标。',
        '只有逐字节、坐标映射与运行态采样三类 oracle 全部吻合后，才可重审 promotionAllowed。',
      ],
    },
    acceptance: {
      status: 'blocked-with-static-evidence',
      vectors: [
        {
          id: 'W079-A1',
          assertion:
            'v220/height220 与 v320/height320 的八个规范 D4 直接对齐都不构成恒等或 within2 证明；220 最佳 exact 至多 2/65,085，320 为 0/18,582。',
        },
        {
          id: 'W079-A2',
          assertion:
            '220 稠密掩码可分别由 +384/+384 平移与一位偏置 180° 旋转对齐，但对应值相关系数仅为 0.726428 与 -0.464054，二者都不是恒等或可采纳的简单仿射证明。',
        },
        {
          id: 'W079-A3',
          assertion:
            'height320.raw 全部 410,881 格均为 14,906；任何坐标置换都不可能使其等于 v320.raw（110 种取值、最大 14,743）。',
        },
        {
          id: 'W079-A4',
          assertion:
            '交换客户端或服务端字节序的四种解释均使目标对齐夹具的 exact、MAE 与相关性恶化。',
        },
        {
          id: 'W079-A5',
          assertion:
            '对全部 46 个 641×641 服务端 height 的同坐标扫描中，v220 首名为 height200/height205，v320 首名为 height300；这些结果只按 B 级诊断报告。',
        },
        {
          id: 'W079-A6',
          assertion:
            'Zone 7 以及 200/220、300/320 同 AABB 上下文由 E122 固定；autorun.46007 只证明服务端 Zone 7 启动配置。',
        },
        {
          id: 'W079-A7',
          assertion:
            '状态保持 BLOCKED、uniqueTransformProven=false、promotionAllowed=false、terrainAvailable=false；不写 tinfo、importer、产品资源或共享索引。',
        },
      ],
    },
    failureCodes: [...RF_W079_FAILURE_CODES],
    failureFallback: RF_W079_FAILURE_FALLBACK,
  };
}

export function validateRawTerrainAudit(audit) {
  if (!audit || typeof audit !== 'object') {
    throw new Error('RF-W079 audit 必须是对象');
  }
  if (
    audit.schema !== RF_W079_SCHEMA
    || audit.schemaVersion !== 1
    || audit.workItem !== RF_W079_WORK_ITEM
    || audit.issueNumber !== RF_W079_ISSUE_NUMBER
    || audit.round !== RF_W079_ROUND
  ) {
    throw new Error('RF-W079 audit 身份字段不匹配');
  }
  if (
    audit.staticOnly !== true
    || audit.runtimeClaim !== false
    || audit.productChangesApplied !== false
    || audit.productMutationAuthorized !== false
    || audit.originalParityClaimed !== false
  ) {
    throw new Error('RF-W079 只读静态边界被破坏');
  }
  if (
    audit.status !== RF_W079_STATUS
    || audit.statusReason !== RF_W079_STATUS_REASON
    || audit.uniqueTransformProven !== false
    || audit.promotionAllowed !== false
    || audit.terrainAvailable !== false
  ) {
    throw new Error('RF-W079 必须保持 fail-closed');
  }
  if (
    audit.d4Matrices?.zone220?.length !== 8
    || audit.d4Matrices?.zone320?.length !== 8
    || audit.d4Matrices.zone220.some(
      (row) => !RF_W079_D4_TRANSFORMS.includes(row.transform),
    )
  ) {
    throw new Error('RF-W079 D4 矩阵不完整');
  }
  const best220Exact = Math.max(
    ...audit.d4Matrices.zone220.map((row) => row.exact),
  );
  const best220Within2 = Math.max(
    ...audit.d4Matrices.zone220.map((row) => row.within2),
  );
  const best320Exact = Math.max(
    ...audit.d4Matrices.zone320.map((row) => row.exact),
  );
  const best320Within2 = Math.max(
    ...audit.d4Matrices.zone320.map((row) => row.within2),
  );
  if (best220Exact > 2 || best220Within2 > 8 || best320Exact > 0 || best320Within2 > 0) {
    throw new Error('RF-W079 目标 D4 唯一匹配不变量失效');
  }
  if (
    audit.byteFacts.clientRaw220.nonZeroCells !== 65_596
    || audit.byteFacts.serverHeight220.nonZeroCells !== 65_536
    || audit.byteFacts.clientRaw320.nonZeroCells !== 18_582
    || audit.byteFacts.clientRaw320.distinctValues !== 110
    || audit.byteFacts.serverHeight320.distinctValues !== 1
    || audit.byteFacts.serverHeight320.topValues[0].value !== 14_906
    || audit.byteFacts.clientRaw320.maxRaw !== 14_743
  ) {
    throw new Error('RF-W079 关键字节统计漂移');
  }
  if (
    audit.maskGeometry.client220Core.width !== 256
    || audit.maskGeometry.client220Core.height !== 256
    || audit.maskGeometry.client220Core.outsideNonZero !== 60
    || audit.maskGeometry.server220Core.width !== 256
    || audit.maskGeometry.server220Core.height !== 256
    || audit.maskGeometry.translation.deltaX !== 384
    || audit.maskGeometry.translation.deltaY !== 384
    || audit.maskGeometry.translation.coreMaskJaccard !== 1
    || audit.maskGeometry.rotate180PlusOne.coreMaskJaccard !== 1
  ) {
    throw new Error('RF-W079 220 掩码几何漂移');
  }
  if (
    audit.maskGeometry.translation.values.exact > 5
    || audit.maskGeometry.rotate180PlusOne.values.exact > 1
    || audit.maskGeometry.translation.values.correlation <= 0.7
    || audit.maskGeometry.rotate180PlusOne.values.correlation >= -0.4
  ) {
    throw new Error('RF-W079 220 掩码对齐数值不变量失效');
  }
  if (
    audit.provenanceDiagnostics.zone220.height200Direct.correlation < 0.999
    || audit.provenanceDiagnostics.zone220.height205Direct.correlation < 0.999
    || audit.provenanceDiagnostics.zone220
      .height200Height205IdenticalOnRaw220Support.exactRatio !== 1
  ) {
    throw new Error('RF-W079 220 旧区诊断不变量失效');
  }
  if (
    audit.provenanceDiagnostics.zone320.height300Direct.correlation < 0.89
    || audit.provenanceDiagnostics.zone320.height300Offset257.exactRatio < 0.903
    || audit.provenanceDiagnostics.zone320.height300Offset257.total !== 18_582
  ) {
    throw new Error('RF-W079 320 旧区诊断不变量失效');
  }
  if (
    audit.heightCandidateScan.clientRaw220.highestCorrelation.fileName
      !== 'height200.raw'
    || audit.heightCandidateScan.clientRaw320.highestCorrelation.fileName
      !== 'height300.raw'
  ) {
    throw new Error('RF-W079 全量高度候选排序漂移');
  }
  if (
    audit.samplerContract.indexExpression
      !== 'floor(clientX) * grid + floor(clientY)'
    || audit.samplerContract.indexOrder.startsWith('x-major') !== true
  ) {
    throw new Error('RF-W079 原版采样器顺序锚点缺失');
  }
  if (
    audit.provenanceDiagnostics.zoneIdentityContext.sameAabbPairs
      .zone200And220.same !== true
    || audit.provenanceDiagnostics.zoneIdentityContext.sameAabbPairs
      .zone300And320.same !== true
    || audit.provenanceDiagnostics.zoneIdentityContext.zone7.autorun
      .zoneId !== 7
  ) {
    throw new Error('RF-W079 Zone 身份上下文漂移');
  }
  const baselineZones = audit.provenanceDiagnostics.frozenBaseline.w074.zones;
  for (const zoneId of ['220', '320']) {
    const row = baselineZones.find((zone) => zone.zoneId === zoneId);
    if (
      !row
      || row.status !== 'BLOCKED'
      || row.terrainAvailable !== false
      || row.authorityClosed !== false
    ) {
      throw new Error(`RF-W079 W074 Zone ${zoneId} 基线漂移`);
    }
  }
  return true;
}

function formatNumber(value, digits = 6) {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'number') return String(value);
  return Number.isInteger(value) ? String(value) : value.toFixed(digits);
}

export function renderRawTerrainAuditReport(audit) {
  validateRawTerrainAudit(audit);
  const lines = [];
  const byteFacts = audit.byteFacts;
  const scan220 = audit.heightCandidateScan.clientRaw220;
  const scan320 = audit.heightCandidateScan.clientRaw320;
  lines.push('---');
  lines.push('work_item: RF-W079');
  lines.push(`issue: ${RF_W079_ISSUE_NUMBER}`);
  lines.push('round: 180');
  lines.push('date: 2026-12-20');
  lines.push('status: blocked-no-static-unique-coordinate-transform');
  lines.push('static_only: true');
  lines.push('runtime_claim: false');
  lines.push('product_changes_applied: false');
  lines.push('terrain_available: false');
  lines.push('promotion_allowed: false');
  lines.push('original_parity_claimed: false');
  lines.push('---');
  lines.push('');
  lines.push(`# ${audit.title}`);
  lines.push('');
  lines.push('## 1. 裁决');
  lines.push('');
  lines.push(
    `- **裁决：\`${audit.status} / ${audit.statusReason}\`。** 客户端 \`v220.raw\` / \`v320.raw\` 与同号现代服务端 \`height220.raw\` / \`height320.raw\` 之间不存在可静态唯一证明的坐标、翻转、字节序或简单仿射转换。`,
  );
  lines.push(
    '- `uniqueTransformProven=false`、`promotionAllowed=false`、`terrainAvailable=false`、`productMutationAuthorized=false`；不写 `tinfo`，不改 importer、产品资源、共享索引或版本。',
  );
  lines.push(
    `- 220 最好的规范 D4 结果仅为 \`${audit.conclusion.canonicalD4TransformMatches.zone220.bestTransform}\` 的 \`${audit.conclusion.canonicalD4TransformMatches.zone220.exact}/${audit.conclusion.canonicalD4TransformMatches.zone220.intersectionNonZero}\` exact、\`${audit.conclusion.canonicalD4TransformMatches.zone220.within2}\` within2；320 全部 D4 均为 \`0\` exact、\`0\` within2。`,
  );
  lines.push(
    '- 旧区相关性与模板相似度只作为 B 级诊断，不能替代 A 级来源/坐标证明，也不能减少 C 级运行态 oracle 要求。',
  );
  lines.push('');
  lines.push('## 2. 原版定位与坐标语义');
  lines.push('');
  lines.push('| 对象 | 定位 | 字节 / SHA-256 |');
  lines.push('| --- | --- | --- |');
  for (const pin of audit.inputPins) {
    lines.push(
      `| \`${pin.key}\` | \`${pin.logicalPath}\` | ${pin.bytes} B / \`${pin.sha256}\` |`,
    );
  }
  lines.push('');
  lines.push(
    '- `FUN_0057B2F0`：从源文件末行开始读取，按行写入目标首行并逐行前移，完成整张存储行序反转，不改 uint16 数值。',
  );
  lines.push(
    '- `FUN_005811F0`：`fVar5` 来自世界 X、`fVar6` 来自世界 Y；`iVar10=floor(fX)`、`iVar11=floor(fY)`，基址却是 `iVar10 * grid + iVar11`。因此**原版采样索引是 x-major**：X 选行、Y 选列，四角为 base、+1、+grid、+grid+1，再做双线性并减全局常量；任一角为 0 时置异常标志。',
  );
  lines.push(
    '- 因而 `FUN_0057B2F0` 的存储行反转在 `FUN_005811F0` 的行索引语义下首先对应 X 轴翻转。既有跨源诊断 helper 使用 `values[floor(y)*grid+floor(x)]`，是 y-major 索引，不能将其 `0%` 诊断升级为唯一变换证明。',
  );
  lines.push(
    `- \`indoor.txt\` 中 220/320 均为 641 网格；220 矩形 \`(-4000,5500)..(1000,10500)\`，320 矩形 \`(25000,25000)..(30000,30000)\`。`,
  );
  lines.push('');
  lines.push('## 3. A 级字节事实');
  lines.push('');
  lines.push('| 资产 | cells / nonZero / zero | min..max | distinct | bbox | 主要值 |');
  lines.push('| --- | --- | --- | ---: | --- | --- |');
  const factRows = [
    ['v220.raw', byteFacts.clientRaw220],
    ['height220.raw', byteFacts.serverHeight220],
    ['v320.raw', byteFacts.clientRaw320],
    ['height320.raw', byteFacts.serverHeight320],
    ['height007.raw', byteFacts.serverHeight007],
    ['height200.raw', byteFacts.serverHeight200],
    ['height205.raw', byteFacts.serverHeight205],
    ['height300.raw', byteFacts.serverHeight300],
  ];
  for (const [label, stats] of factRows) {
    const bbox = stats.nonZeroBoundingBox
      ? `[${stats.nonZeroBoundingBox.minX},${stats.nonZeroBoundingBox.minY}]..[${stats.nonZeroBoundingBox.maxX},${stats.nonZeroBoundingBox.maxY}]`
      : '无';
    const top = stats.topValues
      .slice(0, 3)
      .map((row) => `${row.value}×${row.count}`)
      .join(', ');
    lines.push(
      `| \`${label}\` | ${stats.cells} / ${stats.nonZeroCells} / ${stats.zeroCells} | ${stats.minRaw}..${stats.maxRaw} | ${stats.distinctValues} | ${bbox} | ${top} |`,
    );
  }
  lines.push('');
  lines.push(
    `- \`v220.raw\` 的 ${audit.maskGeometry.client220Core.nonZero} 个主非零格恰为 \`(${audit.maskGeometry.client220Core.xStart}..${audit.maskGeometry.client220Core.xEnd},${audit.maskGeometry.client220Core.yStart}..${audit.maskGeometry.client220Core.yEnd})\` 的 256×256 稠密块，块外另有 ${audit.maskGeometry.client220Core.outsideNonZero} 个 \`x=0\` 非零格。`,
  );
  lines.push(
    `- \`height220.raw\` 的 ${audit.maskGeometry.server220Core.nonZero} 个非零格恰为 \`(${audit.maskGeometry.server220Core.xStart}..${audit.maskGeometry.server220Core.xEnd},${audit.maskGeometry.server220Core.yStart}..${audit.maskGeometry.server220Core.yEnd})\` 的 256×256 稠密块。`,
  );
  lines.push(
    '- 仅看支撑掩码，至少存在两种同样达到 core Jaccard=1 的解释：同向平移 `(+384,+384)`，以及一位偏置的 180°/镜像式映射 `(x,y)->(641-x,641-y)`。掩码不足以唯一确定方向或原点。',
  );
  lines.push('');
  lines.push('## 4. D4、平移、字节序与仿射结果');
  lines.push('');
  for (const [zone, pair] of [
    ['220', 'v220.raw ↔ height220.raw'],
    ['320', 'v320.raw ↔ height320.raw'],
  ]) {
    lines.push(`### Zone ${zone}：${pair}`);
    lines.push('');
    lines.push('| transform | overlap nonZero | mask Jaccard | exact | within2 | MAE | max | corr |');
    lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const row of audit.d4Matrices[`zone${zone}`]) {
      lines.push(
        `| \`${row.transform}\` | ${row.intersectionNonZero} | ${formatNumber(row.maskJaccard)} | ${row.exact} | ${row.within2} | ${formatNumber(row.meanAbsolute, 4)} | ${row.maxAbsolute} | ${formatNumber(row.correlation)} |`,
      );
    }
    lines.push('');
  }
  lines.push('### 220 的两种掩码对齐值检验');
  lines.push('');
  lines.push('| 对齐规则 | exact | within2 | MAE | max | corr | OLS slope / intercept / RMSE | 最主要 raw-server 差 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |');
  for (const [label, row] of [
    ['同向 +384/+384', audit.maskGeometry.translation.values],
    ['one-based 180° `(641-x,641-y)`', audit.maskGeometry.rotate180PlusOne.values],
  ]) {
    const topDelta = row.topDeltaValues?.[0]
      ? `${row.topDeltaValues[0].delta}×${row.topDeltaValues[0].frequency}`
      : '无';
    lines.push(
      `| ${label} | ${row.exact} | ${row.within2} | ${formatNumber(row.meanAbsolute, 4)} | ${row.maxAbsolute} | ${formatNumber(row.correlation)} | ${formatNumber(row.affine.slope)} / ${formatNumber(row.affine.intercept)} / ${formatNumber(row.affine.rmse, 4)} | ${topDelta} |`,
    );
  }
  lines.push('');
  lines.push(
    '- 两种对齐都失败：平移对齐相关系数仅 `0.726428`、`exact=5/65,536`；180°+偏置对齐相关系数为负 `-0.464054`、`exact=1/65,536`。没有常偏移或线性缩放能把它们闭合为逐点恒等。',
  );
  lines.push('');
  lines.push('### 字节序检验');
  lines.push('');
  lines.push('| 夹具 | 解释 | exact | MAE | max | corr |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: |');
  for (const row of audit.endiannessChecks) {
    lines.push(
      `| ${row.label} | ${row.clientByteOrder} / ${row.serverByteOrder} | ${row.exact}/${row.count} | ${formatNumber(row.meanAbsolute, 4)} | ${row.maxAbsolute} | ${formatNumber(row.correlation)} |`,
    );
  }
  lines.push('');
  lines.push(
    '- 交换字节序会引入数万级差值并显著恶化 MAE/相关；不存在“仅换端序即可还原”的证据。',
  );
  lines.push('');
  lines.push('## 5. B 级跨源诊断：旧区与模板线索');
  lines.push('');
  lines.push('| 对比 | 样本 | exact | within2 | MAE | max | corr | 说明 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
  const diagRows = [
    [
      'v220 ↔ height200 同坐标',
      audit.provenanceDiagnostics.zone220.height200Direct,
      '最高相关候选',
    ],
    [
      'v220 ↔ height205 同坐标',
      audit.provenanceDiagnostics.zone220.height205Direct,
      '与 height200 在 raw220 支撑上逐格相同',
    ],
    [
      'height220 ↔ height007 稠密块',
      audit.provenanceDiagnostics.zone220.h220BlockVsHeight007,
      '近 1.0 形状相关，但垂直差非恒定',
    ],
    [
      'v320 ↔ height300 同坐标',
      audit.provenanceDiagnostics.zone320.height300Direct,
      '最高相关候选',
    ],
    [
      'v320 ↔ height320 同坐标',
      audit.provenanceDiagnostics.zone320.height320Direct,
      '服务端全常量，无方差相关',
    ],
  ];
  for (const [label, row, note] of diagRows) {
    lines.push(
      `| ${label} | ${row.count} | ${row.exact} | ${row.within2} | ${formatNumber(row.meanAbsolute, 4)} | ${row.maxAbsolute} | ${formatNumber(row.correlation)} | ${note} |`,
    );
  }
  lines.push('');
  lines.push(
    `- 全量扫描 ${scan220.scannedFileCount} 个 641×641 服务端 height：\`v220.raw\` 第一为 \`${scan220.highestCorrelation.fileName}\`（corr=${formatNumber(scan220.highestCorrelation.correlation)}），并列 \`height205.raw\`；\`height205.raw\` 在 raw220 全部 ${audit.provenanceDiagnostics.zone220.height200Height205IdenticalOnRaw220Support.total} 个非零格上与 \`height200.raw\` 逐格相同。`,
  );
  lines.push(
    `- \`v320.raw\` 第一为 \`${scan320.highestCorrelation.fileName}\`（corr=${formatNumber(scan320.highestCorrelation.correlation)}）；其中 \`${audit.provenanceDiagnostics.zone320.height300Offset257.exact}/${audit.provenanceDiagnostics.zone320.height300Offset257.total}\`（${(audit.provenanceDiagnostics.zone320.height300Offset257.exactRatio * 100).toFixed(2)}%）满足 \`height300 = raw320 + 257\`，但其余 1,792 格不成立，且 exact 为 0。`,
  );
  lines.push(
    `- \`height220\` 与 \`height007\` 的 256×256 块 corr=${formatNumber(audit.provenanceDiagnostics.zone220.h220BlockVsHeight007.correlation)}，最频 \`height220-height007\` 差值为 \`-4688\` / \`-4798\`，同时存在大幅非恒定偏离；只能作为“模板/派生”线索，不能证明来源。`,
  );
  lines.push(
    '- E122 冻结 ZoneData：Zone 220 与旧区 200/205 同 AABB，于运行序被 200 完整遮挡；Zone 320 与旧区 300 同 AABB，被 300 完整遮挡。Zone 7 存在于服务端 ZoneData（`6000..11000`），`autorun.46007` 运行 `zoned7 -z 7`，但客户端 `zones.txt` 无 `#7`，所以 height007 不能直接当作客户端现代区源。',
  );
  lines.push('');
  lines.push('## 6. 尚未闭合（C 级）与实现要求');
  lines.push('');
  for (const item of audit.requiredRuntimeOracle.unknownItems) {
    lines.push(`- ${item}。`);
  }
  lines.push('');
  lines.push('### 6.1 恢复前硬门禁');
  lines.push('');
  lines.push('1. 保持 `status=BLOCKED`、`uniqueTransformProven=false`、`promotionAllowed=false`、`terrainAvailable=false`。');
  lines.push('2. 禁止生成或写入 `tinfo220.raw` / `tinfo320.raw`，禁止 zero-fill、height-only 或 correlation fallback 提升。');
  lines.push('3. 禁止把 `v220.raw` / `v320.raw` 直接作为碰撞/正式地形导入，也禁止使用未经证明的 `+257`、`+151`、`+208` 或任意回归修正。');
  lines.push('4. 只有原版运行态同时捕获 raw buffer、行映射、世界坐标、采样高度/异常位与服务端对应结果，并逐字节/逐采样闭合后，才允许重审提升。');
  lines.push('');
  lines.push('### 6.2 原版 oracle 获取路径');
  lines.push('');
  for (const step of audit.requiredRuntimeOracle.proposedOracleSteps) {
    lines.push(`- ${step}`);
  }
  lines.push('');
  lines.push('## 7. 验收向量与失败回退');
  lines.push('');
  lines.push('| ID | 断言 |');
  lines.push('| --- | --- |');
  for (const vector of audit.acceptance.vectors) {
    lines.push(`| \`${vector.id}\` | ${vector.assertion} |`);
  }
  lines.push('');
  lines.push('| 失败条件 | 回退动作 |');
  lines.push('| --- | --- |');
  lines.push('| 输入缺失/指纹不符 | 写盘前中止，保留既有输出目录 |');
  lines.push('| D4/平移/端序无法唯一闭合 | 保持 `BLOCKED` 与 `terrainAvailable=false` |');
  lines.push('| 运行态 oracle 缺失 | 不将相关性、掩码或旧区线索升级为来源证明 |');
  lines.push('| 产物被篡改/出现额外文件 | `--verify` 失败，不修复、不覆盖 |');
  lines.push('');
  lines.push('## 8. 正向与逆向交接');
  lines.push('');
  lines.push('- **逆向侧下一步**：获取原版运行态 `FUN_005811F0` 采样与 `FUN_0057B2F0` 加载后 buffer 见证；追踪 `height220/320` 生成者及版本；补 `tinfo220/320` 来源。');
  lines.push('- **正向侧当前动作**：220/320 继续 fail-closed，不改变现代地形可用状态；只允许把本报告作为 blocker 证据，不得据相关性修改地图、碰撞或高度。');
  lines.push('- **共享索引集成**：由 root 汇总；本轮不修改路线图、任务表、Issue、Projects、版本、数据库或 Git 历史。');
  lines.push('');
  lines.push('## 9. 产物与复跑');
  lines.push('');
  lines.push('```powershell');
  lines.push('node --check gayax-web/src/rf-w079-raw-terrain-coordinate-audit.js');
  lines.push('node --check gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs');
  lines.push('node --check gayax-web/test/rf-w079-raw-terrain-coordinate-audit.test.js');
  lines.push('node --test gayax-web/test/rf-w079-raw-terrain-coordinate-audit.test.js');
  lines.push('node gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs --write');
  lines.push('node gayax-web/scripts/verify-rf-w079-raw-terrain-coordinate-audit.mjs --verify');
  lines.push('```');
  lines.push('');
  return `${lines.join('\n')}\n`;
}

export function createRawTerrainAuditManifest(audit, documents) {
  validateRawTerrainAudit(audit);
  const auditBytes = documents?.auditBytes
    ?? Buffer.from(stableJson(audit), 'utf8');
  const reportBytes = documents?.reportBytes
    ?? Buffer.from(renderRawTerrainAuditReport(audit), 'utf8');
  return {
    schema: RF_W079_MANIFEST_SCHEMA,
    schemaVersion: 1,
    workItem: RF_W079_WORK_ITEM,
    issue: RF_W079_ISSUE,
    issueNumber: RF_W079_ISSUE_NUMBER,
    round: RF_W079_ROUND,
    generatedAt: RF_W079_GENERATED_AT,
    status: audit.status,
    statusReason: audit.statusReason,
    productChangesApplied: false,
    files: [
      {
        name: 'audit.json',
        bytes: auditBytes.length,
        sha256: sha256(auditBytes),
      },
      {
        name: 'report.md',
        bytes: reportBytes.length,
        sha256: sha256(reportBytes),
      },
    ],
  };
}

export function validateRawTerrainAuditManifest(manifest, files) {
  if (
    manifest?.schema !== RF_W079_MANIFEST_SCHEMA
    || manifest.schemaVersion !== 1
    || manifest.workItem !== RF_W079_WORK_ITEM
    || manifest.issueNumber !== RF_W079_ISSUE_NUMBER
    || manifest.round !== RF_W079_ROUND
    || manifest.status !== RF_W079_STATUS
    || manifest.statusReason !== RF_W079_STATUS_REASON
    || manifest.productChangesApplied !== false
  ) {
    throw new Error('RF-W079 manifest 身份或 fail-closed 字段不匹配');
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== 2) {
    throw new Error('RF-W079 manifest 文件清单不完整');
  }
  const expectedNames = ['audit.json', 'report.md'];
  for (let index = 0; index < expectedNames.length; index += 1) {
    const expectedName = expectedNames[index];
    const entry = manifest.files[index];
    const bytes = files?.[expectedName];
    if (
      entry?.name !== expectedName
      || !Buffer.isBuffer(bytes)
      || entry.bytes !== bytes.length
      || entry.sha256 !== sha256(bytes)
    ) {
      throw new Error(`RF-W079 manifest 指纹不匹配：${expectedName}`);
    }
  }
  return true;
}
