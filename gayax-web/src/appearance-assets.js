import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  APPEARANCE_RULES_SOURCE,
  APPEARANCE_WEB_INTEGRATION,
  CLIENT_LOOKCODE_SLOTS,
  DYNAMIC_COLOR_TABLES,
  LOOKCODE_WORD_SLOTS,
  PRIMITIVE_PRESETS,
  RESERVED_LOOKCODE_SLOT_INDICES,
  VISUAL_SLOT_DEFINITIONS,
  WEAPON_ACTIVE_GROUPS,
} from './appearance.js';
import {
  LOOKCODE_BASE_COMPOSITION_RULE,
  getLookcodePresetArchive,
} from './lookcode-presets.js';
import { buildAppearanceMeshPackage } from './appearance-mesh.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const metadataPath = path.join(projectRoot, 'imports', 'gayax-appearance-assets.json');
const archiveRoot = path.join(projectRoot, 'imports', 'gayax-appearance-assets');
const appearanceMeshCache = new Map();

function readMetadata() {
  if (!fs.existsSync(metadataPath)) {
    return {
      schema: 1,
      status: 'unavailable',
      referenceSets: {},
      summary: {
        itemNifs: 0,
        textures: 0,
        missingReferences: {},
      },
      nifs: [],
      textures: [],
      nifTextures: [],
    };
  }
  try {
    return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  } catch {
    return {
      schema: 1,
      status: 'invalid-manifest',
      referenceSets: {},
      summary: {
        itemNifs: 0,
        textures: 0,
        missingReferences: {},
      },
      nifs: [],
      textures: [],
      nifTextures: [],
    };
  }
}

function normalizeAssetId(value, extension) {
  let raw;
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) return null;
    raw = String(value);
  } else if (typeof value === 'string') {
    raw = value.trim();
  } else {
    return null;
  }
  const match = /^(\d{1,4})(?:\.(nif|png))?$/i.exec(raw);
  if (!match) return null;
  if (match[2] && match[2].toLowerCase() !== extension) return null;
  const numericId = Number(match[1]);
  if (!Number.isInteger(numericId) || numericId <= 0 || numericId > 9999) {
    return null;
  }
  return String(numericId).padStart(4, '0');
}

function resolveArchiveFile(entry) {
  if (!entry || typeof entry.output !== 'string') return null;
  const filePath = path.resolve(projectRoot, entry.output);
  const rootWithSeparator = `${path.resolve(archiveRoot)}${path.sep}`;
  if (!filePath.startsWith(rootWithSeparator)) return null;
  if (!fs.existsSync(filePath)) return null;
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  if (Number.isInteger(entry.bytes) && stat.size !== entry.bytes) return null;
  return { filePath, bytes: stat.size };
}

export function getAppearanceAssetManifest() {
  return readMetadata();
}

export function getAppearanceAssetNif(modelId) {
  const id = normalizeAssetId(modelId, 'nif');
  if (!id) return null;
  const metadata = readMetadata();
  const entry = (metadata.nifs ?? []).find(
    (candidate) => String(candidate.id).padStart(4, '0') === id,
  );
  const file = resolveArchiveFile(entry);
  if (!entry || !file) return null;
  return {
    ...entry,
    ...file,
    contentType: 'application/octet-stream',
  };
}

export function getAppearanceAssetTexture(textureId) {
  const id = normalizeAssetId(textureId, 'png');
  if (!id) return null;
  const metadata = readMetadata();
  const entry = (metadata.textures ?? []).find(
    (candidate) => String(candidate.id).padStart(4, '0') === id,
  );
  const file = resolveArchiveFile(entry);
  if (!entry || !file) return null;
  return {
    ...entry,
    ...file,
    contentType: 'image/png',
  };
}

export function getAppearanceAssetNifTexture(fileName) {
  if (typeof fileName !== 'string') return null;
  const match = /^(\d{4}_\d{2})(?:\.png)?$/i.exec(fileName.trim());
  if (!match) return null;
  const id = match[1].toLowerCase();
  const metadata = readMetadata();
  const entry = (metadata.nifTextures ?? []).find(
    (candidate) => String(candidate.id).toLowerCase() === id,
  );
  const file = resolveArchiveFile(entry);
  if (!entry || !file) return null;
  return {
    ...entry,
    ...file,
    contentType: 'image/png',
  };
}

