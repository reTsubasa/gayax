import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

export const ENVIRONMENT_LAYOUT_SCHEMA = 1;
export const SCATTER_LAYOUT_SCHEMA = 1;
export const ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT = 20;
export const TOB_RECORD_BYTES = 32;
export const GOB_RECORD_BYTES = 28;

export function resolveTobTransformScale(transformB) {
  const value = Number(transformB);
  if (!Number.isFinite(value) || value === 0) return 1;
  return Math.abs(value);
}

const CONFIRMED_TOB_LAYOUT_TYPES = new Set([
  0,
  1,
  2,
  3,
  4,
  6,
  7,
  100,
  101,
  102,
  103,
]);

export const MODERN_ZONE_COMPOSITIONS = Object.freeze({
  199: Object.freeze([100, 101, 102, 103, 104]),
  299: Object.freeze([200, 201, 202, 203, 204]),
  399: Object.freeze([300, 301, 302, 303, 304]),
  410: Object.freeze([410]),
  499: Object.freeze([400, 401, 402, 403, 404, 405, 406, 407, 408, 409]),
  599: Object.freeze([500, 501, 502, 503]),
});

export const TOB_TYPE_DISPATCH = Object.freeze({
  0: Object.freeze({ label: 'trees', supported: false }),
  1: Object.freeze({ label: 'grass', supported: false }),
  2: Object.freeze({ label: 'building', supported: true, modelType: 2 }),
  3: Object.freeze({
    label: 'objects',
    supported: true,
    modelType: 3,
    scene: 'scatter',
    kind: 'scatter-object',
  }),
  4: Object.freeze({
    label: 'specials',
    supported: true,
    modelType: 4,
    scene: 'scatter',
    kind: 'scatter-special',
  }),
  6: Object.freeze({
    label: 'noconvert',
    supported: false,
    classification: 'noconvert-portal-or-fire-model',
    clientLookupFunction: 'FUN_00584670',
    renderable: false,
    meshGap: false,
    diagnosticOnly: true,
  }),
  7: Object.freeze({ label: 'unresolved-type-7', supported: false }),
  10: Object.freeze({
    label: 'color-effect-entity',
    supported: false,
    classification: 'client-color-effect-entity',
    clientHandler: 'FUN_0057d7b0',
    renderable: false,
    modelBound: false,
    meshGap: false,
    diagnosticOnly: true,
  }),
  100: Object.freeze({
    label: 'group0',
    supported: true,
    groupTableKey: 'group0',
    groupIndex: 0,
  }),
  101: Object.freeze({
    label: 'group1',
    supported: true,
    groupTableKey: 'group1',
    groupIndex: 1,
  }),
  102: Object.freeze({
    label: 'group2',
    supported: true,
    groupTableKey: 'group2',
    groupIndex: 2,
  }),
  103: Object.freeze({
    label: 'group3',
    supported: true,
    groupTableKey: 'group3',
    groupIndex: 3,
  }),
});

export const GOB_TYPE_DISPATCH = Object.freeze({
  2: Object.freeze({
    label: 'building',
    kind: 'building',
    packageKey: 'building',
    texturePackageKey: 'buildingPng',
  }),
  3: Object.freeze({
    label: 'object',
    kind: 'object',
    packageKey: 'objects',
    texturePackageKey: 'objectsPng',
  }),
  4: Object.freeze({
    label: 'special',
    kind: 'special',
    packageKey: 'specials',
    texturePackageKey: 'specialsPng',
  }),
});

