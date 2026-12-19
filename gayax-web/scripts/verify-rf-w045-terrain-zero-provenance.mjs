#!/usr/bin/env node

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  RF_W045_ASSERTION_NAMES,
  RF_W045_AUTHORITATIVE_ZERO_ZONE_IDS,
  RF_W045_CLASSIFICATIONS,
  RF_W045_CONTRACT_SCHEMA,
  RF_W045_FALLBACK_ZERO_ZONE_IDS,
  RF_W045_GENERATED_AT,
  RF_W045_ISSUE,
  RF_W045_ISSUE_NUMBER,
  RF_W045_RESIDUAL_SPECS,
  RF_W045_ROUND,
  RF_W045_SCOPE,
  RF_W045_WORK_ITEM,
  TerrainGroundProvenanceError,
  assertRfW045ContractInvariants,
  assertRfW045ResidualRegisterInvariants,
  assertTerrainGroundProvenance,
  canonicalJson,
  canUseGroundAsAuthoritativeSupport,
  canonicalize,
  createRfW045ResidualRegister,
  isAuthoritativeTerrainZero,
  normalizeTerrainSupportProvenance,
} from '../public/rf-w045-terrain-zero-provenance-contract.js';
import {
  resolveBaseOnlyCode2Support,
} from '../public/predicted-movement.js';
import {
  JUMP_PHYSICS_DEFAULTS,
  resolveBaseOnlySupportState,
} from '../src/jump-physics.js';
import {
  getTerrain,
} from '../src/terrain.js';
import {
  getTerrainHeightSampler,
  resolveTerrainBaseOnlyCode2SupportState,
} from '../src/terrain-height.js';

export const RF_W045_VERIFIER_SCHEMA =
  'gayax-rf-w045-terrain-zero-provenance-verifier-v1';
export const RF_W045_MANIFEST_SCHEMA =
  'gayax-rf-w045-terrain-zero-provenance-manifest-v1';
export const RF_W045_CONSUMER_AUDIT_SCHEMA =
  'gayax-rf-w045-terrain-consumer-audit-v1';
export const RF_W045_OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/rf-w045-terrain-zero-provenance';
export const RF_W045_VERIFIER_ARTIFACT_NAMES = Object.freeze([
  'consumer-audit.json',
  'contract.json',
  'manifest.json',
  'report.md',
  'residual-register.json',
]);
export const RF_W045_CONTENT_ARTIFACT_NAMES = Object.freeze([
  'consumer-audit.json',
  'contract.json',
  'report.md',
  'residual-register.json',
]);

const scriptPath = fileURLToPath(import.meta.url);
const scriptDirectory = path.dirname(scriptPath);
const webRoot = path.resolve(scriptDirectory, '..');
const repoRoot = path.resolve(webRoot, '..');

export const RF_W045_OUTPUT_DIRECTORY = path.join(
  webRoot,
  'output',
  'rf-w045-terrain-zero-provenance',
);

const EVIDENCE_INPUTS = Object.freeze([
  Object.freeze({
    id: 'w038Matrix',
    path: 'gayax-web/output/rf-w038-base-only-code2-authority/matrix.json',
  }),
  Object.freeze({
    id: 'w041Alignment',
    path:
      'gayax-web/output/rf-w041-map-evidence-alignment/alignment-contract.json',
  }),
  Object.freeze({
    id: 'w041Residuals',
    path:
      'gayax-web/output/rf-w041-map-evidence-alignment/residual-register.json',
  }),
]);

const CONSUMER_SOURCES = Object.freeze({
  terrainHeight: 'gayax-web/src/terrain-height.js',
  predictedMovement: 'gayax-web/public/predicted-movement.js',
  realtime: 'gayax-web/src/realtime.js',
  gameApp: 'gayax-web/public/game-app.js',
  jumpPhysics: 'gayax-web/src/jump-physics.js',
  jumpPrediction: 'gayax-web/public/jump-prediction.js',
});

