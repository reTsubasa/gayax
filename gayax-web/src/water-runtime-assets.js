import { createHash } from 'node:crypto';
import fs from 'node:fs';

import {
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_LOADER_FAMILIES,
  WATER_NIF_IDS,
  WATER_TEXTURE_NAMES,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
  getWaterAssetManifest,
  getWaterNif,
  getWaterScene,
  getWaterTexture,
} from './water-assets.js';

export {
  WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  WATER_LOADER_FAMILIES,
  WATER_NIF_IDS,
  WATER_TEXTURE_NAMES,
  WATER_WEBGL_CONVERSION,
  WATER_WORLD_SCALE,
};

export const WATER_RUNTIME_ASSETS_SCHEMA =
  'gayax-rf-w025-water-runtime-assets-v1';
export const WATER_RUNTIME_MANIFEST_SCHEMA =
  `${WATER_RUNTIME_ASSETS_SCHEMA}-manifest`;
export const WATER_RUNTIME_ZONE_SCHEMA =
  `${WATER_RUNTIME_ASSETS_SCHEMA}-zone`;

export const WATER_RUNTIME_API_PREFIX = '/api/water-assets';
export const WATER_RUNTIME_METHODS = Object.freeze(['GET', 'HEAD']);
export const WATER_RUNTIME_MODERN_ZONE_IDS = Object.freeze([
  199,
  299,
  399,
  410,
  499,
  599,
]);
export const WATER_RUNTIME_ZONE_FAMILIES = Object.freeze({
  199: 1,
  299: 2,
  399: 3,
  410: 4,
  499: 4,
  599: 5,
});
export const WATER_RUNTIME_PNG_FILE_NAMES = WATER_TEXTURE_NAMES;
export const WATER_RUNTIME_DDS_FILE_NAMES = Object.freeze(
  WATER_TEXTURE_NAMES.map(
    (fileName) => `${fileName.slice(0, -4)}.dds`,
  ),
);
export const WATER_RUNTIME_RUNTIME_BLOCKERS = Object.freeze([
  'server-http-route',
  'world-payload',
  'renderer-fetch-and-draw',
  'realtime-water-state',
]);

export const WATER_RUNTIME_PACKAGE_IDENTITIES = Object.freeze([
  Object.freeze({
    path: 'Resource/Zone/water.grs',
    rootName: '/zone/water',
    bytes: 7_199_268,
    entryCount: 27,
    sha256:
      '974c48e96d30ef51f86f9cc0d9c27946c4128f6cf8990597c2685c321aa3c910',
  }),
  Object.freeze({
    path: 'Resource/Zone/water_png.grs',
    rootName: '/textures/zone/water',
    bytes: 266_894,
    entryCount: 38,
    sha256:
      'd68b4fcad1a4b2c230c3acc045f9b7a89aa0f9d618a52f8fbf1cca121c8e4093',
  }),
  Object.freeze({
    path: 'Resource/Zone/water_dds.grs',
    rootName: '/textures/zone/water',
    bytes: 821_146,
    entryCount: 38,
    sha256:
      '59948b4f59e5aed0ddeb25a8370171c0fc1463b12e4432e0e9a0574a517d0e23',
  }),
]);

export const WATER_RUNTIME_ROUTES = Object.freeze([
  Object.freeze({
    id: 'manifest',
    pathPattern: '/api/water-assets/manifest',
    methods: WATER_RUNTIME_METHODS,
    responseKind: 'json',
    contentType: 'application/json; charset=utf-8',
    cacheControl: 'public, max-age=300',
  }),
  Object.freeze({
    id: 'zone',
    pathPattern: '/api/water-assets/zones/:zoneId',
    methods: WATER_RUNTIME_METHODS,
    responseKind: 'json',
    contentType: 'application/json; charset=utf-8',
    cacheControl: 'public, max-age=300',
  }),
  Object.freeze({
    id: 'scene',
    pathPattern: '/api/water-assets/scenes/:nifId.json',
    methods: WATER_RUNTIME_METHODS,
    responseKind: 'binary',
    contentType: 'application/json; charset=utf-8',
    cacheControl: 'public, max-age=3600',
  }),
  Object.freeze({
    id: 'nif',
    pathPattern: '/api/water-assets/nifs/:nifId.nif',
    methods: WATER_RUNTIME_METHODS,
    responseKind: 'binary',
    contentType: 'application/octet-stream',
    cacheControl: 'public, max-age=3600',
  }),
  Object.freeze({
    id: 'texture',
    pathPattern: '/api/water-assets/textures/:fileName',
    methods: WATER_RUNTIME_METHODS,
    responseKind: 'binary',
    contentType: 'image/png',
    cacheControl: 'public, max-age=3600',
  }),
]);

export const WATER_RUNTIME_CENSUS_AUTHORITY = deepFreeze({
  authoritative: {
    accepted: true,
    authority: 'server-trunc-reverse-row',
    semantics:
      'server trunc(0.5 + ((coord - 3.90625 - zone_min) * ti_res) / zone_size) + reverse file row',
    nodes: 22,
    paths: 4,
    zones: [199, 399],
    pathDetails: [
      {
        zoneId: 199,
        patrolPathId: 1992586,
        waterNodeCount: 9,
        totalNodeCount: 15,
        waterSerials: [4, 5, 6, 7, 8, 9, 10, 14, 15],
      },
      {
        zoneId: 199,
        patrolPathId: 1992628,
        waterNodeCount: 9,
        totalNodeCount: 15,
        waterSerials: [4, 5, 6, 7, 8, 9, 10, 14, 15],
      },
      {
        zoneId: 399,
        patrolPathId: 3990826,
        waterNodeCount: 2,
        totalNodeCount: 14,
        waterSerials: [2, 12],
      },
      {
        zoneId: 399,
        patrolPathId: 3990827,
        waterNodeCount: 2,
        totalNodeCount: 14,
        waterSerials: [2, 12],
      },
    ],
    basis: 'E103 row reversal corrected by E116 and reconciled by E133',
  },
  rejected: {
    legacyRawRow: {
      accepted: false,
      authority: 'rejected-legacy-raw-row',
      semantics: 'server trunc + raw file row',
      nodes: 43,
      paths: 8,
      zones: [399, 599],
      reason:
        'raw file rows contradict E103 read_zone_tinfo row reversal and share zero nodes with the reverse-row result',
    },
    modernComposite: {
      accepted: false,
      authority: 'rejected-modern-composite-counterfactual',
      semantics: 'modern worldBounds reassignment + reverse file row',
      nodes: 36,
      paths: 7,
      zones: [199, 399],
      reason:
        'modern composite lookup adds 14 identity-risk nodes from legacy zones 131 and 321 whose own active tinfo files have zero water cells',
    },
  },
});