const MODEL_TABLES = Object.freeze({
  2: Object.freeze({
    type: 2,
    kind: 'building',
    tableKey: 'building',
    tableFile: 'building.txt',
    directory: 'building',
    packageKey: 'building',
    texturePackageKey: 'buildingPng',
  }),
  3: Object.freeze({
    type: 3,
    kind: 'object',
    tableKey: 'objects',
    tableFile: 'objects.txt',
    directory: 'objects',
    packageKey: 'objects',
    texturePackageKey: 'objectsPng',
  }),
  4: Object.freeze({
    type: 4,
    kind: 'special',
    tableKey: 'specials',
    tableFile: 'specials.txt',
    directory: 'specials',
    packageKey: 'specials',
    texturePackageKey: 'specialsPng',
  }),
});

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function round(value, digits = 6) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function relativePath(filePath) {
  return path.relative(projectRoot, filePath).replaceAll('\\', '/');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function slugify(value) {
  return String(value)
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function basenameOf(entryName) {
  return String(entryName).replaceAll('\\', '/').split('/').pop();
}

function parseReferenceTable(text) {
  const records = [];
  for (const rawLine of String(text).replaceAll('\r\n', '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('--')) continue;
    const match = /^(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line);
    if (!match) continue;
    records.push({
      id: Number(match[1]),
      entryName: match[2],
      qualifier: match[3]?.trim() || null,
    });
  }
  return records;
}

function buildModelTableCaches(importsRoot) {
  const caches = {};
  for (const descriptor of Object.values(MODEL_TABLES)) {
    const tablePath = path.join(
      importsRoot,
      'gayax-tobjects',
      'text',
      descriptor.directory,
      descriptor.tableFile,
    );
    const buffer = fs.readFileSync(tablePath);
    const records = parseReferenceTable(buffer.toString('utf8'));
    const byId = new Map();
    const byAssetId = new Map();
    const assetIdByEntryName = new Map();
    const usedIds = new Set();
    const recordsWithAssetId = [];

    for (const record of records) {
      const fileName = basenameOf(record.entryName);
      const normalizedEntryName = fileName.toLowerCase();
      const slug = slugify(fileName);
      let assetId = assetIdByEntryName.get(normalizedEntryName);
      if (!assetId) {
        let candidate = `${descriptor.kind}-${slug}`;
        if (usedIds.has(candidate)) {
          candidate = `${descriptor.kind}-${slug}-${record.id}`;
        }
        assetId = candidate;
        assetIdByEntryName.set(normalizedEntryName, assetId);
        usedIds.add(assetId);
      }
      const enriched = {
        ...record,
        type: descriptor.type,
        kind: descriptor.kind,
        fileName,
        normalizedEntryName,
        assetId,
        tableKey: descriptor.tableKey,
        packageKey: descriptor.packageKey,
        texturePackageKey: descriptor.texturePackageKey,
        modelIds: [record.id],
      };
      if (byId.has(record.id)) {
        throw new Error(`模型表 ${descriptor.tableFile} 存在重复 ID ${record.id}`);
      }
      byId.set(record.id, enriched);
      const existing = byAssetId.get(assetId);
      if (existing) {
        existing.modelIds.push(record.id);
      } else {
        byAssetId.set(assetId, enriched);
      }
      recordsWithAssetId.push(enriched);
    }

    caches[descriptor.type] = {
      descriptor,
      sourcePath: tablePath,
      bytes: buffer.length,
      sha256: sha256(buffer),
      recordCount: records.length,
      byId,
      byAssetId,
      records: recordsWithAssetId,
    };
  }
  return caches;
}

function buildNoconvertTable(importsRoot) {
  const tablePath = path.join(
    importsRoot,
    'gayax-tobjects',
    'text',
    'noconvert',
    'noconvert.txt',
  );
  const buffer = fs.readFileSync(tablePath);
  const records = parseReferenceTable(buffer.toString('utf8'));
  const byId = new Map();
  const normalizedRecords = [];
  for (const record of records) {
    const fileName = basenameOf(record.entryName);
    const normalizedEntryName = fileName.toLowerCase();
    const slug = slugify(fileName);
    const normalizedModelKind = /fire/i.test(fileName)
      ? 'fire'
      : /portal/i.test(fileName)
        ? 'portal'
        : 'noconvert-model';
    const enriched = {
      ...record,
      tableKey: 'noconvert',
      packageKey: 'noconvert',
      texturePackageKey: 'noconvertPng',
      fileName,
      normalizedEntryName,
      assetId: `noconvert-${slug}`,
      modelKind: normalizedModelKind,
      animationFlag: /\bani\b/i.test(record.qualifier ?? '') ? 'ani' : null,
    };
    if (byId.has(record.id)) {
      throw new Error(`noconvert.txt 存在重复 ID ${record.id}`);
    }
    byId.set(record.id, enriched);
    normalizedRecords.push(enriched);
  }
  return {
    sourcePath: tablePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
    recordCount: records.length,
    byId,
    records: normalizedRecords,
  };
}

function resolveModelReference(modelCaches, type, modelId) {
  const cache = modelCaches[type];
  const record = cache?.byId.get(modelId);
  if (!record) return null;
  return {
    type: record.type,
    kind: record.kind,
    tableKey: record.tableKey,
    modelId: record.id,
    modelIds: [...record.modelIds],
    entryName: record.entryName,
    fileName: record.fileName,
    normalizedEntryName: record.normalizedEntryName,
    assetId: record.assetId,
    packageKey: record.packageKey,
    texturePackageKey: record.texturePackageKey,
  };
}

export function parseTobBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('TOB 数据必须是 Buffer');
  }
  if (buffer.length % TOB_RECORD_BYTES !== 0) {
    throw new RangeError(
      `TOB 长度 ${buffer.length} 不是 ${TOB_RECORD_BYTES} 字节记录的整数倍`,
    );
  }
  const records = [];
  for (let offset = 0; offset < buffer.length; offset += TOB_RECORD_BYTES) {
    const type = buffer.readUInt32LE(offset);
    const dispatch = TOB_TYPE_DISPATCH[type] ?? null;
    if (type === 10) {
      const colorGroups = [0, 1, 2].map((groupIndex) => {
        const start = offset + 4 + groupIndex * 3;
        const encodedBytes = [
          buffer.readUInt8(start),
          buffer.readUInt8(start + 1),
          buffer.readUInt8(start + 2),
        ];
        return {
          encodedBytes,
          scaledValues: encodedBytes.map((value) => round(value * 0.01, 2)),
        };
      });
      records.push({
        recordIndex: offset / TOB_RECORD_BYTES,
        type,
        typeLabel: dispatch?.label ?? 'color-effect-entity',
        classification: 'client-color-effect-entity',
        clientHandler: 'FUN_0057d7b0',
        layoutStatus: 'decoded-fun-0057d7b0',
        colorGroups,
        clientEntityFloats: {
          field0x50: round(buffer.readFloatLE(offset + 16), 6),
          field0x54: round(buffer.readFloatLE(offset + 20), 6),
          field0x58: round(buffer.readFloatLE(offset + 24), 6),
          field0x11c: round(buffer.readFloatLE(offset + 28), 6),
        },
        paddingBytes: [
          buffer.readUInt8(offset + 13),
          buffer.readUInt8(offset + 14),
          buffer.readUInt8(offset + 15),
        ],
        rawHex: buffer
          .subarray(offset, offset + TOB_RECORD_BYTES)
          .toString('hex'),
      });
      continue;
    }
    const id = buffer.readUInt16LE(offset + 4);
    const flags = buffer.readUInt16LE(offset + 6);
    if (!CONFIRMED_TOB_LAYOUT_TYPES.has(type)) {
      records.push({
        recordIndex: offset / TOB_RECORD_BYTES,
        type,
        typeLabel: dispatch?.label ?? `unknown-${type}`,
        id,
        flags,
        flagsLowByte: flags & 0xff,
        flagsHighBitSet: (flags & 0x8000) !== 0,
        layoutStatus: 'unresolved-type-layout',
        rawHex: buffer
          .subarray(offset, offset + TOB_RECORD_BYTES)
          .toString('hex'),
      });
      continue;
    }
    records.push({
      recordIndex: offset / TOB_RECORD_BYTES,
      type,
      typeLabel: dispatch?.label ?? `unknown-${type}`,
      id,
      flags,
      raw: {
        clientWorldX: buffer.readFloatLE(offset + 8),
        clientWorldY: buffer.readFloatLE(offset + 12),
        elevation: buffer.readFloatLE(offset + 16),
        transformA: buffer.readFloatLE(offset + 20),
        transformB: buffer.readFloatLE(offset + 24),
        boundExtent: buffer.readFloatLE(offset + 28),
      },
    });
  }
  return records;
}

export function parseGobBuffer(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('GOB 数据必须是 Buffer');
  }
  if (buffer.length % GOB_RECORD_BYTES !== 0) {
    throw new RangeError(
      `GOB 长度 ${buffer.length} 不是 ${GOB_RECORD_BYTES} 字节记录的整数倍`,
    );
  }
  const records = [];
  for (let offset = 0; offset < buffer.length; offset += GOB_RECORD_BYTES) {
    const type = buffer.readUInt16LE(offset);
    const dispatch = GOB_TYPE_DISPATCH[type] ?? null;
    records.push({
      componentIndex: offset / GOB_RECORD_BYTES,
      type,
      typeLabel: dispatch?.label ?? `unknown-${type}`,
      pad: buffer.readUInt16LE(offset + 2),
      id: buffer.readUInt16LE(offset + 4),
      flags: buffer.readUInt16LE(offset + 6),
      raw: {
        x: buffer.readFloatLE(offset + 8),
        y: buffer.readFloatLE(offset + 12),
        z: buffer.readFloatLE(offset + 16),
        yaw: buffer.readFloatLE(offset + 20),
        scale: buffer.readFloatLE(offset + 24),
      },
    });
  }
  return records;
}

export function createClientTransformMatrix({
  x = 0,
  y = 0,
  z = 0,
  yaw = 0,
  scale = 1,
  flags = 0,
} = {}) {
  const normalizedFlags = Number(flags);
  if (
    !Number.isFinite(x)
    || !Number.isFinite(y)
    || !Number.isFinite(z)
    || !Number.isFinite(yaw)
    || !Number.isFinite(scale)
    || scale <= 0
    || !Number.isInteger(normalizedFlags)
    || normalizedFlags < 0
    || normalizedFlags > 0xffff
  ) {
    throw new RangeError('客户端变换含无效数值');
  }
  const yawCosine = Math.cos(yaw);
  const yawSine = Math.sin(yaw);
  let rotation;
  if (normalizedFlags === 0) {
    rotation = [
      yawCosine, yawSine, 0,
      -yawSine, yawCosine, 0,
      0, 0, 1,
    ];
  } else {
    const quarterTurn = (normalizedFlags & 0xff) % 4;
    const axisCosine = quarterTurn === 0
      ? 1
      : quarterTurn === 2
        ? -1
        : 0;
    const axisSine = quarterTurn === 1
      ? 1
      : quarterTurn === 3
        ? -1
        : 0;
    const axisRotation = (normalizedFlags & 0x8000) === 0
      ? [
        1, 0, 0,
        0, axisCosine, axisSine,
        0, -axisSine, axisCosine,
      ]
      : [
        axisCosine, 0, -axisSine,
        0, 1, 0,
        axisSine, 0, axisCosine,
      ];
    const yawRotation = [
      yawCosine, yawSine, 0,
      -yawSine, yawCosine, 0,
      0, 0, 1,
    ];
    rotation = [
      yawRotation[0] * axisRotation[0]
        + yawRotation[1] * axisRotation[3]
        + yawRotation[2] * axisRotation[6],
      yawRotation[0] * axisRotation[1]
        + yawRotation[1] * axisRotation[4]
        + yawRotation[2] * axisRotation[7],
      yawRotation[0] * axisRotation[2]
        + yawRotation[1] * axisRotation[5]
        + yawRotation[2] * axisRotation[8],
      yawRotation[3] * axisRotation[0]
        + yawRotation[4] * axisRotation[3]
        + yawRotation[5] * axisRotation[6],
      yawRotation[3] * axisRotation[1]
        + yawRotation[4] * axisRotation[4]
        + yawRotation[5] * axisRotation[7],
      yawRotation[3] * axisRotation[2]
        + yawRotation[4] * axisRotation[5]
        + yawRotation[5] * axisRotation[8],
      yawRotation[6] * axisRotation[0]
        + yawRotation[7] * axisRotation[3]
        + yawRotation[8] * axisRotation[6],
      yawRotation[6] * axisRotation[1]
        + yawRotation[7] * axisRotation[4]
        + yawRotation[8] * axisRotation[7],
      yawRotation[6] * axisRotation[2]
        + yawRotation[7] * axisRotation[5]
        + yawRotation[8] * axisRotation[8],
    ];
  }
  return [
    rotation[0] * scale, rotation[1] * scale, rotation[2] * scale, x,
    rotation[3] * scale, rotation[4] * scale, rotation[5] * scale, y,
    rotation[6] * scale, rotation[7] * scale, rotation[8] * scale, z,
    0, 0, 0, 1,
  ];
}