const CONSUMER_SPECS = Object.freeze([
  Object.freeze({
    id: 'terrain-height-code2-gate',
    sourceKey: 'terrainHeight',
    role: 'producer',
    status: 'provenance-preserving',
    requiredMarkers: Object.freeze({
      function:
        'export function resolveTerrainBaseOnlyCode2SupportState',
      terrainAvailable:
        'terrainAvailable: resolved.terrainAvailable === true',
      baseHeight: 'baseHeight: resolved.baseHeightWorld',
      fallbackGround: 'fallbackGround: fallbackGround ?? 0',
    }),
    openResidualIds: Object.freeze([]),
  }),
  Object.freeze({
    id: 'predicted-movement-base-only-gate',
    sourceKey: 'predictedMovement',
    role: 'producer',
    status: 'provenance-preserving',
    requiredMarkers: Object.freeze({
      function: 'export function applyBaseOnlyCode2SupportGate',
      terrainAvailable: 'terrainAvailable: terrainAvailable === true',
      appliedBaseHeightWorld: 'appliedBaseHeightWorld: usedCode2',
      fallbackGround:
        'fallbackGround: optionalFiniteNumber(fallbackGround)',
      blocker: 'blocker',
    }),
    openResidualIds: Object.freeze([]),
  }),
  Object.freeze({
    id: 'realtime-public-terrain-support',
    sourceKey: 'realtime',
    role: 'transport',
    status: 'provenance-preserving',
    requiredMarkers: Object.freeze({
      function: 'function publicTerrainSupport',
      terrainAvailable: 'terrainAvailable:',
      appliedBaseHeightWorld: 'appliedBaseHeightWorld: finiteOrNull(',
      fallbackGround: 'fallbackGround: finiteOrNull(',
      publicAttachment:
        'terrainSupport: publicTerrainSupport(entity.terrainSupport)',
    }),
    openResidualIds: Object.freeze([]),
  }),
  Object.freeze({
    id: 'game-app-compact-terrain-support',
    sourceKey: 'gameApp',
    role: 'consumer-adapter',
    status: 'provenance-preserving',
    requiredMarkers: Object.freeze({
      function: 'function compactTerrainSupport',
      terrainAvailable: 'terrainAvailable: support.terrainAvailable === true',
      appliedBaseHeightWorld: 'appliedBaseHeightWorld: finiteNumberOrNull(',
      fallbackGround:
        'fallbackGround: finiteNumberOrNull(support.fallbackGround)',
      publicAttachment: 'terrainSupport: compactTerrainSupport(',
    }),
    openResidualIds: Object.freeze([]),
  }),
  Object.freeze({
    id: 'jump-physics-support-adapter',
    sourceKey: 'jumpPhysics',
    role: 'consumer',
    status: 'provenance-incomplete-top-level',
    requiredMarkers: Object.freeze({
      function: 'export function resolveBaseOnlySupportState',
      ground:
        'ground: support.usedCode2 ? support.baseHeightWorld : resolvedBaseGround',
      blocker: 'blocker: support.blocker',
    }),
    riskWindow: Object.freeze({
      start: 'source: BASE_ONLY_SUPPORT_STATE_SOURCE',
      end: 'function stepJumpResult',
      forbidden: Object.freeze([
        'terrainAvailable:',
        'appliedBaseHeightWorld:',
        'fallbackGround:',
      ]),
    }),
    openResidualIds: Object.freeze(['RF-W045-R01']),
  }),
  Object.freeze({
    id: 'game-app-jump-ground-bypass',
    sourceKey: 'gameApp',
    role: 'consumer',
    status: 'numeric-only-bypass',
    requiredMarkers: Object.freeze({
      function: 'function jumpGroundForActor',
      sample: 'const sampled = terrainHeightForActor(actor, position);',
      fallback: 'state.jumpRules?.terrainFallback',
    }),
    riskWindow: Object.freeze({
      start: 'function jumpGroundForActor',
      end: 'function syncSelfJumpRenderState',
      forbidden: Object.freeze([
        'terrainAvailable',
        'blocker',
        'appliedBaseHeightWorld',
      ]),
    }),
    openResidualIds: Object.freeze(['RF-W045-R01']),
  }),
  Object.freeze({
    id: 'jump-prediction-ground-fallback',
    sourceKey: 'jumpPrediction',
    role: 'consumer',
    status: 'numeric-only-fallback',
    requiredMarkers: Object.freeze({
      collapse:
        'const ground = sampledGround ?? knownGround ?? state.rules.terrainFallback;',
    }),
    riskWindow: Object.freeze({
      start: 'const knownGround = optionalNumber(state.lastGroundZ);',
      end: 'state.lastGroundZ = ground;',
      forbidden: Object.freeze([
        'terrainAvailable',
        'blocker',
        'appliedBaseHeightWorld',
      ]),
    }),
    openResidualIds: Object.freeze(['RF-W045-R01']),
  }),
]);

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function countLines(buffer) {
  if (buffer.length === 0) return 0;
  let lines = 1;
  for (const byte of buffer) {
    if (byte === 0x0a) lines += 1;
  }
  return buffer[buffer.length - 1] === 0x0a ? lines - 1 : lines;
}

function normalizeRelative(filePath) {
  return filePath.replaceAll('\\', '/');
}

function prettyJson(value) {
  return `${JSON.stringify(canonicalize(value), null, 2)}\n`;
}

