import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..', '..');
export const DEFAULT_OUTPUT_DIRECTORY = path.join(
  REPO_ROOT,
  'gayax-web',
  'output',
  'reverse-e156-runtime-evidence-boundary',
);
export const REPORT_RELATIVE_PATH =
  'Gayax逆向知识库/06-分析轮次/2026-12-19-133-RR-07-RR-14-RR-16-E156-运行态SSH受阻与相机D3D门EventQST离线Replay残余矩阵.md';
const OUTPUT_DIRECTORY_RELATIVE =
  'gayax-web/output/reverse-e156-runtime-evidence-boundary';

export const OUTPUT_NAMES = Object.freeze([
  'runtime-preflight.json',
  'residual-execution-matrix.json',
  'camera-d3d-offline-replay.json',
  'door-event-offline-replay.json',
  'qst-offline-replay.json',
  'manifest.json',
]);
const NON_MANIFEST_OUTPUT_NAMES = OUTPUT_NAMES.filter(
  (name) => name !== 'manifest.json',
);

export const OUTPUT_SCHEMAS = Object.freeze({
  'runtime-preflight.json': 'gayax.e156.runtime-preflight.v1',
  'residual-execution-matrix.json':
    'gayax.e156.residual-execution-matrix.v1',
  'camera-d3d-offline-replay.json':
    'gayax.e156.camera-d3d-offline-replay.v1',
  'door-event-offline-replay.json':
    'gayax.e156.door-event-offline-replay.v1',
  'qst-offline-replay.json': 'gayax.e156.qst-offline-replay.v1',
  'manifest.json': 'gayax.e156.manifest.v1',
});

export const ROUND = Object.freeze({
  evidenceId: 'E156',
  round: 133,
  issue: 137,
  date: '2026-12-19',
  generatedAt: '2026-12-19T00:00:00.000Z',
  routeKey: 'RR-07+RR-14+RR-16',
  routeIds: ['RR-07', 'RR-14', 'RR-16'],
  status: 'blocked-runtime-offline-replay-closed',
  title:
    'E156 E112/E114 runtime evidence boundary and deterministic offline replay',
});

const SCHEMA_VERSION = 1;

export const READONLY_BOUNDARY = Object.freeze({
  staticOnly: true,
  runtimeClaim: false,
  syntheticOnly: true,
  verifierNetworkUsed: false,
  verifierSshUsed: false,
  browserUsed: false,
  guiUsed: false,
  vmUsed: false,
  serviceStarted: false,
  clientExecuted: false,
  serverExecuted: false,
  databaseMutation: false,
  compilerExecuted: false,
  qsttoolExecuted: false,
  gpuCaptureExecuted: false,
  gitWritePerformed: false,
  githubWritePerformed: false,
  productSourceModified: false,
  sharedIndexModified: false,
  externalProbePerformedBeforeVerifier: true,
  externalProbeRemoteExecution: false,
  note:
    'The verifier performs no network, SSH, VM, service, database, GUI, compiler, or GPU action. It reads frozen local inputs, evaluates deterministic pure-function replay fixtures, and writes only its dedicated six-file output set in --write mode.',
});

export const SOURCE_PINS = Object.freeze([
  {
    path: 'gayax-web/scripts/verify-e149-runtime-residuals.mjs',
    bytes: 193176,
    sha256: '5b04aa4ba94b2e41eeff45bd8080da2720a74e437f8effca48a4da3496350038',
  },
  {
    path: 'gayax-web/test/rf-e149-runtime-residuals.test.js',
    bytes: 32549,
    sha256: 'f9c652bf28d68e0517f4d4af76e2552d11d27c2eacf95674deed1da81881df08',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/camera-d3d-runtime-gates.json',
    bytes: 50411,
    sha256: 'fdff4ecb42c3244dc61b04042a1a9f10c1b8d7d02ecd9b388be81772eab6ccb3',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/consumable-matrix.json',
    bytes: 13879,
    sha256: 'addc0a6b8a97442eee72f7bbeb04ff3360d1bf70745c279ef7f368a46fb3f36e',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/door-event-runtime-gates.json',
    bytes: 55476,
    sha256: '0a429c9281be418b7065efc9c40d176f2d9049351dc54cee04b03f2e2d1ec99a',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/evidence.json',
    bytes: 314963,
    sha256: 'f351f90f4949c4fe55e401b05af642c3e991976a5e9df47696c406eb55dda516',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/manifest.json',
    bytes: 249907,
    sha256: '16c53776fe04b5ca2e2fb158a357d8f68289d1a54466d6ee9847ca74d7b2bf52',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/offline-replay-matrix.json',
    bytes: 63464,
    sha256: '2c2efb97e83451b9e7a5fb6842a683592af4fd249c623961740aa1cd8e4b4299',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/qst-compiler-db-contract.json',
    bytes: 120760,
    sha256: '41b6b9c3496197dd0dd9276baeef4d55e5906e0683d5e01381062a764edc7f13',
  },
  {
    path: 'gayax-web/output/reverse-e149-runtime-residuals/source-identity.json',
    bytes: 27182,
    sha256: '6010773be7fbac3beebfc2b5c298fabe2d47723053fede8a551050e6548e1d12',
  },
  {
    path: 'Gayax逆向知识库/06-分析轮次/2026-12-19-121-RR-07-RR-14-RR-16-E149-E112-E114运行态残余相机D3D门EventQSTDB离线回放闭环.md',
    bytes: 21949,
    sha256: '0094c0e44bf4026c370bd7c0db82b1cc2979d1437c6fa63451b4846b36db912b',
  },
  {
    path: 'gayax-web/output/reverse-e115-runtime-camera-door-quest/evidence.json',
    bytes: 47356,
    sha256: '0b1662f6411c7a329df9629171ab017331eea7acdccc6d40c9b660372ae0ecd1',
  },
  {
    path: 'gayax-web/output/reverse-e112-camera-door-linkmob/evidence.json',
    bytes: 504690,
    sha256: '49577e5730986a1a5dc345a73dfb1b2391c762734e0f4b10920494c8ecab40b1',
  },
  {
    path: 'gayax-web/output/reverse-e112-camera-door-linkmob/camera-scene-d3d-contract.json',
    bytes: 92988,
    sha256: '18ca9ae011905fb0ade6a5d975094ff8e17bcc33bf6e1742c8abeaf7c1645d4d',
  },
  {
    path: 'gayax-web/output/reverse-e112-camera-door-linkmob/door-linkmob-data-contract.json',
    bytes: 55488,
    sha256: 'f0342eddc6798b2c26261c48152853bcc05e237e31abb31a630a724c4630d7fa',
  },
]);

export class E156Error extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = 'E156Error';
    this.code = code;
  }
}

export const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');
export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const lineCount = (text) => (
  text.length === 0 ? 0 : text.endsWith('\n')
    ? text.split('\n').length - 1
    : text.split('\n').length
);

export function verifyInputPins(
  pins = SOURCE_PINS,
  { rootDirectory = REPO_ROOT, readFile = fs.readFileSync } = {},
) {
  const identities = {};
  for (const pin of pins) {
    const absolutePath = path.join(rootDirectory, pin.path);
    let buffer;
    try {
      buffer = readFile(absolutePath);
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        throw new E156Error(
          'input-missing',
          `${pin.path} is missing`,
        );
      }
      throw new E156Error(
        'input-read-failed',
        `${pin.path} could not be read: ${error?.message ?? error}`,
      );
    }
    if (!Buffer.isBuffer(buffer)) {
      buffer = Buffer.from(buffer);
    }
    if (buffer.length !== pin.bytes) {
      throw new E156Error(
        'input-size-mismatch',
        `${pin.path} expected ${pin.bytes} bytes, got ${buffer.length}`,
      );
    }
    const actualSha256 = sha256(buffer);
    if (actualSha256 !== pin.sha256) {
      throw new E156Error(
        'input-sha256-mismatch',
        `${pin.path} expected ${pin.sha256}, got ${actualSha256}`,
      );
    }
    identities[pin.path] = {
      path: pin.path,
      bytes: buffer.length,
      lines: lineCount(buffer.toString('utf8')),
      sha256: actualSha256,
    };
  }
  return identities;
}

function readJsonInputs(rootDirectory = REPO_ROOT) {
  const baseE149 = path.join(
    rootDirectory,
    'gayax-web',
    'output',
    'reverse-e149-runtime-residuals',
  );
  return {
    e149Camera: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'camera-d3d-runtime-gates.json'), 'utf8'),
    ),
    e149Consumable: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'consumable-matrix.json'), 'utf8'),
    ),
    e149Door: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'door-event-runtime-gates.json'), 'utf8'),
    ),
    e149Evidence: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'evidence.json'), 'utf8'),
    ),
    e149Manifest: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'manifest.json'), 'utf8'),
    ),
    e149Offline: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'offline-replay-matrix.json'), 'utf8'),
    ),
    e149Qst: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'qst-compiler-db-contract.json'), 'utf8'),
    ),
    e149Source: JSON.parse(
      fs.readFileSync(path.join(baseE149, 'source-identity.json'), 'utf8'),
    ),
    e115Evidence: JSON.parse(
      fs.readFileSync(
        path.join(
          rootDirectory,
          'gayax-web',
          'output',
          'reverse-e115-runtime-camera-door-quest',
          'evidence.json',
        ),
        'utf8',
      ),
    ),
    e112Evidence: JSON.parse(
      fs.readFileSync(
        path.join(
          rootDirectory,
          'gayax-web',
          'output',
          'reverse-e112-camera-door-linkmob',
          'evidence.json',
        ),
        'utf8',
      ),
    ),
    e112Camera: JSON.parse(
      fs.readFileSync(
        path.join(
          rootDirectory,
          'gayax-web',
          'output',
          'reverse-e112-camera-door-linkmob',
          'camera-scene-d3d-contract.json',
        ),
        'utf8',
      ),
    ),
    e112Door: JSON.parse(
      fs.readFileSync(
        path.join(
          rootDirectory,
          'gayax-web',
          'output',
          'reverse-e112-camera-door-linkmob',
          'door-linkmob-data-contract.json',
        ),
        'utf8',
      ),
    ),
  };
}

export function captureExpectedError(expectedErrorCode, operation) {
  try {
    operation();
  } catch (error) {
    return {
      expectedErrorCode,
      observedErrorCode: error?.code ?? null,
      failClosed: error?.code === expectedErrorCode,
    };
  }
  return {
    expectedErrorCode,
    observedErrorCode: null,
    failClosed: false,
  };
}

export function replayCameraMode({
  mode,
  nodeAccumulator = null,
  rendererPriorAccumulator = null,
}) {
  if (mode === 1) {
    return {
      mode,
      failClosed: false,
      events: [
        'clear-active-accumulator-with-null-via-0x004ae640',
        'base-traverse-0x00599e40-mode-1',
      ],
      cameraBindingRead: false,
      restoredPriorAccumulator: rendererPriorAccumulator,
    };
  }
  if (mode === 2) {
    if (nodeAccumulator === null) {
      return {
        mode,
        failClosed: true,
        errorCode: 'node-accumulator-binding-unresolved',
        events: [],
        cameraBindingRead: 'unresolved',
        restoredPriorAccumulator: null,
      };
    }
    return {
      mode,
      failClosed: false,
      events: [
        'save-renderer-active-accumulator',
        'swap-node-accumulator-into-active-slot',
        'accumulator-vcall-0x2c',
        'base-traverse-0x00599e40-mode-2',
        'accumulator-vcall-0x30',
        'restore-renderer-active-accumulator',
      ],
      cameraBindingRead: '[[camera+0x1a0]+0x08]',
      restoredPriorAccumulator: rendererPriorAccumulator,
    };
  }
  return {
    mode,
    failClosed: true,
    errorCode: 'camera-mode-unsupported',
    events: [],
    cameraBindingRead: false,
    restoredPriorAccumulator: null,
  };
}

export function evaluateCollectGate({
  alphaPropertyPresent = true,
  alphaBit0 = true,
  skipGate48 = true,
  bit13 = false,
}) {
  if (!alphaPropertyPresent) {
    return { action: 'skip', reason: 'alpha-property-null' };
  }
  if (!alphaBit0) {
    return { action: 'skip', reason: 'alpha-property-bit0-unset' };
  }
  if (skipGate48 && bit13) {
    return { action: 'skip', reason: 'bit13-skip-gate' };
  }
  return {
    action: 'collect',
    reason: 'collect-gate-passed',
    transformCopy: {
      source: 'render-object+0x220..0x22c',
      destination: 'leaf+0xc4..0xd0',
    },
  };
}

export function replaySorterOrder(records) {
  if (!Array.isArray(records)) {
    throw new E156Error('sorter-records-invalid', 'records must be an array');
  }
  return {
    staticGroupingStages: [
      'z-sort-and-overlap-group',
      'y-sort-and-overlap-group',
      'x-sort-and-overlap-group',
      'final-group-comparator',
    ],
    inputCount: records.length,
    resetCursor: records.length,
    replayOrder: [...records].reverse(),
    releaseCalled: true,
    flag34: {
      staticInitialValue: 0,
      runtimeValueKnown: false,
      runtimeWriterClosed: false,
    },
  };
}

export const D3D_NUMERIC_ORDINALS = Object.freeze([
  Object.freeze({
    raw: 0x89,
    immediatePushSites: 3,
    targetVirtualCall: true,
    namedEnumAlias: null,
  }),
  Object.freeze({
    raw: 0x91,
    immediatePushSites: 3,
    targetVirtualCall: true,
    namedEnumAlias: null,
  }),
  Object.freeze({
    raw: 0x93,
    immediatePushSites: 3,
    targetVirtualCall: true,
    namedEnumAlias: null,
  }),
  Object.freeze({
    raw: 0x94,
    immediatePushSites: 4,
    targetVirtualCall: true,
    namedEnumAlias: null,
  }),
  Object.freeze({
    raw: 0x97,
    immediatePushSites: null,
    targetVirtualCall: true,
    namedEnumAlias: null,
    shadowField: 'stateOwner+0x6a4',
    writeSites: 4,
    callSites: 4,
  }),
]);

export function mapD3dNumericOrdinal(raw) {
  const entry = D3D_NUMERIC_ORDINALS.find((item) => item.raw === raw);
  if (!entry) {
    throw new E156Error(
      'd3d-ordinal-unknown',
      `raw ordinal 0x${Number(raw).toString(16)} is not in the anchored set`,
    );
  }
  return {
    raw: entry.raw,
    rawHex: `0x${entry.raw.toString(16).padStart(2, '0')}`,
    namedEnumAlias: null,
    canonicalStateMapping: 'unresolved',
    ...(entry.shadowField ? { shadowField: entry.shadowField } : {}),
  };
}

export function evaluateRaw97Dispatch({ path: dispatchPath, statusBits = 0 }) {
  if (!['drain', 'single', 'multi'].includes(dispatchPath)) {
    throw new E156Error(
      'd3d-raw97-path-unknown',
      `unsupported raw 0x97 dispatch path: ${dispatchPath}`,
    );
  }
  const statusBitSet = (statusBits & 0x400000) !== 0;
  if (dispatchPath === 'single') {
    return {
      path: dispatchPath,
      statusBitSet,
      action: 'dispatch-write-before-later-status-gates',
      skipped: false,
    };
  }
  return {
    path: dispatchPath,
    statusBitSet,
    action: statusBitSet ? 'skip-by-status-bit-0x400000' : 'dispatch-write',
    skipped: statusBitSet,
  };
}