export const WATER_RUNTIME_RESIDUALS = deepFreeze([
  {
    id: 'RF-W025-R01',
    area: 'http-route-registration',
    status: 'open',
    detail:
      'The adapter is not registered in server.js in this slice; all five routes remain dormant and runtimeVisible stays 0.',
  },
  {
    id: 'RF-W025-R02',
    area: 'world-renderer-realtime-wiring',
    status: 'open',
    detail:
      'No world payload import, client fetch, renderer decode/upload/draw, or realtime water state consumes the catalog.',
  },
  {
    id: 'RF-W025-R03',
    area: 'orientation-and-visual-parity',
    status: 'open',
    detail:
      'The WebGL conversion is the B-level modern alignment; original north/south sign, transparency ordering, and visual parity are not dynamically observed.',
  },
  {
    id: 'RF-W025-R04',
    area: 'modern-zone-clipping-and-ownership',
    status: 'open',
    detail:
      'Zone 299 partial-outside geometries and Zone 410 all-outside family-4 membership are surfaced as warnings; no clipping or ownership policy is invented.',
  },
  {
    id: 'RF-W025-R05',
    area: 'particle-morph-evaluation',
    status: 'open',
    detail:
      'Static particle/GrowFade and w201 morph evidence remains archived; runtime emission and morph evaluation are not implemented.',
  },
  {
    id: 'RF-W025-R06',
    area: 'gameplay-and-server-entities',
    status: 'open',
    detail:
      'Swimming, collision, oxygen, depth, movement penalties, and server water entity synchronization have no runtime implementation or observation.',
  },
  {
    id: 'RF-W025-R07',
    area: 'deployed-error-observation',
    status: 'open',
    detail:
      'Traversal, missing-file, and integrity failures are deterministic adapter fixtures rather than deployed HTTP observations.',
  },
]);

const PNG_FILE_NAME_SET = new Set(WATER_RUNTIME_PNG_FILE_NAMES);
const DDS_FILE_NAME_SET = new Set(WATER_RUNTIME_DDS_FILE_NAMES);
const NIF_ID_SET = new Set(WATER_NIF_IDS);
const MODERN_ZONE_ID_SET = new Set(WATER_RUNTIME_MODERN_ZONE_IDS);
const ASSET_ROOT_PREFIX = 'imports/gayax-water-assets/';
const FORBIDDEN_PATH_PATTERN = /[\\\0\u0001-\u001f\u007f]/u;

export class WaterRuntimeAssetError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = 'WaterRuntimeAssetError';
    this.code = code;
    this.details = details;
  }
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }
  for (const child of Object.values(value)) {
    deepFreeze(child);
  }
  return Object.freeze(value);
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function copyVector(vector) {
  return Array.isArray(vector) ? vector.map(Number) : null;
}

function copyBounds(bounds) {
  return {
    source: {
      min: copyVector(bounds?.source?.min),
      max: copyVector(bounds?.source?.max),
    },
    serverWorld: {
      min: copyVector(bounds?.serverWorld?.min),
      max: copyVector(bounds?.serverWorld?.max),
    },
    webgl: {
      min: copyVector(bounds?.webgl?.min),
      max: copyVector(bounds?.webgl?.max),
    },
  };
}

function copyZoneBounds(bounds) {
  return {
    minX: Number(bounds?.minX),
    minY: Number(bounds?.minY),
    maxX: Number(bounds?.maxX),
    maxY: Number(bounds?.maxY),
    width: Number(bounds?.width),
    height: Number(bounds?.height),
  };
}

function failCatalog(message, details = null) {
  throw new WaterRuntimeAssetError(
    'WATER_CATALOG_INVALID',
    message,
    details,
  );
}

function expectEqual(actual, expected, label) {
  if (actual !== expected) {
    failCatalog(`${label} mismatch`, { actual, expected });
  }
}

function assertSafeAssetPath(value, label) {
  if (
    typeof value !== 'string'
    || value.length === 0
    || value.includes('\\')
    || value.startsWith('/')
    || /^[A-Za-z]:/u.test(value)
    || !value.startsWith(ASSET_ROOT_PREFIX)
  ) {
    failCatalog(`${label} is not a safe archive path`, { value });
  }
  const segments = value.split('/');
  if (segments.some((segment) => (
    segment.length === 0 || segment === '.' || segment === '..'
  ))) {
    failCatalog(`${label} contains an unsafe path segment`, { value });
  }
  return value;
}

function assertString(value, label) {
  if (typeof value !== 'string' || value.length === 0) {
    failCatalog(`${label} must be a non-empty string`, { value });
  }
  return value;
}

function normalizeRequestMethod(value) {
  const method = String(value ?? 'GET').trim().toUpperCase();
  return method.length > 0 ? method : 'GET';
}

function parseRequestPath(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'WATER_PATH_INVALID',
      message: 'request url must be a non-empty string',
      pathname: null,
    };
  }
  if (/[\0\r\n]/u.test(rawUrl)) {
    return {
      ok: false,
      status: 403,
      code: 'WATER_PATH_FORBIDDEN',
      message: 'control characters are not allowed in water asset paths',
      pathname: null,
    };
  }

  let rawPath = rawUrl;
  const schemeMatch = /^([A-Za-z][A-Za-z0-9+.-]*):/u.exec(rawUrl);
  if (schemeMatch) {
    if (!/^https?:\/\//iu.test(rawUrl)) {
      return {
        ok: false,
        status: 400,
        code: 'WATER_PATH_INVALID',
        message: 'only relative paths and http(s) absolute URLs are supported',
        pathname: null,
      };
    }
    const absoluteMatch = /^https?:\/\/[^/?#]*(\/[^?#]*)?/iu.exec(rawUrl);
    rawPath = absoluteMatch?.[1] ?? '/';
  }
  const queryIndex = rawPath.search(/[?#]/u);
  if (queryIndex >= 0) {
    rawPath = rawPath.slice(0, queryIndex);
  }
  if (rawPath.length === 0) {
    rawPath = '/';
  }
  if (!rawPath.startsWith('/') || rawPath.length > 2048) {
    return {
      ok: false,
      status: 400,
      code: 'WATER_PATH_INVALID',
      message: 'request path is malformed or too long',
      pathname: null,
    };
  }
  if (FORBIDDEN_PATH_PATTERN.test(rawPath)) {
    return {
      ok: false,
      status: 403,
      code: 'WATER_PATH_FORBIDDEN',
      message: 'backslashes and control characters are not allowed',
      pathname: null,
    };
  }

  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'WATER_PATH_INVALID',
      message: 'request path contains invalid percent encoding',
      pathname: null,
    };
  }
  if (
    FORBIDDEN_PATH_PATTERN.test(decoded)
    || decoded.includes('%')
    || decoded.includes('//')
  ) {
    return {
      ok: false,
      status: 403,
      code: 'WATER_PATH_FORBIDDEN',
      message:
        'encoded separators, double encoding, and control characters are not allowed',
      pathname: null,
    };
  }
  const segments = decoded.split('/').slice(1);
  if (segments.some((segment) => segment === '.' || segment === '..')) {
    return {
      ok: false,
      status: 403,
      code: 'WATER_PATH_FORBIDDEN',
      message: 'dot segments are not allowed in water asset paths',
      pathname: decoded,
    };
  }
  return { ok: true, pathname: decoded };
}