function artifactIdentity(name, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: name,
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function fileIdentity(relativePath) {
  const buffer = fs.readFileSync(path.join(repoRoot, relativePath));
  const text = buffer.toString('utf8');
  return {
    id: relativePath,
    path: normalizeRelative(relativePath),
    bytes: buffer.length,
    lines: text.includes('\u0000') ? null : countLines(buffer),
    sha256: sha256(buffer),
  };
}

function readJson(relativePath) {
  return JSON.parse(
    fs.readFileSync(path.join(repoRoot, relativePath), 'utf8'),
  );
}

function mismatch(code, details = {}) {
  return { code, ...details };
}

function inspectEvidenceBoundary() {
  const w038 = readJson(EVIDENCE_INPUTS[0].path);
  const w041 = readJson(EVIDENCE_INPUTS[1].path);
  const w041Residuals = readJson(EVIDENCE_INPUTS[2].path);
  const w038Entries = new Map(
    w038.entries.map((entry) => [String(entry.zoneId), entry]),
  );

  for (const zoneId of RF_W045_FALLBACK_ZERO_ZONE_IDS) {
    const entry = w038Entries.get(zoneId);
    if (
      !entry
      || entry.server.terrainAvailable !== false
      || entry.server.ground !== 0
      || entry.server.returnCode !== null
      || entry.server.usedCode2 !== false
      || entry.server.appliedBaseHeightWorld !== null
      || entry.server.blocker?.code !== 'terrain-unavailable'
    ) {
      throw new Error(`RF-W038 matrix fallback boundary mismatch: ${zoneId}`);
    }
  }
  for (const zoneId of RF_W045_AUTHORITATIVE_ZERO_ZONE_IDS) {
    const entry = w038Entries.get(zoneId);
    if (
      !entry
      || entry.server.terrainAvailable !== true
      || entry.server.ground !== 0
      || entry.server.returnCode !== 2
      || entry.server.usedCode2 !== true
      || entry.server.appliedBaseHeightWorld !== 0
      || entry.server.blocker !== null
    ) {
      throw new Error(`RF-W038 matrix authoritative zero mismatch: ${zoneId}`);
    }
  }
  if (
    canonicalJson(w041.terrainAlignment.missingFallbackZeroZoneIds)
      !== canonicalJson(RF_W045_FALLBACK_ZERO_ZONE_IDS)
    || canonicalJson(w041.terrainAlignment.authoritativeZeroZoneIds)
      !== canonicalJson(RF_W045_AUTHORITATIVE_ZERO_ZONE_IDS)
    || w041.terrainAlignment.e147HeightOnlyRecoveryPromoted !== false
  ) {
    throw new Error('RF-W041 terrain zero evidence boundary drifted');
  }
  const r04 = w041Residuals.residuals.find(
    (entry) => entry.id === 'RF-W041-R04',
  );
  if (!r04 || r04.status !== 'open') {
    throw new Error('RF-W041-R04 must remain open in W045 evidence boundary');
  }
  return {
    inputs: EVIDENCE_INPUTS.map((entry) => fileIdentity(entry.path)),
    fallbackZeroZoneIds: [...RF_W045_FALLBACK_ZERO_ZONE_IDS],
    authoritativeZeroZoneIds: [...RF_W045_AUTHORITATIVE_ZERO_ZONE_IDS],
    heightOnlyRecoveryPromoted: false,
    sourceResidual: {
      id: r04.id,
      status: r04.status,
      closureRequirement: r04.closureRequirement,
    },
    missingTerrainFailClosed: {
      terrainAvailable: false,
      ground: 0,
      fallbackGround: 0,
      returnCode: null,
      usedCode2: false,
      appliedToMovement: false,
      appliedBaseHeightWorld: null,
      blockerCode: 'terrain-unavailable',
    },
    authoritativeTerrainZero: {
      zoneId: '410',
      terrainAvailable: true,
      ground: 0,
      returnCode: 2,
      usedCode2: true,
      appliedToMovement: true,
      appliedBaseHeightWorld: 0,
      blocker: null,
    },
    zeroProvenanceRule:
      'ground=0 只有在 terrainAvailable=true、returnCode=2、usedCode2=true 且 appliedBaseHeightWorld=0 时才是权威零；terrain-unavailable 必须保留 blocker 与 appliedBaseHeightWorld=null。',
  };
}

function missingServerSupport(zoneId, fallbackGround = 0) {
  return resolveTerrainBaseOnlyCode2SupportState({
    terrain: null,
    zoneId,
    xClient: 100,
    yClient: 200,
    zClient: 0,
    radius: 180,
    mode: 1,
    fallbackGround,
  });
}

function missingClientSupport(fallbackGround = 0) {
  return resolveBaseOnlyCode2Support({
    terrain: null,
    terrainAvailable: false,
    x: 5,
    y: 10,
    z: 0,
    baseHeight: null,
    fallbackGround,
  });
}

function presentServerSupport(zoneId, x, y, z, fallbackGround = 999) {
  return resolveTerrainBaseOnlyCode2SupportState({
    terrain: getTerrain(zoneId),
    zoneId,
    xClient: x * 20,
    yClient: y * 20,
    zClient: z * 20,
    radius: 180,
    mode: 1,
    fallbackGround,
  });
}

function presentClientSupport(zoneId, x, y, z, fallbackGround = 999) {
  const terrain = getTerrain(zoneId);
  const baseHeight = getTerrainHeightSampler(terrain).elevation(x, y);
  return {
    baseHeight,
    support: resolveBaseOnlyCode2Support({
      terrain,
      terrainAvailable: true,
      x,
      y,
      z,
      baseHeight,
      radiusClient: 180,
      mode: 1,
      fallbackGround,
    }),
  };
}

function normalizedFixture({
  fixtureId,
  zoneId,
  channel,
  role,
  support,
}) {
  return normalizeTerrainSupportProvenance(support, {
    fixtureId,
    zoneId,
    channel,
    role,
  });
}

function stripChannelMetadata(record) {
  const comparable = { ...record };
  delete comparable.fixtureId;
  delete comparable.channel;
  return comparable;
}

function parityEntry(id, serverFixture, clientFixture) {
  const parity = canonicalJson(stripChannelMetadata(serverFixture))
    === canonicalJson(stripChannelMetadata(clientFixture));
  return {
    id,
    serverFixtureId: serverFixture.fixtureId,
    clientFixtureId: clientFixture.fixtureId,
    parity,
    classification: serverFixture.classification,
    ground: serverFixture.ground,
  };
}

function createFixtureCollection() {
  const fixtures = [];
  const serverClientParity = [];
  const add = (fixture) => {
    fixtures.push(fixture);
    return fixture;
  };

  for (const zoneId of RF_W045_FALLBACK_ZERO_ZONE_IDS) {
    const server = add(normalizedFixture({
      fixtureId: `${zoneId}-missing-server`,
      zoneId,
      channel: 'server',
      role: 'missing-terrain',
      support: missingServerSupport(zoneId, 0),
    }));
    const client = add(normalizedFixture({
      fixtureId: `${zoneId}-missing-client`,
      zoneId,
      channel: 'client',
      role: 'missing-terrain',
      support: missingClientSupport(0),
    }));
    serverClientParity.push(
      parityEntry(`${zoneId}-missing`, server, client),
    );
  }

  for (const fallbackGround of [0, 999]) {
    const suffix = fallbackGround === 0 ? 'fallback0' : 'fallback999';
    const server = add(normalizedFixture({
      fixtureId: `410-authoritative-zero-${suffix}-server`,
      zoneId: '410',
      channel: 'server',
      role: 'authoritative-zero',
      support: presentServerSupport(
        '410',
        2500,
        2500,
        0,
        fallbackGround,
      ),
    }));
    const clientPair = presentClientSupport(
      '410',
      2500,
      2500,
      0,
      fallbackGround,
    );
    if (clientPair.baseHeight !== 0) {
      throw new Error('Zone 410 fixture base height must be authoritative zero');
    }
    const client = add(normalizedFixture({
      fixtureId: `410-authoritative-zero-${suffix}-client`,
      zoneId: '410',
      channel: 'client',
      role: 'authoritative-zero',
      support: clientPair.support,
    }));
    serverClientParity.push(
      parityEntry(`410-authoritative-zero-${suffix}`, server, client),
    );
  }

  const authoritativeServer = add(normalizedFixture({
    fixtureId: '199-authoritative-height-server',
    zoneId: '199',
    channel: 'server',
    role: 'authoritative-height',
    support: presentServerSupport(
      '199',
      7655,
      15000,
      47.4279999999997,
      999,
    ),
  }));
  const authoritativeClientPair = presentClientSupport(
    '199',
    7655,
    15000,
    47.4279999999997,
    999,
  );
  const authoritativeClient = add(normalizedFixture({
    fixtureId: '199-authoritative-height-client',
    zoneId: '199',
    channel: 'client',
    role: 'authoritative-height',
    support: authoritativeClientPair.support,
  }));
  serverClientParity.push(
    parityEntry(
      '199-authoritative-height',
      authoritativeServer,
      authoritativeClient,
    ),
  );

  add(normalizedFixture({
    fixtureId: '199-non-authoritative-fallback-zero-server',
    zoneId: '199',
    channel: 'server',
    role: 'non-authoritative-fallback-zero',
    support: presentServerSupport('199', 7655, 15000, 1000, 0),
  }));
  add(normalizedFixture({
    fixtureId: '120-missing-fallback-nonzero-server',
    zoneId: '120',
    channel: 'server',
    role: 'missing-fallback-nonzero',
    support: missingServerSupport('120', 12),
  }));

  return { fixtures, serverClientParity };
}

function validateFixtureExpectations(fixtures) {
  const byId = new Map(fixtures.map((fixture) => [fixture.fixtureId, fixture]));
  for (const zoneId of RF_W045_FALLBACK_ZERO_ZONE_IDS) {
    for (const channel of ['server', 'client']) {
      const fixture = byId.get(`${zoneId}-missing-${channel}`);
      if (
        !fixture
        || fixture.classification
          !== RF_W045_CLASSIFICATIONS.MISSING_FALLBACK_ZERO
        || fixture.terrainAvailable !== false
        || fixture.ground !== 0
        || fixture.appliedBaseHeightWorld !== null
        || fixture.blocker?.code !== 'terrain-unavailable'
        || fixture.authoritativeGround !== false
      ) {
        throw new Error(
          `RF-W045 missing fallback expectation failed: ${zoneId}-${channel}`,
        );
      }
    }
  }
  for (const fallbackGround of [0, 999]) {
    const suffix = fallbackGround === 0 ? 'fallback0' : 'fallback999';
    for (const channel of ['server', 'client']) {
      const fixture = byId.get(
        `410-authoritative-zero-${suffix}-${channel}`,
      );
      if (
        !fixture
        || fixture.classification
          !== RF_W045_CLASSIFICATIONS.AUTHORITATIVE_ZERO
        || fixture.terrainAvailable !== true
        || fixture.returnCode !== 2
        || fixture.usedCode2 !== true
        || fixture.appliedBaseHeightWorld !== 0
        || fixture.fallbackGround !== fallbackGround
        || fixture.blocker !== null
        || fixture.authoritativeGround !== true
      ) {
        throw new Error(
          `RF-W045 authoritative zero expectation failed: 410-${suffix}-${channel}`,
        );
      }
    }
  }
  const authoritative = byId.get('199-authoritative-height-server');
  if (
    !authoritative
    || authoritative.classification
      !== RF_W045_CLASSIFICATIONS.AUTHORITATIVE_HEIGHT
    || authoritative.authoritativeGround !== true
    || Math.abs(authoritative.ground - 47.4279999999997) > 1e-9
  ) {
    throw new Error('RF-W045 authoritative height expectation failed');
  }
  const nonAuthoritative = byId.get(
    '199-non-authoritative-fallback-zero-server',
  );
  if (
    !nonAuthoritative
    || nonAuthoritative.classification
      !== RF_W045_CLASSIFICATIONS.NON_AUTHORITATIVE_FALLBACK_ZERO
    || nonAuthoritative.authoritativeGround !== false
    || nonAuthoritative.returnCode !== 0
    || nonAuthoritative.blocker?.code !== 'return-code-not-2'
  ) {
    throw new Error('RF-W045 non-authoritative zero expectation failed');
  }
  const missingNonzero = byId.get('120-missing-fallback-nonzero-server');
  if (
    !missingNonzero
    || missingNonzero.classification
      !== RF_W045_CLASSIFICATIONS.MISSING_FALLBACK
    || missingNonzero.zeroValue !== false
    || missingNonzero.zeroClassification !== null
    || missingNonzero.ground !== 12
    || missingNonzero.authoritativeGround !== false
  ) {
    throw new Error('RF-W045 missing fallback nonzero expectation failed');
  }
  return true;
}

function captureError(fn) {
  try {
    fn();
    return null;
  } catch (error) {
    return {
      code:
        error instanceof TerrainGroundProvenanceError
        || typeof error?.code === 'string'
          ? error.code
          : null,
      message: error?.message ?? String(error),
      missingFields: Array.isArray(error?.details?.missingFields)
        ? error.details.missingFields
        : null,
    };
  }
}

function createJumpOutputWitness() {
  const missing = resolveBaseOnlySupportState(
    null,
    10,
    20,
    30,
    JUMP_PHYSICS_DEFAULTS,
  );
  const authoritative = resolveBaseOnlySupportState(
    getTerrain('410'),
    2500,
    2500,
    0,
    JUMP_PHYSICS_DEFAULTS,
  );
  const required = [
    'terrainAvailable',
    'baseHeightWorld',
    'appliedBaseHeightWorld',
    'fallbackGround',
  ];
  const missingTopLevel = required.filter(
    (field) => !Object.prototype.hasOwnProperty.call(missing, field),
  );
  const authoritativeTopLevel = required.filter(
    (field) => !Object.prototype.hasOwnProperty.call(authoritative, field),
  );
  const missingError = captureError(() => (
    normalizeTerrainSupportProvenance(missing, {
      fixtureId: 'jump-missing-witness',
      zoneId: '120',
      channel: 'jump',
    })
  ));
  return {
    source: 'gayax-web/src/jump-physics.js',
    functionName: 'resolveBaseOnlySupportState',
    missingTopLevelFields: missingTopLevel,
    authoritativeTopLevelFields: authoritativeTopLevel,
    missingWitnessGround: missing.ground,
    authoritativeWitnessGround: authoritative.ground,
    missingWitnessBlocker: missing.blocker?.code ?? null,
    strictContractError: missingError,
  };
}

function createGateEvidence(fixtures) {
  const authoritative = fixtures.find(
    (fixture) => fixture.fixtureId === '410-authoritative-zero-fallback0-server',
  );
  const fallback = fixtures.find(
    (fixture) => fixture.fixtureId === '120-missing-server',
  );
  const forgedSupport = structuredClone(missingServerSupport('120', 0));
  forgedSupport.usedCode2 = true;
  forgedSupport.appliedToMovement = true;
  const forgedRecord = {
    ...authoritative,
    classification:
      RF_W045_CLASSIFICATIONS.MISSING_FALLBACK_ZERO,
  };
  const barePayloadError = captureError(() => (
    normalizeTerrainSupportProvenance({ ground: 0 })
  ));
  const contradictionError = captureError(() => (
    normalizeTerrainSupportProvenance(forgedSupport)
  ));
  const tamperError = captureError(() => (
    assertTerrainGroundProvenance(forgedRecord)
  ));
  const gateError = captureError(() => (
    canUseGroundAsAuthoritativeSupport({ ground: 0 })
  ));
  return {
    bareGroundZero: {
      rejected: barePayloadError?.code === 'terrain-provenance-missing-fields',
      error: barePayloadError,
    },
    contradictoryFlags: {
      rejected: contradictionError?.code === 'terrain-provenance-contradiction',
      error: contradictionError,
    },
    tamperedRecord: {
      rejected: tamperError?.code === 'terrain-provenance-record-mismatch',
      error: tamperError,
    },
    authoritativeGroundGate: {
      canonicalAuthoritativeAccepted:
        canUseGroundAsAuthoritativeSupport(authoritative) === true,
      canonicalFallbackRejected:
        canUseGroundAsAuthoritativeSupport(fallback) === false,
      bareGroundZeroRejected:
        gateError?.code === 'terrain-provenance-invalid-record',
      authoritativeZero:
        isAuthoritativeTerrainZero(authoritative) === true,
      fallbackZero:
        isAuthoritativeTerrainZero(fallback) === false,
      error: gateError,
    },
  };
}

function markerEvidence(sourceText, marker) {
  const lines = sourceText.split(/\r?\n/);
  const index = lines.findIndex((line) => line.includes(marker));
  return {
    marker,
    present: index >= 0,
    line: index >= 0 ? index + 1 : null,
  };
}

function riskWindowEvidence(sourceText, windowSpec) {
  const start = sourceText.indexOf(windowSpec.start);
  const end = start >= 0
    ? sourceText.indexOf(windowSpec.end, start + windowSpec.start.length)
    : -1;
  if (start < 0 || end < 0 || end <= start) {
    return {
      start: windowSpec.start,
      end: windowSpec.end,
      startFound: start >= 0,
      endFound: end >= 0,
      forbiddenExpectedAbsent: [...windowSpec.forbidden],
      forbiddenFound: [],
      valid: false,
    };
  }
  const block = sourceText.slice(start, end);
  const forbiddenFound = windowSpec.forbidden.filter(
    (marker) => block.includes(marker),
  );
  return {
    start: windowSpec.start,
    end: windowSpec.end,
    startFound: true,
    endFound: true,
    forbiddenExpectedAbsent: [...windowSpec.forbidden],
    forbiddenFound,
    valid: forbiddenFound.length === 0,
  };
}

function inspectConsumerAudit() {
  const sourceBuffers = new Map();
  for (const relativePath of Object.values(CONSUMER_SOURCES)) {
    sourceBuffers.set(
      relativePath,
      fs.readFileSync(path.join(repoRoot, relativePath)),
    );
  }
  const sources = [...sourceBuffers.entries()]
    .map(([relativePath, buffer]) => ({
      id: relativePath,
      path: normalizeRelative(relativePath),
      bytes: buffer.length,
      lines: countLines(buffer),
      sha256: sha256(buffer),
    }))
    .sort((left, right) => left.path.localeCompare(right.path));
  const consumers = CONSUMER_SPECS.map((spec) => {
    const relativePath = CONSUMER_SOURCES[spec.sourceKey];
    const buffer = sourceBuffers.get(relativePath);
    const sourceText = buffer.toString('utf8');
    const markers = Object.fromEntries(
      Object.entries(spec.requiredMarkers).map(([key, marker]) => [
        key,
        markerEvidence(sourceText, marker),
      ]),
    );
    const markersPresent = Object.values(markers).every(
      (entry) => entry.present,
    );
    const window = spec.riskWindow
      ? riskWindowEvidence(sourceText, spec.riskWindow)
      : null;
    const windowValid = window === null || window.valid === true;
    if (!markersPresent || !windowValid) {
      throw new Error(`RF-W045 consumer audit marker drift: ${spec.id}`);
    }
    return {
      id: spec.id,
      sourcePath: normalizeRelative(relativePath),
      sourceBytes: buffer.length,
      sourceSha256: sha256(buffer),
      role: spec.role,
      status: spec.status,
      evidenceLevel: 'static-source-audit',
      markers,
      riskWindow: window,
      openResidualIds: [...spec.openResidualIds],
      auditPassed: true,
    };
  });
  const provenancePreservingCount = consumers.filter(
    (entry) => entry.status === 'provenance-preserving',
  ).length;
  const openRiskCount = consumers.length - provenancePreservingCount;
  const openResidualIds = [...new Set(
    consumers.flatMap((entry) => entry.openResidualIds),
  )].sort();
  if (
    provenancePreservingCount !== 4
    || openRiskCount !== 3
    || canonicalJson(openResidualIds) !== canonicalJson(['RF-W045-R01'])
  ) {
    throw new Error('RF-W045 consumer audit summary drift');
  }
  return {
    schema: RF_W045_CONSUMER_AUDIT_SCHEMA,
    workItem: RF_W045_WORK_ITEM,
    generatedAt: RF_W045_GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    status: 'source-audit-complete-consumer-migration-open',
    sources,
    consumers,
    summary: {
      consumerCount: consumers.length,
      provenancePreservingCount,
      openRiskCount,
      openResidualIds,
      runtimeWiringApplied: false,
    },
  };
}

function createContract({
  evidenceBoundary,
  fixtures,
  serverClientParity,
  jumpWitness,
  gates,
}) {
  const classificationCounts = {};
  for (const fixture of fixtures) {
    classificationCounts[fixture.classification] =
      (classificationCounts[fixture.classification] ?? 0) + 1;
  }
  const zeroClassificationCounts = {};
  for (const fixture of fixtures) {
    if (fixture.zeroClassification) {
      zeroClassificationCounts[fixture.zeroClassification] =
        (zeroClassificationCounts[fixture.zeroClassification] ?? 0) + 1;
    }
  }
  return {
    schema: RF_W045_CONTRACT_SCHEMA,
    workItem: RF_W045_WORK_ITEM,
    issue: RF_W045_ISSUE,
    issueNumber: RF_W045_ISSUE_NUMBER,
    round: RF_W045_ROUND,
    generatedAt: RF_W045_GENERATED_AT,
    status: 'static-contract-and-consumer-audit-verified-runtime-open',
    staticOnly: true,
    runtimeClaim: false,
    scope: [...RF_W045_SCOPE],
    assertionNames: [...RF_W045_ASSERTION_NAMES],
    evidenceBoundary,
    fixtures,
    fixtureSummary: {
      total: fixtures.length,
      zeroFixtureCount: fixtures.filter((fixture) => fixture.zeroValue).length,
      classificationCounts,
      zeroClassificationCounts,
      expectedVerified: true,
    },
    serverClientParity,
    jumpConsumerWitness: jumpWitness,
    gates,
  };
}

function renderReport(contract, consumerAudit, residualRegister) {
  const fixtureRows = Object.entries(
    contract.fixtureSummary.classificationCounts,
  )
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([classification, count]) => `| \`${classification}\` | ${count} |`)
    .join('\n');
  const consumerRows = consumerAudit.consumers
    .map((entry) => (
      `| \`${entry.id}\` | \`${entry.sourcePath}\` | \`${entry.status}\` | ${entry.openResidualIds.join(', ') || '—'} |`
    ))
    .join('\n');
  const residualRows = residualRegister.residuals
    .map((entry) => (
      `| \`${entry.id}\` | \`${entry.area}\` | \`${entry.status}\` | \`${entry.boundary}\` | ${entry.nextStep} |`
    ))
    .join('\n');
  const gate = contract.gates;
  return `---
title: RF-W045 地形零值来源与权威一致性 QA 合同
date: ${RF_W045_GENERATED_AT.slice(0, 10)}
status: active
workItem: ${RF_W045_WORK_ITEM}
round: ${RF_W045_ROUND}
staticOnly: true
runtimeClaim: false
---

# RF-W045 地形零值来源与权威一致性 QA 合同

> [!summary]
> 本切片用真实 W038 支撑函数与 W041 证据边界建立 fail-closed 的来源契约，区分 120/220/320/520 的失败回退零与 Zone 410 的 code 2 权威零。它是静态/离线 QA 合同，不是运行态 1:1 宣告。

## 原版与证据边界

- W038 真实支撑输出：\`terrain-unavailable\` 保留 \`blocker\`、\`terrainAvailable=false\`、\`appliedBaseHeightWorld=null\`；Zone 410 保留 \`returnCode=2\`、\`usedCode2=true\`、\`appliedBaseHeightWorld=0\`。
- W041 继续保留 \`RF-W041-R04\` 开放：下游不得仅按数值 \`ground=0\` 合并失败回退与权威零。
- E147 的 220/320 height-only 恢复仍为 \`heightOnlyRecoveryPromoted=false\`，缺失 tinfo/Web 元数据/运行态证据时不得提升为可采样地形。
- 证据输入已钉住：W038 matrix.json、W041 alignment-contract.json、W041 residual-register.json。

## 实现要求

1. 先验证输入含有 \`terrainAvailable\`、\`ground\`、\`returnCode\`、\`usedCode2\`、\`appliedBaseHeightWorld\`、\`fallbackGround\`、\`blocker\` 等完整字段；缺字段即拒绝。
2. \`usedCode2=true\` 必须同时满足 \`terrainAvailable=true\`、\`returnCode=2\`、\`blocker=null\`，并保持 \`ground=baseHeightWorld=appliedBaseHeightWorld\`。
3. \`usedCode2=false\` 必须保留非空 \`blocker/reason\`、\`appliedBaseHeightWorld=null\`，且 \`ground=fallbackGround\`。
4. 只有完整来源记录的 \`ground\` 才可作为权威支撑；裸 \`{ ground: 0 }\`、矛盾标志、篡改分类全部失败闭合。
5. 规范化记录和序列化 JSON 必须稳定，exact-set 包含 4 份内容与 1 份自排除 manifest。

## 夹具与分类

本轮由真实函数生成 **${contract.fixtureSummary.total}** 个夹具，其中零值夹具 **${contract.fixtureSummary.zeroFixtureCount}** 个：

| 分类 | 数量 |
| --- | ---: |
${fixtureRows}

- 120/220/320/520 server/client 均为 \`missing-terrain-failure-fallback-zero\`。
- Zone 410 在 \`fallbackGround=0\` 与 \`fallbackGround=999\` 下均保持 \`authoritative-terrain-zero\`，证明分类来自来源链而非数值猜测。
- Zone 199 提供非零权威高度和非权威回退零两个对照；120 的非零 fallback 保持 \`missing-terrain-failure-fallback\`。

## 消费者审计

| 消费者 | 源码 | 状态 | 开放残余 |
| --- | --- | --- | --- |
${consumerRows}

静态审计确认基础支撑、传输与浏览器 compact adapter 保留来源；跳跃链仍有三个风险点，统一记入 \`RF-W045-R01\`，未伪称已接线。

## 失败断言

- 裸 \`{ ground: 0 }\`：\`${gate.bareGroundZero.error?.code}\`。
- 跳跃支撑顶层缺字段：\`${contract.jumpConsumerWitness.strictContractError?.code}\`，缺失字段 \`${contract.jumpConsumerWitness.missingTopLevelFields.join(', ')}\`。
- 矛盾 \`terrainAvailable/usedCode2\`：\`${gate.contradictoryFlags.error?.code}\`。
- 篡改分类：\`${gate.tamperedRecord.error?.code}\`。
- 权威使用门禁拒绝纯数值载荷：\`${gate.authoritativeGroundGate.error?.code}\`。

## 残余与回退

| 残余 | 领域 | 状态 | 边界 | 下一步 |
| --- | --- | --- | --- | --- |
${residualRows}

回退规则：任何消费者迁移都必须保留完整来源字段；若字段缺失或矛盾，退回已有 blocker/fail-closed 行为，不得把回退 0 升格为地形高度。

## 验收

- \`rg -n "RF-W045-R01" gayax-web/public/rf-w045-terrain-zero-provenance-contract.js gayax-web/output/rf-w045-terrain-zero-provenance/report.md\`
- 本切片未启动浏览器或在线服务；全部证据来自只读源码审计、既有真实 JS 函数和本地确定性夹具。
- 根 Worker 使用 \`node scripts/verify-rf-w045-terrain-zero-provenance.mjs\` 无参回读 5 文件 exact-set。
`;
}