function requireU16(value, code, label) {
  if (!Number.isInteger(value) || value < 0 || value > 0xffff) {
    throw new E156Error(code, `${label} must be a u16 integer`);
  }
}

function u16le(value) {
  return [value & 0xff, (value >>> 8) & 0xff];
}

export function buildDoorFrame({
  callerDword,
  context,
  source,
  target,
  optionalFieldValue = null,
}) {
  if (!Number.isInteger(callerDword)) {
    throw new E156Error('door-caller-dword-invalid', 'callerDword must be an integer');
  }
  if (callerDword <= 100) {
    return {
      sent: false,
      reason: 'signed-[this+0x34]-not-gt-100',
      frameLength: 0,
    };
  }
  if (context === undefined) {
    throw new E156Error('optional-context-undefined', 'context must be explicit');
  }
  requireU16(source, 'door-source-invalid', 'source');
  requireU16(target, 'door-target-invalid', 'target');
  if (context === null) {
    return {
      sent: true,
      buildable: false,
      reason: 'frame+0x06-uninitialized-when-context-null',
      frameLength: 12,
      knownSegments: [
        { offset: 0, bytes: 'b38c' },
        { offset: 2, bytes: '0800' },
        { offset: 4, bytes: '0280' },
        {
          offset: 8,
          bytes: Buffer.from([...u16le(source), ...u16le(target)])
            .toString('hex'),
        },
      ],
      unresolvedOffsets: [{ offset: 6, width: 2 }],
    };
  }
  requireU16(
    optionalFieldValue,
    'optional-field-invalid',
    'optionalFieldValue',
  );
  const bytes = Buffer.from([
    0xb3,
    0x8c,
    0x08,
    0x00,
    0x02,
    0x80,
    ...u16le(optionalFieldValue),
    ...u16le(source),
    ...u16le(target),
  ]);
  return {
    sent: true,
    buildable: true,
    frameLength: bytes.length,
    bytesHex: bytes.toString('hex'),
    bytes: [...bytes],
    fields: {
      prefix: '0xb38c',
      length: 8,
      opcode: '0x8002',
      conditionalContext: optionalFieldValue,
      source,
      target,
    },
  };
}

export function evaluateDoorTarget({ source, targetId, target }) {
  if (!source) {
    return { action: 'return', reason: 'source-lookup-missed' };
  }
  if ((source.flags & 0x200) !== 0) {
    return { action: 'return', reason: 'source-disabled-0x200' };
  }
  if ([4, 5, 6].includes(source.status184)) {
    return { action: 'return', reason: 'source-state-guard-4-5-6' };
  }
  if (targetId === 0) {
    return { action: 'return', reason: 'no-target-requested' };
  }
  if (!target) {
    return { action: 'return', reason: 'target-lookup-missed' };
  }
  const rawTypeMasked = target.rawType & 0xfffe;
  if (rawTypeMasked === 0x08) {
    return { action: 'corpse-time', reason: 'target-type-0x08' };
  }
  if (rawTypeMasked === 0x10) {
    return {
      action: 'change-object-status-announce',
      reason: 'target-type-0x10',
      targetTypeMasked: `0x${rawTypeMasked.toString(16).padStart(2, '0')}`,
    };
  }
  return {
    action: 'return',
    reason: 'target-type-no-branch',
    targetTypeMasked: `0x${rawTypeMasked.toString(16).padStart(2, '0')}`,
  };
}

export function transitionDoorState({ category, state, timestamp = null, now }) {
  if (![0x100, 0x200].includes(state)) {
    throw new E156Error('door-state-invalid', `invalid state 0x${state.toString(16)}`);
  }
  if (!Number.isFinite(now)) {
    throw new E156Error('door-time-invalid', 'now must be finite');
  }
  if (category !== 11) {
    return {
      state,
      timestamp,
      dirty: false,
      action: 'category-not-11-no-op',
    };
  }
  if (state === 0x100) {
    return {
      state: 0x200,
      timestamp: now,
      dirty: true,
      action: 'write-0x200-and-timestamp',
    };
  }
  return {
    state: 0x100,
    timestamp,
    dirty: true,
    action: 'write-0x100',
  };
}

export function tickDoorState({ category, state, deltaSeconds }) {
  if (![0x100, 0x200].includes(state)) {
    throw new E156Error('door-state-invalid', `invalid state 0x${state.toString(16)}`);
  }
  if (!Number.isFinite(deltaSeconds)) {
    throw new E156Error('door-delta-invalid', 'deltaSeconds must be finite');
  }
  if (category !== 11 || state !== 0x200) {
    return {
      state,
      dirty: false,
      action: category !== 11 ? 'category-not-11-no-op' : 'state-not-0x200-no-op',
    };
  }
  if (deltaSeconds > 9) {
    return {
      state: 0x100,
      dirty: true,
      action: 'strict-gt-9-reset-to-0x100',
    };
  }
  return {
    state: 0x200,
    dirty: false,
    action: 'reset-not-elapsed',
  };
}

export function isAttackableCategory(category) {
  return [1, 5, 6, 10, 12].includes(category);
}

export function evaluateEventLookup({ eventId, rows }) {
  if (!Number.isInteger(eventId) || eventId < 0) {
    throw new E156Error('event-id-invalid', 'eventId must be a non-negative integer');
  }
  if (!Array.isArray(rows)) {
    throw new E156Error('event-rows-invalid', 'rows must be an array');
  }
  if (eventId > 0 && rows.length === 0) {
    throw new E156Error(
      'event-corpus-empty',
      'Event.MYD is empty and SpawnGroup EventID values are all zero',
    );
  }
  if (eventId === 0) {
    return {
      action: 'no-event-reference',
      lookupPerformed: false,
      fabricatedRow: false,
    };
  }
  return {
    action: 'row-lookup',
    lookupPerformed: true,
    fabricatedRow: false,
    row: rows.find((row) => row.EventID === eventId) ?? null,
  };
}

export function validateType4Census({
  modernRawType4,
  mappedType4,
  unresolvedType4,
  outOfBoundsType4,
}) {
  const sum = mappedType4 + unresolvedType4 + outOfBoundsType4;
  if (sum !== modernRawType4) {
    throw new E156Error(
      'type4-census-mismatch',
      `${mappedType4}+${unresolvedType4}+${outOfBoundsType4} != ${modernRawType4}`,
    );
  }
  return { modernRawType4, mappedType4, unresolvedType4, outOfBoundsType4 };
}

const QST_PREREQUISITES = Object.freeze({
  dclick: ['live dialog target and event dispatch'],
  getitem: ['player inventory counts', 'quest item catalog'],
  giveitem: ['player inventory mutation', 'item preconditions'],
  gotonpc: ['live NPC spawn position', 'strict squared-distance evaluator'],
  killnpc: ['live combat kill attribution', 'inclusive min/max victim counters'],
  levelup: ['live player level progression'],
  money: ['player money balance and mutation'],
  qna: ['live answer selection and question alias state'],
});

export function assertOfflineQstStepPolicy({
  questStepId = null,
  idProvenance = null,
  rowsToWrite = [],
  databaseMutation = false,
}) {
  if (questStepId !== null || idProvenance !== null) {
    throw new E156Error(
      'qst-real-id-forbidden',
      'real QuestStepID or provenance is unavailable without compilequest.c',
    );
  }
  if (!Array.isArray(rowsToWrite) || rowsToWrite.length > 0 || databaseMutation) {
    throw new E156Error(
      'qst-database-write-forbidden',
      'offline replay must not emit DB rows or mutate the database',
    );
  }
  return true;
}

export function assertQstCompilerAvailable(blockers) {
  if (!Array.isArray(blockers) || blockers.length === 0) {
    throw new E156Error(
      'qst-blocker-list-missing',
      'compiler blocker evidence must be explicit',
    );
  }
  throw new E156Error(
    'qst-compile-blocked',
    `compile remains blocked by ${blockers.map((entry) => entry.code).join(', ')}`,
  );
}

export function validateQstAlias(inputTypeRaw, inputTypeAlias) {
  const normalized = inputTypeRaw === 'item' ? 'giveitem' : inputTypeRaw;
  if (!Object.hasOwn(QST_PREREQUISITES, normalized)) {
    throw new E156Error(
      'qst-input-alias-unknown',
      `unsupported QST input type: ${inputTypeRaw}`,
    );
  }
  if (inputTypeAlias !== normalized) {
    throw new E156Error(
      'qst-input-alias-mismatch',
      `${inputTypeRaw} must alias to ${normalized}, got ${inputTypeAlias}`,
    );
  }
  return normalized;
}

export function validateQstStepSequence(steps) {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new E156Error('qst-steps-empty', 'quest step list must not be empty');
  }
  const ordinals = steps.map((step) => step.ordinal);
  const expected = steps.map((_, index) => index + 1);
  if (
    new Set(ordinals).size !== ordinals.length
    || ordinals.join(',') !== expected.join(',')
  ) {
    throw new E156Error(
      'qst-ordinal-sequence-invalid',
      `ordinals must be contiguous 1..N, got ${ordinals.join(',')}`,
    );
  }
  return { stepCount: steps.length, terminalOrdinal: steps.at(-1).ordinal };
}

function documentBase(schema, artifact) {
  return {
    schema,
    schemaVersion: SCHEMA_VERSION,
    artifact,
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    issue: ROUND.issue,
    date: ROUND.date,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    title: ROUND.title,
    generatedAt: ROUND.generatedAt,
    staticOnly: true,
    runtimeClaim: false,
  };
}

function buildRuntimePreflight(inputs, check, assertEqual, assertJsonEqual) {
  const approvedDiagnostic =
    'ssh: connect to host 192.168.150.128 port 22: Connection timed out';
  const sandboxDiagnostic =
    'ssh: connect to host 192.168.150.128 port 22: Permission denied';
  const approvedDiagnosticSha256 = sha256(approvedDiagnostic);
  const sandboxDiagnosticSha256 = sha256(sandboxDiagnostic);
  const historicalVmwareState = {
    recheckedThisRound: false,
    source:
      'gayax-web/output/reverse-e149-runtime-residuals/offline-replay-matrix.json',
    runningVmsFromFrozenE149: 0,
    lastObservedExecutionState:
      inputs.e149Offline.runtimeBlocker.lifecycleLog.lastObservedExecutionState,
    observedAt: '2026-12-18T01:55:42.033Z',
    note:
      'Historical E149 state only; E156 did not invoke vmrun or VMware GUI.',
  };

  const gates = [
    {
      id: 'E156-G01',
      gate: 'runtime-ssh-access',
      status: 'blocked',
      blockedCode: 'RUNTIME-SSH-TRANSPORT-TIMEOUT',
      dependsOn: [],
      requirement:
        'Read-only SSH reaches a disposable frozen client/server environment and returns exit 0 identity output.',
      observed:
        'Approved no-password probe exited 255 after 8,482 ms with Connection timed out; remote command never executed.',
    },
    {
      id: 'E156-G02',
      gate: 'client-instrumentation-and-capture',
      status: 'blocked',
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
      dependsOn: ['E156-G01'],
      requirement:
        'Instrumented original client captures camera modes, transparent leaves, D3D dispatch, door input, QST UI and frame timestamps.',
      observed: 'No client process, instrumentation session or capture exists.',
    },
    {
      id: 'E156-G03',
      gate: 'server-instrumentation-and-trace',
      status: 'blocked',
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
      dependsOn: ['E156-G01'],
      requirement:
        'Zoned runtime trace captures door caller/switch/context, spawn lookup, category-11 state and quest engine execution.',
      observed: 'No server process, packet trace or debugger session exists.',
    },
    {
      id: 'E156-G04',
      gate: 'gpu-and-pixel-capture',
      status: 'blocked',
      blockedCode: 'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
      dependsOn: ['E156-G02'],
      requirement:
        'Authoritative D3D8 mapping and GPU/display capture verify render-state effects and pixels.',
      observed: 'No GPU capture, frame dump or authoritative enum mapping exists.',
    },
    {
      id: 'E156-G05',
      gate: 'isolated-database-replica',
      status: 'blocked',
      blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
      dependsOn: ['E156-G01'],
      requirement:
        'Disposable deployed-schema MySQL replica executes read/save, slot, reward and failure-injection cases.',
      observed: 'No MySQL session or isolated deployed-schema replica exists.',
    },
    {
      id: 'E156-G06',
      gate: 'authoritative-qst-compiler',
      status: 'blocked',
      blockedCode: 'RUNTIME-QST-COMPILER-MISSING',
      dependsOn: [],
      requirement:
        'Recover compilequest.c/qsttool or an authoritative QuestStepID/table mapping.',
      observed:
        'compilequest.c, zoned/qsttool and qst_files/qsttool are absent; QuestStepID remains null.',
    },
    {
      id: 'E156-G07',
      gate: 'valid-event-and-world-corpus',
      status: 'blocked',
      blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
      dependsOn: ['E156-G05'],
      requirement:
        'Immutable valid Event, quest and world-object corpus enables non-empty replay and fallback observations.',
      observed:
        'Event.MYD has zero rows, all SpawnGroup EventIDs are zero, and no unresolved type4/join runtime fixture exists.',
    },
    {
      id: 'E156-G08',
      gate: 'web-state-and-pixel-parity',
      status: 'blocked',
      blockedCode: 'RUNTIME-WEB-PARITY-UNAVAILABLE',
      dependsOn: ['E156-G02', 'E156-G04', 'E156-G05'],
      requirement:
        'Only after original runtime evidence closes may Web adapters claim state or pixel parity.',
      observed: 'Upstream runtime and GPU evidence is unavailable.',
    },
  ];

  const document = {
    ...documentBase(OUTPUT_SCHEMAS['runtime-preflight.json'], 'runtime-preflight'),
    evidenceGrade: {
      transportObservation: 'A',
      originalRuntimeBehavior: 'D',
    },
    liveAccessAvailable: false,
    approvedTransportAttemptCount: 1,
    retryAfterTransportTimeoutCount: 0,
    remoteCommandExecuted: false,
    remoteStateObserved: false,
    target: {
      historicalHostname: 'test.gayax.com',
      historicalChain: [
        'test.gayax.com',
        'account.gayax.com',
        '192.168.150.128',
      ],
      ipv4: '192.168.150.128',
      user: 'root',
      port: 22,
    },
    sshClient: 'OpenSSH_for_Windows_9.5p1 / LibreSSL 3.8.2',
    approvedReadOnlyProbe: {
      id: 'E156-PROBE-01',
      endpoint: 'root@192.168.150.128:22',
      recordedDate: ROUND.date,
      transport: 'SSH CLI',
      options: [
        'BatchMode=yes',
        'ConnectTimeout=8',
        'ConnectionAttempts=1',
        'NumberOfPasswordPrompts=0',
        'PreferredAuthentications=publickey',
        'PubkeyAuthentication=yes',
        'IdentitiesOnly=yes',
        'StrictHostKeyChecking=no',
        'UserKnownHostsFile=NUL',
        'GlobalKnownHostsFile=NUL',
      ],
      remoteCommand: 'id -un; hostname; date -u',
      exitCode: 255,
      durationMilliseconds: 8482,
      durationMeasurement:
        'PowerShell Stopwatch around the single approved ssh invocation',
      result: 'transport-timeout',
      diagnostic: approvedDiagnostic,
      diagnosticBytes: Buffer.byteLength(approvedDiagnostic, 'utf8'),
      diagnosticSha256: approvedDiagnosticSha256,
      combinedOutput: approvedDiagnostic,
      streamsSeparated: false,
      retryPerformed: false,
      remoteCommandExecuted: false,
    },
    localSandboxPreflight: {
      id: 'E156-LOCAL-PREFLIGHT-01',
      diagnostic: sandboxDiagnostic,
      diagnosticBytes: Buffer.byteLength(sandboxDiagnostic, 'utf8'),
      diagnosticSha256: sandboxDiagnosticSha256,
      exitCode: 255,
      durationMilliseconds: 376,
      classification: 'local-sandbox-denial-not-remote-evidence',
      remoteEvidence: false,
      note:
        'The sandboxed invocation was denied locally before a remote transport observation; it is recorded only to explain the single approved probe.',
    },
    historicalVmwareState,
    blockedCodes: [...new Set(gates.map((gate) => gate.blockedCode))],
    gates,
    runtimeReplay: {
      attempted: false,
      executed: false,
      blocked: true,
      liveBehaviorInferred: false,
      reason:
        'SSH transport timed out; no client/server/DB/GPU session exists. Offline fixtures are deterministic surrogates only.',
    },
    failureAssertions: [
      'Do not label the timeout, sandbox permission error, or E149 historical state as an executed runtime replay.',
      'Do not execute the remote command, start services, connect MySQL or infer live behavior from offline fixtures.',
      'Only an approved read-only SSH session with exit 0 and identity output may open E156-G01.',
    ],
    acceptance: [
      'A fresh approved SSH probe returns exit 0, records identity/UTC output and establishes provenance.',
      'Each downstream gate records its instrumented capture, DB session or GPU output without modifying shared indexes from this verifier.',
    ],
    readonlyBoundary: READONLY_BOUNDARY,
  };

  assertEqual(
    'preflight',
    'approved_probe_exit_code',
    document.approvedReadOnlyProbe.exitCode,
    255,
  );
  assertEqual(
    'preflight',
    'approved_probe_duration_ms',
    document.approvedReadOnlyProbe.durationMilliseconds,
    8482,
  );
  assertEqual(
    'preflight',
    'approved_probe_diagnostic_bytes',
    document.approvedReadOnlyProbe.diagnosticBytes,
    66,
  );
  assertEqual(
    'preflight',
    'approved_probe_diagnostic_sha256',
    approvedDiagnosticSha256,
    '1577d97faaf8c4433699d8cdc95bb310d6b80806d8001f827f283b0d27fd9373',
  );
  assertEqual(
    'preflight',
    'local_preflight_diagnostic_bytes',
    document.localSandboxPreflight.diagnosticBytes,
    63,
  );
  assertEqual(
    'preflight',
    'local_preflight_diagnostic_sha256',
    sandboxDiagnosticSha256,
    'c1c0176ecbe43b34fb75c263d4f051a4370c076ea6a6a84029a8a08436f52b25',
  );
  check(
    'preflight',
    'approved_probe_count_exactly_one',
    document.approvedTransportAttemptCount === 1
      && document.retryAfterTransportTimeoutCount === 0,
    'one approved transport attempt; no post-timeout retry',
  );
  check(
    'preflight',
    'remote_command_not_executed',
    document.remoteCommandExecuted === false
      && document.approvedReadOnlyProbe.remoteCommandExecuted === false,
    'remoteCommandExecuted=false',
  );
  check(
    'preflight',
    'live_access_unavailable',
    document.liveAccessAvailable === false
      && document.runtimeReplay.blocked === true
      && document.runtimeReplay.executed === false,
    'liveAccessAvailable=false, runtimeReplay.blocked=true',
  );
  check(
    'preflight',
    'all_eight_gates_blocked',
    document.gates.length === 8
      && document.gates.every((gate) => gate.status === 'blocked'),
    '8/8 blocked',
  );
  assertJsonEqual(
    'preflight',
    'gate_ids_exact',
    document.gates.map((gate) => gate.id),
    [
      'E156-G01',
      'E156-G02',
      'E156-G03',
      'E156-G04',
      'E156-G05',
      'E156-G06',
      'E156-G07',
      'E156-G08',
    ],
  );
  assertEqual(
    'preflight',
    'blocked_code_count',
    document.blockedCodes.length,
    8,
  );
  assertEqual(
    'preflight',
    'historical_vmware_last_state',
    historicalVmwareState.lastObservedExecutionState,
    'suspended',
  );
  check(
    'preflight',
    'historical_vmware_not_rechecked',
    historicalVmwareState.recheckedThisRound === false,
    'recheckedThisRound=false',
  );
  check(
    'preflight',
    'sandbox_attempt_marked_non_remote',
    document.localSandboxPreflight.remoteEvidence === false
      && document.localSandboxPreflight.classification
        === 'local-sandbox-denial-not-remote-evidence',
    'local failure is not remote evidence',
  );
  assertJsonEqual(
    'preflight',
    'readonly_boundary_exact',
    document.readonlyBoundary,
    READONLY_BOUNDARY,
  );

  return { document, gates, gateById: new Map(gates.map((gate) => [gate.id, gate])) };
}