function classifyRoute(pathname) {
  if (!pathname) return null;
  if (pathname === '/api/water-assets/manifest') {
    return { routeId: 'manifest', identifier: null };
  }
  const zoneMatch = /^\/api\/water-assets\/zones\/([^/]+)$/u.exec(pathname);
  if (zoneMatch) {
    return { routeId: 'zone', identifier: zoneMatch[1] };
  }
  const sceneMatch =
    /^\/api\/water-assets\/scenes\/([^/]+)\.json$/u.exec(pathname);
  if (sceneMatch) {
    return { routeId: 'scene', identifier: sceneMatch[1] };
  }
  const nifMatch = /^\/api\/water-assets\/nifs\/([^/]+)\.nif$/u.exec(pathname);
  if (nifMatch) {
    return { routeId: 'nif', identifier: nifMatch[1] };
  }
  const textureMatch =
    /^\/api\/water-assets\/textures\/([^/]+)$/u.exec(pathname);
  if (textureMatch) {
    return { routeId: 'texture', identifier: textureMatch[1] };
  }
  return null;
}

function routeDefinition(routeId) {
  return WATER_RUNTIME_ROUTES.find((route) => route.id === routeId) ?? null;
}

function validatePackageIdentities(packages) {
  if (!Array.isArray(packages) || packages.length !== 3) {
    failCatalog('metadata packages must contain exactly three archives');
  }
  for (let index = 0; index < WATER_RUNTIME_PACKAGE_IDENTITIES.length; index += 1) {
    const expected = WATER_RUNTIME_PACKAGE_IDENTITIES[index];
    const actual = packages[index];
    expectEqual(actual?.path, expected.path, `packages[${index}].path`);
    expectEqual(actual?.rootName, expected.rootName, `packages[${index}].rootName`);
    expectEqual(actual?.bytes, expected.bytes, `packages[${index}].bytes`);
    expectEqual(
      actual?.entryCount,
      expected.entryCount,
      `packages[${index}].entryCount`,
    );
    expectEqual(actual?.sha256, expected.sha256, `packages[${index}].sha256`);
  }
}

function validateMetadataSummary(summary) {
  const expected = {
    packages: 3,
    packageEntries: 103,
    sourceEntries: 103,
    nifs: 27,
    archivedNifs: 27,
    scenes: 27,
    sourcePngs: 38,
    sourceDds: 38,
    runtimeTextures: 38,
    referencedTextures: 38,
    unreferencedTextures: 0,
    missingSourceEntries: 0,
    unresolvedTextureRefs: 0,
    placementFamilies: 5,
    placementModernZones: 6,
  };
  for (const [key, value] of Object.entries(expected)) {
    expectEqual(summary?.[key], value, `summary.${key}`);
  }
}

function buildNifCatalog(metadata) {
  const nifs = metadata.nifs;
  if (!Array.isArray(nifs) || nifs.length !== WATER_NIF_IDS.length) {
    failCatalog('metadata nifs must contain exactly 27 entries');
  }
  const byId = new Map();
  for (const entry of nifs) {
    const id = assertString(entry?.id, 'nif.id');
    if (!NIF_ID_SET.has(id) || byId.has(id)) {
      failCatalog('metadata contains an unknown or duplicate NIF id', { id });
    }
    byId.set(id, entry);
  }
  if (byId.size !== WATER_NIF_IDS.length) {
    failCatalog('metadata NIF whitelist is incomplete');
  }

  return WATER_NIF_IDS.map((id) => {
    const entry = byId.get(id);
    const family = Number(id.slice(1, 2));
    expectEqual(entry.fileName, `${id}.nif`, `${id}.fileName`);
    expectEqual(entry.legacyLoaderFamily, family, `${id}.legacyLoaderFamily`);
    expectEqual(entry.bytes, entry.size, `${id}.bytes`);
    assertString(entry.sha256, `${id}.sha256`);
    assertSafeAssetPath(entry.path, `${id}.path`);
    assertSafeAssetPath(entry.scenePath, `${id}.scenePath`);
    expectEqual(entry.url, `/api/water-assets/nifs/${id}.nif`, `${id}.url`);
    expectEqual(
      entry.sceneUrl,
      `/api/water-assets/scenes/${id}.json`,
      `${id}.sceneUrl`,
    );
    expectEqual(
      entry.placement?.legacyLoaderFamily,
      family,
      `${id}.placement.legacyLoaderFamily`,
    );
    expectEqual(
      entry.placement?.webglConversion,
      WATER_WEBGL_CONVERSION,
      `${id}.placement.webglConversion`,
    );
    expectEqual(
      entry.placement?.clientPaths?.packed,
      `/zone/water/${id}.nif`,
      `${id}.placement.clientPaths.packed`,
    );
    expectEqual(
      entry.placement?.clientPaths?.loose,
      `Data/zone/${id}.nif`,
      `${id}.placement.clientPaths.loose`,
    );
    return {
      id,
      family,
      fileName: entry.fileName,
      bytes: entry.bytes,
      sha256: entry.sha256,
      sourcePath: entry.path,
      scenePath: entry.scenePath,
      sceneBytes: entry.sceneBytes,
      sceneSha256: entry.sceneSha256,
      nifUrl: `/api/water-assets/nifs/${id}.nif`,
      sceneUrl: `/api/water-assets/scenes/${id}.json`,
      clientPaths: {
        packed: entry.placement.clientPaths.packed,
        loose: entry.placement.clientPaths.loose,
      },
      bounds: copyBounds(entry.bounds),
      placementStatus: entry.placement.placementStatus,
      runtimePlacementStatus: entry.placement.runtimePlacementStatus,
      runtimeVisible: false,
      blockers: WATER_RUNTIME_RUNTIME_BLOCKERS,
    };
  });
}

