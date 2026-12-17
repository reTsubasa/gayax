#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parsePngHeader } from '../src/client-map-format.js';
import {
  classifyEnvironmentShapeVisibility,
  ENVIRONMENT_EXTRA_BLOCK_TYPES,
  ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
} from '../src/environment-mesh.js';
import {
  MODERN_ZONE_COMPOSITIONS,
  TOB_TYPE_DISPATCH,
  parseTobBuffer,
} from '../src/environment-layout.js';
import {
  collectSceneLods,
  parseNif,
} from '../src/nif-format.js';
import { readGrsFile } from './grs.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const defaultClient = path.resolve(
  projectRoot,
  '..',
  'Gayax辉煌客户端',
  'Gayax辉煌客户端',
);
const CLIENT_UNITS_PER_WORLD_UNIT = 20;
const DEFAULT_OUTPUT_JSON = path.join(
  projectRoot,
  'output',
  'vegetation-audit.json',
);
const DEFAULT_OUTPUT_MD = path.join(
  projectRoot,
  'output',
  'vegetation-audit.md',
);

const PACKAGE_SPECS = Object.freeze([
  Object.freeze({
    key: 'trees',
    relativePath: 'Resource/TObjects/trees.grs',
    layer: 'geometry',
    loadEntries: true,
  }),
  Object.freeze({
    key: 'treesPng',
    relativePath: 'Resource/TObjects/trees_png.grs',
    layer: 'png',
    loadEntries: true,
  }),
  Object.freeze({
    key: 'treesDds',
    relativePath: 'Resource/TObjects/trees_dds.grs',
    layer: 'dds',
    loadEntries: false,
  }),
  Object.freeze({
    key: 'grass',
    relativePath: 'Resource/TObjects/grass.grs',
    layer: 'geometry',
    loadEntries: true,
  }),
  Object.freeze({
    key: 'grassPng',
    relativePath: 'Resource/TObjects/grass_png.grs',
    layer: 'png',
    loadEntries: true,
  }),
  Object.freeze({
    key: 'grassDds',
    relativePath: 'Resource/TObjects/grass_dds.grs',
    layer: 'dds',
    loadEntries: false,
  }),
  Object.freeze({
    key: 'realtree',
    relativePath: 'Resource/TObjects/realtree.grs',
    layer: 'geometry',
    loadEntries: true,
  }),
  Object.freeze({
    key: 'realtreePng',
    relativePath: 'Resource/TObjects/realtree_png.grs',
    layer: 'png',
    loadEntries: true,
  }),
  Object.freeze({
    key: 'realtreeDds',
    relativePath: 'Resource/TObjects/realtree_dds.grs',
    layer: 'dds',
    loadEntries: false,
  }),
]);

const REVERSE_ENGINEERING_EVIDENCE = Object.freeze({
  binary: 'gayax.bin',
  binarySha256: '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
  evidenceIds: Object.freeze([
    'ev_83e22d4212460bfb326c9f07961a71f46836895aad1e2ac96820b7434d2ac2e4',
    'ev_7f39d61ecefe51ddb2b710ffbd2dcc139b5a51f3e95dbf8088639687b41e820c',
  ]),
  useRealTreeWriter: {
    function: 'FUN_00504a20',
    behavior: '按 [DAT_0083b99c+0x2b8] 写 gayax.ini 的 [General] UseRealTree=true|false',
  },
  type7Conversion: {
    function: 'FUN_0057cfb0',
    functionRange: '0x57cfb0..0x57d312',
    condition: 'DAT_0083b99c == 0 || *(int *)(DAT_0083b99c + 0x2b8) == 0，且记录 type == 7',
    instructions: [
      '0x57d204 FLD float ptr [EDI+0x20]：读取记录 offset 24 的 transformB',
      '0x57d207 CALL 0x59598c：x87 ftol，向零截断为整数',
      '0x57d223 MOV AL, byte ptr [ESI+EDX*4+0x8d64]：读取 table.txt col5 作为经典树模型 ID',
      '0x57d238 CMP [ESP+0x38], EAX；0x57d23c JZ：将截断值与 col1..col4 精确比较，取首个相等项',
      '0x57d254 FLD float ptr [ESI+EDX*4+0x8d68]：读取对应 col6+matchIndex；0x57d25b 与 0.0 比较',
      '0x57d26a..0x57d27c：零缩放或未命中时写 scale=1.0、type=0、id=0；命中时写 type=0、id=col5、scale=col6+matchIndex',
    ],
  },
  tableLoader: {
    function: 'FUN_00578190',
    description: '读取 trees/table.txt；每行 10 列，内存行结构 28 字节，col5 为 1 字节树模型 ID，col6..col9 为 4 个 float',
  },
  helperTableLookup: {
    function: 'FUN_005783b0',
    description: '以 param_3 对 col1..col4 做精确相等查找，返回 col5 与对应 col6+index；零缩放或未命中回退 id=0、scale=1',
  },
  realTreeBranch: {
    function: 'FUN_00582f90',
    description: 'UseRealTree=true 时保留 type=7，调用 FUN_00573000(type7.id, type7.transformB) 进入 SpeedTree/SPT 加载路径',
  },
});

function roundNumber(value, digits = 3) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundedArray(values, digits = 3) {
  return Array.isArray(values)
    ? values.map((value) => roundNumber(Number(value), digits))
    : null;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function sha256File(filePath) {
  const hash = createHash('sha256');
  const descriptor = fs.openSync(filePath, 'r');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    while (true) {
      const read = fs.readSync(descriptor, buffer, 0, buffer.length, null);
      if (read === 0) break;
      hash.update(buffer.subarray(0, read));
    }
  } finally {
    fs.closeSync(descriptor);
  }
  return hash.digest('hex');
}