function createContentObjects() {
  const evidenceBoundary = inspectEvidenceBoundary();
  const { fixtures, serverClientParity } = createFixtureCollection();
  validateFixtureExpectations(fixtures);
  const jumpWitness = createJumpOutputWitness();
  const gates = createGateEvidence(fixtures);
  if (
    gates.bareGroundZero.rejected !== true
    || gates.contradictoryFlags.rejected !== true
    || gates.tamperedRecord.rejected !== true
    || gates.authoritativeGroundGate.canonicalAuthoritativeAccepted !== true
    || gates.authoritativeGroundGate.canonicalFallbackRejected !== true
    || gates.authoritativeGroundGate.bareGroundZeroRejected !== true
    || gates.authoritativeGroundGate.authoritativeZero !== true
    || gates.authoritativeGroundGate.fallbackZero !== true
    || jumpWitness.strictContractError?.code
      !== 'terrain-provenance-missing-fields'
  ) {
    throw new Error(
      `RF-W045 fail-closed gates did not pass: ${canonicalJson({
        gates,
        jumpWitness: {
          missingTopLevelFields: jumpWitness.missingTopLevelFields,
          strictContractError: jumpWitness.strictContractError,
        },
      })}`,
    );
  }
  const consumerAudit = inspectConsumerAudit();
  const residualRegister = createRfW045ResidualRegister();
  assertRfW045ResidualRegisterInvariants(residualRegister);
  const contract = createContract({
    evidenceBoundary,
    fixtures,
    serverClientParity,
    jumpWitness,
    gates,
  });
  assertRfW045ContractInvariants(contract);
  const reportMarkdown = renderReport(
    contract,
    consumerAudit,
    residualRegister,
  );
  return {
    contract,
    consumerAudit,
    residualRegister,
    reportMarkdown,
  };
}