function buildTextureCatalog(metadata) {
  const textures = metadata.textures;
  if (
    !Array.isArray(textures)
    || textures.length !== WATER_RUNTIME_PNG_FILE_NAMES.length
  ) {
    failCatalog('metadata textures must contain exactly 38 entries');
  }
  const byName = new Map();
  for (const texture of textures) {
    const fileName = assertString(texture?.fileName, 'texture.fileName');
    if (!PNG_FILE_NAME_SET.has(fileName) || byName.has(fileName)) {
      failCatalog('metadata contains an unknown or duplicate texture', {
        fileName,
      });
    }
    byName.set(fileName, texture);
  }
  if (byName.size !== WATER_RUNTIME_PNG_FILE_NAMES.length) {
    failCatalog('metadata texture whitelist is incomplete');
  }

  return WATER_RUNTIME_PNG_FILE_NAMES.map((fileName) => {
    const texture = byName.get(fileName);
    const ddsFileName = `${fileName.slice(0, -4)}.dds`;
    if (!DDS_FILE_NAME_SET.has(ddsFileName)) {
      failCatalog('texture DDS name is outside the canonical whitelist');
    }
    expectEqual(texture.ddsFileName, ddsFileName, `${fileName}.ddsFileName`);
    expectEqual(texture.width, 64, `${fileName}.width`);
    expectEqual(texture.height, 64, `${fileName}.height`);
    expectEqual(texture.sourceKind, 'original-png-with-original-dds', `${fileName}.sourceKind`);
    expectEqual(texture.derivedFromDds, false, `${fileName}.derivedFromDds`);
    expectEqual(texture.url, `/api/water-assets/textures/${fileName}`, `${fileName}.url`);
    assertSafeAssetPath(texture.path, `${fileName}.path`);
    assertSafeAssetPath(texture.png?.path, `${fileName}.png.path`);
    assertSafeAssetPath(texture.dds?.path, `${fileName}.dds.path`);
    expectEqual(texture.png?.bytes, texture.bytes, `${fileName}.png.bytes`);
    expectEqual(texture.png?.sha256, texture.sha256, `${fileName}.png.sha256`);
    expectEqual(texture.dds?.fileName, ddsFileName, `${fileName}.dds.fileName`);
    expectEqual(texture.dds?.header?.width, 128, `${fileName}.dds.width`);
    expectEqual(texture.dds?.header?.height, 128, `${fileName}.dds.height`);
    return {
      id: texture.id,
      fileName,
      ddsFileName,
      url: `/api/water-assets/textures/${fileName}`,
      bytes: texture.bytes,
      sha256: texture.sha256,
      width: texture.width,
      height: texture.height,
      sourceKind: texture.sourceKind,
      derivedFromDds: texture.derivedFromDds,
      sourcePath: texture.path,
      sourcePng: {
        fileName,
        path: texture.png.path,
        bytes: texture.png.bytes,
        sha256: texture.png.sha256,
      },
      sourceDds: {
        fileName: ddsFileName,
        path: texture.dds.path,
        bytes: texture.dds.bytes,
        sha256: texture.dds.sha256,
        width: texture.dds.header.width,
        height: texture.dds.header.height,
        fourCC: texture.dds.fourCC,
        mipMapCount: texture.dds.mipMapCount,
      },
      referenceCount: texture.referenceCount,
    };
  });
}

function buildFamilies() {
  return Object.entries(WATER_LOADER_FAMILIES).map(
    ([familyKey, nifIds]) => {
      const family = Number(familyKey);
      return {
        family,
        clientBranchCondition: `floor(ZoneID / 100) == ${family}`,
        nifIds: [...nifIds],
        nifCount: nifIds.length,
        clientPaths: nifIds.map((nifId) => ({
          nifId,
          packed: `/zone/water/${nifId}.nif`,
          loose: `Data/zone/${nifId}.nif`,
        })),
      };
    },
  );
}

function buildZoneWarnings(zoneId, assets) {
  const warnings = [];
  const partial = assets.filter(
    (asset) => asset.placement.status === 'partial-outside-modern-zone',
  );
  const outside = assets.filter(
    (asset) => asset.placement.status === 'outside-modern-zone',
  );
  const tolerance = assets.filter(
    (asset) => asset.placement.boundaryToleranceApplied,
  );
  if (partial.length > 0) {
    warnings.push({
      code: 'PARTIAL_MODERN_ZONE_EXTENSION',
      nifIds: partial.map((asset) => asset.nifId),
      outsideAreaByNif: Object.fromEntries(partial.map((asset) => [
        asset.nifId,
        asset.placement.outsideArea,
      ])),
      resolutionStatus: 'unresolved-runtime-clipping-policy',
    });
  }
  if (outside.length > 0) {
    warnings.push({
      code: 'ALL_ASSETS_OUTSIDE_MODERN_ZONE',
      nifIds: outside.map((asset) => asset.nifId),
      resolutionStatus: 'requires-dynamic-ownership-verification',
    });
  }
  if (tolerance.length > 0) {
    warnings.push({
      code: 'BOUNDARY_TOLERANCE_APPLIED',
      nifIds: tolerance.map((asset) => asset.nifId),
      note: 'Small numeric boundary residue only; no clipping policy is inferred.',
    });
  }
  if (
    zoneId === 299
    || zoneId === 410
    || warnings.length > 0
  ) {
    warnings.push({
      code: 'RUNTIME_CLIPPING_POLICY_UNRESOLVED',
      resolutionStatus: 'not-implemented-in-read-only-adapter',
    });
  }
  return warnings;
}