function fileFingerprint(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} 不存在：${filePath}`);
  }
  return {
    path: path.relative(projectRoot, filePath).replaceAll('\\', '/'),
    bytes: fs.statSync(filePath).size,
    sha256: sha256File(filePath),
  };
}

function readJson(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} 不存在：${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeText(filePath, text) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text, 'utf8');
}

function parseArgs(argv) {
  let clientDir = process.env.GAYAX_CLIENT_DIR || defaultClient;
  let outputJson = DEFAULT_OUTPUT_JSON;
  let outputMd = DEFAULT_OUTPUT_MD;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--client' && argv[index + 1]) {
      clientDir = path.resolve(argv[index + 1]);
      index += 1;
    } else if (token === '--json' && argv[index + 1]) {
      outputJson = path.resolve(argv[index + 1]);
      index += 1;
    } else if (token === '--md' && argv[index + 1]) {
      outputMd = path.resolve(argv[index + 1]);
      index += 1;
    }
  }
  return { clientDir, outputJson, outputMd };
}

function extensionOf(name) {
  const match = /\.([^.]+)$/.exec(name);
  return match ? match[1].toLowerCase() : 'none';
}

function basenameOf(name) {
  return String(name).replaceAll('\\', '/').split('/').pop();
}

function extensionCountsFromEntries(entries) {
  const counts = {};
  for (const entry of entries) {
    const extension = extensionOf(entry.name);
    counts[extension] = (counts[extension] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)),
  );
}

function loadPackageSpecs(clientDir, tobjectsMetadata) {
  const metadataByKey = new Map(
    (tobjectsMetadata.packages ?? []).map((entry) => [entry.key, entry]),
  );
  const reports = [];
  const runtime = new Map();

  for (const spec of PACKAGE_SPECS) {
    const metadataPackage = metadataByKey.get(spec.key);
    if (!metadataPackage) {
      throw new Error(`gayax-tobjects.json 缺少包 ${spec.key}`);
    }
    const absolutePath = path.join(clientDir, spec.relativePath);
    const physicalBytes = fs.statSync(absolutePath).size;
    const physicalSha256 = sha256File(absolutePath);
    if (physicalBytes !== metadataPackage.bytes) {
      throw new Error(`包 ${spec.key} 大小与 TObjects 元数据不一致`);
    }
    if (physicalSha256 !== metadataPackage.sha256) {
      throw new Error(`包 ${spec.key} 哈希与 TObjects 元数据不一致`);
    }

    const report = {
      key: spec.key,
      path: spec.relativePath,
      layer: spec.layer,
      role: metadataPackage.role,
      bytes: physicalBytes,
      sha256: physicalSha256,
      root: metadataPackage.root,
      version: metadataPackage.version,
      entryCount: metadataPackage.entryCount,
      decodedBytes: metadataPackage.decodedBytes,
      extensionCounts: metadataPackage.extensionCounts,
      metadataMatchesPhysicalFile: true,
      metadataInvalidSignatureEntries: (metadataPackage.entries ?? []).filter(
        (entry) => entry.inspection?.validSignature === false || entry.inspection?.error,
      ).map((entry) => entry.name),
    };

    if (spec.loadEntries) {
      const { buffer, index } = readGrsFile(absolutePath);
      const metadataEntryByName = new Map(
        (metadataPackage.entries ?? []).map((entry) => [entry.name, entry]),
      );
      let metadataEntryMatches = 0;
      const entries = index.entries.map((entry) => {
        const data = buffer.subarray(entry.offset, entry.offset + entry.size);
        const entrySha256 = sha256(data);
        const metadataEntry = metadataEntryByName.get(entry.name);
        if (
          metadataEntry
          && metadataEntry.bytes === data.length
          && metadataEntry.sha256 === entrySha256
        ) {
          metadataEntryMatches += 1;
        }
        return {
          index: entry.index ?? null,
          name: entry.name,
          basename: basenameOf(entry.name),
          normalizedBasename: basenameOf(entry.name).toLowerCase(),
          extension: extensionOf(entry.name),
          bytes: data.length,
          sha256: entrySha256,
          timestamp: entry.timestamp,
          data,
        };
      });
      report.entryCount = entries.length;
      report.decodedBytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);
      report.extensionCounts = extensionCountsFromEntries(entries);
      report.metadataEntriesMatched = metadataEntryMatches;
      runtime.set(spec.key, {
        ...report,
        root: index.root,
        version: index.version,
        entries,
        byNormalizedBasename: new Map(
          entries.map((entry) => [entry.normalizedBasename, entry]),
        ),
      });
    }
    reports.push(report);
  }

  return { reports, runtime, metadataByKey };
}

function requireRuntimePackage(runtime, key) {
  const pkg = runtime.get(key);
  if (!pkg) throw new Error(`包 ${key} 未加载条目`);
  return pkg;
}

function requireEntry(pkg, basename) {
  const entry = pkg.byNormalizedBasename.get(String(basename).toLowerCase());
  if (!entry) throw new Error(`包 ${pkg.key} 缺少条目 ${basename}`);
  return entry;
}

function decodeTextEntry(entry) {
  return entry.data.toString('utf8').replace(/^\uFEFF/, '');
}

function parseReferenceTable(text, fallbackExtension = null) {
  const records = [];
  const warnings = [];
  const lines = text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line) || line.startsWith('--')) continue;
    const match = /^(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line);
    if (!match) {
      warnings.push({
        line: index + 1,
        code: 'UNPARSED_LINE',
        rawLine,
      });
      continue;
    }
    let fileName = basenameOf(match[2]);
    if (fallbackExtension && !/\.[^./]+$/.test(fileName)) {
      fileName = `${fileName}${fallbackExtension}`;
    }
    records.push({
      line: index + 1,
      id: Number(match[1]),
      sourceName: match[2],
      qualifier: match[3]?.trim() || null,
      fileName,
      normalizedFileName: fileName.toLowerCase(),
    });
  }
  return { records, warnings };
}

function parseNumericTable(text) {
  const rows = [];
  const warnings = [];
  const lines = text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line) || line.startsWith('--')) continue;
    const tokens = line.split(/\s+/);
    const values = tokens.map(Number);
    if (values.length !== 10 || values.some((value) => !Number.isFinite(value))) {
      warnings.push({
        line: index + 1,
        code: 'INVALID_ROW',
        rawLine,
        columnCount: values.length,
      });
      continue;
    }
    rows.push({
      line: index + 1,
      id: values[0],
      thresholds: values.slice(1, 5),
      classicTreeId: values[5],
      scales: values.slice(6, 10),
      values,
    });
  }
  return { rows, warnings };
}

function buildModelTableReport({
  tableName,
  archivePackage,
  tableRecords,
  warnings,
}) {
  const byId = new Map();
  for (const record of tableRecords) {
    if (byId.has(record.id)) {
      throw new Error(`${tableName} 存在重复 ID ${record.id}`);
    }
    byId.set(record.id, record);
  }
  const archiveNifEntries = archivePackage.entries
    .filter((entry) => entry.extension === 'nif')
    .sort((left, right) => left.name.localeCompare(right.name));
  const archiveByFileName = new Map(
    archiveNifEntries.map((entry) => [entry.normalizedBasename, entry]),
  );
  const tableByFileName = new Map();
  const duplicateFileMappings = [];
  for (const record of tableRecords) {
    const existing = tableByFileName.get(record.normalizedFileName);
    if (existing) {
      existing.push(record.id);
      duplicateFileMappings.push({
        normalizedFileName: record.normalizedFileName,
        ids: existing,
      });
    } else {
      tableByFileName.set(record.normalizedFileName, [record.id]);
    }
  }
  const missingNifFiles = tableRecords
    .filter((record) => !archiveByFileName.has(record.normalizedFileName))
    .map((record) => ({
      id: record.id,
      fileName: record.fileName,
      normalizedFileName: record.normalizedFileName,
    }));
  const unlistedNifFiles = archiveNifEntries
    .filter((entry) => !tableByFileName.has(entry.normalizedBasename))
    .map((entry) => ({
      name: entry.name,
      fileName: entry.basename,
      bytes: entry.bytes,
      sha256: entry.sha256,
    }));
  return {
    tableName,
    tableRecordCount: tableRecords.length,
    tableIds: {
      min: Math.min(...tableRecords.map((record) => record.id)),
      max: Math.max(...tableRecords.map((record) => record.id)),
      contiguous: tableRecords.every((record, index) => record.id === index),
    },
    warnings,
    archiveNifCount: archiveNifEntries.length,
    missingNifFiles,
    unlistedNifFiles,
    duplicateFileMappings,
    tableRecords,
    byId,
    archiveByFileName,
  };
}

function validatePngEntries(pngPackage) {
  const invalid = [];
  for (const entry of pngPackage.entries) {
    try {
      const header = parsePngHeader(entry.data, entry.name);
      if (!header || header.width <= 0 || header.height <= 0) {
        invalid.push({ name: entry.name, error: 'invalid-header-dimensions' });
      }
    } catch (error) {
      invalid.push({
        name: entry.name,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return invalid;
}

function materialColorSignature(material) {
  if (!material) return null;
  return {
    ambient: roundedArray(material.ambient),
    diffuse: roundedArray(material.diffuse),
    specular: roundedArray(material.specular),
    emissive: roundedArray(material.emissive),
    alpha: roundNumber(Number(material.alpha ?? 1), 3),
    glossiness: roundNumber(Number(material.glossiness ?? 0), 3),
  };
}

function increment(map, key, amount = 1) {
  if (map instanceof Map) {
    map.set(key, (map.get(key) ?? 0) + amount);
    return;
  }
  map[key] = (map[key] ?? 0) + amount;
}

function sortedNumericMapToObject(map) {
  return Object.fromEntries(
    [...map.entries()].sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function resolveShapeTexture(shape) {
  const baseFile = shape.textureInfo?.base?.file ?? null;
  if (baseFile?.pngFileName) return baseFile;
  for (const slot of shape.textureInfo?.slots ?? []) {
    if (slot?.file?.pngFileName) return slot.file;
  }
  return null;
}

function analyzeGeometryCollection({
  collectionName,
  archivePackage,
  pngPackage,
  tableReport,
  notableModels = [],
}) {
  const pngEntries = new Map(
    pngPackage.entries.map((entry) => [entry.normalizedBasename, entry]),
  );
  const invalidPngs = validatePngEntries(pngPackage);
  const referencedTextures = new Set();
  const missingTextures = [];
  const models = [];
  const aggregate = {
    archiveNifCount: archivePackage.entries.filter(
      (entry) => entry.extension === 'nif',
    ).length,
    parsedNifCount: 0,
    failedNifCount: 0,
    lodCountDistribution: {},
    sourceShapes: 0,
    sourceVertices: 0,
    sourceTriangles: 0,
    texturedShapes: 0,
    texturedVertices: 0,
    texturedTriangles: 0,
    untexturedShapes: 0,
    untexturedVertices: 0,
    untexturedTriangles: 0,
    hiddenCollisionShapes: 0,
    hiddenCollisionVertices: 0,
    hiddenCollisionTriangles: 0,
    hiddenCollisionReasons: {},
    emptyGeometryShapes: 0,
    untexturedMaterialMissing: 0,
    shapeFlagsAll: {},
    shapedFlagsTextured: {},
    alpha: {
      scope: 'textured-shapes-only',
      test: 0,
      blend: 0,
      both: 0,
      none: 0,
      propertyFlags: {},
      thresholdsForTest: {},
      blendModes: {},
      stencilPresent: 0,
      stencilEnabled: {},
      stencilDrawModes: {},
      readOnlyUnresolvedShapesIncluded: false,
    },
    textures: {
      pngArchiveEntries: pngPackage.entries.length,
      pngArchiveInvalidEntries: invalidPngs,
      referencedUniqueCount: 0,
      missingReferencedCount: 0,
      unreferencedArchiveCount: 0,
      referencedFiles: [],
    },
    untextured: {
      scope: 'visible-noncollision-shapes-only',
      shapes: 0,
      vertices: 0,
      triangles: 0,
      modelsWithUntextured: 0,
      materialMissing: 0,
      materialPalette: [],
      topModelsByTriangles: [],
    },
    hiddenCollision: {
      scope: 'm-b-app-culled-or-collision-branch-render-heuristic',
      shapes: 0,
      vertices: 0,
      triangles: 0,
      reasons: {},
    },
    failures: [],
    untexturedMaterialPalette: new Map(),
    untexturedModelRows: [],
  };
  const untexturedShapesByModel = new Map();

  for (const nifEntry of archivePackage.entries
    .filter((entry) => entry.extension === 'nif')
    .sort((left, right) => left.name.localeCompare(right.name))) {
    const tableIds = tableReport.tableFileNameToIds?.get(nifEntry.normalizedBasename) ?? [];
    const model = {
      fileName: nifEntry.basename,
      archiveEntryName: nifEntry.name,
      normalizedFileName: nifEntry.normalizedBasename,
      tableIds,
      listedInTable: tableIds.length > 0,
      bytes: nifEntry.bytes,
      sha256: nifEntry.sha256,
      parseStatus: 'failed',
      parseError: null,
      lodCount: 0,
      sourceShapes: 0,
      sourceVertices: 0,
      sourceTriangles: 0,
      texturedShapes: 0,
      texturedVertices: 0,
      texturedTriangles: 0,
      untexturedShapes: 0,
      untexturedVertices: 0,
      untexturedTriangles: 0,
      hiddenCollisionShapes: 0,
      hiddenCollisionVertices: 0,
      hiddenCollisionTriangles: 0,
      hiddenCollisionReasons: {},
      emptyGeometryShapes: 0,
      textureFiles: [],
      alpha: {
        test: 0,
        blend: 0,
        both: 0,
        none: 0,
        thresholdsForTest: {},
        propertyFlags: {},
        stencilPresent: 0,
        stencilEnabled: {},
        stencilDrawModes: {},
      },
      untexturedMaterialMissing: 0,
      untexturedMaterialPalette: [],
      notableShapeDetails: [],
    };

    try {
      const parsed = parseNif(nifEntry.data, {
        extraBlockTypes: ENVIRONMENT_EXTRA_BLOCK_TYPES,
        parsedExtraBlockTypes: ENVIRONMENT_PARSED_EXTRA_BLOCK_TYPES,
      });
      const lods = collectSceneLods(parsed);
      model.parseStatus = 'ok';
      model.lodCount = lods.length;
      aggregate.parsedNifCount += 1;
      increment(
        aggregate.lodCountDistribution,
        String(lods.length),
      );

      const textureFiles = new Set();
      const modelAlphaThresholds = new Map();
      const modelAlphaFlags = new Map();
      const modelStencilEnabled = new Map();
      const modelStencilDrawModes = new Map();
      const modelUntexturedPalette = new Map();
      const modelHiddenCollisionReasons = new Map();
      const detailedShapes = notableModels.includes(nifEntry.normalizedBasename);

      for (const [lodIndex, lod] of lods.entries()) {
        for (const shape of lod.shapes) {
          const geometry = shape.geometry;
          const vertexCount = Number(geometry?.vertexCount ?? 0);
          const triangleCount = Number(geometry?.triangleCount ?? 0);
          const shapeFlagsKey = String(shape.flags ?? 0);
          increment(aggregate.shapeFlagsAll, shapeFlagsKey);
          model.sourceShapes += 1;
          model.sourceVertices += vertexCount;
          model.sourceTriangles += triangleCount;
          aggregate.sourceShapes += 1;
          aggregate.sourceVertices += vertexCount;
          aggregate.sourceTriangles += triangleCount;
          if (vertexCount === 0 || triangleCount === 0) {
            model.emptyGeometryShapes += 1;
            aggregate.emptyGeometryShapes += 1;
          }

          const visibilityReason = classifyEnvironmentShapeVisibility(shape);
          if (visibilityReason) {
            model.hiddenCollisionShapes += 1;
            model.hiddenCollisionVertices += vertexCount;
            model.hiddenCollisionTriangles += triangleCount;
            aggregate.hiddenCollisionShapes += 1;
            aggregate.hiddenCollisionVertices += vertexCount;
            aggregate.hiddenCollisionTriangles += triangleCount;
            increment(modelHiddenCollisionReasons, visibilityReason);
            increment(aggregate.hiddenCollisionReasons, visibilityReason);
            if (detailedShapes) {
              const hiddenTextureFile = resolveShapeTexture(shape);
              model.notableShapeDetails.push({
                lodIndex,
                blockIndex: shape.blockIndex,
                name: shape.name,
                nodePath: shape.nodePath ?? [],
                flags: shape.flags,
                renderable: false,
                collisionReason: visibilityReason,
                textured: Boolean(hiddenTextureFile),
                textureFile: hiddenTextureFile?.pngFileName ?? null,
                vertices: vertexCount,
                triangles: triangleCount,
                materialColor: materialColorSignature(shape.material),
                alphaFlags: shape.alpha?.flags ?? null,
                stencilDrawMode: shape.stencil?.drawMode ?? null,
              });
            }
            continue;
          }

          const textureFile = resolveShapeTexture(shape);
          if (!textureFile) {
            model.untexturedShapes += 1;
            model.untexturedVertices += vertexCount;
            model.untexturedTriangles += triangleCount;
            aggregate.untexturedShapes += 1;
            aggregate.untexturedVertices += vertexCount;
            aggregate.untexturedTriangles += triangleCount;
            const materialSignature = materialColorSignature(shape.material);
            if (!shape.material) {
              model.untexturedMaterialMissing += 1;
              aggregate.untexturedMaterialMissing += 1;
            }
            const signatureKey = JSON.stringify(materialSignature);
            increment(modelUntexturedPalette, signatureKey);
            increment(aggregate.untexturedMaterialPalette, signatureKey);
            if (detailedShapes) {
              model.notableShapeDetails.push({
                lodIndex,
                blockIndex: shape.blockIndex,
                name: shape.name,
                nodePath: shape.nodePath ?? [],
                flags: shape.flags,
                renderable: true,
                collisionReason: null,
                textured: false,
                textureFile: null,
                vertices: vertexCount,
                triangles: triangleCount,
                materialColor: materialSignature,
                alphaFlags: shape.alpha?.flags ?? null,
                stencilDrawMode: shape.stencil?.drawMode ?? null,
              });
            }
            continue;
          }

          model.texturedShapes += 1;
          model.texturedVertices += vertexCount;
          model.texturedTriangles += triangleCount;
          aggregate.texturedShapes += 1;
          aggregate.texturedVertices += vertexCount;
          aggregate.texturedTriangles += triangleCount;
          increment(aggregate.shapedFlagsTextured, shapeFlagsKey);
          textureFiles.add(textureFile.pngFileName.toLowerCase());
          referencedTextures.add(textureFile.pngFileName.toLowerCase());
          if (!pngEntries.has(textureFile.pngFileName.toLowerCase())) {
            missingTextures.push({
              model: nifEntry.name,
              shapeBlockIndex: shape.blockIndex,
              texture: textureFile.pngFileName,
            });
          }

          const alpha = shape.alpha ?? null;
          const alphaFlagsKey = String(alpha?.flags ?? 0);
          increment(modelAlphaFlags, alphaFlagsKey);
          increment(aggregate.alpha.propertyFlags, alphaFlagsKey);
          if (alpha?.decoded?.test) {
            model.alpha.test += 1;
            aggregate.alpha.test += 1;
            const thresholdKey = String(alpha.threshold ?? 0);
            increment(modelAlphaThresholds, thresholdKey);
            increment(aggregate.alpha.thresholdsForTest, thresholdKey);
          }
          if (alpha?.decoded?.blend) {
            model.alpha.blend += 1;
            aggregate.alpha.blend += 1;
            const modeKey = `sourceBlend=${alpha.decoded.sourceBlend},destinationBlend=${alpha.decoded.destinationBlend}`;
            increment(aggregate.alpha.blendModes, modeKey);
          }
          if (alpha?.decoded?.test && alpha?.decoded?.blend) {
            model.alpha.both += 1;
            aggregate.alpha.both += 1;
          } else if (!alpha?.decoded?.test && !alpha?.decoded?.blend) {
            model.alpha.none += 1;
            aggregate.alpha.none += 1;
          }
          if (shape.stencil) {
            model.alpha.stencilPresent += 1;
            aggregate.alpha.stencilPresent += 1;
            increment(
              modelStencilEnabled,
              String(shape.stencil.enabled),
            );
            increment(
              modelStencilDrawModes,
              String(shape.stencil.drawMode),
            );
            increment(
              aggregate.alpha.stencilEnabled,
              String(shape.stencil.enabled),
            );
            increment(
              aggregate.alpha.stencilDrawModes,
              String(shape.stencil.drawMode),
            );
          }
          if (detailedShapes) {
            model.notableShapeDetails.push({
              lodIndex,
              blockIndex: shape.blockIndex,
              name: shape.name,
              nodePath: shape.nodePath ?? [],
              flags: shape.flags,
              renderable: true,
              collisionReason: null,
              textured: true,
              textureFile: textureFile.pngFileName,
              vertices: vertexCount,
              triangles: triangleCount,
              materialColor: materialColorSignature(shape.material),
              alphaFlags: alpha?.flags ?? null,
              alphaTest: Boolean(alpha?.decoded?.test),
              alphaBlend: Boolean(alpha?.decoded?.blend),
              alphaThreshold: alpha?.threshold ?? null,
              stencilDrawMode: shape.stencil?.drawMode ?? null,
            });
          }
        }
      }

      model.textureFiles = [...textureFiles].sort();
      model.alpha.thresholdsForTest = sortedNumericMapToObject(modelAlphaThresholds);
      model.alpha.propertyFlags = sortedNumericMapToObject(modelAlphaFlags);
      model.alpha.stencilEnabled = Object.fromEntries(
        [...modelStencilEnabled.entries()].sort(([left], [right]) =>
          left.localeCompare(right)),
      );
      model.alpha.stencilDrawModes = sortedNumericMapToObject(modelStencilDrawModes);
      model.hiddenCollisionReasons = Object.fromEntries(
        [...modelHiddenCollisionReasons.entries()]
          .sort(([left], [right]) => left.localeCompare(right)),
      );
      model.untexturedMaterialPalette = [...modelUntexturedPalette.entries()]
        .map(([signature, count]) => ({
          color: JSON.parse(signature),
          shapes: count,
        }))
        .sort((left, right) => right.shapes - left.shapes);
      if (model.notableShapeDetails.length > 0) {
        untexturedShapesByModel.set(
          model.normalizedFileName,
          model.notableShapeDetails,
        );
      }
      if (model.untexturedShapes > 0) {
        aggregate.untexturedModelRows.push({
          fileName: model.fileName,
          tableIds: model.tableIds,
          untexturedShapes: model.untexturedShapes,
          untexturedVertices: model.untexturedVertices,
          untexturedTriangles: model.untexturedTriangles,
          texturedShapes: model.texturedShapes,
          materialMissing: model.untexturedMaterialMissing,
        });
      }
    } catch (error) {
      model.parseStatus = 'failed';
      model.parseError = error instanceof Error ? error.message : String(error);
      aggregate.failedNifCount += 1;
      aggregate.failures.push({
        archiveEntryName: nifEntry.name,
        fileName: nifEntry.basename,
        bytes: nifEntry.bytes,
        sha256: nifEntry.sha256,
        listedInTable: tableIds.length > 0,
        error: model.parseError,
      });
    }
    models.push(model);
  }

  aggregate.alpha.propertyFlags = sortedNumericMapToObject(
    new Map(Object.entries(aggregate.alpha.propertyFlags)),
  );
  aggregate.alpha.thresholdsForTest = sortedNumericMapToObject(
    new Map(Object.entries(aggregate.alpha.thresholdsForTest)),
  );
  aggregate.alpha.blendModes = Object.fromEntries(
    Object.entries(aggregate.alpha.blendModes).sort(([left], [right]) =>
      left.localeCompare(right)),
  );
  aggregate.alpha.stencilEnabled = Object.fromEntries(
    Object.entries(aggregate.alpha.stencilEnabled).sort(([left], [right]) =>
      left.localeCompare(right)),
  );
  aggregate.alpha.stencilDrawModes = sortedNumericMapToObject(
    new Map(Object.entries(aggregate.alpha.stencilDrawModes)),
  );
  aggregate.untextured.shapes = aggregate.untexturedShapes;
  aggregate.untextured.vertices = aggregate.untexturedVertices;
  aggregate.untextured.triangles = aggregate.untexturedTriangles;
  aggregate.untextured.modelsWithUntextured = aggregate.untexturedModelRows.length;
  aggregate.untextured.materialMissing = aggregate.untexturedMaterialMissing;
  aggregate.untextured.materialPalette = [...aggregate.untexturedMaterialPalette.entries()]
    .map(([signature, shapes]) => ({
      color: JSON.parse(signature),
      shapes,
    }))
    .sort((left, right) => right.shapes - left.shapes);
  aggregate.untextured.topModelsByTriangles = aggregate.untexturedModelRows
    .sort((left, right) => right.untexturedTriangles - left.untexturedTriangles)
    .slice(0, 12);
  aggregate.textures.referencedFiles = [...referencedTextures].sort();
  aggregate.textures.referencedUniqueCount = referencedTextures.size;
  aggregate.textures.missingReferencedCount = missingTextures.length;
  aggregate.textures.missingReferenced = missingTextures;
  aggregate.textures.unreferencedArchiveCount =
    pngPackage.entries.length - referencedTextures.size;
  aggregate.hiddenCollision.reasons = Object.fromEntries(
    Object.entries(aggregate.hiddenCollisionReasons).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
  aggregate.hiddenCollision.shapes = aggregate.hiddenCollisionShapes;
  aggregate.hiddenCollision.vertices = aggregate.hiddenCollisionVertices;
  aggregate.hiddenCollision.triangles = aggregate.hiddenCollisionTriangles;
  delete aggregate.untexturedMaterialPalette;
  delete aggregate.untexturedModelRows;
  delete aggregate.shapedFlagsTextured;

  return {
    collectionName,
    aggregate: {
      ...aggregate,
      alpha: {
        ...aggregate.alpha,
        scope: 'textured-shapes-only',
        propertyFlags: sortedNumericMapToObject(
          new Map(Object.entries(aggregate.alpha.propertyFlags)),
        ),
        thresholdsForTest: sortedNumericMapToObject(
          new Map(Object.entries(aggregate.alpha.thresholdsForTest)),
        ),
        stencilDrawModes: sortedNumericMapToObject(
          new Map(Object.entries(aggregate.alpha.stencilDrawModes)),
        ),
      },
    },
    models,
    notableShapes: Object.fromEntries(
      [...untexturedShapesByModel.entries()],
    ),
  };
}

function readUseRealTreeSetting(iniPath) {
  const text = fs.readFileSync(iniPath, 'utf8');
  const matches = [...text.matchAll(/^\s*UseRealTree\s*=\s*(.*?)\s*$/gim)];
  if (matches.length !== 1) {
    throw new Error(`gayax.ini 中 UseRealTree 配置数量异常：${matches.length}`);
  }
  const rawValue = matches[0][1];
  const normalized = rawValue.toLowerCase();
  return {
    key: 'General.UseRealTree',
    rawValue,
    normalized,
    bool: normalized === 'true' ? true : normalized === 'false' ? false : null,
  };
}

function analyzeModernZoneVegetation({
  content,
  tobDirectory,
  tableReport,
  treesTableReport,
  grassTableReport,
}) {
  const zoneById = new Map(
    (content.zones ?? []).map((zone) => [Number(zone.id), zone]),
  );
  const modernBySourceZone = new Map();
  const modernZones = Object.entries(MODERN_ZONE_COMPOSITIONS)
    .map(([zoneKey, sourceZoneIds]) => ({
      zoneId: Number(zoneKey),
      sourceZoneIds: sourceZoneIds.map(Number),
    }))
    .sort((left, right) => left.zoneId - right.zoneId);
  for (const zone of modernZones) {
    for (const sourceZoneId of zone.sourceZoneIds) {
      modernBySourceZone.set(sourceZoneId, zone.zoneId);
    }
  }

  const tobFiles = fs.readdirSync(tobDirectory)
    .map((name) => ({ name, match: /^z(\d+)\.tob$/i.exec(name) }))
    .filter((item) => item.match)
    .map((item) => ({
      sourceZoneId: Number(item.match[1]),
      fileName: item.name,
      filePath: path.join(tobDirectory, item.name),
    }))
    .sort((left, right) => left.sourceZoneId - right.sourceZoneId);

  const zoneReports = new Map();
  for (const zone of modernZones) {
    const contentZone = zoneById.get(zone.zoneId);
    if (!contentZone?.server?.bounds) {
      throw new Error(`现代区 ${zone.zoneId} 缺少 server.bounds`);
    }
    zoneReports.set(zone.zoneId, {
      zoneId: zone.zoneId,
      label: contentZone.name ?? null,
      bounds: contentZone.server.bounds,
      sourceZoneIds: zone.sourceZoneIds,
      sourceZoneReports: [],
      type0: {
        raw: 0,
        inBounds: 0,
        resolvedClassicTrees: 0,
        unresolvedOutsideTable: 0,
        unresolvedOutOfBounds: 0,
        unresolvedRecords: [],
      },
      type7: {
        raw: 0,
        inBounds: 0,
        matched: 0,
        fallback: 0,
        resolvedClassicTrees: 0,
        fallbackPairs: {},
        matchedClassicTreeIds: {},
        fallbackScale: 1,
      },
      type1: {
        raw: 0,
        inBounds: 0,
        resolvedGrass: 0,
        unresolvedOutOfBounds: 0,
        unresolvedMissingId: [],
      },
      rawTreeRecords: 0,
      defaultClassicTreeInstances: 0,
      defaultGrassInstances: 0,
    });
  }

  const recordStats = {
    type0: {
      flagsValues: new Set(),
      transformAMin: Infinity,
      transformAMax: -Infinity,
      transformBMin: Infinity,
      transformBMax: -Infinity,
      boundExtentMin: Infinity,
      boundExtentMax: -Infinity,
      negativeBoundExtentCount: 0,
      allInModernBounds: true,
      outOfModernBoundsCount: 0,
    },
    type1: {
      flagsValues: new Set(),
      transformAMin: Infinity,
      transformAMax: -Infinity,
      transformBMin: Infinity,
      transformBMax: -Infinity,
      boundExtentMin: Infinity,
      boundExtentMax: -Infinity,
      boundEqualsNegativeTransformBCount: 0,
      allInModernBounds: true,
      outOfModernBoundsCount: 0,
    },
    type7: {
      flagsValues: new Set(),
      transformAValues: new Set(),
      transformBMin: Infinity,
      transformBMax: -Infinity,
      boundExtentMin: Infinity,
      boundExtentMax: -Infinity,
      boundEqualsTransformBOver5Count: 0,
      distinctSpeedTreeIds: new Set(),
      allInModernBounds: true,
      outOfModernBoundsCount: 0,
    },
  };
  const fallbackPairsGlobal = {};
  const fallbackRecords = [];
  const usedClassicTreeIds = new Set();
  const usedGrassIds = new Set();
  const usedSpeedTreeIds = new Set();
  const outsideModernVegetationRecords = [];
  const allType0Records = [];
  let totalTobFiles = 0;
  let totalTobRecords = 0;

  for (const tobFile of tobFiles) {
    const buffer = fs.readFileSync(tobFile.filePath);
    const records = parseTobBuffer(buffer);
    totalTobFiles += 1;
    totalTobRecords += records.length;
    const modernZoneId = modernBySourceZone.get(tobFile.sourceZoneId) ?? null;
    let sourceVegetationCount = 0;
    for (const record of records) {
      if (![0, 1, 7].includes(record.type)) continue;
      sourceVegetationCount += 1;
      const serverWorldX = record.raw.clientWorldX / CLIENT_UNITS_PER_WORLD_UNIT;
      const serverWorldY = record.raw.clientWorldY / CLIENT_UNITS_PER_WORLD_UNIT;
      if (modernZoneId === null) {
        outsideModernVegetationRecords.push({
          sourceZoneId: tobFile.sourceZoneId,
          recordIndex: record.recordIndex,
          type: record.type,
          id: record.id,
          raw: record.raw,
        });
        continue;
      }
      const zoneReport = zoneReports.get(modernZoneId);
      const bounds = zoneReport.bounds;
      const inBounds =
        serverWorldX >= bounds.minX
        && serverWorldX <= bounds.maxX
        && serverWorldY >= bounds.minY
        && serverWorldY <= bounds.maxY;
      const location = {
        sourceZoneId: tobFile.sourceZoneId,
        recordIndex: record.recordIndex,
        serverWorldX: roundNumber(serverWorldX, 6),
        serverWorldY: roundNumber(serverWorldY, 6),
        inBounds,
      };

      if (record.type === 0) {
        const stats = recordStats.type0;
        stats.flagsValues.add(record.flags);
        stats.transformAMin = Math.min(stats.transformAMin, record.raw.transformA);
        stats.transformAMax = Math.max(stats.transformAMax, record.raw.transformA);
        stats.transformBMin = Math.min(stats.transformBMin, record.raw.transformB);
        stats.transformBMax = Math.max(stats.transformBMax, record.raw.transformB);
        stats.boundExtentMin = Math.min(stats.boundExtentMin, record.raw.boundExtent);
        stats.boundExtentMax = Math.max(stats.boundExtentMax, record.raw.boundExtent);
        if (record.raw.boundExtent < 0) stats.negativeBoundExtentCount += 1;
        if (!inBounds) {
          stats.allInModernBounds = false;
          stats.outOfModernBoundsCount += 1;
        }
        zoneReport.type0.raw += 1;
        zoneReport.rawTreeRecords += 1;
        if (!inBounds) {
          zoneReport.type0.unresolvedOutOfBounds += 1;
          zoneReport.type0.unresolvedRecords.push({
            ...location,
            id: record.id,
            reason: 'out-of-modern-zone-bounds',
            transformB: record.raw.transformB,
            boundExtent: record.raw.boundExtent,
          });
        } else {
          zoneReport.type0.inBounds += 1;
          const tableRecord = treesTableReport.byId.get(record.id);
          if (!tableRecord) {
            zoneReport.type0.unresolvedOutsideTable += 1;
            zoneReport.type0.unresolvedRecords.push({
              ...location,
              id: record.id,
              reason: 'id-outside-trees-table',
              transformB: record.raw.transformB,
              boundExtent: record.raw.boundExtent,
              flags: record.flags,
            });
            allType0Records.push({
              ...location,
              id: record.id,
              status: 'UNRESOLVED_ID_OUTSIDE_TREES_TABLE',
              transformB: record.raw.transformB,
              boundExtent: record.raw.boundExtent,
            });
          } else {
            zoneReport.type0.resolvedClassicTrees += 1;
            zoneReport.defaultClassicTreeInstances += 1;
            usedClassicTreeIds.add(record.id);
          }
        }
        continue;
      }

      if (record.type === 1) {
        const stats = recordStats.type1;
        stats.flagsValues.add(record.flags);
        stats.transformAMin = Math.min(stats.transformAMin, record.raw.transformA);
        stats.transformAMax = Math.max(stats.transformAMax, record.raw.transformA);
        stats.transformBMin = Math.min(stats.transformBMin, record.raw.transformB);
        stats.transformBMax = Math.max(stats.transformBMax, record.raw.transformB);
        stats.boundExtentMin = Math.min(stats.boundExtentMin, record.raw.boundExtent);
        stats.boundExtentMax = Math.max(stats.boundExtentMax, record.raw.boundExtent);
        if (Math.abs(record.raw.boundExtent + record.raw.transformB) < 1e-5) {
          stats.boundEqualsNegativeTransformBCount += 1;
        }
        if (!inBounds) {
          stats.allInModernBounds = false;
          stats.outOfModernBoundsCount += 1;
        }
        zoneReport.type1.raw += 1;
        if (!inBounds) {
          zoneReport.type1.unresolvedOutOfBounds += 1;
        } else {
          zoneReport.type1.inBounds += 1;
          if (!grassTableReport.byId.has(record.id)) {
            zoneReport.type1.unresolvedMissingId.push({
              ...location,
              id: record.id,
            });
          } else {
            zoneReport.type1.resolvedGrass += 1;
            zoneReport.defaultGrassInstances += 1;
            usedGrassIds.add(record.id);
          }
        }
        continue;
      }

      const stats = recordStats.type7;
      stats.flagsValues.add(record.flags);
      stats.transformAValues.add(record.raw.transformA);
      stats.transformBMin = Math.min(stats.transformBMin, record.raw.transformB);
      stats.transformBMax = Math.max(stats.transformBMax, record.raw.transformB);
      stats.boundExtentMin = Math.min(stats.boundExtentMin, record.raw.boundExtent);
      stats.boundExtentMax = Math.max(stats.boundExtentMax, record.raw.boundExtent);
      if (Math.abs(record.raw.boundExtent - record.raw.transformB / 5) < 1e-5) {
        stats.boundEqualsTransformBOver5Count += 1;
      }
      stats.distinctSpeedTreeIds.add(record.id);
      if (!inBounds) {
        stats.allInModernBounds = false;
        stats.outOfModernBoundsCount += 1;
      }
      zoneReport.type7.raw += 1;
      zoneReport.rawTreeRecords += 1;
      usedSpeedTreeIds.add(record.id);

      const tableRow = tableReport.rowsBySpeedTreeId.get(record.id) ?? null;
      const truncatedTransformB = Math.trunc(record.raw.transformB);
      let matchIndex = -1;
      if (tableRow) {
        for (let thresholdIndex = 0; thresholdIndex < 4; thresholdIndex += 1) {
          if (truncatedTransformB === tableRow.thresholds[thresholdIndex]) {
            matchIndex = thresholdIndex;
            break;
          }
        }
      }
      const matchedScale =
        matchIndex >= 0 ? tableRow.scales[matchIndex] : null;
      const isMapped =
        Boolean(tableRow)
        && matchIndex >= 0
        && matchedScale !== null
        && matchedScale !== 0
        && treesTableReport.byId.has(tableRow.classicTreeId);
      let classicTreeId;
      let scale;
      if (isMapped) {
        classicTreeId = tableRow.classicTreeId;
        scale = matchedScale;
      } else {
        classicTreeId = 0;
        scale = 1;
      }
      if (inBounds) {
        zoneReport.type7.inBounds += 1;
        if (isMapped) {
          zoneReport.type7.matched += 1;
          increment(
            zoneReport.type7.matchedClassicTreeIds,
            String(classicTreeId),
          );
        } else {
          zoneReport.type7.fallback += 1;
          const fallbackKey = `${record.id}@${truncatedTransformB}`;
          increment(zoneReport.type7.fallbackPairs, fallbackKey);
          increment(fallbackPairsGlobal, fallbackKey);
          fallbackRecords.push({
            ...location,
            type: 7,
            speedTreeId: record.id,
            truncatedTransformB,
            tableRowPresent: Boolean(tableRow),
            matchIndex,
            selectedScale: matchedScale,
            classicTreeId,
            scale,
          });
        }
        zoneReport.type7.resolvedClassicTrees += 1;
        zoneReport.defaultClassicTreeInstances += 1;
        usedClassicTreeIds.add(classicTreeId);
      } else if (!isMapped) {
        zoneReport.type7.fallback += 1;
      }
    }

    const sourceZone = modernZoneId === null
      ? null
      : zoneReports.get(modernZoneId);
    if (sourceZone) {
      sourceZone.sourceZoneReports.push({
        sourceZoneId: tobFile.sourceZoneId,
        path: path.relative(projectRoot, tobFile.filePath).replaceAll('\\', '/'),
        bytes: buffer.length,
        sha256: sha256(buffer),
        recordCount: records.length,
        vegetationRecordCount: sourceVegetationCount,
      });
    }
  }

  const fallbackValues = Object.values(fallbackPairsGlobal).reduce(
    (sum, count) => sum + count,
    0,
  );
  if (fallbackValues !== fallbackRecords.length) {
    throw new Error('type 7 fallback 统计不一致');
  }

  const totalType0Raw = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type0.raw,
    0,
  );
  const totalType7Raw = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type7.raw,
    0,
  );
  const totalGrassRaw = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type1.raw,
    0,
  );
  const totalType0Resolved = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type0.resolvedClassicTrees,
    0,
  );
  const totalType0Unresolved = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type0.unresolvedRecords.length,
    0,
  );
  const totalType7Matched = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type7.matched,
    0,
  );
  const totalType7Fallback = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.type7.fallback,
    0,
  );
  const totalClassicTreeInstances = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.defaultClassicTreeInstances,
    0,
  );
  const totalGrassInstances = [...zoneReports.values()].reduce(
    (sum, zone) => sum + zone.defaultGrassInstances,
    0,
  );
  const rawTreeRecords = totalType0Raw + totalType7Raw;
  if (totalType7Matched + totalType7Fallback !== totalType7Raw) {
    throw new Error('type 7 matched + fallback 与原始数量不一致');
  }
  if (
    totalType0Resolved
      + totalType0Unresolved
      + totalType7Matched
      + totalType7Fallback
    !== rawTreeRecords
  ) {
    throw new Error('树记录守恒检查失败');
  }
  if (totalClassicTreeInstances !== totalType0Resolved + totalType7Raw) {
    throw new Error('可渲染默认经典树实例数不一致');
  }

  const tableUnusedClassicTreeIds = treesTableReport.tableRecords
    .map((record) => record.id)
    .filter((id) => !usedClassicTreeIds.has(id));
  const tableSpeedTreeIds = new Set(tableReport.rows.map((row) => row.id));
  const unusedSpeedTreeNames = tableReport.speedTreeRows
    .filter((row) => !usedSpeedTreeIds.has(row.id))
    .map((row) => ({
      id: row.id,
      name: row.sourceName,
      fileName: row.fileName,
    }));
  const tableRowsWithAllIds = tableReport.rows.map((row) => row.id);
  const missingSpeedTreeTableRows = [...usedSpeedTreeIds]
    .filter((id) => !tableSpeedTreeIds.has(id));

  return {
    tobInput:{
      directory: path.relative(projectRoot, tobDirectory).replaceAll('\\', '/'),
      files: totalTobFiles,
      records: totalTobRecords,
    },
    modernZoneComposition: Object.fromEntries(
      modernZones.map((zone) => [String(zone.zoneId), zone.sourceZoneIds]),
    ),
    zones: [...zoneReports.values()].sort(
      (left, right) => left.zoneId - right.zoneId,
    ),
    totals: {
      type0Raw: totalType0Raw,
      type0ResolvedClassicTrees: totalType0Resolved,
      type0Unresolved: totalType0Unresolved,
      type7Raw: totalType7Raw,
      type7Matched: totalType7Matched,
      type7Fallback: totalType7Fallback,
      grassRaw: totalGrassRaw,
      grassResolved: totalGrassInstances,
      rawClassicTreeRecordsIncludingUnresolved: rawTreeRecords,
      resolvedDefaultClassicTreeInstances: totalClassicTreeInstances,
      unresolvedClassicTreeRecords: totalType0Unresolved,
      allVegetationRecords: totalType0Raw + totalType7Raw + totalGrassRaw,
    },
    mapping: {
      algorithm: 'ftol(transformB) 与 table.txt col1..col4 按顺序精确相等匹配；命中 col6+matchIndex != 0 时 type=0,id=col5,scale=col6+matchIndex；否则 type=0,id=0,scale=1',
      tableRowCount: tableReport.rows.length,
      tableIdContiguous: tableRowsWithAllIds.every((id, index) => id === index),
      tableRowsMissingForUsedIds: missingSpeedTreeTableRows,
      matchedCount: totalType7Matched,
      fallbackCount: totalType7Fallback,
      fallbackPairs: Object.entries(fallbackPairsGlobal)
        .map(([pair, count]) => {
          const [speedTreeId, transformB] = pair.split('@').map(Number);
          return { speedTreeId, transformB, count };
        })
        .sort((left, right) =>
          left.speedTreeId - right.speedTreeId || left.transformB - right.transformB),
      fallbackRecords,
      usedClassicTreeIds: [...usedClassicTreeIds].sort((left, right) => left - right),
      unusedClassicTreeIds: tableUnusedClassicTreeIds.sort(
        (left, right) => left - right,
      ),
      usedGrassIds: [...usedGrassIds].sort((left, right) => left - right),
      usedSpeedTreeIdCount: usedSpeedTreeIds.size,
      usedSpeedTreeIds: [...usedSpeedTreeIds].sort((left, right) => left - right),
      unusedSpeedTreeNames,
    },
    recordStats: {
      type0: {
        flagsValues: [...recordStats.type0.flagsValues],
        transformAMin: roundNumber(recordStats.type0.transformAMin),
        transformAMax: roundNumber(recordStats.type0.transformAMax),
        transformBMin: roundNumber(recordStats.type0.transformBMin),
        transformBMax: roundNumber(recordStats.type0.transformBMax),
        boundExtentMin: roundNumber(recordStats.type0.boundExtentMin),
        boundExtentMax: roundNumber(recordStats.type0.boundExtentMax),
        negativeBoundExtentCount: recordStats.type0.negativeBoundExtentCount,
        negativeBoundExtentRecordIds: allType0Records
          .filter((record) => record.boundExtent < 0)
          .map((record) => record.id),
        allInModernBounds: recordStats.type0.allInModernBounds,
        outOfModernBoundsCount: recordStats.type0.outOfModernBoundsCount,
      },
      type1: {
        flagsValues: [...recordStats.type1.flagsValues],
        transformAMin: roundNumber(recordStats.type1.transformAMin),
        transformAMax: roundNumber(recordStats.type1.transformAMax),
        transformBMin: roundNumber(recordStats.type1.transformBMin),
        transformBMax: roundNumber(recordStats.type1.transformBMax),
        boundExtentMin: roundNumber(recordStats.type1.boundExtentMin),
        boundExtentMax: roundNumber(recordStats.type1.boundExtentMax),
        boundEqualsNegativeTransformB:
          recordStats.type1.boundEqualsNegativeTransformBCount === totalGrassRaw,
        boundEqualsNegativeTransformBCount:
          recordStats.type1.boundEqualsNegativeTransformBCount,
        allInModernBounds: recordStats.type1.allInModernBounds,
        outOfModernBoundsCount: recordStats.type1.outOfModernBoundsCount,
      },
      type7: {
        flagsValues: [...recordStats.type7.flagsValues],
        transformAValues: [...recordStats.type7.transformAValues],
        transformBMin: roundNumber(recordStats.type7.transformBMin),
        transformBMax: roundNumber(recordStats.type7.transformBMax),
        boundExtentMin: roundNumber(recordStats.type7.boundExtentMin),
        boundExtentMax: roundNumber(recordStats.type7.boundExtentMax),
        boundEqualsTransformBOver5:
          recordStats.type7.boundEqualsTransformBOver5Count === totalType7Raw,
        boundEqualsTransformBOver5Count:
          recordStats.type7.boundEqualsTransformBOver5Count,
        distinctSpeedTreeIds: recordStats.type7.distinctSpeedTreeIds.size,
        allInModernBounds: recordStats.type7.allInModernBounds,
        outOfModernBoundsCount: recordStats.type7.outOfModernBoundsCount,
      },
      outsideModernVegetationRecords,
    },
  };
}

function buildMarkdown(report) {
  const totals = report.layering.totals;
  const packages = new Map(report.packages.map((entry) => [entry.key, entry]));
  const trees = report.assets.trees.aggregate;
  const grass = report.assets.grass.aggregate;
  const tableRows = report.layering.zones.map((zone) => {
    const sourceZones = zone.sourceZoneIds.join(',');
    const type0 = `${zone.type0.raw} (${zone.type0.resolvedClassicTrees} 合法 / ${zone.type0.unresolvedOutsideTable + zone.type0.unresolvedOutOfBounds} 未决)`;
    const type7 = `${zone.type7.raw} (${zone.type7.matched} 映射 / ${zone.type7.fallback} 回退)`;
    return `| ${zone.zoneId} | ${zone.label ?? ''} | ${sourceZones} | ${type0} | ${type7} | ${zone.defaultClassicTreeInstances} | ${zone.defaultGrassInstances} | ${zone.rawTreeRecords} |`;
  }).join('\n');
  const packageRows = report.packages.map((entry) =>
    `| \`${entry.key}\` | ${entry.bytes} | ${entry.entryCount} | \`${entry.sha256}\` |`,
  ).join('\n');
  const fallbackPairs = report.layering.mapping.fallbackPairs
    .map((entry) => `\`${entry.speedTreeId}@${entry.transformB}\` × ${entry.count}`)
    .join('；');
  const unusedSpeedTreeNames = report.layering.mapping.unusedSpeedTreeNames
    .map((entry) => `\`${entry.id}:${entry.name}\``)
    .join('、');
  const untexturedGrassPalette = grass.untextured.materialPalette
    .map((entry) =>
      `- ${entry.shapes} shapes：ambient/diffuse \`${JSON.stringify(entry.color.diffuse)}\`，specular \`${JSON.stringify(entry.color.specular)}\`，alpha \`${entry.color.alpha}\`，glossiness \`${entry.color.glossiness}\``,
    )
    .join('\n') || '- 无（无贴图源 shape 均为渲染可见性分类后的隐藏几何）';
  const untexturedTreePalette = trees.untextured.materialPalette
    .map((entry) =>
      `- ${entry.shapes} shapes：ambient/diffuse \`${JSON.stringify(entry.color.diffuse)}\`，specular \`${JSON.stringify(entry.color.specular)}\`，alpha \`${entry.color.alpha}\`，glossiness \`${entry.color.glossiness}\``,
    )
    .join('\n') || '- 无（无贴图源 shape 均为渲染可见性分类后的隐藏几何）';
  const treeFailureRows = trees.failures.map((entry) =>
    `- \`${entry.fileName}\`：${entry.error}（表内引用：${entry.listedInTable ? '是' : '否'}，${entry.bytes} B，\`${entry.sha256}\`）`,
  ).join('\n') || '- 无';
  const ggot6Details = report.assets.grass.notableShapes['ggot_6.nif'] ?? [];
  const ggot6HiddenDetails = ggot6Details.filter((shape) => !shape.renderable);
  const ggot6HiddenVertices = ggot6HiddenDetails.reduce(
    (total, shape) => total + shape.vertices,
    0,
  );
  const ggot6HiddenTriangles = ggot6HiddenDetails.reduce(
    (total, shape) => total + shape.triangles,
    0,
  );
  const ggot6HiddenFlags = [...new Set(
    ggot6HiddenDetails.map((shape) => (
      `${shape.flags} (0x${Number(shape.flags).toString(16)})`
    )),
  )].join(', ');
  const ggot6Shapes = ggot6Details
    .map((shape) =>
      `| ${shape.blockIndex} | ${shape.name} | ${shape.flags} (\`0x${Number(shape.flags).toString(16)}\`) | ${shape.renderable ? '可见' : `渲染隐藏（\`${shape.collisionReason}\`）`} | ${shape.textured ? `\`${shape.textureFile}\`` : '无'} | ${shape.vertices} | ${shape.triangles} | ${shape.textured ? '纹理贴图' : `\`${JSON.stringify(shape.materialColor?.diffuse)}\``} |`,
    )
    .join('\n');
  const treeB11 = report.assets.trees.models.find(
    (model) => model.normalizedFileName === 'tree_b11.nif',
  );
  const treeC08 = report.assets.trees.models.find(
    (model) => model.normalizedFileName === 'tree_c08.nif',
  );
  const treeHiddenReasons = JSON.stringify(trees.hiddenCollision.reasons);
  const grassHiddenReasons = JSON.stringify(grass.hiddenCollision.reasons);
  const unresolvedRows = report.layering.zones
    .flatMap((zone) => zone.type0.unresolvedRecords.map((record) => ({ ...record, zoneId: zone.zoneId })))
    .map((record) =>
      `| ${record.zoneId} | z${record.sourceZoneId} | ${record.recordIndex} | ${record.id} | ${record.reason} | ${record.transformB} | ${record.boundExtent} |`,
    )
    .join('\n');
  const type7Boundary = `本次未解码 SPT，且 \`realtree_png.grs\` 为空包（0 条目），只有 \`realtree_dds.grs\` 的 268 个 DDS。`;
  const currentDispatch = report.integration.currentDispatch;
  const currentEnvPackages = report.integration.environmentPackages.join(', ') || '(none)';

  return `# Gayax 植被资源与 TOB type 7 审计

> 生成时间：${report.generatedAt}  
> 范围：\`type 0\` 树、\`type 1\` 草/低植被、\`type 7\` realtree/SpeedTree 记录与 TObjects 植被归档。  
> 证据分级：A=原版直接证据；B=有原版证据链的推断；C=Web 复刻实现策略。

## 结论摘要

- 默认配置 \`gayax.ini [General] UseRealTree=${report.reverseEngineering.useRealTree.rawValue}\`。此时 \`type 7\` 不是未决占位，而是在载入时转换为 \`type 0\` 经典树；只有 \`UseRealTree=true\` 才进入 SPT 分支。
- 原始树记录共 **${totals.rawClassicTreeRecordsIncludingUnresolved}** 条：\`type 0\` ${totals.type0Raw} 条（其中 ${totals.type0Unresolved} 条越出 \`trees.txt\`，仅剩模型 ID 41–44），\`type 7\` ${totals.type7Raw} 条（${totals.type7Matched} 条映射、${totals.type7Fallback} 条回退）。
- 默认配置下可解析的经典树实例是 **${totals.resolvedDefaultClassicTreeInstances}** 个（合法 \`type 0\` ${totals.type0ResolvedClassicTrees} + 全部 \`type 7\` ${totals.type7Raw}）；草/低植被 **${totals.grassResolved}** 个（\`type 1\`，ID 22/25）。
- 现有环境导入截至本次生成时只列包 \`${currentEnvPackages}\`；\`TOB_TYPE_DISPATCH\` 当前对 \`0/1/7\` 的 supported 为 \`${currentDispatch['0']?.supported}/${currentDispatch['1']?.supported}/${currentDispatch['7']?.supported}\`，因此植被尚未进入当前环境渲染链路。
- \`type 7\` 转换算法的关键点是**精确相等**：\`ftol(transformB)\` 对 \`table.txt\` 的 col1..col4 顺序比较，取首个相等项；对应 col6+matchIndex 非 0 才命中，否则回退 \`tree_b11(id=0, scale=1)\`。
- **撤回旧“405 个材质色植被”结论**：按 \`NiAVObject.flags & 0x0001\`（\`m_bAppCulled\`）与 \`collision/collsion/_col\` 渲染分支启发式分类后，树类 ${trees.hiddenCollision.shapes} shapes / ${trees.hiddenCollision.vertices} 顶点 / ${trees.hiddenCollision.triangles} 三角面、草类 ${grass.hiddenCollision.shapes} shapes / ${grass.hiddenCollision.vertices} 顶点 / ${grass.hiddenCollision.triangles} 三角面均为渲染隐藏几何（树类原因 \`${treeHiddenReasons}\`，草类 \`${grassHiddenReasons}\`）；这些计数不表示碰撞门控。可见无贴图材质色几何为树类 ${trees.untexturedShapes} shapes、草类 ${grass.untexturedShapes} shapes；可见带贴图几何为树类 ${trees.texturedShapes} shapes、草类 ${grass.texturedShapes} shapes。新归档据此剔除隐藏几何后，植被材质色 primitive 为 0，不再把隐藏几何冒充可绘制主体。
- 植被未贴图/透明统计：树类带贴图 shapes ${trees.texturedShapes}（alpha test ${trees.alpha.test}、blend ${trees.alpha.blend}、none ${trees.alpha.none}）；草类带贴图 shapes ${grass.texturedShapes}（test ${grass.alpha.test}、blend ${grass.alpha.blend}）。
- 性能风险最高的区：Zone 499 有 ${report.layering.zones.find((zone) => zone.zoneId === 499).defaultClassicTreeInstances} 个 \`type 0\` 树实例，Zone 199 有 ${report.layering.zones.find((zone) => zone.zoneId === 199).type7.raw} 个 \`type 7\` 转换树；必须按模型/区块复用 mesh 与实例化，避免逐实例生成资产。

## 反汇编与配置证据（A）

- 客户端二进制：\`gayax.bin\`，${report.sources.gayaxBin.bytes} B，SHA-256 \`${report.sources.gayaxBin.sha256}\`。
- REA 证据：${REVERSE_ENGINEERING_EVIDENCE.evidenceIds.map((id) => `\`${id}\``).join('、')}。
- \`FUN_00504a20\` 写 ini：当 \`[DAT_0083b99c+0x2b8] == 0\` 时写 \`UseRealTree=false\`，否则写 \`true\`；配置读回值为 \`${report.reverseEngineering.useRealTree.rawValue}\`。
- \`FUN_0057cfb0\`（0x57cfb0..0x57d312）：\`UseRealTree == 0\` 且记录为 \`type 7\` 时执行转换。
  - 0x57d204：\`FLD [EDI+0x20]\` 取记录 offset 24 的 \`transformB\`；
  - 0x57d207：\`CALL 0x59598c\`，x87 \`ftol\` 向零截断；
  - 0x57d223：读 \`table.txt\` col5 作为经典树模型 ID；
  - 0x57d238 / 0x57d23c：与 col1..col4 逐个精确相等比较，命中首个匹配项；
  - 0x57d254 / 0x57d25b：读取对应 col6+matchIndex 的 float，并检查是否为 0；
  - 未命中或缩放为 0：写 \`type=0, id=0, transformB=1.0\`；否则写 \`type=0, id=col5, transformB=col6+matchIndex\`；X/Y/elevation/transformA/flags/boundExtent 保留。
- \`FUN_00578190\` 读取 \`Data/TObjects/trees/table.txt\`；每行 10 列，内存行宽 28 字节。\`FUN_005783b0\` 复用同一精确相等查表逻辑。
- \`UseRealTree=true\`：\`FUN_00582f90\` 保留 \`type=7\`，调用 \`FUN_00573000(id, transformB)\` 进入 SpeedTree/SPT 路径。${type7Boundary}

## 现代区拼合与植被实例统计（A，基于 ${MODERN_ZONE_COMPOSITIONS[399].join('/')} 修正后的 399 组合）

| 现代区 | 名称 | 源 TOB | \`type 0\` 原始(合法/未决) | \`type 7\` 原始(映射/回退) | 可渲染经典树 | 草 \`type 1\` | 原始树记录 |
|---|---|---:|---:|---:|---:|---:|---:|
${tableRows}
| **合计** |  |  | **${totals.type0Raw} (${totals.type0ResolvedClassicTrees} / ${totals.type0Unresolved})** | **${totals.type7Raw} (${totals.type7Matched} / ${totals.type7Fallback})** | **${totals.resolvedDefaultClassicTreeInstances}** | **${totals.grassResolved}** | **${totals.rawClassicTreeRecordsIncludingUnresolved}** |

### 记录字段不变量

- 扫描 TOB 文件 ${report.layering.tobInput.files} 个、原始记录 ${report.layering.tobInput.records} 条；非现代区源 TOB 中的 \`type 0/1/7\` 记录数为 ${report.layering.recordStats.outsideModernVegetationRecords.length}。
- \`type 7\`：flags 仅 \`${JSON.stringify(report.layering.recordStats.type7.flagsValues)}\`，transformA 仅 \`${JSON.stringify(report.layering.recordStats.type7.transformAValues)}\`，transformB 范围 \`${report.layering.recordStats.type7.transformBMin}..${report.layering.recordStats.type7.transformBMax}\`；\`boundExtent == transformB / 5\` 覆盖 ${report.layering.recordStats.type7.boundEqualsTransformBOver5Count}/${totals.type7Raw} 条，全部位于修正后现代区 bounds 内。
- \`type 1\`：flags 仅 \`${JSON.stringify(report.layering.recordStats.type1.flagsValues)}\`，transformB 范围 \`${report.layering.recordStats.type1.transformBMin}..${report.layering.recordStats.type1.transformBMax}\`；\`boundExtent == -transformB\` 覆盖 ${report.layering.recordStats.type1.boundEqualsNegativeTransformBCount}/${totals.grassRaw} 条，全部在界内；负 boundExtent 的语义仍需渲染/碰撞实现验证。
- \`type 0\`：flags 仅 \`${JSON.stringify(report.layering.recordStats.type0.flagsValues)}\`，transformB 范围 \`${report.layering.recordStats.type0.transformBMin}..${report.layering.recordStats.type0.transformBMax}\`；有效经典树引用 ${report.layering.mapping.usedClassicTreeIds.length} 个模型 ID，未使用 ID：${JSON.stringify(report.layering.mapping.unusedClassicTreeIds)}。
- \`type 7\` 回退分组（共 ${totals.type7Fallback} 条）：${fallbackPairs}。回退后统一为 \`tree_b11(id=0)\`、scale=1。
- \`SpeedTree.txt\` / \`table.txt\` ID 范围 0..138；\`type 7\` 实际引用 ${report.layering.mapping.usedSpeedTreeIdCount}/139 个 ID，未引用 29 个：${unusedSpeedTreeNames || '(none)'}。

### 未决 \`type 0\` 记录

| 现代区 | 源 TOB | recordIndex | id | 原因 | transformB | boundExtent |
|---|---|---:|---:|---|---:|---:|
${unresolvedRows || '| - | - | - | - | 无 | - | - |'}

这 4 条位于 z100（现代区 199），ID 41–44 不在 \`trees.txt\`（0..40）中；\`tree_ch01.NIF\` 也未列入表。在没有独立证据前，不得把 ID 41–44 擅自映射到 \`tree_ch01.NIF\`。

## TObjects 归档与表结构（A）

| 包键 | 字节数 | 条目 | SHA-256 |
|---|---:|---:|---|
${packageRows}

- \`trees/trees.txt\`：${report.assets.trees.table.tableRecordCount} 条，ID ${report.assets.trees.table.tableIds.min}..${report.assets.trees.table.tableIds.max}，表格连续：${report.assets.trees.table.tableIds.contiguous}；归档 NIF ${report.assets.trees.table.archiveNifCount} 个；表内有/归档缺失：${report.assets.trees.table.missingNifFiles.length}；归档未列表：${JSON.stringify(report.assets.trees.table.unlistedNifFiles.map((entry) => entry.fileName))}。
- \`grass/grass.txt\`：${report.assets.grass.table.tableRecordCount} 条，ID ${report.assets.grass.table.tableIds.min}..${report.assets.grass.table.tableIds.max}，表格连续：${report.assets.grass.table.tableIds.contiguous}；归档 NIF ${report.assets.grass.table.archiveNifCount} 个；表内有/归档缺失：${report.assets.grass.table.missingNifFiles.length}；归档未列表：${report.assets.grass.table.unlistedNifFiles.length}。表内文件名已带大写 \`.NIF\`，查找按小写规范化。
- \`trees/table.txt\`：${report.assets.trees.speedTreeMapping.tableRows} 行 × 10 列，ID 0..138 连续：${report.assets.trees.speedTreeMapping.idsContiguous}；零缩放项 ${report.assets.trees.speedTreeMapping.zeroScaleCount}；阈值重复行 ${report.assets.trees.speedTreeMapping.duplicateThresholdRows}。
- \`realtree/SpeedTree.txt\`：${report.assets.realtree.speedTreeNameCount} 条名称，与 \`realtree.grs\` 的 SPT 文件按规范化文件名匹配 ${report.assets.realtree.matchedSptCount}/${report.assets.realtree.speedTreeNameCount}，缺失 ${report.assets.realtree.missingNames.length}，多余 SPT ${report.assets.realtree.extraSptFiles.length}。
- PNG 归档校验：trees ${packages.get('treesPng').entryCount} 个（无效头 ${trees.textures.pngArchiveInvalidEntries.length}），grass ${packages.get('grassPng').entryCount} 个（无效头 ${grass.textures.pngArchiveInvalidEntries.length}）；当前引用贴图全部在 PNG 归档中存在。

## 网格与贴图审计（A）

### 经典树

- NIF：${trees.archiveNifCount} 个，解析成功 ${trees.parsedNifCount}，失败 ${trees.failedNifCount}；LOD 数分布 \`${JSON.stringify(trees.lodCountDistribution)}\`。
- 源几何：${trees.sourceShapes} shapes / ${trees.sourceVertices} 顶点 / ${trees.sourceTriangles} 三角面；可见带贴图 ${trees.texturedShapes} shapes / ${trees.texturedVertices} 顶点 / ${trees.texturedTriangles} 三角面；渲染隐藏 ${trees.hiddenCollision.shapes} shapes / ${trees.hiddenCollision.vertices} 顶点 / ${trees.hiddenCollision.triangles} 三角面；可见无贴图材质色 ${trees.untexturedShapes} shapes / ${trees.untexturedVertices} 顶点 / ${trees.untexturedTriangles} 三角面。
- 贴图：PNG ${trees.textures.pngArchiveEntries} 个，模型引用 ${trees.textures.referencedUniqueCount} 个唯一文件，缺失 ${trees.textures.missingReferencedCount}，按成功解析 NIF 计算未引用 ${trees.textures.unreferencedArchiveCount}；DDS 归档 ${packages.get('treesDds').entryCount} 个。
- 透明属性（仅带贴图 shapes）：alpha test ${trees.alpha.test}（阈值分布 \`${JSON.stringify(trees.alpha.thresholdsForTest)}\`）、alpha blend ${trees.alpha.blend}（源/目标混合 \`${JSON.stringify(trees.alpha.blendModes)}\`）、无 alpha ${trees.alpha.none}。
- \`NiStencilProperty\`：${trees.alpha.stencilPresent} 个带贴图树 shape 含该属性，\`enabled\` 分布 \`${JSON.stringify(trees.alpha.stencilEnabled)}\`，\`drawMode\` 分布 \`${JSON.stringify(trees.alpha.stencilDrawModes)}\`；该 1,518 个 drawMode=3 是否等价双面渲染仍需 renderer/视觉验证。alpha 属性 flags 非 0 共 ${trees.alpha.test + trees.alpha.blend} 个。
- NIF 失败项：
${treeFailureRows}
- 可见无贴图材质色分布（${trees.untexturedMaterialMissing} 个材质缺失）：
${untexturedTreePalette}

### 草与低植被

- NIF：${grass.archiveNifCount} 个，解析成功 ${grass.parsedNifCount}，失败 ${grass.failedNifCount}；源几何 ${grass.sourceShapes} shapes / ${grass.sourceVertices} 顶点 / ${grass.sourceTriangles} 三角面。
- 可见带贴图 ${grass.texturedShapes} shapes / ${grass.texturedVertices} 顶点 / ${grass.texturedTriangles} 三角面；渲染隐藏 ${grass.hiddenCollision.shapes} shapes / ${grass.hiddenCollision.vertices} 顶点 / ${grass.hiddenCollision.triangles} 三角面（占源三角面 ${roundNumber((grass.hiddenCollision.triangles / grass.sourceTriangles) * 100, 1)}%）；可见无贴图材质色 ${grass.untexturedShapes} shapes / ${grass.untexturedVertices} 顶点 / ${grass.untexturedTriangles} 三角面。
- 贴图：PNG ${grass.textures.pngArchiveEntries} 个，引用 ${grass.textures.referencedUniqueCount} 个，缺失 ${grass.textures.missingReferencedCount}，未引用 ${grass.textures.unreferencedArchiveCount}；DDS 归档 ${packages.get('grassDds').entryCount} 个。
- 透明（仅带贴图 shapes）：alpha test ${grass.alpha.test}、alpha blend ${grass.alpha.blend}、无 alpha ${grass.alpha.none}；带贴图草 shape 无 \`NiStencilProperty\`。
- 可见无贴图材质色分布（${grass.untexturedMaterialMissing} 个材质缺失）：
${untexturedGrassPalette}

### 重点样本：\`ggot_6.NIF\`（实际 TOB \`type 1 id 22\`）

| block | 节点名 | flags | 渲染分类 | 贴图 | 顶点 | 三角面 | 材质/颜色 |
|---:|---|---|---|---|---:|---:|---|
${ggot6Shapes}

这 9 个 shape 中仅 2 个可见，均为共享 \`ggot_6_00.png\` 的交叉面片（各 4 三角面）；其余 ${ggot6HiddenDetails.length} 个 flags 为 \`${ggot6HiddenFlags}\`，命中 \`m_bAppCulled\` 位，属于渲染隐藏几何，共 ${ggot6HiddenVertices} 顶点 / ${ggot6HiddenTriangles} 三角面。它们虽有蓝/青/灰材质色，但原版语义不可见，不能作为可绘制植被恢复。树类同样如此：\`tree_b11.NIF\` 的可见无贴图材质色 shape 为 ${treeB11?.untexturedShapes ?? 'n/a'} 个、渲染隐藏 shape ${treeB11?.hiddenCollisionShapes ?? 'n/a'} 个（${treeB11?.hiddenCollisionVertices ?? 'n/a'} 顶点 / ${treeB11?.hiddenCollisionTriangles ?? 'n/a'} 三角面）；\`tree_c08.NIF\` 的可见无贴图材质色 shape 为 ${treeC08?.untexturedShapes ?? 'n/a'} 个、渲染隐藏 shape ${treeC08?.hiddenCollisionShapes ?? 'n/a'} 个（${treeC08?.hiddenCollisionVertices ?? 'n/a'} 顶点 / ${treeC08?.hiddenCollisionTriangles ?? 'n/a'} 三角面）。

## 风险、边界与实现建议

- **A：默认路径边界**：\`UseRealTree=false\` 时无需解码 SPT；但若要支持 \`UseRealTree=true\`，必须实现 SPT/SpeedTree 解码并处理仅 DDS 的贴图源，不能拿空 \`realtree_png.grs\` 宣称贴图完整。
- **B：接入结构**：在环境导入中新增 \`trees/treesPng/grass/grassPng\` 包和模型表，单独输出 \`vegetationRecords\`、逐区计数、fallback/方法元数据与 unresolved 列表，避免改变现有建筑/GOB 记录口径。
- **A：隐藏渲染几何与可见材质色分离**：环境网格构建先按 \`NiAVObject.flags & 0x0001\`（\`m_bAppCulled\`）与 \`collision/collsion/_col\` 渲染分支启发式过滤可见性，再只对可见、无贴图且带 \`NiMaterialProperty\` 的 shape 使用真实材质色；碰撞候选在 \`scene-collision\` 中另按 \`m_ePropagate\` 与 \`nocollision→4\` 判定。经典树/草当前可见无贴图材质色为 ${trees.untexturedShapes + grass.untexturedShapes} 个；旧归档中的 405 个材质色子网格实际全部是渲染隐藏几何。
- **B：透明与双面**：支持 alpha test 阈值、alpha blend 独立 pass 与排序；对树类的 stencil drawMode=3 以及草类交叉面片启用双面或逐材质验证。唯一需要 alpha blend 的模型是 \`tree_ep01.NIF\`（37 shapes）与 \`oe.NIF\`（1 shape）。
- **B：实例化**：按 \`modelId × zone/chunk\` 共享 GPU mesh，按距离/视锥裁剪；优先验证 Zone 499（${report.layering.zones.find((zone) => zone.zoneId === 499).defaultClassicTreeInstances} 树）、Zone 199（${report.layering.zones.find((zone) => zone.zoneId === 199).defaultClassicTreeInstances} 树）和 Zone 299（${report.layering.zones.find((zone) => zone.zoneId === 299).defaultClassicTreeInstances} 树）的帧率与 draw call。
- **C：复刻验收**：六个现代区分别以固定机位截图，核对地形、建筑、树木、草、贴图与 TOB 坐标；移除/去重三村临时 \`STARTER_VILLAGE_PROP_LAYOUTS\`，补充 API 契约测试、网格/材质单测与 Chromium 验收记录。
- **未决**：\`elevation\` 是否权威落点高度、Y/X/Z 轴向与 \`transformA\` 的精确 yaw 语义、草类负 \`boundExtent\` 语义、碰撞与阴影；在视觉与物理验收前保持 B/C 标注。

## 复现

\`\`\`powershell
cd gayax-web
node scripts/audit-gayax-vegetation.js
\`\`\`

输出：\`output/vegetation-audit.json\`（完整机器可读数据）与 \`output/vegetation-audit.md\`（本报告）。`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const clientDir = options.clientDir;
  const tobjectsMetadata = readJson(
    path.join(projectRoot, 'imports', 'gayax-tobjects.json'),
    'TObjects 元数据',
  );
  const content = readJson(
    path.join(projectRoot, 'imports', 'gayax-content.json'),
    '服务端内容归档',
  );
  const environment = readJson(
    path.join(projectRoot, 'imports', 'gayax-environment.json'),
    '环境归档',
  );
  const environmentManifest = readJson(
    path.join(projectRoot, 'imports', 'gayax-environment.manifest.json'),
    '环境 manifest',
  );
  const tobjectsManifest = readJson(
    path.join(projectRoot, 'imports', 'gayax-tobjects.manifest.json'),
    'TObjects manifest',
  );
  const iniPath = path.join(clientDir, 'gayax.ini');
  const binaryPath = path.join(clientDir, 'gayax.bin');
  const useRealTree = readUseRealTreeSetting(iniPath);
  const { reports: packageReports, runtime } = loadPackageSpecs(
    clientDir,
    tobjectsMetadata,
  );
  const treesPackage = requireRuntimePackage(runtime, 'trees');
  const treesPngPackage = requireRuntimePackage(runtime, 'treesPng');
  const grassPackage = requireRuntimePackage(runtime, 'grass');
  const grassPngPackage = requireRuntimePackage(runtime, 'grassPng');
  const realtreePackage = requireRuntimePackage(runtime, 'realtree');
  const realtreePngPackage = requireRuntimePackage(runtime, 'realtreePng');

  const treesTextEntry = requireEntry(treesPackage, 'trees.txt');
  const treesTableEntry = requireEntry(treesPackage, 'table.txt');
  const grassTextEntry = requireEntry(grassPackage, 'grass.txt');
  const speedTreeTextEntry = requireEntry(realtreePackage, 'SpeedTree.txt');

  const treesParsed = parseReferenceTable(decodeTextEntry(treesTextEntry), '.nif');
  const grassParsed = parseReferenceTable(decodeTextEntry(grassTextEntry), null);
  const speedTreeParsed = parseReferenceTable(
    decodeTextEntry(speedTreeTextEntry),
    '.spt',
  );
  const tableParsed = parseNumericTable(decodeTextEntry(treesTableEntry));

  const treesTableReport = buildModelTableReport({
    tableName: 'trees.txt',
    archivePackage: treesPackage,
    tableRecords: treesParsed.records,
    warnings: treesParsed.warnings,
  });
  treesTableReport.tableFileNameToIds = new Map();
  for (const record of treesTableReport.tableRecords) {
    const list = treesTableReport.tableFileNameToIds.get(record.normalizedFileName) ?? [];
    list.push(record.id);
    treesTableReport.tableFileNameToIds.set(record.normalizedFileName, list);
  }
  const grassTableReport = buildModelTableReport({
    tableName: 'grass.txt',
    archivePackage: grassPackage,
    tableRecords: grassParsed.records,
    warnings: grassParsed.warnings,
  });
  grassTableReport.tableFileNameToIds = new Map();
  for (const record of grassTableReport.tableRecords) {
    const list = grassTableReport.tableFileNameToIds.get(record.normalizedFileName) ?? [];
    list.push(record.id);
    grassTableReport.tableFileNameToIds.set(record.normalizedFileName, list);
  }

  const tableRowsBySpeedTreeId = new Map(
    tableParsed.rows.map((row) => [row.id, row]),
  );
  const tableRowsWithScale = tableParsed.rows;
  const zeroScaleCount = tableRowsWithScale.reduce(
    (sum, row) => sum + row.scales.filter((scale) => scale === 0).length,
    0,
  );
  const duplicateThresholdRows = tableParsed.rows.filter(
    (row) => new Set(row.thresholds).size < row.thresholds.length,
  ).length;
  const tableReport = {
    rows: tableParsed.rows,
    rowsBySpeedTreeId: tableRowsBySpeedTreeId,
    warnings: tableParsed.warnings,
    speedTreeRows: speedTreeParsed.records,
  };

  const layering = analyzeModernZoneVegetation({
    content,
    tobDirectory: path.join(projectRoot, 'imports', 'gayax-client', 'map', 'tob'),
    tableReport,
    treesTableReport,
    grassTableReport,
  });

  const treesAnalysis = analyzeGeometryCollection({
    collectionName: 'trees',
    archivePackage: treesPackage,
    pngPackage: treesPngPackage,
    tableReport: treesTableReport,
    notableModels: ['tree_b11.nif', 'tree_c08.nif', 'tree_ep01.nif'],
  });
  const grassAnalysis = analyzeGeometryCollection({
    collectionName: 'grass',
    archivePackage: grassPackage,
    pngPackage: grassPngPackage,
    tableReport: grassTableReport,
    notableModels: ['ggot_6.nif', 'oe.nif'],
  });

  const sptEntries = realtreePackage.entries.filter(
    (entry) => entry.extension === 'spt',
  );
  const sptByName = new Map(
    sptEntries.map((entry) => [entry.normalizedBasename, entry]),
  );
  const speedTreeNames = speedTreeParsed.records.map((record) => ({
    ...record,
    normalizedSptName: `${record.sourceName.toLowerCase()}.spt`,
  }));
  const matchedSptRows = speedTreeNames.filter((record) =>
    sptByName.has(record.normalizedSptName),
  );
  const missingSptNames = speedTreeNames.filter(
    (record) => !sptByName.has(record.normalizedSptName),
  );
  const speedTreeNameSet = new Set(
    speedTreeNames.map((record) => record.normalizedSptName),
  );
  const extraSptFiles = sptEntries.filter(
    (entry) => !speedTreeNameSet.has(entry.normalizedBasename),
  );

  const treesAssets = {
    table: {
      tableName: treesTableReport.tableName,
      tableRecordCount: treesTableReport.tableRecordCount,
      tableIds: treesTableReport.tableIds,
      warnings: treesTableReport.warnings,
      archiveNifCount: treesTableReport.archiveNifCount,
      missingNifFiles: treesTableReport.missingNifFiles,
      unlistedNifFiles: treesTableReport.unlistedNifFiles,
      duplicateFileMappings: treesTableReport.duplicateFileMappings,
    },
    speedTreeMapping: {
      tableRows: tableParsed.rows.length,
      idsContiguous: tableParsed.rows.every((row, index) => row.id === index),
      columnCounts: { 10: tableParsed.rows.length },
      warnings: tableParsed.warnings,
      zeroScaleCount,
      duplicateThresholdRows,
      classicTreeIdRange: {
        min: Math.min(...tableParsed.rows.map((row) => row.classicTreeId)),
        max: Math.max(...tableParsed.rows.map((row) => row.classicTreeId)),
      },
      distinctClassicTreeIds: new Set(
        tableParsed.rows.map((row) => row.classicTreeId),
      ).size,
    },
    aggregate: treesAnalysis.aggregate,
    models: treesAnalysis.models,
    notableShapes: treesAnalysis.notableShapes,
  };
  const grassAssets = {
    table: {
      tableName: grassTableReport.tableName,
      tableRecordCount: grassTableReport.tableRecordCount,
      tableIds: grassTableReport.tableIds,
      warnings: grassTableReport.warnings,
      archiveNifCount: grassTableReport.archiveNifCount,
      missingNifFiles: grassTableReport.missingNifFiles,
      unlistedNifFiles: grassTableReport.unlistedNifFiles,
      duplicateFileMappings: grassTableReport.duplicateFileMappings,
    },
    aggregate: grassAnalysis.aggregate,
    models: grassAnalysis.models,
    notableShapes: grassAnalysis.notableShapes,
  };
  const realtreePngEntries = realtreePngPackage.entries;
  const realtreeAssets = {
    speedTreeNameCount: speedTreeNames.length,
    matchedSptCount: matchedSptRows.length,
    missingNames: missingSptNames,
    extraSptFiles: extraSptFiles.map((entry) => entry.name),
    sptEntryCount: sptEntries.length,
    pngEntryCount: realtreePngEntries.length,
    ddsEntryCount: packageReports.find((entry) => entry.key === 'realtreeDds').entryCount,
    boundary: '非默认 UseRealTree=true 分支；SPT 解码未实现，PNG 包为空，仅确认 DDS 源包存在。',
  };

  const environmentPackages = (environment.packages ?? []).map((entry) => entry.key);
  const currentDispatch = Object.fromEntries(
    [0, 1, 7].map((type) => [String(type), TOB_TYPE_DISPATCH[type] ?? null]),
  );
  const integration = {
    environmentPackages,
    environmentPackageIncludesVegetation:
      environmentPackages.some((key) =>
        ['trees', 'treesPng', 'grass', 'grassPng', 'realtree', 'realtreePng'].includes(key)),
    currentDispatch,
    environmentOutputSummary: environment.summary ?? null,
    environmentManifest: {
      output: environmentManifest.output,
      outputBytes: environmentManifest.outputBytes,
      outputSha256: environmentManifest.outputSha256,
    },
    currentZoneSourceComposition: MODERN_ZONE_COMPOSITIONS,
  };

  const report = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    scope: 'Gayax TObjects vegetation archives and TOB type 0/1/7 placement audit',
    classification: {
      directEvidence: [
        'gayax.ini UseRealTree=false',
        'gayax.bin REA decompilation/instruction evidence',
        'GRS package sizes, SHA-256 and entry counts',
        'NIF parsing statistics and PNG reference resolution',
        'NiAVObject m_bAppCulled bit and collision/collsion/_col branch render-visibility classification',
        'TOB raw record counts, ranges and bounds checks',
      ],
      inferred: [
        'table.txt exact equality mapping on ftol(transformB)',
        'transformA as yaw and transformB as scale for vegetation placement',
        'visible-only flat-color material fallback after render-visibility filtering',
        'two-sided foliage rendering requirement from NiStencilProperty/grass cards',
      ],
      webReplicaTemporary: [
        'model/chunk instancing and distance culling strategy',
        'visual acceptance camera set and starter-village prop de-duplication',
      ],
    },
    sources: {
      clientDirectory: path.relative(projectRoot, clientDir).replaceAll('\\', '/'),
      gayaxBin: fileFingerprint(binaryPath, 'gayax.bin'),
      gayaxIni: fileFingerprint(iniPath, 'gayax.ini'),
      tobjectsMetadata: fileFingerprint(
        path.join(projectRoot, 'imports', 'gayax-tobjects.json'),
        'TObjects 元数据',
      ),
      tobjectsManifest: {
        ...fileFingerprint(
          path.join(projectRoot, 'imports', 'gayax-tobjects.manifest.json'),
          'TObjects manifest',
        ),
        schema: tobjectsManifest.schema ?? null,
      },
      contentArchive: fileFingerprint(
        path.join(projectRoot, 'imports', 'gayax-content.json'),
        '服务端内容归档',
      ),
      environmentArchive: fileFingerprint(
        path.join(projectRoot, 'imports', 'gayax-environment.json'),
        '环境归档',
      ),
      tables: {
        trees: {
          packageEntry: treesTextEntry.name,
          bytes: treesTextEntry.bytes,
          sha256: treesTextEntry.sha256,
        },
        treeTable: {
          packageEntry: treesTableEntry.name,
          bytes: treesTableEntry.bytes,
          sha256: treesTableEntry.sha256,
        },
        grass: {
          packageEntry: grassTextEntry.name,
          bytes: grassTextEntry.bytes,
          sha256: grassTextEntry.sha256,
        },
        speedTree: {
          packageEntry: speedTreeTextEntry.name,
          bytes: speedTreeTextEntry.bytes,
          sha256: speedTreeTextEntry.sha256,
        },
      },
    },
    reverseEngineering: {
      ...REVERSE_ENGINEERING_EVIDENCE,
      binarySha256Observed: fileFingerprint(binaryPath, 'gayax.bin').sha256,
      useRealTree,
    },
    summary: {
      useRealTree: useRealTree.rawValue,
      rawClassicTreeRecordsIncludingUnresolved:
        layering.totals.rawClassicTreeRecordsIncludingUnresolved,
      resolvedDefaultClassicTreeInstances:
        layering.totals.resolvedDefaultClassicTreeInstances,
      unresolvedClassicTreeRecords: layering.totals.unresolvedClassicTreeRecords,
      type7Matched: layering.totals.type7Matched,
      type7Fallback: layering.totals.type7Fallback,
      grassInstances: layering.totals.grassResolved,
      treeNifSuccess: treesAssets.aggregate.parsedNifCount,
      treeNifFailure: treesAssets.aggregate.failedNifCount,
      grassNifSuccess: grassAssets.aggregate.parsedNifCount,
      grassNifFailure: grassAssets.aggregate.failedNifCount,
      treeHiddenCollisionShapes: treesAssets.aggregate.hiddenCollisionShapes,
      treeHiddenCollisionTriangles: treesAssets.aggregate.hiddenCollisionTriangles,
      grassHiddenCollisionShapes: grassAssets.aggregate.hiddenCollisionShapes,
      grassHiddenCollisionTriangles: grassAssets.aggregate.hiddenCollisionTriangles,
      treeVisibleUntexturedShapes: treesAssets.aggregate.untexturedShapes,
      grassVisibleUntexturedShapes: grassAssets.aggregate.untexturedShapes,
      treeUntexturedTriangles: treesAssets.aggregate.untexturedTriangles,
      grassUntexturedTriangles: grassAssets.aggregate.untexturedTriangles,
      realTreePngEntries: realtreeAssets.pngEntryCount,
      realTreeDdsEntries: realtreeAssets.ddsEntryCount,
    },
    packages: packageReports,
    assets: {
      trees: treesAssets,
      grass: grassAssets,
      realtree: realtreeAssets,
    },
    layering,
    integration,
  };

  writeText(options.outputJson, `${JSON.stringify(report, null, 2)}\n`);
  writeText(options.outputMd, buildMarkdown(report));
  console.log(JSON.stringify({
    outputJson: path.relative(projectRoot, options.outputJson).replaceAll('\\', '/'),
    outputMd: path.relative(projectRoot, options.outputMd).replaceAll('\\', '/'),
    summary: report.summary,
  }, null, 2));
}

main();