function contentBuffersFromObjects(contents) {
  return new Map([
    ['consumer-audit.json', Buffer.from(prettyJson(contents.consumerAudit))],
    ['contract.json', Buffer.from(prettyJson(contents.contract))],
    [
      'report.md',
      Buffer.from(
        contents.reportMarkdown.endsWith('\n')
          ? contents.reportMarkdown
          : `${contents.reportMarkdown}\n`,
      ),
    ],
    ['residual-register.json', Buffer.from(prettyJson(contents.residualRegister))],
  ]);
}

function manifestForContentBuffers(contentBuffers) {
  const contentNames = [...contentBuffers.keys()].sort();
  const artifacts = contentNames.map((name) => (
    artifactIdentity(name, contentBuffers.get(name))
  ));
  return {
    schema: RF_W045_MANIFEST_SCHEMA,
    workItem: RF_W045_WORK_ITEM,
    round: RF_W045_ROUND,
    generatedAt: RF_W045_GENERATED_AT,
    staticOnly: true,
    runtimeClaim: false,
    exactSet: true,
    selfExcluded: true,
    artifactNames: [...RF_W045_VERIFIER_ARTIFACT_NAMES],
    contentNames,
    artifacts,
  };
}

function buildArtifactBuffersFromBundle(bundle) {
  const contentBuffers = contentBuffersFromObjects(bundle);
  const manifest = manifestForContentBuffers(contentBuffers);
  const allBuffers = new Map(contentBuffers);
  allBuffers.set('manifest.json', Buffer.from(prettyJson(manifest)));
  return { allBuffers, manifest };
}