function buildModernZones(metadata, nifsById) {
  const plan = metadata.placementPlan;
  if (!plan || !Array.isArray(plan.modernZones)) {
    failCatalog('placementPlan.modernZones is missing');
  }
  expectEqual(plan.schema, 1, 'placementPlan.schema');
  expectEqual(plan.status, 'ready', 'placementPlan.status');
  expectEqual(
    plan.coordinateSystem?.modernWebglConversion,
    WATER_WEBGL_CONVERSION,
    'placementPlan.coordinateSystem.modernWebglConversion',
  );
  expectEqual(
    plan.coordinateSystem?.clientUnitsPerWorldUnit,
    WATER_CLIENT_UNITS_PER_WORLD_UNIT,
    'placementPlan.coordinateSystem.clientUnitsPerWorldUnit',
  );
  expectEqual(
    plan.coordinateSystem?.worldScale,
    WATER_WORLD_SCALE,
    'placementPlan.coordinateSystem.worldScale',
  );
  expectEqual(plan.runtimeIntegration?.rendererWired, false, 'runtime.rendererWired');
  expectEqual(plan.runtimeIntegration?.collisionWired, false, 'runtime.collisionWired');
  expectEqual(plan.runtimeIntegration?.swimmingWired, false, 'runtime.swimmingWired');
  expectEqual(
    plan.runtimeIntegration?.serverWaterEntities,
    false,
    'runtime.serverWaterEntities',
  );

  if (plan.modernZones.length !== WATER_RUNTIME_MODERN_ZONE_IDS.length) {
    failCatalog('placementPlan must contain exactly six modern zones');
  }
  const byId = new Map();
  for (const zone of plan.modernZones) {
    const zoneId = Number(zone?.modernZoneId);
    if (!MODERN_ZONE_ID_SET.has(zoneId) || byId.has(zoneId)) {
      failCatalog('placementPlan contains an unknown or duplicate modern zone', {
        zoneId,
      });
    }
    byId.set(zoneId, zone);
  }

  const zones = WATER_RUNTIME_MODERN_ZONE_IDS.map((zoneId) => {
    const zone = byId.get(zoneId);
    const expectedFamily = WATER_RUNTIME_ZONE_FAMILIES[zoneId];
    const expectedNifs = WATER_LOADER_FAMILIES[expectedFamily];
    expectEqual(zone.loaderFamily, expectedFamily, `zone.${zoneId}.loaderFamily`);
    expectEqual(zone.loadPolicy, 'load-all-family-nifs-once', `zone.${zoneId}.loadPolicy`);
    expectEqual(
      zone.requiresDynamicVerification,
      zoneId === 410,
      `zone.${zoneId}.requiresDynamicVerification`,
    );
    expectEqual(
      zone.evidenceGrade,
      zoneId === 410 ? 'C' : 'B',
      `zone.${zoneId}.evidenceGrade`,
    );
    if (
      !Array.isArray(zone.nifIds)
      || zone.nifIds.length !== expectedNifs.length
      || zone.nifIds.some((nifId, index) => nifId !== expectedNifs[index])
    ) {
      failCatalog(`zone.${zoneId}.nifIds does not match its loader family`);
    }

    const assets = zone.nifIds.map((nifId) => {
      const nif = nifsById.get(nifId);
      const rawNif = metadata.nifs.find((entry) => entry.id === nifId);
      const observation = rawNif?.placement?.modernZoneCandidates?.find(
        (candidate) => Number(candidate.modernZoneId) === zoneId,
      ) ?? null;
      if (!observation) {
        failCatalog(`zone.${zoneId} is missing placement observation for ${nifId}`);
      }
      return {
        nifId,
        family: nif.family,
        nifUrl: nif.nifUrl,
        sceneUrl: nif.sceneUrl,
        bounds: nif.bounds,
        clientPaths: nif.clientPaths,
        runtimeVisible: false,
        blockers: WATER_RUNTIME_RUNTIME_BLOCKERS,
        placement: {
          status: observation.status,
          evidenceGrade: observation.evidenceGrade,
          basis: observation.basis,
          requiresDynamicVerification: observation.requiresDynamicVerification,
          boundaryToleranceApplied: observation.boundaryToleranceApplied,
          boundaryContactOnly: observation.boundaryContactOnly,
          overlapWidth: observation.overlapWidth,
          overlapHeight: observation.overlapHeight,
          overlapArea: observation.overlapArea,
          outsideArea: observation.outsideArea,
          outsideRatio: observation.outsideRatio,
          localBounds: observation.localBounds
            ? { ...observation.localBounds }
            : null,
        },
      };
    });
    const partialIds = assets
      .filter((asset) => asset.placement.status === 'partial-outside-modern-zone')
      .map((asset) => asset.nifId);
    if (
      (zoneId === 299
        && (partialIds.length !== 2
          || partialIds[0] !== 'w202'
          || partialIds[1] !== 'w203'))
      || (zoneId !== 299 && partialIds.length !== 0)
    ) {
      failCatalog(`zone.${zoneId} partial-outside placement expectation failed`, {
        partialIds,
      });
    }
    if (zoneId === 410) {
      const outsideIds = assets
        .filter((asset) => asset.placement.status === 'outside-modern-zone')
        .map((asset) => asset.nifId);
      if (outsideIds.length !== expectedNifs.length) {
        failCatalog('Zone 410 must report all eight family-4 assets outside');
      }
    }
    return {
      modernZoneId: zoneId,
      modernZoneName: zone.modernZoneName,
      bounds: copyZoneBounds(zone.bounds),
      expectedLegacyZoneIds: [...(zone.expectedLegacyZoneIds ?? [])],
      loaderFamily: expectedFamily,
      evidenceGrade: zone.evidenceGrade,
      basis: zone.basis,
      requiresDynamicVerification: zone.requiresDynamicVerification,
      loadPolicy: zone.loadPolicy,
      clippingPolicy: 'unresolved-runtime-not-implemented',
      nifIds: [...zone.nifIds],
      assets,
      warnings: buildZoneWarnings(zoneId, assets),
      runtimeVisible: false,
      runtimeVisibleCount: 0,
      blockers: WATER_RUNTIME_RUNTIME_BLOCKERS,
    };
  });

  const referenceCount = zones.reduce(
    (sum, zone) => sum + zone.nifIds.length,
    0,
  );
  expectEqual(referenceCount, 35, 'modernZoneReferences');
  return zones;
}

export function convertNifToWebgl(point) {
  const x = Number(point?.x);
  const y = Number(point?.y);
  const z = Number(point?.z);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
    throw new WaterRuntimeAssetError(
      'WATER_COORDINATE_INVALID',
      'NIF point must contain finite x, y, and z values',
    );
  }
  return {
    x: x / WATER_CLIENT_UNITS_PER_WORLD_UNIT,
    y: z / WATER_CLIENT_UNITS_PER_WORLD_UNIT,
    z: y / WATER_CLIENT_UNITS_PER_WORLD_UNIT,
  };
}