export function composeGobComponentMatrices(components) {
  if (!Array.isArray(components) || components.length === 0) return [];
  return components.map((component, index) => {
    if (!component?.raw || typeof component.raw !== 'object') {
      throw new TypeError(`GOB 组件 #${index} 缺少原始变换字段`);
    }
    return createClientTransformMatrix({
      ...component.raw,
      flags: component.flags ?? component.raw.flags ?? 0,
    });
  });
}

function buildGobCatalogs(importsRoot, modelCaches) {
  const groupTables = new Map();
  const groupTableInputs = [];
  const groupsByReference = new Map();
  const groupsByAssetId = new Map();
  const files = [];
  const failures = [];

  for (let index = 0; index < 4; index += 1) {
    const tableKey = `group${index}`;
    const tablePath = path.join(
      importsRoot,
      'gayax-tobjects',
      'text',
      tableKey,
      `${tableKey}.txt`,
    );
    const buffer = fs.readFileSync(tablePath);
    const records = parseReferenceTable(buffer.toString('utf8'));
    const byId = new Map();
    const usedIds = new Set();
    const entryAssetIds = new Map();
    for (const record of records) {
      const fileName = basenameOf(record.entryName);
      const normalizedFileName = fileName.toLowerCase();
      let assetId = entryAssetIds.get(normalizedFileName);
      if (!assetId) {
        const slug = slugify(fileName);
        let candidate = `group-${slug}`;
        if (usedIds.has(candidate)) {
          candidate = `group-${slug}-${record.id}`;
        }
        assetId = candidate;
        entryAssetIds.set(normalizedFileName, assetId);
        usedIds.add(assetId);
      }
      byId.set(record.id, {
        ...record,
        fileName,
        normalizedFileName,
        assetId,
      });
    }
    groupTables.set(index, { tableKey, byId, records });
    groupTableInputs.push({
      tableKey,
      path: relativePath(tablePath),
      bytes: buffer.length,
      sha256: sha256(buffer),
      recordCount: records.length,
    });
  }

  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const directory = path.join(
      importsRoot,
      'gayax-tobjects',
      'gob',
      `group${groupIndex}`,
    );
    if (!fs.existsSync(directory)) continue;
    const groupTable = groupTables.get(groupIndex);
    for (const fileName of fs.readdirSync(directory).sort()) {
      if (!fileName.toLowerCase().endsWith('.gob')) continue;
      const filePath = path.join(directory, fileName);
      const buffer = fs.readFileSync(filePath);
      const record = {
        groupIndex,
        groupTableKey: `group${groupIndex}`,
        fileName,
        normalizedFileName: fileName.toLowerCase(),
        entryName: `/${fileName}`,
        path: relativePath(filePath),
        bytes: buffer.length,
        sha256: sha256(buffer),
        recordCount: buffer.length / GOB_RECORD_BYTES,
        components: [],
        flags: {},
        errors: [],
      };
      try {
        const parsed = parseGobBuffer(buffer);
        const matrices = composeGobComponentMatrices(parsed);
        record.components = parsed.map((component, index) => {
          const model = resolveModelReference(
            modelCaches,
            component.type,
            component.id,
          );
          if (component.flags !== 0) {
            record.flags[component.flags] =
              (record.flags[component.flags] ?? 0) + 1;
          }
          if (!model) {
            record.errors.push({
              componentIndex: component.componentIndex,
              code: 'GOB_MODEL_UNRESOLVED',
              type: component.type,
              id: component.id,
            });
          }
          return {
            componentIndex: component.componentIndex,
            type: component.type,
            typeLabel: component.typeLabel,
            pad: component.pad,
            id: component.id,
            flags: component.flags,
            raw: component.raw,
            localMatrix: matrices[index].map((value) => round(value, 9)),
            model,
          };
        });
      } catch (error) {
        record.errors.push({
          componentIndex: null,
          code: 'GOB_PARSE_FAILED',
          message: error instanceof Error ? error.message : String(error),
        });
        failures.push({
          groupTableKey: record.groupTableKey,
          fileName,
          error: error instanceof Error ? error.message : String(error),
        });
      }
      files.push(record);
      const tableRecord = [...groupTable.byId.values()].find(
        (candidate) => candidate.normalizedFileName === record.normalizedFileName,
      );
      if (tableRecord) {
        record.tableRowIds = [...groupTable.byId.entries()]
          .filter(([, candidate]) => (
            candidate.normalizedFileName === record.normalizedFileName
          ))
          .map(([id]) => id)
          .sort((left, right) => left - right);
        record.assetId = tableRecord.assetId;
        const catalogEntry = {
          assetId: record.assetId,
          groupIndex,
          groupTableKey: record.groupTableKey,
          fileName: record.fileName,
          normalizedFileName: record.normalizedFileName,
          entryName: record.entryName,
          path: record.path,
          bytes: record.bytes,
          sha256: record.sha256,
          tableRowIds: record.tableRowIds,
          componentCount: record.recordCount,
          flags: record.flags,
          components: record.components,
          errors: record.errors,
        };
        groupsByAssetId.set(record.assetId, catalogEntry);
      }
    }
  }

  for (const [groupIndex, table] of groupTables.entries()) {
    const type = 100 + groupIndex;
    for (const row of table.byId.values()) {
      const fileRecord = files.find((candidate) => (
        candidate.groupIndex === groupIndex
        && candidate.normalizedFileName === row.normalizedFileName
      ));
      const group = fileRecord
        ? groupsByAssetId.get(row.assetId)
        : {
          assetId: row.assetId,
          groupIndex,
          groupTableKey: table.tableKey,
          fileName: row.fileName,
          normalizedFileName: row.normalizedFileName,
          entryName: row.entryName,
          path: null,
          bytes: 0,
          sha256: null,
          tableRowIds: [],
          componentCount: 0,
          flags: {},
          components: [],
          errors: [{
            componentIndex: null,
            code: 'GOB_FILE_MISSING',
            message: `缺少 GOB 文件 ${row.fileName}`,
          }],
        };
      groupsByReference.set(`${type}:${row.id}`, {
        type,
        tableId: row.id,
        ...group,
      });
    }
  }

  return {
    files,
    failures,
    groupTableInputs,
    groupsByReference,
    groupsByAssetId,
  };
}

function normalizeTobRecord(rawRecord, sourceZone, sourceBounds, sourceFile) {
  if (!rawRecord.raw) {
    return {
      ...rawRecord,
      sourceZoneId: sourceZone,
      sourceFile,
    };
  }
  const worldX = rawRecord.raw.clientWorldX / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const worldY = rawRecord.raw.clientWorldY / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const elevation =
    rawRecord.raw.elevation / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const sourceLocalX = sourceBounds ? worldX - sourceBounds.minX : null;
  const sourceLocalY = sourceBounds ? worldY - sourceBounds.minY : null;
  return {
    ...rawRecord,
    sourceZoneId: sourceZone,
    sourceFile,
    coordinate: {
      serverWorldX: round(worldX),
      serverWorldY: round(worldY),
      elevationWorld: round(elevation),
      sourceLocalX: sourceLocalX === null ? null : round(sourceLocalX),
      sourceLocalY: sourceLocalY === null ? null : round(sourceLocalY),
      inSourceBounds: sourceBounds
        ? worldX >= sourceBounds.minX
          && worldX <= sourceBounds.maxX
          && worldY >= sourceBounds.minY
          && worldY <= sourceBounds.maxY
        : null,
    },
  };
}