export function createRfW045Bundle() {
  const contents = createContentObjects();
  const contentBuffers = contentBuffersFromObjects(contents);
  const manifest = manifestForContentBuffers(contentBuffers);
  return {
    ...contents,
    manifest,
  };
}

export function verifyRfW045BundleIntegrity(bundle) {
  const mismatches = [];
  try {
    assertRfW045ContractInvariants(bundle?.contract);
  } catch (error) {
    mismatches.push(mismatch('contract-invariant-failed', {
      message: error.message,
    }));
  }
  try {
    assertRfW045ResidualRegisterInvariants(bundle?.residualRegister);
  } catch (error) {
    mismatches.push(mismatch('residual-invariant-failed', {
      message: error.message,
    }));
  }
  const expected = createRfW045Bundle();
  for (const key of [
    'contract',
    'consumerAudit',
    'residualRegister',
    'manifest',
  ]) {
    if (!isDeepStrictEqual(bundle?.[key], expected[key])) {
      mismatches.push(mismatch(`${key}-mismatch`, { key }));
    }
  }
  if (bundle?.reportMarkdown !== expected.reportMarkdown) {
    mismatches.push(mismatch('report-markdown-mismatch', {
      field: 'reportMarkdown',
    }));
  }
  return {
    ok: mismatches.length === 0,
    mismatches,
    checkedAssertions: RF_W045_ASSERTION_NAMES.length,
    staticOnly: true,
    runtimeClaim: false,
  };
}