export function classifyWaterCensusCandidate(candidate) {
  const nodes = Number(candidate?.nodeCount ?? candidate?.nodes);
  const paths = Number(candidate?.pathCount ?? candidate?.paths);
  const zones = Array.isArray(candidate?.zones)
    ? candidate.zones.map(Number).sort((left, right) => left - right)
    : [];
  const label = [
    candidate?.authority,
    candidate?.method,
    candidate?.mode,
    candidate?.label,
    candidate?.name,
    candidate?.semantics,
  ].filter(Boolean).join(' ');
  if (
    candidate?.legacyRawRow === true
    || candidate?.authoritativeModernComposite === true
    || /modern[-_ ]?composite|worldbounds/iu.test(label)
  ) {
    return {
      accepted: false,
      reason:
        nodes === 36 && paths === 7
          ? 'modern-composite-36-7-counterfactual-rejected'
          : 'modern-composite-counterfactual-rejected',
      nodes,
      paths,
      zones,
    };
  }
  if (
    candidate?.rawRow === true
    || /raw[-_ ]?row|legacyrawrow/iu.test(label)
  ) {
    return {
      accepted: false,
      reason:
        nodes === 43 && paths === 8
          ? 'legacy-raw-row-43-8-rejected'
          : 'legacy-raw-row-rejected',
      nodes,
      paths,
      zones,
    };
  }
  if (
    nodes === 43
    && paths === 8
  ) {
    return {
      accepted: false,
      reason: 'legacy-raw-row-43-8-rejected',
      nodes,
      paths,
      zones,
    };
  }
  if (
    nodes === 36
    && paths === 7
  ) {
    return {
      accepted: false,
      reason: 'modern-composite-36-7-counterfactual-rejected',
      nodes,
      paths,
      zones,
    };
  }
  if (
    nodes === 22
    && paths === 4
    && zones.length === 2
    && zones[0] === 199
    && zones[1] === 399
  ) {
    return {
      accepted: true,
      reason: 'authoritative-server-trunc-reverse-row-22-4',
      nodes,
      paths,
      zones,
    };
  }
  return {
    accepted: false,
    reason: 'unsupported-water-census',
    nodes: Number.isFinite(nodes) ? nodes : null,
    paths: Number.isFinite(paths) ? paths : null,
    zones,
  };
}

export function assertAuthoritativeWaterCensus(candidate) {
  const classification = classifyWaterCensusCandidate(candidate);
  if (!classification.accepted) {
    throw new WaterRuntimeAssetError(
      'WATER_CENSUS_NOT_AUTHORITATIVE',
      `water census candidate rejected: ${classification.reason}`,
      classification,
    );
  }
  return classification;
}

export function createWaterRuntimeAssetCatalog({
  metadata = getWaterAssetManifest(),
} = {}) {
  if (!metadata || typeof metadata !== 'object') {
    failCatalog('water asset metadata is unavailable');
  }
  expectEqual(metadata.schema, 2, 'metadata.schema');
  expectEqual(metadata.status, 'ready', 'metadata.status');
  expectEqual(
    metadata.source,
    'client-grs-water-resources',
    'metadata.source',
  );
  expectEqual(metadata.format?.coordinateConversion, WATER_WEBGL_CONVERSION, 'format.coordinateConversion');
  expectEqual(
    metadata.format?.clientUnitsPerWorldUnit,
    WATER_CLIENT_UNITS_PER_WORLD_UNIT,
    'format.clientUnitsPerWorldUnit',
  );
  expectEqual(metadata.format?.worldScale, WATER_WORLD_SCALE, 'format.worldScale');
  validatePackageIdentities(metadata.packages);
  validateMetadataSummary(metadata.summary);

  const nifs = buildNifCatalog(metadata);
  const nifsById = new Map(nifs.map((entry) => [entry.id, entry]));
  const zones = buildModernZones(metadata, nifsById);
  const textures = buildTextureCatalog(metadata);
  const families = buildFamilies();
  const modernZoneIdsFromPlan = metadata.placementPlan.modernZones
    .map((zone) => Number(zone.modernZoneId))
    .sort((left, right) => left - right);
  if (
    modernZoneIdsFromPlan.length !== WATER_RUNTIME_MODERN_ZONE_IDS.length
    || modernZoneIdsFromPlan.some(
      (zoneId, index) => zoneId !== WATER_RUNTIME_MODERN_ZONE_IDS[index],
    )
  ) {
    failCatalog('modern zone ids do not match the canonical six-zone set');
  }

  const catalog = {
    schema: WATER_RUNTIME_ASSETS_SCHEMA,
    schemaVersion: 1,
    status: 'ready',
    source: {
      metadata: 'imports/gayax-water-assets.json',
      archive: 'imports/gayax-water-assets',
      placement: 'imports/gayax-water-assets.json#placementPlan',
      evidence: ['E94', 'E103', 'E116', 'E133'],
    },
    summary: {
      packages: 3,
      packageEntries: 103,
      nifs: 27,
      sourcePngs: 38,
      sourceDds: 38,
      families: 5,
      modernZones: 6,
      modernZoneReferences: 35,
      uniqueModernNifs: 27,
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
    },
    packageIdentities: WATER_RUNTIME_PACKAGE_IDENTITIES,
    coordinateSystem: {
      conversion: WATER_WEBGL_CONVERSION,
      clientUnitsPerWorldUnit: WATER_CLIENT_UNITS_PER_WORLD_UNIT,
      worldScale: WATER_WORLD_SCALE,
      clientToServerWorld: '(x,y,z) -> (x/20,y/20,z/20)',
      originalClientRuntimeSign: 'C-not-dynamically-verified',
      evidenceGrade: 'B',
      evidenceGradeBoundary:
        'modern pipeline alignment only; original axis sign is not dynamically observed',
    },
    whitelist: {
      nifIds: WATER_NIF_IDS,
      pngFileNames: WATER_RUNTIME_PNG_FILE_NAMES,
      ddsFileNames: WATER_RUNTIME_DDS_FILE_NAMES,
      familyIds: [1, 2, 3, 4, 5],
      modernZoneIds: WATER_RUNTIME_MODERN_ZONE_IDS,
    },
    routes: WATER_RUNTIME_ROUTES,
    families,
    modernZones: zones,
    assets: {
      nifs,
      textures,
    },
    census: WATER_RUNTIME_CENSUS_AUTHORITY,
    runtime: {
      status: 'read-only-adapter-dormant-runtime-unwired',
      boundary:
        'read-only asset catalog and route adapter only; server route, world payload, renderer and realtime water remain unwired',
      archivedNifCount: 27,
      runtimeVisible: 0,
      runtimeVisibleCount: 0,
      runtimeBlockerCount: 27,
      blockers: WATER_RUNTIME_RUNTIME_BLOCKERS,
      contractChecks: {
        serverRouteWired: false,
        worldPayloadWired: false,
        rendererWired: false,
        realtimeWaterWired: false,
      },
      runtimeIntegration: {
        rendererWired: false,
        collisionWired: false,
        swimmingWired: false,
        serverWaterEntities: false,
      },
    },
    residuals: WATER_RUNTIME_RESIDUALS,
  };
  return deepFreeze(catalog);
}