export function getAppearanceAssetMeshPackage(
  modelId,
  { textureId = 1 } = {},
) {
  const normalizedModelId = normalizeAssetId(modelId, 'nif');
  if (!normalizedModelId) return null;
  const numericModelId = Number(normalizedModelId);
  const numericTextureId = Number(textureId);
  if (
    !Number.isInteger(numericTextureId)
    || numericTextureId < 1
    || numericTextureId > 255
  ) {
    throw new RangeError('textureId 必须是 1..255 的整数');
  }
  const cacheKey = `${normalizedModelId}:${numericTextureId}`;
  if (appearanceMeshCache.has(cacheKey)) {
    return appearanceMeshCache.get(cacheKey);
  }
  const entry = getAppearanceAssetNif(normalizedModelId);
  if (!entry) return null;
  if (entry.parseStatus !== 'parsed') {
    const error = new Error(
      `装备 NIF ${normalizedModelId} 暂不能被静态网格解析器读取`,
    );
    error.code = 'APPEARANCE_MESH_UNSUPPORTED';
    throw error;
  }
  const buffer = fs.readFileSync(entry.filePath);
  const metadata = readMetadata();
  const nativeTextures = new Map(
    (metadata.nifTextures ?? []).map((texture) => [
      String(texture.id),
      texture,
    ]),
  );
  const mesh = buildAppearanceMeshPackage({
    modelId: numericModelId,
    buffer,
    textureId: numericTextureId,
    nativeTextures,
    source: {
      fileName: entry.fileName,
      sha256: entry.sha256,
      bytes: entry.bytes,
      entryName: entry.entryName,
      sourcePackage: entry.sourcePackage,
    },
  });
  appearanceMeshCache.set(cacheKey, mesh);
  return mesh;
}

export function appearanceAssetSummary() {
  const metadata = readMetadata();
  const lookcodeArchive = getLookcodePresetArchive();
  return {
    schema: 1,
    status: metadata.status ?? 'ready',
    source: metadata.source ?? null,
    referenceSets: metadata.referenceSets ?? {},
    summary: metadata.summary ?? {},
    evidence: metadata.evidence ?? {},
    protocol: {
      rulesSource: APPEARANCE_RULES_SOURCE,
      wordSlots: LOOKCODE_WORD_SLOTS,
      clientSlots: CLIENT_LOOKCODE_SLOTS,
      reservedSlotIndices: [...RESERVED_LOOKCODE_SLOT_INDICES],
      primitivePresetCount: PRIMITIVE_PRESETS.length,
      primitivePresets: PRIMITIVE_PRESETS.map((preset, index) => ({
        index,
        slotIndices: [...preset],
      })),
      visualSlots: VISUAL_SLOT_DEFINITIONS.map((slot) => ({
        index: slot.index,
        key: slot.key,
        name: slot.name,
        colorTable: slot.colorTable,
        renderMode: slot.renderMode,
        specialPath: slot.specialPath,
      })),
      activeWeaponGroups: WEAPON_ACTIVE_GROUPS.map((group) => ({
        activeWeapon: group.activeWeapon,
        key: group.key,
        slotIndices: [...group.slotIndices],
        slotNames: [...group.slotNames],
        conflictPriority: group.conflictPriority,
      })),
      colorTables: Object.values(DYNAMIC_COLOR_TABLES).map((table) => ({
        name: table.name,
        count: table.count,
        slots: [...table.slots],
        sourceBase: table.sourceBase,
        runtimeBase: table.runtimeBase,
        sampleColors: table.entries.slice(0, 8).map((entry) => entry.hex),
      })),
      baseLookcodePresets: {
        recordCount: lookcodeArchive.recordCount ?? 0,
        blockCount: lookcodeArchive.blockCount ?? 0,
        classRecordCount: lookcodeArchive.classRecordCount ?? 0,
        raceRecordCount: lookcodeArchive.raceRecordCount ?? 0,
        combinationRule: LOOKCODE_BASE_COMPOSITION_RULE,
        compositionConfidence: 'B-inferred',
        runtimeApplied: false,
        notAppliedReason: 'ZERO_SLOT_FALLBACK_BEHAVIOR_UNRESOLVED',
      },
      webIntegration: {
        status: APPEARANCE_WEB_INTEGRATION.status,
        basePresetSource: APPEARANCE_WEB_INTEGRATION.basePresetSource,
        connected: APPEARANCE_WEB_INTEGRATION.connected.map((entry) => ({ ...entry })),
        unresolved: APPEARANCE_WEB_INTEGRATION.unresolved.map((entry) => ({ ...entry })),
      },
    },
    nifs: (metadata.nifs ?? []).map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      referenceSets: entry.referenceSets,
      parseStatus: entry.parseStatus ?? (
        entry.summary ? 'parsed' : 'unknown'
      ),
      parseError: entry.parseError ?? null,
      summary: entry.summary,
    })),
    textures: (metadata.textures ?? []).map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.output,
      bytes: entry.bytes,
      sha256: entry.sha256,
      sourcePackage: entry.sourcePackage ?? null,
      entryName: entry.entryName ?? null,
      sourceKind: entry.sourceKind ?? 'png',
      derivedFromDds: Boolean(entry.derivedFromDds),
      width: entry.header?.width ?? null,
      height: entry.header?.height ?? null,
      referenceSets: entry.referenceSets,
    })),
    nifTextures: (metadata.nifTextures ?? []).map((entry) => ({
      id: entry.id,
      fileName: entry.fileName,
      output: entry.output,
      url: entry.url,
      bytes: entry.bytes,
      sha256: entry.sha256,
      sourcePackage: entry.sourcePackage ?? null,
      entryName: entry.entryName ?? null,
      sourceKind: entry.sourceKind ?? 'png',
      derivedFromDds: Boolean(entry.derivedFromDds),
      width: entry.header?.width ?? null,
      height: entry.header?.height ?? null,
    })),
  };
}