export function verifyRfW045OutputDirectory(
  directory = RF_W045_OUTPUT_DIRECTORY,
  { bundle = createRfW045Bundle() } = {},
) {
  const mismatches = [];
  if (!fs.existsSync(directory)) {
    return {
      ok: false,
      exactSet: false,
      checkedFiles: RF_W045_VERIFIER_ARTIFACT_NAMES.length,
      mismatches: [
        mismatch('output-directory-missing', {
          artifact: null,
          directory: normalizeRelative(directory),
        }),
      ],
    };
  }
  const actualNames = fs.readdirSync(directory).sort();
  const expectedNames = [...RF_W045_VERIFIER_ARTIFACT_NAMES].sort();
  const exactSet = isDeepStrictEqual(actualNames, expectedNames);
  if (!exactSet) {
    mismatches.push(mismatch('exact-set-mismatch', {
      artifact: null,
      actual: actualNames,
      expected: expectedNames,
    }));
  }
  const integrity = verifyRfW045BundleIntegrity(bundle);
  if (!integrity.ok) {
    mismatches.push(mismatch('bundle-integrity-failed', {
      artifact: null,
      details: integrity.mismatches,
    }));
  }
  const { allBuffers, manifest } = buildArtifactBuffersFromBundle(bundle);
  for (const name of expectedNames) {
    const filePath = path.join(directory, name);
    if (!fs.existsSync(filePath)) {
      mismatches.push(mismatch('artifact-missing', { artifact: name }));
      continue;
    }
    const actual = fs.readFileSync(filePath);
    const expected = allBuffers.get(name);
    if (!expected || !actual.equals(expected)) {
      mismatches.push(mismatch('artifact-bytes-mismatch', {
        artifact: name,
        actualBytes: actual.length,
        expectedBytes: expected?.length ?? null,
        actualSha256: sha256(actual),
        expectedSha256: expected ? sha256(expected) : null,
      }));
    }
  }
  if (fs.existsSync(path.join(directory, 'manifest.json'))) {
    const actualManifest = JSON.parse(
      fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'),
    );
    if (!isDeepStrictEqual(actualManifest, manifest)) {
      mismatches.push(mismatch('manifest-content-mismatch', {
        artifact: 'manifest.json',
      }));
    }
    if (
      Array.isArray(actualManifest.artifacts)
      && actualManifest.artifacts.some(
        (entry) => entry?.path === 'manifest.json',
      )
    ) {
      mismatches.push(mismatch('manifest-self-reference', {
        artifact: 'manifest.json',
      }));
    }
  }
  return {
    ok: mismatches.length === 0,
    exactSet,
    checkedFiles: expectedNames.length,
    mismatches,
  };
}