export function buildWaterRuntimeManifest(catalog) {
  return {
    schema: WATER_RUNTIME_MANIFEST_SCHEMA,
    schemaVersion: 1,
    status: catalog.status,
    source: catalog.source,
    summary: catalog.summary,
    packageIdentities: catalog.packageIdentities,
    coordinateSystem: catalog.coordinateSystem,
    whitelist: catalog.whitelist,
    routes: catalog.routes,
    families: catalog.families,
    modernZones: catalog.modernZones,
    nifs: catalog.assets.nifs,
    textures: catalog.assets.textures,
    census: catalog.census,
    runtime: catalog.runtime,
    ...(catalog.wiring ? { wiring: catalog.wiring } : {}),
    residuals: catalog.residuals,
  };
}

export function buildWaterRuntimeZonePayload(catalog, zoneId) {
  const normalized = String(zoneId ?? '').trim();
  if (!/^\d+$/u.test(normalized)) return null;
  const zone = catalog.modernZones.find(
    (entry) => String(entry.modernZoneId) === normalized,
  );
  if (!zone) return null;
  return {
    schema: WATER_RUNTIME_ZONE_SCHEMA,
    schemaVersion: 1,
    status: 'ready',
    modernZoneId: zone.modernZoneId,
    modernZoneName: zone.modernZoneName,
    bounds: zone.bounds,
    expectedLegacyZoneIds: zone.expectedLegacyZoneIds,
    loaderFamily: zone.loaderFamily,
    evidenceGrade: zone.evidenceGrade,
    basis: zone.basis,
    requiresDynamicVerification: zone.requiresDynamicVerification,
    loadPolicy: zone.loadPolicy,
    clippingPolicy: zone.clippingPolicy,
    nifIds: zone.nifIds,
    assets: zone.assets,
    warnings: zone.warnings,
    runtimeVisible: false,
    runtimeVisibleCount: 0,
    coordinateSystem: catalog.coordinateSystem,
    runtime: catalog.runtime,
    residuals: catalog.residuals,
  };
}

function responseHeaders({
  contentType,
  contentLength,
  cacheControl,
  allow = null,
}) {
  return {
    'Content-Type': contentType,
    'Content-Length': contentLength,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    ...(allow ? { Allow: allow } : {}),
  };
}

function jsonResponse({
  method,
  pathname,
  routeId,
  status,
  payload,
  contentType,
  cacheControl,
}) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8');
  const body = method === 'HEAD' ? null : encoded;
  return {
    handled: true,
    ok: status >= 200 && status < 300,
    status,
    route: routeId,
    matchedRoute: routeId,
    method,
    path: pathname,
    headers: responseHeaders({
      contentType,
      contentLength: encoded.length,
      cacheControl,
    }),
    body,
    bytes: encoded.length,
    sha256: sha256(encoded),
    asset: null,
    error: null,
    code: null,
  };
}

function errorResponse({
  method,
  pathname,
  routeId,
  status,
  code,
  message,
  handled = true,
  allow = null,
}) {
  const encoded = Buffer.from(
    JSON.stringify({ error: { code, message } }),
    'utf8',
  );
  const body = method === 'HEAD' ? null : encoded;
  return {
    handled,
    ok: false,
    status,
    route: routeId,
    matchedRoute: routeId,
    method,
    path: pathname,
    headers: responseHeaders({
      contentType: 'application/json; charset=utf-8',
      contentLength: encoded.length,
      cacheControl: 'no-store',
      allow,
    }),
    body,
    bytes: encoded.length,
    sha256: sha256(encoded),
    asset: null,
    error: { code, message },
    code,
  };
}

function loadAssetDescriptor(loaders, kind, identifier) {
  const loader = loaders[kind];
  if (typeof loader !== 'function') return null;
  return loader(identifier);
}

function resolveFileRoute({
  route,
  identifier,
  asset,
  method,
  pathname,
  loaders,
  readFile,
  blockers = WATER_RUNTIME_RUNTIME_BLOCKERS,
  runtimeVisible = false,
}) {
  const descriptor = loadAssetDescriptor(loaders, route.id, identifier);
  if (!descriptor) {
    return errorResponse({
      method,
      pathname,
      routeId: route.id,
      status: 404,
      code: 'WATER_ASSET_MISSING',
      message: `${route.id} asset file is missing from the read-only archive`,
    });
  }
  if (typeof descriptor.filePath !== 'string' || descriptor.filePath.length === 0) {
    return errorResponse({
      method,
      pathname,
      routeId: route.id,
      status: 409,
      code: 'WATER_ASSET_INTEGRITY_ERROR',
      message: `${route.id} loader returned no file path`,
    });
  }
  let fileBytes;
  try {
    fileBytes = readFile(descriptor.filePath);
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
      return errorResponse({
        method,
        pathname,
        routeId: route.id,
        status: 404,
        code: 'WATER_ASSET_MISSING',
        message: `${route.id} asset file is missing from the read-only archive`,
      });
    }
    return errorResponse({
      method,
      pathname,
      routeId: route.id,
      status: 500,
      code: 'WATER_ASSET_READ_ERROR',
      message: `${route.id} asset file could not be read`,
    });
  }
  const buffer = Buffer.isBuffer(fileBytes)
    ? fileBytes
    : Buffer.from(fileBytes);
  if (buffer.length !== asset.bytes) {
    return errorResponse({
      method,
      pathname,
      routeId: route.id,
      status: 409,
      code: 'WATER_ASSET_INTEGRITY_ERROR',
      message:
        `${route.id} asset byte length differs from the canonical catalog`,
    });
  }
  const actualSha256 = sha256(buffer);
  if (actualSha256 !== asset.sha256) {
    return errorResponse({
      method,
      pathname,
      routeId: route.id,
      status: 409,
      code: 'WATER_ASSET_INTEGRITY_ERROR',
      message: `${route.id} asset digest differs from the canonical catalog`,
    });
  }
  return {
    handled: true,
    ok: true,
    status: 200,
    route: route.id,
    matchedRoute: route.id,
    method,
    path: pathname,
    headers: responseHeaders({
      contentType: route.contentType,
      contentLength: buffer.length,
      cacheControl: route.cacheControl,
    }),
    body: method === 'HEAD' ? null : buffer,
    bytes: buffer.length,
    sha256: actualSha256,
    asset: {
      kind: route.id,
      identifier,
      fileName: asset.fileName,
      bytes: asset.bytes,
      sha256: asset.sha256,
      contentType: route.contentType,
      runtimeVisible: runtimeVisible === true,
      blockers,
    },
    error: null,
    code: null,
  };
}

