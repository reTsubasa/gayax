import {
  RF_W045_RECORD_SCHEMA,
  TerrainGroundProvenanceError,
  assertTerrainGroundProvenance,
  canUseGroundAsAuthoritativeSupport,
  isAuthoritativeTerrainZero,
  normalizeTerrainSupportProvenance,
} from './rf-w045-terrain-zero-provenance-contract.js';

export const RF_W046_WORK_ITEM = 'RF-W046';
export const RF_W046_HELPER_SCHEMA =
  'gayax-rf-w046-jump-terrain-provenance-helper-v1';

const CANONICAL_RECORD_MARKERS = Object.freeze([
  'classification',
  'zeroValue',
  'zeroClassification',
  'authoritativeGround',
  'usableAsTerrainElevation',
  'provenanceSource',
]);

function metadataFor(input, metadata = {}) {
  const source = metadata && typeof metadata === 'object' ? metadata : {};
  return {
    fixtureId: source.fixtureId ?? input?.fixtureId ?? null,
    zoneId: source.zoneId ?? input?.zoneId ?? null,
    channel: source.channel ?? input?.channel ?? null,
    role: source.role ?? input?.role ?? null,
  };
}

export function normalizeJumpGroundProvenance(input, metadata = {}) {
  return normalizeTerrainSupportProvenance(
    input,
    metadataFor(input, metadata),
  );
}

export function assertJumpGroundProvenance(record) {
  return assertTerrainGroundProvenance(record);
}

export function resolveJumpGroundValue(record) {
  assertTerrainGroundProvenance(record);
  return record.ground;
}

export function isJumpGroundAuthoritative(record) {
  return canUseGroundAsAuthoritativeSupport(record);
}

export function isAuthoritativeJumpTerrainZero(record) {
  return isAuthoritativeTerrainZero(record);
}

export function validateJumpGroundProvenance(input, metadata = {}) {
  try {
    const claimsCanonicalRecord =
      input
      && typeof input === 'object'
      && !Array.isArray(input)
      && (
        input.schema === RF_W045_RECORD_SCHEMA
        || CANONICAL_RECORD_MARKERS.some((field) => Object.hasOwn(input, field))
      );
    if (claimsCanonicalRecord) {
      assertJumpGroundProvenance(input);
      return {
        ok: true,
        record: input,
        error: null,
      };
    }
    const record = normalizeJumpGroundProvenance(input, metadata);
    assertJumpGroundProvenance(record);
    return {
      ok: true,
      record,
      error: null,
    };
  } catch (error) {
    const provenanceError =
      error instanceof TerrainGroundProvenanceError
        ? error
        : new TerrainGroundProvenanceError(
          'terrain-provenance-invalid-record',
          error?.message ?? String(error),
        );
    return {
      ok: false,
      record: null,
      error: provenanceError,
      code: provenanceError.code,
    };
  }
}

export function jumpGroundProvenanceSummary(record) {
  assertTerrainGroundProvenance(record);
  return {
    schema: record.schema,
    fixtureId: record.fixtureId,
    zoneId: record.zoneId,
    channel: record.channel,
    role: record.role,
    classification: record.classification,
    zeroValue: record.zeroValue,
    zeroClassification: record.zeroClassification,
    terrainAvailable: record.terrainAvailable,
    authoritativeGround: record.authoritativeGround,
    ground: record.ground,
    baseGround: record.baseGround,
    baseHeightWorld: record.baseHeightWorld,
    appliedBaseHeightWorld: record.appliedBaseHeightWorld,
    fallbackGround: record.fallbackGround,
    returnCode: record.returnCode,
    usedCode2: record.usedCode2,
    appliedToMovement: record.appliedToMovement,
    blocker: record.blocker,
    reason: record.reason,
    source: record.source,
    provenanceSource: record.provenanceSource,
  };
}