export function writeRfW045Artifacts(
  directory = RF_W045_OUTPUT_DIRECTORY,
  { bundle = createRfW045Bundle() } = {},
) {
  if (fs.existsSync(directory)) {
    const unexpected = fs.readdirSync(directory).filter(
      (name) => !RF_W045_VERIFIER_ARTIFACT_NAMES.includes(name),
    );
    if (unexpected.length > 0) {
      throw new Error(
        `RF-W045 output directory contains unexpected entries: ${unexpected.join(', ')}`,
      );
    }
  } else {
    fs.mkdirSync(directory, { recursive: true });
  }
  const { allBuffers } = buildArtifactBuffersFromBundle(bundle);
  for (const name of RF_W045_VERIFIER_ARTIFACT_NAMES) {
    fs.writeFileSync(path.join(directory, name), allBuffers.get(name));
  }
  const readback = verifyRfW045OutputDirectory(directory, { bundle });
  if (!readback.ok) {
    throw new Error(
      `RF-W045 write readback failed: ${canonicalJson(readback.mismatches)}`,
    );
  }
  return {
    ok: true,
    files: RF_W045_VERIFIER_ARTIFACT_NAMES.map((name) => (
      artifactIdentity(name, allBuffers.get(name))
    )),
    checkedFiles: RF_W045_VERIFIER_ARTIFACT_NAMES.length,
    readback,
  };
}

export function parseRfW045VerifierArgs(argv = []) {
  let write = false;
  for (const argument of argv) {
    if (argument === '--write') {
      write = true;
      continue;
    }
    throw new Error(`Unknown RF-W045 verifier argument: ${argument}`);
  }
  return { write };
}

export function runRfW045VerifierCli(
  argv = [],
  {
    directory = RF_W045_OUTPUT_DIRECTORY,
    bundle = null,
  } = {},
) {
  const options = parseRfW045VerifierArgs(argv);
  const resolvedBundle = bundle ?? createRfW045Bundle();
  if (options.write) {
    const written = writeRfW045Artifacts(directory, {
      bundle: resolvedBundle,
    });
    return {
      ok: written.readback.ok,
      mode: 'write+readback',
      checkedFiles: written.checkedFiles,
      mismatches: written.readback.mismatches,
      files: written.files,
    };
  }
  const readback = verifyRfW045OutputDirectory(directory, {
    bundle: resolvedBundle,
  });
  return {
    ok: readback.ok,
    mode: 'readback',
    checkedFiles: readback.checkedFiles,
    mismatches: readback.mismatches,
  };
}

if (
  process.argv[1]
  && import.meta.url
    === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    const result = runRfW045VerifierCli(process.argv.slice(2));
    if (!result.ok) {
      console.error(
        `RF-W045 verifier failed: ${canonicalJson(result.mismatches)}`,
      );
      process.exitCode = 1;
    } else {
      console.log(
        `RF-W045 verifier passed: checked=${result.checkedFiles} exactSet=true assertions=${RF_W045_ASSERTION_NAMES.length}`,
      );
    }
  } catch (error) {
    console.error(error?.stack ?? error);
    process.exitCode = 1;
  }
}