export function createWaterRuntimeAssetsAdapter({
  metadata = getWaterAssetManifest(),
  catalog = null,
  loaders = {},
  readFile = fs.readFileSync,
} = {}) {
  const resolvedCatalog = catalog
    ?? createWaterRuntimeAssetCatalog({ metadata });
  const resolvedLoaders = {
    scene: getWaterScene,
    nif: getWaterNif,
    texture: getWaterTexture,
    ...loaders,
  };
  const manifestPayload = buildWaterRuntimeManifest(resolvedCatalog);
  const nifById = new Map(
    resolvedCatalog.assets.nifs.map((entry) => [entry.id, entry]),
  );
  const textureByName = new Map(
    resolvedCatalog.assets.textures.map((entry) => [entry.fileName, entry]),
  );
  const zoneById = new Map(
    resolvedCatalog.modernZones.map((entry) => [
      String(entry.modernZoneId),
      entry,
    ]),
  );

  function handleRequest(request = {}) {
    if (typeof request === 'string') {
      request = { method: 'GET', url: request };
    }
    const method = normalizeRequestMethod(request?.method);
    const rawUrl = request?.url ?? request?.path;
    const parsed = parseRequestPath(rawUrl);
    if (!parsed.ok) {
      const mentionsWaterNamespace =
        typeof rawUrl === 'string'
        && /(?:^|\/)api\/water-assets(?:[/?#]|$)/u.test(rawUrl);
      return errorResponse({
        method,
        pathname: parsed.pathname,
        routeId: null,
        status: parsed.status,
        code: parsed.code,
        message: parsed.message,
        handled: parsed.status === 403 && mentionsWaterNamespace,
      });
    }
    const pathname = parsed.pathname;
    const inWaterNamespace =
      pathname === WATER_RUNTIME_API_PREFIX
      || pathname.startsWith(`${WATER_RUNTIME_API_PREFIX}/`);
    const classification = classifyRoute(pathname);
    if (!classification) {
      return errorResponse({
        method,
        pathname,
        routeId: null,
        status: 404,
        code: 'WATER_ROUTE_NOT_FOUND',
        message: 'water asset route does not exist',
        handled: inWaterNamespace,
      });
    }
    const route = routeDefinition(classification.routeId);
    if (!WATER_RUNTIME_METHODS.includes(method)) {
      return errorResponse({
        method,
        pathname,
        routeId: route.id,
        status: 405,
        code: 'WATER_METHOD_NOT_ALLOWED',
        message: `method ${method} is not allowed for water asset routes`,
        allow: WATER_RUNTIME_METHODS.join(', '),
      });
    }

    if (route.id === 'manifest') {
      return jsonResponse({
        method,
        pathname,
        routeId: route.id,
        status: 200,
        payload: manifestPayload,
        contentType: route.contentType,
        cacheControl: route.cacheControl,
      });
    }
    if (route.id === 'zone') {
      const zone = zoneById.get(classification.identifier);
      if (!zone) {
        return errorResponse({
          method,
          pathname,
          routeId: route.id,
          status: 404,
          code: 'WATER_ASSET_NOT_FOUND',
          message: 'water zone is not in the canonical six-zone catalog',
        });
      }
      return jsonResponse({
        method,
        pathname,
        routeId: route.id,
        status: 200,
        payload: buildWaterRuntimeZonePayload(resolvedCatalog, zone.modernZoneId),
        contentType: route.contentType,
        cacheControl: route.cacheControl,
      });
    }
    if (route.id === 'scene' || route.id === 'nif') {
      const asset = nifById.get(classification.identifier);
      if (!asset) {
        return errorResponse({
          method,
          pathname,
          routeId: route.id,
          status: 404,
          code: 'WATER_ASSET_NOT_FOUND',
          message: `${route.id} id is not in the canonical 27-NIF whitelist`,
        });
      }
      return resolveFileRoute({
        route,
        identifier: classification.identifier,
        asset: route.id === 'scene'
          ? {
            fileName: `${asset.id}.json`,
            bytes: asset.sceneBytes,
            sha256: asset.sceneSha256,
            runtimeVisible: asset.runtimeVisible,
            blockers: asset.blockers,
          }
          : asset,
        method,
        pathname,
        loaders: resolvedLoaders,
        readFile,
        blockers: asset.blockers ?? resolvedCatalog.runtime.blockers,
        runtimeVisible: asset.runtimeVisible === true,
      });
    }
    if (route.id === 'texture') {
      const asset = textureByName.get(classification.identifier);
      if (!asset) {
        return errorResponse({
          method,
          pathname,
          routeId: route.id,
          status: 404,
          code: 'WATER_ASSET_NOT_FOUND',
          message:
            'texture file is not in the canonical 38-PNG runtime whitelist',
        });
      }
      return resolveFileRoute({
        route,
        identifier: classification.identifier,
        asset,
        method,
        pathname,
        loaders: resolvedLoaders,
        readFile,
        blockers: asset.blockers ?? resolvedCatalog.runtime.blockers,
        runtimeVisible: asset.runtimeVisible === true,
      });
    }
    return errorResponse({
      method,
      pathname,
      routeId: null,
      status: 404,
      code: 'WATER_ROUTE_NOT_FOUND',
      message: 'water asset route does not exist',
      handled: inWaterNamespace,
    });
  }

  return Object.freeze({
    schema: WATER_RUNTIME_ASSETS_SCHEMA,
    catalog: resolvedCatalog,
    routes: WATER_RUNTIME_ROUTES,
    handleRequest,
  });
}

export function resolveWaterRuntimeRequest(
  request,
  adapterOrOptions = {},
) {
  const adapter = typeof adapterOrOptions?.handleRequest === 'function'
    ? adapterOrOptions
    : createWaterRuntimeAssetsAdapter(adapterOrOptions);
  return adapter.handleRequest(request);
}