function modernLocalCoordinate(record, modernBounds) {
  if (!record.raw) return { x: null, y: null };
  const worldX = record.raw.clientWorldX / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const worldY = record.raw.clientWorldY / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  return {
    x: round(worldX - modernBounds.minX),
    y: round(worldY - modernBounds.minY),
  };
}

function recordInBounds(record, bounds) {
  if (!record.raw) return false;
  const worldX = record.raw.clientWorldX / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  const worldY = record.raw.clientWorldY / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT;
  return worldX >= bounds.minX
    && worldX <= bounds.maxX
    && worldY >= bounds.minY
    && worldY <= bounds.maxY;
}

function expectedGroupComponents(group) {
  return group.components.map((component) => {
    const model = component.model;
    return {
      componentIndex: component.componentIndex,
      type: component.type,
      typeLabel: component.typeLabel,
      id: component.id,
      flags: component.flags,
      flagsStatus: component.flags === 0
        ? 'zero'
        : 'nonzero-rotation-decoded-other-bits-unverified',
      localClient: { ...component.raw },
      localMatrix: component.localMatrix,
      assetId: model?.assetId ?? null,
      model,
    };
  });
}

function countTypes(records) {
  const counts = {};
  for (const record of records) {
    const key = String(record.type);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return Object.fromEntries(
    Object.entries(counts).sort(([left], [right]) => Number(left) - Number(right)),
  );
}

function trackReferencedModel(referencedModels, model, usage) {
  if (!model) return null;
  let entry = referencedModels.get(model.assetId);
  if (!entry) {
    entry = {
      ...model,
      usage: [],
      references: [],
      scatterReferenceCount: 0,
      scatterReferenceTypeCounts: {},
    };
    referencedModels.set(model.assetId, entry);
  }
  if (!entry.usage.includes(usage)) {
    entry.usage.push(usage);
  }
  return entry;
}

function addCount(target, key, amount = 1) {
  target[key] = (target[key] ?? 0) + amount;
}

function sortedNumericRecord(record) {
  return Object.fromEntries(
    Object.entries(record).sort(
      ([left], [right]) => Number(left) - Number(right),
    ),
  );
}

function decodedTobRotation(flags) {
  const normalizedFlags = Number(flags) & 0xffff;
  const flagsLowByte = normalizedFlags & 0xff;
  const flagsHighBitSet = (normalizedFlags & 0x8000) !== 0;
  return {
    flagsLowByte,
    flagsHighBitSet,
    rotationBranchStatus: 'decoded',
    rotationBranch: {
      status: 'decoded',
      flagsLowByte,
      flagsHighBitSet,
      appliedYawSource: 'transformA',
      branchSemantics: 'decoded-low-byte-bit15',
      axis: normalizedFlags === 0
        ? null
        : flagsHighBitSet
          ? 'client-y'
          : 'client-x',
      quarterTurns: flagsLowByte % 4,
    },
  };
}

function buildScatterRecord({
  record,
  model,
  modernZoneId,
  modernBounds,
  inBounds,
  localCoordinate,
}) {
  const flags = record.flags;
  const effectiveScale = resolveTobTransformScale(record.raw.transformB);
  const footprintSource = record.raw.boundExtent;
  const footprintMagnitude = Math.abs(footprintSource);
  let status = 'IN_MODERN_BOUNDS';
  if (!model) status = 'UNRESOLVED_MODEL_REFERENCE';
  else if (!inBounds) status = 'OUT_OF_MODERN_BOUNDS';
  const rotation = decodedTobRotation(flags);
  return {
    instanceId: `${modernZoneId}:s:z${record.sourceZoneId}:${record.recordIndex}`,
    kind: record.type === 3 ? 'scatter-object' : 'scatter-special',
    modernZoneId,
    sourceZoneId: record.sourceZoneId,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    typeLabel: record.typeLabel,
    id: record.id,
    flags,
    ...rotation,
    flagsStatus: flags === 0
      ? 'zero'
      : 'nonzero-rotation-decoded-other-bits-unverified',
    status,
    inModernBounds: inBounds,
    assetId: model?.assetId ?? null,
    referenceStatus: model ? 'resolved' : 'unresolved-model',
    raw: { ...record.raw },
    coordinate: {
      ...record.coordinate,
      modernLocalX: localCoordinate.x,
      modernLocalY: localCoordinate.y,
      inModernBounds: inBounds,
    },
    derivedTransform: {
      yawRadians: round(record.raw.transformA),
      scale: round(effectiveScale),
      footprintRadiusClient: round(footprintMagnitude),
      footprintRadiusWorld: round(
        footprintMagnitude / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      ),
      sourceBoundExtentClient: round(footprintSource),
      boundExtentStatus: footprintSource < 0
        ? 'negative-unresolved-absolute-radius-for-culling'
        : 'positive-radius',
      interpretation: 'tob-transformA-yaw-transformB-absolute-scale-boundExtent-radius-decoded',
    },
    placementStatus: {
      collisionApplied: false,
      elevationAuthoritative: false,
    },
    model,
  };
}

function buildScatterLayout({
  content,
  boundsByZone,
  parsedBySourceZone,
  rawLayoutsBySourceZone,
  modelCaches,
  referencedModels,
}) {
  const layoutsByZone = {};
  const outOfBoundsRecords = [];
  const unresolvedReferences = [];
  const referencedModelAssetIds = new Set();
  const referencedModelsByType = new Map([[3, new Set()], [4, new Set()]]);
  const flagsDistribution = {};
  const flagsByType = {
    3: { nonzeroRecordCount: 0, distribution: {} },
    4: { nonzeroRecordCount: 0, distribution: {} },
  };
  const rawCountsByType = { 3: 0, 4: 0 };
  const inBoundsCountsByType = { 3: 0, 4: 0 };
  const mappedCountsByType = { 3: 0, 4: 0 };
  const flagsNonzeroByType = { 3: 0, 4: 0 };

  for (const [modernZoneKey, sourceZoneIds] of Object.entries(
    MODERN_ZONE_COMPOSITIONS,
  )) {
    const modernZoneId = Number(modernZoneKey);
    const modernBounds = boundsByZone.get(modernZoneId);
    if (!modernBounds) {
      throw new Error(`现代区 ${modernZoneId} 缺少 server.bounds`);
    }
    const zoneRecords = [];
    const zoneUnresolved = [];
    const zoneOutOfBounds = [];
    const rawTypeCounts = {};
    const sourceZones = [];
    let nonzeroFlagRecordCount = 0;
    let rawScatterRecordCount = 0;

    for (const sourceZoneId of sourceZoneIds) {
      const records = parsedBySourceZone.get(sourceZoneId) ?? [];
      sourceZones.push({
        sourceZoneId,
        sourceFile: rawLayoutsBySourceZone[String(sourceZoneId)]?.sourceFile,
        bounds: boundsByZone.get(sourceZoneId) ?? null,
        recordCount: records.length,
      });
      for (const record of records) {
        if (record.type !== 3 && record.type !== 4) continue;
        rawScatterRecordCount += 1;
        rawCountsByType[record.type] += 1;
        addCount(rawTypeCounts, String(record.type));
        addCount(flagsDistribution, String(record.flags));
        if (record.flags !== 0) {
          nonzeroFlagRecordCount += 1;
          flagsNonzeroByType[record.type] += 1;
          flagsByType[record.type].nonzeroRecordCount += 1;
          addCount(flagsByType[record.type].distribution, String(record.flags));
        }
        const inBounds = recordInBounds(record, modernBounds);
        if (inBounds) inBoundsCountsByType[record.type] += 1;
        const localCoordinate = modernLocalCoordinate(record, modernBounds);
        const model = resolveModelReference(
          modelCaches,
          record.type,
          record.id,
        );
        const scatterRecord = buildScatterRecord({
          record,
          model,
          modernZoneId,
          modernBounds,
          inBounds,
          localCoordinate,
        });

        if (!model) {
          const unresolved = {
            ...scatterRecord,
            inBoundsRecordIndex: null,
          };
          unresolvedReferences.push(unresolved);
          zoneUnresolved.push(unresolved);
          continue;
        }

        const modelEntry = trackReferencedModel(
          referencedModels,
          model,
          'scatter',
        );
        modelEntry.scatterReferenceCount += 1;
        addCount(
          modelEntry.scatterReferenceTypeCounts,
          String(record.type),
        );
        referencedModelAssetIds.add(model.assetId);
        referencedModelsByType.get(record.type).add(model.assetId);

        if (!inBounds) {
          const outOfBounds = {
            ...scatterRecord,
            inBoundsRecordIndex: null,
          };
          outOfBoundsRecords.push(outOfBounds);
          zoneOutOfBounds.push(outOfBounds);
          continue;
        }

        scatterRecord.instanceIndex = zoneRecords.length;
        zoneRecords.push(scatterRecord);
        mappedCountsByType[record.type] += 1;
      }
    }

    layoutsByZone[modernZoneKey] = {
      zoneId: modernZoneId,
      label: content.zones.find(
        (zone) => Number(zone.id) === modernZoneId,
      )?.name ?? null,
      bounds: modernBounds,
      sourceZoneIds: [...sourceZoneIds],
      sourceZones,
      rawScatterRecordCount,
      rawTypeCounts: sortedNumericRecord(rawTypeCounts),
      mappedRecordCount: zoneRecords.length,
      objectInstanceCount: zoneRecords.filter(
        (record) => record.kind === 'scatter-object',
      ).length,
      specialInstanceCount: zoneRecords.filter(
        (record) => record.kind === 'scatter-special',
      ).length,
      nonzeroFlagRecordCount,
      rotationBranchDecodedRecordCount: rawScatterRecordCount,
      rotationBranchUnresolvedRecordCount: 0,
      unresolvedRecordCount: zoneUnresolved.length,
      outOfBoundsRecordCount: zoneOutOfBounds.length,
      records: zoneRecords,
      unresolvedRecords: zoneUnresolved,
      outOfBoundsRecords: zoneOutOfBounds,
    };
  }

  const sourceRecordCount = rawCountsByType[3] + rawCountsByType[4];
  const mappedRecordCount = mappedCountsByType[3] + mappedCountsByType[4];
  const unresolvedModelIds = [
    ...new Set(
      unresolvedReferences.map((record) => record.id),
    ),
  ].sort((left, right) => left - right);
  const referencedTypes = Object.fromEntries(
    [...referencedModelAssetIds].sort().map((assetId) => [
      assetId,
      referencedModels.get(assetId)?.type ?? null,
    ]),
  );
  return {
    schema: SCATTER_LAYOUT_SCHEMA,
    status: 'ready',
    source: 'client-tob-type3-type4-original-layout',
    coordinateSystem: {
      clientUnitsPerWorldUnit: ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: 1 / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      formula: {
        serverWorldX: 'clientWorldX / 20',
        serverWorldY: 'clientWorldY / 20',
        elevationWorld: 'elevation / 20',
        modernLocalX: 'serverWorldX - modernBounds.minX',
        modernLocalY: 'serverWorldY - modernBounds.minY',
      },
    },
    placementStatus: {
      source: 'client-tob-type3-type4-original-layout',
      originalLayoutRecovered: true,
      collisionApplied: false,
      elevationAuthoritative: false,
      rotationAuthoritative: true,
      terrainAnchoringRecommended: true,
    },
    summary: {
      modernZones: Object.keys(layoutsByZone).length,
      sourceRecordCount,
      rawType3Count: rawCountsByType[3],
      rawType4Count: rawCountsByType[4],
      inBoundsRawType3Count: inBoundsCountsByType[3],
      inBoundsRawType4Count: inBoundsCountsByType[4],
      mappedRecordCount,
      mappedType3Count: mappedCountsByType[3],
      mappedType4Count: mappedCountsByType[4],
      objectInstanceCount: mappedCountsByType[3],
      specialInstanceCount: mappedCountsByType[4],
      outOfBoundsRecordCount: outOfBoundsRecords.length,
      outOfBoundsType3Count: outOfBoundsRecords.filter(
        (record) => record.type === 3,
      ).length,
      outOfBoundsType4Count: outOfBoundsRecords.filter(
        (record) => record.type === 4,
      ).length,
      unresolvedReferenceCount: unresolvedReferences.length,
      unresolvedType3ReferenceCount: unresolvedReferences.filter(
        (record) => record.type === 3,
      ).length,
      unresolvedType4ReferenceCount: unresolvedReferences.filter(
        (record) => record.type === 4,
      ).length,
      unresolvedModelIds,
      nonzeroFlagRecordCount: flagsDistribution
        ? Object.entries(flagsDistribution).reduce(
          (total, [flag, count]) => (
            Number(flag) === 0 ? total : total + count
          ),
          0,
        )
        : 0,
      nonzeroFlagType3Count: flagsNonzeroByType[3],
      nonzeroFlagType4Count: flagsNonzeroByType[4],
      flagsDistribution: sortedNumericRecord(flagsDistribution),
      flagsByType: {
        3: {
          nonzeroRecordCount: flagsByType[3].nonzeroRecordCount,
          distribution: sortedNumericRecord(flagsByType[3].distribution),
        },
        4: {
          nonzeroRecordCount: flagsByType[4].nonzeroRecordCount,
          distribution: sortedNumericRecord(flagsByType[4].distribution),
        },
      },
      rotationBranchDecodedRecordCount: sourceRecordCount,
      rotationBranchUnresolvedRecordCount: 0,
      referencedUniqueModelCount: referencedModelAssetIds.size,
      referencedType3ModelCount: referencedModelsByType.get(3).size,
      referencedType4ModelCount: referencedModelsByType.get(4).size,
    },
    layoutsByZone,
    outOfBoundsRecords,
    unresolvedReferences,
    referencedModelAssetIds: [...referencedModelAssetIds].sort(),
    referencedModelTypes: referencedTypes,
    boundaries: {
      typeCoverage:
        'TOB type 3 objects and type 4 specials only; type 6 and type 10 are not mapped into rendered layouts.',
      type6Status: 'classified-noconvert-diagnostic-not-rendered',
      type10Status: 'classified-color-effect-entity-not-rendered',
      rotationBranch:
        'FUN_00582ed0 has been decoded: flags=0 uses yaw only; nonzero flags apply yaw times a low-byte quarter-turn rotation around the client-X axis when bit15 is clear and the client-Y axis when bit15 is set. Other flag bits remain unverified and raw flags are preserved verbatim.',
      collision:
        'collisionApplied=false; these records do not participate in world movement blocking.',
      elevation:
        'elevationAuthoritative=false; renderer should anchor to authoritative terrain.',
      modelFailures:
        'Referenced model NIFs that fail decoding are omitted from generated mesh assets and listed in failures.meshFailures rather than replaced with placeholders.',
    },
  };
}

function buildType6NoconvertRecord({
  record,
  modernZoneIds,
  modernSource,
  noconvertTable,
}) {
  const modelRecord = noconvertTable.byId.get(record.id) ?? null;
  const model = modelRecord
    ? {
      id: modelRecord.id,
      tableKey: modelRecord.tableKey,
      packageKey: modelRecord.packageKey,
      texturePackageKey: modelRecord.texturePackageKey,
      assetId: modelRecord.assetId,
      fileName: modelRecord.fileName,
      normalizedEntryName: modelRecord.normalizedEntryName,
      entryName: modelRecord.entryName,
      animationFlag: modelRecord.animationFlag,
      modelKind: modelRecord.modelKind,
      lookupPath: `tobjects/noconvert/${modelRecord.normalizedEntryName}`,
    }
    : null;
  const modelKind = model?.modelKind ?? 'unresolved';
  const effectiveScale = resolveTobTransformScale(record.raw.transformB);
  const footprintMagnitude = Math.abs(record.raw.boundExtent);
  return {
    instanceId:
      `${modernZoneIds[0] ?? 'unmapped'}:noconvert:`
      + `z${record.sourceZoneId}:${record.recordIndex}`,
    sourceZoneId: record.sourceZoneId,
    modernZoneIds,
    modernSource,
    sourceFile: record.sourceFile,
    recordIndex: record.recordIndex,
    type: record.type,
    typeLabel: record.typeLabel,
    id: record.id,
    flags: record.flags,
    ...decodedTobRotation(record.flags),
    modelKind,
    classification: model
      ? `noconvert-${modelKind}`
      : 'unresolved-noconvert-model',
    status: model
      ? 'CLASSIFIED_NOCONVERT_NOT_EMITTED_AS_VISIBLE_GATE'
      : 'UNRESOLVED_NOCONVERT_MODEL',
    renderable: false,
    visibleGateEmitted: false,
    raw: { ...record.raw },
    coordinate: { ...record.coordinate },
    derivedTransform: {
      yawRadians: round(record.raw.transformA),
      scale: round(effectiveScale),
      footprintRadiusClient: round(footprintMagnitude),
      footprintRadiusWorld: round(
        footprintMagnitude / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      ),
    },
    model,
  };
}

export function buildEnvironmentLayout({
  importsRoot = path.join(projectRoot, 'imports'),
} = {}) {
  const contentPath = path.join(importsRoot, 'gayax-content.json');
  const contentBuffer = fs.readFileSync(contentPath);
  const content = JSON.parse(contentBuffer.toString('utf8'));
  const boundsByZone = new Map();
  for (const zone of content.zones ?? []) {
    if (zone?.server?.bounds) {
      boundsByZone.set(Number(zone.id), zone.server.bounds);
    }
  }

  const modelCaches = buildModelTableCaches(importsRoot);
  const noconvertTable = buildNoconvertTable(importsRoot);
  const gobCatalogs = buildGobCatalogs(importsRoot, modelCaches);
  const tobDirectory = path.join(
    importsRoot,
    'gayax-client',
    'map',
    'tob',
  );
  const tobInputs = [];
  const rawLayoutsBySourceZone = {};
  const parsedBySourceZone = new Map();
  const modernSourceZoneIds = new Set(
    Object.values(MODERN_ZONE_COMPOSITIONS).flat(),
  );
  const modernZoneIdsBySourceZone = new Map();
  for (const [modernZoneId, sourceZoneIds] of Object.entries(
    MODERN_ZONE_COMPOSITIONS,
  )) {
    for (const sourceZoneId of sourceZoneIds) {
      modernZoneIdsBySourceZone.set(sourceZoneId, [Number(modernZoneId)]);
    }
  }
  const type6BySourceZone = {};
  const type6ByKind = { portal: 0, fire: 0 };
  const type6ByModelName = {};
  const type6Records = [];
  const type10BySourceZone = {};
  const type10Records = [];
  let totalRawRecords = 0;

  for (const fileName of fs.readdirSync(tobDirectory).sort()) {
    const match = /^z(\d+)\.tob$/i.exec(fileName);
    if (!match) continue;
    const zoneId = Number(match[1]);
    const filePath = path.join(tobDirectory, fileName);
    const buffer = fs.readFileSync(filePath);
    const records = parseTobBuffer(buffer);
    const bounds = boundsByZone.get(zoneId) ?? null;
    const sourceFile = relativePath(filePath);
    const normalized = records.map((record) => normalizeTobRecord(
      record,
      zoneId,
      bounds,
      sourceFile,
    ));
    parsedBySourceZone.set(zoneId, normalized);
    totalRawRecords += normalized.length;
    const modernZoneIds = modernZoneIdsBySourceZone.get(zoneId) ?? [];
    const modernSource = modernSourceZoneIds.has(zoneId);
    const type6InZone = normalized.filter(
      (record) => record.type === 6,
    );
    if (type6InZone.length > 0) {
      type6BySourceZone[String(zoneId)] = type6InZone.length;
      for (const record of type6InZone) {
        const enriched = buildType6NoconvertRecord({
          record,
          modernZoneIds,
          modernSource,
          noconvertTable,
        });
        type6Records.push(enriched);
        type6ByKind[enriched.modelKind] =
          (type6ByKind[enriched.modelKind] ?? 0) + 1;
        const modelName = enriched.model?.fileName ?? 'unresolved';
        type6ByModelName[modelName] =
          (type6ByModelName[modelName] ?? 0) + 1;
      }
    }
    const type10InZone = normalized.filter(
      (record) => record.type === 10,
    );
    if (type10InZone.length > 0) {
      type10BySourceZone[String(zoneId)] = type10InZone.length;
      for (const record of type10InZone) {
        type10Records.push({
          ...record,
          modernSource,
          modernZoneIds,
        });
      }
    }
    const typeCounts = countTypes(normalized);
    rawLayoutsBySourceZone[String(zoneId)] = {
      sourceZoneId: zoneId,
      sourceFile,
      bytes: buffer.length,
      sha256: sha256(buffer),
      bounds,
      recordCount: normalized.length,
      typeCounts,
      records: normalized,
    };
    tobInputs.push({
      sourceZoneId: zoneId,
      path: sourceFile,
      bytes: buffer.length,
      sha256: sha256(buffer),
      recordCount: normalized.length,
      typeCounts,
    });
  }

  const layoutsByZone = {};
  const outOfBoundsRecords = [];
  const referencedModels = new Map();
  const referencedGroups = new Map();
  const unresolvedReferences = [];
  let buildingRecordCount = 0;
  let inBoundsRecordCount = 0;
  let groupInstanceCount = 0;
  let componentCount = 0;
  let oobComponentCount = 0;

  for (const [modernZoneKey, sourceZoneIds] of Object.entries(
    MODERN_ZONE_COMPOSITIONS,
  )) {
    const modernZoneId = Number(modernZoneKey);
    const modernBounds = boundsByZone.get(modernZoneId);
    if (!modernBounds) {
      throw new Error(`现代区 ${modernZoneId} 缺少 server.bounds`);
    }
    const zoneRecords = [];
    const typeCounts = {};
    const sourceZones = [];

    for (const sourceZoneId of sourceZoneIds) {
      const records = parsedBySourceZone.get(sourceZoneId) ?? [];
      sourceZones.push({
        sourceZoneId,
        sourceFile: rawLayoutsBySourceZone[String(sourceZoneId)]?.sourceFile,
        bounds: boundsByZone.get(sourceZoneId) ?? null,
        recordCount: records.length,
      });
      for (const record of records) {
        const key = String(record.type);
        typeCounts[key] = (typeCounts[key] ?? 0) + 1;
        const dispatch = TOB_TYPE_DISPATCH[record.type];
        if (!dispatch?.supported || dispatch.scene === 'scatter') continue;

        buildingRecordCount += 1;
        const inBounds = recordInBounds(record, modernBounds);
        const local = modernLocalCoordinate(record, modernBounds);
        const instanceId =
          `${modernZoneId}:z${sourceZoneId}:${record.recordIndex}`;
        let kind;
        let assetId = null;
        let model = null;
        let group = null;
        let components = [];
        let referenceStatus = 'resolved';

        if (record.type === 2) {
          kind = 'building';
          model = resolveModelReference(modelCaches, 2, record.id);
          assetId = model?.assetId ?? null;
          if (!model) {
            referenceStatus = 'unresolved-model';
            unresolvedReferences.push({
              modernZoneId,
              sourceZoneId,
              recordIndex: record.recordIndex,
              type: record.type,
              id: record.id,
            });
          } else {
            trackReferencedModel(referencedModels, model, 'building');
          }
          if (model) {
            referencedModels.get(model.assetId)?.references.push({
              modernZoneId,
              sourceZoneId,
              recordIndex: record.recordIndex,
            });
          }
        } else {
          kind = dispatch.groupTableKey;
          const groupReference = gobCatalogs.groupsByReference.get(
            `${record.type}:${record.id}`,
          );
          if (!groupReference) {
            referenceStatus = 'unresolved-group';
            unresolvedReferences.push({
              modernZoneId,
              sourceZoneId,
              recordIndex: record.recordIndex,
              type: record.type,
              id: record.id,
            });
          } else {
            group = groupReference;
            assetId = group.assetId;
            components = expectedGroupComponents(group);
            groupInstanceCount += 1;
            componentCount += components.length;
            if (!inBounds) oobComponentCount += components.length;
            for (const component of components) {
              if (!component.model || !component.assetId) continue;
              if (component.model) {
                trackReferencedModel(
                  referencedModels,
                  component.model,
                  'building',
                );
              }
              referencedModels.get(component.assetId).references.push({
                modernZoneId,
                sourceZoneId,
                recordIndex: record.recordIndex,
                groupAssetId: assetId,
                componentIndex: component.componentIndex,
              });
            }
            if (!referencedGroups.has(assetId)) {
              referencedGroups.set(assetId, {
                ...group,
                components: expectedGroupComponents(group),
              });
            }
          }
        }

        const enriched = {
          instanceId,
          kind,
          modernZoneId,
          sourceZoneId,
          sourceFile: record.sourceFile,
          recordIndex: record.recordIndex,
          type: record.type,
          typeLabel: record.typeLabel,
          id: record.id,
          flags: record.flags,
          ...decodedTobRotation(record.flags),
          flagsStatus: record.flags === 0
            ? 'zero'
            : 'nonzero-rotation-decoded-other-bits-unverified',
          status: inBounds ? 'IN_MODERN_BOUNDS' : 'OUT_OF_MODERN_BOUNDS',
          inModernBounds: inBounds,
          assetId,
          referenceStatus,
          raw: { ...record.raw },
          coordinate: {
            ...record.coordinate,
            modernLocalX: local.x,
            modernLocalY: local.y,
            inModernBounds: inBounds,
          },
          derivedTransform: {
            yawRadians: round(record.raw.transformA),
            scale: round(resolveTobTransformScale(record.raw.transformB)),
            footprintRadiusClient: round(record.raw.boundExtent),
            footprintRadiusWorld: round(
              record.raw.boundExtent / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
            ),
            interpretation: 'tob-transformA-yaw-transformB-absolute-scale-boundExtent-radius-decoded',
          },
          model,
          group: group
            ? {
              assetId: group.assetId,
              groupTableKey: group.groupTableKey,
              fileName: group.fileName,
              path: group.path,
              sha256: group.sha256,
              tableRowIds: group.tableRowIds,
              componentCount: components.length,
            }
            : null,
          components,
        };

        if (inBounds) {
          enriched.instanceIndex = zoneRecords.length;
          zoneRecords.push(enriched);
          inBoundsRecordCount += 1;
        } else {
          outOfBoundsRecords.push({
            ...enriched,
            inBoundsRecordIndex: null,
          });
        }
      }
    }

    layoutsByZone[modernZoneKey] = {
      zoneId: modernZoneId,
      label: content.zones.find(
        (zone) => Number(zone.id) === modernZoneId,
      )?.name ?? null,
      bounds: modernBounds,
      sourceZoneIds,
      sourceZones,
      rawRecordCount: Object.values(typeCounts).reduce(
        (total, count) => total + count,
        0,
      ),
      rawTypeCounts: typeCounts,
      buildingRecordCount: zoneRecords.length,
      directBuildingCount: zoneRecords.filter(
        (record) => record.kind === 'building',
      ).length,
      groupInstanceCount: zoneRecords.filter(
        (record) => record.kind.startsWith('group'),
      ).length,
      componentCount: zoneRecords.reduce(
        (total, record) => total + record.components.length,
        0,
      ),
      records: zoneRecords,
    };
  }

  const scatter = buildScatterLayout({
    content,
    boundsByZone,
    parsedBySourceZone,
    rawLayoutsBySourceZone,
    modelCaches,
    referencedModels,
  });

  const type6Noconvert = {
    schema: 1,
    status: 'classified-fun-00584670-diagnostic-only',
    classification: 'noconvert-portal-or-fire-model',
    renderable: false,
    visibleGateGenerated: false,
    preserveExistingInvisibleTriggerZones: true,
    recordCount: type6Records.length,
    modernSourceRecordCount: type6Records.filter(
      (record) => record.modernSource,
    ).length,
    nonModernSourceRecordCount: type6Records.filter(
      (record) => !record.modernSource,
    ).length,
    bySourceZone: Object.fromEntries(
      Object.entries(type6BySourceZone).sort(
        ([left], [right]) => Number(left) - Number(right),
      ),
    ),
    byKind: type6ByKind,
    byModelName: Object.fromEntries(
      Object.entries(type6ByModelName).sort(
        ([left], [right]) => left.localeCompare(right),
      ),
    ),
    modelTable: {
      key: 'noconvert',
      path: relativePath(noconvertTable.sourcePath),
      bytes: noconvertTable.bytes,
      sha256: noconvertTable.sha256,
      recordCount: noconvertTable.recordCount,
    },
    records: type6Records,
    clientDispatch: {
      binary: 'gayax.bin',
      binarySha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
      functions: [
        'FUN_0056f0f0',
        'FUN_0056f530',
        'FUN_00583420',
        'FUN_005834d0',
        'FUN_00584670',
      ],
      behavior:
        '非 type10 的 type6 记录经 FUN_00583420 → FUN_005834d0 → FUN_00584670 按 id 解析 tobjects/noconvert/<name>，来源为 noconvert.txt 的 portal/fire 模型。',
    },
    boundaries: {
      modelBound: true,
      meshGap: false,
      diagnosticOnly: true,
      visibleGateGenerated: false,
      policy:
        '仅归档 type6 与 noconvert.txt 的实证映射；不新增可见传送门，不改动既有服务端 invisible trigger zones，避免与 36 个不可见触发区重复。',
    },
  };

  const type10PaddingNonZeroRecordCount = type10Records.filter(
    (record) => record.paddingBytes.some((value) => value !== 0),
  ).length;
  const type10EncodedBytes = type10Records.flatMap(
    (record) => record.colorGroups.flatMap((group) => group.encodedBytes),
  );
  const type10MaxEncodedColorByte = Math.max(0, ...type10EncodedBytes);
  const type10Over100RecordCount = type10Records.filter(
    (record) => record.colorGroups.some(
      (group) => group.encodedBytes.some((value) => value > 100),
    ),
  ).length;

  const type10ColorEffects = {
    schema: 1,
    status: 'classified-fun-0057d7b0',
    classification: 'visual-color-effect-entity',
    renderable: false,
    modelBound: false,
    meshGap: false,
    recordCount: type10Records.length,
    modernSourceRecordCount: type10Records.filter(
      (record) => record.modernSource,
    ).length,
    nonModernSourceRecordCount: type10Records.filter(
      (record) => !record.modernSource,
    ).length,
    bySourceZone: Object.fromEntries(
      Object.entries(type10BySourceZone).sort(
        ([left], [right]) => Number(left) - Number(right),
      ),
    ),
    records: type10Records,
    fieldSchema: {
      recordBytes: TOB_RECORD_BYTES,
      colorGroups: [
        {
          index: 0,
          sourceByteOffsets: [4, 5, 6],
          scaling: 'byte * 0.01, no clamp',
          targetFloatOffsets: [0xf0, 0xf4, 0xf8],
        },
        {
          index: 1,
          sourceByteOffsets: [7, 8, 9],
          scaling: 'byte * 0.01, no clamp',
          targetFloatOffsets: [0xfc, 0x100, 0x104],
        },
        {
          index: 2,
          sourceByteOffsets: [10, 11, 12],
          scaling: 'byte * 0.01, no clamp',
          targetFloatOffsets: [0x108, 0x10c, 0x110],
        },
      ],
      paddingBytes: {
        sourceByteOffsets: [13, 14, 15],
        observedNonZeroRecordCount: type10PaddingNonZeroRecordCount,
      },
      clientEntityFloats: [
        { sourceFloatOffset: 16, targetOffset: 0x50 },
        { sourceFloatOffset: 20, targetOffset: 0x54 },
        { sourceFloatOffset: 24, targetOffset: 0x58 },
        { sourceFloatOffset: 28, targetOffset: 0x11c },
      ],
      observedMaxEncodedColorByte: type10MaxEncodedColorByte,
      observedOver100EncodedColorRecordCount: type10Over100RecordCount,
    },
    clientDispatch: {
      binary: 'gayax.bin',
      binarySha256:
        '5c85049e41ebe0b73e497cb937b9ac2c3136619a639192fd844c6e1dd6b4182a',
      functions: ['FUN_0056f0f0', 'FUN_0056f530', 'FUN_0057d7b0'],
      behavior:
        'FUN_0056f0f0 与 FUN_0056f530 在 type == 10 时跳过 FUN_00583420 模型表解析，直接调用 FUN_0057d7b0；后者写入三组颜色标量与四个客户端实体浮点字段并递增 +0xe0 四次。',
    },
    boundaries: {
      numericLayoutParsed: true,
      modelBinding: 'none',
      renderable: false,
      meshGap: false,
      colorSemantics:
        '三组 uint8×3 已按 _0057d7b0 乘 0.01 解码，允许超过 100 的原值且不截断；具体颜色/视觉通道命名仍不作为已确认语义。',
      floatSemantics:
        '前三个 f32 写入客户端实体 +0x50/+0x54/+0x58，第四个写入 +0x11c；本归档保留原值，不把其世界轴或高度含义写成已确认。',
      policy:
        'type10 归类为客户端颜色/效果实体而非网格缺口；保留完整 32 字节 rawHex，当前不生成网格、模型绑定或可见几何。',
    },
  };

  const modelCachesOutput = Object.fromEntries(
    Object.values(MODEL_TABLES).map((descriptor) => {
      const cache = modelCaches[descriptor.type];
      return [descriptor.tableKey, {
        type: descriptor.type,
        kind: descriptor.kind,
        path: relativePath(cache.sourcePath),
        bytes: cache.bytes,
        sha256: cache.sha256,
        recordCount: cache.recordCount,
        packageKey: descriptor.packageKey,
        texturePackageKey: descriptor.texturePackageKey,
      }];
    }),
  );

  const rawTypeTotals = {};
  for (const zone of Object.values(rawLayoutsBySourceZone)) {
    for (const [type, count] of Object.entries(zone.typeCounts)) {
      rawTypeTotals[type] = (rawTypeTotals[type] ?? 0) + count;
    }
  }

  return {
    schema: ENVIRONMENT_LAYOUT_SCHEMA,
    source: 'client-tob-gob-tobjects-layout',
    coordinateSystem: {
      clientUnitsPerWorldUnit: ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: 1 / ENVIRONMENT_CLIENT_UNITS_PER_WORLD_UNIT,
      formula: {
        serverWorldX: 'clientWorldX / 20',
        serverWorldY: 'clientWorldY / 20',
        elevationWorld: 'elevation / 20',
        modernLocalX: 'serverWorldX - modernBounds.minX',
        modernLocalY: 'serverWorldY - modernBounds.minY',
      },
    },
    composition: Object.fromEntries(
      Object.entries(MODERN_ZONE_COMPOSITIONS).map(
        ([zoneId, sourceZoneIds]) => [zoneId, [...sourceZoneIds]],
      ),
    ),
    inputs: {
      content: {
        path: relativePath(contentPath),
        bytes: contentBuffer.length,
        sha256: sha256(contentBuffer),
      },
      tobFiles: tobInputs,
      modelTables: modelCachesOutput,
      noconvertTable: {
        key: 'noconvert',
        path: relativePath(noconvertTable.sourcePath),
        bytes: noconvertTable.bytes,
        sha256: noconvertTable.sha256,
        recordCount: noconvertTable.recordCount,
      },
      groupTables: gobCatalogs.groupTableInputs,
      gobFiles: gobCatalogs.files.map((record) => ({
        groupTableKey: record.groupTableKey,
        fileName: record.fileName,
        path: record.path,
        bytes: record.bytes,
        sha256: record.sha256,
        recordCount: record.recordCount,
        flags: record.flags,
        errors: record.errors,
      })),
    },
    summary: {
      sourceTobFiles: tobInputs.length,
      sourceTobRecords: totalRawRecords,
      sourceTobTypeCounts: Object.fromEntries(
        Object.entries(rawTypeTotals).sort(
          ([left], [right]) => Number(left) - Number(right),
        ),
      ),
      gobFiles: gobCatalogs.files.length,
      gobComponentRecords: gobCatalogs.files.reduce(
        (total, record) => total + record.recordCount,
        0,
      ),
      gobNonzeroFlagComponents: gobCatalogs.files.reduce(
        (total, record) => (
          total
          + Object.values(record.flags).reduce((sum, count) => sum + count, 0)
        ),
        0,
      ),
      modernZones: Object.keys(layoutsByZone).length,
      modernBuildingRecordsAll: buildingRecordCount,
      modernBuildingRecordsInBounds: inBoundsRecordCount,
      modernBuildingRecordsOutOfBounds: outOfBoundsRecords.length,
      directBuildingInstancesInBounds: Object.values(layoutsByZone).reduce(
        (total, zone) => total + zone.directBuildingCount,
        0,
      ),
      groupInstancesAll: groupInstanceCount,
      groupInstancesInBounds: Object.values(layoutsByZone).reduce(
        (total, zone) => total + zone.groupInstanceCount,
        0,
      ),
      groupComponentRowsAll: componentCount,
      groupComponentRowsInBounds: Object.values(layoutsByZone).reduce(
        (total, zone) => total + zone.componentCount,
        0,
      ),
      groupComponentRowsOutOfBounds: oobComponentCount,
      referencedUniqueModels: referencedModels.size,
      scatterReferencedUniqueModels:
        scatter.summary.referencedUniqueModelCount,
      scatterMappedRecords: scatter.summary.mappedRecordCount,
      scatterOutOfBoundsRecords:
        scatter.summary.outOfBoundsRecordCount,
      scatterUnresolvedReferences:
        scatter.summary.unresolvedReferenceCount,
      type6NoconvertRecords: type6Noconvert.recordCount,
      type10ColorEffectRecords: type10ColorEffects.recordCount,
      referencedUniqueGroups: referencedGroups.size,
    },
    rawLayoutsBySourceZone,
    layoutsByZone,
    outOfBoundsRecords,
    scatter,
    type6Noconvert,
    type10ColorEffects,
    models: [...referencedModels.values()].sort(
      (left, right) => left.assetId.localeCompare(right.assetId),
    ),
    groups: [...referencedGroups.values()].sort(
      (left, right) => left.assetId.localeCompare(right.assetId),
    ),
    unresolvedReferences,
    gobFailures: gobCatalogs.failures,
    typeDispatch: {
      tob: TOB_TYPE_DISPATCH,
      gob: GOB_TYPE_DISPATCH,
    },
  };
}

export const ENVIRONMENT_LAYOUT_PATHS = Object.freeze({
  projectRoot,
  importsRoot: path.join(projectRoot, 'imports'),
});