export function buildResidualExecutionMatrix({
  e115Residuals,
  e149Consumable,
  preflight,
  fixtureIdsByArtifact,
  check,
  assertEqual,
  assertJsonEqual,
}) {
  const domainByResidual = {
    'E112-R01': {
      domain: 'door-event',
      gateIds: ['E156-G01', 'E156-G02', 'E156-G03'],
      fixtureIds: ['door-guard-threshold', 'door-frame-context-present', 'door-target-resolution'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R02': {
      domain: 'door-event',
      gateIds: ['E156-G02', 'E156-G03'],
      fixtureIds: ['door-guard-threshold', 'door-target-resolution'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R03': {
      domain: 'door-event',
      gateIds: ['E156-G02', 'E156-G03'],
      fixtureIds: ['door-frame-context-present', 'door-frame-context-null'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R04': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02', 'E156-G04'],
      fixtureIds: ['cam-collect-bit13-skip', 'sorter-tail-replay', 'sorter-flag34-unresolved'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R05': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02'],
      fixtureIds: ['cam-mode-2-swap', 'sorter-tail-replay'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R06': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02'],
      fixtureIds: ['cam-mode-1-clear', 'cam-mode-2-swap', 'cam-mode-2-null-failclosed'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R07': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02'],
      fixtureIds: ['cam-mode-2-swap', 'cam-mode-2-null-failclosed'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R08': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02', 'E156-G04'],
      fixtureIds: ['cam-mode-1-clear', 'cam-mode-2-swap'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E112-R09': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02', 'E156-G04'],
      fixtureIds: ['d3d-numeric-ordinal'],
      blockedCode: 'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
    },
    'E112-R10': {
      domain: 'camera-d3d',
      gateIds: ['E156-G02', 'E156-G04'],
      fixtureIds: [
        'd3d-numeric-ordinal',
        'd3d-raw97-drain-blocked',
        'd3d-raw97-multi-blocked',
        'd3d-raw97-single-bypass',
      ],
      blockedCode: 'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
    },
    'E112-R11': {
      domain: 'camera-d3d',
      gateIds: ['E156-G04'],
      fixtureIds: ['d3d-numeric-ordinal', 'd3d-raw97-drain-pass'],
      blockedCode: 'RUNTIME-GPU-CAPTURE-UNAVAILABLE',
    },
    'E112-R12': {
      domain: 'door-event',
      gateIds: ['E156-G02', 'E156-G03'],
      fixtureIds: ['linkmob-direct-call-census'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E112-R13': {
      domain: 'door-event',
      gateIds: ['E156-G01', 'E156-G05', 'E156-G07'],
      fixtureIds: ['event-empty-corpus'],
      blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    },
    'E112-R14': {
      domain: 'door-event',
      gateIds: ['E156-G02', 'E156-G03', 'E156-G07'],
      fixtureIds: ['type4-static-boundary'],
      blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    },
    'E112-R15': {
      domain: 'door-event',
      gateIds: ['E156-G02', 'E156-G03', 'E156-G07'],
      fixtureIds: ['type4-static-boundary'],
      blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    },
    'E112-R16': {
      domain: 'door-event',
      gateIds: ['E156-G02', 'E156-G03', 'E156-G07'],
      fixtureIds: ['join-specials-static-boundary'],
      blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    },
    'E112-R17': {
      domain: 'runtime-web',
      gateIds: ['E156-G01', 'E156-G02', 'E156-G03'],
      fixtureIds: [],
      blockedCode: 'RUNTIME-SSH-TRANSPORT-TIMEOUT',
    },
    'E112-R18': {
      domain: 'runtime-web',
      gateIds: ['E156-G04', 'E156-G08'],
      fixtureIds: [],
      blockedCode: 'RUNTIME-WEB-PARITY-UNAVAILABLE',
    },
    'E114-R01': {
      domain: 'quest-db',
      gateIds: ['E156-G05', 'E156-G07'],
      fixtureIds: ['qst-database-truth', 'qst-db-empty-policy'],
      blockedCode: 'RUNTIME-VALID-CORPUS-UNAVAILABLE',
    },
    'E114-R02': {
      domain: 'quest-db',
      gateIds: ['E156-G05', 'E156-G07'],
      fixtureIds: ['qst-database-truth', 'qst-no-db-mutation'],
      blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    },
    'E114-R03': {
      domain: 'quest-db',
      gateIds: ['E156-G02', 'E156-G03', 'E156-G07'],
      fixtureIds: ['qst-step-plan-22', 'qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R04': {
      domain: 'quest-db',
      gateIds: ['E156-G03', 'E156-G05'],
      fixtureIds: ['qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    },
    'E114-R05': {
      domain: 'quest-db',
      gateIds: ['E156-G03'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R06': {
      domain: 'quest-db',
      gateIds: ['E156-G03', 'E156-G05'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R07': {
      domain: 'quest-db',
      gateIds: ['E156-G02', 'E156-G03'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R08': {
      domain: 'quest-db',
      gateIds: ['E156-G03'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R09': {
      domain: 'quest-db',
      gateIds: ['E156-G03'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R10': {
      domain: 'quest-db',
      gateIds: ['E156-G03', 'E156-G05'],
      fixtureIds: ['qst-step-plan-22', 'qst-no-db-mutation'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R11': {
      domain: 'quest-db',
      gateIds: ['E156-G03', 'E156-G05'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R12': {
      domain: 'quest-db',
      gateIds: ['E156-G03'],
      fixtureIds: ['qst-step-plan-22'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R13': {
      domain: 'quest-db',
      gateIds: ['E156-G03', 'E156-G05'],
      fixtureIds: ['qst-no-db-mutation', 'qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    },
    'E114-R14': {
      domain: 'quest-db',
      gateIds: ['E156-G03'],
      fixtureIds: ['qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-SERVER-CAPTURE-UNAVAILABLE',
    },
    'E114-R15': {
      domain: 'quest-db',
      gateIds: ['E156-G03', 'E156-G05'],
      fixtureIds: ['qst-database-truth'],
      blockedCode: 'RUNTIME-DATABASE-REPLICA-UNAVAILABLE',
    },
    'E114-R16': {
      domain: 'quest-db',
      gateIds: ['E156-G02', 'E156-G03', 'E156-G08'],
      fixtureIds: ['qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E114-R17': {
      domain: 'quest-db',
      gateIds: ['E156-G02', 'E156-G03'],
      fixtureIds: ['qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E114-R18': {
      domain: 'quest-db',
      gateIds: ['E156-G02', 'E156-G03'],
      fixtureIds: ['qst-fail-closed-inputs'],
      blockedCode: 'RUNTIME-CLIENT-CAPTURE-UNAVAILABLE',
    },
    'E114-R19': {
      domain: 'quest-db',
      gateIds: ['E156-G05', 'E156-G06', 'E156-G07'],
      fixtureIds: ['qst-database-truth', 'qst-db-empty-policy'],
      blockedCode: 'RUNTIME-QST-COMPILER-MISSING',
    },
    'E114-R20': {
      domain: 'runtime-web',
      gateIds: ['E156-G08'],
      fixtureIds: [],
      blockedCode: 'RUNTIME-WEB-PARITY-UNAVAILABLE',
    },
    'E114-R21': {
      domain: 'runtime-web',
      gateIds: ['E156-G01', 'E156-G02', 'E156-G03', 'E156-G05'],
      fixtureIds: ['qst-no-db-mutation'],
      blockedCode: 'RUNTIME-SSH-TRANSPORT-TIMEOUT',
    },
  };

  const consumableRowsByResidual = new Map();
  for (const row of e149Consumable.rows) {
    for (const residualId of row.residualIds) {
      if (!consumableRowsByResidual.has(residualId)) {
        consumableRowsByResidual.set(residualId, []);
      }
      consumableRowsByResidual.get(residualId).push(row.id);
    }
  }
  const allFixtureIds = new Set(Object.values(fixtureIdsByArtifact).flat());
  const gateById = new Map(preflight.gates.map((gate) => [gate.id, gate]));
  const residuals = e115Residuals.map((source) => {
    const spec = domainByResidual[source.id];
    if (!spec) {
      throw new E156Error(
        'residual-spec-missing',
        `no E156 gate mapping for ${source.id}`,
      );
    }
    const gates = spec.gateIds.map((gateId) => gateById.get(gateId));
    const executableNow = gates.length > 0
      && gates.every((gate) => gate?.status === 'ready');
    return {
      id: source.id,
      sourceRound: source.sourceRound,
      grade: source.grade,
      area: source.area,
      sourceDisposition: source.disposition,
      domain: spec.domain,
      e149ConsumableRowIds: consumableRowsByResidual.get(source.id) ?? [],
      gateIds: [...spec.gateIds],
      gateDependencies: gates.map((gate) => ({
        id: gate.id,
        status: gate.status,
        blockedCode: gate.blockedCode,
        dependsOn: gate.dependsOn,
      })),
      blockedCode: spec.blockedCode,
      blockedReason:
        gates.find((gate) => gate.blockedCode === spec.blockedCode)?.observed
          ?? gates[0].observed,
      executableNow,
      runtimeOpen: true,
      runtimeClosed: false,
      offlineSurrogateOnly: true,
      offlineFixtureIds: [...spec.fixtureIds],
      offlineSupport: spec.fixtureIds.length > 0
        ? 'bounded-surrogate-available'
        : 'none-runtime-only',
      currentEvidence: source.currentEvidence,
      implementationRequirement: source.implementationRequirement,
      technicalPath: source.technicalPath,
      acceptance: source.acceptance,
      openCondition: source.openCondition,
    };
  });

  const byDomain = residuals.reduce((counts, entry) => {
    counts[entry.domain] = (counts[entry.domain] ?? 0) + 1;
    return counts;
  }, {
    'camera-d3d': 0,
    'door-event': 0,
    'runtime-web': 0,
    'quest-db': 0,
  });
  const byBlockedCode = residuals.reduce((counts, entry) => {
    counts[entry.blockedCode] = (counts[entry.blockedCode] ?? 0) + 1;
    return counts;
  }, {});
  const summary = {
    total: residuals.length,
    runtimeOpen: residuals.filter((entry) => entry.runtimeOpen).length,
    runtimeClosed: residuals.filter((entry) => entry.runtimeClosed).length,
    executableNow: residuals.filter((entry) => entry.executableNow).length,
    withOfflineSurrogate: residuals.filter(
      (entry) => entry.offlineFixtureIds.length > 0,
    ).length,
    runtimeOnly: residuals.filter(
      (entry) => entry.offlineFixtureIds.length === 0,
    ).length,
    byDomain,
    byBlockedCode,
  };

  const document = {
    ...documentBase(
      OUTPUT_SCHEMAS['residual-execution-matrix.json'],
      'residual-execution-matrix',
    ),
    evidenceGrade: {
      gateIdentityAndDependencies: 'A/B',
      runtimeExecutability: 'D-blocked',
    },
    purpose:
      'Per-residual gate, dependency, blocked-code and offline-surrogate executable matrix for every E112/E114 runtime residual.',
    preflightSummary: {
      liveAccessAvailable: preflight.liveAccessAvailable,
      approvedTransportAttemptCount: preflight.approvedTransportAttemptCount,
      blockedCodes: preflight.blockedCodes,
      gates: preflight.gates,
    },
    residuals,
    summary,
    residualIds: residuals.map((entry) => entry.id),
    e149ConsumableRowIdSet: [...e149Consumable.rows
      .map((row) => row.id)
      .sort()],
    failureAssertions: [
      'Every residual must map to at least one blocked gate and may not be marked executable while any dependency gate is blocked.',
      'Offline fixture availability never changes runtimeOpen from true or permits a runtime claim.',
      'The E115 residual identity set, E149 consumable coverage and E156 matrix identity set must remain exactly equal.',
    ],
    acceptance: [
      'A residual may close only when all referenced gates are ready and a reproducible runtime artifact satisfies its acceptance text.',
      'Any missing fixture, unknown gate, unknown blocked code, or residual count drift fails closed.',
    ],
    readonlyBoundary: READONLY_BOUNDARY,
  };

  assertEqual('matrix', 'residual_total', document.residuals.length, 39);
  assertEqual('matrix', 'e115_residual_total', e115Residuals.length, 39);
  assertEqual('matrix', 'runtime_open_total', document.summary.runtimeOpen, 39);
  assertEqual('matrix', 'runtime_closed_total', document.summary.runtimeClosed, 0);
  assertEqual('matrix', 'executable_now_total', document.summary.executableNow, 0);
  assertJsonEqual(
    'matrix',
    'domain_counts',
    document.summary.byDomain,
    { 'camera-d3d': 8, 'door-event': 8, 'runtime-web': 4, 'quest-db': 19 },
  );
  assertJsonEqual(
    'matrix',
    'residual_ids_exact',
    document.residualIds,
    e115Residuals.map((entry) => entry.id),
  );
  assertJsonEqual(
    'matrix',
    'e149_consumable_coverage_exact',
    [...new Set(residuals.flatMap((entry) => entry.e149ConsumableRowIds))].sort(),
    e149Consumable.rows.map((row) => row.id).sort(),
  );
  assertJsonEqual(
    'matrix',
    'e149_residual_coverage_exact',
    [...new Set(
      e149Consumable.rows.flatMap((row) => row.residualIds),
    )].sort(),
    residuals.map((entry) => entry.id).sort(),
  );
  check(
    'matrix',
    'blocked_codes_subset_exact',
    residuals.every((entry) => preflight.blockedCodes.includes(entry.blockedCode)),
    'every blockedCode is owned by preflight gates',
  );
  assertEqual(
    'matrix',
    'blocked_code_distribution_total',
    Object.values(document.summary.byBlockedCode).reduce((sum, count) => sum + count, 0),
    39,
  );
  check(
    'matrix',
    'all_fixtures_exist',
    residuals.every((entry) => (
      entry.offlineFixtureIds.every((fixtureId) => allFixtureIds.has(fixtureId))
    )),
    'all fixture references resolve to E156 offline replay artifacts',
  );
  check(
    'matrix',
    'all_gate_dependencies_resolve',
    residuals.every((entry) => (
      entry.gateDependencies.length > 0
      && entry.gateDependencies.every((gate) => gate.status === 'blocked')
    )),
    'every residual has at least one resolved blocked gate',
  );
  for (const entry of residuals) {
    check(
      'matrix',
      `runtime_open_${entry.id}`,
      entry.runtimeOpen === true
        && entry.runtimeClosed === false
        && entry.executableNow === false
        && entry.offlineSurrogateOnly === true,
      `${entry.id} remains runtime-open and offline-only`,
    );
  }
  assertJsonEqual(
    'matrix',
    'runtime_only_residual_ids',
    residuals.filter((entry) => entry.offlineFixtureIds.length === 0)
      .map((entry) => entry.id),
    ['E112-R17', 'E112-R18', 'E114-R20'],
  );
  assertJsonEqual(
    'matrix',
    'readonly_boundary_exact',
    document.readonlyBoundary,
    READONLY_BOUNDARY,
  );
  return document;
}

function buildCameraReplay(inputs, check, assertEqual, assertJsonEqual) {
  const camera = inputs.e149Camera;
  const sorterOrder = camera.originalLocations.sorter.sortOrder;
  const collectGating = camera.originalLocations.collect.gating;
  const fixtures = [
    {
      id: 'cam-mode-1-clear',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { mode: 1 },
      output: replayCameraMode({ mode: 1 }),
    },
    {
      id: 'cam-mode-2-swap',
      syntheticOnly: true,
      runtimeClaim: false,
      input: {
        mode: 2,
        nodeAccumulator: 'synthetic-node-accumulator',
        rendererPriorAccumulator: 'synthetic-prior-accumulator',
      },
      output: replayCameraMode({
        mode: 2,
        nodeAccumulator: 'synthetic-node-accumulator',
        rendererPriorAccumulator: 'synthetic-prior-accumulator',
      }),
    },
    {
      id: 'cam-mode-2-null-failclosed',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { mode: 2, nodeAccumulator: null },
      output: replayCameraMode({ mode: 2, nodeAccumulator: null }),
    },
    {
      id: 'cam-collect-alpha-bit0',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { alphaPropertyPresent: true, alphaBit0: false },
      output: evaluateCollectGate({
        alphaPropertyPresent: true,
        alphaBit0: false,
      }),
    },
    {
      id: 'cam-collect-bit13-skip',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { alphaBit0: true, skipGate48: true, bit13: true },
      output: evaluateCollectGate({
        alphaBit0: true,
        skipGate48: true,
        bit13: true,
      }),
    },
    {
      id: 'cam-collect-bit13-skipdisabled',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { alphaBit0: true, skipGate48: false, bit13: true },
      output: evaluateCollectGate({
        alphaBit0: true,
        skipGate48: false,
        bit13: true,
      }),
    },
    {
      id: 'sorter-tail-replay',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { records: ['leaf-a', 'leaf-b', 'leaf-c', 'leaf-d'] },
      output: replaySorterOrder(['leaf-a', 'leaf-b', 'leaf-c', 'leaf-d']),
    },
    {
      id: 'sorter-flag34-unresolved',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { staticInitialValue: 0 },
      output: {
        staticInitialValue: 0,
        runtimeValue: null,
        runtimeValueKnown: false,
        runtimeWriterClosed: false,
      },
    },
    {
      id: 'd3d-numeric-ordinal',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { ordinals: D3D_NUMERIC_ORDINALS.map((entry) => entry.raw) },
      output: D3D_NUMERIC_ORDINALS.map((entry) => mapD3dNumericOrdinal(entry.raw)),
    },
    {
      id: 'd3d-raw97-drain-blocked',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { path: 'drain', statusBits: 0x400000 },
      output: evaluateRaw97Dispatch({
        path: 'drain',
        statusBits: 0x400000,
      }),
    },
    {
      id: 'd3d-raw97-drain-pass',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { path: 'drain', statusBits: 0x3fffff },
      output: evaluateRaw97Dispatch({
        path: 'drain',
        statusBits: 0x3fffff,
      }),
    },
    {
      id: 'd3d-raw97-multi-blocked',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { path: 'multi', statusBits: 0x400000 },
      output: evaluateRaw97Dispatch({
        path: 'multi',
        statusBits: 0x400000,
      }),
    },
    {
      id: 'd3d-raw97-single-bypass',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { path: 'single', statusBits: 0x400000 },
      output: evaluateRaw97Dispatch({
        path: 'single',
        statusBits: 0x400000,
      }),
    },
  ];
  const negativeCases = [
    {
      id: 'cam-mode-3-failclosed',
      input: { mode: 3 },
      expectedFailClosed: true,
      output: replayCameraMode({ mode: 3 }),
    },
    {
      id: 'cam-mode-2-null-failclosed',
      input: { mode: 2, nodeAccumulator: null },
      expectedFailClosed: true,
      output: replayCameraMode({ mode: 2, nodeAccumulator: null }),
    },
    {
      id: 'd3d-unknown-ordinal-failclosed',
      input: { raw: 0x88 },
      output: captureExpectedError(
        'd3d-ordinal-unknown',
        () => mapD3dNumericOrdinal(0x88),
      ),
    },
    {
      id: 'd3d-unknown-raw97-path-failclosed',
      input: { path: 'unknown', statusBits: 0 },
      output: captureExpectedError(
        'd3d-raw97-path-unknown',
        () => evaluateRaw97Dispatch({ path: 'unknown', statusBits: 0 }),
      ),
    },
    {
      id: 'sorter-nonarray-failclosed',
      input: { records: null },
      output: captureExpectedError(
        'sorter-records-invalid',
        () => replaySorterOrder(null),
      ),
    },
  ];

  const document = {
    ...documentBase(
      OUTPUT_SCHEMAS['camera-d3d-offline-replay.json'],
      'camera-d3d-offline-replay',
    ),
    syntheticOnly: true,
    evidenceGrade: {
      originalAnchors: 'A/B',
      pureFunctionModel: 'B-synthetic-contract',
      liveCameraAndGpu: 'D-open',
    },
    originalLocations: {
      clientBinary: camera.originalLocations.clientBinary,
      registrar: camera.originalLocations.registrar,
      functions: {
        collect: camera.originalLocations.functions.collect,
        commit: camera.originalLocations.functions.commit,
        sorterCtor: camera.originalLocations.functions.sorter_ctor,
        sorterSort: camera.originalLocations.functions.sorter_sort,
        finalComparator: camera.originalLocations.functions.final_comparator,
        handoff: camera.originalLocations.functions.handoff,
      },
      objectLayouts: camera.originalLocations.objectLayouts,
      sorterOrder,
      replayOrder: camera.originalLocations.sorter.replayOrder,
      collectGating,
    },
    anchoredSummary: {
      upstreamE112Assertions: camera.anchoredVerification.upstreamE112Assertions,
      contractAnchors: camera.anchoredVerification.contractAnchors,
      niSortFlagAnchors: camera.anchoredVerification.niSortFlagAnchors,
    },
    d3dNumericState: {
      policy: camera.d3dNumericState.policy,
      ordinals: camera.d3dNumericState.ordinals,
      lightingMaterialHistogram:
        camera.d3dNumericState.lightingMaterialHistogram,
      lightingMaterialPushSites:
        camera.d3dNumericState.lightingMaterialPushSites.length,
      lightingMaterialCalls: camera.d3dNumericState.lightingMaterialCalls.length,
      raw97: {
        writeSites: camera.d3dNumericState.raw97.writeSites.length,
        callSites: camera.d3dNumericState.raw97.callSites.length,
        shadowField: camera.d3dNumericState.raw97.shadowField,
        namedEnumAlias: camera.d3dNumericState.raw97.namedEnumAlias,
        pathGates: camera.d3dNumericState.raw97.pathGates,
      },
      canonicalStateBoundary: camera.d3dNumericState.canonicalStateBoundary,
    },
    modelPolicy: {
      executionScope: 'pure in-process deterministic contract functions only',
      originalClientExecuted: false,
      originalGpuExecuted: false,
      liveBehaviorInferred: false,
      runtimeUnresolvedFields: [
        'transparent occlusion membership',
        'sorter+0x34 runtime writer/value',
        'sorter+0x04 live camera binding',
        'BPlay live mode transition',
        'D3D canonical enum mapping and GPU pixels',
      ],
    },
    fixtures,
    negativeCases,
    failureAssertions: [
      'Do not convert raw 0x89/0x91/0x93/0x94/0x97 into named D3D enums.',
      'Do not assign a runtime value to sorter+0x34 or a live camera binding from these fixtures.',
      'Do not claim transparent occlusion membership, GPU state or pixel parity from pure-function replay.',
    ],
    acceptance: [
      'Trace a normal scene showing live BPlay mode, accumulator swap/restore and sorter+0x34 reads/writes.',
      'Map every raw ordinal to an authoritative setter and independently capture the D3D device state and pixels.',
    ],
    readonlyBoundary: READONLY_BOUNDARY,
  };

  assertJsonEqual(
    'camera',
    'upstream_assertions',
    camera.anchoredVerification.upstreamE112Assertions,
    { total: 1720, passed: 1720, failed: 0 },
  );
  assertJsonEqual(
    'camera',
    'contract_anchors',
    camera.anchoredVerification.contractAnchors,
    { rawTotal: 249, rawMatched: 249, entryTotal: 44, entryMatched: 44, spanTotal: 44, spanMatched: 44 },
  );
  assertEqual(
    'camera',
    'sorter_stage_count',
    sorterOrder.length,
    4,
  );
  assertEqual(
    'camera',
    'collect_gate_count',
    collectGating.length,
    4,
  );
  assertJsonEqual(
    'camera',
    'lighting_material_histogram_exact',
    camera.d3dNumericState.lightingMaterialHistogram,
    { '0x89': 3, '0x91': 3, '0x93': 3, '0x94': 4 },
  );
  assertEqual(
    'camera',
    'lighting_material_push_sites',
    camera.d3dNumericState.lightingMaterialPushSites.length,
    13,
  );
  assertEqual(
    'camera',
    'lighting_material_calls',
    camera.d3dNumericState.lightingMaterialCalls.length,
    10,
  );
  assertEqual(
    'camera',
    'raw97_write_sites',
    camera.d3dNumericState.raw97.writeSites.length,
    4,
  );
  assertEqual(
    'camera',
    'raw97_call_sites',
    camera.d3dNumericState.raw97.callSites.length,
    4,
  );
  assertEqual(
    'camera',
    'raw97_named_enum_alias_null',
    camera.d3dNumericState.raw97.namedEnumAlias,
    null,
  );
  assertEqual(
    'camera',
    'fixture_count',
    fixtures.length,
    13,
  );
  assertEqual(
    'camera',
    'negative_case_count',
    negativeCases.length,
    5,
  );
  const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  assertJsonEqual(
    'camera',
    'mode_1_clear',
    fixtureById.get('cam-mode-1-clear').output.events,
    [
      'clear-active-accumulator-with-null-via-0x004ae640',
      'base-traverse-0x00599e40-mode-1',
    ],
  );
  assertJsonEqual(
    'camera',
    'mode_2_swap_restore',
    fixtureById.get('cam-mode-2-swap').output.events,
    [
      'save-renderer-active-accumulator',
      'swap-node-accumulator-into-active-slot',
      'accumulator-vcall-0x2c',
      'base-traverse-0x00599e40-mode-2',
      'accumulator-vcall-0x30',
      'restore-renderer-active-accumulator',
    ],
  );
  assertEqual(
    'camera',
    'mode_2_binding_source',
    fixtureById.get('cam-mode-2-swap').output.cameraBindingRead,
    '[[camera+0x1a0]+0x08]',
  );
  check(
    'camera',
    'mode_2_null_fails_closed',
    fixtureById.get('cam-mode-2-null-failclosed').output.failClosed === true
      && fixtureById.get('cam-mode-2-null-failclosed').output.errorCode
        === 'node-accumulator-binding-unresolved',
    'null node accumulator cannot be inferred',
  );
  assertEqual(
    'camera',
    'collect_bit13_skip',
    fixtureById.get('cam-collect-bit13-skip').output.action,
    'skip',
  );
  assertEqual(
    'camera',
    'collect_bit13_skipdisabled',
    fixtureById.get('cam-collect-bit13-skipdisabled').output.action,
    'collect',
  );
  assertJsonEqual(
    'camera',
    'sorter_tail_to_head_replay',
    fixtureById.get('sorter-tail-replay').output.replayOrder,
    ['leaf-d', 'leaf-c', 'leaf-b', 'leaf-a'],
  );
  assertEqual(
    'camera',
    'sorter_reset_cursor',
    fixtureById.get('sorter-tail-replay').output.resetCursor,
    4,
  );
  check(
    'camera',
    'sorter_flag34_unresolved',
    fixtureById.get('sorter-flag34-unresolved').output.runtimeValueKnown === false
      && fixtureById.get('sorter-flag34-unresolved').output.runtimeWriterClosed === false,
    'sorter+0x34 runtime value/writer remains open',
  );
  assertEqual(
    'camera',
    'd3d_numeric_count',
    fixtureById.get('d3d-numeric-ordinal').output.length,
    5,
  );
  check(
    'camera',
    'all_numeric_aliases_null',
    fixtureById.get('d3d-numeric-ordinal').output.every(
      (entry) => entry.namedEnumAlias === null
        && entry.canonicalStateMapping === 'unresolved',
    ),
    '5/5 numeric-only',
  );
  assertEqual(
    'camera',
    'raw97_drain_blocked',
    fixtureById.get('d3d-raw97-drain-blocked').output.skipped,
    true,
  );
  assertEqual(
    'camera',
    'raw97_drain_pass',
    fixtureById.get('d3d-raw97-drain-pass').output.skipped,
    false,
  );
  assertEqual(
    'camera',
    'raw97_multi_blocked',
    fixtureById.get('d3d-raw97-multi-blocked').output.skipped,
    true,
  );
  assertEqual(
    'camera',
    'raw97_single_bypass',
    fixtureById.get('d3d-raw97-single-bypass').output.skipped,
    false,
  );
  check(
    'camera',
    'negative_cases_fail_closed',
    negativeCases.every((entry) => entry.output.failClosed === true),
    '5/5 fail-closed negatives',
  );
  for (const entry of negativeCases) {
    check(
      'camera',
      `negative_${entry.id}`,
      entry.output.failClosed === true,
      entry.id,
    );
  }
  assertJsonEqual(
    'camera',
    'readonly_boundary_exact',
    document.readonlyBoundary,
    READONLY_BOUNDARY,
  );
  return document;
}

function buildDoorEventReplay(inputs, check, assertEqual, assertJsonEqual) {
  const door = inputs.e149Door;
  const e112Door = inputs.e112Door;
  const eventTable = door.anchoredVerification.eventDatabase;
  const type4 = e112Door.type4Scatter;
  const join = e112Door.objectJoin;
  const linkmobCensus = e112Door.linkmobCallgraph.exhaustiveReferenceCensus;
  const linkmobCounts = Object.fromEntries(
    Object.entries(linkmobCensus).map(([name, value]) => [
      name,
      value.directOrLiteralReferenceCount,
    ]),
  );

  const contextPresentFrame = buildDoorFrame({
    callerDword: 101,
    context: { synthetic: true },
    source: 7,
    target: 8,
    optionalFieldValue: 0x1234,
  });
  const contextNullFrame = buildDoorFrame({
    callerDword: 101,
    context: null,
    source: 7,
    target: 8,
  });

  const targetCases = {
    sourceMissing: evaluateDoorTarget({
      source: null,
      targetId: 8,
      target: { rawType: 0x10 },
    }),
    sourceDisabled: evaluateDoorTarget({
      source: { flags: 0x200, status184: 0 },
      targetId: 8,
      target: { rawType: 0x10 },
    }),
    sourceState4: evaluateDoorTarget({
      source: { flags: 0, status184: 4 },
      targetId: 8,
      target: { rawType: 0x10 },
    }),
    sourceState5: evaluateDoorTarget({
      source: { flags: 0, status184: 5 },
      targetId: 8,
      target: { rawType: 0x10 },
    }),
    sourceState6: evaluateDoorTarget({
      source: { flags: 0, status184: 6 },
      targetId: 8,
      target: { rawType: 0x10 },
    }),
    targetMissing: evaluateDoorTarget({
      source: { flags: 0, status184: 0 },
      targetId: 8,
      target: null,
    }),
    corpse: evaluateDoorTarget({
      source: { flags: 0, status184: 0 },
      targetId: 8,
      target: { rawType: 0x09 },
    }),
    announce: evaluateDoorTarget({
      source: { flags: 0, status184: 0 },
      targetId: 8,
      target: { rawType: 0x11 },
    }),
    noBranch: evaluateDoorTarget({
      source: { flags: 0, status184: 0 },
      targetId: 8,
      target: { rawType: 0x05 },
    }),
  };

  const stateCases = {
    trigger100: transitionDoorState({
      category: 11,
      state: 0x100,
      timestamp: null,
      now: 1000,
    }),
    trigger200: transitionDoorState({
      category: 11,
      state: 0x200,
      timestamp: 900,
      now: 1000,
    }),
    nonCategory11: transitionDoorState({
      category: 10,
      state: 0x100,
      timestamp: null,
      now: 1000,
    }),
  };
  const tickCases = {
    delta9Exact: tickDoorState({
      category: 11,
      state: 0x200,
      deltaSeconds: 9,
    }),
    delta9Point001: tickDoorState({
      category: 11,
      state: 0x200,
      deltaSeconds: 9.001,
    }),
    deltaNegative: tickDoorState({
      category: 11,
      state: 0x200,
      deltaSeconds: -1,
    }),
    state100: tickDoorState({
      category: 11,
      state: 0x100,
      deltaSeconds: 99,
    }),
  };

  const fixtures = [
    {
      id: 'door-guard-threshold',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { callerDword: 100, source: 7, target: 8, context: {}, optionalFieldValue: 0 },
      output: buildDoorFrame({
        callerDword: 100,
        source: 7,
        target: 8,
        context: {},
        optionalFieldValue: 0,
      }),
    },
    {
      id: 'door-guard-threshold-pass',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { callerDword: 101, source: 7, target: 8, context: {}, optionalFieldValue: 0 },
      output: buildDoorFrame({
        callerDword: 101,
        source: 7,
        target: 8,
        context: {},
        optionalFieldValue: 0,
      }),
    },
    {
      id: 'door-frame-context-present',
      syntheticOnly: true,
      runtimeClaim: false,
      input: {
        callerDword: 101,
        context: 'synthetic-nonnull',
        source: 7,
        target: 8,
        optionalFieldValue: 0x1234,
      },
      output: contextPresentFrame,
    },
    {
      id: 'door-frame-context-null',
      syntheticOnly: true,
      runtimeClaim: false,
      input: {
        callerDword: 101,
        context: null,
        source: 7,
        target: 8,
      },
      output: contextNullFrame,
    },
    {
      id: 'door-target-resolution',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { caseNames: Object.keys(targetCases) },
      output: targetCases,
    },
    {
      id: 'door-category11-state',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { caseNames: Object.keys(stateCases) },
      output: stateCases,
    },
    {
      id: 'door-tick-boundary',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { caseNames: Object.keys(tickCases) },
      output: tickCases,
    },
    {
      id: 'door-attackability',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { categories: [1, 5, 6, 10, 11, 12] },
      output: Object.fromEntries(
        [1, 5, 6, 10, 11, 12].map((category) => [
          category,
          isAttackableCategory(category),
        ]),
      ),
    },
    {
      id: 'event-empty-corpus',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { eventId: 0, rows: [] },
      output: evaluateEventLookup({ eventId: 0, rows: [] }),
    },
    {
      id: 'linkmob-direct-call-census',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { functions: Object.keys(linkmobCounts) },
      output: {
        directOrLiteralReferenceCounts: linkmobCounts,
        runtimeReachabilityClaim: null,
        indirectCallInference: 'not-inferred',
      },
    },
    {
      id: 'type4-static-boundary',
      syntheticOnly: true,
      runtimeClaim: false,
      input: {
        modernRawType4: type4.modernRawType4,
        mappedType4: type4.mappedType4,
        unresolvedType4: type4.unresolvedType4,
        outOfBoundsType4: type4.outOfBoundsType4,
      },
      output: {
        ...validateType4Census(type4),
        nonModernRawType4: type4.nonModernRawType4,
        unresolvedRowsExact: type4.unresolvedType4Rows,
      },
    },
    {
      id: 'join-specials-static-boundary',
      syntheticOnly: true,
      runtimeClaim: false,
      input: {
        objectJoin: join.failedEdges,
        specialsRecords: type4.specialsTable.recordCount,
      },
      output: {
        failedEdges: join.failedEdges,
        missingObjectEdges: join.missingObjectEdges,
        missingSpawnGroupEdges: join.missingSpawnGroupEdges,
        failedRows: join.failedRows,
        specialsRecordCount: type4.specialsTable.recordCount,
        fourthTokenLangCount: type4.specialsTable.fourthTokenLangCount,
        fourthTokenNonLang: type4.specialsTable.fourthTokenNonLang,
        fourthTokenMissingCount: type4.specialsTable.fourthTokenMissingCount,
        normalizationApplied: false,
      },
    },
  ];
  const negativeCases = [
    {
      id: 'door-undefined-context-failclosed',
      input: { context: 'undefined' },
      output: captureExpectedError(
        'optional-context-undefined',
        () => buildDoorFrame({
          callerDword: 101,
          context: undefined,
          source: 7,
          target: 8,
        }),
      ),
    },
    {
      id: 'door-source-overflow-failclosed',
      input: { source: 65536 },
      output: captureExpectedError(
        'door-source-invalid',
        () => buildDoorFrame({
          callerDword: 101,
          context: {},
          source: 65536,
          target: 8,
          optionalFieldValue: 0,
        }),
      ),
    },
    {
      id: 'door-invalid-state-failclosed',
      input: { state: 0x300 },
      output: captureExpectedError(
        'door-state-invalid',
        () => tickDoorState({ category: 11, state: 0x300, deltaSeconds: 10 }),
      ),
    },
    {
      id: 'event-nonzero-empty-corpus-failclosed',
      input: { eventId: 1, rows: [] },
      output: captureExpectedError(
        'event-corpus-empty',
        () => evaluateEventLookup({ eventId: 1, rows: [] }),
      ),
    },
    {
      id: 'type4-census-mismatch-failclosed',
      input: { modernRawType4: 1083, mappedType4: 1076, unresolvedType4: 8, outOfBoundsType4: 0 },
      output: captureExpectedError(
        'type4-census-mismatch',
        () => validateType4Census({
          modernRawType4: 1083,
          mappedType4: 1076,
          unresolvedType4: 8,
          outOfBoundsType4: 0,
        }),
      ),
    },
  ];

  const document = {
    ...documentBase(
      OUTPUT_SCHEMAS['door-event-offline-replay.json'],
      'door-event-offline-replay',
    ),
    syntheticOnly: true,
    evidenceGrade: {
      originalAnchors: 'A/B',
      pureFunctionModel: 'B-synthetic-contract',
      liveDoorEventWorld: 'D-open',
    },
    originalLocations: {
      serverProcess: door.originalLocations.serverProcess,
      doorFunctions: door.originalLocations.doorFunctions,
      handlerBinding: door.originalLocations.handlerBinding,
      clientBinary: door.originalLocations.clientBinary,
      clientProducer: door.anchoredVerification.clientProducer,
      state170Census: door.anchoredVerification.state170Census,
      attackableCategories: door.anchoredVerification.attackableCategories,
      eventTable: {
        files: eventTable.files,
        schema: {
          columnCount: eventTable.schema.columnCount,
          recordLength: eventTable.schema.recordLength,
          columns: eventTable.schema.columns,
        },
        rows: eventTable.rows,
        spawnGroupEventIdCensus:
          eventTable.spawnGroupEventIdCensus,
      },
      linkmobFunctions: Object.fromEntries(
        Object.entries(e112Door.linkmobCallgraph.functions).map(([name, value]) => [
          name,
          {
            address: value.address,
            bytes: value.bytes,
            spanSha256: value.spanSha256,
          },
        ]),
      ),
      type4Boundary: type4.boundary,
      objectJoin: join,
    },
    anchoredSummary: {
      upstreamE112Assertions: door.anchoredVerification.upstreamE112Assertions,
      contractAnchors: door.anchoredVerification.contractAnchors,
      doorFunctionCount: door.anchoredVerification.doorFunctionCount,
    },
    modelPolicy: {
      executionScope: 'pure in-process deterministic contract functions only',
      originalClientExecuted: false,
      originalServerExecuted: false,
      originalDatabaseConnectionOpened: false,
      liveBehaviorInferred: false,
      unresolvedFields: [
        'live caller and switch case selection',
        'frame+0x06 computed value when context is non-null',
        'real server context and null behaviour',
        'live category-11 actor/switch and network propagation',
        'runtime LinkMob indirect calls',
        'runtime type4 scatter/join/specials fallback',
        'Event execution from an independent valid corpus',
      ],
    },
    fixtures,
    negativeCases,
    failureAssertions: [
      'Do not fabricate bytes for frame+0x06 when context is null.',
      'Do not claim Event rows or triggers from an empty Event.MYD and all-zero SpawnGroup EventIDs.',
      'Do not infer runtime LinkMob reachability, type4 fallback or join/specials normalization.',
      'Keep category-11 reset strict: only deltaSeconds > 9 resets 0x200 to 0x100.',
    ],
    acceptance: [
      'Capture one real actor-to-caller-to-12-byte-frame-to-DoUpChangeTarget trace for initialized and null contexts.',
      'Observe all reachable switch cases, target branches and category-11 transitions with timestamps.',
      'Run an independent valid Event and world-object corpus without modifying the frozen empty snapshot.',
    ],
    readonlyBoundary: READONLY_BOUNDARY,
  };

  assertJsonEqual(
    'door',
    'upstream_assertions',
    door.anchoredVerification.upstreamE112Assertions,
    { total: 1720, passed: 1720, failed: 0 },
  );
  assertJsonEqual(
    'door',
    'contract_anchors',
    door.anchoredVerification.contractAnchors,
    { rawTotal: 72, rawMatched: 72, entryTotal: 24, entryMatched: 24, spanTotal: 24, spanMatched: 24 },
  );
  assertEqual(
    'door',
    'door_function_count',
    door.anchoredVerification.doorFunctionCount,
    5,
  );
  assertEqual(
    'door',
    'client_direct_callers',
    door.anchoredVerification.clientProducer.directCallers.length,
    4,
  );
  assertEqual(
    'door',
    'client_producer_bytes',
    door.anchoredVerification.clientProducer.bytes,
    113,
  );
  assertEqual(
    'door',
    'client_producer_builder_instruction',
    door.anchoredVerification.clientProducer.builderInstructionBytes,
    '66c74424080280',
  );
  assertEqual(
    'door',
    'state200_writer_count',
    door.anchoredVerification.state170Census.write200.length,
    1,
  );
  assertEqual(
    'door',
    'event_column_count',
    eventTable.schema.columnCount,
    11,
  );
  assertEqual(
    'door',
    'event_record_length',
    eventTable.schema.recordLength,
    39,
  );
  assertEqual(
    'door',
    'event_physical_rows',
    eventTable.rows.physicalRowCount,
    0,
  );
  assertEqual(
    'door',
    'spawn_group_rows',
    eventTable.spawnGroupEventIdCensus.objectsArchive.rows,
    32069,
  );
  assertEqual(
    'door',
    'spawn_group_nonzero_event_ids',
    eventTable.spawnGroupEventIdCensus.objectsArchive.nonZeroEventIds,
    0,
  );
  assertEqual(
    'door',
    'content_archive_nonzero_event_ids',
    eventTable.spawnGroupEventIdCensus.contentArchive.nonZeroEventIds,
    0,
  );
  assertEqual(
    'door',
    'guard_threshold_100_skips',
    fixtures[0].output.sent,
    false,
  );
  assertEqual(
    'door',
    'guard_threshold_101_sends',
    fixtures[1].output.sent,
    true,
  );
  assertEqual(
    'door',
    'context_present_frame_length',
    contextPresentFrame.frameLength,
    12,
  );
  assertEqual(
    'door',
    'context_present_frame_hex',
    contextPresentFrame.bytesHex,
    'b38c08000280341207000800',
  );
  check(
    'door',
    'context_null_frame_unresolved',
    contextNullFrame.buildable === false
      && contextNullFrame.unresolvedOffsets[0].offset === 6
      && contextNullFrame.unresolvedOffsets[0].width === 2,
    'frame+0x06 stays unresolved at [6,7]',
  );
  assertEqual(
    'door',
    'target_source_missing',
    targetCases.sourceMissing.reason,
    'source-lookup-missed',
  );
  assertEqual(
    'door',
    'target_source_disabled',
    targetCases.sourceDisabled.reason,
    'source-disabled-0x200',
  );
  for (const key of ['sourceState4', 'sourceState5', 'sourceState6']) {
    assertEqual(
      'door',
      `target_${key}`,
      targetCases[key].reason,
      'source-state-guard-4-5-6',
    );
  }
  assertEqual(
    'door',
    'target_missing',
    targetCases.targetMissing.reason,
    'target-lookup-missed',
  );
  assertEqual(
    'door',
    'target_corpse',
    targetCases.corpse.action,
    'corpse-time',
  );
  assertEqual(
    'door',
    'target_announce_masked_type',
    targetCases.announce.targetTypeMasked,
    '0x10',
  );
  assertEqual(
    'door',
    'target_no_branch',
    targetCases.noBranch.reason,
    'target-type-no-branch',
  );
  assertEqual(
    'door',
    'state_100_to_200',
    stateCases.trigger100.state,
    0x200,
  );
  assertEqual(
    'door',
    'state_100_timestamp',
    stateCases.trigger100.timestamp,
    1000,
  );
  assertEqual(
    'door',
    'state_200_trigger_resets_100',
    stateCases.trigger200.state,
    0x100,
  );
  assertEqual(
    'door',
    'non_category11_noop',
    stateCases.nonCategory11.state,
    0x100,
  );
  assertEqual(
    'door',
    'tick_exact_9_no_reset',
    tickCases.delta9Exact.state,
    0x200,
  );
  assertEqual(
    'door',
    'tick_gt_9_reset',
    tickCases.delta9Point001.state,
    0x100,
  );
  assertEqual(
    'door',
    'tick_negative_no_reset',
    tickCases.deltaNegative.state,
    0x200,
  );
  assertEqual(
    'door',
    'tick_state100_no_reset',
    tickCases.state100.state,
    0x100,
  );
  assertJsonEqual(
    'door',
    'attackable_categories_exact',
    fixtures.find((entry) => entry.id === 'door-attackability').output,
    { 1: true, 5: true, 6: true, 10: true, 11: false, 12: true },
  );
  check(
    'door',
    'linkmob_direct_literal_counts_all_zero',
    Object.values(linkmobCounts).length > 0
      && Object.values(linkmobCounts).every((count) => count === 0),
    `${Object.keys(linkmobCounts).length} functions, all direct count 0`,
  );
  assertEqual(
    'door',
    'type4_modern_raw',
    type4.modernRawType4,
    1083,
  );
  assertEqual(
    'door',
    'type4_mapped',
    type4.mappedType4,
    1075,
  );
  assertEqual(
    'door',
    'type4_unresolved',
    type4.unresolvedType4,
    8,
  );
  assertEqual(
    'door',
    'type4_out_of_bounds',
    type4.outOfBoundsType4,
    0,
  );
  assertEqual(
    'door',
    'type4_non_modern_raw',
    type4.nonModernRawType4,
    64,
  );
  assertEqual(
    'door',
    'type4_unresolved_rows_count',
    type4.unresolvedType4Rows.length,
    8,
  );
  assertEqual(
    'door',
    'join_failed_edges',
    join.failedEdges,
    3,
  );
  assertEqual(
    'door',
    'join_failed_rows',
    join.failedRows.length,
    2,
  );
  assertEqual(
    'door',
    'specials_record_count',
    type4.specialsTable.recordCount,
    100,
  );
  assertEqual(
    'door',
    'specials_lang_count',
    type4.specialsTable.fourthTokenLangCount,
    22,
  );
  assertJsonEqual(
    'door',
    'specials_nonlang_exact',
    type4.specialsTable.fourthTokenNonLang,
    [{ id: 49, token: 'lnag' }],
  );
  assertEqual(
    'door',
    'specials_missing_count',
    type4.specialsTable.fourthTokenMissingCount,
    77,
  );
  assertEqual(
    'door',
    'fixture_count',
    fixtures.length,
    12,
  );
  assertEqual(
    'door',
    'negative_case_count',
    negativeCases.length,
    5,
  );
  for (const entry of negativeCases) {
    check(
      'door',
      `negative_${entry.id}`,
      entry.output.observedErrorCode === entry.output.expectedErrorCode,
      `${entry.output.observedErrorCode} == ${entry.output.expectedErrorCode}`,
    );
  }
  assertJsonEqual(
    'door',
    'readonly_boundary_exact',
    document.readonlyBoundary,
    READONLY_BOUNDARY,
  );
  return document;
}

export function buildQstOfflinePlan(offlinePreview, parsedSources) {
  return offlinePreview.preview.quests.map((quest) => {
    const parsed = parsedSources[String(quest.questId)];
    if (!parsed) {
      throw new E156Error(
        'qst-source-missing',
        `parsed source missing for quest ${quest.questId}`,
      );
    }
    validateQstStepSequence(quest.steps);
    const steps = quest.steps.map((offlineStep) => {
      const parsedStep = parsed.steps.find(
        (entry) => entry.ordinal === offlineStep.ordinal,
      );
      if (!parsedStep) {
        throw new E156Error(
          'qst-step-source-missing',
          `quest ${quest.questId} step ${offlineStep.ordinal} missing`,
        );
      }
      const inputTypeAlias = validateQstAlias(
        parsedStep.inputTypeRaw,
        parsedStep.inputTypeAlias,
      );
      assertOfflineQstStepPolicy({
        questStepId: offlineStep.questStepId,
        idProvenance: offlineStep.idProvenance,
        rowsToWrite: offlineStep.rowsToWrite,
        databaseMutation: offlineStep.databaseMutation,
      });
      return {
        questId: quest.questId,
        ordinal: offlineStep.ordinal,
        rawQuestStep: offlineStep.rawQuestStep,
        flags: offlineStep.flags,
        inputTypeRaw: parsedStep.inputTypeRaw,
        inputTypeAlias,
        inputArg: parsedStep.inputArg,
        questerId: parsedStep.quester,
        questerStatus: offlineStep.questerResolution.status,
        questerBindingCount: offlineStep.questerResolution.spawnBindings.length,
        questStepId: null,
        idProvenance: null,
        syntheticOrdinal: offlineStep.syntheticOrdinal,
        previewIdentity: offlineStep.previewIdentity,
        runtimeEvaluation: 'not-executed',
        runtimePrerequisites: [...QST_PREREQUISITES[inputTypeAlias]],
        rowsToWrite: [],
        databaseMutation: false,
      };
    });
    return {
      questId: quest.questId,
      fileName: quest.fileName,
      providerSelector: quest.providerPreview.sourceSelector,
      providerBindings: quest.providerPreview.bindings,
      repeatable: quest.header.repeatable,
      rewardExp: quest.header.rewardexp,
      rewardMoney: quest.header.rewardmoney,
      rewardItem: quest.header.rewarditem,
      stepCount: steps.length,
      syntheticOrdinalRange: [1, steps.length],
      realQuestStepIdsAssigned: 0,
      steps,
    };
  });
}

function buildQstReplay(inputs, check, assertEqual, assertJsonEqual) {
  const qst = inputs.e149Qst;
  const offline = inputs.e149Offline;
  const plan = buildQstOfflinePlan(offline, qst.qstSources.parsed);
  const allSteps = plan.flatMap((quest) => quest.steps);
  const rawItemSteps = allSteps.filter((step) => step.inputTypeRaw === 'item');
  const eventTruth = qst.databaseTruth.event;
  const newQuestTruth = qst.databaseTruth.newQuest;
  const newQuestStepTruth = qst.databaseTruth.newQuestStep;
  const iCharQuestTruth = qst.databaseTruth.iCharQuest;
  const compileBlockers = qst.manualAndCompiler.blockers;

  const fixtures = [
    {
      id: 'qst-step-plan-22',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { questIds: plan.map((quest) => quest.questId) },
      output: {
        quests: plan.map((quest) => ({
          questId: quest.questId,
          stepCount: quest.stepCount,
          ordinals: quest.steps.map((step) => step.ordinal),
          inputTypes: quest.steps.map((step) => step.inputTypeAlias),
          realQuestStepIdsAssigned: quest.realQuestStepIdsAssigned,
          databaseMutation: false,
        })),
        totalSteps: allSteps.length,
        realQuestStepIdsAssigned: 0,
        databaseMutation: false,
      },
    },
    {
      id: 'qst-raw-item-alias',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { rawAlias: 'item', normalizedAlias: 'giveitem' },
      output: {
        rawItemSteps: rawItemSteps.map((step) => ({
          questId: step.questId,
          ordinal: step.ordinal,
          rawQuestStep: step.rawQuestStep,
          inputTypeRaw: step.inputTypeRaw,
          inputTypeAlias: step.inputTypeAlias,
          inputArg: step.inputArg,
        })),
        count: rawItemSteps.length,
      },
    },
    {
      id: 'qst-database-truth',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { snapshotOnly: true },
      output: {
        newQuest: {
          columnCount: newQuestTruth.schema.columnCount,
          recordLength: newQuestTruth.schema.recordLength,
          physicalRowCount: newQuestTruth.rows.physicalRowCount,
        },
        newQuestStep: {
          columnCount: newQuestStepTruth.schema.columnCount,
          recordLength: newQuestStepTruth.schema.recordLength,
          physicalRowCount: newQuestStepTruth.rows.physicalRowCount,
        },
        event: {
          columnCount: eventTruth.schema.columnCount,
          recordLength: eventTruth.schema.recordLength,
          physicalRowCount: eventTruth.rows.physicalRowCount,
        },
        iCharQuest: {
          deployedColumnCount: iCharQuestTruth.schema.columns.length,
          deployedRecordLength: iCharQuestTruth.schema.recordLength,
          physicalRowCount: iCharQuestTruth.physicalRows.length,
          canonicalColumnCount: inputs.e149Source.localSchema.canonicalICharQuestColumns.length,
          allSlotsZero: iCharQuestTruth.physicalRows.every(
            (row) => row.questStepId01To12.every((slot) => slot === 0),
          ),
        },
        npcSpawnRows: qst.databaseTruth.npcSpawn.rows,
        spawnGroupRows: qst.databaseTruth.spawnGroup.rows,
        mobCatalogRows: qst.databaseTruth.mob.activeCatalogCount,
      },
    },
    {
      id: 'qst-db-empty-policy',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { NewQuestMessages: 0, NewQuestStepRows: 0, EventRows: 0 },
      output: {
        NewQuestRows: newQuestTruth.rows.physicalRowCount,
        NewQuestStepRows: newQuestStepTruth.rows.physicalRowCount,
        EventRows: eventTruth.rows.physicalRowCount,
        rowsFabricated: 0,
        policy: 'empty-snapshot-remains-empty',
      },
    },
    {
      id: 'qst-no-db-mutation',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { steps: allSteps.length },
      output: {
        compilerExecuted: false,
        qsttoolExecuted: false,
        realCompileExecuted: false,
        writePerformed: false,
        databaseMutation: false,
        rowsToWrite: [],
        rowsCreated: 0,
        realQuestStepIds: 0,
      },
    },
    {
      id: 'qst-fail-closed-inputs',
      syntheticOnly: true,
      runtimeClaim: false,
      input: { cases: 5 },
      output: {
        checked: 5,
        failClosed: true,
        policies: [
          'real-quest-step-id-forbidden',
          'database-write-forbidden',
          'compiler-execution-blocked',
          'unknown-or-mismatched-input-alias-rejected',
          'noncontiguous-step-ordinal-rejected',
        ],
      },
    },
  ];

  const negativeCases = [
    {
      id: 'qst-real-id-write-failclosed',
      input: { questStepId: 9001, idProvenance: 'synthetic-negative' },
      output: captureExpectedError(
        'qst-real-id-forbidden',
        () => assertOfflineQstStepPolicy({
          questStepId: 9001,
          idProvenance: 'synthetic-negative',
        }),
      ),
    },
    {
      id: 'qst-db-mutation-failclosed',
      input: { rowsToWrite: [{ QuestID: 100 }], databaseMutation: true },
      output: captureExpectedError(
        'qst-database-write-forbidden',
        () => assertOfflineQstStepPolicy({
          rowsToWrite: [{ QuestID: 100 }],
          databaseMutation: true,
        }),
      ),
    },
    {
      id: 'qst-compile-failclosed',
      input: { blockers: compileBlockers.length },
      output: captureExpectedError(
        'qst-compile-blocked',
        () => assertQstCompilerAvailable(compileBlockers),
      ),
    },
    {
      id: 'qst-unknown-alias-failclosed',
      input: { inputTypeRaw: 'dance', inputTypeAlias: 'dance' },
      output: captureExpectedError(
        'qst-input-alias-unknown',
        () => validateQstAlias('dance', 'dance'),
      ),
    },
    {
      id: 'qst-alias-mismatch-failclosed',
      input: { inputTypeRaw: 'item', inputTypeAlias: 'getitem' },
      output: captureExpectedError(
        'qst-input-alias-mismatch',
        () => validateQstAlias('item', 'getitem'),
      ),
    },
    {
      id: 'qst-ordinal-gap-failclosed',
      input: { ordinals: [1, 3] },
      output: captureExpectedError(
        'qst-ordinal-sequence-invalid',
        () => validateQstStepSequence([{ ordinal: 1 }, { ordinal: 3 }]),
      ),
    },
  ];

  const document = {
    ...documentBase(
      OUTPUT_SCHEMAS['qst-offline-replay.json'],
      'qst-offline-replay',
    ),
    syntheticOnly: true,
    evidenceGrade: {
      qstBytesAndDatabaseSnapshot: 'A',
      staticPlanAndSchemaContract: 'B',
      compileAndPersistentReplay: 'D-open',
    },
    originalLocations: qst.originalLocations,
    sourceCorpus: {
      files: qst.manualAndCompiler.file,
      totalSteps: qst.qstSources.totalSteps,
      inputClasses: qst.qstSources.inputClasses,
      rawGiveItemAliasSteps: qst.qstSources.rawGiveItemAliasSteps,
      manualTagCount: qst.manualAndCompiler.tagCount,
      duplicateLaterUseTags: qst.manualAndCompiler.duplicateLaterUseTags,
      byteLimits: qst.manualAndCompiler.byteLimits,
    },
    compilerBlockers: {
      count: compileBlockers.length,
      codes: compileBlockers.map((entry) => entry.code),
      blockers: compileBlockers,
      executionFlags: qst.manualAndCompiler.executionFlags,
    },
    databaseTruth: {
      newQuest: {
        columns: newQuestTruth.schema.columnCount,
        recordLength: newQuestTruth.schema.recordLength,
        rows: newQuestTruth.rows,
      },
      newQuestStep: {
        columns: newQuestStepTruth.schema.columnCount,
        recordLength: newQuestStepTruth.schema.recordLength,
        rows: newQuestStepTruth.rows,
      },
      event: {
        columns: eventTruth.schema.columnCount,
        recordLength: eventTruth.schema.recordLength,
        rows: eventTruth.rows,
        spawnGroupEventIdCensus:
          eventTruth.spawnGroupEventIdCensus,
      },
      iCharQuest: {
        deployed: {
          columns: iCharQuestTruth.schema.columns.map((column) => column.name),
          recordLength: iCharQuestTruth.schema.recordLength,
          physicalRows: iCharQuestTruth.physicalRows.length,
        },
        canonicalColumnCount:
          inputs.e149Source.localSchema.canonicalICharQuestColumns.length,
        slotValues: iCharQuestTruth.physicalRows.map(
          (row) => row.questStepId01To12,
        ),
        drift: iCharQuestTruth.schemaDrift,
      },
      joins: {
        npcSpawnRows: qst.databaseTruth.npcSpawn.rows,
        spawnGroupRows: qst.databaseTruth.spawnGroup.rows,
        mobCatalogRows: qst.databaseTruth.mob.activeCatalogCount,
        questerRows: offline.preview.sourceCounts.questerMappingRows,
        providerRows: offline.preview.sourceCounts.providerRows,
      },
    },
    offlinePlan: {
      quests: plan,
      stepCount: allSteps.length,
      realQuestStepIdsAssigned: 0,
      databaseRowsEmitted: 0,
      runtimeExecution: false,
    },
    databaseReplayPolicy: {
      status: 'blocked-not-executed',
      executableFromSnapshot: false,
      blockers: [
        'compilequest.c and qsttool absent',
        'QuestStepID formula unavailable',
        'NewQuest.MYD and NewQuestStep.MYD are zero bytes',
        'no isolated deployed-schema database replica',
      ],
      requiredSequence: [
        'recover compiler or authoritative mapping',
        'derive and independently verify QuestStepID',
        'seed immutable NewQuest/NewQuestStep rows in an isolated replica',
        'capture read/save, slot, reward, rollback and failure-injection outcomes',
      ],
      writePerformed: false,
      databaseMutation: false,
    },
    fixtures,
    negativeCases,
    failureAssertions: [
      'Do not assign a real QuestStepID, idProvenance or DB row while compiler evidence is missing.',
      'Do not execute compilequest/qsttool, write NewQuest/NewQuestStep or claim runtime quest state.',
      'Do not collapse deployed 17-column ICharQuest into the canonical 8-column DDL.',
      'Do not treat synthetic ordinals as original identifiers.',
    ],
    acceptance: [
      'Recover compilequest.c/qsttool or an authoritative QST-to-DB mapping and verify every generated ID.',
      'Capture isolated deployed-schema SQL read/save, slot round-trip, reward idempotence/rollback and malformed-input outcomes.',
    ],
    readonlyBoundary: READONLY_BOUNDARY,
  };

  assertEqual(
    'qst',
    'quest_plan_count',
    plan.length,
    3,
  );
  assertEqual(
    'qst',
    'offline_step_count',
    allSteps.length,
    22,
  );
  assertJsonEqual(
    'qst',
    'quest_step_counts',
    plan.map((quest) => [quest.questId, quest.stepCount]),
    [[100, 5], [124, 8], [125, 9]],
  );
  assertJsonEqual(
    'qst',
    'input_alias_classes_exact',
    [...new Set(allSteps.map((step) => step.inputTypeAlias))].sort(),
    ['getitem', 'giveitem', 'gotonpc', 'killnpc', 'levelup', 'money', 'qna'],
  );
  assertEqual(
    'qst',
    'raw_item_alias_count',
    rawItemSteps.length,
    2,
  );
  assertJsonEqual(
    'qst',
    'raw_item_alias_locations',
    rawItemSteps.map((step) => [step.questId, step.ordinal]),
    [[124, 7], [124, 8]],
  );
  assertEqual(
    'qst',
    'all_steps_null_real_id',
    allSteps.filter((step) => step.questStepId === null).length,
    22,
  );
  assertEqual(
    'qst',
    'all_steps_null_provenance',
    allSteps.filter((step) => step.idProvenance === null).length,
    22,
  );
  assertEqual(
    'qst',
    'all_steps_no_rows',
    allSteps.filter((step) => step.rowsToWrite.length === 0).length,
    22,
  );
  assertEqual(
    'qst',
    'all_steps_not_mutated',
    allSteps.filter((step) => step.databaseMutation === false).length,
    22,
  );
  assertEqual(
    'qst',
    'all_steps_runtime_not_executed',
    allSteps.filter((step) => step.runtimeEvaluation === 'not-executed').length,
    22,
  );
  assertEqual(
    'qst',
    'manual_tag_count',
    qst.manualAndCompiler.tagCount,
    33,
  );
  assertEqual(
    'qst',
    'manual_duplicate_later_use_count',
    qst.manualAndCompiler.duplicateLaterUseTags.length,
    3,
  );
  assertJsonEqual(
    'qst',
    'compile_blocker_codes_exact',
    compileBlockers.map((entry) => entry.code),
    [
      'compilequest-c-missing',
      'qsttool-binary-missing',
      'qsttool-directory-binary-missing',
      'queststep-id-formula-missing',
      'newquest-myd-empty',
      'newqueststep-myd-empty',
      'runtime-replay-blocked',
    ],
  );
  assertEqual(
    'qst',
    'newquest_columns',
    newQuestTruth.schema.columnCount,
    30,
  );
  assertEqual(
    'qst',
    'newquest_record_length',
    newQuestTruth.schema.recordLength,
    213,
  );
  assertEqual(
    'qst',
    'newquest_rows',
    newQuestTruth.rows.physicalRowCount,
    0,
  );
  assertEqual(
    'qst',
    'newqueststep_columns',
    newQuestStepTruth.schema.columnCount,
    25,
  );
  assertEqual(
    'qst',
    'newqueststep_record_length',
    newQuestStepTruth.schema.recordLength,
    219,
  );
  assertEqual(
    'qst',
    'newqueststep_rows',
    newQuestStepTruth.rows.physicalRowCount,
    0,
  );
  assertEqual(
    'qst',
    'event_columns',
    eventTruth.schema.columnCount,
    11,
  );
  assertEqual(
    'qst',
    'event_record_length',
    eventTruth.schema.recordLength,
    39,
  );
  assertEqual(
    'qst',
    'event_rows',
    eventTruth.rows.physicalRowCount,
    0,
  );
  assertEqual(
    'qst',
    'icharquest_deployed_columns',
    iCharQuestTruth.schema.columns.length,
    17,
  );
  assertEqual(
    'qst',
    'icharquest_canonical_columns',
    inputs.e149Source.localSchema.canonicalICharQuestColumns.length,
    8,
  );
  assertEqual(
    'qst',
    'icharquest_rows',
    iCharQuestTruth.physicalRows.length,
    2,
  );
  check(
    'qst',
    'icharquest_slots_all_zero',
    iCharQuestTruth.physicalRows.every(
      (row) => row.questStepId01To12.every((slot) => slot === 0),
    ),
    '2 rows x 12 slots all zero',
  );
  assertEqual(
    'qst',
    'npc_spawn_rows',
    qst.databaseTruth.npcSpawn.rows,
    107559,
  );
  assertEqual(
    'qst',
    'spawn_group_rows',
    qst.databaseTruth.spawnGroup.rows,
    32069,
  );
  assertEqual(
    'qst',
    'mob_catalog_rows',
    qst.databaseTruth.mob.activeCatalogCount,
    4350,
  );
  assertEqual(
    'qst',
    'quester_mapping_rows',
    offline.preview.sourceCounts.questerMappingRows,
    20,
  );
  assertEqual(
    'qst',
    'provider_mapping_rows',
    offline.preview.sourceCounts.providerRows,
    1,
  );
  assertEqual(
    'qst',
    'fixture_count',
    fixtures.length,
    6,
  );
  assertEqual(
    'qst',
    'negative_case_count',
    negativeCases.length,
    6,
  );
  for (const entry of negativeCases) {
    check(
      'qst',
      `negative_${entry.id}`,
      entry.output.observedErrorCode === entry.output.expectedErrorCode,
      `${entry.output.observedErrorCode} == ${entry.output.expectedErrorCode}`,
    );
  }
  assertJsonEqual(
    'qst',
    'readonly_boundary_exact',
    document.readonlyBoundary,
    READONLY_BOUNDARY,
  );
  return document;
}

export function inspectOutputDirectory(outputDirectory) {
  let directoryStat;
  try {
    directoryStat = fs.lstatSync(outputDirectory);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return {
        exists: false,
        directoryError: null,
        entries: [],
        unexpectedEntries: [],
        expectedNonRegularEntries: [],
        missingExpectedEntries: [...OUTPUT_NAMES],
      };
    }
    throw error;
  }
  if (directoryStat.isSymbolicLink()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-symlink-or-junction',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  if (!directoryStat.isDirectory()) {
    return {
      exists: true,
      directoryError: 'output-directory-is-not-a-directory',
      entries: [],
      unexpectedEntries: [],
      expectedNonRegularEntries: [],
      missingExpectedEntries: [...OUTPUT_NAMES],
    };
  }
  const directoryEntries = fs
    .readdirSync(outputDirectory, { withFileTypes: true })
    .sort((left, right) => (
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    ));
  const entryNames = directoryEntries.map((entry) => entry.name);
  return {
    exists: true,
    directoryError: null,
    entries: entryNames,
    unexpectedEntries: directoryEntries
      .filter((entry) => !OUTPUT_NAMES.includes(entry.name))
      .map((entry) => ({
        name: entry.name,
        symbolicLink: entry.isSymbolicLink(),
        directory: entry.isDirectory(),
        regularFile: entry.isFile(),
      })),
    expectedNonRegularEntries: directoryEntries
      .filter((entry) => (
        OUTPUT_NAMES.includes(entry.name)
        && (entry.isSymbolicLink() || !entry.isFile())
      ))
      .map((entry) => ({
        name: entry.name,
        symbolicLink: entry.isSymbolicLink(),
        directory: entry.isDirectory(),
        regularFile: entry.isFile(),
      })),
    missingExpectedEntries: OUTPUT_NAMES.filter(
      (name) => !entryNames.includes(name),
    ),
  };
}

function rejectUnsafeOutputShape(shape, outputDirectory) {
  if (
    shape.directoryError !== null
    || shape.unexpectedEntries.length !== 0
    || shape.expectedNonRegularEntries.length !== 0
  ) {
    throw new E156Error(
      shape.directoryError ?? 'output-shape-violation',
      JSON.stringify({
        outputDirectory,
        directoryError: shape.directoryError,
        unexpectedEntries: shape.unexpectedEntries,
        expectedNonRegularEntries: shape.expectedNonRegularEntries,
      }),
    );
  }
}

export function verifyExpectedOutputs(outputDirectory, expectedTexts) {
  const shape = inspectOutputDirectory(outputDirectory);
  if (shape.directoryError !== null) {
    throw new E156Error('output-directory-invalid', JSON.stringify(shape));
  }
  if (shape.unexpectedEntries.length !== 0) {
    throw new E156Error(
      'unexpected-output-entries',
      JSON.stringify(shape.unexpectedEntries),
    );
  }
  if (shape.expectedNonRegularEntries.length !== 0) {
    throw new E156Error(
      'non-regular-output-entries',
      JSON.stringify(shape.expectedNonRegularEntries),
    );
  }
  if (!shape.exists || shape.missingExpectedEntries.length !== 0) {
    throw new E156Error(
      'missing-output-entries',
      JSON.stringify(shape.missingExpectedEntries),
    );
  }
  const entries = OUTPUT_NAMES.map((name) => {
    const buffer = fs.readFileSync(path.join(outputDirectory, name));
    const expectedBuffer = Buffer.from(expectedTexts[name], 'utf8');
    const text = buffer.toString('utf8');
    const stable = stableJson(JSON.parse(text)) === expectedTexts[name];
    return {
      name,
      bytes: buffer.length,
      sha256: sha256(buffer),
      matched: buffer.equals(expectedBuffer) && stable,
    };
  });
  const mismatches = entries.filter((entry) => !entry.matched);
  if (mismatches.length > 0) {
    throw new E156Error(
      'output-content-mismatch',
      JSON.stringify(mismatches),
    );
  }
  return {
    checked: entries.length,
    matched: entries.filter((entry) => entry.matched).length,
    entries,
  };
}

export function assertSupportedArguments(args) {
  if (args.length === 0) {
    return '--verify';
  }
  if (args.length === 1 && ['--verify', '--write'].includes(args[0])) {
    return args[0];
  }
  throw new E156Error(
    'unsupported-arguments',
    `expected no arguments, --verify or --write; got ${JSON.stringify(args)}`,
  );
}

function artifactIdentity(relativePath, buffer) {
  const text = buffer.toString('utf8');
  return {
    path: relativePath,
    bytes: buffer.length,
    lines: lineCount(text),
    sha256: sha256(buffer),
  };
}

function createAssertionCollector() {
  const entries = [];
  const ids = new Set();
  function check(section, id, condition, detail = '') {
    const fullId = `${section}.${id}`;
    if (ids.has(fullId)) {
      throw new E156Error(
        'duplicate-assertion-id',
        `duplicate assertion id ${fullId}`,
      );
    }
    ids.add(fullId);
    const passed = Boolean(condition);
    entries.push({
      id: fullId,
      section,
      pass: passed,
      detail: String(detail),
    });
    if (!passed) {
      throw new E156Error(
        'assertion-failed',
        `${fullId}: ${String(detail)}`,
      );
    }
  }
  function assertEqual(section, id, actual, expected) {
    check(
      section,
      id,
      Object.is(actual, expected),
      `${JSON.stringify(actual)} == ${JSON.stringify(expected)}`,
    );
  }
  function assertJsonEqual(section, id, actual, expected) {
    const actualText = stableJson(actual);
    const expectedText = stableJson(expected);
    check(section, id, actualText === expectedText, `${actualText} == ${expectedText}`);
  }
  function summary() {
    return {
      total: entries.length,
      passed: entries.filter((entry) => entry.pass).length,
      failed: entries.filter((entry) => !entry.pass).length,
      uniqueIds: ids.size,
    };
  }
  return { entries, check, assertEqual, assertJsonEqual, summary };
}

function buildExpectedArtifacts(rootDirectory = REPO_ROOT) {
  const inputIdentities = verifyInputPins(SOURCE_PINS, { rootDirectory });
  const inputs = readJsonInputs(rootDirectory);
  const collector = createAssertionCollector();
  const { check, assertEqual, assertJsonEqual } = collector;

  assertJsonEqual(
    'inputs',
    'source_pin_count',
    Object.keys(inputIdentities).length,
    SOURCE_PINS.length,
  );
  assertEqual(
    'inputs',
    'e149_manifest_expected_files_exact',
    inputs.e149Manifest.expectedFiles.join(','),
    [
      'camera-d3d-runtime-gates.json',
      'consumable-matrix.json',
      'door-event-runtime-gates.json',
      'evidence.json',
      'manifest.json',
      'offline-replay-matrix.json',
      'qst-compiler-db-contract.json',
      'source-identity.json',
    ].join(','),
  );
  for (const name of [
    'camera-d3d-runtime-gates.json',
    'consumable-matrix.json',
    'door-event-runtime-gates.json',
    'offline-replay-matrix.json',
    'qst-compiler-db-contract.json',
    'source-identity.json',
  ]) {
    const pin = SOURCE_PINS.find(
      (entry) => entry.path.endsWith(`reverse-e149-runtime-residuals/${name}`),
    );
    const manifestEntry = inputs.e149Manifest.files[name];
    assertEqual(
      'inputs',
      `e149_manifest_bytes_${name}`,
      manifestEntry.bytes,
      pin.bytes,
    );
    assertEqual(
      'inputs',
      `e149_manifest_sha_${name}`,
      manifestEntry.sha256,
      pin.sha256,
    );
  }
  check(
    'inputs',
    'e149_assertion_summary',
    inputs.e149Manifest.assertionSummary.total === 1260
      && inputs.e149Manifest.assertionSummary.passed === 1260
      && inputs.e149Manifest.assertionSummary.failed === 0
      && inputs.e149Manifest.assertionSummary.uniqueIds === 1260,
    `${inputs.e149Manifest.assertionSummary.passed}/${inputs.e149Manifest.assertionSummary.total}`,
  );
  assertEqual(
    'inputs',
    'e115_residual_count',
    inputs.e115Evidence.residuals.length,
    39,
  );
  assertEqual(
    'inputs',
    'e149_residual_count',
    inputs.e149Evidence.residuals.length,
    39,
  );
  assertEqual(
    'inputs',
    'e112_runtime_residual_count',
    inputs.e115Evidence.residuals.filter((entry) => entry.sourceRound === 'E112').length,
    18,
  );
  assertEqual(
    'inputs',
    'e114_runtime_residual_count',
    inputs.e115Evidence.residuals.filter((entry) => entry.sourceRound === 'E114').length,
    21,
  );
  assertEqual(
    'inputs',
    'e115_residual_ids_unique',
    new Set(inputs.e115Evidence.residuals.map((entry) => entry.id)).size,
    39,
  );

  const preflight = buildRuntimePreflight(
    inputs,
    check,
    assertEqual,
    assertJsonEqual,
  );
  const cameraDocument = buildCameraReplay(
    inputs,
    check,
    assertEqual,
    assertJsonEqual,
  );
  const doorDocument = buildDoorEventReplay(
    inputs,
    check,
    assertEqual,
    assertJsonEqual,
  );
  const qstDocument = buildQstReplay(
    inputs,
    check,
    assertEqual,
    assertJsonEqual,
  );
  const fixtureIdsByArtifact = {
    'camera-d3d-offline-replay.json':
      cameraDocument.fixtures.map((entry) => entry.id),
    'door-event-offline-replay.json':
      doorDocument.fixtures.map((entry) => entry.id),
    'qst-offline-replay.json':
      qstDocument.fixtures.map((entry) => entry.id),
  };
  const matrixDocument = buildResidualExecutionMatrix({
    e115Residuals: inputs.e115Evidence.residuals,
    e149Consumable: inputs.e149Consumable,
    preflight: preflight.document,
    fixtureIdsByArtifact,
    check,
    assertEqual,
    assertJsonEqual,
  });

  cameraDocument.runtimeGates = matrixDocument.residuals.filter(
    (entry) => entry.domain === 'camera-d3d',
  );
  cameraDocument.residualIds = cameraDocument.runtimeGates.map((entry) => entry.id);
  doorDocument.runtimeGates = matrixDocument.residuals.filter(
    (entry) => entry.domain === 'door-event',
  );
  doorDocument.residualIds = doorDocument.runtimeGates.map((entry) => entry.id);
  qstDocument.runtimeGates = matrixDocument.residuals.filter(
    (entry) => entry.domain === 'quest-db',
  );
  qstDocument.residualIds = qstDocument.runtimeGates.map((entry) => entry.id);

  assertEqual('camera', 'runtime_gate_count', cameraDocument.runtimeGates.length, 8);
  assertEqual('door', 'runtime_gate_count', doorDocument.runtimeGates.length, 8);
  assertEqual('qst', 'runtime_gate_count', qstDocument.runtimeGates.length, 19);

  const assertionSummary = collector.summary();
  const scriptBuffer = fs.readFileSync(SCRIPT_PATH);
  const scriptIdentity = artifactIdentity(
    'gayax-web/scripts/verify-e156-runtime-evidence-boundary-and-replay.mjs',
    scriptBuffer,
  );
  const documentMap = new Map([
    ['runtime-preflight.json', preflight.document],
    ['residual-execution-matrix.json', matrixDocument],
    ['camera-d3d-offline-replay.json', cameraDocument],
    ['door-event-offline-replay.json', doorDocument],
    ['qst-offline-replay.json', qstDocument],
  ]);
  const computedTexts = new Map(
    [...documentMap.entries()].map(([name, document]) => [
      name,
      stableJson(document),
    ]),
  );
  const nonManifestIdentities = Object.fromEntries(
    NON_MANIFEST_OUTPUT_NAMES.map((name) => [
      name,
      artifactIdentity(
        `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        Buffer.from(computedTexts.get(name), 'utf8'),
      ),
    ]),
  );
  const manifestDocument = {
    ...documentBase(OUTPUT_SCHEMAS['manifest.json'], 'manifest'),
    script: scriptIdentity,
    expectedFiles: [...OUTPUT_NAMES],
    fileCount: OUTPUT_NAMES.length,
    selfExcluded: true,
    manifestSelfHashIncluded: false,
    inputs: inputIdentities,
    inputCount: Object.keys(inputIdentities).length,
    files: nonManifestIdentities,
    assertionSummary,
    assertions: collector.entries,
    residualSummary: matrixDocument.summary,
    runtimeSummary: {
      liveAccessAvailable: preflight.document.liveAccessAvailable,
      approvedReadOnlyProbe: preflight.document.approvedReadOnlyProbe,
      blockedCodes: preflight.document.blockedCodes,
    },
    counts: {
      inputs: Object.keys(inputIdentities).length,
      residuals: matrixDocument.residuals.length,
      gates: preflight.document.gates.length,
      cameraFixtures: cameraDocument.fixtures.length,
      cameraNegativeCases: cameraDocument.negativeCases.length,
      doorEventFixtures: doorDocument.fixtures.length,
      doorEventNegativeCases: doorDocument.negativeCases.length,
      qstFixtures: qstDocument.fixtures.length,
      qstNegativeCases: qstDocument.negativeCases.length,
      qstOfflineSteps: qstDocument.offlinePlan.stepCount,
      qstRealIds: qstDocument.offlinePlan.realQuestStepIdsAssigned,
      databaseRowsEmitted: qstDocument.offlinePlan.databaseRowsEmitted,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
    readbackContract: {
      stableJson: true,
      exactFileSet: [...OUTPUT_NAMES],
      manifestExcludesSelf: true,
      manifestHashAbsentFromNonManifestFiles: true,
      inputPinsFailClosed: true,
      runtimeClaimsFailClosed: true,
      assertionsUniqueAndPassing: true,
    },
    readonlyBoundary: READONLY_BOUNDARY,
  };
  computedTexts.set('manifest.json', stableJson(manifestDocument));

  const expectedTexts = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [name, computedTexts.get(name)]),
  );
  const parsedExpected = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [name, JSON.parse(expectedTexts[name])]),
  );
  const manifestExpectedIdentity = artifactIdentity(
    `${OUTPUT_DIRECTORY_RELATIVE}/manifest.json`,
    Buffer.from(expectedTexts['manifest.json'], 'utf8'),
  );
  const structuralChecks = [];
  function structuralCheck(id, condition, detail = '') {
    const passed = Boolean(condition);
    structuralChecks.push({ id, pass: passed, detail: String(detail) });
    if (!passed) {
      throw new E156Error('structural-check-failed', `${id}: ${detail}`);
    }
  }
  for (const name of OUTPUT_NAMES) {
    const document = parsedExpected[name];
    structuralCheck(
      `stable-json.${name}`,
      stableJson(document) === expectedTexts[name],
      name,
    );
    structuralCheck(
      `metadata.${name}`,
      document.evidenceId === ROUND.evidenceId
        && document.round === ROUND.round
        && document.issue === ROUND.issue
        && document.date === ROUND.date
        && document.routeKey === ROUND.routeKey
        && document.routeIds.join(',') === ROUND.routeIds.join(',')
        && document.status === ROUND.status
        && document.staticOnly === true
        && document.runtimeClaim === false
        && document.schema === OUTPUT_SCHEMAS[name]
        && document.schemaVersion === SCHEMA_VERSION,
      name,
    );
  }
  structuralCheck(
    'manifest.self-exclusion',
    parsedExpected['manifest.json'].selfExcluded === true
      && parsedExpected['manifest.json'].manifestSelfHashIncluded === false
      && !Object.hasOwn(parsedExpected['manifest.json'].files, 'manifest.json')
      && Object.keys(parsedExpected['manifest.json'].files).sort().join(',')
        === [...NON_MANIFEST_OUTPUT_NAMES].sort().join(','),
    Object.keys(parsedExpected['manifest.json'].files).join(','),
  );
  structuralCheck(
    'manifest.files-match',
    NON_MANIFEST_OUTPUT_NAMES.every((name) => (
      stableJson(
        artifactIdentity(
          `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
          Buffer.from(expectedTexts[name], 'utf8'),
        ),
      ) === stableJson(parsedExpected['manifest.json'].files[name])
    )),
    '5 non-manifest identities',
  );
  structuralCheck(
    'manifest.non-manifest-files-exclude-self-hash',
    NON_MANIFEST_OUTPUT_NAMES.every(
      (name) => !expectedTexts[name].includes(manifestExpectedIdentity.sha256),
    ),
    manifestExpectedIdentity.sha256,
  );
  structuralCheck(
    'manifest.unique-passing-assertions',
    assertionSummary.total === collector.entries.length
      && assertionSummary.passed === assertionSummary.total
      && assertionSummary.failed === 0
      && assertionSummary.uniqueIds === assertionSummary.total,
    `${assertionSummary.passed}/${assertionSummary.total}`,
  );
  structuralCheck(
    'matrix.all-open',
    parsedExpected['residual-execution-matrix.json'].residuals.length === 39
      && parsedExpected['residual-execution-matrix.json'].residuals.every(
        (entry) => entry.runtimeOpen === true
          && entry.runtimeClosed === false
          && entry.executableNow === false,
      ),
    '39 runtime-open/non-executable residuals',
  );
  structuralCheck(
    'qst.no-real-id-or-write',
    parsedExpected['qst-offline-replay.json'].offlinePlan.stepCount === 22
      && parsedExpected['qst-offline-replay.json'].offlinePlan.realQuestStepIdsAssigned === 0
      && parsedExpected['qst-offline-replay.json'].offlinePlan.databaseRowsEmitted === 0
      && parsedExpected['qst-offline-replay.json'].offlinePlan.quests.every(
        (quest) => quest.steps.every(
          (step) => step.questStepId === null
            && step.idProvenance === null
            && step.databaseMutation === false
            && step.rowsToWrite.length === 0,
        ),
      ),
    '22 synthetic steps, 0 real IDs, 0 rows',
  );
  structuralCheck(
    'preflight.fail-closed',
    parsedExpected['runtime-preflight.json'].liveAccessAvailable === false
      && parsedExpected['runtime-preflight.json'].remoteCommandExecuted === false
      && parsedExpected['runtime-preflight.json'].approvedTransportAttemptCount === 1,
    'one timed-out approved probe; no remote command',
  );

  return {
    expectedTexts,
    parsedExpected,
    collector,
    assertionSummary,
    structuralChecks,
    scriptIdentity,
    manifestExpectedIdentity,
    inputIdentities,
    preflight: preflight.document,
    matrixDocument,
    cameraDocument,
    doorDocument,
    qstDocument,
  };
}

function runMain() {
  const modeArgument = assertSupportedArguments(process.argv.slice(2));
  const writeMode = modeArgument === '--write';
  const outputDirectory = process.env.GAYAX_E156_OUTPUT_DIR
    ? path.resolve(process.env.GAYAX_E156_OUTPUT_DIR)
    : DEFAULT_OUTPUT_DIRECTORY;

  const initialShape = inspectOutputDirectory(outputDirectory);
  rejectUnsafeOutputShape(initialShape, outputDirectory);
  if (
    !writeMode
    && (!initialShape.exists || initialShape.missingExpectedEntries.length > 0)
  ) {
    throw new E156Error(
      'readback-incomplete',
      JSON.stringify({
        outputDirectory,
        missing: initialShape.missingExpectedEntries,
      }),
    );
  }

  const built = buildExpectedArtifacts();
  if (writeMode) {
    fs.mkdirSync(outputDirectory, { recursive: true });
    for (const name of OUTPUT_NAMES) {
      fs.writeFileSync(
        path.join(outputDirectory, name),
        built.expectedTexts[name],
        'utf8',
      );
    }
  }
  const readback = verifyExpectedOutputs(outputDirectory, built.expectedTexts);
  const outputIdentity = Object.fromEntries(
    OUTPUT_NAMES.map((name) => [
      name,
      artifactIdentity(
        `${OUTPUT_DIRECTORY_RELATIVE}/${name}`,
        Buffer.from(built.expectedTexts[name], 'utf8'),
      ),
    ]),
  );
  const result = {
    mode: writeMode ? 'write' : 'readback',
    evidenceId: ROUND.evidenceId,
    round: ROUND.round,
    date: ROUND.date,
    issue: ROUND.issue,
    routeKey: ROUND.routeKey,
    routeIds: [...ROUND.routeIds],
    status: ROUND.status,
    staticOnly: true,
    runtimeClaim: false,
    syntheticOnly: true,
    assertions: built.assertionSummary,
    readback: {
      checked: readback.checked,
      matched: readback.matched,
      entries: readback.entries,
      structuralChecks: built.structuralChecks,
      manifestSelfExcluded: true,
      manifestHashAbsentFromNonManifestFiles: true,
    },
    script: built.scriptIdentity,
    manifest: {
      bytes: built.manifestExpectedIdentity.bytes,
      sha256: built.manifestExpectedIdentity.sha256,
    },
    files: outputIdentity,
    counts: built.matrixDocument.summary,
    preflight: {
      liveAccessAvailable: built.preflight.liveAccessAvailable,
      approvedTransportAttemptCount: built.preflight.approvedTransportAttemptCount,
      exitCode: built.preflight.approvedReadOnlyProbe.exitCode,
      durationMilliseconds:
        built.preflight.approvedReadOnlyProbe.durationMilliseconds,
      diagnosticSha256:
        built.preflight.approvedReadOnlyProbe.diagnosticSha256,
      remoteCommandExecuted: built.preflight.remoteCommandExecuted,
      blockedCodes: built.preflight.blockedCodes,
    },
    qst: {
      quests: built.qstDocument.offlinePlan.quests.length,
      steps: built.qstDocument.offlinePlan.stepCount,
      realQuestStepIdsAssigned:
        built.qstDocument.offlinePlan.realQuestStepIdsAssigned,
      databaseRowsEmitted:
        built.qstDocument.offlinePlan.databaseRowsEmitted,
    },
    report: {
      path: REPORT_RELATIVE_PATH,
      outputSetMember: false,
    },
  };
  process.stdout.write(stableJson(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  runMain();
}
